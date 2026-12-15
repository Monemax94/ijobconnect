import React from 'react';
import { Loader2, AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'amber' | 'outline' | 'danger' | 'leaf' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}) => {
  const variants: Record<string, string> = {
    primary:
      'bg-[#047857] text-white border border-[#065F46] hover:bg-[#065F46] shadow-xs',
    amber:
      'bg-[#F59E0B] text-[#0F172A] border border-[#D97706] hover:bg-[#D97706] hover:text-white shadow-xs',
    outline:
      'bg-white text-slate-900 border border-slate-300 hover:bg-slate-50 hover:border-slate-400 shadow-2xs',
    danger:
      'bg-[#DC2626] text-white border border-red-700 hover:bg-red-700 shadow-xs',
    leaf:
      'bg-[#065F46] text-white border border-[#064E3B] hover:bg-[#064E3B] shadow-xs',
    ghost:
      'bg-transparent text-slate-700 border border-transparent hover:bg-slate-100 hover:text-slate-900',
  };

  const sizes: Record<string, string> = {
    sm: 'min-h-[38px] px-3 py-1.5 text-xs',
    md: 'min-h-[44px] px-4 py-2 text-sm',
    lg: 'min-h-[48px] px-6 py-2.5 text-base',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
};

interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
}) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={htmlFor} className="text-sm font-bold text-slate-800">
      {label}
      {required && (
        <span className="text-red-600 ml-1" aria-hidden="true">
          *
        </span>
      )}
    </label>
    {children}
    {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
    {error && (
      <p role="alert" className="text-xs font-bold text-red-700 flex items-center gap-1">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{error}</span>
      </p>
    )}
  </div>
);

export const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className = '',
  ...props
}) => (
  <input
    className={`w-full min-h-[44px] px-3.5 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm sm:text-base placeholder:text-slate-400 focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20 focus:outline-none transition-colors ${className}`}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <select
    className={`w-full min-h-[44px] px-3.5 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm sm:text-base focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20 focus:outline-none transition-colors ${className}`}
    {...props}
  >
    {children}
  </select>
);

interface CardProps {
  className?: string;
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ className = '', children }) => (
  <div className={`card-surface rounded-2xl p-5 sm:p-6 ${className}`}>{children}</div>
);

interface AlertProps {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  children: React.ReactNode;
}

export const Alert: React.FC<AlertProps> = ({ tone = 'info', title, children }) => {
  const styles: Record<string, string> = {
    info: 'bg-emerald-50/70 border-emerald-200 text-emerald-950',
    success: 'bg-emerald-50/90 border-emerald-300 text-emerald-950',
    warning: 'bg-amber-50/80 border-amber-200 text-amber-950',
    error: 'bg-red-50/80 border-red-200 text-red-950',
  };
  const iconColors: Record<string, string> = {
    info: 'text-[#047857]',
    success: 'text-[#065F46]',
    warning: 'text-[#D97706]',
    error: 'text-red-700',
  };
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;

  return (
    <div
      role="status"
      className={`border rounded-xl p-3.5 flex items-start gap-3 ${styles[tone]}`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColors[tone]}`} aria-hidden="true" />
      <div className="text-sm leading-relaxed min-w-0 flex-1">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
};

export const Spinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-14 text-slate-600">
    <Loader2 className="w-6 h-6 animate-spin text-[#047857]" aria-hidden="true" />
    <span className="text-sm font-bold">{label}</span>
  </div>
);

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => (
  <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center gap-3">
    <p className="text-base font-bold text-slate-900">{title}</p>
    <p className="text-sm text-slate-600 max-w-md leading-relaxed">{description}</p>
    {action && <div className="mt-2">{action}</div>}
  </div>
);

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-slate-200">
          <h3 id="modal-title" className="text-lg font-bold text-slate-900">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
};
