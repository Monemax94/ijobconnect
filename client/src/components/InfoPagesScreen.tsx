import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Copy,
  HelpCircle,
  Mail,
  MapPin,
  PhoneCall,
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

  const visualHighlights = [
    {
      num: '01',
      title: isPidgin ? 'Fair Match Scoring' : 'Weighted Local Matching',
      body: isPidgin
        ? 'Skills (40%), distance (30%), free hours (20%), and tools (10%).'
        : 'Skills fit (40%), Haversine distance (30%), hours (20%), and tools (10%).',
      image: TRADE_IMAGES.employerBriefing,
      alt: 'Nigerian contractor discussing daily shifts with tradespeople on site',
    },
    {
      num: '02',
      title: isPidgin ? 'All 36 States & Abuja' : 'Nationwide Coverage',
      body: isPidgin
        ? 'Pick your exact state, city, and town area anywhere in Nigeria.'
        : `Select your exact district across ${NIGERIA_STATES.length - 1} states & FCT Abuja.`,
      image: TRADE_IMAGES.cleanerLoader,
      alt: 'Nigerian site support crew working at a residential entrance',
    },
    {
      num: '03',
      title: isPidgin ? 'Verified & Private' : 'NDPA 2023 Privacy',
      body: isPidgin
        ? 'Phone and house address stay hidden until work confirm.'
        : 'Exact addresses stay private until confirmation; both sides rate work.',
      image: TRADE_IMAGES.verifiedArtisan,
      alt: 'Verified Nigerian electrical technician inspecting a residential panel',
    },
    {
      num: '04',
      title: isPidgin ? 'Skilled Daily Trades' : `${SKILLS_TAXONOMY.length} Daily Trade Skills`,
      body: isPidgin
        ? 'Bricklayers, painters, tilers, electricians, plumbers, carpenters & more.'
        : 'Masons, painters, tilers, plumbers, electricians, carpenters, and loaders.',
      image: TRADE_IMAGES.tradesTeamwork,
      alt: 'Nigerian painter and tiler finishing a sunlit residential interior',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 hero-emerald-surface rounded-2xl p-6 sm:p-8 text-white flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-bold tracking-wide text-amber-300">
              {isPidgin ? 'About iJobConnect' : 'About iJobConnect · Nigeria'}
            </p>
            <h1 className="text-3xl sm:text-4xl text-white leading-[1.12]">
              {isPidgin
                ? 'Skilled hands meet verified daily work'
                : 'Connecting skilled daily workers and verified hirers'}
            </h1>
            <p className="text-sm sm:text-base text-emerald-50/90 max-w-lg leading-relaxed">
              {isPidgin
                ? 'Fast local matching without middleman stress.'
                : 'Transparent, location-aware daily shift matching across Nigeria.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isSignedIn ? (
              <Button variant="amber" size="lg" onClick={() => onNavigate('home')}>
                <span>{isPidgin ? 'Go to workspace' : 'Go to workspace'}</span>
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
              <span>FAQ</span>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 min-h-[260px]">
          <TradeImage
            src={TRADE_IMAGES.tradesTeamwork}
            alt="Nigerian painter and tiler finishing a contemporary home interior"
            className="w-full h-full lg:h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent flex flex-col justify-end p-5">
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
            {isPidgin ? 'How we dey run am' : 'Built for trust on every site'}
          </h2>
          <span className="text-xs text-slate-500">NDPA 2023 · Verified profiles</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visualHighlights.map((item) => (
            <div
              key={item.num}
              className="card-surface rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 relative">
                <TradeImage
                  src={item.image}
                  alt={item.alt}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent flex items-end p-3">
                  <span className="text-xs font-bold text-amber-300 tabular-nums">{item.num}</span>
                </div>
              </div>
              <div className="p-4 space-y-1">
                <h3 className="text-base font-sans font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl text-slate-900">
            {isPidgin ? 'Need help?' : 'Questions or site feedback?'}
          </h2>
          <p className="text-sm text-slate-600">
            {isPidgin
              ? 'Check Support or read quick answers.'
              : 'Reach our support desk or browse quick answers.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={() => onNavigate('faq')}>
            FAQ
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
      setError('Enter a valid email address.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Add a brief subject.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Describe the issue briefly (10+ characters).');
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
            {isPidgin ? 'How we fit help you?' : 'How can we help?'}
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => onNavigate('faq')}>
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
          <span>Browse FAQ</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <Card className="space-y-4">
            <h2 className="text-xl text-slate-900">
              {isPidgin ? 'Send message' : 'Send a message'}
            </h2>

            {error && <Alert tone="error">{error}</Alert>}

            {submittedRef ? (
              <div className="space-y-4 py-2">
                <Alert tone="success" title={`Reference ${submittedRef} ready`}>
                  Send via your mail app or email <strong>support@ijobconnect.ng</strong>.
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
                    New message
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
                    placeholder="Verification or shift question"
                    required
                  />
                </Field>

                <Field label="Message" htmlFor="sup-msg" required>
                  <textarea
                    id="sup-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="City, role, and details..."
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/20"
                  />
                </Field>

                <Button type="submit" size="lg" className="w-full sm:w-auto">
                  <span>Prepare ticket</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </form>
            )}
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="card-surface rounded-2xl overflow-hidden">
            <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 relative">
              <TradeImage
                src={TRADE_IMAGES.verifiedArtisan}
                alt="Verified Nigerian technician smiling at residential panel"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent flex items-end p-4">
                <span className="text-xs font-bold text-amber-300">
                  Support & Trust Desk · Nigeria
                </span>
              </div>
            </div>
            <div className="p-4 space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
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
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
                <span>Mon – Sat · 08:00 – 18:00 WAT</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                <span>All 36 States & FCT Abuja</span>
              </div>
            </div>
          </div>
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
    q: 'How is my job match score calculated?',
    a: 'Matches combine skills fit (40%), Haversine distance (30%), working-hours overlap (20%), and experience/tools (10%).',
  },
  {
    id: 'email-activation',
    category: 'safety',
    categoryLabel: 'Safety & Privacy',
    q: 'Why is email activation required?',
    a: 'It prevents spam accounts and ensures reliable shift alerts and password recovery.',
  },
  {
    id: 'locations',
    category: 'job-seekers',
    categoryLabel: 'Job Seekers',
    q: 'Which Nigerian locations are covered?',
    a: 'All 36 states and FCT Abuja — pick your state, city, and town area or add a custom district.',
  },
  {
    id: 'worker-flow',
    category: 'job-seekers',
    categoryLabel: 'Job Seekers',
    q: 'How do offers and site check-in work?',
    a: 'Accept any offer in Jobs or Offers. Once confirmed by the employer, tap Start job when you reach the site.',
  },
  {
    id: 'employer-flow',
    category: 'employers',
    categoryLabel: 'Employers',
    q: 'How do employers confirm workers and complete shifts?',
    a: 'Open My jobs to accept ranked workers, then confirm completion to unlock 1–5 star ratings.',
  },
  {
    id: 'privacy-ndpa',
    category: 'safety',
    categoryLabel: 'Safety & Privacy',
    q: 'When are phone numbers and exact addresses shared?',
    a: 'Under NDPA 2023, only distance in km shows before booking. Contact details unlock after confirmation.',
  },
  {
    id: 'verification',
    category: 'employers',
    categoryLabel: 'Employers',
    q: 'How do I earn the Verified badge?',
    a: 'Submit an ID type and short reference in Profile for admin review.',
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
            {isPidgin ? 'Common Questions' : 'FAQ'}
          </p>
          <h1 className="text-2xl sm:text-3xl text-slate-900 mt-1">
            {isPidgin ? 'Questions wey people dey ask' : 'Frequently Asked Questions'}
          </h1>
        </div>

        <Button variant="outline" size="sm" onClick={() => onNavigate('support')}>
          <span>Contact Support</span>
        </Button>
      </div>

      <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
        {[
          { id: 'all' as const, label: 'All' },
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
          <h2 className="text-lg font-sans font-bold text-slate-900">Still need help?</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Message our support team anytime.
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
