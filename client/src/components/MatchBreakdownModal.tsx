import React from 'react';
import type { MatchingSettings } from '../types/ijobconnect';
import { DEFAULT_MATCHING_SETTINGS } from '../services/matchingEngine';
import { Modal } from './ui/Primitives';

export interface BreakdownData {
  title: string;
  score: number;
  sSkill: number;
  sAvail: number;
  sDist: number;
  sReq: number;
  distanceKm: number;
}

interface MatchBreakdownModalProps {
  breakdown: BreakdownData | null;
  settings?: MatchingSettings;
  onClose: () => void;
  titlePrefix: string;
}

export const MatchBreakdownModal: React.FC<MatchBreakdownModalProps> = ({
  breakdown,
  settings = DEFAULT_MATCHING_SETTINGS,
  onClose,
  titlePrefix,
}) => {
  const rows = breakdown
    ? [
        {
          label: 'Skills Cosine Similarity (S_skill)',
          weight: settings.alpha,
          value: breakdown.sSkill,
          barColor: 'bg-[#047857]',
        },
        {
          label: `Proximity (${breakdown.distanceKm} km, S_dist)`,
          weight: settings.gamma,
          value: breakdown.sDist,
          barColor: 'bg-[#064E3B]',
        },
        {
          label: 'Availability Overlap (S_avail)',
          weight: settings.beta,
          value: breakdown.sAvail,
          barColor: 'bg-[#D97706]',
        },
        {
          label: 'Experience & Tools Fit (S_req)',
          weight: settings.delta,
          value: breakdown.sReq,
          barColor: 'bg-slate-800',
        },
      ]
    : [];

  return (
    <Modal
      open={Boolean(breakdown)}
      onClose={onClose}
      title={breakdown ? `${titlePrefix} — ${breakdown.title}` : ''}
    >
      {breakdown && (
        <div className="space-y-5">
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-600">Weighted Match Score</p>
              <p className="text-xs font-mono text-slate-700 mt-0.5">
                {settings.alpha}·S_skill + {settings.beta}·S_avail + {settings.gamma}·S_dist +{' '}
                {settings.delta}·S_req
              </p>
            </div>
            <p className="text-2xl font-bold text-[#065F46] tabular-nums">
              {Math.round(breakdown.score * 100)}%
            </p>
          </div>

          <div className="space-y-3.5 tabular-nums">
            {rows.map((r) => {
              const pct = Math.round(r.value * 100);
              return (
                <div key={r.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-bold text-slate-800">{r.label}</span>
                    <span className="text-slate-600">
                      {pct}% (weight {Math.round(r.weight * 100)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${r.barColor} rounded-full transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Modal>
  );
};
