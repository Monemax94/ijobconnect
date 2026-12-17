import dns from 'node:dns';
import mongoose from 'mongoose';

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/ijobconnect';

let lastDbError = '';
let lastReconnectAttemptAt = 0;
let listenersAttached = false;

function stripSurroundingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function encodeMongoPassword(rawPass: string): string {
  try {
    return encodeURIComponent(decodeURIComponent(rawPass));
  } catch {
    return encodeURIComponent(rawPass);
  }
}

function normalizeMongoUri(raw: string): { uri: string; validationError?: string } {
  const cleaned = stripSurroundingQuotes(raw);
  const schemeIdx = cleaned.indexOf('://');
  if (schemeIdx < 0) return { uri: cleaned };

  const scheme = cleaned.slice(0, schemeIdx + 3);
  const rest = cleaned.slice(schemeIdx + 3);
  const lastAt = rest.lastIndexOf('@');
  if (lastAt < 0) return { uri: cleaned };

  const creds = rest.slice(0, lastAt);
  const hostAndRest = rest.slice(lastAt + 1);
  const colonIdx = creds.indexOf(':');
  if (colonIdx < 0) return { uri: cleaned };

  const rawUser = creds.slice(0, colonIdx);
  const rawPass = creds.slice(colonIdx + 1);

  if (rawPass.includes('<') && rawPass.includes('>')) {
    return {
      uri: cleaned,
      validationError:
        'MONGODB_URI still contains placeholder brackets (<...>). Replace <db_password> with your actual MongoDB Atlas password.',
    };
  }

  let encodedUser = rawUser;
  try {
    encodedUser = encodeURIComponent(decodeURIComponent(rawUser));
  } catch {
    encodedUser = encodeURIComponent(rawUser);
  }
  const encodedPass = encodeMongoPassword(rawPass);

  return { uri: `${scheme}${encodedUser}:${encodedPass}@${hostAndRest}` };
}

function formatDbError(rawMsg: string, isAtlas: boolean): string {
  const lower = rawMsg.toLowerCase();
  if (lower.includes('bad auth') || lower.includes('authentication failed')) {
    return isAtlas
      ? 'MongoDB Atlas authentication failed (bad auth). Verify your Atlas Database Access username and password in MONGODB_URI.'
      : 'MongoDB authentication failed (bad auth). Check your username and password in MONGODB_URI.';
  }
  if (
    isAtlas &&
    (lower.includes('querysrv') ||
      lower.includes('enotfound') ||
      lower.includes('server selection timed out') ||
      lower.includes('etimedout') ||
      lower.includes('whitelist') ||
      lower.includes('ssl') ||
      lower.includes('tls'))
  ) {
    return `Could not reach MongoDB Atlas (${rawMsg}). Ensure 0.0.0.0/0 is allowed in MongoDB Atlas Network Access.`;
  }
  return rawMsg;
}

export function getMongoUri(): string {
  const configured = process.env.MONGODB_URI?.trim();
  if (!configured) return DEFAULT_MONGODB_URI;
  return normalizeMongoUri(configured).uri;
}

export function hasConfiguredMongoUri(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getLastDbError(): string {
  return lastDbError;
}

export async function connectMongo(): Promise<boolean> {
  if (mongoose.connection.readyState === 1) return true;
  if (mongoose.connection.readyState === 2) return true;

  const rawConfigured = process.env.MONGODB_URI?.trim() || '';
  const normalized = rawConfigured ? normalizeMongoUri(rawConfigured) : { uri: DEFAULT_MONGODB_URI };
  if (normalized.validationError) {
    lastDbError = normalized.validationError;
    console.warn(`[MongoDB] ${lastDbError}`);
    return false;
  }

  const uri = normalized.uri;
  const isLocal = uri.includes('127.0.0.1') || uri.includes('localhost');
  const isAtlas = uri.startsWith('mongodb+srv://') || uri.includes('.mongodb.net');
  const connectOptions: mongoose.ConnectOptions = {
    serverSelectionTimeoutMS: isLocal ? 1500 : 10000,
    family: 4,
  };

  mongoose.set('strictQuery', true);
  mongoose.set('bufferCommands', false);

  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('connected', () => {
      lastDbError = '';
    });

    mongoose.connection.on('error', (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      lastDbError = formatDbError(msg, isAtlas);
    });
  }

  try {
    await mongoose.connect(uri, connectOptions);
    lastDbError = '';
    console.log(`[MongoDB] Connected (${mongoose.connection.name})`);
    return true;
  } catch (err) {
    const firstMsg = err instanceof Error ? err.message : String(err);

    // Windows/ISP DNS resolvers sometimes refuse SRV lookups; retry once with public DNS
    if (
      uri.startsWith('mongodb+srv://') &&
      (firstMsg.includes('querySrv') || firstMsg.includes('ECONNREFUSED') || firstMsg.includes('ENOTFOUND'))
    ) {
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await mongoose.connect(uri, connectOptions);
        lastDbError = '';
        console.log(`[MongoDB] Connected (${mongoose.connection.name})`);
        return true;
      } catch (retryErr) {
        const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        lastDbError = formatDbError(retryMsg, isAtlas);
      }
    } else {
      lastDbError = formatDbError(firstMsg, isAtlas);
    }

    console.warn(`[MongoDB] Not connected at startup: ${lastDbError}`);
    return false;
  }
}

export async function ensureDbConnection(): Promise<boolean> {
  if (mongoose.connection.readyState === 1) return true;
  if (!process.env.MONGODB_URI?.trim()) return false;
  const now = Date.now();
  if (now - lastReconnectAttemptAt < 15000) {
    return isDbConnected();
  }
  lastReconnectAttemptAt = now;
  return connectMongo();
}
