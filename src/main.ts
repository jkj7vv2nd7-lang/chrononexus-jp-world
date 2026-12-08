import * as THREE from 'three';
import { ChronoAudio } from './audio';
import { contentRegistry } from './data/contentLoader';
import { GameStateManager } from './gameState';
import { ChronoGlobe } from './globe';
import {
  AiSubMode,
  CausalitySubMode,
  ContentPackJSON,
  CurriculumSubject,
  DifficultyTier,
  ExamSubMode,
  ForgeSubMode,
  GameMode,
  HistoricalNode,
  InputStrictnessMode,
  MuseumSubMode,
  SnapshotSubMode,
  TargetExamPresetId,
  ThemeTag,
  TimelineThemeId,
} from './types';
import { ChronoUI } from './ui';

async function bootstrap(): Promise<void> {
  const globeMount = document.getElementById('globe-viewport');
  const uiRoot = document.getElementById('ui-overlay');
  if (!globeMount || !uiRoot) return;

  const audio = new ChronoAudio();
  const state = new GameStateManager();
  const globe = new ChronoGlobe(globeMount, (nodeId) => {
    audio.unlock();
    if (state.screen === 'playing' && state.selectNode(nodeId, true)) {
      audio.playTimeJump();
    }
  });

  const ui = new ChronoUI(uiRoot, state, globe, audio);

  audio.setVisualCueHandler((kind) => ui.flashVisualCue(kind));
  globe.setHoverHandler((node, x, y) => {
    if (node) audio.playHoverTick();
    ui.updatePinHoverTooltip(node, x, y);
  });

  const refreshGlobe = () => {
    globe.updateGeopolitics({
      year: state.targetYear,
      selectedNodeId: state.save.selectedNodeId,
      syncLock: state.save.syncLockEnabled,
      continuityMode: state.save.continuityModeEnabled,
      continuityArcId: state.save.activeContinuityArcId,
      bridgeNodeId: state.highlightedBridgeNodeId,
      subjectFilter: state.save.activeSubjectFilter,
      themeFilter: state.save.activeThemeFilter,
      heatmapEnabled: state.save.weaknessHeatmapEnabled,
      eraHeatmapMetrics: state.getAllEraHeatmapMetrics(),
      highContrast: state.save.highContrastMode,
    });
  };

  // Sync globe overlays & audio reactions to state events
  state.on('timeJump', (node: HistoricalNode) => {
    audio.setEraYear(node.year);
    globe.triggerTimeJump(node, state.save.syncLockEnabled);
    refreshGlobe();
  });

  state.on('yearScrub', (yr: number) => {
    audio.setEraYear(yr);
    refreshGlobe();
  });
  state.on('syncLock', () => refreshGlobe());
  state.on('continuityMode', () => refreshGlobe());
  state.on('filterChange', () => refreshGlobe());
  state.on('heatmapToggle', () => refreshGlobe());
  state.on('heatmapUpdate', () => refreshGlobe());
  state.on('highContrast', () => refreshGlobe());
  state.on('commuteMode', (enabled: boolean) => {
    audio.setCommuteMode(enabled);
  });

  state.on('bossDefeat', () => {
    globe.triggerCameraShake(0.085);
    ui.triggerScreenShake();
  });

  state.on('bridgeHighlight', (node: HistoricalNode | null) => {
    refreshGlobe();
    if (node) {
      globe.focusOnBridge(node);
    }
  });

  state.on('contentUpdated', () => {
    globe.rebuildMarkers();
    refreshGlobe();
  });

  state.on('answer', ({ correct, combo }: { correct: boolean; combo: number }) => {
    if (correct) audio.playCorrect(combo);
    else audio.playWrong();
  });

  state.on('eraUnlock', () => {
    audio.playEraUnlock();
  });

  // Detect shared asynchronous Challenge Link (#duel=SEED or #coop=SEED)
  const rawHashOrSearch = `${window.location.search} ${window.location.hash}`;
  const duelMatch = rawHashOrSearch.match(/duel=([A-Za-z0-9\-:%]+)/);
  if (duelMatch) {
    state.pendingDuelSeed = decodeURIComponent(duelMatch[1]);
  }
  const coopMatch = rawHashOrSearch.match(/coop=([A-Za-z0-9\-:%]+)/);
  if (coopMatch) {
    state.pendingCoopSeed = decodeURIComponent(coopMatch[1]);
  }

  await state.init();
  audio.setEraYear(state.targetYear);
  audio.setCommuteMode(state.save.commuteMode);
  globe.rebuildMarkers();
  refreshGlobe();

  // Expose deterministic window.game handle for playtesting & debugging
  let paused = false;
  const syncWindowState = () => {
    const mastery = state.getOverallMasteryPercent();
    const era = state.getCurrentEra();
    const forgeStats = ui.getForgeHandleState();
    const rankInfo = state.getRankInfo();
    if (!window.game) return;
    window.game.state.screen = state.screen;
    window.game.state.score = state.save.chronoShards;
    window.game.state.mode = state.mode;
    window.game.state.causalitySubMode = state.causalitySubMode;
    window.game.state.snapshotSubMode = state.snapshotSubMode;
    window.game.state.forgeSubMode = state.forgeSubMode;
    window.game.state.examSubMode = state.examSubMode;
    window.game.state.aiSubMode = state.aiSubMode;
    window.game.state.museumSubMode = state.museumSubMode;
    window.game.state.targetExamPreset = state.save.targetExamPreset;
    window.game.state.inputStrictness = state.save.inputStrictness;
    window.game.state.heatmapEnabled = state.save.weaknessHeatmapEnabled;
    window.game.state.aiClearedCount = state.save.clearedAiActivities.length;
    window.game.state.examClearedCount = state.save.clearedExamActivities.length;
    window.game.state.examAutopsyCount = state.save.examAutopsyLog.length;
    window.game.state.forgeDueCount = forgeStats.dueCount;
    window.game.state.forgeFeverActive = forgeStats.feverActive;
    window.game.state.forgeComboShield = forgeStats.comboShield;
    window.game.state.year = Math.round(state.targetYear);
    window.game.state.eraId = era.id;
    window.game.state.masteryPercent = mastery;
    window.game.state.combo = state.save.combo;
    window.game.state.syncLock = state.save.syncLockEnabled;
    window.game.state.continuityMode = state.save.continuityModeEnabled;
    window.game.state.difficulty = state.save.activeDifficulty;
    window.game.state.subjectFilter = state.save.activeSubjectFilter;
    window.game.state.themeFilter = state.save.activeThemeFilter;
    window.game.state.furigana = state.save.furiganaEnabled;
    window.game.state.fontSize = state.save.fontSize;
    window.game.state.highContrastMode = state.save.highContrastMode;
    window.game.state.commuteMode = state.save.commuteMode;
    window.game.state.dismissedTipsCount = state.save.dismissedTips.length;
    window.game.state.unlockedEras = state.save.unlockedEraIds.length;
    window.game.state.loadedPacks = contentRegistry.getLoadedPacks().map((p) => p.packId);
    window.game.state.codexUnlockedCount = state.save.completedNodeIds.length;
    window.game.state.xp = state.save.xp;
    window.game.state.rankTitle = rankInfo.current.title;
    window.game.state.dailyStreak = state.save.dailyStreak;
    window.game.state.activeTheme = state.save.activeTheme;
    window.game.state.unlockedBadgesCount = state.save.unlockedBadges.length;
    window.game.state.museumRelicsCount = state.save.museumUnlockedRelics.length;
    window.game.state.player = {
      era: era.name,
      year: Math.round(state.targetYear),
      shards: state.save.chronoShards,
      combo: state.save.combo,
      mastery,
    };
  };

  const initialForgeStats = ui.getForgeHandleState();
  const initialRank = state.getRankInfo();
  window.game = {
    state: {
      screen: state.screen,
      score: state.save.chronoShards,
      lives: 3,
      mode: state.mode,
      causalitySubMode: state.causalitySubMode,
      snapshotSubMode: state.snapshotSubMode,
      forgeSubMode: state.forgeSubMode,
      examSubMode: state.examSubMode,
      aiSubMode: state.aiSubMode,
      museumSubMode: state.museumSubMode,
      targetExamPreset: state.save.targetExamPreset,
      inputStrictness: state.save.inputStrictness,
      heatmapEnabled: state.save.weaknessHeatmapEnabled,
      aiClearedCount: state.save.clearedAiActivities.length,
      examClearedCount: state.save.clearedExamActivities.length,
      examAutopsyCount: state.save.examAutopsyLog.length,
      forgeDueCount: initialForgeStats.dueCount,
      forgeFeverActive: initialForgeStats.feverActive,
      forgeComboShield: initialForgeStats.comboShield,
      year: Math.round(state.targetYear),
      eraId: state.getCurrentEra().id,
      masteryPercent: state.getOverallMasteryPercent(),
      combo: state.save.combo,
      syncLock: state.save.syncLockEnabled,
      continuityMode: state.save.continuityModeEnabled,
      difficulty: state.save.activeDifficulty,
      subjectFilter: state.save.activeSubjectFilter,
      themeFilter: state.save.activeThemeFilter,
      furigana: state.save.furiganaEnabled,
      fontSize: state.save.fontSize,
      highContrastMode: state.save.highContrastMode,
      commuteMode: state.save.commuteMode,
      dismissedTipsCount: state.save.dismissedTips.length,
      unlockedEras: state.save.unlockedEraIds.length,
      loadedPacks: contentRegistry.getLoadedPacks().map((p) => p.packId),
      codexUnlockedCount: state.save.completedNodeIds.length,
      xp: state.save.xp,
      rankTitle: initialRank.current.title,
      dailyStreak: state.save.dailyStreak,
      activeTheme: state.save.activeTheme,
      unlockedBadgesCount: state.save.unlockedBadges.length,
      museumRelicsCount: state.save.museumUnlockedRelics.length,
      player: {
        era: state.getCurrentEra().name,
        year: Math.round(state.targetYear),
        shards: state.save.chronoShards,
        combo: state.save.combo,
        mastery: state.getOverallMasteryPercent(),
      },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        state.step(dt);
        ui.step(dt);
        globe.step(dt);
      }
      syncWindowState();
      globe.render();
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    startGame() {
      state.startGame();
      syncWindowState();
    },
    jumpToYear(year: number) {
      state.scrubToYear(year);
      syncWindowState();
    },
    selectNode(nodeId: string) {
      state.selectNode(nodeId, true);
      syncWindowState();
    },
    setMode(mode: GameMode) {
      state.setMode(mode);
      syncWindowState();
    },
    setCausalitySubMode(subMode: CausalitySubMode) {
      state.setCausalitySubMode(subMode);
      syncWindowState();
    },
    setSnapshotSubMode(subMode: SnapshotSubMode) {
      state.setSnapshotSubMode(subMode);
      syncWindowState();
    },
    setForgeSubMode(subMode: ForgeSubMode) {
      state.setForgeSubMode(subMode);
      syncWindowState();
    },
    setExamSubMode(subMode: ExamSubMode) {
      state.setExamSubMode(subMode);
      syncWindowState();
    },
    setAiSubMode(subMode: AiSubMode) {
      state.setAiSubMode(subMode);
      syncWindowState();
    },
    setMuseumSubMode(subMode: MuseumSubMode) {
      state.setMuseumSubMode(subMode);
      syncWindowState();
    },
    setTargetExamPreset(preset: TargetExamPresetId) {
      state.setTargetExamPreset(preset);
      syncWindowState();
    },
    setInputStrictness(mode: InputStrictnessMode) {
      state.setInputStrictness(mode);
      syncWindowState();
    },
    setTimelineTheme(theme: TimelineThemeId) {
      state.setTimelineTheme(theme);
      syncWindowState();
    },
    toggleWeaknessHeatmap() {
      state.toggleWeaknessHeatmap();
      syncWindowState();
    },
    toggleSyncLock() {
      state.toggleSyncLock();
      syncWindowState();
    },
    toggleContinuityMode() {
      state.toggleContinuityMode();
      syncWindowState();
    },
    setDifficulty(tier: DifficultyTier) {
      state.setDifficulty(tier);
      syncWindowState();
    },
    setThemeFilter(theme: ThemeTag | 'all') {
      state.setThemeFilter(theme);
      syncWindowState();
    },
    setSubjectFilter(subject: CurriculumSubject | 'all') {
      state.setSubjectFilter(subject);
      syncWindowState();
    },
    toggleFurigana() {
      state.toggleFurigana();
      syncWindowState();
    },
    setFontSize(size) {
      state.setFontSize(size);
      syncWindowState();
    },
    toggleHighContrast() {
      state.toggleHighContrast();
      syncWindowState();
    },
    toggleCommuteMode() {
      state.toggleCommuteMode();
      syncWindowState();
    },
    loadContentPack(pack: ContentPackJSON) {
      const res = state.loadContentPack(pack, false);
      syncWindowState();
      return res;
    },
  };

  state.on('change', syncWindowState);
  syncWindowState();

  // Keyboard shortcuts for fast desktop navigation
  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement | null;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLSelectElement ||
      target instanceof HTMLTextAreaElement ||
      target?.isContentEditable
    ) {
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'Escape') {
      if (ui.handleEscape()) return;
    }
    if (state.screen === 'title') {
      if (!ui.hasBlockingOverlay() && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        audio.unlock();
        audio.playTimeJump();
        state.startGame();
      }
      return;
    }
    if (state.screen !== 'playing') return;
    if (ui.hasBlockingOverlay()) return;
    if (ui.handleKeyDown(e)) return;
    if (e.key === 'ArrowRight') {
      state.scrubToYear(state.targetYear + 40);
      audio.playScrubTick();
    } else if (e.key === 'ArrowLeft') {
      state.scrubToYear(state.targetYear - 40);
      audio.playScrubTick();
    } else if (e.key.toLowerCase() === 's') {
      state.toggleSyncLock();
      audio.playSyncLock(state.save.syncLockEnabled);
    } else if (e.key.toLowerCase() === 'c') {
      state.toggleContinuityMode();
      audio.playSyncLock(state.save.continuityModeEnabled);
    } else if (e.key.toLowerCase() === 'f') {
      state.toggleFurigana();
      audio.playClick();
    } else if (e.key.toLowerCase() === 'g') {
      state.toggleGlossary();
      audio.playCardSnap();
    } else if (e.key.toLowerCase() === 'm') {
      state.toggleCommuteMode();
    }
  });

  const timer = new THREE.Timer();
  const loop = (time: number) => {
    requestAnimationFrame(loop);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    if (!paused) {
      state.step(dt);
      ui.step(dt);
      globe.step(dt);
      syncWindowState();
    }
    globe.render();
  };
  requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void bootstrap());
} else {
  void bootstrap();
}
