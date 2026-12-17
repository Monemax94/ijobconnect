import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const cleanJsonTransform = (_doc: unknown, ret: Record<string, unknown>) => {
  delete ret._id;
  delete ret.__v;
  delete ret.passwordHash;
  delete ret.activationTokenHash;
  delete ret.activationTokenExpiresAt;
  delete ret.resetTokenHash;
  delete ret.resetTokenExpiresAt;
  return ret;
};

const userSchema = new Schema(
  {
    uid: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    activationTokenHash: { type: String, select: false },
    activationTokenExpiresAt: { type: Date, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },

    // Onboarding & profile fields
    hasOnboarded: { type: Boolean, default: false },
    phone: { type: String, default: '' },
    role: { type: String, enum: ['job-seeker', 'employer', 'admin'], default: 'job-seeker' },
    businessType: { type: String, default: '' },
    area: { type: String, default: '' },
    address: { type: String, default: '' },
    photoUrl: { type: String, default: '' },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified', 'rejected'],
      default: 'unverified',
    },
    verificationDocType: { type: String, default: '' },
    verificationDocNote: { type: String, default: '' },
    verificationDocUrl: { type: String, default: '' },
    verificationDocPublicId: { type: String, default: '' },
    verificationDocResourceType: { type: String, default: '' },
    verificationDocMimeType: { type: String, default: '' },
    verificationDocFilename: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
    consentAccepted: { type: Boolean, default: false },
    consentVersion: { type: String, default: 'NDPA-2023-v1' },
    assistedByResearcher: { type: Boolean, default: false },
    suspended: { type: Boolean, default: false, index: true },
    suspendedReason: { type: String, default: '' },
    suspendedAt: { type: Date },
    suspendedBy: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const workerProfileSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    displayName: { type: String, required: true },
    photoUrl: { type: String, default: '' },
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0 },
    hasOwnTools: { type: Boolean, default: false },
    travelRadiusKm: { type: Number, default: 10 },
    areaName: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    availabilityDays: { type: [String], default: [] },
    workStartTime: { type: String, default: '07:00' },
    workEndTime: { type: String, default: '17:00' },
    verified: { type: Boolean, default: false },
    avgRating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    isSynthetic: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const jobSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    employerId: { type: String, required: true, index: true },
    employerName: { type: String, required: true },
    businessType: { type: String, default: '' },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    requiredSkills: { type: [String], default: [] },
    workersNeeded: { type: Number, required: true, default: 1 },
    confirmedCount: { type: Number, default: 0 },
    payPerDay: { type: Number, required: true },
    dateStr: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    minExperienceYears: { type: Number, default: 0 },
    toolsRequired: { type: Boolean, default: false },
    areaName: { type: String, required: true },
    addressNote: { type: String, default: '' },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    status: {
      type: String,
      enum: ['open', 'matched', 'confirmed', 'completed', 'closed', 'cancelled', 'expired', 'flagged'],
      default: 'open',
      index: true,
    },
    flaggedReason: { type: String, default: '' },
    isSynthetic: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const matchSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    jobId: { type: String, required: true, index: true },
    jobTitle: { type: String, required: true },
    employerId: { type: String, required: true, index: true },
    employerName: { type: String, required: true },
    workerId: { type: String, required: true, index: true },
    workerName: { type: String, required: true },
    payPerDay: { type: Number, required: true },
    dateStr: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    areaName: { type: String, required: true },
    distanceKm: { type: Number, required: true },
    score: { type: Number, required: true },
    sSkill: { type: Number, required: true },
    sAvail: { type: Number, required: true },
    sDist: { type: Number, required: true },
    sReq: { type: Number, required: true },
    rank: { type: Number, required: true },
    status: {
      type: String,
      enum: ['offered', 'accepted', 'declined', 'rejected', 'expired', 'confirmed', 'in_progress', 'completed'],
      default: 'offered',
    },
    rejectionReason: { type: String, default: '' },
    rejectedBy: { type: String, enum: ['', 'worker', 'employer'], default: '' },
    rejectedAt: { type: Date },
    acceptedAt: { type: Date },
    confirmedAt: { type: Date },
    startedAt: { type: Date },
    workerDone: { type: Boolean, default: false },
    workerDoneAt: { type: Date },
    completedAt: { type: Date },
    actionHistory: {
      type: [
        {
          _id: false,
          action: { type: String, required: true },
          actorId: { type: String, required: true },
          actorName: { type: String, default: '' },
          actorRole: {
            type: String,
            enum: ['job-seeker', 'employer', 'admin', 'system'],
            required: true,
          },
          reason: { type: String, default: '' },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    workerRating: { type: Number },
    workerReview: { type: String },
    employerRating: { type: Number },
    employerReview: { type: String },
    isSynthetic: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const notificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    senderId: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['offer', 'accepted', 'confirmed', 'rejected', 'started', 'cancelled', 'verification', 'system'],
      default: 'system',
    },
    relatedJobId: { type: String },
    read: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const settingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    alpha: { type: Number, default: 0.4 },
    beta: { type: Number, default: 0.2 },
    gamma: { type: Number, default: 0.3 },
    delta: { type: Number, default: 0.1 },
    radiusKm: { type: Number, default: 10 },
    topK: { type: Number, default: 5 },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const evaluationEventSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    actorUid: { type: String, required: true },
    pseudoUserId: { type: String, required: true },
    eventType: { type: String, required: true },
    jobId: { type: String },
    matchId: { type: String },
    detail: { type: String },
    isSynthetic: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const surveyResponseSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    actorUid: { type: String, required: true },
    pseudoUserId: { type: String, required: true },
    jobId: { type: String, required: true },
    easyToUse: { type: Number, required: true },
    foundWorkFaster: { type: Number, required: true },
    trustPlatform: { type: Number, required: true },
    comment: { type: String },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const auditLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    adminId: { type: String, required: true },
    adminEmail: { type: String, required: true },
    action: { type: String, required: true },
    targetType: { type: String, enum: ['user', 'job', 'settings', 'seed'], required: true },
    targetId: { type: String, required: true },
    reason: { type: String },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

const userActionLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    actorUid: { type: String, required: true, index: true },
    actorName: { type: String, default: '' },
    actorRole: {
      type: String,
      enum: ['job-seeker', 'employer', 'admin', 'system'],
      required: true,
    },
    action: { type: String, required: true, index: true },
    jobId: { type: String, index: true },
    matchId: { type: String, index: true },
    targetUid: { type: String },
    reason: { type: String, default: '' },
    metadata: { type: Schema.Types.Mixed },
    isSynthetic: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
  },
);

export type UserDoc = InferSchemaType<typeof userSchema>;
export type WorkerProfileDoc = InferSchemaType<typeof workerProfileSchema>;
export type JobDoc = InferSchemaType<typeof jobSchema>;
export type MatchDoc = InferSchemaType<typeof matchSchema>;

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const WorkerProfileModel =
  mongoose.models.WorkerProfile || mongoose.model('WorkerProfile', workerProfileSchema);
export const JobModel = mongoose.models.Job || mongoose.model('Job', jobSchema);
export const MatchModel = mongoose.models.Match || mongoose.model('Match', matchSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export const SettingsModel =
  mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
export const EvaluationEventModel =
  mongoose.models.EvaluationEvent || mongoose.model('EvaluationEvent', evaluationEventSchema);
export const SurveyResponseModel =
  mongoose.models.SurveyResponse || mongoose.model('SurveyResponse', surveyResponseSchema);
export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
export const UserActionLogModel =
  mongoose.models.UserActionLog || mongoose.model('UserActionLog', userActionLogSchema);
