import React, { useRef, useState } from 'react';
import { Camera, Check, ExternalLink, FileText, LogOut, MapPin, Settings, ShieldCheck, Trash2, Upload } from 'lucide-react';
import {
  DAYS_OF_WEEK,
  SKILLS_TAXONOMY,
  formatAreaLabel,
  getLocationsForState,
  parseAreaState,
  resolveLocationCoords,
} from '../data/nigeria';
import type { DayCode, Language, UserAccount, WorkerProfile } from '../types/ijobconnect';
import {
  compressProfilePhoto,
  prepareVerificationDocumentUpload,
  type PreparedVerificationDocument,
} from '../utils/imageUpload';
import { LocationSelectorFields } from './LocationSelectorFields';
import { NigeriaLocationMap } from './NigeriaLocationMap';
import { VerifiedBadge, VerifiedSealIcon } from './VerifiedBadge';
import { Alert, Button, Card, Field, Select, TextInput } from './ui/Primitives';
import { useToast } from './ui/Toast';

interface WorkerProfileScreenProps {
  t: (key: string) => string;
  lang: Language;
  account: UserAccount;
  existingProfile: WorkerProfile | null;
  onSaveProfile: (
    profile: Omit<
      WorkerProfile,
      'userId' | 'verified' | 'avgRating' | 'ratingCount' | 'isSynthetic' | 'updatedAt'
    >,
  ) => Promise<void>;
  onSaveAccount: (data: {
    name: string;
    phone: string;
    businessType: string;
    area: string;
    address: string;
  }) => Promise<void>;
  onUploadPhoto: (photoUrl: string) => Promise<void>;
  onSubmitVerification: (
    docType: string,
    docNote: string,
    fileDataUrl?: string,
    fileName?: string,
  ) => Promise<void>;
  onOpenAccountModal: () => void;
  onSignOut: () => Promise<void>;
}

export const WorkerProfileScreen: React.FC<WorkerProfileScreenProps> = ({
  t,
  lang,
  account,
  existingProfile,
  onSaveProfile,
  onSaveAccount,
  onUploadPhoto,
  onSubmitVerification,
  onOpenAccountModal,
  onSignOut,
}) => {
  const { pushToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docFileInputRef = useRef<HTMLInputElement>(null);

  const parsedLoc = parseAreaState(existingProfile?.areaName || account.area);
  const initialCoords = resolveLocationCoords(parsedLoc.city, parsedLoc.state);

  const [displayName, setDisplayName] = useState(existingProfile?.displayName || account.name);
  const [phone, setPhone] = useState(account.phone || '');
  const [businessType, setBusinessType] = useState(account.businessType || 'Household');
  const [address, setAddress] = useState(account.address || '');

  const [skills, setSkills] = useState<string[]>(existingProfile?.skills || ['bricklaying']);
  const [experienceYears, setExperienceYears] = useState(existingProfile?.experienceYears ?? 2);
  const [hasOwnTools, setHasOwnTools] = useState(existingProfile?.hasOwnTools ?? true);
  const [availabilityDays, setAvailabilityDays] = useState<DayCode[]>(
    existingProfile?.availabilityDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  );
  const [workStartTime, setWorkStartTime] = useState(existingProfile?.workStartTime || '07:00');
  const [workEndTime, setWorkEndTime] = useState(existingProfile?.workEndTime || '17:00');
  const [travelRadiusKm, setTravelRadiusKm] = useState(existingProfile?.travelRadiusKm ?? 10);

  const [selectedState, setSelectedState] = useState(parsedLoc.state);
  const [selectedCity, setSelectedCity] = useState(parsedLoc.city);
  const [selectedArea, setSelectedArea] = useState(parsedLoc.isCustomArea ? '' : parsedLoc.area);
  const [customArea, setCustomArea] = useState(parsedLoc.isCustomArea ? parsedLoc.area : '');
  const [isCustomArea, setIsCustomArea] = useState(parsedLoc.isCustomArea);
  const [lat, setLat] = useState(existingProfile?.lat ?? initialCoords.lat);
  const [lng, setLng] = useState(existingProfile?.lng ?? initialCoords.lng);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'captured' | 'denied'>('idle');

  const [docType, setDocType] = useState(account.verificationDocType || 'National ID / Voter Card');
  const [docNote, setDocNote] = useState(account.verificationDocNote || '');
  const [pendingDoc, setPendingDoc] = useState<PreparedVerificationDocument | null>(null);

  const [photoBusy, setPhotoBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  const chosenArea = (isCustomArea ? customArea.trim() : selectedArea) || selectedCity;
  const areaName = formatAreaLabel(chosenArea, selectedCity, selectedState);
  const currentPhoto = account.photoUrl || existingProfile?.photoUrl || '';
  const initials = (account.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const isWorker = account.role === 'job-seeker';

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setPhotoBusy(true);
    try {
      const compressed = await compressProfilePhoto(file);
      await onUploadPhoto(compressed);
      pushToast('Profile picture updated', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload profile picture.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setError('');
    setPhotoBusy(true);
    try {
      await onUploadPhoto('');
      pushToast('Profile picture removed', 'info');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove profile picture.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const toggleSkill = (id: string) => {
    setSkills((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((s) => s !== id) : prev) : [...prev, id],
    );
  };

  const toggleDay = (day: DayCode) => {
    setAvailabilityDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day],
    );
  };

  const handleMapSelect = (
    _areaLabel: string,
    st: string,
    city: string,
    mLat: number,
    mLng: number,
  ) => {
    const matchedCity = getLocationsForState(st).find((c) => c.name === city);
    setSelectedState(st);
    setSelectedCity(city);
    setSelectedArea(matchedCity?.areas[0] || city);
    setCustomArea('');
    setIsCustomArea(false);
    setLat(mLat);
    setLng(mLng);
  };

  const handleUseGps = () => {
    setError('');
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Math.round(pos.coords.latitude * 10000) / 10000);
        setLng(Math.round(pos.coords.longitude * 10000) / 10000);
        setGpsStatus('captured');
        pushToast('GPS location captured', 'success');
      },
      () => {
        setGpsStatus('denied');
      },
      { timeout: 8000 },
    );
  };

  const handleWorkerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (isCustomArea && !customArea.trim()) {
      setError(`Please enter your specific area or street in ${selectedCity}.`);
      return;
    }
    if (workEndTime <= workStartTime) {
      setError('Closing time must be later than start time.');
      return;
    }
    if (skills.length === 0) {
      setError('Select at least one skill.');
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || account.name,
        ...(currentPhoto ? { photoUrl: currentPhoto } : {}),
        skills,
        experienceYears: Number(experienceYears),
        hasOwnTools,
        travelRadiusKm: Number(travelRadiusKm),
        areaName,
        lat,
        lng,
        availabilityDays,
        workStartTime,
        workEndTime,
        isActive: true,
      });
      await onSaveAccount({
        name: displayName.trim() || account.name,
        phone: phone.trim(),
        businessType: '',
        area: areaName,
        address: account.address || '',
      });
      pushToast('Profile and availability saved', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleEmployerAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (displayName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (isCustomArea && !customArea.trim()) {
      setError(`Please enter your specific area or street in ${selectedCity}.`);
      return;
    }
    setSaving(true);
    try {
      await onSaveAccount({
        name: displayName.trim(),
        phone: phone.trim(),
        businessType: account.role === 'employer' ? businessType : account.businessType || '',
        area: areaName,
        address: address.trim(),
      });
      pushToast('Profile details saved', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDocSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      const prepared = await prepareVerificationDocumentUpload(file);
      setPendingDoc(prepared);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read selected ID document.');
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!pendingDoc && !account.verificationDocUrl) {
      setError('Please upload an image (JPG/PNG/WebP) or PDF copy of your ID document.');
      return;
    }
    setVerifying(true);
    try {
      await onSubmitVerification(
        docType,
        docNote.trim(),
        pendingDoc?.dataUrl,
        pendingDoc?.filename,
      );
      setPendingDoc(null);
      pushToast('ID document uploaded and submitted for admin verification', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit verification.');
    } finally {
      setVerifying(false);
    }
  };

  const badgeText =
    account.verificationStatus === 'verified'
      ? t('verifiedBadge')
      : account.verificationStatus === 'pending'
        ? t('pendingBadge')
        : account.verificationStatus === 'rejected'
          ? t('rejectedBadge')
          : t('unverifiedBadge');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl text-slate-900">{t('profileTitle')}</h1>
          <p className="text-sm text-slate-600 mt-1">
            {isWorker
              ? t('profileSub')
              : 'Update your profile picture, contact details, and primary operating city.'}
          </p>
        </div>
        <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
          {account.verificationStatus === 'verified' ? (
            <VerifiedBadge label="ID Verified" />
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <ShieldCheck className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span>{badgeText}</span>
            </span>
          )}
          {existingProfile && existingProfile.ratingCount > 0 && (
            <span className="text-slate-500 tabular-nums">
              · {existingProfile.avgRating.toFixed(1)}/5 ({existingProfile.ratingCount})
            </span>
          )}
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {/* Profile Picture Card (All Roles) */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-emerald-200 bg-emerald-50 flex items-center justify-center">
                {currentPhoto ? (
                  <img
                    src={currentPhoto}
                    alt={account.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xl font-bold text-[#064E3B]">{initials}</span>
                )}
              </div>
              {account.verificationStatus === 'verified' && (
                <span
                  title="ID Verified"
                  className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-xs"
                >
                  <VerifiedSealIcon className="w-6 h-6" />
                </span>
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-sans font-bold text-slate-900">{account.name}</h2>
                {account.verificationStatus === 'verified' && <VerifiedBadge label="ID Verified" />}
              </div>
              <p className="text-xs text-slate-600 capitalize mt-0.5">
                {account.role.replace('-', ' ')} · {account.email}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Upload a clear headshot (JPG, PNG, or WebP) so employers and workers can recognise you easily.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="sr-only"
              aria-label="Choose profile picture file"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={photoBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>{currentPhoto ? 'Change photo' : 'Upload photo'}</span>
            </Button>
            {currentPhoto && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={photoBusy}
                onClick={handleRemovePhoto}
                className="text-red-700 border-red-200 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Remove</span>
              </Button>
            )}
          </div>
        </div>
      </Card>

      {isWorker ? (
        <form
          onSubmit={handleWorkerSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-7 space-y-6">
            <Card className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={t('fullNameLabel')} htmlFor="wp-name" required>
                  <TextInput
                    id="wp-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />
                </Field>
                <Field label={t('phoneLabel')} htmlFor="wp-phone">
                  <TextInput
                    id="wp-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 803 000 0000"
                  />
                </Field>
              </div>

              <Field label={t('yearsExp')} htmlFor="wp-exp" required>
                <TextInput
                  id="wp-exp"
                  type="number"
                  min={0}
                  max={50}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="tabular-nums"
                />
              </Field>

              <div>
                <p className="text-sm font-bold text-slate-800 mb-2">{t('mySkills')}</p>
                <div className="flex flex-wrap gap-2">
                  {SKILLS_TAXONOMY.map((skill) => {
                    const active = skills.includes(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => toggleSkill(skill.id)}
                        aria-pressed={active}
                        className={`min-h-[42px] px-3.5 py-1.5 rounded-xl border text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#047857] text-white border-[#065F46]'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {active && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        <span>{lang === 'pcm' ? skill.namePcm : skill.nameEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-3 cursor-pointer min-h-[44px] pt-1">
                <input
                  type="checkbox"
                  checked={hasOwnTools}
                  onChange={(e) => setHasOwnTools(e.target.checked)}
                  className="w-5 h-5 accent-[#047857]"
                />
                <span className="text-sm font-bold text-slate-800">{t('ownTools')}</span>
              </label>
            </Card>

            <Card className="space-y-5">
              <div>
                <p className="text-sm font-bold text-slate-800 mb-2">{t('availableDays')}</p>
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {DAYS_OF_WEEK.map((d) => {
                    const active = availabilityDays.includes(d.code);
                    return (
                      <button
                        key={d.code}
                        type="button"
                        onClick={() => toggleDay(d.code)}
                        aria-label={lang === 'pcm' ? d.labelPcm : d.labelEn}
                        aria-pressed={active}
                        className={`min-h-[44px] rounded-xl border font-bold text-sm cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#065F46] text-white border-[#064E3B]'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className="sm:hidden">{d.shortEn}</span>
                        <span className="hidden sm:inline">{d.code}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={`${t('workingHours')} (Start)`} htmlFor="wp-start">
                  <TextInput
                    id="wp-start"
                    type="time"
                    value={workStartTime}
                    onChange={(e) => setWorkStartTime(e.target.value)}
                    className="tabular-nums"
                  />
                </Field>
                <Field label={`${t('workingHours')} (End)`} htmlFor="wp-end">
                  <TextInput
                    id="wp-end"
                    type="time"
                    value={workEndTime}
                    onChange={(e) => setWorkEndTime(e.target.value)}
                    className="tabular-nums"
                  />
                </Field>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Card className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="wp-radius" className="text-sm font-bold text-slate-800">
                    {t('travelRadius')}
                  </label>
                  <span className="text-sm font-bold text-[#047857] tabular-nums">
                    up to {travelRadiusKm} km
                  </span>
                </div>
                <input
                  id="wp-radius"
                  type="range"
                  min={1}
                  max={50}
                  value={travelRadiusKm}
                  onChange={(e) => setTravelRadiusKm(Number(e.target.value))}
                  className="w-full h-2.5 accent-[#047857] cursor-pointer"
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-800">{t('locationLabel')}</span>
                  <Button type="button" variant="outline" size="sm" onClick={handleUseGps}>
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    <span>{t('useGps')}</span>
                  </Button>
                </div>
                {gpsStatus === 'captured' && (
                  <Alert tone="success">
                    {t('gpsSaved')} ({lat.toFixed(4)}, {lng.toFixed(4)})
                  </Alert>
                )}
                {gpsStatus === 'denied' && <Alert tone="warning">{t('gpsDeniedFallback')}</Alert>}

                <NigeriaLocationMap
                  selectedArea={areaName}
                  lat={lat}
                  lng={lng}
                  radiusKm={travelRadiusKm}
                  onSelectLocation={handleMapSelect}
                />

                <LocationSelectorFields
                  idPrefix="wp"
                  selectedState={selectedState}
                  selectedCity={selectedCity}
                  selectedArea={selectedArea}
                  customArea={customArea}
                  isCustomArea={isCustomArea}
                  onChange={(next) => {
                    setSelectedState(next.state);
                    setSelectedCity(next.city);
                    setSelectedArea(next.area);
                    setCustomArea(next.customArea);
                    setIsCustomArea(next.isCustomArea);
                    if (typeof next.lat === 'number' && typeof next.lng === 'number') {
                      setLat(next.lat);
                      setLng(next.lng);
                    }
                  }}
                />
              </div>

              <Button type="submit" size="lg" loading={saving} className="w-full">
                {t('saveProfile')}
              </Button>
            </Card>
          </div>
        </form>
      ) : (
        <Card>
          <form onSubmit={handleEmployerAccountSubmit} className="space-y-4">
            <h2 className="text-xl text-slate-900">Contact & Operating Location</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={t('fullNameLabel')} htmlFor="emp-name" required>
                <TextInput
                  id="emp-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </Field>
              <Field label={t('phoneLabel')} htmlFor="emp-phone">
                <TextInput
                  id="emp-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 803 000 0000"
                />
              </Field>
            </div>

            {account.role === 'employer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label={t('businessTypeLabel')} htmlFor="emp-biz">
                  <Select
                    id="emp-biz"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                  >
                    <option value="Household">Household</option>
                    <option value="Small business">Small business</option>
                    <option value="Contractor">Contractor</option>
                  </Select>
                </Field>
                <Field label="Business / site address" htmlFor="emp-addr">
                  <TextInput
                    id="emp-addr"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. 14 Allen Avenue, Ikeja"
                  />
                </Field>
              </div>
            )}

            <LocationSelectorFields
              idPrefix="emp"
              selectedState={selectedState}
              selectedCity={selectedCity}
              selectedArea={selectedArea}
              customArea={customArea}
              isCustomArea={isCustomArea}
              onChange={(next) => {
                setSelectedState(next.state);
                setSelectedCity(next.city);
                setSelectedArea(next.area);
                setCustomArea(next.customArea);
                setIsCustomArea(next.isCustomArea);
              }}
            />

            <div className="pt-2">
              <Button type="submit" size="lg" loading={saving}>
                Save profile details
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="space-y-4">
        <div>
          <h2 className="text-xl text-slate-900">{t('verifyTitle')}</h2>
          <p className="text-sm text-slate-600">{t('verifySub')}</p>
        </div>

        {account.verificationStatus === 'rejected' && account.rejectionReason && (
          <Alert tone="error" title="Admin note">
            {account.rejectionReason}
          </Alert>
        )}

        {account.verificationStatus === 'pending' && (
          <Alert tone="info" title="Pending admin review">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Your {account.verificationDocType || 'ID document'} is queued for administrator
                verification. You can upload a replacement file below if needed.
              </span>
              {account.verificationDocUrl && account.verificationDocUrl.startsWith('https://res.cloudinary.com/') && (
                <a
                  href={account.verificationDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#047857] hover:underline whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View uploaded file</span>
                </a>
              )}
            </div>
          </Alert>
        )}

        {account.verificationStatus === 'verified' ? (
          <Alert tone="success" title="ID Verified account">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Your identity ({account.verificationDocType || 'Submitted ID'}) has been verified by
                an iJobConnect administrator.
              </span>
              <VerifiedBadge label="ID Verified" />
            </div>
          </Alert>
        ) : (
          <form onSubmit={handleVerifySubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={t('docTypeLabel')} htmlFor="ver-type">
                <Select
                  id="ver-type"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                >
                  <option value="National ID / Voter Card">National ID / Voter Card</option>
                  <option value="Trade Association Card">Trade Association Card</option>
                  <option value="Business Registration / CAC">Business Registration / CAC</option>
                </Select>
              </Field>
              <Field label={t('docNoteLabel')} htmlFor="ver-note">
                <TextInput
                  id="ver-note"
                  value={docNote}
                  onChange={(e) => setDocNote(e.target.value)}
                  placeholder="e.g. NIN slip, Voter card, or CAC certificate"
                />
              </Field>
            </div>

            <div className="space-y-2">
              <label htmlFor="ver-doc-file" className="block text-sm font-bold text-slate-800">
                ID Document File (JPG, PNG, WebP, or PDF · max 5 MB)
                {!account.verificationDocUrl && <span className="text-red-700 ml-1">*</span>}
              </label>

              <input
                ref={docFileInputRef}
                id="ver-doc-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
                onChange={handleDocSelect}
                className="hidden"
              />

              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {pendingDoc ? (
                  <div className="flex items-center gap-3 min-w-0">
                    {pendingDoc.mimeType === 'application/pdf' ? (
                      <div className="w-12 h-12 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 shrink-0">
                        <FileText className="w-6 h-6" aria-hidden="true" />
                      </div>
                    ) : (
                      <img
                        src={pendingDoc.dataUrl}
                        alt="Selected ID document preview"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {pendingDoc.filename}
                      </p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {pendingDoc.mimeType === 'application/pdf' ? 'PDF document' : 'Image'} ·{' '}
                        {Math.max(1, Math.round(pendingDoc.sizeBytes / 1024))} KB ready to upload
                      </p>
                    </div>
                  </div>
                ) : account.verificationDocUrl &&
                  account.verificationDocUrl.startsWith('https://res.cloudinary.com/') ? (
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#047857] shrink-0">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {account.verificationDocFilename || 'Uploaded ID document'}
                      </p>
                      <a
                        href={account.verificationDocUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-[#047857] hover:underline inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        <span>Open current file</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-600">
                    Select a clear photo or PDF scan of your ID document to upload to Cloudinary.
                  </div>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  {pendingDoc && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setPendingDoc(null)}
                    >
                      Clear
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => docFileInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{pendingDoc || account.verificationDocUrl ? 'Replace file' : 'Choose file'}</span>
                  </Button>
                </div>
              </div>
            </div>

            <Button type="submit" variant="amber" loading={verifying}>
              {t('submitVerify')}
            </Button>
          </form>
        )}
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-sans font-bold text-slate-900">Account & Privacy</h2>
          <p className="text-xs text-slate-600">
            Switch workspace role, export your NDPA data, or sign out of your session.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onOpenAccountModal}>
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span>Account & Privacy</span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void onSignOut()}>
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{t('signOut')}</span>
          </Button>
        </div>
      </Card>
    </div>
  );
};
