export type Language = 'en' | 'pcm';

export type UserRole = 'job-seeker' | 'employer' | 'admin';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type JobStatus = 'open' | 'matched' | 'confirmed' | 'completed' | 'closed' | 'cancelled' | 'expired' | 'flagged';

export type MatchStatus = 'offered' | 'accepted' | 'declined' | 'rejected' | 'expired' | 'confirmed' | 'in_progress' | 'completed';

export type DayCode = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type AppRoute =
  | 'home'
  | 'dashboard'
  | 'about'
  | 'support'
  | 'faq'
  | 'sign-in'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'jobs'
  | 'offers'
  | 'profile'
  | 'post-job'
  | 'my-jobs'
  | 'availability'
  | 'admin'
  | 'help'
  | 'onboarding';

export interface UserAccount {
  uid: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  phone?: string;
  role: UserRole;
  businessType?: string;
  area: string;
  address?: string;
  photoUrl?: string;
  verificationStatus: VerificationStatus;
  verificationDocType?: string;
  verificationDocNote?: string;
  verificationDocUrl?: string;
  verificationDocMimeType?: string;
  verificationDocFilename?: string;
  rejectionReason?: string;
  consentAccepted: boolean;
  consentVersion?: string;
  assistedByResearcher?: boolean;
  suspended?: boolean;
  suspendedReason?: string;
  suspendedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkerProfile {
  userId: string;
  displayName: string;
  photoUrl?: string;
  skills: string[];
  experienceYears: number;
  hasOwnTools: boolean;
  travelRadiusKm: number;
  areaName: string;
  lat: number;
  lng: number;
  availabilityDays: DayCode[];
  workStartTime: string;
  workEndTime: string;
  verified: boolean;
  avgRating: number;
  ratingCount: number;
  isActive: boolean;
  isSynthetic: boolean;
  updatedAt?: unknown;
}

export interface JobPosting {
  id: string;
  employerId: string;
  employerName: string;
  businessType?: string;
  title: string;
  description?: string;
  requiredSkills: string[];
  workersNeeded: number;
  confirmedCount: number;
  payPerDay: number;
  dateStr: string;
  startTime: string;
  endTime: string;
  minExperienceYears?: number;
  toolsRequired?: boolean;
  areaName: string;
  addressNote?: string;
  lat: number;
  lng: number;
  status: JobStatus;
  flaggedReason?: string;
  isSynthetic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MatchActionEntry {
  action: string;
  actorId: string;
  actorName?: string;
  actorRole: 'job-seeker' | 'employer' | 'admin' | 'system';
  reason?: string;
  createdAt?: unknown;
}

export interface MatchRecord {
  id: string;
  jobId: string;
  jobTitle: string;
  employerId: string;
  employerName: string;
  employerPhone?: string;
  workerId: string;
  workerName: string;
  workerSkills?: string[];
  workerExperienceYears?: number;
  workerHasOwnTools?: boolean;
  workerAvgRating?: number;
  workerRatingCount?: number;
  workerVerified?: boolean;
  workerAreaName?: string;
  payPerDay: number;
  dateStr: string;
  startTime: string;
  endTime: string;
  areaName: string;
  addressNote?: string;
  distanceKm: number;
  score: number;
  sSkill: number;
  sAvail: number;
  sDist: number;
  sReq: number;
  rank: number;
  status: MatchStatus;
  rejectionReason?: string;
  rejectedBy?: '' | 'worker' | 'employer';
  rejectedAt?: unknown;
  acceptedAt?: unknown;
  confirmedAt?: unknown;
  startedAt?: unknown;
  workerDone?: boolean;
  workerDoneAt?: unknown;
  completedAt?: unknown;
  actionHistory?: MatchActionEntry[];
  workerRating?: number;
  workerReview?: string;
  employerRating?: number;
  employerReview?: string;
  isSynthetic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  senderId: string;
  title: string;
  message: string;
  type: 'offer' | 'accepted' | 'confirmed' | 'rejected' | 'started' | 'cancelled' | 'verification' | 'system';
  relatedJobId?: string;
  read: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MatchingSettings {
  alpha: number;
  beta: number;
  gamma: number;
  delta: number;
  radiusKm: number;
  topK: number;
  updatedAt?: unknown;
}

export interface EvaluationEventRecord {
  id: string;
  actorUid: string;
  pseudoUserId: string;
  eventType:
    | 'user_registered'
    | 'profile_saved'
    | 'job_posted'
    | 'offer_sent'
    | 'offer_accepted'
    | 'offer_declined'
    | 'worker_confirmed'
    | 'worker_rejected'
    | 'job_started'
    | 'job_completed'
    | 'job_cancelled'
    | 'job_closed'
    | 'survey_submitted';
  jobId?: string;
  matchId?: string;
  detail?: string;
  isSynthetic: boolean;
  createdAt?: unknown;
}

export interface SurveyResponseRecord {
  id: string;
  actorUid: string;
  pseudoUserId: string;
  jobId: string;
  easyToUse: number;
  foundWorkFaster: number;
  trustPlatform: number;
  comment?: string;
  createdAt?: unknown;
}

export interface AuditLogRecord {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: 'user' | 'job' | 'settings' | 'seed';
  targetId: string;
  reason?: string;
  createdAt?: unknown;
}
