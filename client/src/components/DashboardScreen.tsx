import React, { useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  MapPin,
  Play,
  PlusCircle,
  ShieldCheck,
  Sliders,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { getSkillLabel } from '../data/nigeria';
import { scoreJobForWorker } from '../services/matchingEngine';
import type {
  AppNotification,
  AppRoute,
  JobPosting,
  Language,
  MatchingSettings,
  MatchRecord,
  UserAccount,
  WorkerProfile,
} from '../types/ijobconnect';
import { TRADE_IMAGES, TradeImage, getTradeImageForSkills } from './TradeImage';
import { Alert, Button, Card } from './ui/Primitives';
import { useToast } from './ui/Toast';

interface DashboardScreenProps {
  t: (key: string) => string;
  lang: Language;
  account: UserAccount;
  workerProfile: WorkerProfile | null;
  matchingSettings: MatchingSettings;
  openJobs: JobPosting[];
  myJobs: JobPosting[];
  myOffers: MatchRecord[];
  employerMatches: MatchRecord[];
  notifications: AppNotification[];
  isAdmin: boolean;
  loginSuccessNotice: string;
  onDismissLoginNotice: () => void;
  onNavigate: (route: AppRoute) => void;
  onRespondOffer: (match: MatchRecord, decision: 'accepted' | 'declined') => Promise<void>;
  onStartJob: (match: MatchRecord) => Promise<void>;
  onConfirmWorker: (match: MatchRecord, job: JobPosting) => Promise<void>;
  onMarkNotificationRead: (notifId: string) => Promise<void>;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  t,
  lang,
  account,
  workerProfile,
  matchingSettings,
  openJobs,
  myJobs,
  myOffers,
  employerMatches,
  notifications,
  isAdmin,
  loginSuccessNotice,
  onDismissLoginNotice,
  onNavigate,
  onRespondOffer,
  onStartJob,
  onConfirmWorker,
  onMarkNotificationRead,
}) => {
  const { pushToast } = useToast();
  const toastedNoticeRef = useRef('');
  const isPidgin = lang === 'pcm';

  useEffect(() => {
    if (loginSuccessNotice && toastedNoticeRef.current !== loginSuccessNotice) {
      toastedNoticeRef.current = loginSuccessNotice;
      pushToast(loginSuccessNotice, 'success');
    }
  }, [loginSuccessNotice, pushToast]);

  const isEmployer = account.role === 'employer';
  const isAdminAccount = account.role === 'admin' || isAdmin;

  const topMatchedJobs = useMemo(() => {
    return openJobs
      .map((job) => ({
        job,
        ...scoreJobForWorker(job, workerProfile, matchingSettings),
      }))
      .sort((a, b) => b.score - a.score || a.distanceKm - b.distanceKm)
      .slice(0, 3);
  }, [openJobs, workerProfile, matchingSettings]);

  const activeWorkerOffers = useMemo(
    () =>
      myOffers.filter((m) =>
        ['offered', 'accepted', 'confirmed', 'in_progress'].includes(m.status),
      ),
    [myOffers],
  );

  const completedWorkerJobs = useMemo(
    () => myOffers.filter((m) => m.status === 'completed').length,
    [myOffers],
  );

  const activeEmployerJobs = useMemo(
    () => myJobs.filter((j) => ['open', 'matched', 'confirmed'].includes(j.status)),
    [myJobs],
  );

  const awaitingEmployerConfirmation = useMemo(
    () => employerMatches.filter((m) => m.status === 'accepted'),
    [employerMatches],
  );

  const totalConfirmedHands = useMemo(
    () => myJobs.reduce((sum, j) => sum + (j.confirmedCount || 0), 0),
    [myJobs],
  );

  const completedEmployerJobs = useMemo(
    () => myJobs.filter((j) => j.status === 'completed').length,
    [myJobs],
  );

  const unreadNotifications = notifications.filter((n) => !n.read);

  const kpis = isEmployer
    ? [
        { label: isPidgin ? 'Active work' : 'Active shifts', value: String(activeEmployerJobs.length) },
        { label: isPidgin ? 'Workers match' : 'Matched candidates', value: String(employerMatches.length) },
        { label: isPidgin ? 'Confirmed hands' : 'Confirmed workers', value: String(totalConfirmedHands) },
        { label: isPidgin ? 'Completed' : 'Completed shifts', value: String(completedEmployerJobs) },
      ]
    : [
        { label: isPidgin ? 'Active offers' : 'Active offers', value: String(activeWorkerOffers.length) },
        { label: isPidgin ? 'Open work' : 'Open shifts nearby', value: String(openJobs.length) },
        { label: isPidgin ? 'Work done' : 'Completed shifts', value: String(completedWorkerJobs) },
        {
          label: isPidgin ? 'My rating' : 'Worker rating',
          value:
            workerProfile && workerProfile.ratingCount > 0
              ? `${workerProfile.avgRating.toFixed(1)} / 5`
              : 'New',
        },
      ];

  const heroImage = isEmployer
    ? TRADE_IMAGES.employerBriefing
    : isAdminAccount
      ? TRADE_IMAGES.hero
      : TRADE_IMAGES.workerPhone;

  const heroAlt = isEmployer
    ? 'Nigerian contractor discussing daily site work with tradespeople'
    : 'Nigerian artisan checking shift match alert on his smartphone';

  const verificationLabel =
    account.verificationStatus === 'verified'
      ? t('verifiedBadge')
      : account.verificationStatus === 'pending'
        ? t('pendingBadge')
        : account.verificationStatus === 'rejected'
          ? t('rejectedBadge')
          : t('unverifiedBadge');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {loginSuccessNotice && (
        <div
          role="status"
          className="border border-emerald-300 bg-emerald-50 text-emerald-950 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#064E3B]">{loginSuccessNotice}</p>
              <p className="text-xs text-emerald-900/80">
                {isPidgin
                  ? 'Your workspace don ready. Check your updates below.'
                  : 'Your workspace is ready. Review your shifts, offers, and profile below.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissLoginNotice}
            aria-label="Dismiss login message"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#064E3B] hover:bg-emerald-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Workspace Header Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 hero-emerald-surface rounded-2xl p-6 sm:p-7 text-white flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-300">
                <span className="capitalize">{account.role.replace('-', ' ')} dashboard</span>
                <span aria-hidden="true">·</span>
                <span>{account.area || 'Nigeria'}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  {verificationLabel}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl text-white leading-tight">
                {isPidgin ? `Welcome back, ${account.name.split(' ')[0]}` : `Welcome back, ${account.name.split(' ')[0]}`}
              </h1>
              <p className="text-sm text-emerald-50/90 max-w-xl">
                {isEmployer
                  ? isPidgin
                    ? 'Post daily work, check matched hands, and confirm who go report for site.'
                    : 'Post daily shifts, inspect ranked candidates, and confirm workers on site.'
                  : isPidgin
                    ? 'Check work wey match your handwork, respond to offers, and manage your free days.'
                    : 'Track your active shift offers, browse nearby jobs, and keep your availability current.'}
              </p>
            </div>

            {account.photoUrl || workerProfile?.photoUrl ? (
              <img
                src={account.photoUrl || workerProfile?.photoUrl}
                alt={account.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-2xl object-cover border-2 border-white/30 shrink-0 hidden sm:block"
              />
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isEmployer ? (
              <>
                <Button variant="amber" size="md" onClick={() => onNavigate('post-job')}>
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('tilePostJob')}</span>
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => onNavigate('my-jobs')}
                  className="bg-white text-slate-900 border-white hover:bg-emerald-50"
                >
                  <span>{t('tileMyJobs')}</span>
                </Button>
              </>
            ) : (
              <>
                <Button variant="amber" size="md" onClick={() => onNavigate('jobs')}>
                  <Briefcase className="w-4 h-4" aria-hidden="true" />
                  <span>{t('tileFindJobs')}</span>
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => onNavigate('offers')}
                  className="bg-white text-slate-900 border-white hover:bg-emerald-50"
                >
                  <span>{t('tileMyOffers')}</span>
                </Button>
              </>
            )}

            {isAdminAccount && (
              <Button
                variant="outline"
                size="md"
                onClick={() => onNavigate('admin')}
                className="bg-emerald-950 text-amber-300 border-emerald-700 hover:bg-emerald-900"
              >
                <Sliders className="w-4 h-4" aria-hidden="true" />
                <span>{t('navAdmin')}</span>
              </Button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 min-h-[200px]">
          <TradeImage src={heroImage} alt={heroAlt} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex flex-col justify-end p-5">
            <p className="text-xs font-bold text-amber-300">
              {isEmployer ? 'Employer Site Board' : 'Artisan Daily Schedule'}
            </p>
            <p className="text-sm font-bold text-white mt-0.5">
              {isEmployer
                ? `${activeEmployerJobs.length} active shift${activeEmployerJobs.length === 1 ? '' : 's'} · ${awaitingEmployerConfirmation.length} awaiting confirmation`
                : `${activeWorkerOffers.length} active offer${activeWorkerOffers.length === 1 ? '' : 's'} · ${openJobs.length} open shifts nearby`}
            </p>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section aria-label="Dashboard summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="card-surface rounded-2xl px-5 py-4 flex flex-col justify-between gap-1"
          >
            <span className="text-xs font-bold text-slate-500">{item.label}</span>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums font-mono">
              {item.value}
            </span>
          </div>
        ))}
      </section>

      {/* Setup Reminders (Only shown if incomplete) */}
      {!isEmployer && !workerProfile && (
        <Alert tone="warning" title={isPidgin ? 'Complete your worker profile' : 'Complete your worker profile'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {isPidgin
                ? 'Add your handwork and free days make jobs fit rank for you.'
                : 'Add your skills, travel radius, and open days to unlock personalized match scores.'}
            </span>
            <Button size="sm" variant="amber" onClick={() => onNavigate('profile')}>
              {t('tileMyProfile')}
            </Button>
          </div>
        </Alert>
      )}

      {account.verificationStatus === 'unverified' && (
        <Alert tone="info" title={isPidgin ? 'Verify your account' : 'Get your Verified badge'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {isPidgin
                ? 'Submit short ID note for Profile make people trust you quick.'
                : 'Submit an ID reference in Profile so hirers and workers see your verified badge.'}
            </span>
            <Button size="sm" variant="outline" onClick={() => onNavigate('profile')}>
              {t('navProfile')}
            </Button>
          </div>
        </Alert>
      )}

      {/* Main 12-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {isEmployer ? (
            <>
              {/* Employer: Candidates awaiting confirmation */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-xl text-slate-900">
                      {isPidgin ? 'Workers wey accept your work' : 'Workers awaiting confirmation'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Confirm candidates who accepted your shift offers
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('my-jobs')}
                    className="text-xs font-bold text-[#047857] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] px-2"
                  >
                    Manage all
                  </button>
                </div>

                {awaitingEmployerConfirmation.length === 0 ? (
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm text-slate-600">
                      No workers waiting for confirmation right now.
                    </p>
                    <Button size="sm" variant="primary" onClick={() => onNavigate('post-job')}>
                      {t('tilePostJob')}
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {awaitingEmployerConfirmation.slice(0, 4).map((m) => {
                      const parentJob = myJobs.find((j) => j.id === m.jobId);
                      return (
                        <div
                          key={m.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {m.workerName}
                            </p>
                            <p className="text-xs text-slate-600 tabular-nums">
                              {m.jobTitle} · {Math.round(m.score * 100)}% match · {m.distanceKm} km
                            </p>
                          </div>
                          {parentJob ? (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => void onConfirmWorker(m, parentJob)}
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('confirmWorker')}</span>
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => onNavigate('my-jobs')}>
                              Review
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Employer: Recent Job Postings */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <h2 className="text-xl text-slate-900">
                    {isPidgin ? 'Your posted jobs' : 'Your recent job postings'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('my-jobs')}
                    className="text-xs font-bold text-[#047857] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] px-2"
                  >
                    See all ({myJobs.length})
                  </button>
                </div>

                {myJobs.length === 0 ? (
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm text-slate-600">
                      You have not posted any shifts yet. Post a shift to match nearby workers.
                    </p>
                    <Button size="sm" variant="amber" onClick={() => onNavigate('post-job')}>
                      {t('tilePostJob')}
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {myJobs.slice(0, 5).map((job) => (
                      <div
                        key={job.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{job.title}</p>
                          <p className="text-xs text-slate-600 tabular-nums">
                            {job.areaName} · {job.dateStr} · ₦{job.payPerDay.toLocaleString()}/day
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
                          <span className="font-bold text-slate-700">
                            {job.confirmedCount}/{job.workersNeeded} confirmed
                          </span>
                          <span className="font-bold text-[#047857] capitalize">
                            {job.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          ) : (
            <>
              {/* Worker: Active Offers */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-xl text-slate-900">{t('tileMyOffers')}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Respond to matched shifts or check in on site
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('offers')}
                    className="text-xs font-bold text-[#047857] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] px-2"
                  >
                    View all ({myOffers.length})
                  </button>
                </div>

                {activeWorkerOffers.length === 0 ? (
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm text-slate-600">
                      No active shift offers yet. Browse nearby jobs to apply.
                    </p>
                    <Button size="sm" variant="primary" onClick={() => onNavigate('jobs')}>
                      {t('tileFindJobs')}
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {activeWorkerOffers.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{m.jobTitle}</p>
                          <p className="text-xs text-slate-600 tabular-nums">
                            {m.areaName} · {m.distanceKm} km · ₦{m.payPerDay.toLocaleString()}/day ·{' '}
                            {Math.round(m.score * 100)}% match
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {m.status === 'offered' ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void onRespondOffer(m, 'declined')}
                              >
                                {t('declineOffer')}
                              </Button>
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => void onRespondOffer(m, 'accepted')}
                              >
                                {t('acceptOffer')}
                              </Button>
                            </>
                          ) : m.status === 'confirmed' ? (
                            <Button
                              size="sm"
                              variant="amber"
                              onClick={() => void onStartJob(m)}
                            >
                              <Play className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('startJob')}</span>
                            </Button>
                          ) : (
                            <span className="text-xs font-bold uppercase text-[#047857]">
                              {m.status.replace('_', ' ')}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Worker: Top Matched Open Jobs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl text-slate-900">{t('jobsNearYou')}</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('jobs')}
                    className="text-xs font-bold text-[#047857] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] px-2"
                  >
                    {t('viewAllJobs')}
                  </button>
                </div>

                {topMatchedJobs.length === 0 ? (
                  <Card>
                    <p className="text-sm text-slate-600">
                      No open jobs are posted in your feed right now.
                    </p>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {topMatchedJobs.map(({ job, score, distanceKm }) => {
                      const photo = getTradeImageForSkills(job.requiredSkills);
                      return (
                        <button
                          key={job.id}
                          type="button"
                          onClick={() => onNavigate('jobs')}
                          className="card-surface rounded-2xl overflow-hidden text-left hover:border-[#047857] transition-colors cursor-pointer flex flex-col group"
                        >
                          <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 relative">
                            <TradeImage
                              src={photo.src}
                              alt={photo.alt}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent flex items-end justify-between p-3">
                              <span className="text-xs font-bold text-amber-300 truncate">
                                {job.areaName}
                              </span>
                              <span className="text-sm font-bold text-white tabular-nums shrink-0">
                                ₦{job.payPerDay.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <div className="p-3.5 space-y-1">
                            <p className="text-sm font-bold text-slate-900 truncate">{job.title}</p>
                            <p className="text-xs text-slate-600 tabular-nums truncate">
                              {job.requiredSkills
                                .map((id) => getSkillLabel(id, lang))
                                .slice(0, 2)
                                .join(' · ')}
                            </p>
                            <p className="text-xs font-bold text-[#047857] tabular-nums pt-0.5">
                              {workerProfile
                                ? `${Math.round(score * 100)}% match · ${distanceKm} km`
                                : job.dateStr}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right Column: Quick Links + Notifications */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="space-y-3">
            <h2 className="text-lg font-sans font-bold text-slate-900">Quick navigation</h2>
            <div className="divide-y divide-slate-100">
              {(isEmployer
                ? [
                    { route: 'post-job' as AppRoute, label: t('tilePostJob'), Icon: PlusCircle },
                    { route: 'my-jobs' as AppRoute, label: t('tileMyJobs'), Icon: ClipboardList },
                    { route: 'profile' as AppRoute, label: 'Account & verification', Icon: UserCheck },
                    { route: 'help' as AppRoute, label: t('tileHelp'), Icon: HelpCircle },
                  ]
                : [
                    { route: 'jobs' as AppRoute, label: t('tileFindJobs'), Icon: Briefcase },
                    { route: 'offers' as AppRoute, label: t('tileMyOffers'), Icon: Star },
                    { route: 'profile' as AppRoute, label: t('tileAvailability'), Icon: CalendarClock },
                    { route: 'help' as AppRoute, label: t('tileHelp'), Icon: HelpCircle },
                  ]
              ).map(({ route: targetRoute, label, Icon }) => (
                <button
                  key={targetRoute}
                  type="button"
                  onClick={() => onNavigate(targetRoute)}
                  className="w-full min-h-[44px] py-2.5 flex items-center justify-between gap-3 text-left text-sm font-bold text-slate-800 hover:text-[#047857] cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                <h2 className="text-lg font-sans font-bold text-slate-900">Recent updates</h2>
              </div>
              {unreadNotifications.length > 0 && (
                <span className="text-xs font-bold text-[#047857] tabular-nums">
                  {unreadNotifications.length} unread
                </span>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No updates yet. Offers and confirmations will appear here.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className={`py-2.5 flex items-start justify-between gap-2 ${
                      n.read ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-snug">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => void onMarkNotificationRead(n.id)}
                        className="text-xs font-bold text-[#047857] hover:underline shrink-0 cursor-pointer min-h-[32px] px-1.5"
                      >
                        Read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="pt-1 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{account.area || 'All 36 States & FCT Abuja'}</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
