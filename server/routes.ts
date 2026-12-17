import express, { type Response } from 'express';
import {
  generateOpaqueToken,
  getAdminEmail,
  hashOpaqueToken,
  hashPassword,
  isAdminUser,
  isEmailVerificationRequired,
  requireAdmin,
  requireAuth,
  requireDb,
  requireVerified,
  signAuthToken,
  verifyPassword,
  type AuthedRequest,
  type AuthedUserRecord,
} from './auth.ts';
import {
  deleteAvatarFromCloudinary,
  deleteVerificationDocFromCloudinary,
  getCachedStaticAssetManifest,
  isAllowedPhotoUrl,
  isCloudinaryConfigured,
  syncStaticAssetsToCloudinary,
  uploadAvatarDataUrl,
  uploadVerificationDocDataUrl,
} from './cloudinary.ts';
import { getLastDbError, isDbConnected } from './db.ts';
import { hasSmtpConfigured, sendActivationEmail, sendPasswordResetMail } from './mailer.ts';
import {
  DEFAULT_MATCHING_SETTINGS,
  scoreAndRankWorkers,
  scoreJobForWorker,
  type MatchingSettingsInput,
  type WorkerForMatching,
} from './matching.ts';
import {
  AuditLogModel,
  EvaluationEventModel,
  JobModel,
  MatchModel,
  NotificationModel,
  SettingsModel,
  SurveyResponseModel,
  UserActionLogModel,
  UserModel,
  WorkerProfileModel,
} from './models.ts';

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function makePseudoId(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash << 5) - hash + uid.charCodeAt(i);
    hash |= 0;
  }
  return `usr_${Math.abs(hash).toString(36)}`;
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val.trim() : fallback;
}

function asNumber(val: unknown, fallback = 0): number {
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function asBoolean(val: unknown, fallback = false): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function asStringArray(val: unknown, maxLen = 25): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, maxLen);
}

function validatePhotoUrl(val: unknown): { ok: boolean; value: string } {
  return isAllowedPhotoUrl(val);
}

function getRequestOrigin(req: express.Request): string | undefined {
  const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] || req.protocol;
  const host = req.get('host');
  return host ? `${proto}://${host}` : undefined;
}

function hasCompletedRegistration(user: {
  hasOnboarded?: boolean;
  name?: string;
  area?: string;
  role?: string;
  consentAccepted?: boolean;
}): boolean {
  return Boolean(
    user.hasOnboarded ||
      (user.name &&
        String(user.name).trim().length >= 2 &&
        user.area &&
        String(user.area).trim().length > 0 &&
        user.role &&
        user.consentAccepted),
  );
}

function toSessionUser(user: AuthedUserRecord) {
  return {
    uid: user.uid,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    hasOnboarded: hasCompletedRegistration(user),
    role: user.role,
  };
}

function toUserAccountDto(user: Record<string, unknown>) {
  return {
    uid: String(user.uid || ''),
    name: String(user.name || ''),
    email: String(user.email || ''),
    emailVerified: Boolean(user.emailVerified),
    phone: user.phone ? String(user.phone) : '',
    role: (user.role as 'job-seeker' | 'employer' | 'admin') || 'job-seeker',
    businessType: user.businessType ? String(user.businessType) : '',
    area: String(user.area || ''),
    address: user.address ? String(user.address) : '',
    photoUrl: user.photoUrl ? String(user.photoUrl) : '',
    verificationStatus:
      (user.verificationStatus as 'unverified' | 'pending' | 'verified' | 'rejected') ||
      'unverified',
    verificationDocType: user.verificationDocType ? String(user.verificationDocType) : '',
    verificationDocNote: user.verificationDocNote ? String(user.verificationDocNote) : '',
    verificationDocUrl: user.verificationDocUrl ? String(user.verificationDocUrl) : '',
    verificationDocMimeType: user.verificationDocMimeType ? String(user.verificationDocMimeType) : '',
    verificationDocFilename: user.verificationDocFilename ? String(user.verificationDocFilename) : '',
    rejectionReason: user.rejectionReason ? String(user.rejectionReason) : '',
    consentAccepted: Boolean(user.consentAccepted),
    consentVersion: user.consentVersion ? String(user.consentVersion) : 'NDPA-2023-v1',
    assistedByResearcher: Boolean(user.assistedByResearcher),
    suspended: Boolean(user.suspended),
    suspendedReason: user.suspendedReason ? String(user.suspendedReason) : '',
    suspendedAt: user.suspendedAt ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function getMatchingSettings(): Promise<MatchingSettingsInput> {
  const doc = await SettingsModel.findOne({ key: 'matching' }).lean();
  if (!doc) return DEFAULT_MATCHING_SETTINGS;
  return {
    alpha: typeof doc.alpha === 'number' ? doc.alpha : DEFAULT_MATCHING_SETTINGS.alpha,
    beta: typeof doc.beta === 'number' ? doc.beta : DEFAULT_MATCHING_SETTINGS.beta,
    gamma: typeof doc.gamma === 'number' ? doc.gamma : DEFAULT_MATCHING_SETTINGS.gamma,
    delta: typeof doc.delta === 'number' ? doc.delta : DEFAULT_MATCHING_SETTINGS.delta,
    radiusKm: typeof doc.radiusKm === 'number' ? doc.radiusKm : DEFAULT_MATCHING_SETTINGS.radiusKm,
    topK: typeof doc.topK === 'number' ? doc.topK : DEFAULT_MATCHING_SETTINGS.topK,
  };
}

async function logEvaluationEvent(
  actorUid: string,
  eventType: string,
  opts?: { jobId?: string; matchId?: string; detail?: string; isSynthetic?: boolean },
): Promise<void> {
  try {
    await EvaluationEventModel.create({
      id: makeDocId('evt'),
      actorUid,
      pseudoUserId: makePseudoId(actorUid),
      eventType,
      ...(opts?.jobId ? { jobId: opts.jobId } : {}),
      ...(opts?.matchId ? { matchId: opts.matchId } : {}),
      ...(opts?.detail ? { detail: opts.detail.slice(0, 180) } : {}),
      isSynthetic: Boolean(opts?.isSynthetic),
    });
  } catch (err) {
    console.warn('Evaluation event log warning:', err);
  }
}

async function recordUserAction(params: {
  actorUid: string;
  actorName?: string;
  actorRole: 'job-seeker' | 'employer' | 'admin' | 'system';
  action: string;
  jobId?: string;
  matchId?: string;
  targetUid?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
  isSynthetic?: boolean;
}): Promise<void> {
  try {
    await UserActionLogModel.create({
      id: makeDocId('act'),
      actorUid: params.actorUid,
      actorName: (params.actorName || '').slice(0, 120),
      actorRole: params.actorRole,
      action: params.action,
      ...(params.jobId ? { jobId: params.jobId } : {}),
      ...(params.matchId ? { matchId: params.matchId } : {}),
      ...(params.targetUid ? { targetUid: params.targetUid } : {}),
      ...(params.reason ? { reason: params.reason.slice(0, 300) } : {}),
      ...(params.metadata ? { metadata: params.metadata } : {}),
      isSynthetic: Boolean(params.isSynthetic),
    });
  } catch (err) {
    console.warn('User action log warning:', err);
  }
}

export function createApiRouter() {
  const router = express.Router();

  // Health probe does not require DB so frontend can display a clear status if MongoDB is offline
  router.get('/health', (_req, res: Response) => {
    const dbConnected = isDbConnected();
    res.json({
      ok: true,
      dbConnected,
      dbError: dbConnected ? '' : getLastDbError(),
      smtpConfigured: hasSmtpConfigured(),
      cloudinaryConfigured: isCloudinaryConfigured(),
      emailVerificationRequired: isEmailVerificationRequired(),
    });
  });

  // Public static asset manifest (serves Cloudinary CDN URLs when configured)
  router.get('/assets/static', (_req, res: Response) => {
    res.json(getCachedStaticAssetManifest());
  });

  // --- Authentication Endpoints ---

  router.post('/auth/register', requireDb, async (req, res: Response, next) => {
    try {
      const name = asString(req.body?.name);
      const email = asString(req.body?.email).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const phone = asString(req.body?.phone);
      const rawRole = asString(req.body?.role);
      const area = asString(req.body?.area);
      const businessType = asString(req.body?.businessType);
      const address = asString(req.body?.address);
      const consentAccepted = asBoolean(req.body?.consentAccepted, false);
      const consentVersion = asString(req.body?.consentVersion, 'NDPA-2023-v1');
      const assistedByResearcher = asBoolean(req.body?.assistedByResearcher, false);

      if (name.length < 2 || name.length > 100) {
        res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
        return;
      }
      if (!email || !email.includes('@') || email.length > 160) {
        res.status(400).json({ error: 'Please enter a valid email address.', code: 'auth/invalid-email' });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({
          error: 'Password must be at least 6 characters long.',
          code: 'auth/weak-password',
        });
        return;
      }

      const existing = await UserModel.findOne({ email }).lean();
      if (existing) {
        res.status(409).json({
          error: 'An account already exists with this email address. Try signing in or resetting your password.',
          code: 'auth/email-already-in-use',
        });
        return;
      }

      const uid = makeDocId('usr');
      const passwordHash = await hashPassword(password);
      const emailCheckRequired = isEmailVerificationRequired();
      const { raw: rawActivationToken, hash: activationTokenHash } = generateOpaqueToken();
      const isAdmin = email === getAdminEmail();
      const safeRole: 'job-seeker' | 'employer' | 'admin' = isAdmin
        ? 'admin'
        : rawRole === 'employer'
          ? 'employer'
          : 'job-seeker';
      const hasOnboarded = Boolean(area && consentAccepted);

      const created = await UserModel.create({
        uid,
        name,
        email,
        passwordHash,
        emailVerified: !emailCheckRequired,
        ...(emailCheckRequired
          ? {
              activationTokenHash,
              activationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            }
          : {}),
        hasOnboarded,
        phone,
        role: safeRole,
        businessType: safeRole === 'employer' ? businessType : '',
        area,
        address: safeRole === 'employer' ? address : '',
        verificationStatus: 'unverified',
        consentAccepted,
        consentVersion,
        assistedByResearcher,
      });

      if (hasOnboarded) {
        await logEvaluationEvent(uid, 'user_registered', { detail: safeRole });
      }

      const mailRes = emailCheckRequired
        ? await sendActivationEmail({
            to: email,
            name,
            rawToken: rawActivationToken,
            origin: getRequestOrigin(req),
          })
        : { sentViaSmtp: false };

      const token = signAuthToken(uid, email);
      res.status(201).json({
        token,
        user: {
          uid: created.uid,
          name: created.name,
          email: created.email,
          emailVerified: created.emailVerified,
          hasOnboarded: created.hasOnboarded,
          role: created.role,
        },
        sentViaSmtp: mailRes.sentViaSmtp,
        ...(mailRes.previewUrl ? { previewActivationUrl: mailRes.previewUrl } : {}),
        ...(mailRes.smtpError ? { smtpError: mailRes.smtpError } : {}),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/auth/login', requireDb, async (req, res: Response, next) => {
    try {
      const email = asString(req.body?.email).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.', code: 'auth/invalid-credential' });
        return;
      }

      const user = await UserModel.findOne({ email }).select('+passwordHash').lean();
      if (!user || typeof user.passwordHash !== 'string') {
        res.status(401).json({
          error: 'Incorrect email or password.',
          code: 'auth/invalid-credential',
        });
        return;
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        res.status(401).json({
          error: 'Incorrect email or password.',
          code: 'auth/invalid-credential',
        });
        return;
      }

      if (user.suspended) {
        const reason = typeof user.suspendedReason === 'string' ? user.suspendedReason.trim() : '';
        res.status(403).json({
          error: reason
            ? `Your account has been suspended: ${reason}`
            : 'Your account has been suspended for violating iJobConnect terms of service.',
          code: 'auth/account-suspended',
        });
        return;
      }

      const onboarded = hasCompletedRegistration({
        hasOnboarded: Boolean(user.hasOnboarded),
        name: String(user.name || ''),
        area: String(user.area || ''),
        role: String(user.role || ''),
        consentAccepted: Boolean(user.consentAccepted),
      });

      const effectiveEmailVerified = Boolean(user.emailVerified) || !isEmailVerificationRequired();
      if (effectiveEmailVerified && !user.emailVerified) {
        await UserModel.updateOne(
          { uid: String(user.uid) },
          { $set: { emailVerified: true }, $unset: { activationTokenHash: 1, activationTokenExpiresAt: 1 } },
        );
      }

      const token = signAuthToken(String(user.uid), String(user.email));
      res.json({
        token,
        user: {
          uid: String(user.uid),
          name: String(user.name),
          email: String(user.email),
          emailVerified: effectiveEmailVerified,
          hasOnboarded: onboarded,
          role: (user.role as 'job-seeker' | 'employer' | 'admin') || 'job-seeker',
        },
        account: onboarded ? toUserAccountDto({ ...user, emailVerified: effectiveEmailVerified } as unknown as Record<string, unknown>) : null,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/auth/me', requireDb, requireAuth, (req: AuthedRequest, res: Response) => {
    const u = req.authUser!;
    const effectiveUser: AuthedUserRecord = {
      ...u,
      emailVerified: Boolean(u.emailVerified) || !isEmailVerificationRequired(),
    };
    const onboarded = hasCompletedRegistration(effectiveUser);
    res.json({
      user: toSessionUser(effectiveUser),
      account: onboarded ? toUserAccountDto(effectiveUser as unknown as Record<string, unknown>) : null,
    });
  });

  router.post('/auth/verify-email', requireDb, async (req, res: Response, next) => {
    try {
      const rawToken = asString(req.body?.token);
      if (!rawToken) {
        res.status(400).json({ error: 'Verification token is missing.' });
        return;
      }
      const tokenHash = hashOpaqueToken(rawToken);
      const user = await UserModel.findOne({
        activationTokenHash: tokenHash,
        activationTokenExpiresAt: { $gt: new Date() },
      });
      if (!user) {
        res.status(400).json({
          error: 'This activation link is invalid or has expired. Sign in to request a fresh link.',
        });
        return;
      }

      user.emailVerified = true;
      user.activationTokenHash = undefined;
      user.activationTokenExpiresAt = undefined;
      await user.save();

      const onboarded = hasCompletedRegistration({
        hasOnboarded: Boolean(user.hasOnboarded),
        name: String(user.name || ''),
        area: String(user.area || ''),
        role: String(user.role || ''),
        consentAccepted: Boolean(user.consentAccepted),
      });

      const authToken = signAuthToken(String(user.uid), String(user.email));
      res.json({
        ok: true,
        token: authToken,
        user: {
          uid: String(user.uid),
          name: String(user.name),
          email: String(user.email),
          emailVerified: true,
          hasOnboarded: onboarded,
          role: user.role,
        },
        account: onboarded ? toUserAccountDto(user.toObject() as Record<string, unknown>) : null,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/auth/resend-verification', requireDb, requireAuth, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      if (authUser.emailVerified) {
        res.json({ ok: true, alreadyVerified: true });
        return;
      }

      const { raw, hash } = generateOpaqueToken();
      await UserModel.updateOne(
        { uid: authUser.uid },
        {
          $set: {
            activationTokenHash: hash,
            activationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        },
      );

      const mailRes = await sendActivationEmail({
        to: authUser.email,
        name: authUser.name,
        rawToken: raw,
        origin: getRequestOrigin(req),
      });

      if (mailRes.smtpError) {
        res.status(502).json({
          error: `Unable to send activation email via SMTP: ${mailRes.smtpError}`,
          code: 'mail/smtp-failed',
        });
        return;
      }

      res.json({
        ok: true,
        sentViaSmtp: mailRes.sentViaSmtp,
        ...(mailRes.previewUrl ? { previewActivationUrl: mailRes.previewUrl } : {}),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/auth/forgot-password', requireDb, async (req, res: Response, next) => {
    try {
      const email = asString(req.body?.email).toLowerCase();
      if (!email || !email.includes('@')) {
        res.status(400).json({ error: 'Please enter a valid email address.', code: 'auth/invalid-email' });
        return;
      }

      const user = await UserModel.findOne({ email });
      if (!user) {
        res.json({ ok: true, sentViaSmtp: hasSmtpConfigured() });
        return;
      }

      const { raw, hash } = generateOpaqueToken();
      user.resetTokenHash = hash;
      user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const mailRes = await sendPasswordResetMail({
        to: email,
        name: String(user.name),
        rawToken: raw,
        origin: getRequestOrigin(req),
      });

      if (mailRes.smtpError) {
        res.status(502).json({
          error: `Unable to send password reset email via SMTP: ${mailRes.smtpError}`,
          code: 'mail/smtp-failed',
        });
        return;
      }

      res.json({
        ok: true,
        sentViaSmtp: mailRes.sentViaSmtp,
        ...(mailRes.previewUrl ? { previewResetUrl: mailRes.previewUrl } : {}),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/auth/reset-password', requireDb, async (req, res: Response, next) => {
    try {
      const rawToken = asString(req.body?.token);
      const newPassword = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!rawToken) {
        res.status(400).json({ error: 'Reset token is missing.' });
        return;
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }

      const tokenHash = hashOpaqueToken(rawToken);
      const user = await UserModel.findOne({
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { $gt: new Date() },
      });
      if (!user) {
        res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
        return;
      }

      user.passwordHash = await hashPassword(newPassword);
      user.resetTokenHash = undefined;
      user.resetTokenExpiresAt = undefined;
      await user.save();

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // --- Account & Onboarding ---

  router.get('/account', requireDb, requireAuth, requireVerified, (req: AuthedRequest, res: Response) => {
    const u = req.authUser!;
    if (!hasCompletedRegistration(u)) {
      res.json({ account: null });
      return;
    }
    res.json({ account: toUserAccountDto(u as unknown as Record<string, unknown>) });
  });

  router.put('/account', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const name = asString(req.body?.name);
      const phone = asString(req.body?.phone);
      const rawRole = asString(req.body?.role);
      const businessType = asString(req.body?.businessType);
      const area = asString(req.body?.area);
      const address = asString(req.body?.address);
      const consentAccepted = asBoolean(req.body?.consentAccepted, authUser.consentAccepted);
      const consentVersion = asString(req.body?.consentVersion, authUser.consentVersion || 'NDPA-2023-v1');
      const assistedByResearcher = asBoolean(
        req.body?.assistedByResearcher,
        Boolean(authUser.assistedByResearcher),
      );

      if (name.length < 2) {
        res.status(400).json({ error: 'Full name is required.' });
        return;
      }
      if (!area) {
        res.status(400).json({ error: 'Location area is required.' });
        return;
      }

      const photoCheck = validatePhotoUrl(req.body?.photoUrl);
      if (!photoCheck.ok) {
        res.status(400).json({ error: 'Invalid profile picture format or size.' });
        return;
      }

      let safeRole: 'job-seeker' | 'employer' | 'admin' =
        rawRole === 'employer' ? 'employer' : 'job-seeker';
      if (rawRole === 'admin' && isAdminUser(authUser)) {
        safeRole = 'admin';
      }

      const wasNew = !hasCompletedRegistration(authUser);
      const updateSet: Record<string, unknown> = {
        name,
        phone,
        role: safeRole,
        businessType,
        area,
        address,
        hasOnboarded: true,
        consentAccepted,
        consentVersion,
        assistedByResearcher,
      };
      if (req.body?.photoUrl !== undefined) {
        updateSet.photoUrl = photoCheck.value;
      }

      const updated = await UserModel.findOneAndUpdate(
        { uid: authUser.uid },
        { $set: updateSet },
        { returnDocument: 'after' },
      ).lean();

      if (wasNew) {
        await logEvaluationEvent(authUser.uid, 'user_registered', { detail: safeRole });
      }

      res.json({ account: updated ? toUserAccountDto(updated as Record<string, unknown>) : null });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/account/photo', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const photoCheck = validatePhotoUrl(req.body?.photoUrl);
      if (!photoCheck.ok) {
        res.status(400).json({ error: 'Invalid profile image or image exceeds size limit.' });
        return;
      }

      let storedUrl = photoCheck.value;
      if (storedUrl === '') {
        await deleteAvatarFromCloudinary(authUser.uid).catch((err) => {
          console.warn('[Cloudinary] Avatar cleanup warning:', err);
        });
      } else if (storedUrl.startsWith('data:image/')) {
        if (!isCloudinaryConfigured()) {
          res.status(503).json({
            error:
              'Cloudinary is not configured. Check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.',
          });
          return;
        }
        storedUrl = await uploadAvatarDataUrl(authUser.uid, storedUrl);
      }

      await Promise.all([
        UserModel.updateOne({ uid: authUser.uid }, { $set: { photoUrl: storedUrl } }),
        WorkerProfileModel.updateOne({ userId: authUser.uid }, { $set: { photoUrl: storedUrl } }),
      ]);
      res.json({ ok: true, photoUrl: storedUrl });
    } catch (err) {
      next(err);
    }
  });

  router.post('/account/verification', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const docType = asString(req.body?.docType).slice(0, 80);
      const docNote = asString(req.body?.docNote).slice(0, 280);
      const fileDataUrl = typeof req.body?.fileDataUrl === 'string' ? req.body.fileDataUrl.trim() : '';
      const fileName = asString(req.body?.fileName).slice(0, 120);

      if (!docType) {
        res.status(400).json({ error: 'Please select an identity document type.' });
        return;
      }

      const existingUser = await UserModel.findOne({ uid: authUser.uid }).lean();
      const existingDocUrl = existingUser?.verificationDocUrl
        ? String(existingUser.verificationDocUrl)
        : '';

      if (!fileDataUrl && !existingDocUrl) {
        res.status(400).json({
          error: 'Please upload an image (JPG/PNG/WebP) or PDF copy of your ID document.',
        });
        return;
      }

      let nextDocUrl = existingDocUrl;
      let nextDocPublicId = existingUser?.verificationDocPublicId
        ? String(existingUser.verificationDocPublicId)
        : '';
      let nextDocResourceType = existingUser?.verificationDocResourceType
        ? String(existingUser.verificationDocResourceType)
        : '';
      let nextDocMimeType = existingUser?.verificationDocMimeType
        ? String(existingUser.verificationDocMimeType)
        : '';
      let nextDocFilename = existingUser?.verificationDocFilename
        ? String(existingUser.verificationDocFilename)
        : '';

      if (fileDataUrl) {
        if (!isCloudinaryConfigured()) {
          res.status(503).json({
            error:
              'Cloudinary is not configured. Check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.',
          });
          return;
        }
        const uploaded = await uploadVerificationDocDataUrl(authUser.uid, fileDataUrl, fileName);
        if (nextDocPublicId && nextDocPublicId !== uploaded.publicId) {
          await deleteVerificationDocFromCloudinary(nextDocPublicId, nextDocResourceType).catch(
            (err) => console.warn('[Cloudinary] Old verification doc cleanup warning:', err),
          );
        }
        nextDocUrl = uploaded.url;
        nextDocPublicId = uploaded.publicId;
        nextDocResourceType = uploaded.resourceType;
        nextDocMimeType = uploaded.mimeType;
        nextDocFilename = uploaded.filename;
      }

      await UserModel.updateOne(
        { uid: authUser.uid },
        {
          $set: {
            verificationStatus: 'pending',
            verificationDocType: docType,
            verificationDocNote: docNote,
            verificationDocUrl: nextDocUrl,
            verificationDocPublicId: nextDocPublicId,
            verificationDocResourceType: nextDocResourceType,
            verificationDocMimeType: nextDocMimeType,
            verificationDocFilename: nextDocFilename,
            rejectionReason: '',
          },
        },
      );
      res.json({
        ok: true,
        verificationDocUrl: nextDocUrl,
        verificationDocMimeType: nextDocMimeType,
        verificationDocFilename: nextDocFilename,
      });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/account', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const uid = req.authUser!.uid;
      const existing = await UserModel.findOne({ uid })
        .select('verificationDocPublicId verificationDocResourceType')
        .lean();
      await Promise.all([
        UserModel.deleteOne({ uid }),
        WorkerProfileModel.deleteOne({ userId: uid }),
        deleteAvatarFromCloudinary(uid).catch(() => undefined),
        deleteVerificationDocFromCloudinary(
          existing?.verificationDocPublicId ? String(existing.verificationDocPublicId) : undefined,
          existing?.verificationDocResourceType
            ? String(existing.verificationDocResourceType)
            : undefined,
        ).catch(() => undefined),
      ]);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // --- Worker Profiles ---

  router.get('/worker-profile', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const profile = await WorkerProfileModel.findOne({ userId: req.authUser!.uid }).lean();
      res.json({ profile: profile || null });
    } catch (err) {
      next(err);
    }
  });

  router.put('/worker-profile', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const displayName = asString(req.body?.displayName, authUser.name);
      const skills = asStringArray(req.body?.skills, 20);
      const experienceYears = Math.max(0, Math.min(60, asNumber(req.body?.experienceYears, 0)));
      const hasOwnTools = asBoolean(req.body?.hasOwnTools, false);
      const travelRadiusKm = Math.max(1, Math.min(100, asNumber(req.body?.travelRadiusKm, 10)));
      const areaName = asString(req.body?.areaName, authUser.area);
      const lat = asNumber(req.body?.lat, 6.3249);
      const lng = asNumber(req.body?.lng, 8.1137);
      const availabilityDays = asStringArray(req.body?.availabilityDays, 7);
      const workStartTime = asString(req.body?.workStartTime, '07:00');
      const workEndTime = asString(req.body?.workEndTime, '17:00');
      const isActive = asBoolean(req.body?.isActive, true);

      if (!displayName || !areaName) {
        res.status(400).json({ error: 'Display name and location are required.' });
        return;
      }

      const photoCheck = validatePhotoUrl(req.body?.photoUrl);
      if (!photoCheck.ok) {
        res.status(400).json({ error: 'Invalid photo format.' });
        return;
      }

      const existing = await WorkerProfileModel.findOne({ userId: authUser.uid }).lean();
      const setPayload: Record<string, unknown> = {
        displayName,
        skills,
        experienceYears,
        hasOwnTools,
        travelRadiusKm,
        areaName,
        lat,
        lng,
        availabilityDays,
        workStartTime,
        workEndTime,
        isActive,
      };
      if (req.body?.photoUrl !== undefined) {
        setPayload.photoUrl = photoCheck.value;
      }

      const saved = await WorkerProfileModel.findOneAndUpdate(
        { userId: authUser.uid },
        {
          $set: setPayload,
          $setOnInsert: {
            userId: authUser.uid,
            verified: authUser.verificationStatus === 'verified',
            avgRating: existing ? existing.avgRating : 0,
            ratingCount: existing ? existing.ratingCount : 0,
            isSynthetic: false,
          },
        },
        { upsert: true, returnDocument: 'after' },
      ).lean();

      await logEvaluationEvent(authUser.uid, 'profile_saved', { detail: `${skills.length} skills` });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: authUser.name,
        actorRole: authUser.role,
        action: 'worker_profile_updated',
        metadata: { skillsCount: skills.length, areaName, travelRadiusKm },
      });
      res.json({ profile: saved });
    } catch (err) {
      next(err);
    }
  });

  router.get('/workers/active', requireDb, requireAuth, requireVerified, async (_req, res: Response, next) => {
    try {
      const workers = await WorkerProfileModel.find({ isActive: true }).limit(100).lean();
      res.json({ workers });
    } catch (err) {
      next(err);
    }
  });

  // --- Settings ---

  router.get('/settings/matching', requireDb, requireAuth, requireVerified, async (_req, res: Response, next) => {
    try {
      const settings = await getMatchingSettings();
      res.json({ settings });
    } catch (err) {
      next(err);
    }
  });

  // --- Jobs & Matching ---

  router.get('/jobs/open', requireDb, requireAuth, requireVerified, async (_req, res: Response, next) => {
    try {
      const jobs = await JobModel.find({ status: { $in: ['open', 'matched', 'confirmed'] } })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      res.json({ jobs });
    } catch (err) {
      next(err);
    }
  });

  router.get('/jobs/mine', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const jobs = await JobModel.find({ employerId: req.authUser!.uid })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      res.json({ jobs });
    } catch (err) {
      next(err);
    }
  });

  router.post('/jobs', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const title = asString(req.body?.title);
      const description = asString(req.body?.description).slice(0, 1000);
      const businessType = asString(req.body?.businessType, authUser.businessType || '');
      const requiredSkills = asStringArray(req.body?.requiredSkills, 15);
      const workersNeeded = Math.max(1, Math.min(50, Math.round(asNumber(req.body?.workersNeeded, 1))));
      const payPerDay = Math.max(100, asNumber(req.body?.payPerDay, 0));
      const dateStr = asString(req.body?.dateStr);
      const startTime = asString(req.body?.startTime, '08:00');
      const endTime = asString(req.body?.endTime, '17:00');
      const minExperienceYears = Math.max(0, Math.min(30, asNumber(req.body?.minExperienceYears, 0)));
      const toolsRequired = asBoolean(req.body?.toolsRequired, false);
      const areaName = asString(req.body?.areaName);
      const addressNote = asString(req.body?.addressNote).slice(0, 280);
      const lat = asNumber(req.body?.lat, 6.3249);
      const lng = asNumber(req.body?.lng, 8.1137);

      if (title.length < 3 || requiredSkills.length === 0 || !dateStr || !areaName) {
        res.status(400).json({ error: 'Job title, required skills, date, and location are required.' });
        return;
      }

      const jobId = makeDocId('job');
      const createdJob = await JobModel.create({
        id: jobId,
        employerId: authUser.uid,
        employerName: authUser.name,
        businessType,
        title,
        description,
        requiredSkills,
        workersNeeded,
        confirmedCount: 0,
        payPerDay,
        dateStr,
        startTime,
        endTime,
        minExperienceYears,
        toolsRequired,
        areaName,
        addressNote,
        lat,
        lng,
        status: 'open',
        isSynthetic: false,
      });

      await logEvaluationEvent(authUser.uid, 'job_posted', { jobId, detail: title });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: authUser.name,
        actorRole: authUser.role,
        action: 'job_posted',
        jobId,
        metadata: { title, workersNeeded, payPerDay, requiredSkills },
      });

      const [workers, settings] = await Promise.all([
        WorkerProfileModel.find({ isActive: true }).limit(250).lean(),
        getMatchingSettings(),
      ]);

      const ranked = scoreAndRankWorkers(
        {
          id: jobId,
          title,
          requiredSkills,
          dateStr,
          startTime,
          endTime,
          minExperienceYears,
          toolsRequired,
          lat,
          lng,
        },
        workers as unknown as WorkerForMatching[],
        settings,
        { limitTopK: false },
      );

      if (ranked.length > 0) {
        await Promise.all(
          ranked.map(async (candidate) => {
            const matchId = `mat_${jobId}_${candidate.worker.userId}`;
            const scorePct = Math.round(candidate.score * 100);
            await MatchModel.create({
              id: matchId,
              jobId,
              jobTitle: title,
              employerId: authUser.uid,
              employerName: authUser.name,
              workerId: candidate.worker.userId,
              workerName: candidate.worker.displayName,
              payPerDay,
              dateStr,
              startTime,
              endTime,
              areaName,
              distanceKm: candidate.distanceKm,
              score: candidate.score,
              sSkill: candidate.sSkill,
              sAvail: candidate.sAvail,
              sDist: candidate.sDist,
              sReq: candidate.sReq,
              rank: candidate.rank,
              status: 'offered',
              actionHistory: [
                {
                  action: 'match_created',
                  actorId: authUser.uid,
                  actorName: authUser.name,
                  actorRole: authUser.role,
                  reason: `Matched at ${scorePct}% (Rank #${candidate.rank})`,
                  createdAt: new Date(),
                },
              ],
              isSynthetic: candidate.worker.isSynthetic,
            });

            if (!candidate.worker.isSynthetic) {
              await NotificationModel.create({
                id: makeDocId('ntf'),
                userId: candidate.worker.userId,
                senderId: authUser.uid,
                title: `New offer: ${title}`,
                message: `${areaName} (${candidate.distanceKm} km) · ₦${payPerDay.toLocaleString()}/day · Match ${scorePct}%`,
                type: 'offer',
                relatedJobId: jobId,
                read: false,
              });
            }
          }),
        );

        createdJob.status = 'matched';
        await createdJob.save();
        await logEvaluationEvent(authUser.uid, 'offer_sent', {
          jobId,
          detail: `${ranked.length} qualified offers`,
        });
        await recordUserAction({
          actorUid: authUser.uid,
          actorName: authUser.name,
          actorRole: authUser.role,
          action: 'offers_dispatched',
          jobId,
          metadata: { qualifiedWorkersCount: ranked.length },
        });
      }

      res.status(201).json({ jobId, matchesCreated: ranked.length });
    } catch (err) {
      next(err);
    }
  });

  router.post('/jobs/:id/sync-matches', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const job = await JobModel.findOne({ id: req.params.id });
      if (!job) {
        res.status(404).json({ error: 'Job not found.' });
        return;
      }
      if (job.employerId !== authUser.uid && !isAdminUser(authUser)) {
        res.status(403).json({ error: 'You do not have permission to sync matches for this job.' });
        return;
      }

      const [existingMatches, workers, settings] = await Promise.all([
        MatchModel.find({ jobId: job.id }).lean(),
        WorkerProfileModel.find({ isActive: true }).limit(250).lean(),
        getMatchingSettings(),
      ]);

      const existingIds = new Set(existingMatches.map((m) => String(m.workerId)));
      const ranked = scoreAndRankWorkers(
        {
          id: job.id,
          title: job.title,
          requiredSkills: job.requiredSkills,
          dateStr: job.dateStr,
          startTime: job.startTime,
          endTime: job.endTime,
          minExperienceYears: job.minExperienceYears,
          toolsRequired: job.toolsRequired,
          lat: job.lat,
          lng: job.lng,
        },
        workers as unknown as WorkerForMatching[],
        settings,
        { limitTopK: false },
      ).filter((c) => !existingIds.has(c.worker.userId));

      if (ranked.length === 0) {
        res.json({ added: 0 });
        return;
      }

      await Promise.all(
        ranked.map(async (candidate) => {
          const matchId = `mat_${job.id}_${candidate.worker.userId}`;
          const scorePct = Math.round(candidate.score * 100);
          await MatchModel.create({
            id: matchId,
            jobId: job.id,
            jobTitle: job.title,
            employerId: job.employerId,
            employerName: job.employerName,
            workerId: candidate.worker.userId,
            workerName: candidate.worker.displayName,
            payPerDay: job.payPerDay,
            dateStr: job.dateStr,
            startTime: job.startTime,
            endTime: job.endTime,
            areaName: job.areaName,
            distanceKm: candidate.distanceKm,
            score: candidate.score,
            sSkill: candidate.sSkill,
            sAvail: candidate.sAvail,
            sDist: candidate.sDist,
            sReq: candidate.sReq,
            rank: candidate.rank,
            status: 'offered',
            actionHistory: [
              {
                action: 'match_created',
                actorId: authUser.uid,
                actorName: authUser.name,
                actorRole: authUser.role,
                reason: `Synced at ${scorePct}% (Rank #${candidate.rank})`,
                createdAt: new Date(),
              },
            ],
            isSynthetic: candidate.worker.isSynthetic,
          });

          if (!candidate.worker.isSynthetic) {
            await NotificationModel.create({
              id: makeDocId('ntf'),
              userId: candidate.worker.userId,
              senderId: job.employerId,
              title: `New offer: ${job.title}`,
              message: `${job.areaName} (${candidate.distanceKm} km) · ₦${job.payPerDay.toLocaleString()}/day · Match ${scorePct}%`,
              type: 'offer',
              relatedJobId: job.id,
              read: false,
            });
          }
        }),
      );

      if (job.status === 'open') {
        job.status = 'matched';
        await job.save();
      }
      await logEvaluationEvent(authUser.uid, 'offer_sent', {
        jobId: job.id,
        detail: `${ranked.length} synced qualified offers`,
      });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: authUser.name,
        actorRole: authUser.role,
        action: 'matches_synced',
        jobId: job.id,
        metadata: { addedCount: ranked.length },
      });
      res.json({ added: ranked.length });
    } catch (err) {
      next(err);
    }
  });

  router.post('/jobs/:id/respond', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const decision = req.body?.decision === 'accepted' ? 'accepted' : req.body?.decision === 'declined' ? 'declined' : null;
      const reason = asString(req.body?.reason).slice(0, 300);
      if (!decision) {
        res.status(400).json({ error: 'Invalid decision.' });
        return;
      }
      if (decision === 'declined' && reason.length < 3) {
        res.status(400).json({
          error: 'Please state your reason for rejecting this job (at least 3 characters).',
        });
        return;
      }

      const job = await JobModel.findOne({ id: req.params.id }).lean();
      if (!job) {
        res.status(404).json({ error: 'Job not found.' });
        return;
      }

      const [workerProfile, settings] = await Promise.all([
        WorkerProfileModel.findOne({ userId: authUser.uid }).lean(),
        getMatchingSettings(),
      ]);

      const scored = scoreJobForWorker(
        {
          id: String(job.id),
          title: String(job.title),
          requiredSkills: job.requiredSkills as string[],
          dateStr: String(job.dateStr),
          startTime: String(job.startTime),
          endTime: String(job.endTime),
          minExperienceYears: Number(job.minExperienceYears || 0),
          toolsRequired: Boolean(job.toolsRequired),
          lat: Number(job.lat),
          lng: Number(job.lng),
        },
        (workerProfile as unknown as WorkerForMatching) || null,
        settings,
      );

      const workerName = workerProfile?.displayName ? String(workerProfile.displayName) : authUser.name || 'Worker';
      const matchId = `mat_${job.id}_${authUser.uid}`;
      const now = new Date();

      await MatchModel.findOneAndUpdate(
        { id: matchId },
        {
          $set: {
            jobId: job.id,
            jobTitle: job.title,
            employerId: job.employerId,
            employerName: job.employerName,
            workerId: authUser.uid,
            workerName,
            payPerDay: job.payPerDay,
            dateStr: job.dateStr,
            startTime: job.startTime,
            endTime: job.endTime,
            areaName: job.areaName,
            distanceKm: scored.distanceKm,
            score: scored.score,
            sSkill: scored.sSkill,
            sAvail: scored.sAvail,
            sDist: scored.sDist,
            sReq: scored.sReq,
            rank: 1,
            status: decision,
            ...(decision === 'declined'
              ? { rejectionReason: reason, rejectedBy: 'worker', rejectedAt: now }
              : { rejectionReason: '', rejectedBy: '', acceptedAt: now }),
            isSynthetic: false,
          },
          $push: {
            actionHistory: {
              action: decision === 'accepted' ? 'worker_accepted' : 'worker_declined',
              actorId: authUser.uid,
              actorName: workerName,
              actorRole: 'job-seeker',
              reason,
              createdAt: now,
            },
          },
        },
        { upsert: true, returnDocument: 'after' },
      );

      if (decision === 'accepted') {
        await NotificationModel.create({
          id: makeDocId('ntf'),
          userId: String(job.employerId),
          senderId: authUser.uid,
          title: `${workerName} accepted your job`,
          message: `${job.title} (${Math.round(scored.score * 100)}% match) · Tap My Jobs to accept or reject this worker.`,
          type: 'accepted',
          relatedJobId: String(job.id),
          read: false,
        });
      } else {
        await NotificationModel.create({
          id: makeDocId('ntf'),
          userId: String(job.employerId),
          senderId: authUser.uid,
          title: `${workerName} declined ${job.title}`,
          message: `Reason: ${reason}. Open My Jobs to select another qualified worker.`,
          type: 'rejected',
          relatedJobId: String(job.id),
          read: false,
        });
      }

      await logEvaluationEvent(
        authUser.uid,
        decision === 'accepted' ? 'offer_accepted' : 'offer_declined',
        { jobId: String(job.id), matchId, detail: reason || undefined, isSynthetic: false },
      );
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: workerName,
        actorRole: 'job-seeker',
        action: decision === 'accepted' ? 'worker_accepted_open_job' : 'worker_declined_open_job',
        jobId: String(job.id),
        matchId,
        targetUid: String(job.employerId),
        reason,
        metadata: { score: scored.score },
      });

      res.json({ ok: true, matchId });
    } catch (err) {
      next(err);
    }
  });

  router.post('/jobs/:id/complete', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const job = await JobModel.findOne({ id: req.params.id });
      if (!job) {
        res.status(404).json({ error: 'Job not found.' });
        return;
      }
      if (job.employerId !== authUser.uid) {
        res.status(403).json({ error: 'Only the employer can complete this job.' });
        return;
      }

      const activeMatches = await MatchModel.find({
        jobId: job.id,
        status: { $in: ['confirmed', 'in_progress'] },
      });

      if (activeMatches.length === 0) {
        res.status(400).json({
          error: 'Confirm completion is only active after an assigned worker clicks Done.',
        });
        return;
      }

      if (!activeMatches.every((m) => Boolean(m.workerDone))) {
        res.status(400).json({
          error: 'Confirm completion is only active after the worker clicks Done.',
        });
        return;
      }

      job.status = 'completed';
      await job.save();

      const now = new Date();
      await Promise.all(
        activeMatches.map(async (m) => {
          m.status = 'completed';
          m.completedAt = now;
          m.actionHistory.push({
            action: 'job_completed',
            actorId: authUser.uid,
            actorName: authUser.name,
            actorRole: authUser.role,
            reason: 'Employer confirmed completion',
            createdAt: now,
          });
          await m.save();
          if (!m.isSynthetic) {
            await NotificationModel.create({
              id: makeDocId('ntf'),
              userId: m.workerId,
              senderId: job.employerId,
              title: `Completed: ${job.title}`,
              message: `${job.employerName} confirmed job completion. You can now submit your rating.`,
              type: 'confirmed',
              relatedJobId: job.id,
              read: false,
            });
          }
        }),
      );

      await logEvaluationEvent(authUser.uid, 'job_completed', {
        jobId: job.id,
        isSynthetic: job.isSynthetic,
      });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: authUser.name,
        actorRole: authUser.role,
        action: 'job_completed',
        jobId: job.id,
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/jobs/:id/cancel', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const job = await JobModel.findOne({ id: req.params.id });
      if (!job) {
        res.status(404).json({ error: 'Job not found.' });
        return;
      }
      if (job.employerId !== authUser.uid) {
        res.status(403).json({ error: 'Only the employer can cancel this job.' });
        return;
      }

      job.status = 'cancelled';
      await job.save();

      const activeMatches = await MatchModel.find({
        jobId: job.id,
        status: { $in: ['offered', 'accepted', 'confirmed', 'in_progress'] },
      });

      const cancelReason = asString(req.body?.reason, 'Employer cancelled this job').slice(0, 280);
      const now = new Date();
      await Promise.all(
        activeMatches.map(async (m) => {
          m.status = 'expired';
          m.actionHistory.push({
            action: 'job_cancelled',
            actorId: authUser.uid,
            actorName: authUser.name,
            actorRole: authUser.role,
            reason: cancelReason,
            createdAt: now,
          });
          await m.save();
          if (!m.isSynthetic) {
            await NotificationModel.create({
              id: makeDocId('ntf'),
              userId: m.workerId,
              senderId: job.employerId,
              title: `Cancelled: ${job.title}`,
              message: `${job.employerName} cancelled this job (${cancelReason}).`,
              type: 'cancelled',
              relatedJobId: job.id,
              read: false,
            });
          }
        }),
      );

      await logEvaluationEvent(authUser.uid, 'job_cancelled', {
        jobId: job.id,
        detail: cancelReason,
        isSynthetic: job.isSynthetic,
      });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: authUser.name,
        actorRole: authUser.role,
        action: 'job_cancelled',
        jobId: job.id,
        reason: cancelReason,
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/jobs/:id/close', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const job = await JobModel.findOne({ id: req.params.id });
      if (!job) {
        res.status(404).json({ error: 'Job not found.' });
        return;
      }
      if (job.employerId !== authUser.uid) {
        res.status(403).json({ error: 'Only the employer can close this job.' });
        return;
      }

      job.status = 'closed';
      await job.save();
      await logEvaluationEvent(authUser.uid, 'job_closed', { jobId: job.id });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: authUser.name,
        actorRole: authUser.role,
        action: 'job_closed',
        jobId: job.id,
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // --- Matches ---

  router.get('/matches/worker', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const matches = await MatchModel.find({ workerId: req.authUser!.uid })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

      const approvedStatuses = new Set(['confirmed', 'in_progress', 'completed']);
      const approvedMatches = matches.filter((m) => approvedStatuses.has(String(m.status)));

      if (approvedMatches.length === 0) {
        res.json({ matches });
        return;
      }

      const employerIds = Array.from(new Set(approvedMatches.map((m) => String(m.employerId))));
      const jobIds = Array.from(new Set(approvedMatches.map((m) => String(m.jobId))));

      const [employers, jobs] = await Promise.all([
        UserModel.find({ uid: { $in: employerIds } }).select('uid phone').lean(),
        JobModel.find({ id: { $in: jobIds } }).select('id addressNote').lean(),
      ]);

      const phoneByEmployer = new Map<string, string>();
      for (const emp of employers) {
        const phone = typeof emp.phone === 'string' ? emp.phone.trim() : '';
        if (phone) phoneByEmployer.set(String(emp.uid), phone);
      }

      const addressByJob = new Map<string, string>();
      for (const job of jobs) {
        const note = typeof job.addressNote === 'string' ? job.addressNote.trim() : '';
        if (note) addressByJob.set(String(job.id), note);
      }

      const enrichedMatches = matches.map((m) => {
        if (!approvedStatuses.has(String(m.status))) return m;
        const employerPhone = phoneByEmployer.get(String(m.employerId)) || '';
        const addressNote = addressByJob.get(String(m.jobId)) || '';
        return {
          ...m,
          ...(employerPhone ? { employerPhone } : {}),
          ...(addressNote ? { addressNote } : {}),
        };
      });

      res.json({ matches: enrichedMatches });
    } catch (err) {
      next(err);
    }
  });

  router.get('/matches/employer', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const matches = await MatchModel.find({ employerId: req.authUser!.uid })
        .sort({ score: -1, createdAt: -1 })
        .limit(500)
        .lean();

      if (matches.length === 0) {
        res.json({ matches });
        return;
      }

      const workerIds = Array.from(new Set(matches.map((m) => String(m.workerId))));
      const workerProfiles = await WorkerProfileModel.find({ userId: { $in: workerIds } })
        .select('userId skills experienceYears hasOwnTools avgRating ratingCount verified areaName')
        .lean();

      const profileByWorkerId = new Map<string, (typeof workerProfiles)[number]>();
      for (const wp of workerProfiles) {
        profileByWorkerId.set(String(wp.userId), wp);
      }

      const enrichedMatches = matches.map((m) => {
        const wp = profileByWorkerId.get(String(m.workerId));
        if (!wp) return m;
        return {
          ...m,
          workerSkills: Array.isArray(wp.skills) ? wp.skills : [],
          workerExperienceYears: typeof wp.experienceYears === 'number' ? wp.experienceYears : 0,
          workerHasOwnTools: Boolean(wp.hasOwnTools),
          workerAvgRating: typeof wp.avgRating === 'number' ? wp.avgRating : 0,
          workerRatingCount: typeof wp.ratingCount === 'number' ? wp.ratingCount : 0,
          workerVerified: Boolean(wp.verified),
          workerAreaName: typeof wp.areaName === 'string' ? wp.areaName : '',
        };
      });

      res.json({ matches: enrichedMatches });
    } catch (err) {
      next(err);
    }
  });

  router.post('/matches/:id/respond', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const decision = req.body?.decision === 'accepted' ? 'accepted' : req.body?.decision === 'declined' ? 'declined' : null;
      const reason = asString(req.body?.reason).slice(0, 300);
      if (!decision) {
        res.status(400).json({ error: 'Invalid decision.' });
        return;
      }
      if (decision === 'declined' && reason.length < 3) {
        res.status(400).json({
          error: 'Please state your reason for rejecting this offer (at least 3 characters).',
        });
        return;
      }

      const match = await MatchModel.findOne({ id: req.params.id });
      if (!match) {
        res.status(404).json({ error: 'Offer not found.' });
        return;
      }
      if (match.workerId !== authUser.uid) {
        res.status(403).json({ error: 'You can only respond to your own offers.' });
        return;
      }

      const now = new Date();
      match.status = decision;
      if (decision === 'declined') {
        match.rejectionReason = reason;
        match.rejectedBy = 'worker';
        match.rejectedAt = now;
      } else {
        match.rejectionReason = '';
        match.rejectedBy = '';
        match.acceptedAt = now;
      }
      match.actionHistory.push({
        action: decision === 'accepted' ? 'worker_accepted' : 'worker_declined',
        actorId: authUser.uid,
        actorName: match.workerName || authUser.name,
        actorRole: 'job-seeker',
        reason,
        createdAt: now,
      });
      await match.save();

      await logEvaluationEvent(
        authUser.uid,
        decision === 'accepted' ? 'offer_accepted' : 'offer_declined',
        { jobId: match.jobId, matchId: match.id, detail: reason || undefined, isSynthetic: match.isSynthetic },
      );
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: match.workerName || authUser.name,
        actorRole: 'job-seeker',
        action: decision === 'accepted' ? 'worker_accepted_offer' : 'worker_declined_offer',
        jobId: match.jobId,
        matchId: match.id,
        targetUid: match.employerId,
        reason,
        isSynthetic: match.isSynthetic,
      });

      if (decision === 'accepted') {
        await NotificationModel.create({
          id: makeDocId('ntf'),
          userId: match.employerId,
          senderId: match.workerId,
          title: `${match.workerName} accepted your offer`,
          message: `${match.jobTitle} (${Math.round(match.score * 100)}% match) · Tap My Jobs to confirm ${match.workerName}.`,
          type: 'accepted',
          relatedJobId: match.jobId,
          read: false,
        });
      } else {
        await NotificationModel.create({
          id: makeDocId('ntf'),
          userId: match.employerId,
          senderId: match.workerId,
          title: `${match.workerName} declined ${match.jobTitle}`,
          message: `Reason: ${reason}. Open My Jobs to select another qualified worker.`,
          type: 'rejected',
          relatedJobId: match.jobId,
          read: false,
        });
      }

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/matches/:id/start', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const match = await MatchModel.findOne({ id: req.params.id });
      if (!match) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }
      if (match.workerId !== authUser.uid) {
        res.status(403).json({ error: 'Only the assigned worker can start this job.' });
        return;
      }

      const now = new Date();
      match.status = 'in_progress';
      match.startedAt = now;
      match.actionHistory.push({
        action: 'worker_started',
        actorId: authUser.uid,
        actorName: match.workerName || authUser.name,
        actorRole: 'job-seeker',
        reason: 'Arrived on site and started job',
        createdAt: now,
      });
      await match.save();

      await NotificationModel.create({
        id: makeDocId('ntf'),
        userId: match.employerId,
        senderId: match.workerId,
        title: `Work started: ${match.jobTitle}`,
        message: `${match.workerName} has arrived on site and started the job.`,
        type: 'started',
        relatedJobId: match.jobId,
        read: false,
      });

      await logEvaluationEvent(authUser.uid, 'job_started', {
        jobId: match.jobId,
        matchId: match.id,
        isSynthetic: match.isSynthetic,
      });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: match.workerName || authUser.name,
        actorRole: 'job-seeker',
        action: 'worker_started_job',
        jobId: match.jobId,
        matchId: match.id,
        targetUid: match.employerId,
        isSynthetic: match.isSynthetic,
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/matches/:id/done', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const match = await MatchModel.findOne({ id: req.params.id });
      if (!match) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }
      if (match.workerId !== authUser.uid) {
        res.status(403).json({ error: 'Only the assigned worker can mark this job done.' });
        return;
      }
      if (match.status !== 'confirmed' && match.status !== 'in_progress') {
        res.status(400).json({
          error: 'You can only mark an active or confirmed job as done.',
        });
        return;
      }
      if (match.workerDone) {
        res.json({ ok: true, alreadyDone: true });
        return;
      }

      const now = new Date();
      if (match.status === 'confirmed') {
        match.status = 'in_progress';
        match.startedAt = match.startedAt || now;
      }
      match.workerDone = true;
      match.workerDoneAt = now;
      match.actionHistory.push({
        action: 'worker_done',
        actorId: authUser.uid,
        actorName: match.workerName || authUser.name,
        actorRole: 'job-seeker',
        reason: 'Worker marked job as done',
        createdAt: now,
      });
      await match.save();

      if (!match.isSynthetic) {
        await NotificationModel.create({
          id: makeDocId('ntf'),
          userId: match.employerId,
          senderId: match.workerId,
          title: `Work marked done: ${match.jobTitle}`,
          message: `${match.workerName} clicked Done on this job. You can now confirm job completion.`,
          type: 'started',
          relatedJobId: match.jobId,
          read: false,
        });
      }

      await recordUserAction({
        actorUid: authUser.uid,
        actorName: match.workerName || authUser.name,
        actorRole: 'job-seeker',
        action: 'worker_marked_done',
        jobId: match.jobId,
        matchId: match.id,
        targetUid: match.employerId,
        isSynthetic: match.isSynthetic,
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/matches/:id/confirm', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const match = await MatchModel.findOne({ id: req.params.id });
      if (!match) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }
      if (match.employerId !== authUser.uid) {
        res.status(403).json({ error: 'Only the employer can confirm this worker.' });
        return;
      }
      if (match.status === 'declined') {
        res.status(400).json({
          error: 'This worker declined the offer. Please approve another qualified worker from the list.',
        });
        return;
      }

      const job = await JobModel.findOne({ id: match.jobId });
      if (!job) {
        res.status(404).json({ error: 'Associated job not found.' });
        return;
      }

      if (match.status !== 'confirmed' && match.status !== 'in_progress' && match.status !== 'completed') {
        const now = new Date();
        match.status = 'confirmed';
        match.confirmedAt = now;
        match.rejectionReason = '';
        match.rejectedBy = '';
        match.actionHistory.push({
          action: 'employer_confirmed',
          actorId: authUser.uid,
          actorName: authUser.name,
          actorRole: 'employer',
          reason: `Approved at ${Math.round(match.score * 100)}% match (Rank #${match.rank})`,
          createdAt: now,
        });
        await match.save();
        job.confirmedCount = (job.confirmedCount || 0) + 1;
        if (job.confirmedCount >= job.workersNeeded) {
          job.status = 'confirmed';
        }
        await job.save();
      }

      const employerDoc = await UserModel.findOne({ uid: job.employerId }).select('phone').lean();
      const employerPhone =
        (typeof employerDoc?.phone === 'string' ? employerDoc.phone.trim() : '') ||
        (authUser.phone || '').trim();

      if (!match.isSynthetic) {
        await NotificationModel.create({
          id: makeDocId('ntf'),
          userId: match.workerId,
          senderId: job.employerId,
          title: `Accepted: ${job.title}`,
          message: `Report to ${job.areaName}${job.addressNote ? ` (${job.addressNote})` : ''} on ${job.dateStr} at ${job.startTime}${employerPhone ? `. Call employer on ${employerPhone} for site directions` : ''}, then tap Start job.`,
          type: 'confirmed',
          relatedJobId: job.id,
          read: false,
        });
      }

      await logEvaluationEvent(authUser.uid, 'worker_confirmed', {
        jobId: job.id,
        matchId: match.id,
        isSynthetic: match.isSynthetic,
      });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: authUser.name,
        actorRole: 'employer',
        action: 'employer_confirmed_worker',
        jobId: job.id,
        matchId: match.id,
        targetUid: match.workerId,
        metadata: { score: match.score, rank: match.rank },
        isSynthetic: match.isSynthetic,
      });
      res.json({ ok: true, ...(employerPhone ? { employerPhone } : {}) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/matches/:id/reject', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const reason = asString(req.body?.reason).slice(0, 300);
      if (reason.length < 3) {
        res.status(400).json({
          error: 'Please state your reason for rejecting this worker (at least 3 characters).',
        });
        return;
      }

      const match = await MatchModel.findOne({ id: req.params.id });
      if (!match) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }
      if (match.employerId !== authUser.uid) {
        res.status(403).json({ error: 'Only the employer can reject this worker.' });
        return;
      }

      const job = await JobModel.findOne({ id: match.jobId }).lean();
      const now = new Date();
      match.status = 'rejected';
      match.rejectionReason = reason;
      match.rejectedBy = 'employer';
      match.rejectedAt = now;
      match.actionHistory.push({
        action: 'employer_rejected',
        actorId: authUser.uid,
        actorName: authUser.name,
        actorRole: 'employer',
        reason,
        createdAt: now,
      });
      await match.save();

      if (!match.isSynthetic && job) {
        await NotificationModel.create({
          id: makeDocId('ntf'),
          userId: match.workerId,
          senderId: String(job.employerId),
          title: `Update on ${job.title}`,
          message: `${job.employerName} did not select you for this shift. Reason: ${reason}`,
          type: 'rejected',
          relatedJobId: String(job.id),
          read: false,
        });
      }

      await logEvaluationEvent(authUser.uid, 'worker_rejected', {
        jobId: match.jobId,
        matchId: match.id,
        detail: reason,
        isSynthetic: match.isSynthetic,
      });
      await recordUserAction({
        actorUid: authUser.uid,
        actorName: authUser.name,
        actorRole: 'employer',
        action: 'employer_rejected_worker',
        jobId: match.jobId,
        matchId: match.id,
        targetUid: match.workerId,
        reason,
        isSynthetic: match.isSynthetic,
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/matches/:id/rate', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const stars = Math.round(asNumber(req.body?.stars, 0));
      const review = asString(req.body?.review).slice(0, 280);
      if (stars < 1 || stars > 5) {
        res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
        return;
      }

      const match = await MatchModel.findOne({ id: req.params.id });
      if (!match) {
        res.status(404).json({ error: 'Match not found.' });
        return;
      }

      const now = new Date();
      if (match.employerId === authUser.uid) {
        match.workerRating = stars;
        match.workerReview = review;
        match.actionHistory.push({
          action: 'employer_rated_worker',
          actorId: authUser.uid,
          actorName: authUser.name,
          actorRole: 'employer',
          reason: `${stars}/5${review ? ` — ${review}` : ''}`,
          createdAt: now,
        });
        await match.save();

        const worker = await WorkerProfileModel.findOne({ userId: match.workerId });
        if (worker) {
          const prevCount = worker.ratingCount || 0;
          const prevAvg = worker.avgRating || 0;
          const nextCount = prevCount + 1;
          const nextAvg = Math.round(((prevAvg * prevCount + stars) / nextCount) * 100) / 100;
          worker.avgRating = nextAvg;
          worker.ratingCount = nextCount;
          await worker.save();
        }
        await recordUserAction({
          actorUid: authUser.uid,
          actorName: authUser.name,
          actorRole: 'employer',
          action: 'employer_rated_worker',
          jobId: match.jobId,
          matchId: match.id,
          targetUid: match.workerId,
          reason: review,
          metadata: { stars },
        });
      } else if (match.workerId === authUser.uid) {
        match.employerRating = stars;
        match.employerReview = review;
        match.actionHistory.push({
          action: 'worker_rated_employer',
          actorId: authUser.uid,
          actorName: match.workerName || authUser.name,
          actorRole: 'job-seeker',
          reason: `${stars}/5${review ? ` — ${review}` : ''}`,
          createdAt: now,
        });
        await match.save();
        await recordUserAction({
          actorUid: authUser.uid,
          actorName: match.workerName || authUser.name,
          actorRole: 'job-seeker',
          action: 'worker_rated_employer',
          jobId: match.jobId,
          matchId: match.id,
          targetUid: match.employerId,
          reason: review,
          metadata: { stars },
        });
      } else {
        res.status(403).json({ error: 'You are not part of this match.' });
        return;
      }

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // --- Notifications & Surveys ---

  router.get('/notifications', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const notifications = await NotificationModel.find({ userId: req.authUser!.uid })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
      res.json({ notifications });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/notifications/:id/read', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const notif = await NotificationModel.findOne({ id: req.params.id });
      if (!notif) {
        res.status(404).json({ error: 'Notification not found.' });
        return;
      }
      if (notif.userId !== req.authUser!.uid) {
        res.status(403).json({ error: 'Forbidden.' });
        return;
      }
      notif.read = true;
      await notif.save();
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/surveys', requireDb, requireAuth, requireVerified, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const jobId = asString(req.body?.jobId);
      const easyToUse = Math.max(1, Math.min(5, Math.round(asNumber(req.body?.easyToUse, 5))));
      const foundWorkFaster = Math.max(1, Math.min(5, Math.round(asNumber(req.body?.foundWorkFaster, 5))));
      const trustPlatform = Math.max(1, Math.min(5, Math.round(asNumber(req.body?.trustPlatform, 5))));
      const comment = asString(req.body?.comment).slice(0, 280);

      if (!jobId) {
        res.status(400).json({ error: 'Job ID is required.' });
        return;
      }

      await SurveyResponseModel.create({
        id: makeDocId('srv'),
        actorUid: authUser.uid,
        pseudoUserId: makePseudoId(authUser.uid),
        jobId,
        easyToUse,
        foundWorkFaster,
        trustPlatform,
        ...(comment ? { comment } : {}),
      });
      await logEvaluationEvent(authUser.uid, 'survey_submitted', { jobId });
      res.status(201).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // --- Admin Endpoints ---

  router.get('/admin/dashboard', requireDb, requireAuth, requireVerified, requireAdmin, async (_req, res: Response, next) => {
    try {
      const [users, jobs, matches, events, surveys, auditLogs] = await Promise.all([
        UserModel.find().limit(100).lean(),
        JobModel.find().sort({ createdAt: -1 }).limit(100).lean(),
        MatchModel.find().sort({ createdAt: -1 }).limit(100).lean(),
        EvaluationEventModel.find().sort({ createdAt: -1 }).limit(200).lean(),
        SurveyResponseModel.find().sort({ createdAt: -1 }).limit(100).lean(),
        AuditLogModel.find().sort({ createdAt: -1 }).limit(50).lean(),
      ]);

      res.json({
        users: users.map((u) => toUserAccountDto(u as Record<string, unknown>)),
        jobs,
        matches,
        events,
        surveys,
        auditLogs,
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/admin/settings', requireDb, requireAuth, requireVerified, requireAdmin, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const alpha = asNumber(req.body?.alpha, DEFAULT_MATCHING_SETTINGS.alpha);
      const beta = asNumber(req.body?.beta, DEFAULT_MATCHING_SETTINGS.beta);
      const gamma = asNumber(req.body?.gamma, DEFAULT_MATCHING_SETTINGS.gamma);
      const delta = asNumber(req.body?.delta, DEFAULT_MATCHING_SETTINGS.delta);
      const radiusKm = Math.max(1, Math.min(100, asNumber(req.body?.radiusKm, DEFAULT_MATCHING_SETTINGS.radiusKm)));
      const topK = Math.max(1, Math.min(25, Math.round(asNumber(req.body?.topK, DEFAULT_MATCHING_SETTINGS.topK))));

      const sum = alpha + beta + gamma + delta;
      if (sum < 0.99 || sum > 1.01) {
        res.status(400).json({ error: `Weights must sum to 1.00 (currently ${sum.toFixed(2)}).` });
        return;
      }

      await SettingsModel.findOneAndUpdate(
        { key: 'matching' },
        { $set: { key: 'matching', alpha, beta, gamma, delta, radiusKm, topK } },
        { upsert: true },
      );

      await AuditLogModel.create({
        id: makeDocId('aud'),
        adminId: authUser.uid,
        adminEmail: authUser.email,
        action: 'update_matching_weights',
        targetType: 'settings',
        targetId: 'matching',
        reason: `a=${alpha}, b=${beta}, g=${gamma}, d=${delta}, r=${radiusKm}, k=${topK}`,
      });

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/admin/users/:uid/verify', requireDb, requireAuth, requireVerified, requireAdmin, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const targetUid = asString(req.params.uid);
      const decision = req.body?.decision === 'verified' ? 'verified' : req.body?.decision === 'rejected' ? 'rejected' : null;
      const reason = asString(req.body?.reason).slice(0, 280);

      if (!decision || !targetUid) {
        res.status(400).json({ error: 'Valid user ID and verification decision required.' });
        return;
      }

      const targetUser = await UserModel.findOne({ uid: targetUid });
      if (!targetUser) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      targetUser.verificationStatus = decision;
      if (reason) targetUser.rejectionReason = reason;
      await targetUser.save();

      await WorkerProfileModel.updateOne(
        { userId: targetUid },
        { $set: { verified: decision === 'verified' } },
      );

      await AuditLogModel.create({
        id: makeDocId('aud'),
        adminId: authUser.uid,
        adminEmail: authUser.email,
        action: decision === 'verified' ? 'approve_verification' : 'reject_verification',
        targetType: 'user',
        targetId: targetUid,
        ...(reason ? { reason } : {}),
      });

      await NotificationModel.create({
        id: makeDocId('ntf'),
        userId: targetUid,
        senderId: authUser.uid,
        title: decision === 'verified' ? 'Identity verified' : 'Verification needs update',
        message:
          decision === 'verified'
            ? 'Your iJobConnect verified badge is now active.'
            : reason || 'Please update your verification note and resubmit.',
        type: 'verification',
        read: false,
      });

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/admin/users/:uid/activate', requireDb, requireAuth, requireVerified, requireAdmin, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const targetUid = asString(req.params.uid);
      if (!targetUid) {
        res.status(400).json({ error: 'Valid user ID is required.' });
        return;
      }

      const targetUser = await UserModel.findOne({ uid: targetUid });
      if (!targetUser) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      targetUser.emailVerified = true;
      targetUser.activationTokenHash = undefined;
      targetUser.activationTokenExpiresAt = undefined;
      await targetUser.save();

      await AuditLogModel.create({
        id: makeDocId('aud'),
        adminId: authUser.uid,
        adminEmail: authUser.email,
        action: 'activate_account',
        targetType: 'user',
        targetId: targetUid,
      });

      await NotificationModel.create({
        id: makeDocId('ntf'),
        userId: targetUid,
        senderId: authUser.uid,
        title: 'Account activated',
        message: 'An administrator has activated your iJobConnect account. You can now sign in and use all features.',
        type: 'verification',
        read: false,
      });

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/admin/users/:uid/suspend', requireDb, requireAuth, requireVerified, requireAdmin, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const targetUid = asString(req.params.uid);
      const suspended = Boolean(req.body?.suspended);
      const reason = asString(req.body?.reason).slice(0, 280);

      if (!targetUid) {
        res.status(400).json({ error: 'Valid user ID is required.' });
        return;
      }

      if (suspended && !reason) {
        res.status(400).json({ error: 'Please provide a reason for suspending this user.' });
        return;
      }

      const targetUser = await UserModel.findOne({ uid: targetUid });
      if (!targetUser) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      if (
        suspended &&
        (targetUser.uid === authUser.uid ||
          String(targetUser.email || '').toLowerCase() === authUser.email.toLowerCase())
      ) {
        res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
        return;
      }

      targetUser.suspended = suspended;
      targetUser.suspendedReason = suspended ? reason : '';
      targetUser.suspendedAt = suspended ? new Date() : undefined;
      targetUser.suspendedBy = suspended ? authUser.email : '';
      await targetUser.save();

      await WorkerProfileModel.updateOne(
        { userId: targetUid },
        { $set: { isActive: !suspended } },
      );

      await AuditLogModel.create({
        id: makeDocId('aud'),
        adminId: authUser.uid,
        adminEmail: authUser.email,
        action: suspended ? 'suspend_user' : 'reinstate_user',
        targetType: 'user',
        targetId: targetUid,
        ...(reason ? { reason } : {}),
      });

      await NotificationModel.create({
        id: makeDocId('ntf'),
        userId: targetUid,
        senderId: authUser.uid,
        title: suspended ? 'Account suspended' : 'Account reinstated',
        message: suspended
          ? `Your account was suspended: ${reason}`
          : 'Your iJobConnect account access has been restored.',
        type: 'system',
        read: false,
      });

      res.json({
        ok: true,
        account: toUserAccountDto(targetUser.toJSON() as Record<string, unknown>),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/admin/jobs/:id/moderate', requireDb, requireAuth, requireVerified, requireAdmin, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const jobId = asString(req.params.id);
      const action = req.body?.action;
      const reason = asString(req.body?.reason, `Admin ${String(action)}`).slice(0, 280);

      if (action !== 'flag' && action !== 'restore' && action !== 'delete') {
        res.status(400).json({ error: 'Invalid moderation action.' });
        return;
      }

      if (action === 'delete') {
        await JobModel.deleteOne({ id: jobId });
      } else {
        await JobModel.updateOne(
          { id: jobId },
          {
            $set: {
              status: action === 'flag' ? 'flagged' : 'open',
              flaggedReason: action === 'flag' ? reason : '',
            },
          },
        );
      }

      await AuditLogModel.create({
        id: makeDocId('aud'),
        adminId: authUser.uid,
        adminEmail: authUser.email,
        action: `job_${action}`,
        targetType: 'job',
        targetId: jobId,
        reason,
      });

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/admin/seed', requireDb, requireAuth, requireVerified, requireAdmin, async (req: AuthedRequest, res: Response, next) => {
    try {
      const authUser = req.authUser!;
      const syntheticWorkers = [
        {
          userId: 'syn_worker_chinedu',
          displayName: 'Chinedu A.',
          skills: ['bricklaying', 'block_work', 'concrete_mixing'],
          experienceYears: 6,
          hasOwnTools: true,
          travelRadiusKm: 15,
          areaName: 'Allen Avenue, Ikeja, Lagos',
          lat: 6.6018,
          lng: 3.3515,
          availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          workStartTime: '07:00',
          workEndTime: '17:00',
          verified: true,
          avgRating: 4.8,
          ratingCount: 14,
          isActive: true,
          isSynthetic: true,
        },
        {
          userId: 'syn_worker_ngozi',
          displayName: 'Ngozi M.',
          skills: ['painting', 'screeding', 'cleaning'],
          experienceYears: 4,
          hasOwnTools: true,
          travelRadiusKm: 15,
          areaName: 'Wuse II, Abuja, FCT Abuja',
          lat: 9.0765,
          lng: 7.4798,
          availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          workStartTime: '07:30',
          workEndTime: '17:30',
          verified: true,
          avgRating: 4.7,
          ratingCount: 9,
          isActive: true,
          isSynthetic: true,
        },
        {
          userId: 'syn_worker_emeka',
          displayName: 'Emeka O.',
          skills: ['tiling', 'bricklaying', 'block_work'],
          experienceYears: 5,
          hasOwnTools: true,
          travelRadiusKm: 15,
          areaName: 'GRA Phase 2, Port Harcourt, Rivers',
          lat: 4.8156,
          lng: 7.0498,
          availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          workStartTime: '07:00',
          workEndTime: '18:00',
          verified: true,
          avgRating: 4.9,
          ratingCount: 19,
          isActive: true,
          isSynthetic: true,
        },
        {
          userId: 'syn_worker_ifeanyi',
          displayName: 'Ifeanyi N.',
          skills: ['plumbing', 'electrical'],
          experienceYears: 7,
          hasOwnTools: true,
          travelRadiusKm: 15,
          areaName: 'New Haven, Enugu, Enugu',
          lat: 6.4584,
          lng: 7.5464,
          availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          workStartTime: '07:00',
          workEndTime: '18:00',
          verified: true,
          avgRating: 4.6,
          ratingCount: 11,
          isActive: true,
          isSynthetic: true,
        },
        {
          userId: 'syn_worker_blessing',
          displayName: 'Amina S.',
          skills: ['cleaning', 'loading'],
          experienceYears: 2,
          hasOwnTools: false,
          travelRadiusKm: 12,
          areaName: 'Sabon Gari, Kano, Kano',
          lat: 12.0022,
          lng: 8.5919,
          availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          workStartTime: '08:00',
          workEndTime: '17:00',
          verified: false,
          avgRating: 4.5,
          ratingCount: 5,
          isActive: true,
          isSynthetic: true,
        },
        {
          userId: 'syn_worker_sunday',
          displayName: 'Sunday K.',
          skills: ['carpentry', 'roofing_formwork'],
          experienceYears: 8,
          hasOwnTools: true,
          travelRadiusKm: 20,
          areaName: 'Presco, Abakaliki, Ebonyi',
          lat: 6.3249,
          lng: 8.1137,
          availabilityDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
          workStartTime: '07:00',
          workEndTime: '17:00',
          verified: true,
          avgRating: 4.9,
          ratingCount: 22,
          isActive: true,
          isSynthetic: true,
        },
      ];

      await Promise.all(
        syntheticWorkers.map((w) =>
          WorkerProfileModel.findOneAndUpdate(
            { userId: w.userId },
            { $set: w },
            { upsert: true },
          ),
        ),
      );

      await AuditLogModel.create({
        id: makeDocId('aud'),
        adminId: authUser.uid,
        adminEmail: authUser.email,
        action: 'seed_synthetic_workers',
        targetType: 'seed',
        targetId: 'nigeria_sample',
        reason: `Seeded ${syntheticWorkers.length} synthetic sample workers across Nigeria`,
      });

      res.json({ count: syntheticWorkers.length });
    } catch (err) {
      next(err);
    }
  });

  router.post('/admin/assets/sync', requireDb, requireAuth, requireVerified, requireAdmin, async (req: AuthedRequest, res: Response, next) => {
    try {
      if (!isCloudinaryConfigured()) {
        res.status(400).json({
          error:
            'Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.',
        });
        return;
      }

      const authUser = req.authUser!;
      const overwrite = asBoolean(req.body?.overwrite, true);
      const result = await syncStaticAssetsToCloudinary(overwrite);

      await AuditLogModel.create({
        id: makeDocId('aud'),
        adminId: authUser.uid,
        adminEmail: authUser.email,
        action: 'sync_cloudinary_assets',
        targetType: 'settings',
        targetId: 'cloudinary_static',
        reason: `Synced ${Object.keys(result.urls).length} static assets (${result.uploaded} uploaded)`,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
