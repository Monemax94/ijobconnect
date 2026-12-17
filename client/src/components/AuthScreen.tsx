import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  MailCheck,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { formatAreaLabel, parseAreaState } from '../data/nigeria';
import {
  loginUser,
  registerUser,
  requestPasswordReset,
  resetPasswordWithToken,
  type SessionUser,
} from '../services/apiService';
import type { Language, UserRole } from '../types/ijobconnect';
import { BrandLockup } from './BrandLogo';
import { LocationSelectorFields } from './LocationSelectorFields';
import { Alert, Button, Field, TextInput } from './ui/Primitives';

export type AuthMode = 'sign-in' | 'register' | 'forgot-password' | 'reset-password';

interface AuthScreenProps {
  mode: AuthMode;
  lang: Language;
  t: (key: string) => string;
  resetToken?: string;
  initialEmail?: string;
  onSwitchMode: (mode: AuthMode) => void;
  onAuthSuccess: (user: SessionUser, previewActivationUrl?: string, smtpError?: string) => void;
  onBackHome: () => void;
}

function mapAuthError(err: unknown, lang: Language): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return lang === 'pcm'
      ? 'Email or password no correct. Check am well or reset your password.'
      : 'Incorrect email or password. Please check your details or reset your password.';
  }
  if (code === 'auth/email-already-in-use') {
    return lang === 'pcm'
      ? 'Dis email don already get account. Sign in or reset your password.'
      : 'An account already exists with this email address. Try signing in or resetting your password.';
  }
  if (code === 'auth/invalid-email') {
    return lang === 'pcm'
      ? 'Abeg put correct email address.'
      : 'Please enter a valid email address.';
  }
  if (code === 'auth/weak-password') {
    return lang === 'pcm'
      ? 'Password must reach at least 6 characters.'
      : 'Password must be at least 6 characters long.';
  }
  if (code === 'auth/account-suspended') {
    return msg || (lang === 'pcm'
      ? 'Dem don suspend your account because of terms of service matter. Contact support.'
      : 'Your account has been suspended for breaching the iJobConnect terms of service.');
  }
  if (code === 'auth/network-request-failed') {
    return lang === 'pcm'
      ? 'Network problem. Check your server connection and try again.'
      : 'Network error. Please check your local server connection and try again.';
  }
  return msg || 'Authentication failed. Please try again.';
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  mode,
  lang,
  t,
  resetToken = '',
  initialEmail = '',
  onSwitchMode,
  onAuthSuccess,
  onBackHome,
}) => {
  const parsedDefaultArea = parseAreaState(undefined);
  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>('job-seeker');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState('');
  const [selectedState, setSelectedState] = useState(parsedDefaultArea.state);
  const [selectedCity, setSelectedCity] = useState(parsedDefaultArea.city);
  const [selectedArea, setSelectedArea] = useState(parsedDefaultArea.area);
  const [customArea, setCustomArea] = useState('');
  const [isCustomArea, setIsCustomArea] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resetSentTo, setResetSentTo] = useState('');
  const [previewResetUrl, setPreviewResetUrl] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [activeResetToken, setActiveResetToken] = useState(resetToken);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  // Flash auth/invalid-credentials error and automatically hide it after a few seconds
  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(''), 5000);
    return () => window.clearTimeout(timer);
  }, [error]);

  const switchTo = (next: AuthMode) => {
    setError('');
    setResetSentTo('');
    setPreviewResetUrl('');
    setResetSuccess(false);
    onSwitchMode(next);
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginUser({ email: trimmedEmail, password });
      onAuthSuccess(res.user);
    } catch (err) {
      setError(mapAuthError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (isCustomArea && !customArea.trim()) {
      setError(`Please enter your specific area or street in ${selectedCity}.`);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter the same password.');
      return;
    }
    if (!consentAccepted) {
      setError('Please accept the pilot data consent notice to continue.');
      return;
    }

    const chosenArea = (isCustomArea ? customArea.trim() : selectedArea) || selectedCity;
    const resolvedArea = formatAreaLabel(chosenArea, selectedCity, selectedState);

    setSubmitting(true);
    try {
      const res = await registerUser({
        name: trimmedName,
        email: trimmedEmail,
        password,
        phone: phone.trim(),
        role,
        area: resolvedArea,
        consentAccepted,
      });
      onAuthSuccess(res.user, res.previewActivationUrl, res.smtpError);
    } catch (err) {
      setError(mapAuthError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSentTo('');
    setPreviewResetUrl('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter the email address linked to your account.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPasswordReset(trimmedEmail);
      setResetSentTo(trimmedEmail);
      if (res.previewResetUrl) {
        setPreviewResetUrl(res.previewResetUrl);
      }
    } catch (err) {
      setError(mapAuthError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const tokenToUse = activeResetToken || resetToken;
    if (!tokenToUse) {
      setError('Reset token is missing. Request a new password reset link.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordWithToken(tokenToUse, password);
      setResetSuccess(true);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(mapAuthError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const openLocalPreviewReset = () => {
    if (!previewResetUrl) return;
    try {
      const parsed = new URL(previewResetUrl);
      const token = parsed.searchParams.get('resetToken') || '';
      if (token) {
        setActiveResetToken(token);
        setPassword('');
        setConfirmPassword('');
        switchTo('reset-password');
        return;
      }
    } catch {
      // Fallback below
    }
    window.location.assign(previewResetUrl);
  };

  const titles: Record<AuthMode, { heading: string; sub: string }> = {
    'sign-in': {
      heading: lang === 'pcm' ? 'Sign in to your account' : 'Sign in to iJobConnect',
      sub:
        lang === 'pcm'
          ? 'Enter your email and password to see daily jobs or manage workers.'
          : 'Enter your registered email and password to access your workspace.',
    },
    register: {
      heading: lang === 'pcm' ? 'Create your iJobConnect account' : 'Create your account',
      sub:
        lang === 'pcm'
          ? 'Register with your email. We go send confirmation link to activate your account.'
          : 'Register with your email address. We will send an activation link to confirm your email before setup.',
    },
    'forgot-password': {
      heading: lang === 'pcm' ? 'Reset your password' : 'Reset your password',
      sub:
        lang === 'pcm'
          ? 'Put your email address make we send you link to choose new password.'
          : 'Enter the email address for your account and we will send a password reset link.',
    },
    'reset-password': {
      heading: 'Choose a new password',
      sub: 'Enter and confirm your new password below, then sign in with your email.',
    },
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 hover:text-[#047857] min-h-[40px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to home</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Context Panel */}
        <div className="lg:col-span-5 hero-emerald-surface rounded-2xl p-6 sm:p-8 text-white flex flex-col justify-center gap-5">
          <BrandLockup light size="sm" />
          <div className="space-y-3">
            <p className="text-xs font-bold tracking-wide text-amber-300">
              Nigeria Daily Hustle Job Board
            </p>
            <h1 className="text-2xl sm:text-3xl text-white leading-tight">
              {titles[mode].heading}
            </h1>
            <p className="text-sm text-emerald-50/90 leading-relaxed">{titles[mode].sub}</p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 card-surface rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Segmented switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'sign-in'}
                onClick={() => switchTo('sign-in')}
                className={`min-h-[40px] px-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'sign-in'
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('signIn')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchTo('register')}
                className={`min-h-[40px] px-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('register')}
              </button>
            </div>

            {error && <Alert tone="error">{error}</Alert>}

            {/* SIGN IN FORM */}
            {mode === 'sign-in' && (
              <form onSubmit={handleSignInSubmit} className="space-y-4" noValidate>
                <Field label="Email address" htmlFor="signin-email" required>
                  <TextInput
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </Field>

                <Field label="Password" htmlFor="signin-password" required>
                  <div className="relative">
                    <TextInput
                      id="signin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-12"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </Field>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => switchTo('forgot-password')}
                    className="text-xs font-bold text-[#047857] hover:underline min-h-[36px] px-1 cursor-pointer"
                  >
                    {t('forgotPassword')}
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  className="w-full"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{t('signIn')}</span>
                </Button>
              </form>
            )}

            {/* REGISTER FORM */}
            {mode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setRole('job-seeker')}
                    className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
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
                    className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                      role === 'employer'
                        ? 'bg-[#047857] text-white shadow-2xs'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {t('roleEmployer')}
                  </button>
                </div>

                <Field label={t('fullNameLabel')} htmlFor="reg-name" required>
                  <TextInput
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g. Chinedu Okafor"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Email address"
                    htmlFor="reg-email"
                    hint="We will send an activation link."
                    required
                  >
                    <TextInput
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </Field>

                  <Field label={t('phoneLabel')} htmlFor="reg-phone" hint="Optional now, add in profile">
                    <TextInput
                      id="reg-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+234 803 000 0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </Field>
                </div>

                <LocationSelectorFields
                  idPrefix="reg"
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Password"
                    htmlFor="reg-password"
                    hint="At least 6 characters"
                    required
                  >
                    <div className="relative">
                      <TextInput
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Create password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pr-12"
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </Field>

                  <Field label="Confirm password" htmlFor="reg-confirm" required>
                    <div className="relative">
                      <TextInput
                        id="reg-confirm"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Repeat password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pr-12"
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </Field>
                </div>

                <label className="flex items-start gap-3 bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#047857] shrink-0"
                  />
                  <span className="text-xs text-slate-800 leading-snug">{t('consentText')}</span>
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  className="w-full"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Create account & send activation email</span>
                </Button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {mode === 'forgot-password' && (
              <form onSubmit={handleForgotSubmit} className="space-y-4" noValidate>
                {resetSentTo && (
                  <Alert tone="success" title="Reset link ready">
                    <p>
                      If an account exists for <span className="font-bold">{resetSentTo}</span>, a
                      password reset link was sent.
                    </p>
                    {previewResetUrl && (
                      <div className="mt-3">
                        <Button type="button" variant="outline" size="sm" onClick={openLocalPreviewReset}>
                          Open local password reset form
                        </Button>
                      </div>
                    )}
                  </Alert>
                )}

                <Field
                  label="Registered email address"
                  htmlFor="forgot-email"
                  hint="Enter the email you used when creating your account."
                  required
                >
                  <TextInput
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </Field>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  className="w-full"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>Send password reset link</span>
                </Button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => switchTo('sign-in')}
                    className="text-sm font-bold text-[#047857] hover:underline min-h-[40px] px-2 cursor-pointer"
                  >
                    Back to sign in
                  </button>
                </div>
              </form>
            )}

            {/* RESET PASSWORD CONFIRM FORM */}
            {mode === 'reset-password' && (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4" noValidate>
                {resetSuccess ? (
                  <Alert tone="success" title="Password updated">
                    <p className="mb-3">Your password has been updated. You can now sign in.</p>
                    <Button type="button" variant="primary" size="sm" onClick={() => switchTo('sign-in')}>
                      Go to sign in
                    </Button>
                  </Alert>
                ) : (
                  <>
                    <Field label="New password" htmlFor="reset-password" hint="At least 6 characters" required>
                      <TextInput
                        id="reset-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Enter new password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        required
                      />
                    </Field>
                    <Field label="Confirm new password" htmlFor="reset-confirm" required>
                      <TextInput
                        id="reset-confirm"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Repeat new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        minLength={6}
                        required
                      />
                    </Field>
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      loading={submitting}
                      className="w-full"
                    >
                      <KeyRound className="w-4 h-4" aria-hidden="true" />
                      <span>Save new password</span>
                    </Button>
                  </>
                )}
              </form>
            )}
          </div>

          <p className="text-xs text-slate-600 text-center pt-2 border-t border-slate-100">
            {mode === 'register' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchTo('sign-in')}
                  className="font-bold text-[#047857] hover:underline cursor-pointer"
                >
                  Sign in here
                </button>
              </>
            ) : (
              <>
                New to iJobConnect?{' '}
                <button
                  type="button"
                  onClick={() => switchTo('register')}
                  className="font-bold text-[#047857] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

interface EmailActivationGateProps {
  email: string;
  lang: Language;
  smtpConfigured?: boolean;
  previewActivationUrl?: string;
  initialSmtpError?: string;
  onActivateWithToken: (token: string) => Promise<void>;
  onCheckVerified: () => Promise<boolean>;
  onResendEmail: () => Promise<{ sentViaSmtp?: boolean; previewActivationUrl?: string; smtpError?: string }>;
  onSignOut: () => Promise<void>;
}

export const EmailActivationGate: React.FC<EmailActivationGateProps> = ({
  email,
  lang,
  smtpConfigured = false,
  previewActivationUrl: initialPreviewUrl,
  initialSmtpError = '',
  onActivateWithToken,
  onCheckVerified,
  onResendEmail,
  onSignOut,
}) => {
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [activatingPreview, setActivatingPreview] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(initialPreviewUrl || '');
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'info' | 'success' | 'warning' | 'error';
    text: string;
  } | null>(
    initialSmtpError
      ? {
          tone: 'error',
          text: `Could not deliver the activation email (${initialSmtpError}).`,
        }
      : null,
  );

  const handleCheck = async () => {
    setChecking(true);
    setStatusMessage(null);
    try {
      const ok = await onCheckVerified();
      if (!ok) {
        setStatusMessage({
          tone: 'warning',
          text:
            lang === 'pcm'
              ? 'Your email never confirm yet. Click di link first, then tap dis button again.'
              : smtpConfigured || !previewUrl
                ? 'Your email is not confirmed yet. Open the activation link sent to your inbox (check spam/junk if needed) and try again.'
                : 'Your email is not confirmed yet. Click the activation link in your inbox (or use the local activation button below) and try again.',
        });
      }
    } catch (err) {
      setStatusMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to check activation status.',
      });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setStatusMessage(null);
    try {
      const res = await onResendEmail();
      if (res.sentViaSmtp) {
        setPreviewUrl('');
        setStatusMessage({
          tone: 'success',
          text: `Activation email sent to ${email}. Check your inbox and spam folder.`,
        });
      } else if (res.previewActivationUrl) {
        setPreviewUrl(res.previewActivationUrl);
        setStatusMessage({
          tone: 'success',
          text: 'Local mode: email delivery is not configured, so a fresh activation link was generated below and logged in your server terminal.',
        });
      } else if (res.smtpError) {
        setStatusMessage({
          tone: 'error',
          text: `Could not deliver the activation email (${res.smtpError}).`,
        });
      } else {
        setStatusMessage({
          tone: 'warning',
          text: 'Email delivery is not configured on the server yet. Contact the administrator.',
        });
      }
    } catch (err) {
      setStatusMessage({
        tone: 'error',
        text: mapAuthError(err, lang),
      });
    } finally {
      setResending(false);
    }
  };

  const handleActivatePreview = async () => {
    if (!previewUrl) return;
    setActivatingPreview(true);
    setStatusMessage(null);
    try {
      const parsed = new URL(previewUrl);
      const token = parsed.searchParams.get('activateToken') || '';
      if (!token) {
        throw new Error('Activation token missing in preview URL.');
      }
      await onActivateWithToken(token);
    } catch (err) {
      setStatusMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Failed to activate account.',
      });
    } finally {
      setActivatingPreview(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="card-surface rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#047857] shrink-0">
            <MailCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl text-slate-900">
              {lang === 'pcm' ? 'Confirm your email address' : 'Activate your account'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              We sent a confirmation link to{' '}
              <span className="font-bold text-slate-900">{email || 'your email'}</span>. Confirm your
              email before accessing jobs, offers, or onboarding.
            </p>
          </div>
        </div>

        {statusMessage && <Alert tone={statusMessage.tone}>{statusMessage.text}</Alert>}

        {!smtpConfigured && previewUrl && (
          <Alert tone="info" title="Local development activation link">
            <p className="mb-3">
              SMTP email delivery is not configured locally. Click below to activate your account
              right away (the link is also printed in your Node server terminal).
            </p>
            <Button
              type="button"
              variant="leaf"
              size="sm"
              loading={activatingPreview}
              onClick={handleActivatePreview}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Activate account now</span>
            </Button>
          </Alert>
        )}

        <div className="space-y-2 text-xs text-slate-600 border-t border-b border-slate-200 py-4">
          <p className="font-bold text-slate-800">Next steps:</p>
          <p>
            1. Open the activation email sent to your inbox
            {!smtpConfigured && previewUrl ? ' (or click the local activation button above)' : ''}.
          </p>
          <p>2. Follow the verification link to activate your email.</p>
          <p>3. Sign in on the login page with your email and password to open your dashboard.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            loading={checking}
            onClick={handleCheck}
            className="flex-1"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>I&apos;ve confirmed my email</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            loading={resending}
            onClick={handleResend}
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Resend link</span>
          </Button>
        </div>

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 hover:underline min-h-[36px] px-2 cursor-pointer"
          >
            Sign out or use a different email address
          </button>
        </div>
      </div>
    </div>
  );
};
