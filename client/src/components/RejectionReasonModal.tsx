import React, { useEffect, useState } from 'react';
import { Alert, Button, Field, Modal } from './ui/Primitives';

interface RejectionReasonModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  quickReasons: string[];
  confirmLabel?: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
}

export const RejectionReasonModal: React.FC<RejectionReasonModalProps> = ({
  open,
  title,
  subtitle,
  quickReasons,
  confirmLabel = 'Submit rejection',
  busy = false,
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
    }
  }, [open, title]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = reason.trim();
    if (cleaned.length < 3) {
      setError('Please state a clear reason (at least 3 characters).');
      return;
    }
    setError('');
    try {
      await onConfirm(cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit rejection.');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {subtitle && <p className="text-sm text-slate-600 leading-relaxed">{subtitle}</p>}

        {quickReasons.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Quick reasons (click to fill)
            </p>
            <div className="flex flex-wrap gap-2">
              {quickReasons.map((item) => {
                const active = reason.trim().toLowerCase() === item.toLowerCase();
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setReason(item);
                      setError('');
                    }}
                    className={`min-h-[34px] px-3 py-1.5 rounded-lg border text-xs font-semibold text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-emerald-50 border-[#047857] text-[#064E3B]'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <Field label="Reason for rejection" htmlFor="reject-reason-input" required>
          <textarea
            id="reject-reason-input"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            maxLength={300}
            required
            placeholder="State your reason clearly (saved permanently in platform records)..."
            className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-300 rounded-xl text-sm placeholder:text-slate-400 focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20 focus:outline-none transition-colors"
          />
        </Field>

        {error && <Alert tone="error">{error}</Alert>}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Button type="button" variant="outline" size="md" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" size="md" loading={busy}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
