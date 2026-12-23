import { ReviewItem, ReviewPartyRole } from '../types/jobs';

export const MAX_REVIEW_COMMENT_LENGTH = 500;

export const RATING_LABELS: Record<number, string> = {
  1: 'Słabo',
  2: 'Poniżej oczekiwań',
  3: 'W porządku',
  4: 'Bardzo dobrze',
  5: 'Świetnie!',
};

export interface RoleRatingStats {
  avg: number | null;
  avgLabel: string;
  count: number;
  /** Counts indexed for [5★, 4★, 3★, 2★, 1★] */
  distribution: [number, number, number, number, number];
}

export interface DualRatingSummary {
  overall: RoleRatingStats;
  /** Ratings received as a Worker (CLIENT_TO_WORKER) */
  asWorker: RoleRatingStats;
  /** Ratings received as a Client (WORKER_TO_CLIENT) */
  asClient: RoleRatingStats;
  list: ReviewItem[];
}

export function computeRoleStats(items: ReviewItem[]): RoleRatingStats {
  const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  if (items.length === 0) {
    return {
      avg: null,
      avgLabel: '—',
      count: 0,
      distribution,
    };
  }
  let sum = 0;
  for (const rev of items) {
    const clamped = Math.min(5, Math.max(1, Math.round(rev.rating)));
    sum += clamped;
    distribution[5 - clamped] += 1;
  }
  const avg = sum / items.length;
  return {
    avg,
    avgLabel: avg.toFixed(1),
    count: items.length,
    distribution,
  };
}

export function computeDualRatingSummary(
  reviews: ReviewItem[],
  targetNames: string[]
): DualRatingSummary {
  const normalized = new Set(
    targetNames.map((n) => n.trim().toLowerCase()).filter(Boolean)
  );
  const matched = reviews.filter((r) =>
    normalized.has((r.targetName || '').trim().toLowerCase())
  );
  const workerReviews = matched.filter((r) => r.partyRole === 'CLIENT_TO_WORKER');
  const clientReviews = matched.filter((r) => r.partyRole === 'WORKER_TO_CLIENT');

  return {
    overall: computeRoleStats(matched),
    asWorker: computeRoleStats(workerReviews),
    asClient: computeRoleStats(clientReviews),
    list: matched,
  };
}

export function getRoleLabelForReview(partyRole: ReviewPartyRole): string {
  return partyRole === 'CLIENT_TO_WORKER'
    ? 'Ocena Wykonawcy'
    : 'Ocena Zleceniodawcy';
}
