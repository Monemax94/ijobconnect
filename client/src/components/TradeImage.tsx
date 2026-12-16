import React, { useEffect, useState } from 'react';
import { Hammer } from 'lucide-react';
import heroImg from '../assets/images/nigeria_hero_site_1797324812797.jpg';
import workerPhoneImg from '../assets/images/nigeria_worker_phone_1797324812672.jpg';
import employerBriefingImg from '../assets/images/nigeria_employer_briefing_1797324816253.jpg';
import tradesTeamworkImg from '../assets/images/nigeria_trades_teamwork_1797324816815.jpg';
import verifiedArtisanImg from '../assets/images/nigeria_verified_artisan_1797324815143.jpg';
import cleanerLogisticsImg from '../assets/images/nigeria_cleaner_logistics_1797324815971.jpg';
import bricklayerImg from '../assets/images/trade_bricklayer_1797233978653.jpg';
import painterTilerImg from '../assets/images/trade_painter_tiler_1797233976323.jpg';
import electricianPlumberImg from '../assets/images/trade_electrician_plumber_1797233978717.jpg';
import carpenterImg from '../assets/images/trade_carpenter_1797233977344.jpg';
import cleanerLoaderImg from '../assets/images/trade_cleaner_loader_1797233980215.jpg';

export type StaticAssetKey =
  | 'hero'
  | 'bricklayer'
  | 'painterTiler'
  | 'electricianPlumber'
  | 'carpenter'
  | 'cleanerLoader'
  | 'workerPhone'
  | 'employerBriefing'
  | 'tradesTeamwork'
  | 'verifiedArtisan';

export const TRADE_IMAGES: Record<StaticAssetKey, string> = {
  hero: heroImg,
  bricklayer: bricklayerImg,
  painterTiler: tradesTeamworkImg || painterTilerImg,
  electricianPlumber: verifiedArtisanImg || electricianPlumberImg,
  carpenter: workerPhoneImg || carpenterImg,
  cleanerLoader: cleanerLogisticsImg || cleanerLoaderImg,
  workerPhone: workerPhoneImg,
  employerBriefing: employerBriefingImg,
  tradesTeamwork: tradesTeamworkImg,
  verifiedArtisan: verifiedArtisanImg,
};

const LOCAL_SRC_TO_KEY = new Map<string, StaticAssetKey>(
  (Object.entries(TRADE_IMAGES) as [StaticAssetKey, string][]).map(([k, v]) => [v, k]),
);

let cachedCloudinaryMap: Partial<Record<StaticAssetKey, string>> = {};
let fetchPromise: Promise<Partial<Record<StaticAssetKey, string>>> | null = null;
const listeners = new Set<() => void>();

export function setCloudinaryStaticAssetMap(nextMap: Partial<Record<StaticAssetKey, string>>): void {
  cachedCloudinaryMap = { ...nextMap };
  for (const notify of listeners) notify();
}

function loadCloudinaryStaticAssets(): Promise<Partial<Record<StaticAssetKey, string>>> {
  if (!fetchPromise) {
    fetchPromise = fetch('/api/assets/static')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { cloudinaryEnabled?: boolean; images?: Partial<Record<StaticAssetKey, string>> } | null) => {
        if (data?.cloudinaryEnabled && data.images) {
          cachedCloudinaryMap = data.images;
          for (const notify of listeners) notify();
        }
        return cachedCloudinaryMap;
      })
      .catch(() => cachedCloudinaryMap);
  }
  return fetchPromise;
}

export function getTradeImageForSkills(skillIds: string[]): { src: string; alt: string } {
  const first = (skillIds[0] ?? '').toLowerCase();
  if (
    [
      'bricklaying',
      'block_work',
      'concrete_mixing',
      'iron_bending',
      'scaffolding',
      'interlocking_paving',
      'borehole_digging',
      'demolition',
    ].includes(first)
  ) {
    return { src: TRADE_IMAGES.bricklayer, alt: 'Nigerian artisan performing masonry and construction work on site' };
  }
  if (
    ['painting', 'screeding', 'pop_ceiling', 'tiling', 'wallpaper_decor'].includes(first)
  ) {
    return { src: TRADE_IMAGES.painterTiler, alt: 'Nigerian painter and tiler finishing a sunlit interior' };
  }
  if (
    [
      'plumbing',
      'water_tank_pump',
      'septic_drainage',
      'electrical',
      'solar_inverter',
      'ac_fridge_repair',
      'generator_repair',
      'cctv_dstv',
      'phone_computer_repair',
    ].includes(first)
  ) {
    return {
      src: TRADE_IMAGES.electricianPlumber,
      alt: 'Verified Nigerian electrical, solar, or plumbing technician at work',
    };
  }
  if (
    [
      'carpentry',
      'roofing_formwork',
      'cabinet_making',
      'upholstery',
      'aluminum_glass',
      'welding',
      'burglar_proof',
      'tailoring',
      'fashion_alterations',
      'cobbler_shoe_repair',
    ].includes(first)
  ) {
    return { src: TRADE_IMAGES.carpenter, alt: 'Nigerian skilled craftsperson in workshop' };
  }
  return {
    src: TRADE_IMAGES.cleanerLoader,
    alt: 'Nigerian site support and service workers on shift',
  };
}

interface TradeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export const TradeImage: React.FC<TradeImageProps> = ({ src, alt, className = '' }) => {
  const [, setTick] = useState(0);
  const [cloudinaryFailed, setCloudinaryFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  useEffect(() => {
    const onUpdate = () => setTick((n) => n + 1);
    listeners.add(onUpdate);
    void loadCloudinaryStaticAssets();
    return () => {
      listeners.delete(onUpdate);
    };
  }, []);

  const assetKey = LOCAL_SRC_TO_KEY.get(src);
  const cloudinarySrc = assetKey ? cachedCloudinaryMap[assetKey] : undefined;
  const activeSrc = cloudinarySrc && !cloudinaryFailed ? cloudinarySrc : src;

  if (fallbackFailed) {
    return (
      <div
        className={`bg-gradient-to-br from-emerald-900 to-emerald-700 text-white flex items-center justify-center p-4 ${className}`}
      >
        <Hammer className="w-8 h-8 text-amber-300 opacity-80" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => {
        if (cloudinarySrc && !cloudinaryFailed) {
          setCloudinaryFailed(true);
        } else {
          setFallbackFailed(true);
        }
      }}
      className={className}
    />
  );
};
