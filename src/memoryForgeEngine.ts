import { ConfidenceLevel, Sm2CardRecord } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Sm2ReviewResult {
  record: Sm2CardRecord;
  xpMultiplier: number;
  shardMultiplier: number;
  nextDueLabel: string;
}

export interface RetentionSummary {
  totalCards: number;
  reviewedCount: number;
  dueCount: number;
  masteredCount: number;
  avgRetentionPct: number;
  totalLapses: number;
}

export interface PrecisionEvaluation {
  status: 'exact' | 'forgiven' | 'wrong';
  matchedTarget: string;
  distance: number;
}

/**
 * Creates a fresh default SM-2 card record.
 */
export function createDefaultSm2Record(cardId: string, now = Date.now()): Sm2CardRecord {
  return {
    cardId,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewAt: now, // Due immediately for first review
    lapses: 0,
    history: [],
  };
}

/**
 * Maps Confidence Meter button to SM-2 quality (0–5) and reward multipliers.
 */
export function confidenceToQuality(confidence: ConfidenceLevel): {
  quality: number;
  xpMult: number;
  shardMult: number;
} {
  if (confidence === 'instant') {
    return { quality: 5, xpMult: 1.5, shardMult: 1.45 };
  }
  if (confidence === 'hesitated') {
    return { quality: 3, xpMult: 1.1, shardMult: 1.05 };
  }
  return { quality: 1, xpMult: 0.45, shardMult: 0.35 };
}

/**
 * Pure SM-2 spaced-repetition update.
 * Schedules reviews right before predicted forgetting curve drops below ~80%.
 */
export function applySm2Review(
  existing: Sm2CardRecord | undefined,
  cardId: string,
  confidence: ConfidenceLevel,
  now = Date.now()
): Sm2ReviewResult {
  const prev = existing ? structuredClone(existing) : createDefaultSm2Record(cardId, now);
  const { quality, xpMult, shardMult } = confidenceToQuality(confidence);

  let ef = prev.easeFactor;
  let reps = prev.repetitions;
  let interval = prev.interval;
  let lapses = prev.lapses;

  // Classic SM-2 ease factor formula
  ef = ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  ef = Math.max(1.3, Math.min(3.2, Number(ef.toFixed(2))));

  if (quality < 3) {
    // Forgot -> reset repetitions, increment lapses, re-queue soon (15 min)
    reps = 0;
    lapses += 1;
    interval = 0.011; // ~15 minutes
  } else {
    reps += 1;
    if (reps === 1) {
      interval = confidence === 'instant' ? 2.0 : 1.0;
    } else if (reps === 2) {
      interval = confidence === 'instant' ? 7.0 : 3.5;
    } else {
      const hesitationDamp = confidence === 'hesitated' ? 0.8 : 1.0;
      interval = Math.max(1, Number((interval * ef * hesitationDamp).toFixed(2)));
    }
  }

  // Schedule slightly before predicted forgetting curve dip (0.92 safety factor)
  const scheduledDays = quality < 3 ? interval : Number((interval * 0.92).toFixed(2));
  const nextReviewAt = now + Math.round(scheduledDays * DAY_MS);

  const history = [...prev.history, { at: now, quality, confidence }].slice(-25);

  const record: Sm2CardRecord = {
    cardId,
    easeFactor: ef,
    interval: scheduledDays,
    repetitions: reps,
    nextReviewAt,
    lapses,
    lastConfidence: confidence,
    history,
  };

  return {
    record,
    xpMultiplier: xpMult,
    shardMultiplier: shardMult,
    nextDueLabel: formatIntervalLabel(scheduledDays),
  };
}

export function formatIntervalLabel(days: number): string {
  if (days < 0.05) {
    const mins = Math.max(5, Math.round(days * 24 * 60));
    return `${mins} min`;
  }
  if (days < 1) {
    const hrs = Math.max(1, Math.round(days * 24));
    return `${hrs} hr`;
  }
  if (days < 30) {
    return `${Math.round(days * 10) / 10} d`;
  }
  return `${Math.round((days / 30) * 10) / 10} mo`;
}

/**
 * Predicts current memory retention [0..100] from elapsed time vs. SM-2 stability.
 */
export function predictRetentionPct(record: Sm2CardRecord | undefined, now = Date.now()): number {
  if (!record || record.history.length === 0) return 0;
  const lastAt = record.history[record.history.length - 1].at;
  const elapsedDays = Math.max(0, (now - lastAt) / DAY_MS);
  const stabilityDays = Math.max(0.2, record.interval * (record.easeFactor / 2.2));
  const retrievability = Math.exp(-elapsedDays / (stabilityDays * 4.2));
  return Math.max(12, Math.min(100, Math.round(retrievability * 100)));
}

/**
 * Computes priority score for spawning cards: higher = more urgent to review.
 */
export function computeSpawnPriority(record: Sm2CardRecord | undefined, now = Date.now()): number {
  if (!record || record.history.length === 0) return 65; // New card ready to learn
  const overdueDays = (now - record.nextReviewAt) / DAY_MS;
  const lapseBoost = record.lapses * 22;
  const confBoost =
    record.lastConfidence === 'forgot' ? 40 : record.lastConfidence === 'hesitated' ? 18 : 0;
  const overdueScore = overdueDays >= 0 ? 75 + Math.min(60, overdueDays * 15) : Math.max(0, 35 + overdueDays * 8);
  return overdueScore + lapseBoost + confBoost;
}

export function isCardDue(record: Sm2CardRecord | undefined, now = Date.now()): boolean {
  if (!record || record.history.length === 0) return true;
  return now >= record.nextReviewAt;
}

export function computeRetentionSummary(
  cardIds: string[],
  records: Record<string, Sm2CardRecord>,
  now = Date.now()
): RetentionSummary {
  let reviewedCount = 0;
  let dueCount = 0;
  let masteredCount = 0;
  let retentionSum = 0;
  let totalLapses = 0;

  for (const id of cardIds) {
    const rec = records[id];
    if (isCardDue(rec, now)) dueCount += 1;
    if (rec && rec.history.length > 0) {
      reviewedCount += 1;
      retentionSum += predictRetentionPct(rec, now);
      totalLapses += rec.lapses;
      if (rec.repetitions >= 2 && rec.easeFactor >= 2.2) {
        masteredCount += 1;
      }
    }
  }

  return {
    totalCards: cardIds.length,
    reviewedCount,
    dueCount,
    masteredCount,
    avgRetentionPct: reviewedCount > 0 ? Math.round(retentionSum / reviewedCount) : 100,
    totalLapses,
  };
}

/**
 * Combo Shield & Fever Time drill tracker.
 * - Combo >= 3 charges a Combo Shield (absorbs 1 mistake without breaking combo/Fever)
 * - Combo >= 5 activates Fever Time (2x XP & Chrono-Shards)
 * - Wrong answer without shield resets combo to 0 and ends Fever Time
 */
export class DrillComboState {
  public combo = 0;
  public bestCombo = 0;
  public shieldCharges = 0;
  public feverActive = false;
  public lastEvent: 'none' | 'hit' | 'fever_start' | 'shield_charged' | 'shield_saved' | 'broken' = 'none';

  public recordCorrect(): {
    multiplier: number;
    feverJustStarted: boolean;
    shieldJustCharged: boolean;
  } {
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);

    const prevFever = this.feverActive;
    const prevShield = this.shieldCharges;

    if (this.combo >= 3 && this.shieldCharges === 0 && (this.combo === 3 || this.combo % 5 === 0)) {
      this.shieldCharges = 1;
    }
    if (this.combo >= 5) {
      this.feverActive = true;
    }

    const feverJustStarted = !prevFever && this.feverActive;
    const shieldJustCharged = this.shieldCharges > prevShield;

    this.lastEvent = feverJustStarted
      ? 'fever_start'
      : shieldJustCharged
      ? 'shield_charged'
      : 'hit';

    const multiplier = this.feverActive ? 2.0 : 1 + Math.min(this.combo - 1, 4) * 0.15;
    return { multiplier, feverJustStarted, shieldJustCharged };
  }

  public recordMistake(): { absorbedByShield: boolean } {
    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.lastEvent = 'shield_saved';
      return { absorbedByShield: true };
    }
    this.combo = 0;
    this.feverActive = false;
    this.lastEvent = 'broken';
    return { absorbedByShield: false };
  }
}

/**
 * Normalizes strings for Kanji & Spelling Precision Check:
 * - lowercases Latin
 * - strips spaces, punctuation, hyphens, and macrons (ō -> o, ū -> u)
 * - converts full-width ASCII to half-width
 */
export function normalizePrecisionInput(raw: string): string {
  return raw
    .trim()
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ōô]/g, 'o')
    .replace(/[ūû]/g, 'u')
    .replace(/[āâ]/g, 'a')
    .replace(/[īî]/g, 'i')
    .replace(/[ēê]/g, 'e')
    .replace(/[\s\-_・･'".,!?:;()（）]/g, '');
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

/**
 * Evaluates a user's Kanji/Spelling input against accepted answers with forgiving typo detection.
 */
export function evaluatePrecisionAnswer(
  userInput: string,
  acceptedAnswers: string[]
): PrecisionEvaluation {
  const normInput = normalizePrecisionInput(userInput);
  if (!normInput) {
    return { status: 'wrong', matchedTarget: acceptedAnswers[0] ?? '', distance: 99 };
  }

  let bestDist = 99;
  let bestTarget = acceptedAnswers[0] ?? '';

  for (const target of acceptedAnswers) {
    const normTarget = normalizePrecisionInput(target);
    if (normInput === normTarget) {
      return { status: 'exact', matchedTarget: target, distance: 0 };
    }
    const dist = levenshteinDistance(normInput, normTarget);
    if (dist < bestDist) {
      bestDist = dist;
      bestTarget = target;
    }
  }

  // Forgiving threshold: 1 typo for strings >= 4 chars, 2 typos for strings >= 9 chars
  const normBest = normalizePrecisionInput(bestTarget);
  const allowedDist = normBest.length >= 9 ? 2 : normBest.length >= 4 ? 1 : 0;
  if (bestDist <= allowedDist) {
    return { status: 'forgiven', matchedTarget: bestTarget, distance: bestDist };
  }

  return { status: 'wrong', matchedTarget: bestTarget, distance: bestDist };
}
