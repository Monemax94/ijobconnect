import React from 'react';
import { ShieldCheck, Sliders, PhoneCall, MapPin } from 'lucide-react';
import type { Language } from '../types/ijobconnect';
import { TRADE_IMAGES, TradeImage } from './TradeImage';
import { Card } from './ui/Primitives';

interface HelpScreenProps {
  lang: Language;
}

export const HelpScreen: React.FC<HelpScreenProps> = ({ lang }) => {
  const isPidgin = lang === 'pcm';

  const guides = [
    {
      icon: Sliders,
      accent: 'text-[#047857]',
      title: isPidgin ? 'Smart Match Score' : 'Fair Match Scoring',
      body: isPidgin
        ? 'Skills (40%), distance (30%), free hours (20%), and tools/experience (10%).'
        : 'Skills fit (40%), proximity (30%), hours overlap (20%), and experience (10%).',
    },
    {
      icon: MapPin,
      accent: 'text-[#D97706]',
      title: isPidgin ? 'Private Street Address' : 'Location Privacy',
      body: isPidgin
        ? 'Only km distance dey show until employer confirm your shift.'
        : 'Only distance in km is visible until a shift is confirmed.',
    },
    {
      icon: ShieldCheck,
      accent: 'text-[#047857]',
      title: isPidgin ? 'Verified Badge' : 'ID Verification',
      body: isPidgin
        ? 'Add ID note in Profile to earn Verified mark and 1–5 star ratings.'
        : 'Submit an ID reference in Profile to earn a Verified badge and ratings.',
    },
    {
      icon: PhoneCall,
      accent: 'text-slate-900',
      title: 'NDPA 2023 Protected',
      body: isPidgin
        ? 'Phone number and email stay safe across all 36 states & Abuja.'
        : 'Phone numbers stay private until booking across all 36 states & FCT.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-7 hero-emerald-surface rounded-2xl p-6 text-white flex flex-col justify-center gap-2">
          <p className="text-xs font-bold text-amber-300">
            {isPidgin ? 'Quick Guide' : 'Quick Start & Safety'}
          </p>
          <h1 className="text-2xl sm:text-3xl text-white leading-tight">
            {isPidgin ? 'How iJobConnect dey work' : 'How iJobConnect works'}
          </h1>
          <p className="text-sm text-emerald-50/90 max-w-lg">
            {isPidgin
              ? 'Simple rules for safe daily work across Nigeria.'
              : 'Short visual guide to matching, privacy, and verified shifts across Nigeria.'}
          </p>
        </div>

        <div className="md:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 min-h-[180px]">
          <TradeImage
            src={TRADE_IMAGES.verifiedArtisan}
            alt="Verified Nigerian technician inspecting electrical panel"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent flex items-end p-4">
            <span className="text-xs font-bold text-amber-300">
              Verified Artisans · Safe Site Check-In
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {guides.map((g) => {
          const Icon = g.icon;
          return (
            <Card key={g.title} className="space-y-1.5">
              <div className={`flex items-center gap-2 font-bold ${g.accent}`}>
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h2 className="text-base font-sans">{g.title}</h2>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{g.body}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
