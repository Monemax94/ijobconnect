import React, { useEffect, useState } from 'react';
import {
  Download,
  Database,
  ShieldCheck,
  Flag,
  CheckCircle2,
  XCircle,
  RotateCcw,
  CloudUpload,
  UserX,
  UserCheck,
  Search,
  FileText,
  ExternalLink,
  Eye,
} from 'lucide-react';
import type {
  AuditLogRecord,
  EvaluationEventRecord,
  JobPosting,
  MatchingSettings,
  MatchRecord,
  SurveyResponseRecord,
  UserAccount,
} from '../types/ijobconnect';
import {
  adminActivateUser,
  adminModerateJob,
  adminSuspendUser,
  adminVerifyUser,
  buildEvaluationCsv,
  fetchAdminDashboardData,
  fetchMatchingSettings,
  saveMatchingSettings,
  seedAbakalikiPilotData,
  syncCloudinaryStaticAssets,
} from '../services/apiService';
import { DEFAULT_MATCHING_SETTINGS } from '../services/matchingEngine';
import { VerifiedBadge } from './VerifiedBadge';
import { Alert, Button, Card, EmptyState, Field, Modal, Spinner, TextInput } from './ui/Primitives';
import { useToast } from './ui/Toast';

interface AdminDashboardScreenProps {
  t: (key: string) => string;
  adminEmail: string;
}

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({ t, adminEmail }) => {
  const { pushToast } = useToast();
  const [tab, setTab] = useState<'overview' | 'users' | 'verification' | 'jobs' | 'reports'>('overview');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [events, setEvents] = useState<EvaluationEventRecord[]>([]);
  const [surveys, setSurveys] = useState<SurveyResponseRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  const [settings, setSettings] = useState<Omit<MatchingSettings, 'updatedAt'>>(
    DEFAULT_MATCHING_SETTINGS,
  );
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [suspendReasons, setSuspendReasons] = useState<Record<string, string>>({});
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [previewDocUser, setPreviewDocUser] = useState<UserAccount | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, cfg] = await Promise.all([fetchAdminDashboardData(), fetchMatchingSettings()]);
      setUsers(dash.users);
      setJobs(dash.jobs);
      setMatches(dash.matches);
      setEvents(dash.events);
      setSurveys(dash.surveys);
      setAuditLogs(dash.auditLogs);
      setSettings({
        alpha: cfg.alpha,
        beta: cfg.beta,
        gamma: cfg.gamma,
        delta: cfg.delta,
        radiusKm: cfg.radiusKm,
        topK: cfg.topK,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const pendingUsers = users.filter((u) => u.verificationStatus === 'pending');
  const suspendedUsers = users.filter((u) => Boolean(u.suspended));
  const filteredUsers = users.filter((u) => {
    if (userFilter === 'active' && u.suspended) return false;
    if (userFilter === 'suspended' && !u.suspended) return false;
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.area.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });
  const flaggedJobs = jobs.filter((j) => j.status === 'flagged');
  const realMatches = matches.filter((m) => !m.isSynthetic);
  const acceptedCount = realMatches.filter((m) =>
    ['accepted', 'confirmed', 'in_progress', 'completed'].includes(m.status),
  ).length;
  const confirmedCount = realMatches.filter((m) =>
    ['confirmed', 'in_progress', 'completed'].includes(m.status),
  ).length;
  const completedCount = realMatches.filter((m) => m.status === 'completed').length;

  const acceptanceRate =
    realMatches.length > 0 ? Math.round((acceptedCount / realMatches.length) * 100) : 0;

  const avgEase =
    surveys.length > 0
      ? (surveys.reduce((acc, s) => acc + s.easyToUse, 0) / surveys.length).toFixed(2)
      : '—';

  const weightSum = settings.alpha + settings.beta + settings.gamma + settings.delta;
  const weightsValid = weightSum >= 0.99 && weightSum <= 1.01;

  const handleVerify = async (u: UserAccount, decision: 'verified' | 'rejected') => {
    setBusyId(u.uid);
    setError('');
    try {
      await adminVerifyUser(u, decision, adminEmail, rejectReasons[u.uid]);
      pushToast(`${u.name} marked as ${decision}`, 'success');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update verification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspendToggle = async (u: UserAccount, nextSuspended: boolean) => {
    const reason = (suspendReasons[u.uid] || '').trim();
    if (nextSuspended && !reason) {
      setError(`Enter a misconduct or terms-of-service breach reason before suspending ${u.name}.`);
      return;
    }
    setBusyId(u.uid);
    setError('');
    try {
      await adminSuspendUser(u, nextSuspended, reason || 'Reinstated by administrator');
      pushToast(
        nextSuspended ? `${u.name} has been suspended` : `${u.name} has been reinstated`,
        nextSuspended ? 'info' : 'success',
      );
      if (nextSuspended) {
        setSuspendReasons((prev) => ({ ...prev, [u.uid]: '' }));
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account standing.');
    } finally {
      setBusyId(null);
    }
  };

  const handleActivateUser = async (u: UserAccount) => {
    setBusyId(u.uid);
    setError('');
    try {
      await adminActivateUser(u);
      pushToast(`${u.name}'s account is now activated`, 'success');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to activate account.');
    } finally {
      setBusyId(null);
    }
  };

  const handleModerateJob = async (jobId: string, action: 'flag' | 'restore' | 'delete') => {
    setBusyId(jobId);
    setError('');
    try {
      await adminModerateJob(jobId, action, adminEmail, `Admin ${action}`);
      pushToast(`Job ${action} completed`, 'info');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to moderate job.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!weightsValid) {
      setError(`Weights must sum to 1.00 (currently ${weightSum.toFixed(2)}).`);
      return;
    }
    setBusyId('settings');
    try {
      await saveMatchingSettings(settings, adminEmail);
      pushToast('Matching engine weights updated', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save matching settings.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSeed = async () => {
    setBusyId('seed');
    setError('');
    try {
      const count = await seedAbakalikiPilotData(adminEmail);
      pushToast(`Loaded ${count} sample workers across Nigeria`, 'success');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to seed synthetic data.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncCloudinary = async () => {
    setBusyId('cloudinary');
    setError('');
    try {
      const res = await syncCloudinaryStaticAssets(true);
      pushToast(
        `Synced ${Object.keys(res.urls).length} static assets to Cloudinary`,
        'success',
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync static assets to Cloudinary.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const csv = buildEvaluationCsv(events, matches, surveys);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ijobconnect-pilot-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Evaluation CSV downloaded (PII-free)', 'success');
  };

  if (loading) return <Spinner label={t('loadingText')} />;

  const funnelSteps = [
    { label: 'Offers Dispatched', count: realMatches.length, color: 'bg-[#064E3B]' },
    { label: 'Accepted by Worker', count: acceptedCount, color: 'bg-[#047857]' },
    { label: 'Confirmed by Employer', count: confirmedCount, color: 'bg-[#0F172A]' },
    { label: 'Jobs Completed', count: completedCount, color: 'bg-[#D97706]' },
  ];
  const maxFunnel = Math.max(1, realMatches.length);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl text-slate-900">{t('adminTitle')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('adminSub')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" loading={busyId === 'cloudinary'} onClick={handleSyncCloudinary}>
            <CloudUpload className="w-4 h-4" aria-hidden="true" />
            <span>Sync Cloudinary</span>
          </Button>
          <Button variant="outline" loading={busyId === 'seed'} onClick={handleSeed}>
            <Database className="w-4 h-4" aria-hidden="true" />
            <span>{t('seedDemoBtn')}</span>
          </Button>
          <Button variant="amber" onClick={handleExportCsv}>
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t('exportCsvBtn')}</span>
          </Button>
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {/* Segmented Admin Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 w-fit">
        {(
          [
            ['overview', t('tabOverview')],
            ['users', `${t('tabUsers')} (${users.length})`],
            ['verification', `${t('tabVerification')} (${pendingUsers.length})`],
            ['jobs', `${t('tabJobs')} (${jobs.length})`],
            ['reports', t('tabReports')],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
              tab === key ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 4 Summary KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card>
          <p className="text-xs font-bold text-slate-500">Registered users</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{users.length}</p>
          {suspendedUsers.length > 0 && (
            <p className="text-xs font-medium text-red-700 mt-1">
              {suspendedUsers.length} suspended
            </p>
          )}
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">Jobs posted</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{jobs.length}</p>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">Matches generated</p>
          <p className="text-3xl font-bold text-[#047857] mt-1">{matches.length}</p>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">Pending approvals</p>
          <p className="text-3xl font-bold text-[#D97706] mt-1">{pendingUsers.length}</p>
        </Card>
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h2 className="text-xl text-slate-900">Verification queue</h2>
            {pendingUsers.length === 0 ? (
              <p className="text-sm text-slate-600">No pending verification requests.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingUsers.slice(0, 5).map((u) => (
                  <div key={u.uid} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{u.name}</p>
                      <p className="text-xs text-slate-600 truncate">
                        {u.role} · {u.verificationDocType || 'ID'}
                        {u.verificationDocNote ? ` · ${u.verificationDocNote}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {u.verificationDocUrl && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewDocUser(u)}
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                          <span>Inspect ID</span>
                        </Button>
                      )}
                      <Button
                        variant="leaf"
                        size="sm"
                        loading={busyId === u.uid}
                        onClick={() => handleVerify(u, 'verified')}
                      >
                        Approve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl text-slate-900">Matching engine parameters (v1)</h2>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    alpha: DEFAULT_MATCHING_SETTINGS.alpha,
                    beta: DEFAULT_MATCHING_SETTINGS.beta,
                    gamma: DEFAULT_MATCHING_SETTINGS.gamma,
                    delta: DEFAULT_MATCHING_SETTINGS.delta,
                    radiusKm: DEFAULT_MATCHING_SETTINGS.radiusKm,
                    topK: DEFAULT_MATCHING_SETTINGS.topK,
                  })
                }
                className="text-xs font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset defaults</span>
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4 tabular-nums">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="α Skill" htmlFor="w-alpha">
                  <TextInput
                    id="w-alpha"
                    type="number"
                    step="0.05"
                    min="0"
                    max="1"
                    value={settings.alpha}
                    onChange={(e) => setSettings({ ...settings, alpha: Number(e.target.value) })}
                  />
                </Field>
                <Field label="β Avail" htmlFor="w-beta">
                  <TextInput
                    id="w-beta"
                    type="number"
                    step="0.05"
                    min="0"
                    max="1"
                    value={settings.beta}
                    onChange={(e) => setSettings({ ...settings, beta: Number(e.target.value) })}
                  />
                </Field>
                <Field label="γ Dist" htmlFor="w-gamma">
                  <TextInput
                    id="w-gamma"
                    type="number"
                    step="0.05"
                    min="0"
                    max="1"
                    value={settings.gamma}
                    onChange={(e) => setSettings({ ...settings, gamma: Number(e.target.value) })}
                  />
                </Field>
                <Field label="δ Req" htmlFor="w-delta">
                  <TextInput
                    id="w-delta"
                    type="number"
                    step="0.05"
                    min="0"
                    max="1"
                    value={settings.delta}
                    onChange={(e) => setSettings({ ...settings, delta: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <p className={`text-xs font-bold ${weightsValid ? 'text-[#047857]' : 'text-red-700'}`}>
                Sum of weights: {weightSum.toFixed(2)} {weightsValid ? '(Valid)' : '(Must equal 1.00)'}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Max radius r (km)" htmlFor="w-rad">
                  <TextInput
                    id="w-rad"
                    type="number"
                    min="1"
                    max="30"
                    value={settings.radiusKm}
                    onChange={(e) => setSettings({ ...settings, radiusKm: Number(e.target.value) })}
                  />
                </Field>
                <Field label="Top k offers" htmlFor="w-k">
                  <TextInput
                    id="w-k"
                    type="number"
                    min="1"
                    max="25"
                    value={settings.topK}
                    onChange={(e) => setSettings({ ...settings, topK: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <Button type="submit" disabled={!weightsValid} loading={busyId === 'settings'}>
                Save matching weights
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'users' && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl text-slate-900">User accounts &amp; moderation</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Suspend or reinstate accounts for misconduct or breach of terms of service.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <TextInput
                  aria-label="Search users"
                  placeholder="Search name, email, or city"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-9 w-56 min-h-[38px] text-xs py-1.5"
                />
              </div>
              <div className="flex gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                {(
                  [
                    ['all', `All (${users.length})`],
                    ['active', `Active (${users.length - suspendedUsers.length})`],
                    ['suspended', `Suspended (${suspendedUsers.length})`],
                  ] as const
                ).map(([filterKey, filterLabel]) => (
                  <button
                    key={filterKey}
                    type="button"
                    onClick={() => setUserFilter(filterKey)}
                    className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      userFilter === filterKey
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {filterLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <EmptyState
              title="No matching users"
              description="Try clearing the search query or switching the standing filter."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 text-xs uppercase">
                    <th className="py-2.5 pr-4">User</th>
                    <th className="py-2.5 pr-4">Role &amp; ID</th>
                    <th className="py-2.5 pr-4">Standing</th>
                    <th className="py-2.5">Moderation action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const isSelfAdmin =
                      u.email.toLowerCase() === adminEmail.toLowerCase();
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/70 align-top">
                        <td className="py-3 pr-4">
                          <p className="font-bold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-600">{u.email}</p>
                          <p className="text-xs text-slate-500">{u.area || 'Area not set'}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="capitalize font-medium text-slate-800">{u.role}</div>
                          <div className="mt-1">
                            {u.verificationStatus === 'verified' ? (
                              <VerifiedBadge variant="inline" label="ID Verified" />
                            ) : (
                              <span className="text-xs text-slate-500 capitalize">
                                ID: {u.verificationStatus}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          {u.suspended ? (
                            <div className="space-y-0.5">
                              <span className="text-xs font-bold text-red-700">Suspended</span>
                              {u.suspendedReason && (
                                <p className="text-xs text-slate-600 max-w-xs">
                                  Reason: {u.suspendedReason}
                                </p>
                              )}
                            </div>
                          ) : u.emailVerified === false ? (
                            <span className="text-xs font-bold text-[#D97706]">Email pending</span>
                          ) : (
                            <span className="text-xs font-bold text-[#047857]">Active</span>
                          )}
                        </td>
                        <td className="py-3">
                          {isSelfAdmin ? (
                            <span className="text-xs font-medium text-slate-500">
                              Current admin account
                            </span>
                          ) : u.suspended ? (
                            <Button
                              variant="leaf"
                              size="sm"
                              loading={busyId === u.uid}
                              onClick={() => handleSuspendToggle(u, false)}
                            >
                              <UserCheck className="w-4 h-4" aria-hidden="true" />
                              <span>Reinstate user</span>
                            </Button>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              {u.emailVerified === false && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  loading={busyId === u.uid}
                                  onClick={() => void handleActivateUser(u)}
                                >
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                  <span>Activate account</span>
                                </Button>
                              )}
                              <TextInput
                                aria-label={`Suspension reason for ${u.name}`}
                                placeholder="Misconduct / TOS breach reason"
                                value={suspendReasons[u.uid] || ''}
                                onChange={(e) =>
                                  setSuspendReasons((prev) => ({
                                    ...prev,
                                    [u.uid]: e.target.value,
                                  }))
                                }
                                className="w-52 min-h-[38px] text-xs py-1"
                              />
                              <Button
                                variant="danger"
                                size="sm"
                                loading={busyId === u.uid}
                                onClick={() => handleSuspendToggle(u, true)}
                              >
                                <UserX className="w-4 h-4" aria-hidden="true" />
                                <span>Suspend user</span>
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'verification' && (
        <Card className="space-y-4">
          <h2 className="text-xl text-slate-900">User verification queue & directory</h2>
          {users.length === 0 ? (
            <EmptyState title={t('noDataYet')} description="Registered users will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 text-xs uppercase">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Document / Note</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-bold text-slate-900">
                        {u.name}
                        <div className="text-xs font-normal text-slate-500">{u.area}</div>
                      </td>
                      <td className="py-3 pr-4 capitalize">{u.role}</td>
                      <td className="py-3 pr-4 text-xs text-slate-700 space-y-1">
                        <div>
                          {u.verificationDocType || '—'}
                          {u.verificationDocNote ? ` · ${u.verificationDocNote}` : ''}
                        </div>
                        {u.verificationDocUrl &&
                          u.verificationDocUrl.startsWith('https://res.cloudinary.com/') && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewDocUser(u)}
                              className="inline-flex items-center gap-1 font-bold text-[#047857] hover:underline cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                Preview{' '}
                                {u.verificationDocMimeType === 'application/pdf' ? 'PDF' : 'image'}
                              </span>
                            </button>
                            <a
                              href={u.verificationDocUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              <span>Open tab</span>
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-bold capitalize">
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck
                            className={`w-4 h-4 ${
                              u.verificationStatus === 'verified' ? 'text-[#047857]' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                          {u.verificationStatus}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <TextInput
                            aria-label={`Rejection reason for ${u.name}`}
                            placeholder="Reason (if reject)"
                            value={rejectReasons[u.uid] || ''}
                            onChange={(e) =>
                              setRejectReasons((prev) => ({ ...prev, [u.uid]: e.target.value }))
                            }
                            className="w-40 min-h-[38px] text-xs py-1"
                          />
                          <Button
                            variant="leaf"
                            size="sm"
                            loading={busyId === u.uid}
                            onClick={() => handleVerify(u, 'verified')}
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>Approve</span>
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={busyId === u.uid}
                            onClick={() => handleVerify(u, 'rejected')}
                          >
                            <XCircle className="w-4 h-4" aria-hidden="true" />
                            <span>Reject</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'jobs' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl text-slate-900">Job postings monitor</h2>
            <span className="text-xs font-bold text-slate-500 tabular-nums">
              {flaggedJobs.length} flagged
            </span>
          </div>
          {jobs.length === 0 ? (
            <EmptyState title={t('noDataYet')} description="No jobs posted yet." />
          ) : (
            <div className="divide-y divide-slate-100">
              {jobs.map((j) => (
                <div key={j.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{j.title}</p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {j.employerName} · {j.areaName} · ₦{j.payPerDay.toLocaleString()}/day · Status:{' '}
                      <span className="font-bold uppercase">{j.status}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {j.status !== 'flagged' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={busyId === j.id}
                        onClick={() => handleModerateJob(j.id, 'flag')}
                      >
                        <Flag className="w-4 h-4" aria-hidden="true" />
                        <span>Flag</span>
                      </Button>
                    ) : (
                      <Button
                        variant="leaf"
                        size="sm"
                        loading={busyId === j.id}
                        onClick={() => handleModerateJob(j.id, 'restore')}
                      >
                        Restore
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      size="sm"
                      loading={busyId === j.id}
                      onClick={() => handleModerateJob(j.id, 'delete')}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-4 tabular-nums">
            <h2 className="text-xl text-slate-900">Real Match Funnel & Metrics</h2>

            <div className="space-y-3">
              {funnelSteps.map((step) => {
                const widthPct = Math.round((step.count / maxFunnel) * 100);
                return (
                  <div key={step.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>{step.label}</span>
                      <span>{step.count}</span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${step.color} rounded-full`}
                        style={{ width: `${Math.max(4, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="divide-y divide-slate-100 text-sm pt-2 border-t border-slate-200">
              <div className="flex justify-between py-2">
                <span>Real evaluation events logged</span>
                <span className="font-bold">{events.filter((e) => !e.isSynthetic).length}</span>
              </div>
              <div className="flex justify-between py-2">
                <span>Offer acceptance / confirmation rate</span>
                <span className="font-bold">{acceptanceRate}%</span>
              </div>
              <div className="flex justify-between py-2">
                <span>Post-job surveys submitted</span>
                <span className="font-bold">{surveys.length}</span>
              </div>
              <div className="flex justify-between py-2">
                <span>Mean Ease-of-Use score (1–5)</span>
                <span className="font-bold">{avgEase}</span>
              </div>
              <div className="flex justify-between py-2">
                <span>Researcher-assisted registrations</span>
                <span className="font-bold">
                  {users.filter((u) => u.assistedByResearcher).length}
                </span>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-xl text-slate-900">Recent admin audit log</h2>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-slate-600">No admin actions recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {auditLogs.slice(0, 8).map((log) => (
                  <div key={log.id} className="py-2.5 flex justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{log.action}</p>
                      <p className="text-slate-600">
                        {log.targetType}: {log.targetId}
                        {log.reason ? ` — ${log.reason}` : ''}
                      </p>
                    </div>
                    <span className="text-slate-500 shrink-0">{log.adminEmail}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Modal
        open={Boolean(previewDocUser)}
        onClose={() => setPreviewDocUser(null)}
        title={previewDocUser ? `ID Verification Document · ${previewDocUser.name}` : 'ID Document'}
      >
        {previewDocUser && (
          <div className="space-y-4">
            <div className="text-xs text-slate-600 space-y-1 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <p>
                <span className="font-bold text-slate-900">Document type:</span>{' '}
                {previewDocUser.verificationDocType || 'Submitted ID'}
              </p>
              {previewDocUser.verificationDocNote && (
                <p>
                  <span className="font-bold text-slate-900">Note:</span>{' '}
                  {previewDocUser.verificationDocNote}
                </p>
              )}
              {previewDocUser.verificationDocFilename && (
                <p>
                  <span className="font-bold text-slate-900">File:</span>{' '}
                  {previewDocUser.verificationDocFilename}
                </p>
              )}
            </div>

            {previewDocUser.verificationDocUrl &&
            previewDocUser.verificationDocUrl.startsWith('https://res.cloudinary.com/') ? (
              previewDocUser.verificationDocMimeType === 'application/pdf' ||
              previewDocUser.verificationDocUrl.toLowerCase().endsWith('.pdf') ? (
                <div className="space-y-3">
                  <iframe
                    src={previewDocUser.verificationDocUrl}
                    title={`ID PDF for ${previewDocUser.name}`}
                    className="w-full h-[55vh] rounded-xl border border-slate-200 bg-slate-50"
                  />
                  <div className="flex justify-end">
                    <a
                      href={previewDocUser.verificationDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] hover:underline"
                    >
                      <FileText className="w-4 h-4" aria-hidden="true" />
                      <span>Open PDF in new tab</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 flex justify-center">
                    <img
                      src={previewDocUser.verificationDocUrl}
                      alt={`ID document for ${previewDocUser.name}`}
                      className="max-h-[55vh] w-auto object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex justify-end">
                    <a
                      href={previewDocUser.verificationDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open full image in new tab</span>
                    </a>
                  </div>
                </div>
              )
            ) : (
              <p className="text-sm text-slate-600">No document file attached.</p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <Button
                variant="leaf"
                size="sm"
                loading={busyId === previewDocUser.uid}
                onClick={async () => {
                  const target = previewDocUser;
                  await handleVerify(target, 'verified');
                  setPreviewDocUser(null);
                }}
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Approve ID</span>
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={busyId === previewDocUser.uid}
                onClick={async () => {
                  const target = previewDocUser;
                  await handleVerify(target, 'rejected');
                  setPreviewDocUser(null);
                }}
              >
                <XCircle className="w-4 h-4" aria-hidden="true" />
                <span>Reject</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
