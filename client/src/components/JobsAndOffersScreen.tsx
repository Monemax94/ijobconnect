import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, MapPin, Phone, Play, RefreshCw, Search, Star } from 'lucide-react';
import { SKILLS_TAXONOMY, getSkillLabel } from '../data/nigeria';
import type {
  JobPosting,
  Language,
  MatchingSettings,
  MatchRecord,
  MatchStatus,
  WorkerProfile,
} from '../types/ijobconnect';
import { scoreJobForWorker } from '../services/matchingEngine';
import { MatchBreakdownModal, type BreakdownData } from './MatchBreakdownModal';
import { RejectionReasonModal } from './RejectionReasonModal';
import { TradeImage, getTradeImageForSkills } from './TradeImage';
import { Alert, Button, Card, EmptyState, Field, Modal, Select, TextInput } from './ui/Primitives';
import { useToast } from './ui/Toast';

interface JobsAndOffersScreenProps {
  mode: 'jobs' | 'offers';
  t: (key: string) => string;
  lang: Language;
  workerProfile: WorkerProfile | null;
  matchingSettings?: MatchingSettings;
  openJobs: JobPosting[];
  myOffers: MatchRecord[];
  onRespondOffer: (
    match: MatchRecord,
    decision: 'accepted' | 'declined',
    reason?: string,
  ) => Promise<void>;
  onRespondOpenJob: (
    job: JobPosting,
    decision: 'accepted' | 'declined',
    reason?: string,
  ) => Promise<void>;
  onStartJob: (match: MatchRecord) => Promise<void>;
  onMarkDone: (match: MatchRecord) => Promise<void>;
  onRateEmployer: (match: MatchRecord, stars: number, review: string) => Promise<void>;
  onSubmitSurvey: (
    jobId: string,
    easyToUse: number,
    foundWorkFaster: number,
    trustPlatform: number,
    comment: string,
  ) => Promise<void>;
  onRefresh: () => Promise<void>;
  onSwitchMode: (mode: 'jobs' | 'offers') => void;
  onGoToProfile: () => void;
}

export const JobsAndOffersScreen: React.FC<JobsAndOffersScreenProps> = ({
  mode,
  t,
  lang,
  workerProfile,
  matchingSettings,
  openJobs,
  myOffers,
  onRespondOffer,
  onRespondOpenJob,
  onStartJob,
  onMarkDone,
  onRateEmployer,
  onSubmitSurvey,
  onRefresh,
  onSwitchMode,
  onGoToProfile,
}) => {
  const { pushToast } = useToast();
  const [filter, setFilter] = useState<'all' | 'today' | '5km' | 'pay8k'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [skillFilter, setSkillFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'score' | 'distance' | 'pay'>('score');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [breakdown, setBreakdown] = useState<BreakdownData | null>(null);
  const [rejectTarget, setRejectTarget] = useState<
    { type: 'offer'; match: MatchRecord } | { type: 'job'; job: JobPosting } | null
  >(null);

  const [ratingMatch, setRatingMatch] = useState<MatchRecord | null>(null);
  const [stars, setStars] = useState(5);
  const [review, setReview] = useState('');

  const [surveyJobId, setSurveyJobId] = useState<string | null>(null);
  const [easyToUse, setEasyToUse] = useState(5);
  const [foundWorkFaster, setFoundWorkFaster] = useState(5);
  const [trustPlatform, setTrustPlatform] = useState(5);
  const [surveyComment, setSurveyComment] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);

  const skillFilterGroups = useMemo(() => {
    const groups = new Map<string, { id: string; label: string }[]>();
    const knownIds = new Set<string>();
    for (const s of SKILLS_TAXONOMY) {
      knownIds.add(s.id.toLowerCase());
      const list = groups.get(s.trade) || [];
      list.push({ id: s.id, label: lang === 'pcm' ? s.namePcm : s.nameEn });
      groups.set(s.trade, list);
    }

    const customSeen = new Set<string>();
    const customItems: { id: string; label: string }[] = [];
    for (const job of openJobs) {
      for (const rawSkill of job.requiredSkills) {
        const key = rawSkill.trim().toLowerCase();
        if (key && !knownIds.has(key) && !customSeen.has(key)) {
          customSeen.add(key);
          customItems.push({ id: rawSkill.trim(), label: rawSkill.trim() });
        }
      }
    }
    if (customItems.length > 0) {
      groups.set('Other posted skills', customItems);
    }
    return Array.from(groups.entries());
  }, [openJobs, lang]);

  const rankedJobs = useMemo(() => {
    const withScores = openJobs.map((job) => ({
      job,
      ...scoreJobForWorker(job, workerProfile, matchingSettings),
    }));

    const filtered = withScores.filter((item) => {
      if (filter === 'today' && item.job.dateStr !== todayStr) return false;
      if (filter === '5km' && item.distanceKm > 5) return false;
      if (filter === 'pay8k' && item.job.payPerDay < 8000) return false;
      if (
        skillFilter !== 'all' &&
        !item.job.requiredSkills.some((s) => s.trim().toLowerCase() === skillFilter.toLowerCase())
      ) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const skillText = item.job.requiredSkills.map((s) => getSkillLabel(s, lang)).join(' ');
        const hay = `${item.job.title} ${item.job.areaName} ${item.job.employerName} ${skillText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
      if (sortBy === 'pay') return b.job.payPerDay - a.job.payPerDay;
      return b.score - a.score || a.distanceKm - b.distanceKm;
    });

    return filtered;
  }, [openJobs, workerProfile, matchingSettings, filter, skillFilter, searchTerm, sortBy, todayStr, lang]);

  const sortedOffers = useMemo(() => {
    return [...myOffers].sort((a, b) => b.score - a.score);
  }, [myOffers]);

  const handleDecision = async (
    match: MatchRecord,
    decision: 'accepted' | 'declined',
    reason?: string,
  ) => {
    setError('');
    setBusyId(match.id);
    try {
      await onRespondOffer(match, decision, reason);
      pushToast(
        decision === 'accepted'
          ? `Accepted "${match.jobTitle}". Waiting for employer confirmation.`
          : `Rejected offer for "${match.jobTitle}".`,
        decision === 'accepted' ? 'success' : 'info',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update offer.');
      throw err;
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenJobDecision = async (
    job: JobPosting,
    decision: 'accepted' | 'declined',
    reason?: string,
  ) => {
    setError('');
    setBusyId(job.id);
    try {
      await onRespondOpenJob(job, decision, reason);
      pushToast(
        decision === 'accepted'
          ? `Accepted "${job.title}". Employer has been notified.`
          : `Rejected "${job.title}".`,
        decision === 'accepted' ? 'success' : 'info',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to respond to job.');
      throw err;
    } finally {
      setBusyId(null);
    }
  };

  const handleStartJob = async (match: MatchRecord) => {
    setError('');
    setBusyId(match.id);
    try {
      await onStartJob(match);
      pushToast(`Started "${match.jobTitle}" on site! Employer notified.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start job.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkDone = async (match: MatchRecord) => {
    setError('');
    setBusyId(match.id);
    try {
      await onMarkDone(match);
      pushToast(`Marked "${match.jobTitle}" as done! Waiting for employer confirmation.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark job done.');
    } finally {
      setBusyId(null);
    }
  };

  const getMatchStatusLabel = (status: MatchStatus): string => {
    switch (status) {
      case 'offered':
        return t('statusOffered');
      case 'accepted':
        return t('statusAccepted');
      case 'declined':
        return t('statusDeclined');
      case 'rejected':
        return t('statusRejected');
      case 'confirmed':
        return t('statusConfirmed');
      case 'in_progress':
        return t('statusInProgress');
      case 'completed':
        return t('statusCompleted');
      default:
        return status;
    }
  };

  const handleSaveRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingMatch) return;
    setBusyId(ratingMatch.id);
    try {
      await onRateEmployer(ratingMatch, stars, review);
      pushToast('Employer rating saved', 'success');
      const completedJobId = ratingMatch.jobId;
      setRatingMatch(null);
      setReview('');
      setSurveyJobId(completedJobId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save rating.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSurveySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!surveyJobId) return;
    setBusyId(surveyJobId);
    try {
      await onSubmitSurvey(surveyJobId, easyToUse, foundWorkFaster, trustPlatform, surveyComment);
      pushToast('Pilot feedback submitted. Thank you!', 'success');
      setSurveyJobId(null);
      setSurveyComment('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit survey.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl text-slate-900">
            {mode === 'offers' ? t('offersTitle') : t('jobsNearYou')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t('offersSub')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => onSwitchMode('jobs')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                mode === 'jobs'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('navJobs')} ({rankedJobs.length})
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('offers')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                mode === 'offers'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('navOffers')} ({sortedOffers.length})
            </button>
          </div>
          <Button
            variant="outline"
            size="sm"
            loading={busyId === 'refresh'}
            onClick={async () => {
              setBusyId('refresh');
              try {
                await onRefresh();
              } finally {
                setBusyId(null);
              }
            }}
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          {!workerProfile && (
            <Button variant="amber" onClick={onGoToProfile}>
              {t('tileMyProfile')}
            </Button>
          )}
        </div>
      </div>

      {!workerProfile && (
        <Alert tone="warning" title="Complete your worker profile">
          Set your skills, available days, and city/state location so the matching engine calculates your personal score and dispatches offers.
        </Alert>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      {mode === 'jobs' && (
        <>
          <Card className="p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <TextInput
                  aria-label="Search jobs by title or area"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search trade, area, or employer..."
                  className="pl-10"
                />
              </div>
              <div className="md:col-span-4">
                <Select
                  aria-label="Filter by skill"
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                >
                  <option value="all">All skills</option>
                  {skillFilterGroups.map(([trade, items]) => (
                    <optgroup key={trade} label={trade}>
                      {items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </div>
              <div className="md:col-span-3">
                <Select
                  aria-label="Sort jobs"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'score' | 'distance' | 'pay')}
                >
                  <option value="score">Sort: Best match</option>
                  <option value="distance">Sort: Closest km</option>
                  <option value="pay">Sort: Highest pay</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', t('filterAll')],
                  ['today', t('filterToday')],
                  ['5km', t('filterWithin5')],
                  ['pay8k', t('filterHighPay')],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    filter === key
                      ? 'bg-[#064E3B] text-white border-[#064E3B]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </Card>

          {rankedJobs.length === 0 ? (
            <EmptyState
              title={t('noDataYet')}
              description="No open jobs match your current filters right now."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rankedJobs.map(({ job, score, distanceKm, sSkill, sAvail, sDist, sReq }) => {
                const matchingOffer = myOffers.find((m) => m.jobId === job.id);
                const matchPct = Math.round(score * 100);
                const tradePhoto = getTradeImageForSkills(job.requiredSkills);
                return (
                  <Card key={job.id} className="p-0 overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className="h-36 w-full bg-slate-100 relative overflow-hidden">
                        <TradeImage
                          src={tradePhoto.src}
                          alt={tradePhoto.alt}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent flex items-end justify-between p-4">
                          <span className="text-xs font-bold text-amber-300">
                            {job.areaName}
                            {workerProfile ? ` · ${distanceKm} ${t('kmAway')}` : ''}
                          </span>
                          <span className="text-base font-bold text-white tabular-nums">
                            ₦{job.payPerDay.toLocaleString()}
                            <span className="text-xs font-normal text-slate-200">{t('perDay')}</span>
                          </span>
                        </div>
                      </div>

                      <div className="p-5 space-y-2.5">
                        <div>
                          <h2 className="text-lg font-sans font-bold text-slate-900">
                            {job.title}
                          </h2>
                          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                            {job.employerName} · {job.dateStr} · {job.startTime}–{job.endTime}
                          </p>
                        </div>

                        <p className="text-xs text-slate-700">
                          {job.requiredSkills.map((id) => getSkillLabel(id, lang)).join(' · ')}
                        </p>

                        {job.description && (
                          <p className="text-sm text-slate-700 leading-snug">{job.description}</p>
                        )}

                        {workerProfile && (
                          <div className="pt-1">
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#047857] rounded-full"
                                style={{ width: `${matchPct}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {matchingOffer &&
                          (matchingOffer.status === 'confirmed' ||
                            matchingOffer.status === 'in_progress' ||
                            matchingOffer.status === 'completed') && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-2.5 space-y-1">
                              <p className="text-xs font-bold text-[#064E3B]">
                                {lang === 'pcm'
                                  ? 'Work approved — Call employer for site directions'
                                  : 'Approved — Employer contact for site directions'}
                              </p>
                              {matchingOffer.employerPhone ? (
                                <a
                                  href={`tel:${matchingOffer.employerPhone.replace(/[^+\d]/g, '')}`}
                                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#047857] hover:underline tabular-nums"
                                >
                                  <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>{matchingOffer.employerPhone}</span>
                                </a>
                              ) : (
                                <p className="text-xs text-slate-600">
                                  Employer phone number not listed on profile.
                                </p>
                              )}
                              {(matchingOffer.addressNote || job.addressNote) && (
                                <p className="text-xs text-slate-700 flex items-start gap-1.5">
                                  <MapPin
                                    className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>{matchingOffer.addressNote || job.addressNote}</span>
                                </p>
                              )}
                            </div>
                          )}
                        {matchingOffer?.rejectionReason &&
                          (matchingOffer.status === 'declined' ||
                            matchingOffer.status === 'rejected') && (
                            <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                              <span className="font-bold">
                                {matchingOffer.rejectedBy === 'employer'
                                  ? 'Employer note: '
                                  : 'Your rejection reason: '}
                              </span>
                              {matchingOffer.rejectionReason}
                            </p>
                          )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/50">
                      <button
                        type="button"
                        onClick={() =>
                          setBreakdown({
                            title: job.title,
                            score,
                            sSkill,
                            sAvail,
                            sDist,
                            sReq,
                            distanceKm,
                          })
                        }
                        className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-bold text-[#065F46] hover:underline cursor-pointer tabular-nums"
                      >
                        <HelpCircle className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {t('matchScore')} {matchPct}%
                        </span>
                      </button>

                      {matchingOffer ? (
                        matchingOffer.status === 'offered' ? (
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              loading={busyId === matchingOffer.id}
                              onClick={() => setRejectTarget({ type: 'offer', match: matchingOffer })}
                            >
                              {t('declineOffer')}
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              loading={busyId === matchingOffer.id}
                              onClick={() => void handleDecision(matchingOffer, 'accepted')}
                            >
                              {t('acceptOffer')}
                            </Button>
                          </div>
                        ) : matchingOffer.status === 'confirmed' ? (
                          <Button
                            variant="amber"
                            size="sm"
                            loading={busyId === matchingOffer.id}
                            onClick={() => handleStartJob(matchingOffer)}
                          >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('startJob')}</span>
                          </Button>
                        ) : matchingOffer.status === 'in_progress' && !matchingOffer.workerDone ? (
                          <Button
                            variant="leaf"
                            size="sm"
                            loading={busyId === matchingOffer.id}
                            onClick={() => void handleMarkDone(matchingOffer)}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('markDone')}</span>
                          </Button>
                        ) : matchingOffer.status === 'in_progress' && matchingOffer.workerDone ? (
                          <span className="text-xs font-bold text-[#047857]">
                            Done — waiting for employer confirmation
                          </span>
                        ) : (
                          <span className="text-xs font-bold uppercase text-[#047857]">
                            {getMatchStatusLabel(matchingOffer.status)}
                          </span>
                        )
                      ) : job.confirmedCount < job.workersNeeded ? (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            loading={busyId === job.id}
                            onClick={() => setRejectTarget({ type: 'job', job })}
                          >
                            {t('declineOffer')}
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            loading={busyId === job.id}
                            onClick={() => void handleOpenJobDecision(job, 'accepted')}
                          >
                            {t('acceptOffer')}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 tabular-nums">
                          {Math.max(0, job.workersNeeded - job.confirmedCount)} of{' '}
                          {job.workersNeeded} open
                        </span>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {mode === 'offers' && (
        <>
          {sortedOffers.length === 0 ? (
            <EmptyState
              title={t('noDataYet')}
              description="No offers yet. Browse available jobs nearby to accept work directly, or wait for new employer matches."
              action={
                rankedJobs.length > 0 ? (
                  <Button onClick={() => onSwitchMode('jobs')}>
                    {t('navJobs')} ({rankedJobs.length})
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedOffers.map((offer) => (
                <Card key={offer.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-lg font-sans font-bold text-slate-900">
                          {offer.jobTitle}
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {offer.employerName} · {offer.areaName} ({offer.distanceKm} km)
                        </p>
                      </div>
                      <p className="text-base font-bold text-slate-900 tabular-nums shrink-0">
                        ₦{offer.payPerDay.toLocaleString()}
                        <span className="text-xs font-normal text-slate-500">{t('perDay')}</span>
                      </p>
                    </div>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {offer.dateStr} · {offer.startTime}–{offer.endTime} · Rank #{offer.rank} ·{' '}
                      <span className="font-bold uppercase text-[#047857]">
                        {getMatchStatusLabel(offer.status)}
                      </span>
                    </p>
                    {(offer.status === 'confirmed' ||
                      offer.status === 'in_progress' ||
                      offer.status === 'completed') && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-2.5 space-y-1">
                        <p className="text-xs font-bold text-[#064E3B]">
                          {lang === 'pcm'
                            ? 'Work approved — Call employer for site directions'
                            : 'Approved — Employer contact for site directions'}
                        </p>
                        {offer.employerPhone ? (
                          <a
                            href={`tel:${offer.employerPhone.replace(/[^+\d]/g, '')}`}
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#047857] hover:underline tabular-nums"
                          >
                            <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{offer.employerPhone}</span>
                          </a>
                        ) : (
                          <p className="text-xs text-slate-600">
                            Employer phone number not listed on profile.
                          </p>
                        )}
                        {offer.addressNote && (
                          <p className="text-xs text-slate-700 flex items-start gap-1.5">
                            <MapPin
                              className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{offer.addressNote}</span>
                          </p>
                        )}
                      </div>
                    )}
                    {offer.rejectionReason &&
                      (offer.status === 'declined' || offer.status === 'rejected') && (
                        <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                          <span className="font-bold">
                            {offer.rejectedBy === 'employer'
                              ? 'Employer note: '
                              : 'Your rejection reason: '}
                          </span>
                          {offer.rejectionReason}
                        </p>
                      )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() =>
                        setBreakdown({
                          title: offer.jobTitle,
                          score: offer.score,
                          sSkill: offer.sSkill,
                          sAvail: offer.sAvail,
                          sDist: offer.sDist,
                          sReq: offer.sReq,
                          distanceKm: offer.distanceKm,
                        })
                      }
                      className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-bold text-[#065F46] hover:underline cursor-pointer tabular-nums"
                    >
                      <HelpCircle className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {t('matchScore')} {Math.round(offer.score * 100)}%
                      </span>
                    </button>

                    {offer.status === 'offered' && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          loading={busyId === offer.id}
                          onClick={() => setRejectTarget({ type: 'offer', match: offer })}
                        >
                          {t('declineOffer')}
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          loading={busyId === offer.id}
                          onClick={() => void handleDecision(offer, 'accepted')}
                        >
                          {t('acceptOffer')}
                        </Button>
                      </div>
                    )}

                    {offer.status === 'accepted' && (
                      <span className="text-xs font-bold text-[#D97706]">
                        Waiting for employer acceptance
                      </span>
                    )}

                    {offer.status === 'confirmed' && (
                      <Button
                        variant="amber"
                        size="sm"
                        loading={busyId === offer.id}
                        onClick={() => handleStartJob(offer)}
                      >
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>{t('startJob')}</span>
                      </Button>
                    )}

                    {offer.status === 'in_progress' && !offer.workerDone && (
                      <Button
                        variant="leaf"
                        size="sm"
                        loading={busyId === offer.id}
                        onClick={() => void handleMarkDone(offer)}
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>{t('markDone')}</span>
                      </Button>
                    )}

                    {offer.status === 'in_progress' && offer.workerDone && (
                      <span className="text-xs font-bold text-[#047857]">
                        Marked done — waiting for employer confirmation
                      </span>
                    )}

                    {offer.status === 'rejected' && (
                      <span className="text-xs font-bold text-slate-500">
                        Not selected by employer
                      </span>
                    )}

                    {offer.status === 'completed' && !offer.employerRating && (
                      <Button variant="amber" size="sm" onClick={() => setRatingMatch(offer)}>
                        <Star className="w-4 h-4" aria-hidden="true" />
                        <span>{t('rateEmployer')}</span>
                      </Button>
                    )}

                    {offer.employerRating && (
                      <span className="text-xs font-bold text-[#065F46] tabular-nums">
                        Rated {offer.employerRating}/5
                      </span>
                    )}
                  </div>
                </Card>
              ))}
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
        title={t('rateEmployer')}
      >
        <form onSubmit={handleSaveRating} className="space-y-4">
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
          <Field label="Optional comment (payment & conduct)" htmlFor="rate-emp-note">
            <TextInput
              id="rate-emp-note"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Paid promptly at end of shift"
            />
          </Field>
          <Button type="submit" loading={busyId === ratingMatch?.id} className="w-full">
            Save rating
          </Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(surveyJobId)}
        onClose={() => setSurveyJobId(null)}
        title={t('surveyTitle')}
      >
        <form onSubmit={handleSurveySubmit} className="space-y-4">
          <p className="text-sm text-slate-600">{t('surveySub')}</p>
          {(
            [
              ['1. Easy to use (1 = hard, 5 = very easy)', easyToUse, setEasyToUse],
              ['2. Found work faster than roadside (1-5)', foundWorkFaster, setFoundWorkFaster],
              ['3. Trust the iJobConnect platform (1-5)', trustPlatform, setTrustPlatform],
            ] as const
          ).map(([label, val, setter]) => (
            <div key={label} className="space-y-1.5">
              <p className="text-sm font-bold text-slate-900">{label}</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setter(n)}
                    className={`min-w-[44px] min-h-[44px] rounded-xl border font-bold cursor-pointer ${
                      val === n
                        ? 'bg-[#047857] text-white border-[#065F46]'
                        : 'bg-white text-slate-800 border-slate-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Field label="Any suggestion?" htmlFor="survey-comment">
            <TextInput
              id="survey-comment"
              value={surveyComment}
              onChange={(e) => setSurveyComment(e.target.value)}
              placeholder="Optional feedback"
            />
          </Field>
          <Button type="submit" loading={busyId === surveyJobId} className="w-full">
            {t('submitSurvey')}
          </Button>
        </form>
      </Modal>

      <RejectionReasonModal
        open={Boolean(rejectTarget)}
        title={
          rejectTarget?.type === 'offer'
            ? `Reject "${rejectTarget.match.jobTitle}"`
            : rejectTarget?.type === 'job'
              ? `Decline "${rejectTarget.job.title}"`
              : 'Reject job'
        }
        subtitle="Your reason will be saved in our records and shared with the employer so they can select another qualified worker."
        quickReasons={[
          'Already booked for another shift on this date',
          'Distance / transport cost to site is too high',
          'Daily pay rate is lower than my standard rate',
          'Tools or skill requirements do not match my setup',
          'Unavailable at the scheduled shift hours',
        ]}
        confirmLabel="Submit rejection"
        busy={Boolean(
          rejectTarget &&
            busyId ===
              (rejectTarget.type === 'offer' ? rejectTarget.match.id : rejectTarget.job.id),
        )}
        onClose={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          if (rejectTarget.type === 'offer') {
            await handleDecision(rejectTarget.match, 'declined', reason);
          } else {
            await handleOpenJobDecision(rejectTarget.job, 'declined', reason);
          }
          setRejectTarget(null);
        }}
      />
    </div>
  );
};
