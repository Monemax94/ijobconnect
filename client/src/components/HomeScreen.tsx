import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  HelpCircle,
  LogIn,
  PlusCircle,
  UserPlus,
  ArrowRight,
  Sliders,
  ClipboardList,
  Building2,
} from 'lucide-react';
import { getSkillLabel, SKILLS_TAXONOMY } from '../data/nigeria';
import type { AppRoute, JobPosting, Language, UserAccount, WorkerProfile } from '../types/ijobconnect';
import { scoreJobForWorker } from '../services/matchingEngine';
import { TRADE_IMAGES, TradeImage, getTradeImageForSkills } from './TradeImage';
import { Button } from './ui/Primitives';

interface HomeScreenProps {
  t: (key: string) => string;
  lang: Language;
  isSignedIn: boolean;
  isAdmin: boolean;
  account: UserAccount | null;
  workerProfile: WorkerProfile | null;
  openJobs: JobPosting[];
  onNavigate: (route: AppRoute) => void;
  onSignIn: () => void;
  onRegister: () => void;
}

const TRADE_SHOWCASE = [
  {
    name: 'Bricklayers & Masons',
    sub: 'Block work · Plastering',
    typicalPay: '₦8,000–₦12,000',
    image: TRADE_IMAGES.bricklayer,
    alt: 'Nigerian bricklayer laying sandcrete blocks on site',
  },
  {
    name: 'Painters & Tilers',
    sub: 'Wall painting · Floor tiling',
    typicalPay: '₦7,500–₦14,000',
    image: TRADE_IMAGES.painterTiler,
    alt: 'Nigerian painter and tiler finishing a sunlit home interior',
  },
  {
    name: 'Electricians & Plumbers',
    sub: 'Wiring · Pipe fitting',
    typicalPay: '₦8,000–₦13,000',
    image: TRADE_IMAGES.electricianPlumber,
    alt: 'Verified Nigerian electrical technician inspecting a distribution panel',
  },
  {
    name: 'Carpenters & Roofers',
    sub: 'Timber frames · Formwork',
    typicalPay: '₦8,500–₦13,000',
    image: TRADE_IMAGES.carpenter,
    alt: 'Nigerian carpenter checking shift updates at timber workshop',
  },
  {
    name: 'Cleaners & Site Loaders',
    sub: 'Post-build clean · Cement',
    typicalPay: '₦5,000–₦8,000',
    image: TRADE_IMAGES.cleanerLoader,
    alt: 'Nigerian site support crew stacking cement and cleaning veranda',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  lang,
  isSignedIn,
  isAdmin,
  account,
  workerProfile,
  openJobs,
  onNavigate,
  onSignIn,
  onRegister,
}) => {
  const [joinOpen, setJoinOpen] = useState(false);
  const joinRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!joinOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (joinRef.current && !joinRef.current.contains(event.target as Node)) {
        setJoinOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setJoinOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [joinOpen]);

  type MenuTile = {
    id: AppRoute;
    label: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
  };

  const getRoleMenuTiles = (): MenuTile[] => {
    if (!isSignedIn || !account) return [];

    const helpTile: MenuTile = {
      id: 'help',
      label: t('tileHelp'),
      desc: t('tileHelpDesc'),
      icon: HelpCircle,
      accent: 'bg-slate-100 text-slate-800',
    };

    const adminTile: MenuTile = {
      id: 'admin',
      label: t('tileAdmin'),
      desc: t('tileAdminDesc'),
      icon: Sliders,
      accent: 'bg-emerald-950 text-amber-300',
    };

    if (account.role === 'employer') {
      const tiles: MenuTile[] = [
        {
          id: 'post-job',
          label: t('tilePostJob'),
          desc: t('tilePostJobDesc'),
          icon: PlusCircle,
          accent: 'bg-amber-50 text-[#D97706]',
        },
        {
          id: 'my-jobs',
          label: t('tileMyJobs'),
          desc: t('tileMyJobsDesc'),
          icon: ClipboardList,
          accent: 'bg-emerald-50 text-[#047857]',
        },
        {
          id: 'onboarding',
          label: t('tileAccountArea'),
          desc: t('tileAccountAreaDesc'),
          icon: Building2,
          accent: 'bg-emerald-50 text-[#065F46]',
        },
        helpTile,
      ];
      if (isAdmin) tiles.push(adminTile);
      return tiles;
    }

    if (account.role === 'admin') {
      return [
        adminTile,
        {
          id: 'post-job',
          label: t('tilePostJob'),
          desc: t('tilePostJobDesc'),
          icon: PlusCircle,
          accent: 'bg-amber-50 text-[#D97706]',
        },
        {
          id: 'my-jobs',
          label: t('tileMyJobs'),
          desc: t('tileMyJobsDesc'),
          icon: ClipboardList,
          accent: 'bg-emerald-50 text-[#047857]',
        },
        {
          id: 'jobs',
          label: t('tileFindJobs'),
          desc: t('tileFindJobsDesc'),
          icon: Briefcase,
          accent: 'bg-emerald-50 text-[#065F46]',
        },
        helpTile,
      ];
    }

    const workerTiles: MenuTile[] = [
      {
        id: 'jobs',
        label: t('tileFindJobs'),
        desc: t('tileFindJobsDesc'),
        icon: Briefcase,
        accent: 'bg-emerald-50 text-[#047857]',
      },
      {
        id: 'availability',
        label: t('tileAvailability'),
        desc: t('tileAvailabilityDesc'),
        icon: CalendarClock,
        accent: 'bg-emerald-50 text-[#065F46]',
      },
      {
        id: 'offers',
        label: t('tileMyOffers'),
        desc: t('tileMyOffersDesc'),
        icon: CheckSquare,
        accent: 'bg-emerald-50 text-[#047857]',
      },
      helpTile,
    ];
    if (isAdmin) workerTiles.push(adminTile);
    return workerTiles;
  };

  const menuTiles = getRoleMenuTiles();
  const menuHeading =
    account?.role === 'employer'
      ? t('employerMenuTitle')
      : account?.role === 'admin'
        ? t('adminMenuTitle')
        : t('workerMenuTitle');

  const menuGridCols =
    menuTiles.length >= 6
      ? 'lg:grid-cols-6'
      : menuTiles.length === 5
        ? 'lg:grid-cols-5'
        : 'lg:grid-cols-4';

  const previewJobs = openJobs.slice(0, 3);

  const visualSteps = [
    {
      title: t('step1Title'),
      body: t('step1Body'),
      image: TRADE_IMAGES.workerPhone,
      alt: 'Nigerian carpenter checking shift match alert on his smartphone',
      tag: 'Skills · Days · Radius',
    },
    {
      title: t('step2Title'),
      body: t('step2Body'),
      image: TRADE_IMAGES.employerBriefing,
      alt: 'Nigerian contractor briefing skilled tradespeople on site',
      tag: 'Local Ranking · Verified',
    },
    {
      title: t('step3Title'),
      body: t('step3Body'),
      image: TRADE_IMAGES.verifiedArtisan,
      alt: 'Verified Nigerian technician smiling while checking residential wiring',
      tag: 'Site Check-In · 5-Star Rating',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* Hero Section: Deep Emerald Signboard + Authentic Nigerian Site Photography */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 hero-emerald-surface rounded-2xl p-6 sm:p-8 text-white flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-bold tracking-wide text-amber-300">
              {t('heroKicker')}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] text-white leading-[1.1]">
              {t('heroTitle')}
            </h1>
            <p className="text-base text-emerald-50/90 max-w-md leading-relaxed">
              {t('heroSub')}
            </p>
          </div>

          <div className="space-y-3">
            {!isSignedIn || !account ? (
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="amber"
                  size="lg"
                  onClick={onRegister}
                  className="flex-1 sm:flex-none"
                >
                  <span>{t('iNeedWork')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={onRegister}
                  className="flex-1 sm:flex-none bg-white text-slate-900 border-white hover:bg-emerald-50"
                >
                  <span>{t('iNeedWorkers')}</span>
                </Button>
              </div>
            ) : account.role === 'employer' ? (
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="amber"
                  size="lg"
                  onClick={() => onNavigate('post-job')}
                  className="flex-1 sm:flex-none"
                >
                  <span>{t('tilePostJob')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigate('my-jobs')}
                  className="flex-1 sm:flex-none bg-white text-slate-900 border-white hover:bg-emerald-50"
                >
                  <span>{t('tileMyJobs')}</span>
                </Button>
              </div>
            ) : account.role === 'admin' ? (
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="amber"
                  size="lg"
                  onClick={() => onNavigate('admin')}
                  className="flex-1 sm:flex-none"
                >
                  <span>{t('tileAdmin')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigate('post-job')}
                  className="flex-1 sm:flex-none bg-white text-slate-900 border-white hover:bg-emerald-50"
                >
                  <span>{t('tilePostJob')}</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="amber"
                  size="lg"
                  onClick={() => onNavigate('jobs')}
                  className="flex-1 sm:flex-none"
                >
                  <span>{t('tileFindJobs')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigate('offers')}
                  className="flex-1 sm:flex-none bg-white text-slate-900 border-white hover:bg-emerald-50"
                >
                  <span>{t('tileMyOffers')}</span>
                </Button>
              </div>
            )}

            {isSignedIn && account && (
              <p className="text-xs text-emerald-100 font-bold">
                {account.name} · {account.area}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-slate-200 min-h-[260px] lg:min-h-[340px]">
          <TradeImage
            src={TRADE_IMAGES.hero}
            alt="Nigerian bricklayer, electrician, and site supervisor collaborating at a sunlit building site"
            className="w-full h-full lg:h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex flex-col justify-end p-5 sm:p-6">
            <p className="text-xs font-bold text-amber-300">
              All 36 States & FCT Abuja
            </p>
            <p className="text-white text-sm sm:text-base font-bold mt-0.5">
              Lagos · Abuja · Port Harcourt · Enugu · Kano · Abakaliki
            </p>
          </div>
        </div>
      </section>

      {/* Nearby Jobs Live Board */}
      <section className="card-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-xl text-slate-900">{t('jobsNearYou')}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked by skills, hours & distance
            </p>
          </div>
          <button
            type="button"
            onClick={() => (isSignedIn ? onNavigate('jobs') : onSignIn())}
            className="text-sm font-bold text-[#047857] hover:underline whitespace-nowrap shrink-0 min-h-[40px] px-2 cursor-pointer"
          >
            {t('viewAllJobs')}
          </button>
        </div>

        {!isSignedIn ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1">
            <p className="text-sm text-slate-700">
              Sign in to see daily shifts matched to your trade and city.
            </p>
            <div ref={joinRef} className="relative shrink-0 self-start sm:self-auto">
              <Button
                variant="primary"
                size="md"
                aria-haspopup="menu"
                aria-expanded={joinOpen}
                onClick={() => setJoinOpen((prev) => !prev)}
              >
                <span>Join us</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${joinOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </Button>

              {joinOpen && (
                <div
                  role="menu"
                  aria-label="Join us options"
                  className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setJoinOpen(false);
                      onSignIn();
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-bold text-slate-800 hover:bg-emerald-50 hover:text-[#064E3B] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('signIn')}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setJoinOpen(false);
                      onRegister();
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-bold text-slate-800 hover:bg-emerald-50 hover:text-[#064E3B] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('register')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : previewJobs.length === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1">
            <p className="text-sm text-slate-700">
              No open shifts posted yet. Post a shift to match nearby tradespeople.
            </p>
            <Button variant="primary" onClick={() => onNavigate('post-job')}>
              {t('tilePostJob')}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {previewJobs.map((job) => {
              const scored = scoreJobForWorker(job, workerProfile);
              const photo = getTradeImageForSkills(job.requiredSkills);
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => onNavigate('jobs')}
                  className="text-left rounded-xl border border-slate-200 overflow-hidden hover:border-[#047857] transition-colors cursor-pointer flex flex-col justify-between bg-white group"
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
                        <span className="text-[11px] font-normal text-slate-200">{t('perDay')}</span>
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 space-y-1">
                    <p className="font-bold text-sm text-slate-900 truncate">{job.title}</p>
                    <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span className="truncate">
                        {job.requiredSkills
                          .map((id) => getSkillLabel(id, lang))
                          .slice(0, 2)
                          .join(' · ')}
                      </span>
                      <span className="font-bold text-[#047857] shrink-0 ml-2">
                        {workerProfile
                          ? `${Math.round(scored.score * 100)}% · ${scored.distanceKm} km`
                          : job.dateStr}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Role-Specific User Menus (Only shown after login) */}
      {isSignedIn && account && menuTiles.length > 0 && (
        <section aria-label={menuHeading} className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xl text-slate-900">{menuHeading}</h2>
            <span className="text-xs font-bold text-[#047857] capitalize">
              {account.role.replace('-', ' ')}
            </span>
          </div>
          <div className={`grid grid-cols-2 sm:grid-cols-3 ${menuGridCols} gap-3.5`}>
            {menuTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => onNavigate(tile.id === 'availability' ? 'profile' : tile.id)}
                  className="card-surface rounded-2xl p-4 text-left hover:border-[#047857] hover:bg-emerald-50/30 transition-all duration-150 flex flex-col gap-3 min-h-[116px] cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center ${tile.accent}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-bold text-sm text-slate-900">{tile.label}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-snug">{tile.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Visual Trade Photography Showcase */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl text-slate-900">Trades Covered Nationwide</h2>
          <p className="text-xs text-slate-500">
            {SKILLS_TAXONOMY.length} daily skills across Nigeria
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {TRADE_SHOWCASE.map((trade) => (
            <button
              key={trade.name}
              type="button"
              onClick={() => (isSignedIn ? onNavigate('jobs') : onSignIn())}
              className="card-surface rounded-2xl overflow-hidden text-left hover:border-[#047857] transition-all duration-150 flex flex-col cursor-pointer group"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <TradeImage
                  src={trade.image}
                  alt={trade.alt}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
              </div>
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-1.5">
                <div>
                  <p className="font-bold text-sm text-slate-900">{trade.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{trade.sub}</p>
                </div>
                <p className="text-xs font-bold text-[#047857] tabular-nums">
                  {trade.typicalPay}/day
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* How iJobConnect works — Visual Photo Cards */}
      <section className="space-y-4">
        <h2 className="text-2xl text-slate-900">{t('howItWorksTitle')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {visualSteps.map((step) => (
            <div
              key={step.title}
              className="card-surface rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 relative">
                <TradeImage
                  src={step.image}
                  alt={step.alt}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent flex items-end p-4">
                  <span className="text-xs font-bold text-amber-300">{step.tag}</span>
                </div>
              </div>
              <div className="p-4 space-y-1">
                <h3 className="font-bold text-base text-slate-900">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-snug">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
