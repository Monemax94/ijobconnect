import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isCloudinaryConfigured, syncStaticAssetsToCloudinary } from './cloudinary.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

async function main() {
  if (!isCloudinaryConfigured()) {
    console.error(
      'Cloudinary credentials missing. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env first.',
    );
    process.exit(1);
  }

  const overwrite = process.argv.includes('--overwrite');
  console.log(`Syncing static image assets to Cloudinary (overwrite=${overwrite})...`);
  const result = await syncStaticAssetsToCloudinary(overwrite);
  console.log(`Synced ${Object.keys(result.urls).length} assets (${result.uploaded} newly uploaded):`);
  for (const [key, url] of Object.entries(result.urls)) {
    console.log(`  - ${key}: ${url}`);
  }
}

main().catch((err) => {
  console.error('Failed to sync static assets to Cloudinary:', err);
  process.exit(1);
});
