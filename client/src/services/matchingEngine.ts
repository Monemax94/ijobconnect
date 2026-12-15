import { SKILLS_TAXONOMY } from '../data/nigeria';
import type { DayCode, JobPosting, MatchingSettings, WorkerProfile } from '../types/ijobconnect';

export const DEFAULT_MATCHING_SETTINGS: MatchingSettings = {
  alpha: 0.4,
  beta: 0.2,
  gamma: 0.3,
  delta: 0.1,
  radiusKm: 10,
  topK: 5,
};

export interface ScoredCandidate {
  worker: WorkerProfile;
  distanceKm: number;
  score: number;
  sSkill: number;
  sAvail: number;
  sDist: number;
  sReq: number;
  rank: number;
}

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance between two coordinates in kilometers.
 */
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

/**
 * Cosine similarity between binary skill vectors over the fixed skills taxonomy.
 */
export function computeCosineSkillSimilarity(
  workerSkills: string[],
  jobSkills: string[],
): number {
  const vocab = SKILLS_TAXONOMY.map((s) => s.id);
  const wSet = new Set(workerSkills);
  const jSet = new Set(jobSkills);

  let dot = 0;
  let normW = 0;
  let normJ = 0;

  for (const id of vocab) {
    const wVal = wSet.has(id) ? 1 : 0;
    const jVal = jSet.has(id) ? 1 : 0;
    dot += wVal * jVal;
    normW += wVal * wVal;
    normJ += jVal * jVal;
  }

  if (normW === 0 || normJ === 0) return 0;
  return Math.round((dot / (Math.sqrt(normW) * Math.sqrt(normJ))) * 1000) / 1000;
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

/**
 * Share of the job's time window covered by the worker's available hours (0 to 1).
 * Returns 0 if the worker is unavailable on the job day or has no time overlap.
 */
export function computeAvailabilityOverlap(
  workerDays: DayCode[],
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

/**
 * Proximity score decreasing linearly with Haversine distance, 0 at maxRadiusKm.
 */
export function computeProximityScore(distanceKm: number, maxRadiusKm: number): number {
  if (maxRadiusKm <= 0 || distanceKm > maxRadiusKm) return 0;
  return Math.round((1 - distanceKm / maxRadiusKm) * 1000) / 1000;
}

/**
 * Requirements fit (experience years + tools owned), normalized to [0, 1].
 */
export function computeRequirementsFit(worker: WorkerProfile, job: JobPosting): number {
  const minExp = job.minExperienceYears ?? 0;
  const expFit =
    minExp <= 0 ? 1 : Math.min(1, Math.round((worker.experienceYears / minExp) * 1000) / 1000);
  const toolsFit = !job.toolsRequired || worker.hasOwnTools ? 1 : 0;
  return Math.round(((expFit + toolsFit) / 2) * 1000) / 1000;
}

/**
 * Core AI-assisted matching pipeline (Filter -> Score -> Rank -> Top k).
 */
export function scoreAndRankWorkers(
  job: JobPosting,
  workers: WorkerProfile[],
  settings: MatchingSettings = DEFAULT_MATCHING_SETTINGS,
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

  return candidates.slice(0, settings.topK).map((c, index) => ({
    ...c,
    rank: index + 1,
  }));
}

/**
 * Score a single open job against a worker's profile for the "Jobs near you" feed.
 */
export function scoreJobForWorker(
  job: JobPosting,
  worker: WorkerProfile | null,
  settings: MatchingSettings = DEFAULT_MATCHING_SETTINGS,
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
