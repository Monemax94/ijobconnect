import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  CheckSquare,
  ChevronDown,
  ClipboardList,
  HelpCircle,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  Sliders,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import { createTranslator } from './i18n/translations';
import {
  ApiError,
  cancelEmployerJob,
  checkServerHealth,
  closeEmployerJob,
  confirmWorkerForJob,
  deleteUserAccountData,
  fetchCurrentSession,
  fetchEmployerJobs,
  fetchEmployerMatches,
  fetchMatchingSettings,
  fetchOpenJobs,
  fetchUserNotifications,
  fetchWorkerMatches,
  getUserAccount,
  getWorkerProfile,
  markJobCompleted,
  markJobDoneByWorker,
  markNotificationRead,
  postJobAndRunMatching,
  rejectWorkerForJob,
  resendVerificationEmail,
  respondToOffer,
  respondToOpenJob,
  saveUserAccount,
  saveWorkerProfile,
  setAuthToken,
  startJobOnSite,
  submitPilotSurvey,
  submitRating,
  submitVerificationRequest,
  syncMatchesForJob,
  updateUserPhoto,
  verifyEmailToken,
  type SessionUser,
} from './services/apiService';
import { DEFAULT_MATCHING_SETTINGS } from './services/matchingEngine';
import type {
  AppNotification,
  AppRoute,
  JobPosting,
  Language,
  MatchingSettings,
  MatchRecord,
  UserAccount,
  WorkerProfile,
} from './types/ijobconnect';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import { HomeScreen } from './components/HomeScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { WorkerProfileScreen } from './components/WorkerProfileScreen';
import { JobsAndOffersScreen } from './components/JobsAndOffersScreen';
import { EmployerJobsScreen } from './components/EmployerJobsScreen';
import { AdminDashboardScreen } from './components/AdminDashboardScreen';
import { AboutUsScreen, FaqScreen, SupportScreen } from './components/InfoPagesScreen';
import { AccountModal } from './components/AccountModal';
import { AuthScreen, EmailActivationGate } from './components/AuthScreen';
import { BrandLockup, BrandMark } from './components/BrandLogo';
import { VerifiedSealIcon } from './components/VerifiedBadge';
import { Alert, Button, Modal, Spinner } from './components/ui/Primitives';

const ADMIN_EMAIL = 'mondayodoh94@gmail.com';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const t = createTranslator(lang);

  const [authReady, setAuthReady] = useState(false);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [previewActivationUrl, setPreviewActivationUrl] = useState<string | undefined>(undefined);
  const [activationSmtpError, setActivationSmtpError] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [dbOfflineWarning, setDbOfflineWarning] = useState(false);
  const [dbOfflineError, setDbOfflineError] = useState('');
  const [activationNotice, setActivationNotice] = useState('');
  const [prefillSignInEmail, setPrefillSignInEmail] = useState('');
  const [loginSuccessNotice, setLoginSuccessNotice] = useState('');
  const [profileReminderDismissed, setProfileReminderDismissed] = useState(false);

  const [account, setAccount] = useState<UserAccount | null>(null);
  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [matchingSettings, setMatchingSettings] = useState<MatchingSettings>(
    DEFAULT_MATCHING_SETTINGS,
  );
  const [openJobs, setOpenJobs] = useState<JobPosting[]>([]);
  const [myJobs, setMyJobs] = useState<JobPosting[]>([]);
  const [myOffers, setMyOffers] = useState<MatchRecord[]>([]);
  const [employerMatches, setEmployerMatches] = useState<MatchRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [route, setRoute] = useState<AppRoute>('home');
  const [loadingData, setLoadingData] = useState(false);
  const [authError, setAuthError] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [joinMenuOpen, setJoinMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const joinMenuRef = useRef<HTMLDivElement>(null);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  const isAdmin =
    sessionUser?.email.toLowerCase() === ADMIN_EMAIL || account?.role === 'admin';

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!userMenuOpen && !joinMenuOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        userMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
      if (
        joinMenuOpen &&
        joinMenuRef.current &&
        !joinMenuRef.current.contains(event.target as Node)
      ) {
        setJoinMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
        setJoinMenuOpen(false);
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
  }, [userMenuOpen, joinMenuOpen]);

  // Auto-dismiss flash notices after a few seconds
  useEffect(() => {
    if (!loginSuccessNotice) return;
    const timer = window.setTimeout(() => setLoginSuccessNotice(''), 4500);
    return () => window.clearTimeout(timer);
  }, [loginSuccessNotice]);

  useEffect(() => {
    if (!activationNotice) return;
    const timer = window.setTimeout(() => setActivationNotice(''), 8000);
    return () => window.clearTimeout(timer);
  }, [activationNotice]);

  useEffect(() => {
    if (!authError) return;
    const timer = window.setTimeout(() => setAuthError(''), 5000);
    return () => window.clearTimeout(timer);
  }, [authError]);

  const hasRequiredRegistrationFields = (acct: UserAccount | null): boolean =>
    Boolean(acct && acct.name.trim().length >= 2 && acct.area.trim().length > 0 && acct.role);

  const loadWorkspaceData = useCallback(
    async (
      user: SessionUser,
      opts?: { redirectToDashboardOnReady?: boolean; loginMessage?: string },
    ) => {
      setLoadingData(true);
      try {
        const [acct, wp, jobsList, offersList, empJobs, empMatches, notifs, cfg] =
          await Promise.all([
            getUserAccount(user.uid),
            getWorkerProfile(user.uid),
            fetchOpenJobs(),
            fetchWorkerMatches(user.uid),
            fetchEmployerJobs(user.uid),
            fetchEmployerMatches(user.uid),
            fetchUserNotifications(user.uid),
            fetchMatchingSettings(),
          ]);
        setAccount(acct);
        setWorkerProfile(wp);
        setOpenJobs(jobsList);
        setMyOffers(offersList);
        setMyJobs(empJobs);
        setEmployerMatches(empMatches);
        setNotifications(notifs);
        setMatchingSettings(cfg);
        if (!hasRequiredRegistrationFields(acct)) {
          setRoute('onboarding');
        } else if (opts?.redirectToDashboardOnReady) {
          if (opts.loginMessage) {
            setLoginSuccessNotice(opts.loginMessage);
          }
          setRoute('dashboard');
        }
      } catch (err) {
        if (err instanceof ApiError && err.code === 'auth/account-suspended') {
          setAuthToken(null);
          setSessionUser(null);
          setEmailVerified(false);
          setAccount(null);
          setWorkerProfile(null);
          setRoute('sign-in');
        }
        setAuthError(err instanceof Error ? err.message : 'Unable to load workspace data.');
      } finally {
        setLoadingData(false);
      }
    },
    [],
  );

  // Initialize server health + URL email activation / password reset token links
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const health = await checkServerHealth();
        if (active) {
          setDbOfflineWarning(!health.dbConnected);
          setDbOfflineError(health.dbConnected ? '' : health.dbError || '');
          setSmtpConfigured(Boolean(health.smtpConfigured));
        }
      } catch {
        // Ignore transient health check failure on startup
      }

      const params = new URLSearchParams(window.location.search);
      const activateParam = params.get('activateToken');
      const resetParam = params.get('resetToken');

      if (activateParam) {
        window.history.replaceState({}, '', window.location.pathname);
        try {
          const res = await verifyEmailToken(activateParam);
          if (!active) return;
          setAuthToken(null);
          setSessionUser(null);
          setEmailVerified(false);
          setAccount(null);
          setWorkerProfile(null);
          setPreviewActivationUrl(undefined);
          setActivationSmtpError('');
          setPrefillSignInEmail(res.user.email || '');
          setActivationNotice(
            'Your email is confirmed! Please sign in with your email and password to continue.',
          );
          setRoute('sign-in');
        } catch (err) {
          if (active) {
            setAuthError(err instanceof Error ? err.message : 'Activation link is invalid or expired.');
          }
        }
      } else if (resetParam) {
        window.history.replaceState({}, '', window.location.pathname);
        if (active) {
          setResetToken(resetParam);
          setRoute('reset-password');
        }
      }

      if (active) {
        setAuthReady(true);
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

  // Redirect away from auth screens once user is signed in, verified, and workspace data has loaded
  useEffect(() => {
    if (
      sessionUser &&
      emailVerified &&
      !loadingData &&
      (route === 'sign-in' ||
        route === 'register' ||
        route === 'forgot-password' ||
        route === 'reset-password')
    ) {
      setRoute(hasRequiredRegistrationFields(account) ? 'dashboard' : 'onboarding');
    }
  }, [sessionUser, emailVerified, loadingData, account, route]);

  // Poll offers, employer matches & notifications every 30s while tab is visible
  useEffect(() => {
    if (!sessionUser || !emailVerified) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void Promise.all([
          fetchWorkerMatches(sessionUser.uid).then(setMyOffers),
          fetchEmployerJobs(sessionUser.uid).then(setMyJobs),
          fetchEmployerMatches(sessionUser.uid).then(setEmployerMatches),
          fetchUserNotifications(sessionUser.uid).then(setNotifications),
          fetchOpenJobs().then(setOpenJobs),
        ]).catch(() => undefined);
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [sessionUser, emailVerified]);

  const handleAuthSuccess = (
    user: SessionUser,
    nextPreviewUrl?: string,
    smtpError?: string,
  ) => {
    setAuthError('');
    setActivationNotice('');
    setPrefillSignInEmail('');
    setSessionUser(user);
    setEmailVerified(user.emailVerified);
    setPreviewActivationUrl(nextPreviewUrl);
    setActivationSmtpError(smtpError || '');

    if (user.emailVerified) {
      void loadWorkspaceData(user, {
        redirectToDashboardOnReady: true,
        loginMessage: `Login successful! Welcome back, ${user.name || user.email}.`,
      });
    }
  };

  const handleActivateWithToken = async (token: string): Promise<void> => {
    setAuthError('');
    const res = await verifyEmailToken(token);
    setAuthToken(null);
    setSessionUser(null);
    setEmailVerified(false);
    setAccount(null);
    setWorkerProfile(null);
    setPreviewActivationUrl(undefined);
    setActivationSmtpError('');
    setPrefillSignInEmail(res.user.email || '');
    setActivationNotice(
      'Your email is confirmed! Please sign in with your email and password to continue.',
    );
    setRoute('sign-in');
  };

  const handleCheckEmailVerified = async (): Promise<boolean> => {
    const res = await fetchCurrentSession();
    const verified = Boolean(res.user.emailVerified);
    if (verified) {
      setAuthToken(null);
      setSessionUser(null);
      setEmailVerified(false);
      setAccount(null);
      setWorkerProfile(null);
      setPreviewActivationUrl(undefined);
      setActivationSmtpError('');
      setPrefillSignInEmail(res.user.email || '');
      setActivationNotice(
        'Your email is confirmed! Please sign in with your email and password to continue.',
      );
      setRoute('sign-in');
    } else {
      setSessionUser(res.user);
      setEmailVerified(false);
    }
    return verified;
  };

  const handleResendVerification = async (): Promise<{
    sentViaSmtp?: boolean;
    previewActivationUrl?: string;
    smtpError?: string;
  }> => {
    const res = await resendVerificationEmail();
    setActivationSmtpError(res.smtpError || '');
    if (res.sentViaSmtp) {
      setPreviewActivationUrl(undefined);
    } else if (res.previewActivationUrl) {
      setPreviewActivationUrl(res.previewActivationUrl);
    }
    return res;
  };

  const handleSignOut = async () => {
    setAuthToken(null);
    setSessionUser(null);
    setEmailVerified(false);
    setPreviewActivationUrl(undefined);
    setActivationSmtpError('');
    setLoginSuccessNotice('');
    setProfileReminderDismissed(false);
    setAccount(null);
    setWorkerProfile(null);
    setOpenJobs([]);
    setMyJobs([]);
    setMyOffers([]);
    setEmployerMatches([]);
    setNotifications([]);
    setAccountOpen(false);
    setUserMenuOpen(false);
    setRoute('home');
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const isPublicInfoRoute =
    route === 'about' || route === 'support' || route === 'faq' || route === 'help';

  const renderContent = () => {
    if (!authReady) {
      return <Spinner label={t('loadingText')} />;
    }

    if (sessionUser && !emailVerified && !isPublicInfoRoute) {
      return (
        <EmailActivationGate
          email={sessionUser.email || ''}
          lang={lang}
          smtpConfigured={smtpConfigured}
          previewActivationUrl={previewActivationUrl}
          initialSmtpError={activationSmtpError}
          onActivateWithToken={handleActivateWithToken}
          onCheckVerified={handleCheckEmailVerified}
          onResendEmail={handleResendVerification}
          onSignOut={handleSignOut}
        />
      );
    }

    if (sessionUser && emailVerified && loadingData && !account && !isPublicInfoRoute) {
      return <Spinner label={t('loadingText')} />;
    }

    if (sessionUser && emailVerified && !hasRequiredRegistrationFields(account) && !isPublicInfoRoute) {
      return (
        <OnboardingScreen
          key={account?.uid || sessionUser.uid}
          t={t}
          lang={lang}
          defaultName={sessionUser.name || ''}
          defaultEmail={sessionUser.email || ''}
          existingAccount={account}
          onSave={async (payload) => {
            await saveUserAccount(sessionUser.uid, payload, !account);
            await loadWorkspaceData(sessionUser, {
              redirectToDashboardOnReady: true,
              loginMessage: `Account saved! Welcome to iJobConnect, ${payload.name}.`,
            });
          }}
        />
      );
    }

    switch (route) {
      case 'sign-in':
      case 'register':
      case 'forgot-password':
      case 'reset-password':
        return (
          <AuthScreen
            mode={route}
            lang={lang}
            t={t}
            resetToken={resetToken}
            initialEmail={prefillSignInEmail}
            onSwitchMode={(next) => setRoute(next)}
            onAuthSuccess={handleAuthSuccess}
            onBackHome={() => setRoute('home')}
          />
        );

      case 'onboarding':
        if (!sessionUser || !emailVerified) return null;
        return (
          <OnboardingScreen
            key={account?.uid || sessionUser.uid}
            t={t}
            lang={lang}
            defaultName={sessionUser.name || ''}
            defaultEmail={sessionUser.email || ''}
            existingAccount={account}
            onSave={async (payload) => {
              await saveUserAccount(sessionUser.uid, payload, !account);
              await loadWorkspaceData(sessionUser, {
                redirectToDashboardOnReady: true,
                loginMessage: `Account updated! Welcome back, ${payload.name}.`,
              });
            }}
          />
        );

      case 'dashboard':
        if (!sessionUser || !account) return null;
        return (
          <DashboardScreen
            t={t}
            lang={lang}
            account={account}
            workerProfile={workerProfile}
            matchingSettings={matchingSettings}
            openJobs={openJobs}
            myJobs={myJobs}
            myOffers={myOffers}
            employerMatches={employerMatches}
            notifications={notifications}
            isAdmin={isAdmin}
            loginSuccessNotice={loginSuccessNotice}
            onDismissLoginNotice={() => setLoginSuccessNotice('')}
            profileReminderDismissed={profileReminderDismissed}
            onDismissProfileReminder={() => setProfileReminderDismissed(true)}
            onNavigate={setRoute}
            onRespondOffer={async (match, decision, reason) => {
              await respondToOffer(match, decision, reason);
              await loadWorkspaceData(sessionUser);
            }}
            onStartJob={async (match) => {
              await startJobOnSite(match);
              await loadWorkspaceData(sessionUser);
            }}
            onMarkDone={async (match) => {
              await markJobDoneByWorker(match);
              await loadWorkspaceData(sessionUser);
            }}
            onConfirmWorker={async (match, job) => {
              await confirmWorkerForJob(match, job);
              await loadWorkspaceData(sessionUser);
            }}
            onMarkNotificationRead={async (notifId) => {
              await markNotificationRead(notifId);
              setNotifications(await fetchUserNotifications(sessionUser.uid));
            }}
          />
        );

      case 'profile':
      case 'availability':
        if (!sessionUser || !account) return null;
        return (
          <WorkerProfileScreen
            key={account.uid}
            t={t}
            lang={lang}
            account={account}
            existingProfile={workerProfile}
            onSaveProfile={async (prof) => {
              await saveWorkerProfile(sessionUser.uid, prof, workerProfile);
              await loadWorkspaceData(sessionUser);
            }}
            onSaveAccount={async (data) => {
              await saveUserAccount(
                sessionUser.uid,
                {
                  name: data.name,
                  email: account.email,
                  phone: data.phone,
                  role: account.role,
                  businessType: data.businessType,
                  area: data.area,
                  address: data.address,
                  ...(account.photoUrl !== undefined ? { photoUrl: account.photoUrl } : {}),
                  consentAccepted: account.consentAccepted,
                  consentVersion: account.consentVersion,
                  assistedByResearcher: account.assistedByResearcher,
                },
                false,
              );
              await loadWorkspaceData(sessionUser);
            }}
            onUploadPhoto={async (photoUrl) => {
              await updateUserPhoto(sessionUser.uid, photoUrl, Boolean(workerProfile));
              await loadWorkspaceData(sessionUser);
            }}
            onSubmitVerification={async (docType, docNote, fileDataUrl, fileName) => {
              await submitVerificationRequest(
                sessionUser.uid,
                docType,
                docNote,
                fileDataUrl,
                fileName,
              );
              await loadWorkspaceData(sessionUser);
            }}
            onOpenAccountModal={() => setAccountOpen(true)}
            onSignOut={handleSignOut}
          />
        );

      case 'jobs':
      case 'offers':
        if (!sessionUser || !account) return null;
        return (
          <JobsAndOffersScreen
            mode={route === 'offers' ? 'offers' : 'jobs'}
            t={t}
            lang={lang}
            workerProfile={workerProfile}
            matchingSettings={matchingSettings}
            openJobs={openJobs}
            myOffers={myOffers}
            onRespondOffer={async (match, decision, reason) => {
              await respondToOffer(match, decision, reason);
              await loadWorkspaceData(sessionUser);
            }}
            onRespondOpenJob={async (job, decision, reason) => {
              await respondToOpenJob(
                job,
                sessionUser.uid,
                account.name,
                workerProfile,
                decision,
                matchingSettings,
                reason,
              );
              await loadWorkspaceData(sessionUser);
            }}
            onStartJob={async (match) => {
              await startJobOnSite(match);
              await loadWorkspaceData(sessionUser);
            }}
            onMarkDone={async (match) => {
              await markJobDoneByWorker(match);
              await loadWorkspaceData(sessionUser);
            }}
            onRateEmployer={async (match, stars, review) => {
              await submitRating(match, 'job-seeker', stars, review);
              await loadWorkspaceData(sessionUser);
            }}
            onSubmitSurvey={async (jobId, easy, faster, trust, comment) => {
              await submitPilotSurvey(jobId, easy, faster, trust, comment);
            }}
            onRefresh={async () => {
              await loadWorkspaceData(sessionUser);
            }}
            onSwitchMode={(next) => setRoute(next)}
            onGoToProfile={() => setRoute('profile')}
          />
        );

      case 'post-job':
      case 'my-jobs':
        if (!sessionUser || !account) return null;
        return (
          <EmployerJobsScreen
            mode={route === 'post-job' ? 'post-job' : 'my-jobs'}
            t={t}
            lang={lang}
            account={account}
            matchingSettings={matchingSettings}
            myJobs={myJobs}
            employerMatches={employerMatches}
            onPostJob={async (payload) => {
              const res = await postJobAndRunMatching(payload);
              await loadWorkspaceData(sessionUser);
              return res;
            }}
            onConfirmWorker={async (match, job) => {
              await confirmWorkerForJob(match, job);
              await loadWorkspaceData(sessionUser);
            }}
            onRejectWorker={async (match, job, reason) => {
              await rejectWorkerForJob(match, job, reason);
              await loadWorkspaceData(sessionUser);
            }}
            onMarkCompleted={async (job, matches) => {
              await markJobCompleted(job, matches);
              await loadWorkspaceData(sessionUser);
            }}
            onCancelJob={async (job, matches) => {
              await cancelEmployerJob(job, matches);
              await loadWorkspaceData(sessionUser);
            }}
            onSyncJobMatches={async (job, matches) => {
              const count = await syncMatchesForJob(job, matches);
              await loadWorkspaceData(sessionUser);
              return count;
            }}
            onRefresh={async () => {
              await loadWorkspaceData(sessionUser);
            }}
            onCloseJob={async (jobId) => {
              await closeEmployerJob(jobId);
              await loadWorkspaceData(sessionUser);
            }}
            onRateWorker={async (match, stars, review) => {
              await submitRating(match, 'employer', stars, review);
              await loadWorkspaceData(sessionUser);
            }}
            onSwitchMode={(next) => setRoute(next)}
          />
        );

      case 'admin':
        if (!sessionUser || !isAdmin) {
          return (
            <div className="max-w-xl mx-auto px-4 py-8">
              <Alert tone="error" title="Restricted area">
                Administrator privileges are required to view this dashboard.
              </Alert>
            </div>
          );
        }
        return <AdminDashboardScreen t={t} adminEmail={sessionUser.email || ''} />;

      case 'about':
        return (
          <AboutUsScreen
            lang={lang}
            isSignedIn={Boolean(sessionUser && emailVerified && account)}
            onNavigate={setRoute}
            onRegister={() => setRoute('register')}
          />
        );

      case 'support':
      case 'help':
        return (
          <SupportScreen
            lang={lang}
            defaultEmail={sessionUser?.email || ''}
            onNavigate={setRoute}
          />
        );

      case 'faq':
        return <FaqScreen lang={lang} onNavigate={setRoute} />;

      case 'home':
      default:
        return (
          <HomeScreen
            t={t}
            lang={lang}
            isSignedIn={Boolean(sessionUser && emailVerified)}
            isAdmin={isAdmin}
            account={account}
            workerProfile={workerProfile}
            openJobs={openJobs}
            onNavigate={setRoute}
            onSignIn={() => setRoute('sign-in')}
            onRegister={() => setRoute('register')}
          />
        );
    }
  };

  return (
    <ErrorBoundary>
      <ToastProvider>
        <div
          className={`min-h-screen flex flex-col bg-slate-50 ${
            sessionUser && emailVerified && account ? 'pb-20 md:pb-0' : ''
          }`}
        >
          {/* Clean 3-zone Top Bar Contract */}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 md:gap-8">
              {/* Zone 1: Single text element wordmark (+ mobile menu trigger when signed out) */}
              <div className="flex items-center gap-2 shrink-0">
                {(!sessionUser || !emailVerified || !account) && (
                  <button
                    type="button"
                    aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    aria-expanded={mobileMenuOpen}
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                    className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {mobileMenuOpen ? (
                      <X className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Menu className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setRoute('home');
                  }}
                  aria-label="iJobConnect home"
                  className="whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center"
                >
                  <BrandLockup size="sm" />
                </button>
              </div>

              {/* Zone 2: Concise single-line nav links on desktop (Main menu + role links after login) */}
              <nav
                aria-label="Primary"
                className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-bold text-slate-600"
              >
                <button
                  type="button"
                  onClick={() => setRoute('home')}
                  className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                    route === 'home' ? 'text-[#047857] underline' : ''
                  }`}
                >
                  {t('navHome')}
                </button>

                {sessionUser && emailVerified && account ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setRoute('dashboard')}
                      className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                        route === 'dashboard' ? 'text-[#047857] underline' : ''
                      }`}
                    >
                      {t('navDashboard')}
                    </button>
                    {account.role === 'employer' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setRoute('post-job')}
                          className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                            route === 'post-job' ? 'text-[#047857] underline' : ''
                          }`}
                        >
                          {t('navPostJob')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRoute('my-jobs')}
                          className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                            route === 'my-jobs' ? 'text-[#047857] underline' : ''
                          }`}
                        >
                          {t('navMyJobs')}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setRoute('jobs')}
                          className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                            route === 'jobs' ? 'text-[#047857] underline' : ''
                          }`}
                        >
                          {t('navJobs')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRoute('offers')}
                          className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                            route === 'offers' ? 'text-[#047857] underline' : ''
                          }`}
                        >
                          {t('navOffers')}
                        </button>
                      </>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setRoute('admin')}
                        className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                          route === 'admin' ? 'text-[#047857] underline' : ''
                        }`}
                      >
                        {t('navAdmin')}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setRoute('about')}
                      className={`hidden lg:inline-block whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                        route === 'about' ? 'text-[#047857] underline' : ''
                      }`}
                    >
                      {t('navAbout')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('support')}
                      className={`hidden lg:inline-block whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                        route === 'support' || route === 'help' ? 'text-[#047857] underline' : ''
                      }`}
                    >
                      {t('navSupport')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('faq')}
                      className={`hidden lg:inline-block whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                        route === 'faq' ? 'text-[#047857] underline' : ''
                      }`}
                    >
                      {t('navFaq')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setRoute('about')}
                      className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                        route === 'about' ? 'text-[#047857] underline' : ''
                      }`}
                    >
                      {t('navAbout')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('support')}
                      className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                        route === 'support' || route === 'help' ? 'text-[#047857] underline' : ''
                      }`}
                    >
                      {t('navSupport')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('faq')}
                      className={`whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline cursor-pointer ${
                        route === 'faq' ? 'text-[#047857] underline' : ''
                      }`}
                    >
                      Frequently Asked Questions
                    </button>
                  </>
                )}
              </nav>

              {/* Zone 3: Language switcher + notifications + user profile/auth action */}
              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Language"
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Language)}
                  className="min-h-[38px] px-2.5 py-1 bg-emerald-50 text-[#064E3B] border border-emerald-200 hover:bg-emerald-100 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  <option value="en">EN</option>
                  <option value="pcm">Pidgin</option>
                </select>

                {sessionUser && emailVerified && (
                  <button
                    type="button"
                    aria-label="Notifications"
                    onClick={() => setNotifOpen(true)}
                    className="min-w-[40px] min-h-[38px] px-2 flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                  >
                    <Bell className="w-4 h-4 text-slate-700" aria-hidden="true" />
                    {unreadCount > 0 && (
                      <span className="ml-1 text-xs font-bold text-[#047857] tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                )}

                {sessionUser ? (
                  emailVerified && account ? (
                    <div ref={userMenuRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setUserMenuOpen((prev) => !prev)}
                        aria-haspopup="menu"
                        aria-expanded={userMenuOpen}
                        aria-label="User menu"
                        className={`min-h-[38px] pl-1.5 pr-2.5 py-1 rounded-xl border flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          userMenuOpen || route === 'profile' || route === 'availability'
                            ? 'bg-emerald-50 border-[#047857] text-[#064E3B]'
                            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        {account.photoUrl || workerProfile?.photoUrl ? (
                          <img
                            src={account.photoUrl || workerProfile?.photoUrl}
                            alt={account.name}
                            className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#064E3B] text-[11px] font-bold flex items-center justify-center shrink-0">
                            {(account.name.trim()[0] || 'U').toUpperCase()}
                          </span>
                        )}
                        <span className="max-w-[110px] truncate">{account.name.split(' ')[0]}</span>
                        {account.verificationStatus === 'verified' && (
                          <VerifiedSealIcon className="w-4 h-4 shrink-0" />
                        )}
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                            userMenuOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {userMenuOpen && (
                        <div
                          role="menu"
                          aria-label="User options"
                          className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setUserMenuOpen(false);
                              setRoute('dashboard');
                            }}
                            className={`w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-bold flex items-center gap-2.5 cursor-pointer transition-colors ${
                              route === 'dashboard'
                                ? 'bg-emerald-50 text-[#064E3B]'
                                : 'text-slate-800 hover:bg-emerald-50 hover:text-[#064E3B]'
                            }`}
                          >
                            <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{t('navDashboard')}</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setUserMenuOpen(false);
                              setRoute('profile');
                            }}
                            className={`w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-bold flex items-center gap-2.5 cursor-pointer transition-colors ${
                              route === 'profile' || route === 'availability'
                                ? 'bg-emerald-50 text-[#064E3B]'
                                : 'text-slate-800 hover:bg-emerald-50 hover:text-[#064E3B]'
                            }`}
                          >
                            <UserIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Profile</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setUserMenuOpen(false);
                              void handleSignOut();
                            }}
                            className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-bold text-red-700 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer transition-colors"
                          >
                            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Logout</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => void handleSignOut()}>
                      <span>{t('signOut')}</span>
                    </Button>
                  )
                ) : (
                  <div ref={joinMenuRef} className="relative shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      aria-haspopup="menu"
                      aria-expanded={joinMenuOpen}
                      onClick={() => setJoinMenuOpen((prev) => !prev)}
                    >
                      <span>Join us</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${joinMenuOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </Button>

                    {joinMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Join us options"
                        className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setJoinMenuOpen(false);
                            setRoute('sign-in');
                          }}
                          className={`w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-bold flex items-center gap-2.5 cursor-pointer transition-colors ${
                            route === 'sign-in'
                              ? 'bg-emerald-50 text-[#064E3B]'
                              : 'text-slate-800 hover:bg-emerald-50 hover:text-[#064E3B]'
                          }`}
                        >
                          <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t('signIn')}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setJoinMenuOpen(false);
                            setRoute('register');
                          }}
                          className={`w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-bold flex items-center gap-2.5 cursor-pointer transition-colors ${
                            route === 'register'
                              ? 'bg-emerald-50 text-[#064E3B]'
                              : 'text-slate-800 hover:bg-emerald-50 hover:text-[#064E3B]'
                          }`}
                        >
                          <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t('register')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            {mobileMenuOpen && (!sessionUser || !emailVerified || !account) && (
              <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
                {[
                  { target: 'home' as AppRoute, label: t('navHome') },
                  { target: 'about' as AppRoute, label: t('navAbout') },
                  { target: 'support' as AppRoute, label: t('navSupport') },
                  { target: 'faq' as AppRoute, label: 'Frequently Asked Questions' },
                ].map((item) => (
                  <button
                    key={item.target}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setRoute(item.target);
                    }}
                    className={`w-full min-h-[44px] px-3 rounded-xl text-left text-sm font-bold flex items-center cursor-pointer ${
                      route === item.target
                        ? 'bg-emerald-50 text-[#064E3B]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </header>

          {isOffline && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 w-full">
              <Alert tone="warning" title={lang === 'pcm' ? 'Network don drop' : 'Offline mode'}>
                {lang === 'pcm'
                  ? 'Your phone no get internet right now. Check network before you save or accept work.'
                  : 'Your connection is offline. Reconnect before saving updates or responding to offers.'}
              </Alert>
            </div>
          )}

          {dbOfflineWarning && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 w-full">
              <Alert tone="warning" title="Database offline">
                {dbOfflineError ? (
                  <span>{dbOfflineError}</span>
                ) : (
                  <span>
                    Set <span className="font-bold">MONGODB_URI</span> to enable sign-in and live data persistence.
                  </span>
                )}
              </Alert>
            </div>
          )}

          {activationNotice && (
            <div className="max-w-4xl mx-auto px-4 pt-4 w-full">
              <Alert tone="success">{activationNotice}</Alert>
            </div>
          )}

          {authError && (
            <div className="max-w-4xl mx-auto px-4 pt-4 w-full">
              <Alert tone="error">{authError}</Alert>
            </div>
          )}

          <main className="flex-1">{renderContent()}</main>

          {/* Quiet study footer */}
          <footer className="border-t border-slate-200 bg-white py-5 px-4 sm:px-6 text-xs text-slate-600">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
              <p className="inline-flex items-center gap-2">
                <BrandMark className="w-5 h-5 shrink-0" />
                <span>{t('footerStudy')}</span>
              </p>
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => setRoute('about')}
                  className="font-bold text-slate-800 hover:underline cursor-pointer"
                >
                  {t('navAbout')}
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('support')}
                  className="font-bold text-slate-800 hover:underline cursor-pointer"
                >
                  {t('navSupport')}
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('faq')}
                  className="font-bold text-slate-800 hover:underline cursor-pointer"
                >
                  Frequently Asked Questions
                </button>
                {sessionUser && account && (
                  <button
                    type="button"
                    onClick={() => setAccountOpen(true)}
                    className="font-bold text-slate-800 hover:underline cursor-pointer"
                  >
                    Privacy & Account
                  </button>
                )}
              </div>
            </div>
          </footer>

          {/* Mobile Bottom Tab Bar (Only shown after login & email activation, role-scoped) */}
          {sessionUser && emailVerified && account && (
            <nav
              aria-label="Mobile navigation"
              className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xs border-t border-slate-200 grid grid-cols-4 h-16"
            >
              {(account.role === 'employer'
                ? [
                    { tabRoute: 'dashboard' as AppRoute, label: t('navDashboard'), Icon: LayoutDashboard },
                    { tabRoute: 'post-job' as AppRoute, label: t('navPostJob'), Icon: PlusCircle },
                    { tabRoute: 'my-jobs' as AppRoute, label: t('navMyJobs'), Icon: ClipboardList },
                    isAdmin
                      ? { tabRoute: 'admin' as AppRoute, label: t('navAdmin'), Icon: Sliders }
                      : { tabRoute: 'help' as AppRoute, label: t('navHelp'), Icon: HelpCircle },
                  ]
                : account.role === 'admin'
                  ? [
                      { tabRoute: 'dashboard' as AppRoute, label: t('navDashboard'), Icon: LayoutDashboard },
                      { tabRoute: 'admin' as AppRoute, label: t('navAdmin'), Icon: Sliders },
                      { tabRoute: 'post-job' as AppRoute, label: t('navPostJob'), Icon: PlusCircle },
                      { tabRoute: 'jobs' as AppRoute, label: t('navJobs'), Icon: Briefcase },
                    ]
                  : [
                      { tabRoute: 'dashboard' as AppRoute, label: t('navDashboard'), Icon: LayoutDashboard },
                      { tabRoute: 'jobs' as AppRoute, label: t('navJobs'), Icon: Briefcase },
                      { tabRoute: 'offers' as AppRoute, label: t('navOffers'), Icon: CheckSquare },
                      { tabRoute: 'help' as AppRoute, label: t('navHelp'), Icon: HelpCircle },
                    ]
              ).map(({ tabRoute, label, Icon }) => {
                const active = route === tabRoute;
                return (
                  <button
                    key={tabRoute}
                    type="button"
                    onClick={() => setRoute(tabRoute)}
                    className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                      active ? 'bg-emerald-50 text-[#047857] font-bold' : 'text-slate-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    <span className="text-[11px] leading-tight">{label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Notifications Modal */}
          <Modal
            open={notifOpen}
            onClose={() => setNotifOpen(false)}
            title="Notifications"
          >
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-600 py-4">No notifications yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`py-3 flex items-start justify-between gap-3 ${
                      n.read ? 'opacity-65' : ''
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={async () => {
                          await markNotificationRead(n.id);
                          if (sessionUser) {
                            setNotifications(await fetchUserNotifications(sessionUser.uid));
                          }
                        }}
                        className="text-xs font-bold text-[#047857] whitespace-nowrap min-h-[36px] px-2 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Modal>

          <AccountModal
            open={accountOpen}
            onClose={() => setAccountOpen(false)}
            account={account}
            workerProfile={workerProfile}
            isAdmin={isAdmin}
            onEditOnboarding={() => setRoute('onboarding')}
            onDeleteAccount={async () => {
              if (!sessionUser) return;
              await deleteUserAccountData(sessionUser.uid);
              await handleSignOut();
            }}
            onSignOut={handleSignOut}
          />
        </div>
      </ToastProvider>
    </ErrorBoundary>
  );
}
