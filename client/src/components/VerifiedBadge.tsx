import React from 'react';

interface VerifiedSealIconProps {
  className?: string;
}

/**
 * Official iJobConnect ID Verification Seal:
 * Emerald rosette seal with crisp white checkmark.
 */
export const VerifiedSealIcon: React.FC<VerifiedSealIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 2L14.6 3.7L17.6 3.5L18.9 6.3L21.5 7.9L20.9 10.9L22.3 13.5L20.4 15.8L20.3 18.8L17.4 19.8L15.6 22.2L12.7 21.4L10.1 22.6L7.9 20.5L4.9 20.3L4.1 17.4L1.9 15.3L2.8 12.4L1.8 9.6L4.1 7.6L4.7 4.7L7.6 4.1L9.7 2L12 2Z"
      fill="#047857"
    />
    <circle cx="12" cy="12" r="8.2" fill="#065F46" />
    <path
      d="M8.5 12.2L10.9 14.6L15.8 9.4"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface VerifiedBadgeProps {
  label?: string;
  variant?: 'seal' | 'inline' | 'light';
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  label = 'ID Verified',
  variant = 'seal',
}) => {
  if (variant === 'light') {
    return (
      <span
        title="Identity verified by iJobConnect"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 whitespace-nowrap"
      >
        <VerifiedSealIcon className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  if (variant === 'inline') {
    return (
      <span
        title="Identity verified by iJobConnect"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E3B] whitespace-nowrap"
      >
        <VerifiedSealIcon className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span
      title="Identity verified by iJobConnect"
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-300 text-xs font-bold text-[#064E3B] whitespace-nowrap shrink-0"
    >
      <VerifiedSealIcon className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </span>
  );
};
