import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Copy,
  HelpCircle,
  Mail,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { NIGERIA_STATES, SKILLS_TAXONOMY } from '../data/nigeria';
import type { AppRoute, Language } from '../types/ijobconnect';
import { TRADE_IMAGES, TradeImage } from './TradeImage';
import { Alert, Button, Card, Field, Select, TextInput } from './ui/Primitives';
import { useToast } from './ui/Toast';

interface InfoScreenNavProps {
  lang: Language;
  isSignedIn: boolean;
  onNavigate: (route: AppRoute) => void;
  onRegister: () => void;
}

export const AboutUsScreen: React.FC<InfoScreenNavProps> = ({
  lang,
  isSignedIn,
  onNavigate,
  onRegister,
}) => {
  const isPidgin = lang === 'pcm';

  const pillars = [
    {
      num: '01',
      title: isPidgin ? 'Fair Handwork Matching' : 'Transparent Weighted Matching',
      body: isPidgin
        ? 'Every daily job dey score nearby workers using 4 clear checks: handwork fit (40%), distance from site (30%), free time overlap (20%), and experience/tools (10%).'
        : 'Every daily job scores nearby workers across four transparent factors: skills cosine similarity (40%), Haversine distance (30%), working-hours overlap (20%), and experience with tools (10%).',
    },
    {
      num: '02',
      title: isPidgin ? 'Every State Inside Nigeria' : 'Built for All 36 States & FCT Abuja',
      body: isPidgin
        ? 'Whether you dey Lagos, Abuja, Port Harcourt, Kano, Enugu, or Abakaliki, you fit pick your state, city, and exact area inside town.'
        : `From Lagos and Abuja to Kano, Port Harcourt, Enugu, Ibadan, and Abakaliki, workers and employers select their exact state, city, and intra-city district across ${NIGERIA_STATES.length - 1} states and FCT.`,
    },
    {
      num: '03',
      title: isPidgin ? 'Privacy & Trust First' : 'Privacy & Two-Way Accountability',
      body: isPidgin
        ? 'Your phone number and exact street no dey show until employer and worker confirm work. Both sides fit rate each other after work finish.'
        : 'Exact street addresses and phone numbers stay private until a match is confirmed. Account verification, site check-in, and mutual 1–5 star ratings protect both workers and hirers.',
    },
    {
      num: '04',
      title: isPidgin ? '8 Trades, Zero Stress' : 'Standardized Skilled Trades',
      body: isPidgin
        ? 'Bricklayers, painters, tilers, electricians, plumbers, carpenters, cleaners, and loaders dey find steady daily work without long story.'
        : `Covering ${SKILLS_TAXONOMY.length} standardized skill vectors across bricklaying, painting, tiling, plumbing, electrical work, carpentry, post-build cleaning, and general labour.`,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 hero-emerald-surface rounded-2xl p-6 sm:p-9 text-white flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-bold tracking-wide text-amber-300">
              {isPidgin ? 'About iJobConnect' : 'About iJobConnect · Nigeria Daily Hustle Job Board'}
            </p>
            <h1 className="text-3xl sm:text-4xl text-white leading-[1.15]">
              {isPidgin
                ? 'Dignified daily work wey connect skilled hands with people wey need dem'
                : 'Connecting skilled daily workers and verified hirers across Nigeria'}
            </h1>
            <p className="text-sm sm:text-base text-emerald-50/90 leading-relaxed max-w-2xl">
              {isPidgin
                ? 'iJobConnect help artisans and daily workers find nearby work fast without agent wahala, and e help households and contractors hire trusted hands sharp-sharp.'
                : 'iJobConnect replaces word-of-mouth guesswork and middleman delays with clear, location-aware job matching so artisans find fair daily shifts and households or contractors hire reliable hands quickly.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isSignedIn ? (
              <Button variant="amber" size="lg" onClick={() => onNavigate('home')}>
                <span>{isPidgin ? 'Go to my workspace' : 'Go to workspace'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button variant="amber" size="lg" onClick={onRegister}>
                <span>{isPidgin ? 'Create free account' : 'Create free account'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
            <Button
              variant="outline"
              size="lg"
              onClick={() => onNavigate('faq')}
              className="bg-white text-slate-900 border-white hover:bg-emerald-50"
            >
              <span>{isPidgin ? 'Read FAQ' : 'Read FAQ'}</span>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 min-h-[240px]">
          <TradeImage
            src={TRADE_IMAGES.hero}
            alt="Skilled tradespeople collaborating at a Nigerian construction site"
            className="w-full h-full lg:h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex flex-col justify-end p-5">
            <p className="text-xs font-bold text-amber-300">Nationwide Artisan Network</p>
            <p className="text-sm text-white font-bold mt-0.5">
              Bricklayers · Painters · Electricians · Plumbers · Carpenters · Cleaners
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl text-slate-900">
            {isPidgin ? 'How we dey run am' : 'How iJobConnect delivers reliable matches'}
          </h2>
          <span className="text-xs text-slate-500">NDPA 2023 compliant · Verified accounts</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pillars.map((item) => (
            <Card key={item.num} className="space-y-2">
              <p className="text-xs font-bold text-[#047857] tabular-nums">{item.num}</p>
              <h3 className="text-lg font-sans font-bold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl text-slate-900">
            {isPidgin ? 'You get question or need help?' : 'Need assistance with your account or a shift?'}
          </h2>
          <p className="text-sm text-slate-600">
            {isPidgin
              ? 'Check our Support page or read common questions anytime.'
              : 'Visit our Support desk for direct assistance or browse frequently asked questions.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={() => onNavigate('faq')}>
            Frequently Asked Questions
          </Button>
          <Button variant="primary" onClick={() => onNavigate('support')}>
            Contact Support
          </Button>
        </div>
      </Card>
    </div>
  );
};

interface SupportScreenProps {
  lang: Language;
  defaultEmail?: string;
  onNavigate: (route: AppRoute) => void;
}

export const SupportScreen: React.FC<SupportScreenProps> = ({
  lang,
  defaultEmail = '',
  onNavigate,
}) => {
  const { pushToast } = useToast();
  const isPidgin = lang === 'pcm';

  const [category, setCategory] = useState('Account & Email Activation');
  const [email, setEmail] = useState(defaultEmail);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  const handleCopySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText('support@ijobconnect.ng');
      pushToast('Copied support@ijobconnect.ng', 'success');
    } catch {
      pushToast('Email: support@ijobconnect.ng', 'info');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address so our team can reply.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Please add a brief subject (at least 3 characters).');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please describe the issue in at least 10 characters.');
      return;
    }
    const ticketRef = `IJC-${Date.now().toString().slice(-6)}`;
    setSubmittedRef(ticketRef);
    pushToast('Support request prepared', 'success');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wide text-[#047857]">
            {isPidgin ? 'Help & Support Desk' : 'Support & Safety Desk'}
          </p>
          <h1 className="text-2xl sm:text-3xl text-slate-900 mt-1">
            {isPidgin ? 'How we fit help you today?' : 'How can we help you?'}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {isPidgin
              ? 'Get help with email activation, ID verification, job offers, or safety issues anywhere inside Nigeria.'
              : 'Get assistance with email activation, account verification, job offers, or workplace safety across all 36 states and FCT Abuja.'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => onNavigate('faq')}>
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
          <span>Browse FAQ</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <Card className="space-y-4">
            <div>
              <h2 className="text-xl text-slate-900">
                {isPidgin ? 'Send message give Support' : 'Send a support message'}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {isPidgin
                  ? 'Fill dis short form and our team go check am sharp-sharp.'
                  : 'Fill out the details below and our support desk will follow up by email.'}
              </p>
            </div>

            {error && <Alert tone="error">{error}</Alert>}

            {submittedRef ? (
              <div className="space-y-4 py-2">
                <Alert tone="success" title={`Reference ${submittedRef} ready`}>
                  Your support message for <strong>{category}</strong> is ready. Send it directly via
                  your mail app below or email <strong>support@ijobconnect.ng</strong> with reference{' '}
                  <strong>{submittedRef}</strong>.
                </Alert>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={`mailto:support@ijobconnect.ng?subject=${encodeURIComponent(
                      `[${submittedRef}] ${category}: ${subject.trim()}`,
                    )}&body=${encodeURIComponent(
                      `From: ${email.trim()}\nCategory: ${category}\n\n${message.trim()}`,
                    )}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold bg-[#047857] text-white hover:bg-[#065F46] transition-colors"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>Open in email app</span>
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSubmittedRef('');
                      setSubject('');
                      setMessage('');
                    }}
                  >
                    Send another message
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Topic" htmlFor="sup-cat" required>
                    <Select
                      id="sup-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="Account & Email Activation">Account & Email Activation</option>
                      <option value="Profile & ID Verification">Profile & ID Verification</option>
                      <option value="Job Matching & Offers">Job Matching & Offers</option>
                      <option value="Site Safety & Dispute">Site Safety & Dispute</option>
                      <option value="Privacy & NDPA Data Request">Privacy & NDPA Data Request</option>
                    </Select>
                  </Field>

                  <Field label="Your email address" htmlFor="sup-email" required>
                    <TextInput
                      id="sup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </Field>
                </div>

                <Field label="Subject" htmlFor="sup-subj" required>
                  <TextInput
                    id="sup-subj"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Verification badge review or shift status question"
                    required
                  />
                </Field>

                <Field label="How can we help?" htmlFor="sup-msg" required>
                  <textarea
                    id="sup-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Include your city, role (job seeker or employer), and what happened..."
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
                  />
                </Field>

                <Button type="submit" size="lg" className="w-full sm:w-auto">
                  <span>Prepare support ticket</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </form>
            )}
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <Card className="space-y-3">
            <h2 className="text-lg font-sans font-bold text-slate-900">Direct Support Channels</h2>
            <div className="space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-100">
                <div className="flex items-center gap-2 min-w-0">
                  <Mail className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
                  <span className="font-bold truncate">support@ijobconnect.ng</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopySupportEmail()}
                  className="text-xs font-bold text-[#047857] hover:underline flex items-center gap-1 cursor-pointer shrink-0 min-h-[36px] px-2"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </button>
              </div>
              <div className="flex items-center gap-2 py-1">
                <PhoneCall className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
                <span>Mon – Sat · 08:00 – 18:00 WAT</span>
              </div>
              <div className="flex items-center gap-2 py-1">
                <MapPin className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                <span>Serving all 36 States & FCT Abuja</span>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Sliders className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              <h2>{isPidgin ? 'Quick Guides' : 'Quick Self-Service Guides'}</h2>
            </div>
            <ul className="space-y-2 text-sm text-slate-600 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#047857] mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {isPidgin
                    ? 'Email confirmation: Check spam folder or click Resend confirmation email.'
                    : 'Not seeing your activation email? Check spam/promotions or tap Resend confirmation email.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#047857] mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {isPidgin
                    ? 'ID check: Click your name > Profile to upload photo and submit ID note.'
                    : 'To upload your photo or request verification, click your name at the top right and open Profile.'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#D97706] mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {isPidgin
                    ? 'Privacy: Exact phone number and house address dey hidden until work confirm.'
                    : 'NDPA 2023 protected: Exact coordinates and phone numbers remain private until a match is confirmed.'}
                </span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
};

interface FaqItem {
  id: string;
  category: 'job-seekers' | 'employers' | 'safety';
  categoryLabel: string;
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'matching-score',
    category: 'job-seekers',
    categoryLabel: 'Job Seekers',
    q: 'How does iJobConnect calculate my job match score?',
    a: 'Every open daily job is scored transparently across four factors: skills cosine similarity (40%), Haversine distance from your chosen area to the work site (30%), working-hours and day overlap (20%), and years of experience plus tool readiness (10%).',
  },
  {
    id: 'email-activation',
    category: 'safety',
    categoryLabel: 'Safety & Privacy',
    q: 'Why must I confirm my email before accessing jobs or posting work?',
    a: 'Mandatory email activation prevents fake accounts and ensures both workers and employers can receive real shift notifications, offer updates, and password resets reliably.',
  },
  {
    id: 'locations',
    category: 'job-seekers',
    categoryLabel: 'Job Seekers',
    q: 'Which states, cities, and areas are supported?',
    a: 'iJobConnect works nationwide across all 36 states and FCT Abuja. During onboarding, profile setup, or job posting, select your State, City / Town, and specific Location / Area in that city—or enter a custom street or estate.',
  },
  {
    id: 'worker-flow',
    category: 'job-seekers',
    categoryLabel: 'Job Seekers',
    q: 'How do offers, accepting/rejecting jobs, and starting work on site work?',
    a: 'Open Jobs or Offers to view matched shifts ranked for your profile. Tap Accept or Reject on any offer. Once the employer accepts and confirms you for the shift, click Start job when you arrive on site to mark the job in progress.',
  },
  {
    id: 'employer-flow',
    category: 'employers',
    categoryLabel: 'Employers',
    q: 'How do employers review matched workers, confirm completion, or cancel a job?',
    a: 'Go to My jobs to see every candidate sorted from highest to lowest match score. You can Accept or Reject each worker, click Confirm job completion once work finishes to unlock 1–5 star ratings, or Cancel job if workers are no longer needed.',
  },
  {
    id: 'profile-photo',
    category: 'job-seekers',
    categoryLabel: 'Job Seekers',
    q: 'Where do I update my profile picture, location, or skills?',
    a: 'Click your name in the top-right header and choose Profile from the dropdown menu. From there you can upload or change your profile picture, pick your city area, adjust your travel radius (1–50 km), and submit an ID verification request.',
  },
  {
    id: 'privacy-ndpa',
    category: 'safety',
    categoryLabel: 'Safety & Privacy',
    q: 'When are my phone number and exact street address shared?',
    a: 'Under NDPA 2023 privacy rules, employers only see computed distance in km and general city/area before confirming a worker. Exact site notes and contact details are only shared between confirmed parties on an active shift.',
  },
  {
    id: 'verification',
    category: 'employers',
    categoryLabel: 'Employers',
    q: 'How do accounts receive the Verified badge?',
    a: 'Both job seekers and employers can submit a document type (such as National ID, Voter Card, Trade Association Card, or CAC registration) and reference in their Profile page. Platform administrators review submissions and award the Verified badge.',
  },
];

export const FaqScreen: React.FC<{ lang: Language; onNavigate: (route: AppRoute) => void }> = ({
  lang,
  onNavigate,
}) => {
  const isPidgin = lang === 'pcm';
  const [filter, setFilter] = useState<'all' | 'job-seekers' | 'employers' | 'safety'>('all');
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  const visibleItems =
    filter === 'all' ? FAQ_ITEMS : FAQ_ITEMS.filter((item) => item.category === filter);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wide text-[#047857]">
            {isPidgin ? 'Common Questions' : 'Frequently Asked Questions'}
          </p>
          <h1 className="text-2xl sm:text-3xl text-slate-900 mt-1">
            {isPidgin ? 'Questions wey people dey ask' : 'Frequently Asked Questions'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isPidgin
              ? 'Clear answers about matching, email activation, verification, and location privacy.'
              : 'Clear answers about job matching, email activation, employer reviews, and NDPA 2023 privacy.'}
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => onNavigate('support')}>
          <span>Contact Support</span>
        </Button>
      </div>

      {/* Interactive Category Filter */}
      <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
        {[
          { id: 'all' as const, label: 'All questions' },
          { id: 'job-seekers' as const, label: 'Job Seekers' },
          { id: 'employers' as const, label: 'Employers' },
          { id: 'safety' as const, label: 'Safety & Privacy' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              filter === tab.id
                ? 'bg-white text-[#064E3B] shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card-surface rounded-2xl overflow-hidden divide-y divide-slate-200">
        {visibleItems.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? '' : item.id)}
                className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#047857]">{item.categoryLabel}</p>
                  <p className="text-sm sm:text-base font-bold text-slate-900">{item.q}</p>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-slate-500 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180 text-[#047857]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-sans font-bold text-slate-900">Still have a question?</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Reach out to our support desk directly and we will help you get started.
          </p>
        </div>
        <Button variant="primary" onClick={() => onNavigate('support')}>
          <span>Go to Support</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Button>
      </Card>
    </div>
  );
};
