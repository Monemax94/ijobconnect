import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * iJobConnect Trademark Emblem:
 * Interlocking emerald connection bridge forming an architectural "i"
 * crowned with a warm amber beacon representing verified local work matches.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ijcEmerald" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#ijcEmerald)" />
      <rect
        x="3"
        y="3"
        width="34"
        height="34"
        rx="9"
        stroke="#F59E0B"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
      {/* Interlocking connection arch (employer + worker bridge) */}
      <path
        d="M11 26.5C11 21.8056 14.8056 18 19.5 18H20.5C25.1944 18 29 21.8056 29 26.5"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Central upright pillar of the "i" */}
      <path
        d="M20 17.5V29"
        stroke="#FFFFFF"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* Left & right anchor nodes */}
      <circle cx="11" cy="28" r="2.2" fill="#FDE68A" />
      <circle cx="29" cy="28" r="2.2" fill="#FDE68A" />
      {/* Amber beacon dot forming the "i" crown */}
      <circle cx="20" cy="11.5" r="3.2" fill="#F59E0B" />
    </svg>
  );
};

interface BrandLockupProps {
  light?: boolean;
  size?: 'sm' | 'md';
}

export const BrandLockup: React.FC<BrandLockupProps> = ({ light = false, size = 'md' }) => {
  const markSize = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-xl' : 'text-2xl';
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <BrandMark className={`${markSize} shrink-0`} />
      <span
        className={`font-signboard tracking-tight ${textSize} ${
          light ? 'text-white' : 'text-[#064E3B]'
        }`}
      >
        iJob<span className={light ? 'text-amber-300' : 'text-[#047857]'}>Connect</span>
      </span>
    </span>
  );
};
