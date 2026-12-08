export type GameScreen = 'title' | 'playing' | 'gameover';
export type GameMode =
  | 'hub'
  | 'explore'
  | 'campaign'
  | 'causality'
  | 'snapshot'
  | 'forge'
  | 'exam'
  | 'ai'
  | 'museum'
  | 'syllabus'
  | 'codex'
  | 'lens'
  | 'bridge'
  | 'radio'
  | 'coop';

export type TargetExamPresetId = 'common_test' | 'top_private' | 'national_top';
export type InputStrictnessMode = 'tempo' | 'balanced' | 'strict';
export type MuseumSubMode =
  | 'gallery'
  | 'daily'
  | 'rival'
  | 'profile'
  | 'pomodoro'
  | 'challenge';
export type TimelineThemeId = 'default' | 'ukiyoe' | 'renaissance' | 'cyber';
export interface ChallengeDuelRecord {
  seed: string;
  score: number;
  total: number;
  rivalScore?: number;
  date: string;
}
export type AiSubMode =
  | 'roundtable'
  | 'essay'
  | 'quest'
  | 'connect'
  | 'storyteller'
  | 'trends'
  | 'teachback';
export interface WeaknessMetric {
  correct: number;
  attempts: number;
  totalRecallSec: number;
}
export interface WeaknessProfile {
  byEra: Record<string, WeaknessMetric>;
  byTheme: Record<string, WeaknessMetric>;
}
export type CausalitySubMode =
  | 'chain'
  | 'whatif'
  | 'speedrun'
  | 'scale'
  | 'crisis'
  | 'boss'
  | 'ripple'
  | 'tugofwar'
  | 'timescale';
export type SnapshotSubMode =
  | 'diorama'
  | 'crossover'
  | 'mirror'
  | 'newspaper'
  | 'trade'
  | 'invention'
  | 'anachronism';
export type ForgeSubMode =
  | 'srs'
  | 'rhythm'
  | 'mnemonic'
  | 'duel'
  | 'precision'
  | 'radar'
  | 'commute'
  | 'cram';
export type ExamSubMode =
  | 'source'
  | 'dialogue'
  | 'fact'
  | 'cartoon'
  | 'map'
  | 'graph'
  | 'treaty'
  | 'trap'
  | 'blank_slate'
  | 'presentation'
  | 'mock'
  | 'autopsy';
export type CognitiveSkillTag =
  | 'chronology_error'
  | 'map_misread'
  | 'cause_effect_confusion'
  | 'textbook_detail_gap';

export interface ExamAutopsyRecord {
  id: string;
  questionId: string;
  sourceMode: ExamSubMode;
  promptSummary: string;
  chosenLabel: string;
  correctLabel: string;
  explanationHtml: string;
  skill: CognitiveSkillTag;
  reviewNodeId?: string;
  reviewSubMode?: ExamSubMode;
  timestamp: number;
}
export type ConfidenceLevel = 'instant' | 'hesitated' | 'forgot';

export interface Sm2ReviewEntry {
  at: number;
  quality: number;
  confidence: ConfidenceLevel;
}

export interface Sm2CardRecord {
  cardId: string;
  easeFactor: number;
  interval: number; // in days
  repetitions: number;
  nextReviewAt: number; // epoch ms
  lapses: number;
  lastConfidence?: ConfidenceLevel;
  history: Sm2ReviewEntry[];
}

export interface CustomMnemonicCard {
  id: string;
  eraId: string;
  yearLabel: string;
  title: string;
  jpTermText: string;
  jpReading: string;
  goroawase: string;
  visualPun: string;
  anchorIcon: string;
  accentColor: string;
  isCustom?: boolean;
}
export type SocialClassId = 'peasant' | 'merchant' | 'noble' | 'scholar';
export type CausalityRelationType = 'triggered' | 'accelerated' | 'indirect';
export type CauseCategory = 'economic' | 'political' | 'religious' | 'environmental';
export type TrackType = 'japan' | 'world';
export type NodeKind = 'quest' | 'artifact' | 'boss';

// ==================== JAPANESE HIGH SCHOOL CURRICULUM TYPES ====================

export type CurriculumSubject = 'rekishi_sogo' | 'nihonshi_tankyu' | 'sekaishi_tankyu';

export type PublisherId =
  | 'yamakawa'
  | 'tokyo_shoseki'
  | 'jikkyo'
  | 'shimizu'
  | 'teikoku';

export type CoverageLevel = 'core' | 'mention' | 'none';

export type TextbookCoverageMatrix = Record<PublisherId, CoverageLevel>;

export type ThemeTag =
  | 'politics'
  | 'economy'
  | 'social'
  | 'religion'
  | 'science';

export type DifficultyTier = 'standard' | 'common_test' | 'top_university';

export type RegionTag =
  | 'Japan'
  | 'East Asia'
  | 'West Asia'
  | 'Europe'
  | 'Americas'
  | 'Global';

export interface RubySegment {
  text: string;
  ruby?: string;
}

export interface TermVariant {
  id: string;
  label: string;
  jpTerm?: RubySegment[];
  publishers: PublisherId[];
  nuanceNote: string;
}

export interface GlobalLocalBridge {
  title: string;
  localAnchor: string;
  globalTrend: string;
  mechanism: string;
  bridgeSummaryHtml: string;
  targetRegion: RegionTag;
  targetLat: number;
  targetLon: number;
  linkedWorldNodeId?: string;
}

export interface ContinuityArc {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  subtitle: string;
  color: string;
  descriptionHtml: string;
  nodeIds: string[];
  chapterShifts: Array<{
    eraLabel: string;
    stageLabel: string;
    nodeId: string;
  }>;
}

export interface QuizQuestion {
  id: string;
  promptHtml: string;
  options: string[];
  correctIndex: number;
  explanationHtml: string;
  shardsReward: number;
  sourceExcerptHtml?: string;
  essayKeywords?: string[];
}

export interface HistoricalNode {
  id: string;
  eraId: string;
  track: TrackType;
  kind: NodeKind;
  year: number; // negative for BCE
  yearLabel: string;
  title: string;
  jpTerm: RubySegment[];
  locationName: string;
  lat: number;
  lon: number;
  summaryHtml: string;
  causalityNoteHtml: string;
  syncPartnerId?: string;
  syncConnectionTitle?: string;
  syncConnectionDescHtml?: string;
  question: QuizQuestion;

  // Curriculum & Academic Metadata (populated by ContentRegistry)
  subjects?: CurriculumSubject[];
  themes?: ThemeTag[];
  region?: RegionTag;
  commonTestWeight?: 1 | 2 | 3 | 4 | 5;
  textbookCoverage?: TextbookCoverageMatrix;
  termVariants?: TermVariant[];
  globalLocalBridge?: GlobalLocalBridge;
  tieredQuestions?: Partial<Record<DifficultyTier, QuizQuestion>>;
  codexSummaryHtml?: string;
}

export interface GeopoliticalRegion {
  name: string;
  lat: number;
  lon: number;
  radiusDeg: number;
  color: string;
  strokeColor: string;
  startYear: number;
  endYear: number;
  track: TrackType;
}

export interface EraDefinition {
  id: string;
  index: number;
  name: string;
  jpName: RubySegment[];
  startYear: number;
  endYear: number;
  rangeLabel: string;
  summary: string;
  unlockRequirementText: string;
  unlockCostShards: number;
  accentColor: string;
}

export interface SnapshotCard {
  id: string;
  eraId: string;
  title: string;
  jpTerm: RubySegment[];
  yearLabel: string;
  category: string;
  dailyLifeHtml: string;
  culturalInsightHtml: string;
  question: QuizQuestion;
  subjects?: CurriculumSubject[];
  themes?: ThemeTag[];
  region?: RegionTag;
  commonTestWeight?: 1 | 2 | 3 | 4 | 5;
  textbookCoverage?: TextbookCoverageMatrix;
  termVariants?: TermVariant[];
}

export interface ForgeItem {
  id: string;
  eraId: string;
  track: TrackType;
  promptHtml: string;
  jpTerm: RubySegment[];
  correctAnswer: string;
  distractors: string[];
  hintHtml: string;
  subjects?: CurriculumSubject[];
  themes?: ThemeTag[];
  commonTestWeight?: 1 | 2 | 3 | 4 | 5;
}

export interface ExamQuestion {
  id: string;
  eraId: string;
  examTag: string;
  promptHtml: string;
  options: string[];
  correctIndex: number;
  explanationHtml: string;
  subjects?: CurriculumSubject[];
  themes?: ThemeTag[];
  difficulty?: DifficultyTier;
  commonTestWeight?: 1 | 2 | 3 | 4 | 5;
}

export interface GlossaryEntry {
  id: string;
  eraId: string;
  track: TrackType;
  term: string;
  jpTerm: RubySegment[];
  yearLabel: string;
  definitionHtml: string;
  subjects?: CurriculumSubject[];
  themes?: ThemeTag[];
  region?: RegionTag;
  commonTestWeight?: 1 | 2 | 3 | 4 | 5;
  textbookCoverage?: TextbookCoverageMatrix;
  termVariants?: TermVariant[];
  relatedNodeId?: string;
}

// ==================== MODULAR JSON CONTENT PACK SCHEMA ====================

export interface NodeRevisionPatch {
  nodeId: string;
  textbookCoverage?: Partial<TextbookCoverageMatrix>;
  appendTermVariants?: TermVariant[];
  globalLocalBridge?: GlobalLocalBridge;
  codexSummaryHtml?: string;
}

export interface ContentPackJSON {
  packId: string;
  version: string;
  title: string;
  description: string;
  revisionYear?: number;
  eras?: EraDefinition[];
  nodes?: HistoricalNode[];
  glossary?: GlossaryEntry[];
  snapshots?: SnapshotCard[];
  forgeItems?: ForgeItem[];
  examQuestions?: ExamQuestion[];
  continuityArcs?: ContinuityArc[];
  nodePatches?: NodeRevisionPatch[];
}

export interface LoadedPackInfo {
  packId: string;
  version: string;
  title: string;
  description: string;
  revisionYear: number;
  addedNodes: number;
  addedGlossary: number;
  patchedNodes: number;
  builtIn: boolean;
}

// ==================== PLAYER SAVE & RUNTIME HANDLE ====================

export type FontSizeScale = 'sm' | 'md' | 'lg';

export interface FactReportRecord {
  id: string;
  nodeId: string;
  contextTitle: string;
  category: 'fact' | 'typo' | 'translation' | 'other';
  note: string;
  timestamp: number;
}

export interface PlayerSave {
  schemaVersion: number;
  chronoShards: number;
  combo: number;
  bestCombo: number;
  currentYear: number;
  selectedEraId: string;
  selectedNodeId: string | null;
  unlockedEraIds: string[];
  completedNodeIds: string[];
  completedNodeTiers: Record<string, DifficultyTier[]>;
  discoveredSyncIds: string[];
  collectedSnapshotIds: string[];
  clearedSnapshotActivities: string[];
  discoveredArtifacts: string[];
  clearedForgeIds: string[];
  clearedCausalityIds: string[];
  clearedBossIds: string[];
  speedRunBestScore: number;
  examHighScore: number;
  furiganaEnabled: boolean;
  fontSize: FontSizeScale;
  highContrastMode: boolean;
  commuteMode: boolean;
  dismissedTips: string[];
  onboarding1868Completed: boolean;
  diagnosticCompleted: boolean;
  diagnosticScore: number;
  totalStudySeconds: number;
  causalityAttempts: number;
  memorizationAttempts: number;
  factReports: FactReportRecord[];
  syncLockEnabled: boolean;
  continuityModeEnabled: boolean;
  activeContinuityArcId: string;
  activeDifficulty: DifficultyTier;
  activeSubjectFilter: CurriculumSubject | 'all';
  activeThemeFilter: ThemeTag | 'all';
  loadedPackIds: string[];
  muted: boolean;
  // Memory Forge SM-2 & Drill Persistence
  sm2Records: Record<string, Sm2CardRecord>;
  customMnemonics: CustomMnemonicCard[];
  missedCardIds: string[];
  forgeXp: number;
  forgeTotalReviews: number;
  rhythmBestScore: number;
  // Exam Arena & Post-Exam Autopsy Persistence
  clearedExamActivities: string[];
  examAutopsyLog: ExamAutopsyRecord[];
  examMockBestScore: number;
  // AI Tutor & Adaptive Prep Suite Persistence
  weaknessHeatmapEnabled: boolean;
  weaknessProfile: WeaknessProfile;
  clearedAiActivities: string[];
  essayBestScore: number;
  teachBackBestScore: number;
  studyQuestsCompleted: number;
  // Progression, Retention & Focus Suite Persistence
  xp: number;
  dailyXpDate: string;
  dailyXpEarned: number;
  profileName: string;
  profileCrestId: string;
  equippedTitle: string;
  activeTheme: TimelineThemeId;
  unlockedThemes: TimelineThemeId[];
  museumUnlockedRelics: string[];
  museumPedestals: (string | null)[];
  dailyStreak: number;
  bestStreak: number;
  lastDailyDate: string | null;
  completedDailyDates: string[];
  streakFreezes: number;
  streakBrokenPending: boolean;
  claimedStreakRewards: number[];
  ghostRivalWins: number;
  ghostRivalMatches: number;
  ghostRivalBestScore: number;
  unlockedBadges: string[];
  pomodoroCompletedSessions: number;
  pomodoroFreePlayUntil: number;
  goalExamName: string;
  goalExamDate: string;
  goalDailyXpTarget: number;
  challengeHistory: ChallengeDuelRecord[];
  // Target Exam Preset, Input Strictness & Nexus Deep-Dive Modes
  targetExamPreset: TargetExamPresetId;
  inputStrictness: InputStrictnessMode;
  clearedLensIds: string[];
  clearedBridgeIds: string[];
  clearedRadioIds: string[];
  clearedCoopIds: string[];
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    mode: GameMode;
    causalitySubMode: CausalitySubMode;
    snapshotSubMode: SnapshotSubMode;
    forgeSubMode: ForgeSubMode;
    examSubMode: ExamSubMode;
    aiSubMode: AiSubMode;
    museumSubMode: MuseumSubMode;
    targetExamPreset: TargetExamPresetId;
    inputStrictness: InputStrictnessMode;
    heatmapEnabled: boolean;
    aiClearedCount: number;
    examClearedCount: number;
    examAutopsyCount: number;
    forgeDueCount: number;
    forgeFeverActive: boolean;
    forgeComboShield: boolean;
    year: number;
    eraId: string;
    masteryPercent: number;
    combo: number;
    syncLock: boolean;
    continuityMode: boolean;
    difficulty: DifficultyTier;
    subjectFilter: CurriculumSubject | 'all';
    themeFilter: ThemeTag | 'all';
    furigana: boolean;
    fontSize: FontSizeScale;
    highContrastMode: boolean;
    commuteMode: boolean;
    dismissedTipsCount: number;
    unlockedEras: number;
    loadedPacks: string[];
    codexUnlockedCount: number;
    xp: number;
    rankTitle: string;
    dailyStreak: number;
    activeTheme: TimelineThemeId;
    unlockedBadgesCount: number;
    museumRelicsCount: number;
    player: {
      era: string;
      year: number;
      shards: number;
      combo: number;
      mastery: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  jumpToYear(year: number): void;
  selectNode(nodeId: string): void;
  setMode(mode: GameMode): void;
  setCausalitySubMode(subMode: CausalitySubMode): void;
  setSnapshotSubMode(subMode: SnapshotSubMode): void;
  setForgeSubMode(subMode: ForgeSubMode): void;
  setExamSubMode(subMode: ExamSubMode): void;
  setAiSubMode(subMode: AiSubMode): void;
  setMuseumSubMode(subMode: MuseumSubMode): void;
  setTargetExamPreset(preset: TargetExamPresetId): void;
  setInputStrictness(mode: InputStrictnessMode): void;
  setTimelineTheme(theme: TimelineThemeId): void;
  toggleWeaknessHeatmap(): void;
  toggleSyncLock(): void;
  toggleContinuityMode(): void;
  setDifficulty(tier: DifficultyTier): void;
  setThemeFilter(theme: ThemeTag | 'all'): void;
  setSubjectFilter(subject: CurriculumSubject | 'all'): void;
  toggleFurigana(): void;
  setFontSize(size: FontSizeScale): void;
  toggleHighContrast(): void;
  toggleCommuteMode(): void;
  loadContentPack(pack: ContentPackJSON): { ok: boolean; error?: string };
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        onAutoSave?: (
          cb: (reason: string) => Record<string, unknown> | void,
          options?: { intervalMs?: number; key?: string }
        ) => () => void;
      };
      gamepad?: {
        setControls?: (...args: unknown[]) => void;
      };
    };
  }
}
