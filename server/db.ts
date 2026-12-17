import dns from 'node:dns';
import mongoose from 'mongoose';

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/ijobconnect';

let lastDbError = '';
let lastReconnectAttemptAt = 0;
let listenersAttached = false;

export function getMongoUri(): string {
  const configured = process.env.MONGODB_URI?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_MONGODB_URI;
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

  const uri = getMongoUri();
  const isLocal = uri.includes('127.0.0.1') || uri.includes('localhost');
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
      lastDbError = err instanceof Error ? err.message : String(err);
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
        lastDbError = retryErr instanceof Error ? retryErr.message : String(retryErr);
      }
    } else {
      lastDbError = firstMsg;
    }

    console.warn(
      `[MongoDB] Not connected at startup (${lastDbError}). Start MongoDB locally and retry, or check MONGODB_URI.`,
    );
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
