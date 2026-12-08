import EventEmitter from 'eventemitter3';
import { contentRegistry } from './data/contentLoader';
import { DIFFICULTY_DEFINITIONS } from './data/curriculumMetadata';
import { FORGE_FLASHCARDS } from './data/memoryForgeData';
import { BUILTIN_OPTIONAL_PACKS } from './data/samplePacks';
import {
  ACHIEVEMENT_BADGES,
  getLocalDateKey,
  getRankForXp,
  MUSEUM_RELICS,
  STREAK_REWARD_CALENDAR,
  TIMELINE_THEMES,
} from './data/progressionData';
import {
  DEFAULT_SAVE,
  exportSaveBackupJson,
  loadSave,
  parseSaveBackupJson,
  persistSave,
  registerAutoSave,
} from './platform';
import {
  AiSubMode,
  CausalitySubMode,
  ChallengeDuelRecord,
  ContentPackJSON,
  CurriculumSubject,
  CustomMnemonicCard,
  DifficultyTier,
  EraDefinition,
  ExamAutopsyRecord,
  ExamSubMode,
  FactReportRecord,
  ForgeSubMode,
  GameMode,
  GameScreen,
  HistoricalNode,
  InputStrictnessMode,
  MuseumSubMode,
  PlayerSave,
  Sm2CardRecord,
  SnapshotSubMode,
  TargetExamPresetId,
  ThemeTag,
  TimelineThemeId,
} from './types';

export interface ToastMessage {
  text: string;
  kind: 'gold' | 'cyan' | 'emerald' | 'crimson';
}

export interface ExamSession {
  active: boolean;
  finished: boolean;
  questionIndex: number;
  correctCount: number;
  timeRemaining: number;
  selectedOption: number | null;
}

export interface ForgeSession {
  itemIndex: number;
  options: string[];
  answered: boolean;
  wasCorrect: boolean;
  chosenOption: string | null;
}

export class GameStateManager extends EventEmitter {
  public screen: GameScreen = 'title';
  public mode: GameMode = 'explore';
  public causalitySubMode: CausalitySubMode = 'chain';
  public snapshotSubMode: SnapshotSubMode = 'diorama';
  public forgeSubMode: ForgeSubMode = 'srs';
  public examSubMode: ExamSubMode = 'source';
  public aiSubMode: AiSubMode = 'roundtable';
  public museumSubMode: MuseumSubMode = 'gallery';
  public pendingTargetedQuestEraId: string | null = null;
  public pendingDuelSeed: string | null = null;
  public pendingCoopSeed: string | null = null;
  public save: PlayerSave = structuredClone(DEFAULT_SAVE);

  // Smoothly animated year ticker state
  public displayYear: number = DEFAULT_SAVE.currentYear;
  public targetYear: number = DEFAULT_SAVE.currentYear;
  public timelineZoom = 1.0;

  // Drawer, popover & transient feedback
  public glossaryOpen = false;
  public highlightedBridgeNodeId: string | null = null;
  public activeSnapshotIndex = 1; // Starts on Classical Era Heian
  public answeredNodeFeedback: {
    nodeId: string;
    tier: DifficultyTier;
    correct: boolean;
    chosenIndex: number;
  } | null = null;
  public answeredSnapshotFeedback: { snapId: string; correct: boolean; chosenIndex: number } | null = null;

  public forgeSession: ForgeSession;
  public examSession: ExamSession = {
    active: false,
    finished: false,
    questionIndex: 0,
    correctCount: 0,
    timeRemaining: 120,
    selectedOption: null,
  };

  private unsubAutoSave: (() => void) | null = null;

  constructor() {
    super();
    this.forgeSession = this.buildForgeSession(0);
    contentRegistry.on('updated', () => {
      this.emit('contentUpdated');
      this.emit('change');
    });
  }

  public async init(): Promise<void> {
    this.save = await loadSave();
    // Restore any previously loaded built-in modular packs
    for (const pid of this.save.loadedPackIds) {
      const pack = BUILTIN_OPTIONAL_PACKS.find((p) => p.packId === pid);
      if (pack && !contentRegistry.isPackLoaded(pid)) {
        contentRegistry.loadPack(pack, true);
      }
    }
    // Edge-case state recovery: ensure selected node & era exist in current registry
    const allNodes = contentRegistry.getNodes();
    if (!this.save.selectedNodeId || !allNodes.some((n) => n.id === this.save.selectedNodeId)) {
      this.save.selectedNodeId = allNodes[0]?.id ?? null;
    }
    const allEras = contentRegistry.getEras();
    if (!allEras.some((e) => e.id === this.save.selectedEraId)) {
      this.save.selectedEraId = allEras[0]?.id ?? 'classical';
    }

    this.displayYear = this.save.currentYear;
    this.targetYear = this.save.currentYear;
    this.checkDailyStreakStatus();
    this.syncMuseumRelicUnlocks(true);
    this.syncThemeUnlocks(true);
    this.evaluateBadges(true);
    this.unsubAutoSave = registerAutoSave(() => this.save);
    this.emit('change');
  }

  public startGame(): void {
    if (this.screen === 'title') {
      this.screen = 'playing';
      this.mode = 'explore';
      this.emit('start');
      this.emit('change');
    }
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    this.emit('mode', mode);
    this.emit('change');
  }

  public setCausalitySubMode(subMode: CausalitySubMode): void {
    this.causalitySubMode = subMode;
    this.mode = 'causality';
    this.emit('causalitySubMode', subMode);
    this.emit('mode', 'causality');
    this.emit('change');
  }

  public setSnapshotSubMode(subMode: SnapshotSubMode): void {
    this.snapshotSubMode = subMode;
    this.mode = 'snapshot';
    this.emit('snapshotSubMode', subMode);
    this.emit('mode', 'snapshot');
    this.emit('change');
  }

  public setForgeSubMode(subMode: ForgeSubMode): void {
    this.forgeSubMode = subMode;
    this.mode = 'forge';
    this.emit('forgeSubMode', subMode);
    this.emit('mode', 'forge');
    this.emit('change');
  }

  public setExamSubMode(subMode: ExamSubMode): void {
    this.examSubMode = subMode;
    this.mode = 'exam';
    this.emit('examSubMode', subMode);
    this.emit('mode', 'exam');
    this.emit('change');
  }

  public setAiSubMode(subMode: AiSubMode): void {
    this.aiSubMode = subMode;
    this.mode = 'ai';
    this.emit('aiSubMode', subMode);
    this.emit('mode', 'ai');
    this.emit('change');
  }

  public setMuseumSubMode(subMode: MuseumSubMode): void {
    this.museumSubMode = subMode;
    this.mode = 'museum';
    this.emit('museumSubMode', subMode);
    this.emit('mode', 'museum');
    this.emit('change');
  }

  public setTargetExamPreset(preset: TargetExamPresetId): void {
    if (this.save.targetExamPreset === preset) return;
    this.save.targetExamPreset = preset;
    const labels: Record<TargetExamPresetId, string> = {
      common_test: 'Common Test (Data & Source Synthesis)',
      top_private: 'Top Private Universities (Deep Detail & Cultural Terms)',
      national_top: 'National Top-Tier (Macro-Causality & Essay)',
    };
    persistSave(this.save);
    this.emit('toast', {
      text: `🎯 Target Exam Preset: ${labels[preset]}`,
      kind: 'gold',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public setInputStrictness(mode: InputStrictnessMode): void {
    if (this.save.inputStrictness === mode) return;
    this.save.inputStrictness = mode;
    const labels: Record<InputStrictnessMode, string> = {
      tempo: '⚡ Tempo Mode (Multiple-Choice & Ordering)',
      balanced: '⚖️ Balanced Mode (MC + Core Term Typing/Tiles)',
      strict: '✍️ Private-University Strict Mode (Full Kanji/Katakana Input)',
    };
    persistSave(this.save);
    this.emit('toast', {
      text: `Input Strictness: ${labels[mode]}`,
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public awardNexusFeatureReward(
    bucket: 'lens' | 'bridge' | 'radio' | 'coop',
    activityId: string,
    shards: number,
    xp: number,
    label: string
  ): void {
    const arrMap = {
      lens: this.save.clearedLensIds,
      bridge: this.save.clearedBridgeIds,
      radio: this.save.clearedRadioIds,
      coop: this.save.clearedCoopIds,
    };
    const arr = arrMap[bucket];
    const firstClear = !arr.includes(activityId);
    if (firstClear) {
      arr.push(activityId);
    }
    const earnedShards = firstClear ? shards : Math.round(shards * 0.35);
    const earnedXp = firstClear ? xp : Math.round(xp * 0.4);
    this.save.chronoShards += earnedShards;
    this.save.combo += 1;
    this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
    this.awardXp(earnedXp, false);
    persistSave(this.save);
    this.emit('answer', { correct: true, combo: this.save.combo });
    this.emit('toast', {
      text: `${label} (+${earnedShards} Shards, +${earnedXp} XP)`,
      kind: 'emerald',
    } satisfies ToastMessage);
    this.emit('change');
  }

  /**
   * Selects a high-yield weak-spot node from the era where the player had the lowest
   * accuracy in previous sessions (with a smart default if no prior session exists).
   */
  public getWeakSpotWarmupTarget(): {
    era: EraDefinition;
    node: HistoricalNode;
    accuracyPct: number;
    regionLabel: string;
    isDefault: boolean;
  } {
    const eras = contentRegistry.getEras();
    const nodes = contentRegistry.getNodes();
    const byEra = this.save.weaknessProfile?.byEra ?? {};

    let weakestEraId: string | null = null;
    let lowestAcc = 101;
    let hasAttempted = false;

    for (const era of eras) {
      const m = byEra[era.id];
      if (m && m.attempts > 0) {
        hasAttempted = true;
        const acc = Math.round((m.correct / Math.max(1, m.attempts)) * 100);
        if (acc < lowestAcc) {
          lowestAcc = acc;
          weakestEraId = era.id;
        }
      }
    }

    const chosenEra =
      eras.find((e) => e.id === weakestEraId) ??
      eras.find((e) => e.id === 'early-modern') ??
      eras[0];

    const eraNodes = nodes.filter((n) => n.eraId === chosenEra.id);
    const uncompleted = eraNodes.find((n) => !this.save.completedNodeIds.includes(n.id));
    const chosenNode = uncompleted ?? eraNodes[0] ?? nodes[0];

    return {
      era: chosenEra,
      node: chosenNode,
      accuracyPct: hasAttempted ? lowestAcc : 62,
      regionLabel: chosenNode.region ?? (chosenNode.track === 'japan' ? 'Japan' : 'Global'),
      isDefault: !hasAttempted,
    };
  }

  public jumpIntoEraCampaign(eraId: string, preferredNodeId?: string): void {
    const eras = contentRegistry.getEras();
    const era = eras.find((e) => e.id === eraId) ?? eras[0];
    if (!this.save.unlockedEraIds.includes(era.id)) {
      this.save.unlockedEraIds.push(era.id);
    }
    this.save.selectedEraId = era.id;
    const nodes = contentRegistry.getNodes().filter((n) => n.eraId === era.id);
    const targetNode =
      (preferredNodeId ? nodes.find((n) => n.id === preferredNodeId) : undefined) ?? nodes[0];
    this.screen = 'playing';
    this.mode = 'campaign';
    if (targetNode) {
      this.save.selectedNodeId = targetNode.id;
      this.targetYear = targetNode.year;
      this.displayYear = targetNode.year;
      this.save.currentYear = targetNode.year;
      this.emit('timeJump', targetNode);
    }
    persistSave(this.save);
    this.emit('mode', 'campaign');
    this.emit('change');
  }

  // ==================== PROGRESSION, RETENTION & FOCUS SUITE ====================

  public getRankInfo() {
    return getRankForXp(this.save.xp);
  }

  public awardXp(amount: number, silent = false): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const prevRank = getRankForXp(this.save.xp).current;
    const today = getLocalDateKey();
    if (this.save.dailyXpDate !== today) {
      this.save.dailyXpDate = today;
      this.save.dailyXpEarned = 0;
    }
    this.save.xp += Math.round(amount);
    this.save.dailyXpEarned += Math.round(amount);
    const nextRank = getRankForXp(this.save.xp).current;
    if (nextRank.level > prevRank.level) {
      if (this.save.equippedTitle === prevRank.title) {
        this.save.equippedTitle = nextRank.title;
      }
      if (!silent) {
        this.emit('eraUnlock', null);
        this.emit('toast', {
          text: `Rank Up! ${nextRank.icon} ${nextRank.title} (${nextRank.perk})`,
          kind: 'gold',
        } satisfies ToastMessage);
      }
    }
    this.syncThemeUnlocks(silent);
    this.syncMuseumRelicUnlocks(silent);
    this.evaluateBadges(silent);
    persistSave(this.save);
  }

  public syncMuseumRelicUnlocks(silent = false): void {
    const unlocked = new Set(this.save.museumUnlockedRelics);
    const mastery = this.getOverallMasteryPercent();
    const rankLevel = this.getRankInfo().current.level;
    let newlyUnlocked = 0;

    for (const relic of MUSEUM_RELICS) {
      if (unlocked.has(relic.id)) continue;
      let qualifies = Boolean(relic.starterUnlocked);
      if (relic.id === 'relic_chrono_prism') {
        qualifies = mastery >= 50 || rankLevel >= 4;
      } else {
        const eraUnlocked = this.save.unlockedEraIds.includes(relic.eraId);
        const eraMastery = this.getEraMasteryPercent(relic.eraId);
        if (eraUnlocked && relic.eraId !== 'prehistoric' && relic.eraId !== 'classical') {
          qualifies = true;
        }
        if (eraMastery >= 25) qualifies = true;
      }
      if (qualifies) {
        unlocked.add(relic.id);
        newlyUnlocked += 1;
        if (!silent) {
          this.emit('toast', {
            text: `Museum Relic Unlocked: ${relic.icon} ${relic.title}!`,
            kind: 'gold',
          } satisfies ToastMessage);
        }
      }
    }
    if (newlyUnlocked > 0) {
      this.save.museumUnlockedRelics = Array.from(unlocked);
      persistSave(this.save);
    }
  }

  public setMuseumPedestal(slotIndex: number, relicId: string | null): void {
    if (slotIndex < 0 || slotIndex >= 6) return;
    if (relicId && !this.save.museumUnlockedRelics.includes(relicId)) return;
    // If relic is already placed in another slot, clear that slot to avoid duplicates
    if (relicId) {
      for (let i = 0; i < this.save.museumPedestals.length; i++) {
        if (this.save.museumPedestals[i] === relicId) {
          this.save.museumPedestals[i] = null;
        }
      }
    }
    this.save.museumPedestals[slotIndex] = relicId;
    this.evaluateBadges(false);
    persistSave(this.save);
    this.emit('change');
  }

  public unlockRelicWithShards(relicId: string): boolean {
    if (this.save.museumUnlockedRelics.includes(relicId)) return true;
    const relic = MUSEUM_RELICS.find((r) => r.id === relicId);
    if (!relic) return false;
    const cost = 90;
    if (this.save.chronoShards < cost) {
      this.emit('toast', {
        text: `Need ${cost} Chrono-Shards to acquire ${relic.title} early`,
        kind: 'crimson',
      } satisfies ToastMessage);
      return false;
    }
    this.save.chronoShards -= cost;
    this.save.museumUnlockedRelics.push(relic.id);
    this.awardXp(30, false);
    this.emit('eraUnlock', null);
    this.emit('toast', {
      text: `Relic Acquired for Chrono-Museum: ${relic.icon} ${relic.title}!`,
      kind: 'emerald',
    } satisfies ToastMessage);
    persistSave(this.save);
    this.emit('change');
    return true;
  }

  public checkDailyStreakStatus(): void {
    const last = this.save.lastDailyDate;
    if (!last) return;
    const today = getLocalDateKey();
    if (last === today) return;
    const lastDate = new Date(`${last}T00:00:00`);
    const todayDate = new Date(`${today}T00:00:00`);
    const diffDays = Math.round((todayDate.getTime() - lastDate.getTime()) / 86400000);
    if (diffDays >= 2) {
      this.save.streakBrokenPending = true;
    }
  }

  public completeDailyMystery(dateKey: string, shards: number, xp: number): void {
    const alreadyDone = this.save.completedDailyDates.includes(dateKey);
    if (!alreadyDone) {
      const wasBroken = this.save.streakBrokenPending;
      this.save.completedDailyDates.push(dateKey);
      this.save.lastDailyDate = dateKey;
      this.save.streakBrokenPending = false;
      this.save.dailyStreak = wasBroken ? 1 : this.save.dailyStreak + 1;
      this.save.bestStreak = Math.max(this.save.bestStreak, this.save.dailyStreak);
      this.save.chronoShards += shards;
      this.awardXp(xp, false);
      this.unlockBadge('daily_detective');
      // Check streak calendar rewards
      for (const tier of STREAK_REWARD_CALENDAR) {
        if (
          this.save.dailyStreak >= tier.day &&
          !this.save.claimedStreakRewards.includes(tier.day)
        ) {
          this.save.claimedStreakRewards.push(tier.day);
          this.save.chronoShards += tier.shardsBonus;
          if (tier.freezeBonus) {
            this.save.streakFreezes += tier.freezeBonus;
          }
          this.emit('toast', {
            text: `Streak Milestone Day ${tier.day}: ${tier.rewardDesc}!`,
            kind: 'gold',
          } satisfies ToastMessage);
        }
      }
      persistSave(this.save);
      this.emit('answer', { correct: true, combo: this.save.combo + 1 });
      this.emit('change');
    }
  }

  public triggerSimulatedMissedDay(): void {
    this.save.streakBrokenPending = true;
    persistSave(this.save);
    this.emit('toast', {
      text: 'Simulated missed study day — Use a Streak Freeze or clear the Recovery Quest!',
      kind: 'crimson',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public useStreakFreeze(): boolean {
    if (!this.save.streakBrokenPending) {
      this.emit('toast', {
        text: 'Your streak is already active — no Streak Freeze needed!',
        kind: 'cyan',
      } satisfies ToastMessage);
      return false;
    }
    if (this.save.streakFreezes <= 0) {
      this.emit('toast', {
        text: 'No Streak Freezes left — Clear the 3-question Recovery Quest instead!',
        kind: 'crimson',
      } satisfies ToastMessage);
      return false;
    }
    this.save.streakFreezes -= 1;
    this.save.streakBrokenPending = false;
    this.save.lastDailyDate = getLocalDateKey();
    this.unlockBadge('phoenix_streak');
    this.awardXp(40, false);
    persistSave(this.save);
    this.emit('toast', {
      text: `❄️ Streak Freeze activated! Your ${this.save.dailyStreak}-day streak is protected.`,
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
    return true;
  }

  public completeStreakRecoveryQuest(perfect: boolean): void {
    if (!this.save.streakBrokenPending) return;
    this.save.streakBrokenPending = false;
    this.save.lastDailyDate = getLocalDateKey();
    this.save.dailyStreak = Math.max(1, this.save.dailyStreak);
    this.save.chronoShards += 50;
    this.awardXp(85, false);
    this.unlockBadge('phoenix_streak');
    if (perfect) {
      this.unlockBadge('zero_miss_bakumatsu');
    }
    persistSave(this.save);
    this.emit('eraUnlock', null);
    this.emit('toast', {
      text: `🔥 Streak Repaired! ${this.save.dailyStreak}-day streak restored (+85 XP, +50 Shards)`,
      kind: 'emerald',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public recordGhostRivalMatch(won: boolean, score: number, perfect: boolean): void {
    this.save.ghostRivalMatches += 1;
    this.save.ghostRivalBestScore = Math.max(this.save.ghostRivalBestScore, score);
    const shards = won ? 85 : 35;
    const xp = won ? 130 : 55;
    this.save.chronoShards += shards;
    if (won) {
      this.save.ghostRivalWins += 1;
      this.unlockBadge('ghost_slayer');
    }
    if (perfect) {
      this.unlockBadge('zero_miss_bakumatsu');
    }
    this.awardXp(xp, false);
    persistSave(this.save);
    this.emit('toast', {
      text: won
        ? `👻 Defeated AI Ghost Rival! (+${xp} XP, +${shards} Shards)`
        : `Ghost Rival finished ahead — Good sprint! (+${xp} XP, +${shards} Shards)`,
      kind: won ? 'gold' : 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public syncThemeUnlocks(silent = false): void {
    const rankLevel = this.getRankInfo().current.level;
    let changed = false;
    for (const theme of TIMELINE_THEMES) {
      if (
        !this.save.unlockedThemes.includes(theme.id) &&
        (rankLevel >= theme.unlockRankLevel || this.save.xp >= theme.unlockXp)
      ) {
        this.save.unlockedThemes.push(theme.id);
        changed = true;
        if (!silent) {
          this.emit('toast', {
            text: `🎨 Theme Unlocked: ${theme.name}! Switch anytime in Profile & Themes.`,
            kind: 'gold',
          } satisfies ToastMessage);
        }
      }
    }
    if (changed) persistSave(this.save);
  }

  public setTimelineTheme(themeId: TimelineThemeId): boolean {
    if (!this.save.unlockedThemes.includes(themeId)) {
      return false;
    }
    this.save.activeTheme = themeId;
    if (themeId !== 'default') {
      this.unlockBadge('theme_connoisseur');
    }
    persistSave(this.save);
    this.emit('themeChange', themeId);
    this.emit('change');
    return true;
  }

  public unlockThemeWithShards(themeId: TimelineThemeId): boolean {
    if (this.save.unlockedThemes.includes(themeId)) {
      return this.setTimelineTheme(themeId);
    }
    const def = TIMELINE_THEMES.find((t) => t.id === themeId);
    if (!def) return false;
    if (this.save.chronoShards < def.unlockShards) {
      this.emit('toast', {
        text: `Need ${def.unlockShards} Chrono-Shards (or Rank ${def.unlockRankLevel}) for ${def.name}`,
        kind: 'crimson',
      } satisfies ToastMessage);
      return false;
    }
    this.save.chronoShards -= def.unlockShards;
    this.save.unlockedThemes.push(themeId);
    this.save.activeTheme = themeId;
    this.unlockBadge('theme_connoisseur');
    this.emit('eraUnlock', null);
    this.emit('toast', {
      text: `🎨 Unlocked & Activated: ${def.name}!`,
      kind: 'emerald',
    } satisfies ToastMessage);
    persistSave(this.save);
    this.emit('themeChange', themeId);
    this.emit('change');
    return true;
  }

  public updateProfile(name: string, crestId: string, title: string): void {
    const cleanName = name.trim().slice(0, 24);
    if (cleanName.length > 0) this.save.profileName = cleanName;
    this.save.profileCrestId = crestId;
    this.save.equippedTitle = title;
    persistSave(this.save);
    this.emit('toast', {
      text: `Profile Card updated: ${this.save.profileName} • ${this.save.equippedTitle}`,
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public unlockBadge(badgeId: string, silent = false): boolean {
    if (this.save.unlockedBadges.includes(badgeId)) return false;
    const def = ACHIEVEMENT_BADGES.find((b) => b.id === badgeId);
    if (!def) return false;
    this.save.unlockedBadges.push(badgeId);
    this.save.chronoShards += def.shardsReward;
    this.save.xp += def.xpReward;
    const today = getLocalDateKey();
    if (this.save.dailyXpDate !== today) {
      this.save.dailyXpDate = today;
      this.save.dailyXpEarned = 0;
    }
    this.save.dailyXpEarned += def.xpReward;
    if (!silent) {
      this.emit('toast', {
        text: `🏅 Badge Unlocked: ${def.icon} ${def.title} (+${def.xpReward} XP)`,
        kind: 'gold',
      } satisfies ToastMessage);
    }
    persistSave(this.save);
    return true;
  }

  public evaluateBadges(silent = false): void {
    const placedCount = this.save.museumPedestals.filter(Boolean).length;
    if (placedCount >= 4) {
      this.unlockBadge('museum_curator', silent);
    }
    if (
      this.save.discoveredSyncIds.length >= 2 ||
      this.save.completedNodeIds.includes('jp_heian') ||
      this.save.completedNodeIds.includes('wd_abbasid')
    ) {
      this.unlockBadge('silk_road_navigator', silent);
    }
    if (this.save.bestCombo >= 10 || this.save.discoveredSyncIds.length >= 10) {
      this.unlockBadge('synchronized_mind', silent);
    }
    if (this.save.activeTheme !== 'default') {
      this.unlockBadge('theme_connoisseur', silent);
    }
  }

  public completePomodoroSession(): void {
    this.save.pomodoroCompletedSessions += 1;
    this.save.pomodoroFreePlayUntil = Date.now() + 5 * 60 * 1000;
    this.save.chronoShards += 90;
    this.awardXp(150, false);
    this.unlockBadge('deep_focus_sage');
    persistSave(this.save);
    this.emit('eraUnlock', null);
    this.emit('toast', {
      text: '🕯️ Focus Block Complete! 5:00 Free-Play unlocked in Era Snapshot & Chrono-Museum (+150 XP)',
      kind: 'emerald',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public getPomodoroFreePlayRemainingSec(): number {
    return Math.max(0, Math.ceil((this.save.pomodoroFreePlayUntil - Date.now()) / 1000));
  }

  public updateGoalSettings(examName: string, examDate: string, dailyXpTarget: number): void {
    const clean = examName.trim().slice(0, 42);
    if (clean.length > 0) this.save.goalExamName = clean;
    if (/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
      this.save.goalExamDate = examDate;
    }
    if (Number.isFinite(dailyXpTarget)) {
      this.save.goalDailyXpTarget = Math.max(50, Math.min(1000, Math.round(dailyXpTarget)));
    }
    persistSave(this.save);
    this.emit('toast', {
      text: `🎯 Goal updated: ${this.save.goalExamName} (${this.save.goalDailyXpTarget} XP/day)`,
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public getGoalCountdownSummary(): {
    examName: string;
    examDate: string;
    daysRemaining: number;
    dailyXpEarned: number;
    dailyXpTarget: number;
    pacePct: number;
    encouragement: string;
  } {
    const todayStr = getLocalDateKey();
    if (this.save.dailyXpDate !== todayStr) {
      this.save.dailyXpDate = todayStr;
      this.save.dailyXpEarned = 0;
    }
    const todayDate = new Date(`${todayStr}T00:00:00`);
    const targetDate = new Date(`${this.save.goalExamDate}T00:00:00`);
    const rawDays = Math.ceil((targetDate.getTime() - todayDate.getTime()) / 86400000);
    const daysRemaining = Math.max(0, Number.isFinite(rawDays) ? rawDays : 30);
    const target = Math.max(50, this.save.goalDailyXpTarget);
    const earned = this.save.dailyXpEarned;
    const pacePct = Math.min(100, Math.round((earned / target) * 100));
    const remaining = Math.max(0, target - earned);
    const encouragement =
      pacePct >= 100
        ? 'Daily XP goal cleared — You are ahead of schedule!'
        : pacePct >= 60
        ? `Strong momentum! Only ${remaining} XP left to hit today’s pace.`
        : `Steady step: ${remaining} XP to complete today’s target.`;
    return {
      examName: this.save.goalExamName,
      examDate: this.save.goalExamDate,
      daysRemaining,
      dailyXpEarned: earned,
      dailyXpTarget: target,
      pacePct,
      encouragement,
    };
  }

  public recordChallengeDuel(record: ChallengeDuelRecord): void {
    this.save.challengeHistory = [record, ...this.save.challengeHistory].slice(0, 20);
    const xp = 45 + record.score * 20;
    const shards = 30 + record.score * 12;
    this.save.chronoShards += shards;
    this.unlockBadge('duel_architect');
    if (record.score === record.total && record.total >= 5) {
      this.unlockBadge('zero_miss_bakumatsu');
    }
    this.awardXp(xp, false);
    persistSave(this.save);
    this.emit('toast', {
      text: `🔗 Duel ${record.seed} Complete (${record.score}/${record.total}) — +${xp} XP, +${shards} Shards`,
      kind: 'gold',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public launchTargetedStudyQuest(eraId?: string | null): void {
    this.pendingTargetedQuestEraId = eraId ?? null;
    this.setAiSubMode('quest');
    this.emit('launchStudyQuest', eraId ?? null);
  }

  public toggleWeaknessHeatmap(force?: boolean): void {
    this.save.weaknessHeatmapEnabled =
      force !== undefined ? force : !this.save.weaknessHeatmapEnabled;
    persistSave(this.save);
    this.emit('heatmapToggle', this.save.weaknessHeatmapEnabled);
    this.emit('toast', {
      text: this.save.weaknessHeatmapEnabled
        ? 'AI Weakness Heatmap ON — Red/Amber zones highlight exam blind spots'
        : 'AI Weakness Heatmap OFF',
      kind: this.save.weaknessHeatmapEnabled ? 'crimson' : 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public recordWeaknessSample(
    eraId: string | undefined,
    themes: ThemeTag[] | undefined,
    correct: boolean,
    recallSec = 7.5
  ): void {
    const safeSec = Math.max(1.5, Math.min(30, recallSec));
    if (eraId) {
      const prev = this.save.weaknessProfile.byEra[eraId] ?? {
        correct: 0,
        attempts: 0,
        totalRecallSec: 0,
      };
      this.save.weaknessProfile.byEra[eraId] = {
        correct: prev.correct + (correct ? 1 : 0),
        attempts: prev.attempts + 1,
        totalRecallSec: Number((prev.totalRecallSec + safeSec).toFixed(1)),
      };
    }
    if (themes && themes.length > 0) {
      for (const th of themes) {
        const prev = this.save.weaknessProfile.byTheme[th] ?? {
          correct: 0,
          attempts: 0,
          totalRecallSec: 0,
        };
        this.save.weaknessProfile.byTheme[th] = {
          correct: prev.correct + (correct ? 1 : 0),
          attempts: prev.attempts + 1,
          totalRecallSec: Number((prev.totalRecallSec + safeSec).toFixed(1)),
        };
      }
    }
    this.emit('heatmapUpdate');
  }

  public getEraWeaknessSummary(eraId: string): {
    accuracy: number;
    avgSec: number;
    severity: 'critical' | 'warn' | 'strong';
  } {
    const m = this.save.weaknessProfile.byEra[eraId];
    if (!m || m.attempts === 0) {
      return { accuracy: 70, avgSec: 7.0, severity: 'warn' };
    }
    const accuracy = Math.round((m.correct / m.attempts) * 100);
    const avgSec = Number((m.totalRecallSec / m.attempts).toFixed(1));
    const severity =
      accuracy < 60 || avgSec >= 10.5 ? 'critical' : accuracy < 78 || avgSec >= 8.5 ? 'warn' : 'strong';
    return { accuracy, avgSec, severity };
  }

  public getThemeWeaknessSummary(theme: ThemeTag): {
    accuracy: number;
    avgSec: number;
    severity: 'critical' | 'warn' | 'strong';
  } {
    const m = this.save.weaknessProfile.byTheme[theme];
    if (!m || m.attempts === 0) {
      return { accuracy: 70, avgSec: 7.0, severity: 'warn' };
    }
    const accuracy = Math.round((m.correct / m.attempts) * 100);
    const avgSec = Number((m.totalRecallSec / m.attempts).toFixed(1));
    const severity =
      accuracy < 60 || avgSec >= 10.5 ? 'critical' : accuracy < 78 || avgSec >= 8.5 ? 'warn' : 'strong';
    return { accuracy, avgSec, severity };
  }

  public getAllEraHeatmapMetrics(): Record<
    string,
    { accuracy: number; avgSec: number; severity: 'critical' | 'warn' | 'strong' }
  > {
    const out: Record<
      string,
      { accuracy: number; avgSec: number; severity: 'critical' | 'warn' | 'strong' }
    > = {};
    for (const era of contentRegistry.getEras()) {
      out[era.id] = this.getEraWeaknessSummary(era.id);
    }
    return out;
  }

  public awardAiReward(activityId: string, baseShards: number, toastLabel: string): number {
    this.save.combo += 1;
    this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
    const alreadyCleared = this.save.clearedAiActivities.includes(activityId);
    const raw = alreadyCleared ? Math.max(15, Math.round(baseShards * 0.4)) : baseShards;
    const earned = raw;
    this.save.chronoShards += earned;
    if (!alreadyCleared) {
      this.save.clearedAiActivities.push(activityId);
    }
    this.checkMasteryUnlocks();
    this.awardXp(45, false);
    persistSave(this.save);
    this.emit('answer', { correct: true, combo: this.save.combo });
    this.emit('toast', {
      text: `${toastLabel} (+${earned} Chrono-Shards)`,
      kind: 'gold',
    } satisfies ToastMessage);
    this.emit('change');
    return earned;
  }

  public recordEssayBestScore(score: number): void {
    this.save.essayBestScore = Math.max(this.save.essayBestScore, Math.round(score));
    persistSave(this.save);
    this.emit('change');
  }

  public recordTeachBackBestScore(score: number): void {
    this.save.teachBackBestScore = Math.max(this.save.teachBackBestScore, Math.round(score));
    persistSave(this.save);
    this.emit('change');
  }

  public recordStudyQuestComplete(): void {
    this.save.studyQuestsCompleted += 1;
    persistSave(this.save);
    this.emit('change');
  }

  public awardExamReward(activityId: string, baseShards: number, toastLabel: string): number {
    this.save.combo += 1;
    this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
    const alreadyCleared = this.save.clearedExamActivities.includes(activityId);
    const comboMult = 1 + Math.min(this.save.combo - 1, 5) * 0.12;
    const raw = alreadyCleared ? Math.max(15, Math.round(baseShards * 0.35)) : baseShards;
    const earned = Math.round(raw * comboMult);
    this.save.chronoShards += earned;
    if (!alreadyCleared) {
      this.save.clearedExamActivities.push(activityId);
    }
    this.checkMasteryUnlocks();
    this.awardXp(45, false);
    persistSave(this.save);
    this.emit('answer', { correct: true, combo: this.save.combo });
    this.emit('toast', {
      text: `${toastLabel} (+${earned} Shards • Combo x${this.save.combo})`,
      kind: 'gold',
    } satisfies ToastMessage);
    this.emit('change');
    return earned;
  }

  public recordExamAutopsyMistake(entry: Omit<ExamAutopsyRecord, 'id' | 'timestamp'>): void {
    const rec: ExamAutopsyRecord = {
      ...entry,
      id: `aut_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    };
    this.save.examAutopsyLog = [
      rec,
      ...this.save.examAutopsyLog.filter((r) => r.questionId !== entry.questionId),
    ].slice(0, 60);
    this.save.combo = 0;
    persistSave(this.save);
    this.emit('answer', { correct: false, combo: 0 });
    this.emit('change');
  }

  public clearExamAutopsyLog(): void {
    this.save.examAutopsyLog = [];
    persistSave(this.save);
    this.emit('toast', {
      text: 'Post-Exam Autopsy diagnostic log cleared.',
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public recordMockExamBestScore(pct: number): void {
    this.save.examMockBestScore = Math.max(this.save.examMockBestScore, pct);
    this.save.examHighScore = Math.max(this.save.examHighScore, pct);
    persistSave(this.save);
    this.emit('change');
  }

  public saveSm2Review(cardId: string, record: Sm2CardRecord): void {
    this.save.sm2Records[cardId] = record;
    this.save.forgeTotalReviews += 1;
    if (record.repetitions >= 1 && !this.save.clearedForgeIds.includes(cardId)) {
      this.save.clearedForgeIds.push(cardId);
    }
    if (record.lastConfidence !== 'forgot') {
      this.save.missedCardIds = this.save.missedCardIds.filter((id) => id !== cardId);
      this.checkMasteryUnlocks();
      this.awardXp(20, false);
    }
    persistSave(this.save);
    this.emit('change');
  }

  public awardForgeDrillReward(shards: number, xp: number, drillCombo: number): void {
    this.save.chronoShards += Math.max(0, shards);
    this.save.forgeXp += Math.max(0, xp);
    this.save.combo = Math.max(this.save.combo, drillCombo);
    this.save.bestCombo = Math.max(this.save.bestCombo, drillCombo);
    this.checkMasteryUnlocks();
    if (xp > 0) {
      this.awardXp(xp, false);
    }
    persistSave(this.save);
    this.emit('change');
  }

  public recordMissedForgeCard(cardId: string): void {
    if (!this.save.missedCardIds.includes(cardId)) {
      this.save.missedCardIds.push(cardId);
      persistSave(this.save);
    }
  }

  public upsertCustomMnemonic(card: CustomMnemonicCard): void {
    const idx = this.save.customMnemonics.findIndex((m) => m.id === card.id);
    if (idx >= 0) {
      this.save.customMnemonics[idx] = card;
    } else {
      this.save.customMnemonics.unshift(card);
    }
    persistSave(this.save);
    this.emit('toast', {
      text: `💡 Saved Mnemonic Card: ${card.title}`,
      kind: 'gold',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public deleteCustomMnemonic(id: string): void {
    this.save.customMnemonics = this.save.customMnemonics.filter((m) => m.id !== id);
    persistSave(this.save);
    this.emit('change');
  }

  public recordRhythmBestScore(score: number): void {
    if (score > this.save.rhythmBestScore) {
      this.save.rhythmBestScore = score;
      persistSave(this.save);
      this.emit('change');
    }
  }

  public recordArtifactDiscovery(artifactId: string): boolean {
    if (this.save.discoveredArtifacts.includes(artifactId)) return false;
    this.save.discoveredArtifacts.push(artifactId);
    this.save.chronoShards += 10;
    persistSave(this.save);
    this.emit('toast', {
      text: 'Artifact Discovered! +10 Chrono-Shards',
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
    return true;
  }

  public awardSnapshotReward(
    activityId: string,
    baseShards: number,
    toastLabel: string,
    isArtifactExam = false
  ): number {
    this.save.combo += 1;
    this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
    const alreadyCleared = this.save.clearedSnapshotActivities.includes(activityId);
    const comboMult = 1 + Math.min(this.save.combo - 1, 5) * 0.12;
    const raw = alreadyCleared ? Math.max(15, Math.round(baseShards * 0.35)) : baseShards;
    const earned = Math.round(raw * comboMult);
    this.save.chronoShards += earned;
    if (!alreadyCleared) {
      this.save.clearedSnapshotActivities.push(activityId);
    }
    if (isArtifactExam && !this.save.collectedSnapshotIds.includes(activityId)) {
      this.save.collectedSnapshotIds.push(activityId);
    }
    this.checkMasteryUnlocks();
    this.awardXp(45, false);
    persistSave(this.save);
    this.emit('answer', { correct: true, combo: this.save.combo });
    this.emit('toast', {
      text: `${toastLabel} (+${earned} Shards • Combo x${this.save.combo})`,
      kind: isArtifactExam ? 'emerald' : 'gold',
    } satisfies ToastMessage);
    this.emit('change');
    return earned;
  }

  public resetComboOnMistake(): void {
    this.save.combo = 0;
    persistSave(this.save);
    this.emit('answer', { correct: false, combo: 0 });
    this.emit('change');
  }

  public awardCausalityReward(
    id: string,
    baseShards: number,
    toastLabel: string,
    isBoss = false
  ): number {
    this.save.combo += 1;
    this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
    const list = isBoss ? this.save.clearedBossIds : this.save.clearedCausalityIds;
    const alreadyCleared = list.includes(id);
    const earned = alreadyCleared ? Math.max(20, Math.round(baseShards * 0.35)) : baseShards;
    this.save.chronoShards += earned;
    if (!alreadyCleared) {
      list.push(id);
    }
    this.checkMasteryUnlocks();
    this.awardXp(45, false);
    persistSave(this.save);
    this.emit('toast', {
      text: `${toastLabel} (+${earned} Chrono-Shards)`,
      kind: isBoss ? 'gold' : 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
    return earned;
  }

  public recordSpeedRunScore(score: number): void {
    if (score > this.save.speedRunBestScore) {
      this.save.speedRunBestScore = score;
      persistSave(this.save);
      this.emit('change');
    }
  }

  public getCurrentEra(): EraDefinition {
    return contentRegistry.getEraByYear(this.targetYear);
  }

  public getSelectedNode(): HistoricalNode | undefined {
    return contentRegistry.getNodeById(this.save.selectedNodeId);
  }

  public isEraUnlocked(eraId: string): boolean {
    return this.save.unlockedEraIds.includes(eraId);
  }

  public nodeMatchesFilters(node: HistoricalNode): boolean {
    const sub = this.save.activeSubjectFilter;
    const thm = this.save.activeThemeFilter;
    if (sub !== 'all' && !(node.subjects ?? []).includes(sub)) return false;
    if (thm !== 'all' && !(node.themes ?? []).includes(thm)) return false;
    return true;
  }

  public getOverallMasteryPercent(): number {
    const allNodes = contentRegistry.getNodes();
    const allSnaps = contentRegistry.getSnapshots();
    const validNodeIds = new Set(allNodes.map((n) => n.id));
    const validSnapIds = new Set(allSnaps.map((s) => s.id));
    const validForgeIds = new Set(FORGE_FLASHCARDS.map((c) => c.id));

    const totalTasks = allNodes.length + allSnaps.length + FORGE_FLASHCARDS.length;
    const doneNodes = this.save.completedNodeIds.filter((id) => validNodeIds.has(id)).length;
    const doneSnaps = this.save.collectedSnapshotIds.filter((id) => validSnapIds.has(id)).length;
    const doneForge = this.save.clearedForgeIds.filter((id) => validForgeIds.has(id)).length;
    const completed = doneNodes + doneSnaps + doneForge;
    return Math.min(100, Math.round((completed / Math.max(1, totalTasks)) * 100));
  }

  public getEraMasteryPercent(eraId: string): number {
    const eraNodes = contentRegistry.getNodes().filter((n) => n.eraId === eraId);
    const eraSnaps = contentRegistry.getSnapshots().filter((s) => s.eraId === eraId);
    const total = eraNodes.length + eraSnaps.length;
    if (total === 0) return 0;
    const doneNodes = eraNodes.filter((n) => this.save.completedNodeIds.includes(n.id)).length;
    const doneSnaps = eraSnaps.filter((s) => this.save.collectedSnapshotIds.includes(s.id)).length;
    return Math.round(((doneNodes + doneSnaps) / total) * 100);
  }

  public scrubToYear(year: number): void {
    const clamped = Math.max(-10000, Math.min(2026, Math.round(year)));
    this.targetYear = clamped;
    this.displayYear = clamped;
    this.save.currentYear = clamped;
    const era = contentRegistry.getEraByYear(clamped);
    this.save.selectedEraId = era.id;
    this.emit('yearScrub', clamped);
    this.emit('change');
  }

  public selectNode(nodeId: string, openCampaign = false): boolean {
    const node = contentRegistry.getNodeById(nodeId);
    if (!node) return false;

    if (!this.isEraUnlocked(node.eraId)) {
      const era = contentRegistry.getEras().find((e) => e.id === node.eraId);
      if (era && this.save.chronoShards >= era.unlockCostShards) {
        this.unlockEraWithShards(era.id);
      } else {
        this.emit('toast', {
          text: `Era Locked — ${era?.unlockRequirementText ?? 'Earn more Mastery or Chrono-Shards!'}`,
          kind: 'crimson',
        } satisfies ToastMessage);
        return false;
      }
    }

    this.save.selectedNodeId = node.id;
    this.save.selectedEraId = node.eraId;
    this.targetYear = node.year;
    this.save.currentYear = node.year;
    this.answeredNodeFeedback = null;
    this.highlightedBridgeNodeId = null;

    if (openCampaign || this.mode === 'hub' || this.mode === 'syllabus' || this.mode === 'codex') {
      this.mode = 'campaign';
    }

    // Check Sync-Lock connection discovery bonus
    if (this.save.syncLockEnabled && node.syncPartnerId) {
      this.tryDiscoverSyncConnection(node);
    }

    persistSave(this.save);
    this.emit('timeJump', node);
    this.emit('change');
    return true;
  }

  public unlockEraWithShards(eraId: string): boolean {
    if (this.isEraUnlocked(eraId)) return true;
    const era = contentRegistry.getEras().find((e) => e.id === eraId);
    if (!era) return false;
    if (this.save.chronoShards < era.unlockCostShards) {
      this.emit('toast', {
        text: `Need ${era.unlockCostShards} Chrono-Shards to unlock ${era.name}`,
        kind: 'crimson',
      } satisfies ToastMessage);
      return false;
    }
    this.save.chronoShards -= era.unlockCostShards;
    this.save.unlockedEraIds.push(era.id);
    persistSave(this.save);
    this.emit('eraUnlock', era);
    this.emit('toast', {
      text: `Era Unlocked: ${era.name}!`,
      kind: 'emerald',
    } satisfies ToastMessage);
    this.emit('change');
    return true;
  }

  private tryDiscoverSyncConnection(node: HistoricalNode): void {
    if (!node.syncPartnerId) return;
    const pairKey = [node.id, node.syncPartnerId].sort().join('::');
    if (!this.save.discoveredSyncIds.includes(pairKey)) {
      this.save.discoveredSyncIds.push(pairKey);
      this.save.chronoShards += 35;
      this.emit('toast', {
        text: `Sync-Connection Discovered: ${node.syncConnectionTitle ?? 'Parallel Link'} (+35 Shards)`,
        kind: 'cyan',
      } satisfies ToastMessage);
    }
  }

  public toggleSyncLock(): void {
    this.save.syncLockEnabled = !this.save.syncLockEnabled;
    if (this.save.syncLockEnabled) {
      const node = this.getSelectedNode();
      if (node) {
        this.tryDiscoverSyncConnection(node);
      }
    }
    persistSave(this.save);
    this.emit('syncLock', this.save.syncLockEnabled);
    this.emit('change');
  }

  public toggleContinuityMode(): void {
    this.save.continuityModeEnabled = !this.save.continuityModeEnabled;
    persistSave(this.save);
    this.emit('continuityMode', this.save.continuityModeEnabled);
    if (this.save.continuityModeEnabled) {
      const arc = contentRegistry
        .getContinuityArcs()
        .find((a) => a.id === this.save.activeContinuityArcId);
      this.emit('toast', {
        text: `Continuity Mode ON — Tracing ${arc?.title ?? 'Long-Term Shift'}`,
        kind: 'gold',
      } satisfies ToastMessage);
    }
    this.emit('change');
  }

  public setContinuityArc(arcId: string): void {
    this.save.activeContinuityArcId = arcId;
    this.save.continuityModeEnabled = true;
    persistSave(this.save);
    this.emit('continuityMode', true);
    this.emit('change');
  }

  public highlightGlobalLocalBridge(nodeId: string): void {
    const next = this.highlightedBridgeNodeId === nodeId ? null : nodeId;
    this.highlightedBridgeNodeId = next;
    const node = contentRegistry.getNodeById(nodeId);
    this.emit('bridgeHighlight', next ? node : null);
    if (next && node?.globalLocalBridge) {
      this.emit('toast', {
        text: `Global-Local Bridge Active: ${node.globalLocalBridge.title}`,
        kind: 'cyan',
      } satisfies ToastMessage);
    }
    this.emit('change');
  }

  public setDifficulty(tier: DifficultyTier): void {
    if (this.save.activeDifficulty === tier) return;
    this.save.activeDifficulty = tier;
    this.answeredNodeFeedback = null;
    persistSave(this.save);
    this.emit('change');
  }

  public setSubjectFilter(subject: CurriculumSubject | 'all'): void {
    this.save.activeSubjectFilter = subject;
    persistSave(this.save);
    this.emit('filterChange');
    this.emit('change');
  }

  public setThemeFilter(theme: ThemeTag | 'all'): void {
    this.save.activeThemeFilter = theme;
    persistSave(this.save);
    this.emit('filterChange');
    this.emit('change');
  }

  public loadContentPack(
    pack: ContentPackJSON,
    builtIn = false
  ): { ok: boolean; error?: string } {
    const res = contentRegistry.loadPack(pack, builtIn);
    if (res.ok) {
      if (builtIn && !this.save.loadedPackIds.includes(pack.packId)) {
        this.save.loadedPackIds.push(pack.packId);
        persistSave(this.save);
      }
      this.emit('toast', {
        text: `Loaded Pack: ${pack.title} (+${res.info?.addedNodes ?? 0} nodes, ${res.info?.patchedNodes ?? 0} patches)`,
        kind: 'emerald',
      } satisfies ToastMessage);
    } else if (res.error) {
      this.emit('toast', {
        text: `Pack Error: ${res.error}`,
        kind: 'crimson',
      } satisfies ToastMessage);
    }
    return { ok: res.ok, error: res.error };
  }

  public toggleFurigana(): void {
    this.save.furiganaEnabled = !this.save.furiganaEnabled;
    persistSave(this.save);
    this.emit('change');
  }

  public setFontSize(size: 'sm' | 'md' | 'lg'): void {
    if (this.save.fontSize === size) return;
    this.save.fontSize = size;
    persistSave(this.save);
    this.emit('change');
  }

  public toggleHighContrast(force?: boolean): void {
    this.save.highContrastMode = force !== undefined ? force : !this.save.highContrastMode;
    persistSave(this.save);
    this.emit('highContrast', this.save.highContrastMode);
    this.emit('toast', {
      text: this.save.highContrastMode
        ? 'High-Contrast & Colorblind-Safe Palette ON'
        : 'Standard Neo-Museum Palette Restored',
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public toggleCommuteMode(force?: boolean): void {
    this.save.commuteMode = force !== undefined ? force : !this.save.commuteMode;
    this.save.muted = this.save.commuteMode;
    persistSave(this.save);
    this.emit('commuteMode', this.save.commuteMode);
    this.emit('toast', {
      text: this.save.commuteMode
        ? '🚆 Silent / Commute Mode ON — Audio muted, visual cues active'
        : '🔊 Audio Mode Restored — Era-adaptive soundscape active',
      kind: this.save.commuteMode ? 'cyan' : 'gold',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public dismissTip(tipId: string): void {
    if (!this.save.dismissedTips.includes(tipId)) {
      this.save.dismissedTips.push(tipId);
      persistSave(this.save);
      this.emit('change');
    }
  }

  public resetTips(): void {
    this.save.dismissedTips = [];
    persistSave(this.save);
    this.emit('toast', {
      text: 'Contextual onboarding tooltips reset — they will appear as you explore.',
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public toggleGlossary(force?: boolean): void {
    this.glossaryOpen = force !== undefined ? force : !this.glossaryOpen;
    this.emit('change');
  }

  public setTimelineZoom(nextZoom: number): void {
    this.timelineZoom = Math.max(0.75, Math.min(2.4, Number(nextZoom.toFixed(2))));
    this.emit('change');
  }

  public answerNodeQuestion(nodeId: string, chosenIndex: number): boolean {
    const node = contentRegistry.getNodeById(nodeId);
    if (!node) return false;
    const tier = this.save.activeDifficulty;
    if (
      this.answeredNodeFeedback?.nodeId === nodeId &&
      this.answeredNodeFeedback?.tier === tier &&
      this.answeredNodeFeedback?.correct
    ) {
      return true;
    }
    const question = contentRegistry.getQuestionForTier(node, tier);
    const correct = chosenIndex === question.correctIndex;
    this.answeredNodeFeedback = { nodeId, tier, correct, chosenIndex };
    this.recordWeaknessSample(node.eraId, node.themes, correct, correct ? 6.5 : 12.5);

    if (correct) {
      this.save.combo += 1;
      this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
      const alreadyDone = this.save.completedNodeIds.includes(nodeId);
      const completedTiers = this.save.completedNodeTiers[nodeId] ?? [];
      const tierAlreadyDone = completedTiers.includes(tier);

      const tierMeta = DIFFICULTY_DEFINITIONS.find((d) => d.id === tier);
      const tierMult = tierMeta?.rewardMultiplier ?? 1;
      const comboMult = 1 + Math.min(this.save.combo - 1, 5) * 0.15;
      const base = tierAlreadyDone ? Math.round(15 * tierMult) : question.shardsReward;
      const earned = Math.round(base * comboMult);
      this.save.chronoShards += earned;

      if (!alreadyDone) {
        this.save.completedNodeIds.push(nodeId);
      }
      if (!tierAlreadyDone) {
        this.save.completedNodeTiers[nodeId] = [...completedTiers, tier];
      }

      this.checkMasteryUnlocks();
      this.awardXp(45, false);
      this.emit('answer', { correct: true, combo: this.save.combo });
      if (node.kind === 'boss') {
        this.emit('bossDefeat', { name: node.title });
      }
      this.emit('toast', {
        text: !alreadyDone
          ? `Mastered & Logged to Chrono-Codex! +${earned} Shards (Combo x${this.save.combo})`
          : `${tierMeta?.label ?? 'Tier'} Cleared! +${earned} Shards (Combo x${this.save.combo})`,
        kind: 'gold',
      } satisfies ToastMessage);
    } else {
      this.save.combo = 0;
      this.emit('answer', { correct: false, combo: 0 });
    }

    persistSave(this.save);
    this.emit('change');
    return correct;
  }

  public selectSnapshot(index: number): void {
    const snaps = contentRegistry.getSnapshots();
    if (snaps.length === 0) return;
    this.activeSnapshotIndex = ((index % snaps.length) + snaps.length) % snaps.length;
    this.answeredSnapshotFeedback = null;
    this.emit('change');
  }

  public answerSnapshotQuestion(snapId: string, chosenIndex: number): boolean {
    const snap = contentRegistry.getSnapshots().find((s) => s.id === snapId);
    if (!snap) return false;
    if (
      this.answeredSnapshotFeedback?.snapId === snapId &&
      this.answeredSnapshotFeedback?.correct
    ) {
      return true;
    }
    const correct = chosenIndex === snap.question.correctIndex;
    this.answeredSnapshotFeedback = { snapId, correct, chosenIndex };
    this.recordWeaknessSample(snap.eraId, snap.themes, correct, correct ? 6.0 : 11.5);

    if (correct) {
      this.save.combo += 1;
      this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
      const already = this.save.collectedSnapshotIds.includes(snapId);
      const earned = already ? 15 : snap.question.shardsReward;
      this.save.chronoShards += earned;
      if (!already) {
        this.save.collectedSnapshotIds.push(snapId);
      }
      this.checkMasteryUnlocks();
      this.awardXp(45, false);
      this.emit('answer', { correct: true, combo: this.save.combo });
      this.emit('toast', {
        text: `Artifact Archived! +${earned} Chrono-Shards`,
        kind: 'emerald',
      } satisfies ToastMessage);
    } else {
      this.save.combo = 0;
      this.emit('answer', { correct: false, combo: 0 });
    }

    persistSave(this.save);
    this.emit('change');
    return correct;
  }

  private buildForgeSession(index: number): ForgeSession {
    const items = contentRegistry.getForgeItems();
    if (items.length === 0) {
      return {
        itemIndex: 0,
        options: [],
        answered: false,
        wasCorrect: false,
        chosenOption: null,
      };
    }
    const safeIdx = ((index % items.length) + items.length) % items.length;
    const item = items[safeIdx];
    const opts = [item.correctAnswer, ...item.distractors];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = (safeIdx * 7 + i * 13) % (i + 1);
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return {
      itemIndex: safeIdx,
      options: opts,
      answered: false,
      wasCorrect: false,
      chosenOption: null,
    };
  }

  public answerForge(choice: string): boolean {
    if (this.forgeSession.answered) return this.forgeSession.wasCorrect;
    const item = contentRegistry.getForgeItems()[this.forgeSession.itemIndex];
    if (!item) return false;
    const correct = choice === item.correctAnswer;
    this.forgeSession.answered = true;
    this.forgeSession.wasCorrect = correct;
    this.forgeSession.chosenOption = choice;

    if (correct) {
      this.save.combo += 1;
      this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
      const earned = 25 + Math.min(this.save.combo, 6) * 5;
      this.save.chronoShards += earned;
      if (!this.save.clearedForgeIds.includes(item.id)) {
        this.save.clearedForgeIds.push(item.id);
      }
      this.checkMasteryUnlocks();
      this.awardXp(30, false);
      this.emit('answer', { correct: true, combo: this.save.combo });
      this.emit('toast', {
        text: `Memory Forged! +${earned} Shards`,
        kind: 'cyan',
      } satisfies ToastMessage);
    } else {
      this.save.combo = 0;
      this.emit('answer', { correct: false, combo: 0 });
    }

    persistSave(this.save);
    this.emit('change');
    return correct;
  }

  public nextForgeItem(): void {
    this.forgeSession = this.buildForgeSession(this.forgeSession.itemIndex + 1);
    this.emit('change');
  }

  public startExam(): void {
    this.examSession = {
      active: true,
      finished: false,
      questionIndex: 0,
      correctCount: 0,
      timeRemaining: 120,
      selectedOption: null,
    };
    this.emit('change');
  }

  public answerExam(optionIdx: number): void {
    if (!this.examSession.active || this.examSession.selectedOption !== null) return;
    const q = contentRegistry.getExamQuestions()[this.examSession.questionIndex];
    if (!q) return;
    this.examSession.selectedOption = optionIdx;
    const correct = optionIdx === q.correctIndex;
    if (correct) {
      this.examSession.correctCount += 1;
      this.save.combo += 1;
      this.save.bestCombo = Math.max(this.save.bestCombo, this.save.combo);
      this.emit('answer', { correct: true, combo: this.save.combo });
    } else {
      this.save.combo = 0;
      this.emit('answer', { correct: false, combo: 0 });
    }
    this.emit('change');
  }

  public nextExamQuestion(): void {
    if (!this.examSession.active) return;
    const total = contentRegistry.getExamQuestions().length;
    if (this.examSession.questionIndex + 1 >= total) {
      this.finishExam();
    } else {
      this.examSession.questionIndex += 1;
      this.examSession.selectedOption = null;
      this.emit('change');
    }
  }

  private finishExam(): void {
    this.examSession.active = false;
    this.examSession.finished = true;
    const total = Math.max(1, contentRegistry.getExamQuestions().length);
    const pct = Math.round((this.examSession.correctCount / total) * 100);
    const reward = this.examSession.correctCount * 45 + (pct >= 80 ? 80 : 0);
    this.save.chronoShards += reward;
    this.save.examHighScore = Math.max(this.save.examHighScore, pct);
    this.checkMasteryUnlocks();
    if (this.examSession.correctCount > 0) {
      this.awardXp(45, false);
    }
    persistSave(this.save);
    this.emit('toast', {
      text: `Exam Complete (${pct}%) — Earned +${reward} Chrono-Shards!`,
      kind: 'gold',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public resetAllFilters(): void {
    this.save.activeSubjectFilter = 'all';
    this.save.activeThemeFilter = 'all';
    persistSave(this.save);
    this.emit('filterChange');
    this.emit('toast', {
      text: 'All subject & theme filters cleared — showing full timeline.',
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public completeOnboarding1868(): void {
    const firstTime = !this.save.onboarding1868Completed;
    this.save.onboarding1868Completed = true;
    this.save.causalityAttempts += 1;
    if (!this.save.unlockedEraIds.includes('modern')) {
      this.save.unlockedEraIds.push('modern');
    }
    if (firstTime) {
      this.save.chronoShards += 120;
      this.awardXp(100, false);
    }
    persistSave(this.save);
    this.emit('eraUnlock', null);
    this.emit('toast', {
      text: firstTime
        ? '🚀 1868 Meiji Dawn Mission Cleared! +120 Shards, +100 XP & Modern Era Unlocked!'
        : '🚀 1868 Meiji Dawn Mission Replayed!',
      kind: 'gold',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public completeDiagnosticPlacement(
    scorePct: number,
    tier: DifficultyTier,
    unlockEras: string[]
  ): void {
    const firstTime = !this.save.diagnosticCompleted;
    this.save.diagnosticCompleted = true;
    this.save.diagnosticScore = Math.max(this.save.diagnosticScore, scorePct);
    this.save.activeDifficulty = tier;
    for (const eid of unlockEras) {
      if (!this.save.unlockedEraIds.includes(eid)) {
        this.save.unlockedEraIds.push(eid);
      }
    }
    if (firstTime) {
      this.save.chronoShards += 80;
      this.awardXp(75, false);
    }
    persistSave(this.save);
    this.emit('eraUnlock', null);
    this.emit('toast', {
      text: `🎯 Placement Complete (${scorePct}%) — Difficulty set to ${tier.replace('_', ' ')}!`,
      kind: 'emerald',
    } satisfies ToastMessage);
    this.emit('change');
  }

  public submitFactReport(
    nodeId: string,
    contextTitle: string,
    category: FactReportRecord['category'],
    note: string
  ): FactReportRecord {
    const record: FactReportRecord = {
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      nodeId,
      contextTitle,
      category,
      note: note.trim().slice(0, 320),
      timestamp: Date.now(),
    };
    this.save.factReports = [record, ...this.save.factReports].slice(0, 100);
    persistSave(this.save);
    this.emit('toast', {
      text: `⚑ Report logged for ${nodeId} — Thank you for improving historical accuracy!`,
      kind: 'cyan',
    } satisfies ToastMessage);
    this.emit('change');
    return record;
  }

  public exportBackupJson(): string {
    return exportSaveBackupJson(this.save);
  }

  public importBackupJson(rawText: string): { ok: boolean; error?: string } {
    const res = parseSaveBackupJson(rawText);
    if (!res.ok || !res.save) {
      this.emit('toast', {
        text: `Import Failed: ${res.error ?? 'Invalid JSON'}`,
        kind: 'crimson',
      } satisfies ToastMessage);
      return { ok: false, error: res.error };
    }
    this.save = res.save;
    for (const pid of this.save.loadedPackIds) {
      const pack = BUILTIN_OPTIONAL_PACKS.find((p) => p.packId === pid);
      if (pack && !contentRegistry.isPackLoaded(pid)) {
        contentRegistry.loadPack(pack, true);
      }
    }
    const allNodes = contentRegistry.getNodes();
    if (!this.save.selectedNodeId || !allNodes.some((n) => n.id === this.save.selectedNodeId)) {
      this.save.selectedNodeId = allNodes[0]?.id ?? null;
    }
    const allEras = contentRegistry.getEras();
    if (!allEras.some((e) => e.id === this.save.selectedEraId)) {
      this.save.selectedEraId = allEras[0]?.id ?? 'classical';
    }
    this.displayYear = this.save.currentYear;
    this.targetYear = this.save.currentYear;
    this.answeredNodeFeedback = null;
    this.answeredSnapshotFeedback = null;
    this.checkDailyStreakStatus();
    this.syncMuseumRelicUnlocks(true);
    this.syncThemeUnlocks(true);
    this.evaluateBadges(true);
    persistSave(this.save);
    this.emit('themeChange', this.save.activeTheme);
    this.emit('commuteMode', this.save.commuteMode);
    this.emit('highContrast', this.save.highContrastMode);
    this.emit('filterChange');
    this.emit('heatmapToggle', this.save.weaknessHeatmapEnabled);
    this.emit('eraUnlock', null);
    this.emit('toast', {
      text: `💾 Save Backup Restored! (${this.save.xp} XP • ${this.save.chronoShards} Shards)`,
      kind: 'emerald',
    } satisfies ToastMessage);
    this.emit('change');
    return { ok: true };
  }

  private checkMasteryUnlocks(): void {
    const mastery = this.getOverallMasteryPercent();
    const thresholds: Array<[string, number]> = [
      ['feudal', 15],
      ['early-modern', 30],
      ['modern', 48],
      ['contemporary', 65],
    ];
    for (const [eraId, req] of thresholds) {
      if (mastery >= req && !this.save.unlockedEraIds.includes(eraId)) {
        this.save.unlockedEraIds.push(eraId);
        const era = contentRegistry.getEras().find((e) => e.id === eraId);
        if (era) {
          this.emit('eraUnlock', era);
          this.emit('toast', {
            text: `Mastery Milestone! Unlocked ${era.name}`,
            kind: 'emerald',
          } satisfies ToastMessage);
        }
      }
    }
  }

  private studyTimeAccum = 0;

  public step(dt: number): void {
    if (this.screen === 'playing') {
      this.studyTimeAccum += dt;
      if (this.studyTimeAccum >= 1) {
        const whole = Math.floor(this.studyTimeAccum);
        this.studyTimeAccum -= whole;
        this.save.totalStudySeconds += whole;
      }
    }

    const diff = this.targetYear - this.displayYear;
    if (Math.abs(diff) > 0.5) {
      this.displayYear += diff * Math.min(1, dt * 7.5);
      if (Math.abs(this.targetYear - this.displayYear) <= 1.2) {
        this.displayYear = this.targetYear;
      }
      this.emit('ticker', this.displayYear);
    }

    if (this.mode === 'exam' && this.examSession.active) {
      const prevSec = Math.ceil(this.examSession.timeRemaining);
      this.examSession.timeRemaining = Math.max(0, this.examSession.timeRemaining - dt);
      const nextSec = Math.ceil(this.examSession.timeRemaining);
      if (this.examSession.timeRemaining <= 0) {
        this.finishExam();
      } else if (nextSec !== prevSec) {
        this.emit('examTick', nextSec);
      }
    }
  }

  public dispose(): void {
    this.unsubAutoSave?.();
  }
}
