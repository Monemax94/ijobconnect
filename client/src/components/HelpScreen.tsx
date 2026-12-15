import React from 'react';
import { ShieldCheck, Sliders, PhoneCall, MapPin } from 'lucide-react';
import type { Language } from '../types/ijobconnect';
import { Card } from './ui/Primitives';

interface HelpScreenProps {
  lang: Language;
}

export const HelpScreen: React.FC<HelpScreenProps> = ({ lang }) => {
  const isPidgin = lang === 'pcm';

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl text-slate-900">
          {isPidgin ? 'How iJobConnect dey work & Safety Guide' : 'How iJobConnect works & Quick Start'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {isPidgin
            ? 'Simple guide for workers and employers anywhere inside Nigeria.'
            : 'Plain-language guide for job seekers and employers across all 36 states and FCT Abuja.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#047857]">
            <Sliders className="w-5 h-5" aria-hidden="true" />
            <h2>{isPidgin ? 'How matching score dey work' : 'How the matching score works'}</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {isPidgin
              ? 'System dey join 4 things: Handwork fit (40%), Distance from site (30%), Free time overlap (20%), and Experience/Tools (10%). Top 5 workers go receive offer first.'
              : 'Every job scores nearby available workers on four transparent factors: Skills cosine similarity (40%), Haversine proximity (30%), Availability time overlap (20%), and Experience & tools fit (10%).'}
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#D97706]">
            <MapPin className="w-5 h-5" aria-hidden="true" />
            <h2>{isPidgin ? 'Location privacy' : 'Location privacy'}</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {isPidgin
              ? 'Employers no dey see your exact house street. Na only distance (like 1.8 km) dem dey see until dem confirm you.'
              : 'Employers never see a worker’s exact home address or coordinates — only the computed distance in km and general city/area.'}
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <h2>{isPidgin ? 'ID Verification & Safety' : 'Verification & Trust'}</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {isPidgin
              ? 'Submit your ID or trade card note for Profile. Admin go check am give you Verified badge so employers go trust you quick.'
              : 'Submit a short ID reference in Profile. Administrators review requests and award a Verified badge; completed jobs support mutual 1–5 star ratings.'}
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <PhoneCall className="w-5 h-5" aria-hidden="true" />
            <h2>{isPidgin ? 'Data Protection (NDPA 2023)' : 'Data Protection (NDPA 2023)'}</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {isPidgin
              ? 'Your phone number and email safe. Evaluation export no dey carry anybody name or phone number.'
              : 'Your data is collected with informed consent under NDPA 2023 across Nigeria. Evaluation CSV exports strip all names, emails, and phone numbers.'}
          </p>
        </Card>
      </div>
    </div>
  );
};
