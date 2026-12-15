import mongoose from 'mongoose';

const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/ijobconnect';

let lastDbError = '';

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
  mongoose.set('strictQuery', true);
  mongoose.set('bufferCommands', false);

  mongoose.connection.on('connected', () => {
    lastDbError = '';
  });

  mongoose.connection.on('error', (err) => {
    lastDbError = err instanceof Error ? err.message : String(err);
  });

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 1500,
    });
    lastDbError = '';
    console.log(`[MongoDB] Connected (${mongoose.connection.name})`);
    return true;
  } catch (err) {
    lastDbError = err instanceof Error ? err.message : String(err);
    console.warn(
      `[MongoDB] Not connected at startup (${lastDbError}). Start MongoDB locally and retry, or check MONGODB_URI.`,
    );
    return false;
  }
}
