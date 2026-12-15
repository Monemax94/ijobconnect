import React, { useState } from 'react';
import { formatAreaLabel, parseAreaState } from '../data/nigeria';
import type { Language, UserAccount, UserRole } from '../types/ijobconnect';
import { LocationSelectorFields } from './LocationSelectorFields';
import { Alert, Button, Card, Field, Select, TextInput } from './ui/Primitives';
import { useToast } from './ui/Toast';

interface OnboardingScreenProps {
  t: (key: string) => string;
  lang: Language;
  defaultName: string;
  defaultEmail: string;
  existingAccount: UserAccount | null;
  onSave: (data: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    businessType: string;
    area: string;
    address: string;
    consentAccepted: boolean;
    assistedByResearcher: boolean;
  }) => Promise<void>;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  t,
  defaultName,
  defaultEmail,
  existingAccount,
  onSave,
}) => {
  const { pushToast } = useToast();
  const parsedInitial = parseAreaState(existingAccount?.area);
  const [role, setRole] = useState<UserRole>(
    existingAccount?.role === 'employer' ? 'employer' : 'job-seeker',
  );
  const [name, setName] = useState(existingAccount?.name || defaultName || '');
  const [phone, setPhone] = useState(existingAccount?.phone || '');
  const [selectedState, setSelectedState] = useState(parsedInitial.state);
  const [selectedCity, setSelectedCity] = useState(parsedInitial.city);
  const [selectedArea, setSelectedArea] = useState(
    parsedInitial.isCustomArea ? '' : parsedInitial.area,
  );
  const [customArea, setCustomArea] = useState(
    parsedInitial.isCustomArea ? parsedInitial.area : '',
  );
  const [isCustomArea, setIsCustomArea] = useState(parsedInitial.isCustomArea);
  const [businessType, setBusinessType] = useState(existingAccount?.businessType || 'Household');
  const [address, setAddress] = useState(existingAccount?.address || '');
  const [consentAccepted, setConsentAccepted] = useState(existingAccount?.consentAccepted ?? false);
  const [assistedByResearcher, setAssistedByResearcher] = useState(
    existingAccount?.assistedByResearcher ?? false,
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (isCustomArea && !customArea.trim()) {
      setError(`Please enter your specific area or street in ${selectedCity}.`);
      return;
    }
    if (!consentAccepted) {
      setError('Please accept the pilot data consent notice to continue.');
      return;
    }
    setSaving(true);
    const chosenArea = (isCustomArea ? customArea.trim() : selectedArea) || selectedCity;
    const resolvedArea = formatAreaLabel(chosenArea, selectedCity, selectedState);
    try {
      await onSave({
        name: name.trim(),
        email: defaultEmail,
        phone: phone.trim(),
        role,
        businessType: role === 'employer' ? businessType : '',
        area: resolvedArea,
        address: role === 'employer' ? address.trim() : '',
        consentAccepted,
        assistedByResearcher,
      });
      pushToast('Account saved', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 px-4">
      <Card>
        <h1 className="text-2xl text-slate-900 mb-1">{t('onboardingTitle')}</h1>
        <p className="text-sm text-slate-600 mb-5">{t('onboardingSub')}</p>

        {error && (
          <div className="mb-4">
            <Alert tone="error">{error}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => setRole('job-seeker')}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                role === 'job-seeker'
                  ? 'bg-[#047857] text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t('roleJobSeeker')}
            </button>
            <button
              type="button"
              onClick={() => setRole('employer')}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                role === 'employer'
                  ? 'bg-[#047857] text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t('roleEmployer')}
            </button>
          </div>

          <Field label={t('fullNameLabel')} htmlFor="onb-name" required>
            <TextInput
              id="onb-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Monday Odoh"
              required
            />
          </Field>

          <Field label={t('phoneLabel')} htmlFor="onb-phone" hint={t('phoneHint')}>
            <TextInput
              id="onb-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234 803 000 0000"
            />
          </Field>

          <LocationSelectorFields
            idPrefix="onb"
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

          {role === 'employer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={t('businessTypeLabel')} htmlFor="onb-biz">
                <Select
                  id="onb-biz"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                >
                  <option value="Household">Household</option>
                  <option value="Small business">Small business</option>
                  <option value="Contractor">Contractor</option>
                </Select>
              </Field>
              <Field label="Business / site address" htmlFor="onb-addr">
                <TextInput
                  id="onb-addr"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 14 Allen Avenue, Ikeja"
                />
              </Field>
            </div>
          )}

          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-2.5">
            <label className="flex items-start gap-3 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-[#047857] shrink-0"
              />
              <span className="text-sm text-slate-900 leading-snug">{t('consentText')}</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer min-h-[40px] pt-2 border-t border-amber-200">
              <input
                type="checkbox"
                checked={assistedByResearcher}
                onChange={(e) => setAssistedByResearcher(e.target.checked)}
                className="w-4 h-4 accent-[#047857] shrink-0"
              />
              <span className="text-xs font-bold text-slate-700">{t('assistedCheck')}</span>
            </label>
          </div>

          <Button type="submit" size="lg" loading={saving} className="w-full">
            {t('saveAccount')}
          </Button>
        </form>
      </Card>
    </div>
  );
};
