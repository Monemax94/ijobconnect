import React, { useState } from 'react';
import { Download, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import type { UserAccount, WorkerProfile } from '../types/ijobconnect';
import { VerifiedBadge } from './VerifiedBadge';
import { Alert, Button, Modal } from './ui/Primitives';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  account: UserAccount | null;
  workerProfile: WorkerProfile | null;
  isAdmin: boolean;
  onEditOnboarding: () => void;
  onDeleteAccount: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  onClose,
  account,
  workerProfile,
  isAdmin,
  onEditOnboarding,
  onDeleteAccount,
  onSignOut,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!account) return null;

  const handleDownloadMyData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      notice: 'iJobConnect NDPA 2023 Personal Data Export',
      account,
      workerProfile,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ijobconnect-my-data-${account.uid.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await onDeleteAccount();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete account data.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Account & Privacy (NDPA 2023)">
      <div className="space-y-4">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-slate-900">{account.name}</p>
            {account.verificationStatus === 'verified' ? (
              <VerifiedBadge label="ID Verified" />
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 capitalize">
                <ShieldCheck className="w-4 h-4 text-slate-400" aria-hidden="true" />
                {account.verificationStatus}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600">
            {account.email} · {account.area}
          </p>
          <p className="text-xs font-bold text-[#065F46] capitalize mt-1">
            Role: {isAdmin ? 'Admin / ' : ''}
            {account.role}
          </p>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            variant="outline"
            onClick={() => {
              onClose();
              onEditOnboarding();
            }}
          >
            <UserCog className="w-4 h-4" aria-hidden="true" />
            <span>Edit role & area</span>
          </Button>
          <Button variant="outline" onClick={handleDownloadMyData}>
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export my data</span>
          </Button>
        </div>

        <div className="pt-3 border-t border-slate-200 space-y-3">
          {!confirmDelete ? (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-xs font-bold text-red-700 hover:underline inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Withdraw consent & delete data</span>
              </button>
              <Button variant="outline" size="sm" onClick={onSignOut}>
                Sign out
              </Button>
            </div>
          ) : (
            <Alert tone="warning" title="Confirm account data deletion">
              <p className="mb-3">
                This removes your account record and worker profile from MongoDB in line with NDPA 2023.
              </p>
              <div className="flex gap-2">
                <Button variant="danger" size="sm" loading={deleting} onClick={handleConfirmDelete}>
                  Delete permanently
                </Button>
                <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
              </div>
            </Alert>
          )}
        </div>
      </div>
    </Modal>
  );
};
