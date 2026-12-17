import React, { useState } from 'react';
import { Check, HelpCircle, History, MapPin, Minus, Plus, RefreshCw, ShieldCheck, Star, Users, XCircle } from 'lucide-react';
import {
  formatAreaLabel,
  getLocationsForState,
  getSkillLabel,
  parseAreaState,
  resolveLocationCoords,
} from '../data/nigeria';
import type {
  JobPosting,
  Language,
  MatchingSettings,
  MatchRecord,
  MatchStatus,
  UserAccount,
} from '../types/ijobconnect';
import { LocationSelectorFields } from './LocationSelectorFields';
import { NigeriaLocationMap } from './NigeriaLocationMap';
import { MatchBreakdownModal, type BreakdownData } from './MatchBreakdownModal';
import { RejectionReasonModal } from './RejectionReasonModal';
import { SkillSelectorField } from './SkillSelectorField';
import { Alert, Button, Card, EmptyState, Field, Modal, TextInput } from './ui/Primitives';
import { useToast } from './ui/Toast';

interface EmployerJobsScreenProps {
  mode: 'post-job' | 'my-jobs';
  t: (key: string) => string;
  lang: Language;
  account: UserAccount;
  matchingSettings?: MatchingSettings;
  myJobs: JobPosting[];
  employerMatches: MatchRecord[];
  onPostJob: (
    payload: Omit<
      JobPosting,
      'id' | 'confirmedCount' | 'status' | 'isSynthetic' | 'createdAt' | 'updatedAt'
    >,
  ) => Promise<{ jobId: string; matchesCreated: number }>;
  onConfirmWorker: (match: MatchRecord, job: JobPosting) => Promise<void>;
  onRejectWorker: (match: MatchRecord, job: JobPosting, reason: string) => Promise<void>;
  onMarkCompleted: (job: JobPosting, matches: MatchRecord[]) => Promise<void>;
  onCancelJob: (job: JobPosting, matches: MatchRecord[]) => Promise<void>;
  onSyncJobMatches: (job: JobPosting, existingMatches: MatchRecord[]) => Promise<number>;
  onRefresh: () => Promise<void>;
  onCloseJob: (jobId: string) => Promise<void>;
  onRateWorker: (match: MatchRecord, stars: number, review: string) => Promise<void>;
  onSwitchMode: (mode: 'post-job' | 'my-jobs') => void;
}

export const EmployerJobsScreen: React.FC<EmployerJobsScreenProps> = ({
  mode,
  t,
  lang,
  account,
  matchingSettings,
  myJobs,
  employerMatches,
  onPostJob,
  onConfirmWorker,
  onRejectWorker,
  onMarkCompleted,
  onCancelJob,
  onSyncJobMatches,
  onRefresh,
  onRateWorker,
  onSwitchMode,
}) => {
  const { pushToast } = useToast();
  const parsedLoc = parseAreaState(account.area);
  const initialCoords = resolveLocationCoords(parsedLoc.city, parsedLoc.state);
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiredSkills, setRequiredSkills] = useState<string[]>(['bricklaying']);
  const [workersNeeded, setWorkersNeeded] = useState(2);
  const [payPerDay, setPayPerDay] = useState(9000);
  const [dateStr, setDateStr] = useState(tomorrow);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:00');
  const [minExperienceYears, setMinExperienceYears] = useState(1);
  const [toolsRequired, setToolsRequired] = useState(true);

  const [selectedState, setSelectedState] = useState(parsedLoc.state);
  const [selectedCity, setSelectedCity] = useState(parsedLoc.city);
  const [selectedArea, setSelectedArea] = useState(parsedLoc.isCustomArea ? '' : parsedLoc.area);
  const [customArea, setCustomArea] = useState(parsedLoc.isCustomArea ? parsedLoc.area : '');
  const [isCustomArea, setIsCustomArea] = useState(parsedLoc.isCustomArea);
  const [addressNote, setAddressNote] = useState(account.address || '');
  const [lat, setLat] = useState(initialCoords.lat);
  const [lng, setLng] = useState(initialCoords.lng);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'captured' | 'denied'>('idle');

  const [posting, setPosting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [ratingMatch, setRatingMatch] = useState<MatchRecord | null>(null);
  const [stars, setStars] = useState(5);
  const [review, setReview] = useState('');
  const [breakdown, setBreakdown] = useState<BreakdownData | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{ match: MatchRecord; job: JobPosting } | null>(
    null,
  );
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  const chosenArea = (isCustomArea ? customArea.trim() : selectedArea) || selectedCity;
  const areaName = formatAreaLabel(chosenArea, selectedCity, selectedState);

  const getWorkerMatchStatusLabel = (status: MatchStatus): string => {
    switch (status) {
      case 'offered':
        return t('statusOffered');
      case 'accepted':
        return 'Worker accepted';
      case 'declined':
        return 'Worker rejected';
      case 'rejected':
        return 'Rejected';
      case 'confirmed':
        return 'Accepted & confirmed';
      case 'in_progress':
        return t('statusInProgress');
      case 'completed':
        return t('statusCompleted');
      default:
        return status;
    }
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
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Math.round(pos.coords.latitude * 10000) / 10000);
        setLng(Math.round(pos.coords.longitude * 10000) / 10000);
        setGpsStatus('captured');
        pushToast('Site GPS pin captured', 'success');
      },
      () => setGpsStatus('denied'),
      { timeout: 8000 },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 3) {
      setError('Enter a job title (at least 3 characters).');
      return;
    }
    if (requiredSkills.length === 0) {
      setError('Select or enter at least one required skill.');
      return;
    }
    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }
    if (payPerDay < 1000) {
      setError('Pay per day must be at least ₦1,000.');
      return;
    }
    setPosting(true);
    try {
      const res = await onPostJob({
        employerId: account.uid,
        employerName: account.name,
        businessType: account.businessType || 'Household',
        title: title.trim(),
        description: description.trim(),
        requiredSkills,
        workersNeeded,
        payPerDay: Number(payPerDay),
        dateStr,
        startTime,
        endTime,
        minExperienceYears: Number(minExperienceYears),
        toolsRequired,
        areaName,
        addressNote: addressNote.trim(),
        lat,
        lng,
      });
      setTitle('');
      setDescription('');
      pushToast(
        res.matchesCreated > 0
          ? `Job posted! Dispatched offers to ${res.matchesCreated} matched worker(s).`
          : 'Job posted! It is now live on Jobs near you.',
        'success',
      );
      onSwitchMode('my-jobs');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post job.');
    } finally {
      setPosting(false);
    }
  };

  const handleRateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingMatch) return;
    setBusyId(ratingMatch.id);
    try {
      await onRateWorker(ratingMatch, stars, review);
      pushToast('Worker rating saved', 'success');
      setRatingMatch(null);
      setReview('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save worker rating.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl text-slate-900">
            {mode === 'post-job' ? t('postJobTitle') : t('myJobsTitle')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {mode === 'post-job' ? t('postJobSub') : t('myJobsSub')}
          </p>
        </div>

        <div className="flex gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => onSwitchMode('post-job')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
              mode === 'post-job'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t('navPostJob')}
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('my-jobs')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
              mode === 'my-jobs'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t('navMyJobs')} ({myJobs.length})
          </button>
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {mode === 'post-job' && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            <Card className="space-y-5">
              <Field label={t('jobTitleLabel')} htmlFor="job-title" required>
                <TextInput
                  id="job-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t('jobTitlePlaceholder')}
                  required
                />
              </Field>

              <SkillSelectorField
                idPrefix="job-skills"
                label={t('skillsReqLabel')}
                lang={lang}
                selectedSkills={requiredSkills}
                onChange={setRequiredSkills}
                required
                helperText="Select one or more skills from the dropdown, or choose Other to type any skill not listed."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-bold text-slate-800 mb-1.5">{t('workersNeededLabel')}</p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Decrease workers"
                      onClick={() => setWorkersNeeded((w) => Math.max(1, w - 1))}
                      className="min-w-[44px] min-h-[44px] border border-slate-300 rounded-xl flex items-center justify-center bg-white hover:bg-slate-50 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="text-xl font-bold tabular-nums w-10 text-center">
                      {workersNeeded}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase workers"
                      onClick={() => setWorkersNeeded((w) => Math.min(30, w + 1))}
                      className="min-w-[44px] min-h-[44px] border border-slate-300 rounded-xl flex items-center justify-center bg-white hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <Field label={t('payPerDayLabel')} htmlFor="job-pay" required>
                  <TextInput
                    id="job-pay"
                    type="number"
                    min={1000}
                    max={200000}
                    step={500}
                    value={payPerDay}
                    onChange={(e) => setPayPerDay(Number(e.target.value))}
                    className="tabular-nums"
                    required
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label={t('jobDateLabel')} htmlFor="job-date" required>
                  <TextInput
                    id="job-date"
                    type="date"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                </Field>
                <Field label={t('startTimeLabel')} htmlFor="job-start" required>
                  <TextInput
                    id="job-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                </Field>
                <Field label={t('endTimeLabel')} htmlFor="job-end" required>
                  <TextInput
                    id="job-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <Field label={t('minExpLabel')} htmlFor="job-exp">
                  <TextInput
                    id="job-exp"
                    type="number"
                    min={0}
                    max={25}
                    value={minExperienceYears}
                    onChange={(e) => setMinExperienceYears(Number(e.target.value))}
                    className="tabular-nums"
                  />
                </Field>
                <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={toolsRequired}
                    onChange={(e) => setToolsRequired(e.target.checked)}
                    className="w-5 h-5 accent-[#047857]"
                  />
                  <span className="text-sm font-bold text-slate-800">{t('toolsReqCheck')}</span>
                </label>
              </div>

              <Field label={t('jobDescLabel')} htmlFor="job-desc">
                <TextInput
                  id="job-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Any extra instructions for workers"
                />
              </Field>
            </Card>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-800">{t('siteLocationLabel')}</span>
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
                radiusKm={matchingSettings?.radiusKm ?? 10}
                onSelectLocation={handleMapSelect}
              />

              <LocationSelectorFields
                idPrefix="job"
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

              <Field label={t('siteAddressLabel')} htmlFor="job-addr">
                <TextInput
                  id="job-addr"
                  value={addressNote}
                  onChange={(e) => setAddressNote(e.target.value)}
                  placeholder="e.g. Opposite main junction, blue gate"
                />
              </Field>

              <Button type="submit" size="lg" loading={posting} className="w-full">
                {t('postJobBtn')}
              </Button>
            </Card>
          </div>
        </form>
      )}

      {mode === 'my-jobs' && (
        <>
          {myJobs.length === 0 ? (
            <EmptyState
              title={t('noDataYet')}
              description="Post your first daily job to rank nearby workers automatically."
              action={<Button onClick={() => onSwitchMode('post-job')}>{t('navPostJob')}</Button>}
            />
          ) : (
            <div className="space-y-5">
              {myJobs.map((job) => {
                const jobMatches = employerMatches
                  .filter((m) => m.jobId === job.id)
                  .sort((a, b) => b.score - a.score || a.rank - b.rank);
                const jobIsTerminal = ['completed', 'cancelled', 'closed', 'expired', 'flagged'].includes(
                  job.status,
                );
                const activeWorkerMatches = jobMatches.filter(
                  (m) => m.status === 'confirmed' || m.status === 'in_progress',
                );
                const doneWorkerMatches = activeWorkerMatches.filter((m) => Boolean(m.workerDone));
                const canConfirmCompletion =
                  !jobIsTerminal &&
                  activeWorkerMatches.length > 0 &&
                  doneWorkerMatches.length === activeWorkerMatches.length;
                const canCancelJob = ['open', 'matched', 'confirmed'].includes(job.status);

                return (
                  <Card key={job.id} className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
                      <div>
                        <h2 className="text-xl font-sans font-bold text-slate-900">{job.title}</h2>
                        <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                          {job.areaName} · {job.dateStr} {job.startTime}–{job.endTime} · ₦
                          {job.payPerDay.toLocaleString()}/day · Confirmed {job.confirmedCount}/
                          {job.workersNeeded} ·{' '}
                          <span
                            className={`font-bold uppercase ${
                              job.status === 'cancelled' ? 'text-red-700' : 'text-[#047857]'
                            }`}
                          >
                            {job.status}
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Skills: {job.requiredSkills.map((id) => getSkillLabel(id, lang)).join(', ')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-start gap-2">
                        {!jobIsTerminal && (
                          <Button
                            variant="outline"
                            size="sm"
                            loading={busyId === `sync_${job.id}`}
                            onClick={async () => {
                              setBusyId(`sync_${job.id}`);
                              try {
                                const added = await onSyncJobMatches(job, jobMatches);
                                await onRefresh();
                                pushToast(
                                  added > 0
                                    ? `Found and matched ${added} additional worker(s)`
                                    : 'Candidate list refreshed',
                                  added > 0 ? 'success' : 'info',
                                );
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Refresh matches</span>
                          </Button>
                        )}
                        {!jobIsTerminal && (
                          <div className="flex flex-col items-end gap-1">
                            <Button
                              variant="leaf"
                              size="sm"
                              disabled={!canConfirmCompletion}
                              loading={busyId === job.id}
                              title={
                                canConfirmCompletion
                                  ? 'Confirm job completion'
                                  : 'Active only after the worker clicks Done'
                              }
                              onClick={async () => {
                                setBusyId(job.id);
                                try {
                                  await onMarkCompleted(job, jobMatches);
                                  pushToast(`Confirmed completion for "${job.title}"`, 'success');
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                            >
                              <Check className="w-4 h-4" aria-hidden="true" />
                              <span>{t('markCompleted')}</span>
                            </Button>
                            {!canConfirmCompletion && (
                              <span className="text-[11px] font-medium text-slate-500">
                                {activeWorkerMatches.length === 0
                                  ? 'Accept a worker first'
                                  : `Waiting for worker to click Done (${doneWorkerMatches.length}/${activeWorkerMatches.length})`}
                              </span>
                            )}
                          </div>
                        )}
                        {canCancelJob &&
                          (confirmCancelId === job.id ? (
                            <div className="flex items-center gap-1.5">
                              <Button
                                variant="danger"
                                size="sm"
                                loading={busyId === job.id}
                                onClick={async () => {
                                  setBusyId(job.id);
                                  try {
                                    await onCancelJob(job, jobMatches);
                                    setConfirmCancelId(null);
                                    pushToast(`Cancelled "${job.title}"`, 'info');
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                              >
                                Confirm cancel
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmCancelId(null)}
                              >
                                Keep
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmCancelId(job.id)}
                              className="text-red-700 border-red-300 hover:bg-red-50"
                            >
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                              <span>{t('cancelJob')}</span>
                            </Button>
                          ))}
                      </div>
                    </div>

                    {jobMatches.length === 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
                        <p className="text-sm text-slate-600">
                          No workers matched yet. Click Find matched workers to scan active profiles, or wait for workers to accept from Jobs near you.
                        </p>
                        {!jobIsTerminal && (
                          <Button
                            variant="primary"
                            size="sm"
                            loading={busyId === `sync_${job.id}`}
                            onClick={async () => {
                              setBusyId(`sync_${job.id}`);
                              try {
                                const added = await onSyncJobMatches(job, jobMatches);
                                await onRefresh();
                                pushToast(
                                  added > 0
                                    ? `Matched ${added} worker(s) sorted by score`
                                    : 'No active matching workers found yet.',
                                  added > 0 ? 'success' : 'info',
                                );
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            <Users className="w-4 h-4" aria-hidden="true" />
                            <span>Find matched workers</span>
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                          All qualified &amp; matched workers ({jobMatches.length}) — ranked by match %
                        </p>
                        {!jobIsTerminal &&
                          job.confirmedCount < job.workersNeeded &&
                          jobMatches.some((m) => m.status === 'declined') && (
                            <Alert tone="warning">
                              One or more workers declined this shift. Review the remaining qualified
                              workers below and accept any candidate of your choice.
                            </Alert>
                          )}
                        <div className="divide-y divide-slate-100">
                          {jobMatches.map((m, idx) => {
                            const scorePct = Math.round(m.score * 100);
                            const historyOpen = expandedHistoryId === m.id;
                            return (
                              <div
                                key={m.id}
                                className="py-3 first:pt-1 last:pb-0 space-y-2"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <p className="font-bold text-slate-900">
                                        #{idx + 1} {m.workerName}
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setBreakdown({
                                            title: `${job.title} — ${m.workerName}`,
                                            score: m.score,
                                            sSkill: m.sSkill,
                                            sAvail: m.sAvail,
                                            sDist: m.sDist,
                                            sReq: m.sReq,
                                            distanceKm: m.distanceKm,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-bold text-[#065F46] hover:bg-emerald-100 cursor-pointer tabular-nums"
                                      >
                                        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>{scorePct}% match</span>
                                      </button>
                                      {m.workerVerified && (
                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#047857]">
                                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                          <span>ID Verified</span>
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 tabular-nums">
                                      <span>{m.distanceKm} km</span>
                                      {typeof m.workerExperienceYears === 'number' && (
                                        <span>· {m.workerExperienceYears} yrs exp</span>
                                      )}
                                      {m.workerHasOwnTools && <span>· Own tools</span>}
                                      {typeof m.workerRatingCount === 'number' &&
                                        m.workerRatingCount > 0 &&
                                        typeof m.workerAvgRating === 'number' && (
                                          <span>
                                            · ★ {m.workerAvgRating.toFixed(1)} ({m.workerRatingCount})
                                          </span>
                                        )}
                                      <span>
                                        · Status:{' '}
                                        <strong
                                          className={`uppercase ${
                                            m.status === 'in_progress'
                                              ? 'text-[#D97706]'
                                              : m.status === 'confirmed' || m.status === 'completed'
                                                ? 'text-[#047857]'
                                                : m.status === 'rejected' || m.status === 'declined'
                                                  ? 'text-red-700'
                                                  : 'text-slate-900'
                                          }`}
                                        >
                                          {getWorkerMatchStatusLabel(m.status)}
                                        </strong>
                                      </span>
                                    </div>
                                    {m.workerSkills && m.workerSkills.length > 0 && (
                                      <p className="text-xs text-slate-500">
                                        Skills:{' '}
                                        {m.workerSkills
                                          .slice(0, 4)
                                          .map((id) => getSkillLabel(id, lang))
                                          .join(', ')}
                                        {m.workerSkills.length > 4
                                          ? ` +${m.workerSkills.length - 4}`
                                          : ''}
                                      </p>
                                    )}
                                    {m.rejectionReason &&
                                      (m.status === 'declined' || m.status === 'rejected') && (
                                        <p className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 inline-block">
                                          {m.rejectedBy === 'worker'
                                            ? "Worker's rejection reason: "
                                            : 'Rejection reason: '}
                                          {m.rejectionReason}
                                        </p>
                                      )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    {!jobIsTerminal &&
                                      (m.status === 'offered' || m.status === 'accepted') && (
                                        <>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            loading={busyId === m.id}
                                            onClick={() => setRejectTarget({ match: m, job })}
                                            className="text-red-700 border-red-300 hover:bg-red-50"
                                          >
                                            {t('rejectWorker')}
                                          </Button>
                                          {job.confirmedCount < job.workersNeeded && (
                                            <Button
                                              variant="primary"
                                              size="sm"
                                              loading={busyId === m.id}
                                              onClick={async () => {
                                                setBusyId(m.id);
                                                try {
                                                  await onConfirmWorker(m, job);
                                                  pushToast(`Accepted ${m.workerName}`, 'success');
                                                } finally {
                                                  setBusyId(null);
                                                }
                                              }}
                                            >
                                              {t('confirmWorker')}
                                            </Button>
                                          )}
                                        </>
                                      )}
                                    {m.status === 'confirmed' && (
                                      <span className="text-xs font-bold text-[#047857]">
                                        Waiting for worker to start on site
                                      </span>
                                    )}
                                    {m.status === 'in_progress' && !m.workerDone && (
                                      <span className="text-xs font-bold text-[#D97706]">
                                        Working on site
                                      </span>
                                    )}
                                    {m.status === 'in_progress' && m.workerDone && (
                                      <span className="text-xs font-bold text-[#047857]">
                                        Worker clicked Done — ready to confirm
                                      </span>
                                    )}
                                    {m.status === 'completed' && !m.workerRating && (
                                      <Button
                                        variant="amber"
                                        size="sm"
                                        onClick={() => setRatingMatch(m)}
                                      >
                                        <Star className="w-4 h-4" aria-hidden="true" />
                                        <span>{t('rateWorker')}</span>
                                      </Button>
                                    )}
                                    {m.workerRating && (
                                      <span className="text-xs font-bold text-[#065F46] tabular-nums">
                                        Rated {m.workerRating}/5
                                      </span>
                                    )}
                                    {m.actionHistory && m.actionHistory.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedHistoryId(historyOpen ? null : m.id)
                                        }
                                        className="min-h-[34px] px-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                                      >
                                        <History className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>History ({m.actionHistory.length})</span>
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {historyOpen && m.actionHistory && m.actionHistory.length > 0 && (
                                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 space-y-1">
                                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                      Recorded activity log
                                    </p>
                                    {m.actionHistory.map((entry, hIdx) => (
                                      <p
                                        key={`${m.id}_h_${hIdx}`}
                                        className="text-xs text-slate-700 leading-snug"
                                      >
                                        <span className="font-bold capitalize">
                                          {entry.action.replace(/_/g, ' ')}
                                        </span>
                                        {entry.actorName ? ` by ${entry.actorName}` : ''}
                                        {entry.reason ? ` — "${entry.reason}"` : ''}
                                      </p>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <MatchBreakdownModal
        breakdown={breakdown}
        settings={matchingSettings}
        onClose={() => setBreakdown(null)}
        titlePrefix={t('whyMatched')}
      />

      <Modal
        open={Boolean(ratingMatch)}
        onClose={() => setRatingMatch(null)}
        title={ratingMatch ? `${t('rateWorker')} — ${ratingMatch.workerName}` : ''}
      >
        <form onSubmit={handleRateSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStars(n)}
                className={`min-w-[44px] min-h-[44px] rounded-xl border font-bold cursor-pointer ${
                  stars >= n
                    ? 'bg-[#F59E0B] text-slate-900 border-[#D97706]'
                    : 'bg-white text-slate-600 border-slate-300'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <Field label="Optional comment (punctuality & work quality)" htmlFor="rate-wkr-note">
            <TextInput
              id="rate-wkr-note"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Arrived on time and finished neatly"
            />
          </Field>
          <Button type="submit" loading={busyId === ratingMatch?.id} className="w-full">
            Save rating
          </Button>
        </form>
      </Modal>

      <RejectionReasonModal
        open={Boolean(rejectTarget)}
        title={
          rejectTarget ? `Reject ${rejectTarget.match.workerName}` : 'Reject worker'
        }
        subtitle="State why this candidate is not selected. Your reason is permanently recorded and shared with the worker."
        quickReasons={[
          'Selected another qualified worker',
          'Skills do not fully fit this site job',
          'Location is too far from the site',
          'Schedule or arrival time mismatch',
        ]}
        confirmLabel="Confirm rejection"
        busy={Boolean(rejectTarget && busyId === rejectTarget.match.id)}
        onClose={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          const { match, job } = rejectTarget;
          setBusyId(match.id);
          try {
            await onRejectWorker(match, job, reason);
            pushToast(`Rejected ${match.workerName}`, 'info');
            setRejectTarget(null);
          } finally {
            setBusyId(null);
          }
        }}
      />
    </div>
  );
};
