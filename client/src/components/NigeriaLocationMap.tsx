import React from 'react';
import { NIGERIA_LOCATIONS, formatAreaLabel } from '../data/nigeria';

interface NigeriaLocationMapProps {
  selectedArea: string;
  lat: number;
  lng: number;
  radiusKm?: number;
  onSelectLocation?: (areaLabel: string, state: string, city: string, lat: number, lng: number) => void;
}

// Bounding box spanning Nigeria (~4.1°N–13.9°N, ~2.6°E–14.7°E)
const MIN_LAT = 4.0;
const MAX_LAT = 14.0;
const MIN_LNG = 2.5;
const MAX_LNG = 14.8;

function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 340 + 30;
  const y = 225 - ((lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * 195;
  return {
    x: Math.max(20, Math.min(380, x)),
    y: Math.max(20, Math.min(230, y)),
  };
}

export const NigeriaLocationMap: React.FC<NigeriaLocationMapProps> = ({
  selectedArea,
  lat,
  lng,
  radiusKm = 10,
  onSelectLocation,
}) => {
  const center = project(lat, lng);
  const pixelRadius = Math.min(46, Math.max(12, radiusKm * 0.95));
  const featuredCities = NIGERIA_LOCATIONS.filter((loc) => loc.featuredOnMap);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
      <div className="px-3.5 py-2 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-800">Nigeria Coverage Map</span>
        <span className="text-slate-600 tabular-nums truncate max-w-[230px]">
          {selectedArea} ({lat.toFixed(2)}, {lng.toFixed(2)})
        </span>
      </div>
      <svg
        viewBox="0 0 400 250"
        className="w-full h-56 sm:h-64 block select-none"
        role="img"
        aria-label={`Nigeria map centered on ${selectedArea}`}
      >
        <defs>
          <pattern id="ng-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="250" fill="url(#ng-grid)" />

        {/* Stylized Nigeria territory silhouette */}
        <path
          d="M 48 188 L 42 152 L 56 112 L 88 52 L 136 34 L 208 42 L 265 46 L 348 56 L 352 94 L 328 135 L 284 166 L 235 198 L 195 224 L 154 228 L 122 204 L 78 194 Z"
          fill="#ECFDF5"
          fillOpacity="0.65"
          stroke="#A7F3D0"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Selected worker/site travel radius */}
        <circle
          cx={center.x}
          cy={center.y}
          r={pixelRadius}
          fill="#047857"
          fillOpacity="0.12"
          stroke="#047857"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {featuredCities.map((loc) => {
          const pt = project(loc.lat, loc.lng);
          const formatted = formatAreaLabel(loc.areas[0] || loc.name, loc.name, loc.state);
          const isSelected =
            selectedArea.toLowerCase().includes(loc.name.toLowerCase()) ||
            (Math.abs(loc.lat - lat) < 0.25 && Math.abs(loc.lng - lng) < 0.25);

          return (
            <g
              key={`${loc.state}-${loc.name}`}
              onClick={() =>
                onSelectLocation?.(formatted, loc.state, loc.name, loc.lat, loc.lng)
              }
              className={onSelectLocation ? 'cursor-pointer' : ''}
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? 6 : 3.8}
                fill={isSelected ? '#F59E0B' : '#FFFFFF'}
                stroke={isSelected ? '#064E3B' : '#475569'}
                strokeWidth={isSelected ? 2.2 : 1.3}
              />
              <text
                x={pt.x}
                y={pt.y - 8}
                textAnchor="middle"
                fontSize={isSelected ? '9' : '7.5'}
                fontWeight={isSelected ? '700' : '500'}
                fill={isSelected ? '#064E3B' : '#475569'}
              >
                {loc.name.split('/')[0].trim()}
              </text>
            </g>
          );
        })}

        {/* Active exact coordinate pin */}
        <circle
          cx={center.x}
          cy={center.y}
          r="4.5"
          fill="#D97706"
          stroke="#064E3B"
          strokeWidth="1.8"
        />
      </svg>
    </div>
  );
};
