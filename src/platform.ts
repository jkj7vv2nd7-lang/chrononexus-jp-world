import { DEFAULT_WEAKNESS_PROFILE } from './data/aiTutorData';
import { getDefaultGoalDateKey, getLocalDateKey, MUSEUM_RELICS } from './data/progressionData';
import { DifficultyTier, FontSizeScale, PlayerSave, TimelineThemeId } from './types';

const SAVE_KEY = 'chrononexus_save_v1';
const memoryFallback = new Map<string, unknown>();

const STARTER_RELIC_IDS = MUSEUM_RELICS.filter((r) => r.starterUnlocked).map((r) => r.id);

export const DEFAULT_SAVE: PlayerSave = {
  schemaVersion: 9,
  chronoShards: 120,
  combo: 0,
  bestCombo: 0,
  currentYear: 794,
  selectedEraId: 'classical',
  selectedNodeId: 'jp_heian',
  unlockedEraIds: ['prehistoric', 'classical'],
  completedNodeIds: [],
  completedNodeTiers: {},
  discoveredSyncIds: [],
  collectedSnapshotIds: [],
  clearedSnapshotActivities: [],
  discoveredArtifacts: [],
  clearedForgeIds: [],
  clearedCausalityIds: [],
  clearedBossIds: [],
  speedRunBestScore: 0,
  examHighScore: 0,
  furiganaEnabled: true,
  fontSize: 'md',
  highContrastMode: false,
  commuteMode: false,
  dismissedTips: [],
  onboarding1868Completed: false,
  diagnosticCompleted: false,
  diagnosticScore: 0,
  totalStudySeconds: 0,
  causalityAttempts: 0,
  memorizationAttempts: 0,
  factReports: [],
  syncLockEnabled: true,
  continuityModeEnabled: false,
  activeContinuityArcId: 'feudal_to_nation',
  activeDifficulty: 'standard',
  activeSubjectFilter: 'all',
  activeThemeFilter: 'all',
  loadedPackIds: [],
  muted: false,
  sm2Records: {},
  customMnemonics: [],
  missedCardIds: [],
  forgeXp: 0,
  forgeTotalReviews: 0,
  rhythmBestScore: 0,
  clearedExamActivities: [],
  examAutopsyLog: [],
  examMockBestScore: 0,
  weaknessHeatmapEnabled: false,
  weaknessProfile: structuredClone(DEFAULT_WEAKNESS_PROFILE),
  clearedAiActivities: [],
  essayBestScore: 0,
  teachBackBestScore: 0,
  studyQuestsCompleted: 0,
  // Progression, Retention & Focus Suite
  xp: 60,
  dailyXpDate: getLocalDateKey(),
  dailyXpEarned: 35,
  profileName: 'Archivist-01',
  profileCrestId: 'crest_hourglass',
  equippedTitle: 'Time Apprentice',
  activeTheme: 'default',
  unlockedThemes: ['default'],
  museumUnlockedRelics: [...STARTER_RELIC_IDS],
  museumPedestals: [
    STARTER_RELIC_IDS[0] ?? null,
    STARTER_RELIC_IDS[1] ?? null,
    STARTER_RELIC_IDS[2] ?? null,
    STARTER_RELIC_IDS[3] ?? null,
    null,
    null,
  ],
  dailyStreak: 0,
  bestStreak: 0,
  lastDailyDate: null,
  completedDailyDates: [],
  streakFreezes: 1,
  streakBrokenPending: false,
  claimedStreakRewards: [],
  ghostRivalWins: 0,
  ghostRivalMatches: 0,
  ghostRivalBestScore: 0,
  unlockedBadges: [],
  pomodoroCompletedSessions: 0,
  pomodoroFreePlayUntil: 0,
  goalExamName: 'Common Test Day (共通テスト)',
  goalExamDate: getDefaultGoalDateKey(),
  goalDailyXpTarget: 150,
  challengeHistory: [],
  targetExamPreset: 'common_test',
  inputStrictness: 'balanced',
  clearedLensIds: [],
  clearedBridgeIds: [],
  clearedRadioIds: [],
  clearedCoopIds: [],
};

const SM2_LOCAL_KEY = 'chrononexus_sm2_v1';

function uniqueStrings(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  return Array.from(new Set(arr.filter((v): v is string => typeof v === 'string' && v.length > 0)));
}

function uniqueNumbers(arr: unknown): number[] {
  if (!Array.isArray(arr)) return [];
  return Array.from(new Set(arr.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))));
}

function sanitizeSm2Records(raw: unknown): PlayerSave['sm2Records'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const isConf = (v: unknown): v is 'instant' | 'hesitated' | 'forgot' =>
    v === 'instant' || v === 'hesitated' || v === 'forgot';
  const out: PlayerSave['sm2Records'] = {};
  for (const [cardId, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const rec = val as Record<string, unknown>;
    const repetitions = Number.isFinite(rec.repetitions) ? Math.max(0, Number(rec.repetitions)) : 0;
    const interval = Number.isFinite(rec.interval) ? Math.max(0, Number(rec.interval)) : 0;
    const easeFactor = Number.isFinite(rec.easeFactor)
      ? Math.max(1.3, Math.min(3.5, Number(rec.easeFactor)))
      : 2.5;
    const nextReviewAt = Number.isFinite(rec.nextReviewAt) ? Number(rec.nextReviewAt) : 0;
    const lapses = Number.isFinite(rec.lapses) ? Math.max(0, Number(rec.lapses)) : 0;
    const lastConfidence = isConf(rec.lastConfidence) ? rec.lastConfidence : undefined;
    const history = Array.isArray(rec.history)
      ? rec.history
          .filter(
            (h): h is { at: number; quality: number; confidence: 'instant' | 'hesitated' | 'forgot' } =>
              Boolean(h) &&
              typeof h === 'object' &&
              Number.isFinite((h as Record<string, unknown>).at) &&
              Number.isFinite((h as Record<string, unknown>).quality) &&
              isConf((h as Record<string, unknown>).confidence)
          )
          .slice(-40)
      : [];
    out[cardId] = {
      cardId,
      easeFactor,
      interval,
      repetitions,
      nextReviewAt,
      lapses,
      lastConfidence,
      history,
    };
  }
  return out;
}

function sanitizeSave(raw: unknown): PlayerSave {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return structuredClone(DEFAULT_SAVE);
  }
  const r = raw as Partial<PlayerSave>;
  const validTier = (t: unknown): t is DifficultyTier =>
    t === 'standard' || t === 'common_test' || t === 'top_university';
  const validTheme = (t: unknown): t is TimelineThemeId =>
    t === 'default' || t === 'ukiyoe' || t === 'renaissance' || t === 'cyber';

  const wp =
    r.weaknessProfile &&
    typeof r.weaknessProfile === 'object' &&
    r.weaknessProfile.byEra &&
    r.weaknessProfile.byTheme
      ? {
          byEra: { ...structuredClone(DEFAULT_WEAKNESS_PROFILE.byEra), ...r.weaknessProfile.byEra },
          byTheme: { ...structuredClone(DEFAULT_WEAKNESS_PROFILE.byTheme), ...r.weaknessProfile.byTheme },
        }
      : structuredClone(DEFAULT_WEAKNESS_PROFILE);

  const unlockedRelics = Array.isArray(r.museumUnlockedRelics)
    ? Array.from(new Set([...STARTER_RELIC_IDS, ...uniqueStrings(r.museumUnlockedRelics)]))
    : [...STARTER_RELIC_IDS];

  const pedestals = Array.isArray(r.museumPedestals) && r.museumPedestals.length === 6
    ? r.museumPedestals.map((id) => (typeof id === 'string' && unlockedRelics.includes(id) ? id : null))
    : [...DEFAULT_SAVE.museumPedestals];

  const unlockedThemes: TimelineThemeId[] = Array.isArray(r.unlockedThemes)
    ? Array.from(new Set(['default', ...r.unlockedThemes.filter(validTheme)])) as TimelineThemeId[]
    : ['default'];

  const activeTheme: TimelineThemeId =
    validTheme(r.activeTheme) && unlockedThemes.includes(r.activeTheme) ? r.activeTheme : 'default';

  const todayKey = getLocalDateKey();
  const sameDay = r.dailyXpDate === todayKey;
  const hasExplicitDate = typeof r.dailyXpDate === 'string' && r.dailyXpDate.length > 0;
  const cleanUnlockedEras = uniqueStrings(r.unlockedEraIds);

  return {
    ...structuredClone(DEFAULT_SAVE),
    ...r,
    schemaVersion: 9,
    chronoShards: Number.isFinite(r.chronoShards) ? Math.max(0, r.chronoShards!) : DEFAULT_SAVE.chronoShards,
    combo: Number.isFinite(r.combo) ? Math.max(0, r.combo!) : 0,
    bestCombo: Number.isFinite(r.bestCombo) ? Math.max(0, r.bestCombo!) : 0,
    currentYear: Number.isFinite(r.currentYear) ? r.currentYear! : DEFAULT_SAVE.currentYear,
    unlockedEraIds:
      cleanUnlockedEras.length > 0 ? cleanUnlockedEras : [...DEFAULT_SAVE.unlockedEraIds],
    completedNodeIds: uniqueStrings(r.completedNodeIds),
    completedNodeTiers:
      r.completedNodeTiers && typeof r.completedNodeTiers === 'object' && !Array.isArray(r.completedNodeTiers)
        ? r.completedNodeTiers
        : {},
    discoveredSyncIds: uniqueStrings(r.discoveredSyncIds),
    collectedSnapshotIds: uniqueStrings(r.collectedSnapshotIds),
    clearedSnapshotActivities: uniqueStrings(r.clearedSnapshotActivities),
    discoveredArtifacts: uniqueStrings(r.discoveredArtifacts),
    clearedForgeIds: uniqueStrings(r.clearedForgeIds),
    clearedCausalityIds: uniqueStrings(r.clearedCausalityIds),
    clearedBossIds: uniqueStrings(r.clearedBossIds),
    speedRunBestScore: Number.isFinite(r.speedRunBestScore) ? Math.max(0, r.speedRunBestScore!) : 0,
    examHighScore: Number.isFinite(r.examHighScore) ? Math.max(0, r.examHighScore!) : 0,
    furiganaEnabled: typeof r.furiganaEnabled === 'boolean' ? r.furiganaEnabled : true,
    fontSize: (r.fontSize === 'sm' || r.fontSize === 'md' || r.fontSize === 'lg' ? r.fontSize : 'md') as FontSizeScale,
    highContrastMode: typeof r.highContrastMode === 'boolean' ? r.highContrastMode : false,
    commuteMode: typeof r.commuteMode === 'boolean' ? r.commuteMode : false,
    dismissedTips: uniqueStrings(r.dismissedTips),
    onboarding1868Completed: typeof r.onboarding1868Completed === 'boolean' ? r.onboarding1868Completed : false,
    diagnosticCompleted: typeof r.diagnosticCompleted === 'boolean' ? r.diagnosticCompleted : false,
    diagnosticScore: Number.isFinite(r.diagnosticScore) ? Math.max(0, Math.min(100, r.diagnosticScore!)) : 0,
    totalStudySeconds: Number.isFinite(r.totalStudySeconds) ? Math.max(0, r.totalStudySeconds!) : 0,
    causalityAttempts: Number.isFinite(r.causalityAttempts) ? Math.max(0, r.causalityAttempts!) : 0,
    memorizationAttempts: Number.isFinite(r.memorizationAttempts) ? Math.max(0, r.memorizationAttempts!) : 0,
    factReports: Array.isArray(r.factReports) ? r.factReports.slice(0, 100) : [],
    syncLockEnabled: typeof r.syncLockEnabled === 'boolean' ? r.syncLockEnabled : true,
    continuityModeEnabled: typeof r.continuityModeEnabled === 'boolean' ? r.continuityModeEnabled : false,
    activeContinuityArcId:
      typeof r.activeContinuityArcId === 'string' && r.activeContinuityArcId.length > 0
        ? r.activeContinuityArcId
        : DEFAULT_SAVE.activeContinuityArcId,
    activeDifficulty: validTier(r.activeDifficulty) ? r.activeDifficulty : 'standard',
    activeSubjectFilter:
      r.activeSubjectFilter === 'rekishi_sogo' ||
      r.activeSubjectFilter === 'nihonshi_tankyu' ||
      r.activeSubjectFilter === 'sekaishi_tankyu'
        ? r.activeSubjectFilter
        : 'all',
    activeThemeFilter:
      r.activeThemeFilter === 'politics' ||
      r.activeThemeFilter === 'economy' ||
      r.activeThemeFilter === 'social' ||
      r.activeThemeFilter === 'religion' ||
      r.activeThemeFilter === 'science'
        ? r.activeThemeFilter
        : 'all',
    loadedPackIds: uniqueStrings(r.loadedPackIds),
    muted: typeof r.muted === 'boolean' ? r.muted : false,
    sm2Records: sanitizeSm2Records(r.sm2Records),
    customMnemonics: Array.isArray(r.customMnemonics) ? r.customMnemonics : [],
    missedCardIds: uniqueStrings(r.missedCardIds),
    forgeXp: Number.isFinite(r.forgeXp) ? Math.max(0, r.forgeXp!) : 0,
    forgeTotalReviews: Number.isFinite(r.forgeTotalReviews) ? Math.max(0, r.forgeTotalReviews!) : 0,
    rhythmBestScore: Number.isFinite(r.rhythmBestScore) ? Math.max(0, r.rhythmBestScore!) : 0,
    clearedExamActivities: uniqueStrings(r.clearedExamActivities),
    examAutopsyLog: Array.isArray(r.examAutopsyLog) ? r.examAutopsyLog.slice(0, 60) : [],
    examMockBestScore: Number.isFinite(r.examMockBestScore) ? Math.max(0, r.examMockBestScore!) : 0,
    weaknessHeatmapEnabled: typeof r.weaknessHeatmapEnabled === 'boolean' ? r.weaknessHeatmapEnabled : false,
    weaknessProfile: wp,
    clearedAiActivities: uniqueStrings(r.clearedAiActivities),
    essayBestScore: Number.isFinite(r.essayBestScore) ? Math.max(0, r.essayBestScore!) : 0,
    teachBackBestScore: Number.isFinite(r.teachBackBestScore) ? Math.max(0, r.teachBackBestScore!) : 0,
    studyQuestsCompleted: Number.isFinite(r.studyQuestsCompleted) ? Math.max(0, r.studyQuestsCompleted!) : 0,
    xp: Number.isFinite(r.xp) ? Math.max(0, r.xp!) : DEFAULT_SAVE.xp,
    dailyXpDate: todayKey,
    dailyXpEarned: sameDay && Number.isFinite(r.dailyXpEarned)
      ? Math.max(0, r.dailyXpEarned!)
      : hasExplicitDate
      ? 0
      : DEFAULT_SAVE.dailyXpEarned,
    profileName:
      typeof r.profileName === 'string' && r.profileName.trim().length > 0
        ? r.profileName.trim().slice(0, 24)
        : DEFAULT_SAVE.profileName,
    profileCrestId: typeof r.profileCrestId === 'string' ? r.profileCrestId : DEFAULT_SAVE.profileCrestId,
    equippedTitle: typeof r.equippedTitle === 'string' ? r.equippedTitle : DEFAULT_SAVE.equippedTitle,
    activeTheme,
    unlockedThemes,
    museumUnlockedRelics: unlockedRelics,
    museumPedestals: pedestals,
    dailyStreak: Number.isFinite(r.dailyStreak) ? Math.max(0, r.dailyStreak!) : DEFAULT_SAVE.dailyStreak,
    bestStreak: Number.isFinite(r.bestStreak) ? Math.max(0, r.bestStreak!) : DEFAULT_SAVE.bestStreak,
    lastDailyDate: typeof r.lastDailyDate === 'string' ? r.lastDailyDate : null,
    completedDailyDates: uniqueStrings(r.completedDailyDates),
    streakFreezes: Number.isFinite(r.streakFreezes) ? Math.max(0, r.streakFreezes!) : DEFAULT_SAVE.streakFreezes,
    streakBrokenPending: typeof r.streakBrokenPending === 'boolean' ? r.streakBrokenPending : false,
    claimedStreakRewards: uniqueNumbers(r.claimedStreakRewards),
    ghostRivalWins: Number.isFinite(r.ghostRivalWins) ? Math.max(0, r.ghostRivalWins!) : 0,
    ghostRivalMatches: Number.isFinite(r.ghostRivalMatches) ? Math.max(0, r.ghostRivalMatches!) : 0,
    ghostRivalBestScore: Number.isFinite(r.ghostRivalBestScore) ? Math.max(0, r.ghostRivalBestScore!) : 0,
    unlockedBadges: uniqueStrings(r.unlockedBadges),
    pomodoroCompletedSessions: Number.isFinite(r.pomodoroCompletedSessions)
      ? Math.max(0, r.pomodoroCompletedSessions!)
      : 0,
    pomodoroFreePlayUntil: Number.isFinite(r.pomodoroFreePlayUntil) ? r.pomodoroFreePlayUntil! : 0,
    goalExamName:
      typeof r.goalExamName === 'string' && r.goalExamName.trim().length > 0
        ? r.goalExamName.trim().slice(0, 42)
        : DEFAULT_SAVE.goalExamName,
    goalExamDate:
      typeof r.goalExamDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.goalExamDate)
        ? r.goalExamDate
        : DEFAULT_SAVE.goalExamDate,
    goalDailyXpTarget: Number.isFinite(r.goalDailyXpTarget)
      ? Math.max(50, Math.min(1000, r.goalDailyXpTarget!))
      : DEFAULT_SAVE.goalDailyXpTarget,
    challengeHistory: Array.isArray(r.challengeHistory) ? r.challengeHistory.slice(0, 20) : [],
    targetExamPreset:
      r.targetExamPreset === 'common_test' ||
      r.targetExamPreset === 'top_private' ||
      r.targetExamPreset === 'national_top'
        ? r.targetExamPreset
        : 'common_test',
    inputStrictness:
      r.inputStrictness === 'tempo' ||
      r.inputStrictness === 'balanced' ||
      r.inputStrictness === 'strict'
        ? r.inputStrictness
        : 'balanced',
    clearedLensIds: uniqueStrings(r.clearedLensIds),
    clearedBridgeIds: uniqueStrings(r.clearedBridgeIds),
    clearedRadioIds: uniqueStrings(r.clearedRadioIds),
    clearedCoopIds: uniqueStrings(r.clearedCoopIds),
  };
}

function hydrateLocalSm2(save: PlayerSave): PlayerSave {
  try {
    const raw = window.localStorage.getItem(SM2_LOCAL_KEY);
    if (raw) {
      const parsed = sanitizeSm2Records(JSON.parse(raw));
      save.sm2Records = { ...parsed, ...save.sm2Records };
    }
  } catch {
    // Ignore localStorage restrictions inside sandboxed iframes
  }
  return save;
}

export async function loadSave(): Promise<PlayerSave> {
  const pf = window.pillowfort?.storage;
  if (pf) {
    try {
      const raw = await Promise.race([
        pf.get<PlayerSave>(SAVE_KEY, undefined),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
      ]);
      return hydrateLocalSm2(sanitizeSave(raw));
    } catch {
      return hydrateLocalSm2(structuredClone(DEFAULT_SAVE));
    }
  }
  try {
    const rawStr = window.localStorage.getItem(SAVE_KEY);
    if (rawStr) return hydrateLocalSm2(sanitizeSave(JSON.parse(rawStr)));
  } catch {
    if (memoryFallback.has(SAVE_KEY)) {
      return sanitizeSave(memoryFallback.get(SAVE_KEY));
    }
  }
  return hydrateLocalSm2(structuredClone(DEFAULT_SAVE));
}

export function persistSave(save: PlayerSave): void {
  const pf = window.pillowfort?.storage;
  if (pf) {
    pf.set(SAVE_KEY, save).catch(() => {});
  }
  try {
    window.localStorage.setItem(SM2_LOCAL_KEY, JSON.stringify(save.sm2Records));
    if (!pf) {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    }
  } catch {
    memoryFallback.set(SAVE_KEY, structuredClone(save));
  }
}

export function registerAutoSave(getSave: () => PlayerSave): () => void {
  const pf = window.pillowfort?.storage;
  if (pf?.onAutoSave) {
    return pf.onAutoSave(() => ({ [SAVE_KEY]: getSave() }), { intervalMs: 12000 });
  }
  return () => {};
}

export function exportSaveBackupJson(save: PlayerSave): string {
  return JSON.stringify(
    {
      app: 'ChronoNexus',
      exportedAt: new Date().toISOString(),
      schemaVersion: save.schemaVersion,
      save,
    },
    null,
    2
  );
}

export function parseSaveBackupJson(rawText: string): { ok: boolean; save?: PlayerSave; error?: string } {
  try {
    const parsed = JSON.parse(rawText) as { app?: unknown; save?: unknown } | Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Backup JSON must be an object.' };
    }
    const isWrapped = 'save' in parsed && parsed.save && typeof parsed.save === 'object' && !Array.isArray(parsed.save);
    const candidate = (isWrapped ? parsed.save : parsed) as Record<string, unknown>;
    const hasCoreFields =
      parsed.app === 'ChronoNexus' ||
      'schemaVersion' in candidate ||
      'chronoShards' in candidate ||
      'unlockedEraIds' in candidate;
    if (!hasCoreFields) {
      return { ok: false, error: 'Not a valid ChronoNexus save backup (missing core fields).' };
    }
    const sanitized = sanitizeSave(candidate);
    return { ok: true, save: sanitized };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax — check that the full backup file was pasted.' };
  }
}

