export type DayCode = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface MatchingSettingsInput {
  alpha: number;
  beta: number;
  gamma: number;
  delta: number;
  radiusKm: number;
  topK: number;
}

export interface WorkerForMatching {
  userId: string;
  displayName: string;
  skills: string[];
  experienceYears: number;
  hasOwnTools: boolean;
  travelRadiusKm: number;
  areaName: string;
  lat: number;
  lng: number;
  availabilityDays: string[];
  workStartTime: string;
  workEndTime: string;
  isActive: boolean;
  isSynthetic: boolean;
}

export interface JobForMatching {
  id: string;
  title: string;
  requiredSkills: string[];
  dateStr: string;
  startTime: string;
  endTime: string;
  minExperienceYears?: number;
  toolsRequired?: boolean;
  lat: number;
  lng: number;
}

export interface ScoredCandidate {
  worker: WorkerForMatching;
  distanceKm: number;
  score: number;
  sSkill: number;
  sAvail: number;
  sDist: number;
  sReq: number;
  rank: number;
}

export const DEFAULT_MATCHING_SETTINGS: MatchingSettingsInput = {
  alpha: 0.4,
  beta: 0.2,
  gamma: 0.3,
  delta: 0.1,
  radiusKm: 10,
  topK: 5,
};

export const SKILLS_TAXONOMY_IDS: string[] = [
  'bricklaying',
  'block_work',
  'concrete_mixing',
  'iron_bending',
  'scaffolding',
  'interlocking_paving',
  'borehole_digging',
  'demolition',
  'painting',
  'screeding',
  'pop_ceiling',
  'tiling',
  'wallpaper_decor',
  'carpentry',
  'roofing_formwork',
  'cabinet_making',
  'upholstery',
  'aluminum_glass',
  'plumbing',
  'water_tank_pump',
  'septic_drainage',
  'electrical',
  'solar_inverter',
  'ac_fridge_repair',
  'generator_repair',
  'cctv_dstv',
  'welding',
  'burglar_proof',
  'auto_mechanic',
  'auto_electrician',
  'panel_beating',
  'vulcanizer',
  'okada_keke_repair',
  'house_help',
  'cleaning',
  'laundry_ironing',
  'cooking_catering',
  'nanny_childcare',
  'elderly_care',
  'loading',
  'truck_moving',
  'dispatch_rider',
  'driver',
  'warehouse_helper',
  'gardening_landscaping',
  'farm_labour',
  'poultry_livestock',
  'tree_trimming',
  'tailoring',
  'fashion_alterations',
  'hair_braiding',
  'barbing',
  'cobbler_shoe_repair',
  'event_steward',
  'dishwashing_kitchen',
  'butcher_fish_prep',
  'baker_pastry',
  'gate_security',
  'errand_runner',
  'phone_computer_repair',
  'printing_photocopy',
];

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export function computeCosineSkillSimilarity(
  workerSkills: string[],
  jobSkills: string[],
): number {
  const wSet = new Set(workerSkills.map((s) => s.trim().toLowerCase()).filter(Boolean));
  const jSet = new Set(jobSkills.map((s) => s.trim().toLowerCase()).filter(Boolean));

  if (wSet.size === 0 || jSet.size === 0) return 0;

  let dot = 0;
  for (const skill of jSet) {
    if (wSet.has(skill)) {
      dot += 1;
    }
  }

  if (dot === 0) return 0;
  return Math.round((dot / (Math.sqrt(wSet.size) * Math.sqrt(jSet.size))) * 1000) / 1000;
}

function parseMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  if (parts.length !== 2) return 0;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function getDayCodeFromDate(dateStr: string): DayCode {
  const dayNames: DayCode[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return 'Mon';
  return dayNames[parsed.getUTCDay()];
}

export function computeAvailabilityOverlap(
  workerDays: string[],
  workerStart: string,
  workerEnd: string,
  jobDateStr: string,
  jobStart: string,
  jobEnd: string,
): number {
  const jobDay = getDayCodeFromDate(jobDateStr);
  if (!workerDays.includes(jobDay)) return 0;

  const wStart = parseMinutes(workerStart);
  const wEnd = parseMinutes(workerEnd);
  const jStart = parseMinutes(jobStart);
  const jEnd = parseMinutes(jobEnd);

  if (jEnd <= jStart || wEnd <= wStart) return 0;

  const overlapStart = Math.max(wStart, jStart);
  const overlapEnd = Math.min(wEnd, jEnd);
  const overlap = Math.max(0, overlapEnd - overlapStart);
  const jobDuration = jEnd - jStart;

  return Math.round((overlap / jobDuration) * 1000) / 1000;
}

export function computeProximityScore(distanceKm: number, maxRadiusKm: number): number {
  if (maxRadiusKm <= 0 || distanceKm > maxRadiusKm) return 0;
  return Math.round((1 - distanceKm / maxRadiusKm) * 1000) / 1000;
}

export function computeRequirementsFit(
  worker: WorkerForMatching,
  job: JobForMatching,
): number {
  const minExp = job.minExperienceYears ?? 0;
  const expFit =
    minExp <= 0 ? 1 : Math.min(1, Math.round((worker.experienceYears / minExp) * 1000) / 1000);
  const toolsFit = !job.toolsRequired || worker.hasOwnTools ? 1 : 0;
  return Math.round(((expFit + toolsFit) / 2) * 1000) / 1000;
}

export function scoreAndRankWorkers(
  job: JobForMatching,
  workers: WorkerForMatching[],
  settings: MatchingSettingsInput = DEFAULT_MATCHING_SETTINGS,
  options?: { limitTopK?: boolean },
): ScoredCandidate[] {
  const candidates: Omit<ScoredCandidate, 'rank'>[] = [];

  for (const worker of workers) {
    if (!worker.isActive) continue;

    const distanceKm = haversineDistanceKm(worker.lat, worker.lng, job.lat, job.lng);
    const effectiveRadius = Math.max(settings.radiusKm, worker.travelRadiusKm);

    if (distanceKm > effectiveRadius) continue;

    const sSkill = computeCosineSkillSimilarity(worker.skills, job.requiredSkills);
    if (sSkill <= 0) continue;

    const sAvail = computeAvailabilityOverlap(
      worker.availabilityDays,
      worker.workStartTime,
      worker.workEndTime,
      job.dateStr,
      job.startTime,
      job.endTime,
    );

    const sDist = computeProximityScore(distanceKm, Math.max(settings.radiusKm, effectiveRadius));
    const sReq = computeRequirementsFit(worker, job);

    const score =
      Math.round(
        (settings.alpha * sSkill +
          settings.beta * sAvail +
          settings.gamma * sDist +
          settings.delta * sReq) *
          1000,
      ) / 1000;

    candidates.push({
      worker,
      distanceKm,
      score,
      sSkill,
      sAvail,
      sDist,
      sReq,
    });
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.distanceKm - b.distanceKm;
  });

  const limitTopK = options?.limitTopK ?? true;
  const selected = limitTopK ? candidates.slice(0, settings.topK) : candidates;
  return selected.map((c, index) => ({
    ...c,
    rank: index + 1,
  }));
}

export function scoreJobForWorker(
  job: JobForMatching,
  worker: WorkerForMatching | null,
  settings: MatchingSettingsInput = DEFAULT_MATCHING_SETTINGS,
): { score: number; distanceKm: number; sSkill: number; sAvail: number; sDist: number; sReq: number } {
  if (!worker) {
    return { score: 0, distanceKm: 0, sSkill: 0, sAvail: 0, sDist: 0, sReq: 0 };
  }
  const distanceKm = haversineDistanceKm(worker.lat, worker.lng, job.lat, job.lng);
  const sSkill = computeCosineSkillSimilarity(worker.skills, job.requiredSkills);
  const sAvail = computeAvailabilityOverlap(
    worker.availabilityDays,
    worker.workStartTime,
    worker.workEndTime,
    job.dateStr,
    job.startTime,
    job.endTime,
  );
  const sDist = computeProximityScore(distanceKm, settings.radiusKm);
  const sReq = computeRequirementsFit(worker, job);
  const score =
    Math.round(
      (settings.alpha * sSkill +
        settings.beta * sAvail +
        settings.gamma * sDist +
        settings.delta * sReq) *
        1000,
    ) / 1000;

  return { score, distanceKm, sSkill, sAvail, sDist, sReq };
}
