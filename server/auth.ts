import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { ensureDbConnection, getLastDbError, hasConfiguredMongoUri, isDbConnected } from './db.ts';
import { UserModel } from './models.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || 'mondayodoh94@gmail.com').trim().toLowerCase();
}

export function isEmailVerificationRequired(): boolean {
  const autoActivate = process.env.AUTO_ACTIVATE_ACCOUNTS?.trim().toLowerCase();
  if (autoActivate === 'true' || autoActivate === '1' || autoActivate === 'yes') {
    return false;
  }
  const flag = process.env.REQUIRE_EMAIL_VERIFICATION?.trim().toLowerCase();
  if (flag === 'false' || flag === '0' || flag === 'no') {
    return false;
  }
  return true;
}

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `${salt}:${derivedKey.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });

  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function generateOpaqueToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(24).toString('hex');
  const hash = hashOpaqueToken(raw);
  return { raw, hash };
}

export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

interface TokenPayload {
  uid: string;
  email: string;
  iat: number;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signAuthToken(uid: string, email: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    uid,
    email: email.toLowerCase(),
    iat: now,
    exp: now + 60 * 60 * 24 * 7, // 7 days
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerB64}.${payloadB64}`;
  const sig = crypto.createHmac('sha256', getJwtSecret()).update(data).digest();
  return `${data}.${base64UrlEncode(sig)}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  const data = `${headerB64}.${payloadB64}`;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getJwtSecret()).update(data).digest(),
  );

  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const decoded = JSON.parse(base64UrlDecode(payloadB64)) as TokenPayload;
    if (!decoded.uid || !decoded.email || typeof decoded.exp !== 'number') return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export interface AuthedUserRecord {
  uid: string;
  name: string;
  email: string;
  emailVerified: boolean;
  hasOnboarded: boolean;
  role: 'job-seeker' | 'employer' | 'admin';
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  area: string;
  phone?: string;
  businessType?: string;
  address?: string;
  photoUrl?: string;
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

export interface AuthedRequest extends Request {
  authUser?: AuthedUserRecord;
}

export function isAdminUser(user: Pick<AuthedUserRecord, 'email' | 'role'>): boolean {
  return user.email.toLowerCase() === getAdminEmail() || user.role === 'admin';
}

export async function requireDb(_req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isDbConnected()) {
    await ensureDbConnection();
  }
  if (!isDbConnected()) {
    const dbErr = getLastDbError();
    const hasUri = hasConfiguredMongoUri();
    const message = hasUri
      ? dbErr || 'Unable to connect to the configured MONGODB_URI cluster. Verify credentials and Atlas Network Access (0.0.0.0/0).'
      : process.env.NODE_ENV === 'production'
        ? 'MONGODB_URI environment variable is not configured. Set it to your MongoDB Atlas connection string.'
        : 'MongoDB is not connected. Start your local MongoDB service (mongodb://127.0.0.1:27017/ijobconnect) or configure MONGODB_URI.';
    res.status(503).json({
      error: message,
      code: 'db/unavailable',
    });
    return;
  }
  next();
}

export async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.', code: 'auth/unauthorized' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired. Please sign in again.', code: 'auth/invalid-token' });
    return;
  }

  try {
    const userDoc = await UserModel.findOne({ uid: payload.uid }).lean();
    if (!userDoc) {
      res.status(401).json({ error: 'Account not found.', code: 'auth/user-not-found' });
      return;
    }

    if (userDoc.suspended) {
      const reason = userDoc.suspendedReason ? String(userDoc.suspendedReason).trim() : '';
      res.status(403).json({
        error: reason
          ? `Your account has been suspended: ${reason}`
          : 'Your account has been suspended for violating iJobConnect terms of service.',
        code: 'auth/account-suspended',
      });
      return;
    }

    req.authUser = {
      uid: String(userDoc.uid),
      name: String(userDoc.name),
      email: String(userDoc.email),
      emailVerified: Boolean(userDoc.emailVerified),
      hasOnboarded: Boolean(userDoc.hasOnboarded),
      role: (userDoc.role as 'job-seeker' | 'employer' | 'admin') || 'job-seeker',
      verificationStatus:
        (userDoc.verificationStatus as 'unverified' | 'pending' | 'verified' | 'rejected') ||
        'unverified',
      area: String(userDoc.area || ''),
      phone: userDoc.phone ? String(userDoc.phone) : '',
      businessType: userDoc.businessType ? String(userDoc.businessType) : '',
      address: userDoc.address ? String(userDoc.address) : '',
      photoUrl: userDoc.photoUrl ? String(userDoc.photoUrl) : '',
      verificationDocType: userDoc.verificationDocType ? String(userDoc.verificationDocType) : '',
      verificationDocNote: userDoc.verificationDocNote ? String(userDoc.verificationDocNote) : '',
      verificationDocUrl: userDoc.verificationDocUrl ? String(userDoc.verificationDocUrl) : '',
      verificationDocMimeType: userDoc.verificationDocMimeType
        ? String(userDoc.verificationDocMimeType)
        : '',
      verificationDocFilename: userDoc.verificationDocFilename
        ? String(userDoc.verificationDocFilename)
        : '',
      rejectionReason: userDoc.rejectionReason ? String(userDoc.rejectionReason) : '',
      consentAccepted: Boolean(userDoc.consentAccepted),
      consentVersion: userDoc.consentVersion ? String(userDoc.consentVersion) : 'NDPA-2023-v1',
      assistedByResearcher: Boolean(userDoc.assistedByResearcher),
      suspended: Boolean(userDoc.suspended),
      suspendedReason: userDoc.suspendedReason ? String(userDoc.suspendedReason) : '',
      suspendedAt: userDoc.suspendedAt,
      createdAt: userDoc.createdAt,
      updatedAt: userDoc.updatedAt,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireVerified(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.', code: 'auth/unauthorized' });
    return;
  }
  if (!req.authUser.emailVerified && isEmailVerificationRequired()) {
    res.status(403).json({
      error: 'Please activate your email address before continuing.',
      code: 'auth/email-not-verified',
    });
    return;
  }
  next();
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || !isAdminUser(req.authUser)) {
    res.status(403).json({
      error: 'Administrator privileges are required.',
      code: 'auth/forbidden',
    });
    return;
  }
  next();
}
