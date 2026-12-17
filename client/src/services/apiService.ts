import type {
  AppNotification,
  AuditLogRecord,
  EvaluationEventRecord,
  JobPosting,
  MatchingSettings,
  MatchRecord,
  SurveyResponseRecord,
  UserAccount,
  UserRole,
  VerificationStatus,
  WorkerProfile,
} from '../types/ijobconnect';
import { setCloudinaryStaticAssetMap, type StaticAssetKey } from '../components/TradeImage';
import { DEFAULT_MATCHING_SETTINGS } from './matchingEngine';

export interface SessionUser {
  uid: string;
  name: string;
  email: string;
  emailVerified: boolean;
  hasOnboarded: boolean;
  role: UserRole;
}

export interface ServerHealth {
  ok: boolean;
  dbConnected: boolean;
  dbError: string;
  smtpConfigured: boolean;
  cloudinaryConfigured?: boolean;
}

export class ApiError extends Error {
  code?: string;
  status?: number;

  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

// Held strictly in JS runtime memory (never written to localStorage or sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiError('Network error. Unable to reach the iJobConnect server.', 'auth/network-request-failed');
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg =
      typeof data.error === 'string' && data.error.length > 0
        ? data.error
        : `Request failed (${res.status})`;
    const code = typeof data.code === 'string' ? data.code : undefined;
    throw new ApiError(msg, code, res.status);
  }

  return data as T;
}

export function makePseudoId(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash << 5) - hash + uid.charCodeAt(i);
    hash |= 0;
  }
  return `usr_${Math.abs(hash).toString(36)}`;
}

// --- Health & Auth ---

export async function checkServerHealth(): Promise<ServerHealth> {
  return apiFetch<ServerHealth>('/api/health');
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: Exclude<UserRole, 'admin'>;
  area?: string;
  businessType?: string;
  address?: string;
  consentAccepted?: boolean;
  assistedByResearcher?: boolean;
}): Promise<{
  token: string;
  user: SessionUser;
  sentViaSmtp: boolean;
  previewActivationUrl?: string;
  smtpError?: string;
}> {
  const res = await apiFetch<{
    token: string;
    user: SessionUser;
    sentViaSmtp: boolean;
    previewActivationUrl?: string;
    smtpError?: string;
  }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setAuthToken(res.token);
  return res;
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: SessionUser; account?: UserAccount | null }> {
  const res = await apiFetch<{ token: string; user: SessionUser; account?: UserAccount | null }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  setAuthToken(res.token);
  return res;
}

export async function fetchCurrentSession(): Promise<{
  user: SessionUser;
  account: UserAccount | null;
}> {
  return apiFetch<{ user: SessionUser; account: UserAccount | null }>('/api/auth/me');
}

export async function verifyEmailToken(token: string): Promise<{
  ok: boolean;
  user: SessionUser;
}> {
  return apiFetch<{ ok: boolean; user: SessionUser }>('/api/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function resendVerificationEmail(): Promise<{
  ok: boolean;
  alreadyVerified?: boolean;
  sentViaSmtp?: boolean;
  previewActivationUrl?: string;
  smtpError?: string;
}> {
  return apiFetch('/api/auth/resend-verification', { method: 'POST' });
}

export async function requestPasswordReset(email: string): Promise<{
  ok: boolean;
  sentViaSmtp?: boolean;
  previewResetUrl?: string;
}> {
  return apiFetch('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordWithToken(
  token: string,
  password: string,
): Promise<{ ok: boolean }> {
  return apiFetch('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
}

// --- Account & Worker Profile ---

export async function getUserAccount(_uid?: string): Promise<UserAccount | null> {
  const res = await apiFetch<{ account: UserAccount | null }>('/api/account');
  return res.account;
}

export async function saveUserAccount(
  _uid: string,
  payload: Omit<UserAccount, 'uid' | 'createdAt' | 'updatedAt' | 'verificationStatus'>,
  _isNew: boolean,
): Promise<UserAccount | null> {
  const res = await apiFetch<{ account: UserAccount | null }>('/api/account', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.account;
}

export async function updateUserPhoto(
  _uid: string,
  photoUrl: string,
  _hasWorkerProfile: boolean,
): Promise<void> {
  await apiFetch('/api/account/photo', {
    method: 'PATCH',
    body: JSON.stringify({ photoUrl }),
  });
}

export async function deleteUserAccountData(_uid: string): Promise<void> {
  await apiFetch('/api/account', { method: 'DELETE' });
}

export async function submitVerificationRequest(
  _uid: string,
  docType: string,
  docNote: string,
  fileDataUrl?: string,
  fileName?: string,
): Promise<void> {
  await apiFetch('/api/account/verification', {
    method: 'POST',
    body: JSON.stringify({ docType, docNote, fileDataUrl, fileName }),
  });
}

export async function getWorkerProfile(_uid?: string): Promise<WorkerProfile | null> {
  const res = await apiFetch<{ profile: WorkerProfile | null }>('/api/worker-profile');
  return res.profile;
}

export async function saveWorkerProfile(
  _uid: string,
  profile: Omit<WorkerProfile, 'userId' | 'verified' | 'avgRating' | 'ratingCount' | 'isSynthetic' | 'updatedAt'>,
  _existing: WorkerProfile | null,
): Promise<void> {
  await apiFetch('/api/worker-profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
}

export async function fetchActiveWorkers(): Promise<WorkerProfile[]> {
  const res = await apiFetch<{ workers: WorkerProfile[] }>('/api/workers/active');
  return res.workers;
}

// --- Settings ---

export async function fetchMatchingSettings(): Promise<MatchingSettings> {
  try {
    const res = await apiFetch<{ settings: MatchingSettings }>('/api/settings/matching');
    return res.settings;
  } catch {
    return DEFAULT_MATCHING_SETTINGS;
  }
}

export async function saveMatchingSettings(
  settings: Omit<MatchingSettings, 'updatedAt'>,
  _adminEmail: string,
): Promise<void> {
  await apiFetch('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

// --- Jobs & Matching ---

export async function fetchOpenJobs(): Promise<JobPosting[]> {
  const res = await apiFetch<{ jobs: JobPosting[] }>('/api/jobs/open');
  return res.jobs;
}

export async function fetchEmployerJobs(_employerId: string): Promise<JobPosting[]> {
  const res = await apiFetch<{ jobs: JobPosting[] }>('/api/jobs/mine');
  return res.jobs;
}

export async function postJobAndRunMatching(
  input: Omit<JobPosting, 'id' | 'confirmedCount' | 'status' | 'isSynthetic' | 'createdAt' | 'updatedAt'>,
): Promise<{ jobId: string; matchesCreated: number }> {
  return apiFetch<{ jobId: string; matchesCreated: number }>('/api/jobs', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function syncMatchesForJob(
  job: JobPosting,
  _existingMatches: MatchRecord[],
): Promise<number> {
  const res = await apiFetch<{ added: number }>(`/api/jobs/${encodeURIComponent(job.id)}/sync-matches`, {
    method: 'POST',
  });
  return res.added;
}

export async function fetchWorkerMatches(_workerId: string): Promise<MatchRecord[]> {
  const res = await apiFetch<{ matches: MatchRecord[] }>('/api/matches/worker');
  return res.matches;
}

export async function fetchEmployerMatches(_employerId: string): Promise<MatchRecord[]> {
  const res = await apiFetch<{ matches: MatchRecord[] }>('/api/matches/employer');
  return res.matches;
}

export async function respondToOpenJob(
  job: JobPosting,
  _workerId: string,
  _workerName: string,
  _workerProfile: WorkerProfile | null,
  decision: 'accepted' | 'declined',
  _settings?: MatchingSettings,
  reason?: string,
): Promise<void> {
  await apiFetch(`/api/jobs/${encodeURIComponent(job.id)}/respond`, {
    method: 'POST',
    body: JSON.stringify({ decision, ...(reason ? { reason } : {}) }),
  });
}

export async function respondToOffer(
  match: MatchRecord,
  decision: 'accepted' | 'declined',
  reason?: string,
): Promise<void> {
  await apiFetch(`/api/matches/${encodeURIComponent(match.id)}/respond`, {
    method: 'POST',
    body: JSON.stringify({ decision, ...(reason ? { reason } : {}) }),
  });
}

export async function startJobOnSite(match: MatchRecord): Promise<void> {
  await apiFetch(`/api/matches/${encodeURIComponent(match.id)}/start`, {
    method: 'POST',
  });
}

export async function markJobDoneByWorker(match: MatchRecord): Promise<void> {
  await apiFetch(`/api/matches/${encodeURIComponent(match.id)}/done`, {
    method: 'POST',
  });
}

export async function confirmWorkerForJob(
  match: MatchRecord,
  _job: JobPosting,
): Promise<void> {
  await apiFetch(`/api/matches/${encodeURIComponent(match.id)}/confirm`, {
    method: 'POST',
  });
}

export async function rejectWorkerForJob(
  match: MatchRecord,
  _job: JobPosting,
  reason: string,
): Promise<void> {
  await apiFetch(`/api/matches/${encodeURIComponent(match.id)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function markJobCompleted(job: JobPosting, _jobMatches: MatchRecord[]): Promise<void> {
  await apiFetch(`/api/jobs/${encodeURIComponent(job.id)}/complete`, {
    method: 'POST',
  });
}

export async function cancelEmployerJob(
  job: JobPosting,
  _jobMatches: MatchRecord[],
): Promise<void> {
  await apiFetch(`/api/jobs/${encodeURIComponent(job.id)}/cancel`, {
    method: 'POST',
  });
}

export async function closeEmployerJob(jobId: string): Promise<void> {
  await apiFetch(`/api/jobs/${encodeURIComponent(jobId)}/close`, {
    method: 'POST',
  });
}

export async function submitRating(
  match: MatchRecord,
  _raterRole: 'employer' | 'job-seeker',
  stars: number,
  review: string,
): Promise<void> {
  await apiFetch(`/api/matches/${encodeURIComponent(match.id)}/rate`, {
    method: 'POST',
    body: JSON.stringify({ stars, review }),
  });
}

export async function submitPilotSurvey(
  jobId: string,
  easyToUse: number,
  foundWorkFaster: number,
  trustPlatform: number,
  comment: string,
): Promise<void> {
  await apiFetch('/api/surveys', {
    method: 'POST',
    body: JSON.stringify({ jobId, easyToUse, foundWorkFaster, trustPlatform, comment }),
  });
}

// --- Notifications ---

export async function fetchUserNotifications(_uid: string): Promise<AppNotification[]> {
  const res = await apiFetch<{ notifications: AppNotification[] }>('/api/notifications');
  return res.notifications;
}

export async function markNotificationRead(notifId: string): Promise<void> {
  await apiFetch(`/api/notifications/${encodeURIComponent(notifId)}/read`, {
    method: 'PATCH',
  });
}

// --- Admin ---

export async function fetchAdminDashboardData(): Promise<{
  users: UserAccount[];
  jobs: JobPosting[];
  matches: MatchRecord[];
  events: EvaluationEventRecord[];
  surveys: SurveyResponseRecord[];
  auditLogs: AuditLogRecord[];
}> {
  return apiFetch('/api/admin/dashboard');
}

export async function adminVerifyUser(
  targetUser: UserAccount,
  decision: Extract<VerificationStatus, 'verified' | 'rejected'>,
  _adminEmail: string,
  reason?: string,
): Promise<void> {
  await apiFetch(`/api/admin/users/${encodeURIComponent(targetUser.uid)}/verify`, {
    method: 'POST',
    body: JSON.stringify({ decision, reason }),
  });
}

export async function adminActivateUser(targetUser: UserAccount): Promise<void> {
  await apiFetch(`/api/admin/users/${encodeURIComponent(targetUser.uid)}/activate`, {
    method: 'POST',
  });
}

export async function adminSuspendUser(
  targetUser: UserAccount,
  suspended: boolean,
  reason?: string,
): Promise<UserAccount | null> {
  const res = await apiFetch<{ ok: boolean; account?: UserAccount | null }>(
    `/api/admin/users/${encodeURIComponent(targetUser.uid)}/suspend`,
    {
      method: 'POST',
      body: JSON.stringify({ suspended, reason }),
    },
  );
  return res.account ?? null;
}

export async function adminModerateJob(
  jobId: string,
  action: 'flag' | 'restore' | 'delete',
  _adminEmail: string,
  reason: string,
): Promise<void> {
  await apiFetch(`/api/admin/jobs/${encodeURIComponent(jobId)}/moderate`, {
    method: 'POST',
    body: JSON.stringify({ action, reason }),
  });
}

export async function seedAbakalikiPilotData(_adminEmail: string): Promise<number> {
  const res = await apiFetch<{ count: number }>('/api/admin/seed', { method: 'POST' });
  return res.count;
}

export async function syncCloudinaryStaticAssets(overwrite = true): Promise<{
  uploaded: number;
  urls: Partial<Record<StaticAssetKey, string>>;
}> {
  const res = await apiFetch<{
    uploaded: number;
    urls: Partial<Record<StaticAssetKey, string>>;
  }>('/api/admin/assets/sync', {
    method: 'POST',
    body: JSON.stringify({ overwrite }),
  });
  setCloudinaryStaticAssetMap(res.urls);
  return res;
}

export function buildEvaluationCsv(
  events: EvaluationEventRecord[],
  matches: MatchRecord[],
  surveys: SurveyResponseRecord[],
): string {
  const realEvents = events.filter((e) => !e.isSynthetic);
  const realMatches = matches.filter((m) => !m.isSynthetic);

  const lines: string[] = [
    'record_type,id,pseudo_user_or_worker,job_id,event_or_status,score,distance_km,detail',
  ];

  for (const ev of realEvents) {
    lines.push(
      `event,${ev.id},${ev.pseudoUserId},${ev.jobId ?? ''},${ev.eventType},,,${JSON.stringify(ev.detail ?? '')}`,
    );
  }

  for (const m of realMatches) {
    lines.push(
      `match,${m.id},${makePseudoId(m.workerId)},${m.jobId},${m.status},${m.score},${m.distanceKm},${JSON.stringify(m.areaName)}`,
    );
  }

  for (const s of surveys) {
    lines.push(
      `survey,${s.id},${s.pseudoUserId},${s.jobId},survey_submitted,,,${JSON.stringify(`ease=${s.easyToUse};faster=${s.foundWorkFaster};trust=${s.trustPlatform}`)}`,
    );
  }

  return lines.join('\n');
}
