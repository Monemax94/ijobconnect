import { v2 as cloudinary } from 'cloudinary';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type StaticAssetKey =
  | 'hero'
  | 'bricklayer'
  | 'painterTiler'
  | 'electricianPlumber'
  | 'carpenter'
  | 'cleanerLoader';

interface StaticAssetDef {
  key: StaticAssetKey;
  filename: string;
  publicId: string;
}

export const STATIC_ASSET_DEFS: StaticAssetDef[] = [
  { key: 'hero', filename: 'hero_abakaliki_trades_1797233976240.jpg', publicId: 'hero_trades' },
  { key: 'bricklayer', filename: 'trade_bricklayer_1797233978653.jpg', publicId: 'trade_bricklayer' },
  { key: 'painterTiler', filename: 'trade_painter_tiler_1797233976323.jpg', publicId: 'trade_painter_tiler' },
  {
    key: 'electricianPlumber',
    filename: 'trade_electrician_plumber_1797233978717.jpg',
    publicId: 'trade_electrician_plumber',
  },
  { key: 'carpenter', filename: 'trade_carpenter_1797233977344.jpg', publicId: 'trade_carpenter' },
  {
    key: 'cleanerLoader',
    filename: 'trade_cleaner_loader_1797233980215.jpg',
    publicId: 'trade_cleaner_loader',
  },
];

let cachedStaticUrls: Partial<Record<StaticAssetKey, string>> = {};
let configuredKey = '';

function getCloudinaryEnv() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';
  const folder = (process.env.CLOUDINARY_FOLDER?.trim() || 'ijobconnect').replace(/^\/+|\/+$/g, '');
  return { cloudName, apiKey, apiSecret, folder };
}

export function isCloudinaryConfigured(): boolean {
  const { cloudName, apiKey, apiSecret } = getCloudinaryEnv();
  if (!cloudName || !apiKey || !apiSecret) return false;
  if (
    cloudName.startsWith('MY_') ||
    apiKey.startsWith('MY_') ||
    apiSecret.startsWith('MY_')
  ) {
    return false;
  }
  return true;
}

function ensureConfigured(): { cloudName: string; folder: string } {
  const { cloudName, apiKey, apiSecret, folder } = getCloudinaryEnv();
  if (!isCloudinaryConfigured()) {
    throw new Error(
      'Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.',
    );
  }
  const nextKey = `${cloudName}:${apiKey}`;
  if (configuredKey !== nextKey) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configuredKey = nextKey;
  }
  return { cloudName, folder };
}

export function isAllowedPhotoUrl(val: unknown): { ok: boolean; value: string } {
  if (val === undefined || val === null || val === '') {
    return { ok: true, value: '' };
  }
  if (typeof val !== 'string') {
    return { ok: false, value: '' };
  }
  if (val.startsWith('data:image/')) {
    if (
      val.length <= 220000 &&
      /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(val)
    ) {
      return { ok: true, value: val };
    }
    return { ok: false, value: '' };
  }

  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' && parsed.hostname === 'res.cloudinary.com') {
      const { cloudName } = getCloudinaryEnv();
      if (cloudName && !parsed.pathname.startsWith(`/${cloudName}/`)) {
        return { ok: false, value: '' };
      }
      return { ok: true, value: val };
    }
  } catch {
    return { ok: false, value: '' };
  }

  return { ok: false, value: '' };
}

export async function uploadAvatarDataUrl(uid: string, dataUrl: string): Promise<string> {
  const { folder } = ensureConfigured();
  if (
    dataUrl.length > 2_500_000 ||
    !/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)
  ) {
    throw new Error('Unsupported or oversized profile image.');
  }

  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '_');
  const result = await cloudinary.uploader.upload(dataUrl, {
    folder: `${folder}/avatars`,
    public_id: `avatar_${safeUid}`,
    overwrite: true,
    invalidate: true,
    resource_type: 'image',
    transformation: [
      { width: 400, height: 400, crop: 'fill', gravity: 'face', quality: 'auto', fetch_format: 'auto' },
    ],
  });

  return result.secure_url;
}

export async function deleteAvatarFromCloudinary(uid: string): Promise<void> {
  if (!isCloudinaryConfigured()) return;
  const { folder } = ensureConfigured();
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '_');
  await cloudinary.uploader.destroy(`${folder}/avatars/avatar_${safeUid}`, {
    resource_type: 'image',
    invalidate: true,
  });
}

export async function syncStaticAssetsToCloudinary(
  overwrite = false,
): Promise<{
  uploaded: number;
  urls: Partial<Record<StaticAssetKey, string>>;
}> {
  const { folder } = ensureConfigured();
  const baseAssetsDir = path.resolve(__dirname, '../client/src/assets/images');
  const nextUrls: Partial<Record<StaticAssetKey, string>> = {};
  let uploaded = 0;

  for (const asset of STATIC_ASSET_DEFS) {
    const resolvedPath = path.resolve(baseAssetsDir, asset.filename);
    if (!resolvedPath.startsWith(baseAssetsDir + path.sep)) {
      continue;
    }
    if (!fs.existsSync(resolvedPath)) {
      continue;
    }

    const res = await cloudinary.uploader.upload(resolvedPath, {
      folder: `${folder}/static`,
      public_id: asset.publicId,
      overwrite,
      unique_filename: false,
      use_filename: false,
      resource_type: 'image',
    });

    // Build auto-optimized f_auto,q_auto delivery URL from returned secure_url
    const optimizedUrl = res.secure_url.includes('/upload/')
      ? res.secure_url.replace('/upload/', '/upload/f_auto,q_auto/')
      : res.secure_url;

    nextUrls[asset.key] = optimizedUrl;
    if (!(res as { existing?: boolean }).existing) {
      uploaded += 1;
    }
  }

  cachedStaticUrls = nextUrls;
  return { uploaded, urls: nextUrls };
}

export function getCachedStaticAssetManifest(): {
  cloudinaryEnabled: boolean;
  cloudName: string;
  folder: string;
  images: Partial<Record<StaticAssetKey, string>>;
} {
  const { cloudName, folder } = getCloudinaryEnv();
  const enabled = isCloudinaryConfigured();
  return {
    cloudinaryEnabled: enabled,
    cloudName: enabled ? cloudName : '',
    folder: enabled ? `${folder}/static` : '',
    images: enabled ? { ...cachedStaticUrls } : {},
  };
}
