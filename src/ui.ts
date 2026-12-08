import { AiTutorStudioController } from './aiTutorStudio';
import { ChronoAudio, VisualCueKind } from './audio';
import { CausalityLabController } from './causalityLab';
import { contentRegistry } from './data/contentLoader';
import {
  CURRICULUM_SUBJECTS,
  DIFFICULTY_DEFINITIONS,
  THEME_DEFINITIONS,
} from './data/curriculumMetadata';
import { BUILTIN_OPTIONAL_PACKS } from './data/samplePacks';
import { FORGE_FLASHCARDS } from './data/memoryForgeData';
import { EraSnapshotController } from './eraSnapshot';
import { ExamArenaController } from './examArena';
import { GameStateManager, ToastMessage } from './gameState';
import { ChronoGlobe } from './globe';
import { MemoryForgeController } from './memoryForge';
import { NexusFeaturesController } from './nexusFeatures';
import { ProgressionSuiteController } from './progressionSuite';
import { renderSocraticTutorHtml } from './socraticTutor';
import {
  buildTermSpecFromNode,
  evaluateTermInput,
  SpellingCheckResult,
  STRICTNESS_META,
} from './spellingEngine';
import {
  buildCheatSheetMarkdown,
  DIAGNOSTIC_QUESTIONS,
  evaluateDiagnosticPlacement,
  MISSION_1868_QUIZ,
  MISSION_1868_STEPS,
  renderCheatSheetModalHtml,
} from './onboardingMission';
import {
  renderThemeMorphRibbonHtml,
  VERTICAL_THEME_THREADS,
  VerticalThemeThread,
} from './examSpecialModes';
import {
  LIFESPAN_MAX_YEAR,
  LIFESPAN_MIN_YEAR,
  MEET_QUIZ_QUESTIONS,
  renderLifespanInspectorCardHtml,
  renderLifespanRibbonHtml,
  renderLifespanTimelineHtml,
  renderMeetQuizModalHtml,
} from './lifespanOverlap';
import { escapeHtml, formatYear, renderRuby } from './textEngine';
import {
  AiSubMode,
  CausalitySubMode,
  ContentPackJSON,
  CurriculumSubject,
  DifficultyTier,
  ExamSubMode,
  FactReportRecord,
  FontSizeScale,
  ForgeSubMode,
  GameMode,
  HistoricalNode,
  InputStrictnessMode,
  MuseumSubMode,
  SnapshotSubMode,
  ThemeTag,
} from './types';
import {
  NuancePayload,
  renderCodexHtml,
  renderFrequencyBadge,
  renderNuancePopoverHtml,
  renderPublisherMatrix,
  renderSubjectBadges,
  renderSyllabusTrackerHtml,
  renderThemeBadges,
} from './uiComponents';

interface OnboardingTipDef {
  id: string;
  title: string;
  badge: string;
  body: string;
}

const ONBOARDING_TIPS: Record<string, OnboardingTipDef> = {
  tip_sync_lock: {
    id: 'tip_sync_lock',
    badge: 'SYNC-LOCK & TIMELINE',
    title: 'Explore Parallel History',
    body: 'Scrub or swipe the dual-track timeline to shift eras (and music!). Toggle <b>SYNC-LOCK</b> (<kbd class="cn-kbd">S</kbd>) to link simultaneous Japan & World events across the 3D globe.',
  },
  tip_causality_chain: {
    id: 'tip_causality_chain',
    badge: 'CAUSALITY CHAINS',
    title: 'Connect Cause → Effect',
    body: 'Select a cause card, pick a relation type, then click its historical consequence to trigger the 3D Domino chain across the globe.',
  },
  tip_primary_source: {
    id: 'tip_primary_source',
    badge: 'PRIMARY SOURCE HIGHLIGHTING',
    title: 'Read Historical Evidence',
    body: 'Inspect highlighted primary-source phrases and Kanbun clues to distinguish factual evidence from distractor interpretations.',
  },
  tip_memory_forge: {
    id: 'tip_memory_forge',
    badge: 'RAPID FLASHCARD DRILLING',
    title: 'Keyboard & SM-2 Shortcuts',
    body: 'Press <kbd class="cn-kbd">Space</kbd> / <kbd class="cn-kbd">Enter</kbd> to flip flashcards, and <kbd class="cn-kbd">1</kbd>–<kbd class="cn-kbd">3</kbd> to rate confidence instantly.',
  },
  tip_continuity_bridge: {
    id: 'tip_continuity_bridge',
    badge: 'CONTINUITY & 3D GLOBE',
    title: 'Long-Term Structural Arcs',
    body: 'Drag to orbit and pinch-to-zoom on the 3D globe. Click any glowing pin to time-jump straight to that historical turning point.',
  },
};

/**
 * Piecewise timeline scrubber mapping so 10,000 BCE -> 2026 CE
 * gives generous scrubbing resolution to every historical era.
 */
const TIMELINE_ANCHORS: Array<[number, number]> = [
  [0.0, -10000],
  [0.18, 250],
  [0.36, 900],
  [0.54, 1550],
  [0.72, 1860],
  [0.88, 1950],
  [1.0, 2026],
];

function sliderToYear(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  for (let i = 0; i < TIMELINE_ANCHORS.length - 1; i++) {
    const [t0, y0] = TIMELINE_ANCHORS[i];
    const [t1, y1] = TIMELINE_ANCHORS[i + 1];
    if (clamped >= t0 && clamped <= t1) {
      const local = (clamped - t0) / (t1 - t0);
      return Math.round(y0 + local * (y1 - y0));
    }
  }
  return 2026;
}

function yearToSlider(year: number): number {
  for (let i = 0; i < TIMELINE_ANCHORS.length - 1; i++) {
    const [t0, y0] = TIMELINE_ANCHORS[i];
    const [t1, y1] = TIMELINE_ANCHORS[i + 1];
    if (year >= y0 && year <= y1) {
      const local = (year - y0) / (y1 - y0);
      return t0 + local * (t1 - t0);
    }
  }
  return year < -10000 ? 0 : 1;
}

export class ChronoUI {
  private root: HTMLElement;
  private state: GameStateManager;
  private globe: ChronoGlobe;
  private audio: ChronoAudio;
  private causalityLab: CausalityLabController;
  private eraSnapshot: EraSnapshotController;
  private memoryForge: MemoryForgeController;
  private examArena: ExamArenaController;
  private aiStudio: AiTutorStudioController;
  private progressionSuite: ProgressionSuiteController;
  private nexusFeatures: NexusFeaturesController;

  // One-Tap Weak-Spot Warmup & Core-Term Input Strictness state
  private warmupChoice: number | null = null;
  private warmupXpAwarded = false;
  private campaignTermDraft = '';
  private campaignTermTiles: string[] = [];
  private campaignTermResult: { nodeId: string; res: SpellingCheckResult } | null = null;

  private titleOverlay!: HTMLElement;
  private hudBar!: HTMLElement;
  private modeStrip!: HTMLElement;
  private stagePanel!: HTMLElement;
  private panelReopenChip!: HTMLElement;
  private timelineDock!: HTMLElement;
  private glossaryDrawer!: HTMLElement;
  private settingsDrawer!: HTMLElement;
  private nuanceHost!: HTMLElement;
  private modalHost!: HTMLElement;
  private onboardHost!: HTMLElement;
  private pinTooltip!: HTMLElement;
  private visualCueOverlay!: HTMLElement;
  private toastContainer!: HTMLElement;

  private settingsOpen = false;
  private stageCollapsed = false;
  private timelineToolsExpanded = false;
  private lastModeRendered: GameMode | null = null;
  private cueTimeout: number | null = null;

  // Interactive Modal, Vertical Theme Morph & Lifespan Overlap state
  private activeModal: 'none' | 'mission1868' | 'diagnostic' | 'report' | 'backup' | 'cheatsheet' | 'meetquiz' = 'none';
  private mission1868Step = 0;
  private mission1868QuizChoice: number | null = null;
  private diagIdx = 0;
  private diagCorrect = 0;
  private diagChosen: number | null = null;
  private diagFinished = false;
  private reportTarget: { nodeId: string; title: string } | null = null;
  private themeMorphEnabled = false;
  private activeThemeMorphId: VerticalThemeThread['id'] = 'taxation_land';
  private themeMorphQuizOpen = false;
  private themeMorphQuizIdx = 0;
  private themeMorphQuizChosen: number | null = null;
  private lifespanOverlapEnabled = false;
  private selectedLifespanFigureId: string | null = null;
  private selectedLifespanOverlapId: string | null = null;
  private meetQuizIdx = 0;
  private meetQuizChosen: number | null = null;
  private meetQuizCorrectIds = new Set<string>();

  private glossarySearch = '';
  private glossaryEraFilter = 'all';
  private glossarySubjectFilter: CurriculumSubject | 'all' = 'all';
  private codexSearch = '';
  private codexSubjectFilter: CurriculumSubject | 'all' = 'all';
  private codexThemeFilter: ThemeTag | 'all' = 'all';
  private syllabusTab: 'progress' | 'analytics' | 'packs' = 'progress';
  private customPackJsonDraft = '';
  private activeNuance: NuancePayload | null = null;
  private campaignSocraticStep = 0;
  private campaignSocraticKey = '';

  constructor(root: HTMLElement, state: GameStateManager, globe: ChronoGlobe, audio: ChronoAudio) {
    this.root = root;
    this.state = state;
    this.globe = globe;
    this.audio = audio;

    this.causalityLab = new CausalityLabController(state, globe, audio, () => {
      if (this.state.mode === 'causality') {
        this.renderStagePanel();
      }
    });

    this.eraSnapshot = new EraSnapshotController(state, audio, () => {
      if (this.state.mode === 'snapshot') {
        this.renderStagePanel();
      }
    });

    this.memoryForge = new MemoryForgeController(state, audio, () => {
      if (this.state.mode === 'forge') {
        this.renderStagePanel();
      }
    });

    this.examArena = new ExamArenaController(state, globe, audio, () => {
      if (this.state.mode === 'exam') {
        this.renderStagePanel();
      }
    });

    this.aiStudio = new AiTutorStudioController(state, globe, audio, () => {
      if (this.state.mode === 'ai') {
        this.renderStagePanel();
      }
    });

    this.progressionSuite = new ProgressionSuiteController(state, globe, audio, () => {
      if (this.state.mode === 'museum') {
        this.renderStagePanel();
      }
    });

    this.nexusFeatures = new NexusFeaturesController(state, globe, audio, () => {
      if (
        this.state.mode === 'lens' ||
        this.state.mode === 'bridge' ||
        this.state.mode === 'radio' ||
        this.state.mode === 'coop'
      ) {
        this.renderStagePanel();
      }
    });

    this.buildShell();
    this.bindEvents();
    this.renderAll();
  }

  public step(dt: number): void {
    this.causalityLab.step(dt);
    this.eraSnapshot.step(dt);
    this.memoryForge.step(dt);
    this.examArena.step(dt);
    this.aiStudio.step(dt);
    this.progressionSuite.step(dt);
    this.nexusFeatures.step(dt);
  }

  public handleKeyDown(e: KeyboardEvent): boolean {
    return this.memoryForge.handleKeyDown(e);
  }

  public getForgeHandleState(): { dueCount: number; feverActive: boolean; comboShield: boolean } {
    return {
      dueCount: this.memoryForge.getDueCount(),
      feverActive: this.memoryForge.comboEngine.feverActive,
      comboShield: this.memoryForge.comboEngine.shieldCharges > 0,
    };
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <div id="visual-cue-overlay" class="visual-cue-overlay" aria-hidden="true"></div>
      <div id="title-overlay" class="title-overlay"></div>
      <header id="hud-bar" class="hud-bar hidden"></header>
      <nav id="mode-strip" class="mode-strip hidden"></nav>
      <aside id="stage-panel" class="stage-panel hidden"></aside>
      <button id="panel-reopen-chip" class="panel-reopen-chip hidden" title="Show Node Details">◀ Node Details</button>
      <section id="timeline-dock" class="timeline-dock hidden"></section>
      <aside id="glossary-drawer" class="glossary-drawer hidden"></aside>
      <aside id="settings-drawer" class="settings-drawer hidden"></aside>
      <div id="nuance-host" class="nuance-host hidden"></div>
      <div id="modal-host" class="nuance-host hidden"></div>
      <div id="onboard-host" class="onboard-host hidden"></div>
      <div id="pin-tooltip" class="pin-tooltip hidden" role="tooltip"></div>
      <div id="toast-container" class="toast-container"></div>
    `;

    this.visualCueOverlay = this.root.querySelector('#visual-cue-overlay')!;
    this.titleOverlay = this.root.querySelector('#title-overlay')!;
    this.hudBar = this.root.querySelector('#hud-bar')!;
    this.modeStrip = this.root.querySelector('#mode-strip')!;
    this.stagePanel = this.root.querySelector('#stage-panel')!;
    this.panelReopenChip = this.root.querySelector('#panel-reopen-chip')!;
    this.timelineDock = this.root.querySelector('#timeline-dock')!;
    this.glossaryDrawer = this.root.querySelector('#glossary-drawer')!;
    this.settingsDrawer = this.root.querySelector('#settings-drawer')!;
    this.nuanceHost = this.root.querySelector('#nuance-host')!;
    this.modalHost = this.root.querySelector('#modal-host')!;
    this.onboardHost = this.root.querySelector('#onboard-host')!;
    this.pinTooltip = this.root.querySelector('#pin-tooltip')!;
    this.toastContainer = this.root.querySelector('#toast-container')!;

    this.panelReopenChip.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.stageCollapsed = false;
      this.renderStagePanel();
    });

    // Delegated listener for any "Report Fact / Typo" button across questions & Codex
    this.root.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-report-node]');
      if (!btn) return;
      e.stopPropagation();
      this.audio.unlock();
      this.audio.playCardSnap();
      this.reportTarget = {
        nodeId: btn.dataset.reportNode ?? 'unknown_node',
        title: btn.dataset.reportTitle ?? btn.dataset.reportNode ?? 'Historical Entry',
      };
      this.activeModal = 'report';
      this.renderActiveModal();
    });
  }

  public flashVisualCue(kind: VisualCueKind): void {
    const el = this.visualCueOverlay;
    el.classList.remove('cue-gold', 'cue-cyan', 'cue-emerald', 'cue-crimson', 'cue-snap', 'cue-boss', 'cue-active');
    void el.offsetWidth;
    el.classList.add(`cue-${kind}`, 'cue-active');
    if (this.cueTimeout !== null) {
      window.clearTimeout(this.cueTimeout);
    }
    this.cueTimeout = window.setTimeout(() => {
      el.classList.remove('cue-active');
    }, 240);
  }

  public triggerScreenShake(): void {
    const shell = document.getElementById('app-shell');
    if (!shell) return;
    shell.classList.remove('screen-shake-boss');
    void shell.offsetWidth;
    shell.classList.add('screen-shake-boss');
    window.setTimeout(() => {
      shell.classList.remove('screen-shake-boss');
    }, 380);
  }

  public updatePinHoverTooltip(node: HistoricalNode | null, screenX: number, screenY: number): void {
    if (!node || this.state.screen !== 'playing') {
      this.pinTooltip.classList.add('hidden');
      return;
    }
    const trackLabel = node.track === 'japan' ? 'JAPAN' : 'WORLD';
    const trackCls = node.track === 'japan' ? 'badge-gold' : 'badge-cyan';
    this.pinTooltip.innerHTML = `
      <div class="pin-tt-head">
        <span class="track-badge ${trackCls}">${trackLabel}</span>
        <span class="pin-tt-yr">${node.yearLabel}</span>
      </div>
      <div class="pin-tt-title">${node.title}</div>
      <div class="pin-tt-loc">${node.locationName} • Click to Time-Jump</div>
    `;
    const clampedX = Math.min(window.innerWidth - 230, Math.max(12, screenX + 14));
    const clampedY = Math.min(window.innerHeight - 100, Math.max(72, screenY - 18));
    this.pinTooltip.style.left = `${clampedX}px`;
    this.pinTooltip.style.top = `${clampedY}px`;
    this.pinTooltip.classList.remove('hidden');
  }

  public handleEscape(): boolean {
    if (this.activeModal !== 'none') {
      this.activeModal = 'none';
      this.renderActiveModal();
      return true;
    }
    if (this.activeNuance) {
      this.closeNuance();
      return true;
    }
    if (this.settingsOpen) {
      this.settingsOpen = false;
      this.renderSettingsDrawer();
      return true;
    }
    if (this.state.glossaryOpen) {
      this.state.toggleGlossary(false);
      return true;
    }
    const activeTip = this.getActiveOnboardingTip();
    if (activeTip) {
      this.state.dismissTip(activeTip.id);
      return true;
    }
    return false;
  }

  private bindEvents(): void {
    this.state.on('change', () => this.renderAll());
    this.state.on('ticker', (yr: number) => {
      const el = this.timelineDock.querySelector('#year-ticker-value');
      if (el) el.textContent = formatYear(yr);
    });
    this.state.on('examTick', (sec: number) => {
      const el = this.stagePanel.querySelector('#exam-timer-val');
      if (el) el.textContent = `${sec}s`;
    });
    this.state.on('toast', (msg: ToastMessage) => this.showToast(msg));
  }

  public showToast(msg: ToastMessage): void {
    const el = document.createElement('div');
    el.className = `cn-toast toast-${msg.kind}`;
    el.textContent = msg.text;
    this.toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 220);
    }, 3000);
  }

  private openNuance(payload: NuancePayload): void {
    this.activeNuance = payload;
    this.renderNuancePopover();
  }

  private closeNuance(): void {
    this.activeNuance = null;
    this.renderNuancePopover();
  }

  public hasBlockingOverlay(): boolean {
    return (
      this.activeModal !== 'none' ||
      this.activeNuance !== null ||
      this.settingsOpen ||
      this.state.glossaryOpen
    );
  }

  public renderAll(): void {
    document.body.classList.toggle('furigana-off', !this.state.save.furiganaEnabled);
    document.body.classList.toggle('high-contrast', this.state.save.highContrastMode);
    document.body.classList.toggle('commute-mode', this.state.save.commuteMode);
    document.body.dataset.fontSize = this.state.save.fontSize;
    document.body.dataset.theme = this.state.save.activeTheme;
    document.body.classList.toggle(
      'continuity-open',
      this.state.screen === 'playing' && this.state.save.continuityModeEnabled
    );

    const isPlaying = this.state.screen === 'playing';
    this.titleOverlay.classList.toggle('hidden', isPlaying);
    this.hudBar.classList.toggle('hidden', !isPlaying);
    this.modeStrip.classList.toggle('hidden', !isPlaying);
    this.timelineDock.classList.toggle('hidden', !isPlaying);

    if (!isPlaying) {
      this.stagePanel.classList.add('hidden');
      this.panelReopenChip.classList.add('hidden');
      this.glossaryDrawer.classList.add('hidden');
      this.settingsDrawer.classList.add('hidden');
      this.nuanceHost.classList.add('hidden');
      this.onboardHost.classList.add('hidden');
      this.pinTooltip.classList.add('hidden');
      this.renderTitleScreen();
      this.renderActiveModal();
      return;
    }

    if (this.lastModeRendered !== this.state.mode) {
      this.stageCollapsed = false;
      if (this.state.mode !== 'explore' && this.state.mode !== 'campaign') {
        this.lifespanOverlapEnabled = false;
      }
      this.lastModeRendered = this.state.mode;
    }

    this.renderTopHud();
    this.renderModeStrip();
    this.renderStagePanel();
    this.renderTimelineDock();
    this.renderGlossaryDrawer();
    this.renderSettingsDrawer();
    this.renderNuancePopover();
    this.renderActiveModal();
    this.renderOnboardingTooltip();
  }

  private downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // Fallback for restricted sandbox environments
      navigator.clipboard?.writeText(content).catch(() => {});
    }
  }

  private renderActiveModal(): void {
    if (this.activeModal === 'none') {
      this.modalHost.classList.add('hidden');
      this.modalHost.innerHTML = '';
      return;
    }
    this.modalHost.classList.remove('hidden');

    if (this.activeModal === 'meetquiz') {
      this.modalHost.innerHTML = renderMeetQuizModalHtml(
        this.meetQuizIdx,
        this.meetQuizChosen,
        this.meetQuizCorrectIds
      );
      const close = () => {
        this.audio.playClick();
        this.activeModal = 'none';
        this.renderActiveModal();
      };
      this.modalHost.querySelector('#btn-close-modal')?.addEventListener('click', close);
      this.modalHost.querySelector('#modal-backdrop')?.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).id === 'modal-backdrop') close();
      });

      this.modalHost.querySelectorAll<HTMLButtonElement>('[data-lsq-jump]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.meetQuizIdx = Number(btn.dataset.lsqJump);
          this.meetQuizChosen = null;
          this.renderActiveModal();
        });
      });

      this.modalHost.querySelectorAll<HTMLButtonElement>('[data-lsq-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.meetQuizChosen !== null) return;
          this.audio.unlock();
          const chosen = Number(btn.dataset.lsqOpt);
          const q = MEET_QUIZ_QUESTIONS[this.meetQuizIdx % MEET_QUIZ_QUESTIONS.length];
          this.meetQuizChosen = chosen;
          const ok =
            q.kind === 'pair_yesno'
              ? (chosen === 0 && Boolean(q.canMeet)) || (chosen === 1 && !q.canMeet)
              : chosen === q.correctPairIndex;
          if (ok) {
            this.meetQuizCorrectIds.add(q.id);
            this.state.awardCausalityReward(
              `meetquiz_${q.id}`,
              q.shardsReward,
              `Lifespan Overlap Quiz Correct!`
            );
            this.audio.playCorrect(this.meetQuizCorrectIds.size);
          } else {
            this.audio.playWrong();
          }
          this.renderActiveModal();
          this.renderTimelineDock();
        });
      });

      this.modalHost.querySelector('#btn-lsq-next')?.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.meetQuizIdx = (this.meetQuizIdx + 1) % MEET_QUIZ_QUESTIONS.length;
        this.meetQuizChosen = null;
        this.renderActiveModal();
      });
      return;
    }

    if (this.activeModal === 'mission1868') {
      const st = MISSION_1868_STEPS[this.mission1868Step] ?? MISSION_1868_STEPS[0];
      const isQuizStep = this.mission1868Step === 3;
      const q = MISSION_1868_QUIZ;
      const answered = this.mission1868QuizChoice !== null;
      const correct = this.mission1868QuizChoice === q.correctIndex;

      this.modalHost.innerHTML = `
        <div class="nuance-backdrop" id="modal-backdrop">
          <div class="nuance-card mission-card" role="dialog" aria-label="1868 Guided Onboarding Mission">
            <div class="panel-header">
              <div>
                <div class="panel-kicker">🚀 3-MINUTE INTERACTIVE ONBOARDING • ${st.kicker}</div>
                <h3 class="panel-title">${st.title}</h3>
              </div>
              <button id="btn-close-modal" class="close-btn" title="Exit Mission">✕</button>
            </div>
            <div class="mission-progress-dots">
              ${MISSION_1868_STEPS.map(
                (s) =>
                  `<span class="m-dot ${s.step < this.mission1868Step ? 'done' : s.step === this.mission1868Step ? 'active' : ''}"></span>`
              ).join('')}
            </div>
            <p class="narrative-p" style="margin:10px 0 12px;">${st.body}</p>

            ${
              isQuizStep
                ? `
              <div class="quiz-options">
                ${q.options
                  .map((opt, idx) => {
                    let cls = 'quiz-opt';
                    if (answered) {
                      if (idx === q.correctIndex) cls += ' opt-correct';
                      else if (idx === this.mission1868QuizChoice) cls += ' opt-wrong';
                    }
                    return `<button class="${cls}" data-m1868-opt="${idx}">${escapeHtml(opt)}</button>`;
                  })
                  .join('')}
              </div>
              ${
                answered
                  ? `<div class="quiz-explain ${correct ? 'exp-ok' : 'exp-err'}" style="margin-top:10px;">
                      <b>${correct ? '✓ Causality Mastered!' : 'Good try — Key Insight:'}</b> ${escapeHtml(q.explanation)}
                    </div>`
                  : ''
              }
            `
                : ''
            }

            <div class="forge-next-row" style="margin-top:14px;">
              <button id="btn-m1868-skip" class="hud-btn btn-sm">Skip to Atlas</button>
              ${
                !isQuizStep
                  ? `<button id="btn-m1868-action" class="btn-primary-gold btn-sm">${st.actionLabel}</button>`
                  : `<button id="btn-m1868-finish" class="btn-primary-gold btn-sm" ${!answered ? 'disabled' : ''}>Claim +120 Shards & Start Exploring →</button>`
              }
            </div>
          </div>
        </div>
      `;

      const close = () => {
        this.activeModal = 'none';
        this.renderActiveModal();
      };
      this.modalHost.querySelector('#btn-close-modal')?.addEventListener('click', close);
      this.modalHost.querySelector('#btn-m1868-skip')?.addEventListener('click', close);
      this.modalHost.querySelector('#btn-m1868-action')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        if (this.mission1868Step === 0) {
          this.state.scrubToYear(1868);
          this.audio.setEraYear(1868);
          this.audio.playTimeJump();
        } else if (this.mission1868Step === 1) {
          if (!this.state.save.syncLockEnabled) this.state.toggleSyncLock();
          this.audio.playSyncLock(true);
          this.globe.focusLatLon(35.68, 139.76, 5.2);
        } else if (this.mission1868Step === 2) {
          if (!this.state.save.unlockedEraIds.includes('modern')) {
            this.state.save.unlockedEraIds.push('modern');
          }
          this.state.selectNode('jp_meiji', true);
          this.audio.playTimeJump();
        }
        this.mission1868Step = Math.min(3, this.mission1868Step + 1);
        this.renderActiveModal();
      });
      this.modalHost.querySelectorAll<HTMLButtonElement>('[data-m1868-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.mission1868QuizChoice !== null) return;
          this.audio.unlock();
          this.mission1868QuizChoice = Number(btn.dataset.m1868Opt);
          if (this.mission1868QuizChoice === MISSION_1868_QUIZ.correctIndex) {
            this.audio.playCorrect(2);
          } else {
            this.audio.playWrong();
          }
          this.renderActiveModal();
        });
      });
      this.modalHost.querySelector('#btn-m1868-finish')?.addEventListener('click', () => {
        this.audio.unlock();
        this.state.completeOnboarding1868();
        this.activeModal = 'none';
        this.renderActiveModal();
      });
      return;
    }

    if (this.activeModal === 'diagnostic') {
      const q = DIAGNOSTIC_QUESTIONS[this.diagIdx];
      const placement = evaluateDiagnosticPlacement(this.diagCorrect, DIAGNOSTIC_QUESTIONS.length);

      this.modalHost.innerHTML = `
        <div class="nuance-backdrop" id="modal-backdrop">
          <div class="nuance-card mission-card" role="dialog" aria-label="Diagnostic Placement Test">
            <div class="panel-header">
              <div>
                <div class="panel-kicker">🎯 DIAGNOSTIC PLACEMENT TEST • ${this.diagFinished ? 'RESULTS' : `Q${this.diagIdx + 1}/${DIAGNOSTIC_QUESTIONS.length}`}</div>
                <h3 class="panel-title">${this.diagFinished ? `Score: ${placement.pct}% (${this.diagCorrect}/${DIAGNOSTIC_QUESTIONS.length})` : escapeHtml(q.eraLabel)}</h3>
              </div>
              <button id="btn-close-modal" class="close-btn" title="Close">✕</button>
            </div>

            ${
              this.diagFinished
                ? `
              <div class="diag-result-box">
                <div class="box-label">RECOMMENDED DIFFICULTY TIER</div>
                <div class="diag-tier-big">${escapeHtml(placement.tierLabel)}</div>
                <p class="narrative-p" style="margin:8px 0 12px;">${escapeHtml(placement.summary)}</p>
                <div class="forge-next-row">
                  <button id="btn-diag-apply" class="btn-primary-gold">Apply Placement & Enter ChronoNexus →</button>
                </div>
              </div>
            `
                : `
              <div class="quiz-prompt">${escapeHtml(q.prompt)}</div>
              <div class="quiz-options">
                ${q.options
                  .map((opt, idx) => {
                    let cls = 'quiz-opt';
                    if (this.diagChosen !== null) {
                      if (idx === q.correctIndex) cls += ' opt-correct';
                      else if (idx === this.diagChosen) cls += ' opt-wrong';
                    }
                    return `<button class="${cls}" data-diag-opt="${idx}">${escapeHtml(opt)}</button>`;
                  })
                  .join('')}
              </div>
              ${
                this.diagChosen !== null
                  ? `
                <div class="quiz-explain ${this.diagChosen === q.correctIndex ? 'exp-ok' : 'exp-err'}" style="margin-top:10px;">
                  ${escapeHtml(q.explanation)}
                </div>
                <div class="forge-next-row" style="margin-top:10px;">
                  <span>Correct: ${this.diagCorrect}/${this.diagIdx + 1}</span>
                  <button id="btn-diag-next" class="btn-primary-gold btn-sm">
                    ${this.diagIdx + 1 >= DIAGNOSTIC_QUESTIONS.length ? 'See Placement →' : 'Next Question →'}
                  </button>
                </div>
              `
                  : ''
              }
            `
            }
          </div>
        </div>
      `;

      this.modalHost.querySelector('#btn-close-modal')?.addEventListener('click', () => {
        this.activeModal = 'none';
        this.renderActiveModal();
      });
      this.modalHost.querySelectorAll<HTMLButtonElement>('[data-diag-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.diagChosen !== null) return;
          this.audio.unlock();
          this.diagChosen = Number(btn.dataset.diagOpt);
          if (this.diagChosen === q.correctIndex) {
            this.diagCorrect += 1;
            this.audio.playCorrect(this.diagCorrect);
          } else {
            this.audio.playWrong();
          }
          this.renderActiveModal();
        });
      });
      this.modalHost.querySelector('#btn-diag-next')?.addEventListener('click', () => {
        this.audio.playCardSnap();
        if (this.diagIdx + 1 >= DIAGNOSTIC_QUESTIONS.length) {
          this.diagFinished = true;
        } else {
          this.diagIdx += 1;
          this.diagChosen = null;
        }
        this.renderActiveModal();
      });
      this.modalHost.querySelector('#btn-diag-apply')?.addEventListener('click', () => {
        this.audio.unlock();
        if (this.state.screen === 'title') this.state.startGame();
        this.state.completeDiagnosticPlacement(placement.pct, placement.tier, placement.unlockEras);
        this.activeModal = 'none';
        this.renderActiveModal();
      });
      return;
    }

    if (this.activeModal === 'report' && this.reportTarget) {
      const target = this.reportTarget;
      this.modalHost.innerHTML = `
        <div class="nuance-backdrop" id="modal-backdrop">
          <div class="nuance-card" role="dialog" aria-label="Report Fact or Typo">
            <div class="panel-header">
              <div>
                <div class="panel-kicker">⚑ HISTORICAL ACCURACY FEEDBACK • NODE ID: ${escapeHtml(target.nodeId)}</div>
                <h3 class="panel-title">Report Fact or Typo</h3>
                <div class="panel-sub-jp">${escapeHtml(target.title)}</div>
              </div>
              <button id="btn-close-modal" class="close-btn">✕</button>
            </div>
            <div class="report-form">
              <label class="mf-full-label">
                Issue Category
                <select id="rep-category" class="tl-select">
                  <option value="fact">Historical Fact / Date Discrepancy</option>
                  <option value="typo">Typo / Kanji / Furigana Reading</option>
                  <option value="translation">Textbook Nuance / Translation</option>
                  <option value="other">Other Suggestion</option>
                </select>
              </label>
              <label class="mf-full-label" style="margin-top:8px;">
                Details (saved locally with exact Node ID for export)
                <textarea id="rep-note" class="json-textarea" rows="3" placeholder="e.g., Clarify textbook year or reading..."></textarea>
              </label>
              <div class="forge-next-row" style="margin-top:12px;">
                <span class="set-sub">Logged reports: ${this.state.save.factReports.length}</span>
                <button id="btn-submit-report" class="btn-primary-gold btn-sm">Submit Report</button>
              </div>
            </div>
          </div>
        </div>
      `;
      this.modalHost.querySelector('#btn-close-modal')?.addEventListener('click', () => {
        this.activeModal = 'none';
        this.renderActiveModal();
      });
      this.modalHost.querySelector('#btn-submit-report')?.addEventListener('click', () => {
        const cat = (this.modalHost.querySelector<HTMLSelectElement>('#rep-category')?.value ??
          'fact') as FactReportRecord['category'];
        const note = this.modalHost.querySelector<HTMLTextAreaElement>('#rep-note')?.value ?? '';
        this.audio.playCardSnap();
        this.state.submitFactReport(
          target.nodeId,
          target.title,
          cat,
          note || 'Flagged for historical review.'
        );
        this.activeModal = 'none';
        this.renderActiveModal();
      });
      return;
    }

    if (this.activeModal === 'backup') {
      this.modalHost.innerHTML = `
        <div class="nuance-backdrop" id="modal-backdrop">
          <div class="nuance-card" role="dialog" aria-label="JSON Save Backup Import/Export">
            <div class="panel-header">
              <div>
                <div class="panel-kicker">💾 LOCAL PERSISTENCE • JSON BACKUP & RESTORE</div>
                <h3 class="panel-title">Export / Import ChronoNexus Save</h3>
              </div>
              <button id="btn-close-modal" class="close-btn">✕</button>
            </div>
            <p class="narrative-p" style="margin-bottom:10px;">
              Back up your Memory Forge SM-2 intervals, Chrono-Museum relics, study time, and analytics as a portable JSON file.
            </p>
            <div class="an-btn-row" style="margin-bottom:12px;">
              <button id="btn-dl-backup" class="btn-primary-gold btn-sm">⬇ Download Backup (.json)</button>
              <button id="btn-copy-backup" class="btn-secondary-cyan btn-sm">📋 Copy JSON</button>
            </div>
            <label class="mf-full-label">
              Restore from Backup JSON (paste JSON or choose a .json file)
              <input id="backup-file-input" type="file" accept=".json,application/json" style="margin:6px 0;" />
              <textarea id="backup-json-input" class="json-textarea" rows="4" placeholder='{"app":"ChronoNexus","save":{...}}'></textarea>
            </label>
            <div class="forge-next-row" style="margin-top:10px;">
              <button id="btn-close-backup-2" class="hud-btn btn-sm">Cancel</button>
              <button id="btn-restore-backup" class="btn-primary-gold btn-sm">⬆ Validate & Restore Save</button>
            </div>
          </div>
        </div>
      `;
      const close = () => {
        this.activeModal = 'none';
        this.renderActiveModal();
      };
      this.modalHost.querySelector('#btn-close-modal')?.addEventListener('click', close);
      this.modalHost.querySelector('#btn-close-backup-2')?.addEventListener('click', close);
      this.modalHost.querySelector('#btn-dl-backup')?.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.downloadTextFile(
          `chrononexus-backup-${new Date().toISOString().slice(0, 10)}.json`,
          this.state.exportBackupJson(),
          'application/json'
        );
        this.showToast({ text: '💾 Save backup JSON downloaded!', kind: 'emerald' });
      });
      this.modalHost.querySelector('#btn-copy-backup')?.addEventListener('click', () => {
        navigator.clipboard?.writeText(this.state.exportBackupJson()).catch(() => {});
        this.audio.playClick();
        this.showToast({ text: '📋 Backup JSON copied to clipboard!', kind: 'cyan' });
      });
      const fileInp = this.modalHost.querySelector<HTMLInputElement>('#backup-file-input');
      const ta = this.modalHost.querySelector<HTMLTextAreaElement>('#backup-json-input');
      fileInp?.addEventListener('change', () => {
        const f = fileInp.files?.[0];
        if (!f) return;
        f.text()
          .then((txt) => {
            if (ta) ta.value = txt;
          })
          .catch(() => {
            this.showToast({ text: 'Failed to read backup file.', kind: 'crimson' });
          });
      });
      this.modalHost.querySelector('#btn-restore-backup')?.addEventListener('click', () => {
        const raw = ta?.value ?? '';
        const res = this.state.importBackupJson(raw);
        if (res.ok) {
          this.audio.playEraUnlock();
          close();
        } else {
          this.audio.playWrong();
        }
      });
      return;
    }

    if (this.activeModal === 'cheatsheet') {
      this.modalHost.innerHTML = renderCheatSheetModalHtml(this.state);
      this.modalHost.querySelector('#btn-close-cheatsheet')?.addEventListener('click', () => {
        this.activeModal = 'none';
        this.renderActiveModal();
      });
      this.modalHost.querySelector('#btn-print-cheatsheet')?.addEventListener('click', () => {
        this.audio.playClick();
        window.print();
      });
      this.modalHost.querySelector('#btn-dl-cheatsheet')?.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.downloadTextFile(
          `chrononexus-cheatsheet-${new Date().toISOString().slice(0, 10)}.md`,
          buildCheatSheetMarkdown(this.state),
          'text/markdown;charset=utf-8'
        );
        this.showToast({ text: '📄 Study Cheat Sheet (.md) exported!', kind: 'emerald' });
      });
    }
  }

  private getActiveOnboardingTip(): OnboardingTipDef | null {
    if (this.state.screen !== 'playing') return null;
    const dismissed = this.state.save.dismissedTips;
    let candidateId: string | null = null;
    if (this.state.mode === 'causality') {
      candidateId = 'tip_causality_chain';
    } else if (this.state.mode === 'exam') {
      candidateId = 'tip_primary_source';
    } else if (this.state.mode === 'forge') {
      candidateId = 'tip_memory_forge';
    } else if (this.state.save.continuityModeEnabled) {
      candidateId = 'tip_continuity_bridge';
    } else if (this.state.mode === 'explore' || this.state.mode === 'campaign') {
      candidateId = 'tip_sync_lock';
    }
    if (!candidateId || dismissed.includes(candidateId)) return null;
    return ONBOARDING_TIPS[candidateId] ?? null;
  }

  private renderOnboardingTooltip(): void {
    const tip = this.getActiveOnboardingTip();
    if (!tip) {
      this.onboardHost.classList.add('hidden');
      this.onboardHost.innerHTML = '';
      return;
    }
    this.onboardHost.classList.remove('hidden');
    this.onboardHost.innerHTML = `
      <div class="onboard-card" role="dialog" aria-label="${tip.title}">
        <div class="onboard-head">
          <span class="onboard-badge">✦ ${tip.badge}</span>
          <button id="btn-dismiss-tip-x" class="onboard-x" title="Dismiss permanently">✕</button>
        </div>
        <div class="onboard-title">${tip.title}</div>
        <p class="onboard-body">${tip.body}</p>
        <div class="onboard-foot">
          <button id="btn-dismiss-tip" class="btn-secondary-cyan btn-sm">Got it — Don't show again</button>
        </div>
      </div>
    `;
    const dismiss = () => {
      this.audio.playCardSnap();
      this.state.dismissTip(tip.id);
    };
    this.onboardHost.querySelector('#btn-dismiss-tip')?.addEventListener('click', dismiss);
    this.onboardHost.querySelector('#btn-dismiss-tip-x')?.addEventListener('click', dismiss);
  }

  private renderSettingsDrawer(): void {
    this.settingsDrawer.classList.toggle('hidden', !this.settingsOpen);
    if (!this.settingsOpen) return;

    const { furiganaEnabled, fontSize, highContrastMode, commuteMode, dailyStreak, xp, chronoShards } =
      this.state.save;
    const rank = this.state.getRankInfo().current;
    const mastery = this.state.getOverallMasteryPercent();
    const eraBand = this.audio.getEraBand();
    const bandLabel: Record<string, string> = {
      ancient: 'Koto / Lute Pentatonic',
      feudal: 'Shamisen & Temple Bell',
      industrial: '19th C. Clockwork & Brass',
      modern: 'Modern Analog Synth',
    };

    this.settingsDrawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <div class="panel-kicker">ACCESSIBILITY, AUDIO & STUDY PRESETS</div>
          <h3>Quick Settings</h3>
        </div>
        <button id="btn-close-settings" class="close-btn" title="Close Settings">✕</button>
      </div>

      <div class="drawer-list settings-body">
        <div class="settings-section">
          <div class="box-label">READABILITY & TYPOGRAPHY</div>
          <div class="settings-row">
            <span>Furigana Ruby Text (<ruby class="jp-ruby">歴史<rt>れきし</rt></ruby>)</span>
            <button id="set-furigana" class="hud-btn btn-sm ${furiganaEnabled ? 'active-cyan' : ''}">
              ${furiganaEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <div class="settings-row">
            <span>Text Size Scale</span>
            <div class="font-size-seg">
              ${(['sm', 'md', 'lg'] as FontSizeScale[])
                .map(
                  (sz) =>
                    `<button class="fs-btn ${fontSize === sz ? 'active' : ''}" data-set-fs="${sz}">${sz.toUpperCase()}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="settings-section">
          <div class="box-label">VISION & COLOR ACCESSIBILITY</div>
          <div class="settings-row">
            <div>
              <div class="set-title">High-Contrast & Colorblind-Safe</div>
              <div class="set-sub">Okabe-Ito Amber/Sky palette & bold borders for arrows & territories</div>
            </div>
            <button id="set-hc" class="hud-btn btn-sm ${highContrastMode ? 'active-cyan' : ''}">
              ${highContrastMode ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div class="settings-section">
          <div class="box-label">INPUT & SPELLING STRICTNESS (解答入力モード)</div>
          <div class="strict-seg-list">
            ${(['tempo', 'balanced', 'strict'] as InputStrictnessMode[])
              .map((m) => {
                const meta = STRICTNESS_META[m];
                const act = this.state.save.inputStrictness === m;
                return `
                  <button class="strict-opt-card ${act ? 'active' : ''}" data-set-strict="${m}">
                    <div class="strict-opt-top">
                      <b>${meta.icon} ${meta.label}</b>
                      <span class="strict-opt-jp">${meta.jpLabel}</span>
                    </div>
                    <div class="strict-opt-desc">${meta.desc}</div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="settings-section">
          <div class="box-label">AUDIO & COMMUTE PRESET</div>
          <div class="settings-row">
            <div>
              <div class="set-title">🚆 Silent / Commute Mode</div>
              <div class="set-sub">Mutes all audio; flashes subtle edge visual cues instead</div>
            </div>
            <button id="set-commute" class="hud-btn btn-sm ${commuteMode ? 'active-cyan' : ''}">
              ${commuteMode ? 'SILENT' : 'AUDIO'}
            </button>
          </div>
          <div class="settings-audio-pill">
            <span>Era Soundscape:</span>
            <b>${commuteMode ? 'Muted (Visual Cues Active)' : bandLabel[eraBand] ?? eraBand}</b>
          </div>
        </div>

        <div class="settings-section">
          <div class="box-label">STUDY ANALYTICS, BACKUP & ONBOARDING</div>
          <div class="settings-stats-grid">
            <div class="set-stat"><span>Rank</span><b>${rank.icon} ${rank.title}</b></div>
            <div class="set-stat"><span>Mastery</span><b>${mastery}%</b></div>
            <div class="set-stat"><span>Shards</span><b>◆ ${chronoShards}</b></div>
            <div class="set-stat"><span>Streak</span><b>🔥 ${dailyStreak}d (${xp} XP)</b></div>
          </div>
          <div class="an-btn-row" style="margin-top:8px;">
            <button id="set-open-analytics" class="mini-cyan-btn">📊 Analytics</button>
            <button id="set-open-cheatsheet" class="mini-gold-btn">🖨 Cheat Sheet</button>
            <button id="set-open-backup" class="mini-cyan-btn">💾 Backup JSON</button>
          </div>
          <div class="an-btn-row" style="margin-top:6px;">
            <button id="set-open-1868" class="mini-gold-btn">🚀 1868 Mission</button>
            <button id="set-open-diag" class="mini-cyan-btn">🎯 Placement Test</button>
            <button id="set-reset-tips" class="mini-cyan-btn">↺ Reset Tips</button>
          </div>
        </div>

        <div class="settings-section">
          <div class="box-label">KEYBOARD SHORTCUTS</div>
          <div class="shortcuts-list">
            <div><kbd class="cn-kbd">←</kbd> <kbd class="cn-kbd">→</kbd> Scrub Timeline</div>
            <div><kbd class="cn-kbd">S</kbd> Sync-Lock • <kbd class="cn-kbd">C</kbd> Continuity</div>
            <div><kbd class="cn-kbd">F</kbd> Furigana • <kbd class="cn-kbd">M</kbd> Commute Mode</div>
            <div><kbd class="cn-kbd">Space</kbd> / <kbd class="cn-kbd">1-4</kbd> Memory Forge Drill</div>
          </div>
        </div>
      </div>
    `;

    this.settingsDrawer.querySelector('#btn-close-settings')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.settingsOpen = false;
      this.renderSettingsDrawer();
    });
    this.settingsDrawer.querySelector('#set-furigana')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.toggleFurigana();
    });
    this.settingsDrawer.querySelectorAll<HTMLButtonElement>('[data-set-fs]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.state.setFontSize(btn.dataset.setFs as FontSizeScale);
      });
    });
    this.settingsDrawer.querySelector('#set-hc')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.state.toggleHighContrast();
    });
    this.settingsDrawer.querySelectorAll<HTMLButtonElement>('[data-set-strict]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.state.setInputStrictness(btn.dataset.setStrict as InputStrictnessMode);
      });
    });
    this.settingsDrawer.querySelector('#set-commute')?.addEventListener('click', () => {
      this.audio.unlock();
      this.state.toggleCommuteMode();
    });
    this.settingsDrawer.querySelector('#set-open-analytics')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.settingsOpen = false;
      this.syllabusTab = 'analytics';
      this.state.setMode('syllabus');
    });
    this.settingsDrawer.querySelector('#set-open-cheatsheet')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.settingsOpen = false;
      this.activeModal = 'cheatsheet';
      this.renderSettingsDrawer();
      this.renderActiveModal();
    });
    this.settingsDrawer.querySelector('#set-open-backup')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.settingsOpen = false;
      this.activeModal = 'backup';
      this.renderSettingsDrawer();
      this.renderActiveModal();
    });
    this.settingsDrawer.querySelector('#set-open-1868')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.settingsOpen = false;
      this.mission1868Step = 0;
      this.mission1868QuizChoice = null;
      this.activeModal = 'mission1868';
      this.renderSettingsDrawer();
      this.renderActiveModal();
    });
    this.settingsDrawer.querySelector('#set-open-diag')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.settingsOpen = false;
      this.diagIdx = 0;
      this.diagCorrect = 0;
      this.diagChosen = null;
      this.diagFinished = false;
      this.activeModal = 'diagnostic';
      this.renderSettingsDrawer();
      this.renderActiveModal();
    });
    this.settingsDrawer.querySelector('#set-reset-tips')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.resetTips();
    });
  }

  private renderNuancePopover(): void {
    if (!this.activeNuance) {
      this.nuanceHost.classList.add('hidden');
      this.nuanceHost.innerHTML = '';
      return;
    }
    this.nuanceHost.classList.remove('hidden');
    this.nuanceHost.innerHTML = renderNuancePopoverHtml(this.activeNuance);

    this.nuanceHost.querySelector('#btn-close-nuance')?.addEventListener('click', () => {
      this.audio.playClick();
      this.closeNuance();
    });
    this.nuanceHost.querySelector('#nuance-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'nuance-backdrop') {
        this.audio.playClick();
        this.closeNuance();
      }
    });
  }

  private renderTitleScreen(): void {
    const hasProgress =
      this.state.save.completedNodeIds.length > 0 ||
      this.state.save.forgeTotalReviews > 0 ||
      this.state.save.onboarding1868Completed;
    const mastery = this.state.getOverallMasteryPercent();
    const warmup = this.state.getWeakSpotWarmupTarget();
    const wq = warmup.node.question;
    const wAnswered = this.warmupChoice !== null;
    const wCorrect = this.warmupChoice === wq.correctIndex;

    this.titleOverlay.innerHTML = `
      <div class="title-stack">
        <!-- One-Tap Weak-Spot Warmup Widget (Top of Home/Title Screen) -->
        <section class="warmup-widget" aria-label="One-Tap Weak-Spot Warmup">
          <div class="warmup-head">
            <div class="warmup-badge">
              ⚡ 10-SEC WEAK-SPOT WARMUP • ${escapeHtml(warmup.era.name)} (${escapeHtml(warmup.regionLabel)})
            </div>
            <span class="warmup-acc-pill">
              ${warmup.isDefault ? 'High-Yield Starter' : `Prior Accuracy: ${warmup.accuracyPct}%`}
            </span>
          </div>
          <div class="warmup-prompt">${wq.promptHtml}</div>
          <div class="warmup-opts">
            ${wq.options
              .map((opt, idx) => {
                let cls = 'warmup-opt';
                if (wAnswered) {
                  if (idx === wq.correctIndex) cls += ' opt-correct';
                  else if (idx === this.warmupChoice) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-warmup-opt="${idx}">${escapeHtml(opt)}</button>`;
              })
              .join('')}
          </div>
          ${
            wAnswered
              ? `
            <div class="warmup-result ${wCorrect ? 'ok' : 'err'}">
              <span>${wCorrect ? '✓ Instant +35 XP & +25 Shards!' : '✕ Warmup Logged (+15 XP) — '}${wq.explanationHtml}</span>
              <button id="btn-warmup-continue" class="btn-primary-gold btn-sm">Keep Going in ${escapeHtml(warmup.era.name)} →</button>
            </div>
          `
              : ''
          }
        </section>

        <div class="title-card">
          <div class="title-eyebrow">NEO-MUSEUM CHRONOMETRIC ATLAS • 3-SUBJECT CURRICULUM</div>
          <h1 class="title-heading">ChronoNexus</h1>
          <div class="title-jp">${renderRuby([
            { text: '歴史総合', ruby: 'れきしそうごう' },
            { text: '・' },
            { text: '日本史探究', ruby: 'にほんしたんきゅう' },
            { text: '・' },
            { text: '世界史探究', ruby: 'せかいしたんきゅう' },
          ])}</div>
          <p class="title-desc">
            Pilot an interactive 3D geopolitical globe synchronized with a dual-track timeline from 10,000 BCE to the 21st century.
            Explore Multi-Perspective Lenses, Present-to-Past Bridges, Chrono-Radio Commute, and Dual-Historian Co-op.
          </p>
          <div class="title-pills">
            <span>🔭 Perspective Lens</span>
            <span>🎯 Exam Presets</span>
            <span>🌉 Present-to-Past</span>
            <span>📻 Chrono-Radio</span>
            <span>🤝 Dual Co-op</span>
          </div>
          <button id="btn-start-chrononexus" class="btn-primary-gold title-cta">
            ${hasProgress ? `CONTINUE EXPEDITION (${mastery}% MASTERY)` : 'ENTER CHRONONEXUS'}
          </button>
          <div class="title-secondary-actions">
            <button id="btn-title-1868" class="btn-secondary-cyan btn-sm">🚀 1868 Guided Mission (3m)</button>
            <button id="btn-title-diag" class="hud-btn btn-sm">🎯 Placement Test</button>
            <button id="btn-title-remix" class="hud-btn btn-sm">🧩 Remix / Custom Packs</button>
          </div>
          <div class="title-credits">
            Curriculum Scope: Japanese High School MEXT 歴史総合・日本史探究・世界史探究 • 5-Publisher Nuance Matrix • Offline Auto-Save & JSON Backup
          </div>
        </div>
      </div>
    `;

    this.titleOverlay.querySelectorAll<HTMLButtonElement>('[data-warmup-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.warmupChoice !== null) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.warmupOpt);
        this.warmupChoice = idx;
        const ok = idx === wq.correctIndex;
        if (!this.warmupXpAwarded) {
          this.warmupXpAwarded = true;
          this.state.recordWeaknessSample(warmup.era.id, warmup.node.themes ?? ['politics'], ok, 6.0);
          if (ok) {
            this.state.save.chronoShards += 25;
            this.state.awardXp(35, true);
            this.audio.playCorrect(1);
          } else {
            this.state.awardXp(15, true);
            this.audio.playWrong();
          }
        }
        this.renderTitleScreen();
      });
    });

    this.titleOverlay.querySelector('#btn-warmup-continue')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playTimeJump();
      this.state.jumpIntoEraCampaign(warmup.era.id, warmup.node.id);
    });

    this.titleOverlay.querySelector('#btn-start-chrononexus')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playTimeJump();
      this.state.startGame();
      if (this.state.pendingCoopSeed) {
        this.state.setMode('coop');
        return;
      }
      if (this.state.pendingDuelSeed) {
        this.state.setMuseumSubMode('challenge');
        return;
      }
      const node = this.state.getSelectedNode();
      if (node) {
        this.globe.triggerTimeJump(node, this.state.save.syncLockEnabled);
      }
    });

    this.titleOverlay.querySelector('#btn-title-1868')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playTimeJump();
      this.state.startGame();
      this.mission1868Step = 0;
      this.mission1868QuizChoice = null;
      this.activeModal = 'mission1868';
      this.renderActiveModal();
    });

    this.titleOverlay.querySelector('#btn-title-diag')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.diagIdx = 0;
      this.diagCorrect = 0;
      this.diagChosen = null;
      this.diagFinished = false;
      this.activeModal = 'diagnostic';
      this.renderActiveModal();
    });

    this.titleOverlay.querySelector('#btn-title-remix')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.state.startGame();
      this.syllabusTab = 'packs';
      this.state.setMode('syllabus');
    });
  }

  private renderTopHud(): void {
    const era = this.state.getCurrentEra();
    const mastery = this.state.getOverallMasteryPercent();
    const { combo, chronoShards, furiganaEnabled, fontSize, highContrastMode, commuteMode } =
      this.state.save;
    const dueCount = this.memoryForge.getDueCount();

    this.hudBar.innerHTML = `
      <div class="hud-left">
        <button id="btn-hub" class="hud-brand" title="Open Main Hub">
          <span class="brand-sigil">◈</span>
          <span class="brand-title">ChronoNexus</span>
        </button>
        <div class="hud-era-pill">
          <span class="era-label">${era.name}</span>
          <span class="era-jp">${renderRuby(era.jpName)}</span>
        </div>
      </div>

      <div class="hud-center">
        <div class="hud-stat mastery-stat">
          <span class="stat-k">MASTERY</span>
          <div class="mastery-bar"><div class="mastery-fill" style="width:${mastery}%"></div></div>
          <span class="stat-v">${mastery}%</span>
        </div>
        <div class="hud-stat combo-stat ${combo >= 2 ? 'combo-hot' : ''}">
          <span class="stat-k">COMBO</span>
          <span class="stat-v">x${Math.max(1, combo)}</span>
        </div>
        <div class="hud-stat shards-stat">
          <span class="shard-icon">◆</span>
          <span class="stat-v">${chronoShards}</span>
          <span class="stat-k stat-shards-lbl">SHARDS</span>
        </div>
      </div>

      <div class="hud-right">
        <button id="btn-hud-forge" class="hud-btn hud-btn-nowrap hud-hide-xs ${this.state.mode === 'forge' ? 'active-cyan' : ''}" title="Open Memory Forge (SM-2 Spaced Repetition)">
          ⚒ FORGE${dueCount > 0 ? ` <span class="hud-due-dot">${dueCount}</span>` : ''}
        </button>

        <div class="hud-readability-group" role="group" aria-label="Furigana and Font Size">
          <button id="btn-furigana" class="hud-btn hud-btn-nowrap ${furiganaEnabled ? 'active-cyan' : ''}" title="Toggle Furigana Ruby Text (F)">
            ふり${furiganaEnabled ? 'ON' : 'OFF'}
          </button>
          <div class="font-size-seg hud-fs-seg" title="Instant Font Size (S / M / L)">
            ${(['sm', 'md', 'lg'] as FontSizeScale[])
              .map(
                (sz) =>
                  `<button class="fs-btn ${fontSize === sz ? 'active' : ''}" data-hud-fs="${sz}" aria-label="Font size ${sz}">${sz.toUpperCase()}</button>`
              )
              .join('')}
          </div>
        </div>

        <button id="btn-commute-mode" class="hud-btn hud-btn-nowrap ${commuteMode ? 'active-cyan' : 'active-gold'}" title="Toggle Silent / Commute Mode (M) — Disables audio & flashes visual cues">
          ${commuteMode ? '🚆 SILENT' : '🔊 AUDIO'}
        </button>

        <button id="btn-settings" class="hud-btn hud-btn-nowrap ${this.settingsOpen || highContrastMode ? 'active-cyan' : ''}" title="Quick Settings, High-Contrast Palette & Stats">
          ⚙${highContrastMode ? ' HC' : ''}
        </button>

        <button id="btn-glossary" class="hud-btn hud-btn-nowrap btn-gold-outline ${this.state.glossaryOpen ? 'active-gold' : ''}" title="Open Textbook Glossary (G)">
          📖 <span class="hud-lbl-text">GLOSSARY</span>
        </button>
      </div>
    `;

    this.hudBar.querySelector('#btn-hub')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.state.setMode(this.state.mode === 'hub' ? 'explore' : 'hub');
    });

    this.hudBar.querySelector('#btn-hud-forge')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.state.setMode(this.state.mode === 'forge' ? 'explore' : 'forge');
    });

    this.hudBar.querySelector('#btn-furigana')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.state.toggleFurigana();
    });

    this.hudBar.querySelectorAll<HTMLButtonElement>('[data-hud-fs]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.state.setFontSize(btn.dataset.hudFs as FontSizeScale);
      });
    });

    this.hudBar.querySelector('#btn-commute-mode')?.addEventListener('click', () => {
      this.audio.unlock();
      this.state.toggleCommuteMode();
    });

    this.hudBar.querySelector('#btn-settings')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.settingsOpen = !this.settingsOpen;
      if (this.settingsOpen && this.state.glossaryOpen) {
        this.state.toggleGlossary(false);
      }
      this.renderTopHud();
      this.renderSettingsDrawer();
    });

    this.hudBar.querySelector('#btn-glossary')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      if (!this.state.glossaryOpen && this.settingsOpen) {
        this.settingsOpen = false;
        this.renderSettingsDrawer();
      }
      this.state.toggleGlossary();
    });
  }

  private renderModeStrip(): void {
    const modes: Array<{ id: GameMode; label: string; icon: string }> = [
      { id: 'hub', label: 'Hub', icon: '◈' },
      { id: 'lens', label: 'Lens', icon: '🔭' },
      { id: 'bridge', label: 'Bridge', icon: '🌉' },
      { id: 'radio', label: 'Radio', icon: '📻' },
      { id: 'coop', label: 'Co-op', icon: '🤝' },
      { id: 'exam', label: 'Exam', icon: '📜' },
      { id: 'causality', label: 'Causality', icon: '⛓' },
      { id: 'campaign', label: 'Campaign', icon: '⚡' },
      { id: 'forge', label: 'Forge', icon: '⚒' },
      { id: 'snapshot', label: 'Snapshot', icon: '🏛' },
      { id: 'ai', label: 'AI Studio', icon: '🤖' },
      { id: 'museum', label: 'Museum', icon: '🏺' },
      { id: 'syllabus', label: 'Syllabus', icon: '📊' },
      { id: 'codex', label: 'Codex', icon: '📖' },
    ];

    this.modeStrip.innerHTML = `
      <div class="mode-strip-inner">
        ${modes
          .map(
            (m) => `
          <button class="mode-tab ${this.state.mode === m.id ? 'active' : ''}" data-mode="${m.id}">
            <span class="mode-ico">${m.icon}</span>
            <span>${m.label}</span>
          </button>
        `
          )
          .join('')}
        <div class="globe-zoom-btns">
          <button id="btn-globe-in" class="mini-icon-btn" title="Zoom Globe In">+</button>
          <button id="btn-globe-out" class="mini-icon-btn" title="Zoom Globe Out">−</button>
        </div>
      </div>
    `;

    this.modeStrip.querySelectorAll<HTMLButtonElement>('.mode-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const m = btn.dataset.mode as GameMode;
        this.state.setMode(m);
      });
    });

    this.modeStrip.querySelector('#btn-globe-in')?.addEventListener('click', () => {
      this.audio.playClick();
      this.globe.zoomBy(-0.7);
    });
    this.modeStrip.querySelector('#btn-globe-out')?.addEventListener('click', () => {
      this.audio.playClick();
      this.globe.zoomBy(0.7);
    });
  }

  private renderStagePanel(): void {
    const mode = this.state.mode;
    const canCollapse = mode === 'explore' || mode === 'campaign';
    if (canCollapse && this.stageCollapsed) {
      this.stagePanel.classList.add('hidden');
      this.panelReopenChip.classList.remove('hidden');
      return;
    }
    this.panelReopenChip.classList.add('hidden');
    this.stagePanel.classList.remove('hidden', 'panel-wide', 'panel-forge');

    if (mode === 'hub') {
      this.stagePanel.classList.add('panel-wide');
      this.renderHubPanel();
    } else if (mode === 'lens') {
      this.nexusFeatures.renderLens(this.stagePanel);
    } else if (mode === 'bridge') {
      this.nexusFeatures.renderBridge(this.stagePanel);
    } else if (mode === 'radio') {
      this.stagePanel.classList.add('panel-wide');
      this.nexusFeatures.renderRadio(this.stagePanel);
    } else if (mode === 'coop') {
      this.nexusFeatures.renderCoop(this.stagePanel);
    } else if (mode === 'museum') {
      this.stagePanel.classList.add('panel-wide');
      this.progressionSuite.render(this.stagePanel);
    } else if (mode === 'ai') {
      this.stagePanel.classList.add('panel-wide');
      this.aiStudio.render(this.stagePanel);
    } else if (mode === 'causality') {
      if (this.state.causalitySubMode !== 'ripple') {
        this.stagePanel.classList.add('panel-wide');
      }
      this.causalityLab.render(this.stagePanel);
    } else if (mode === 'syllabus') {
      this.stagePanel.classList.add('panel-wide');
      this.renderSyllabusPanel();
    } else if (mode === 'codex') {
      this.stagePanel.classList.add('panel-wide');
      this.renderCodexPanel();
    } else if (mode === 'explore' || mode === 'campaign') {
      this.renderCampaignPanel();
    } else if (mode === 'snapshot') {
      this.stagePanel.classList.add('panel-wide');
      this.eraSnapshot.render(this.stagePanel);
    } else if (mode === 'forge') {
      this.stagePanel.classList.add('panel-wide', 'panel-forge');
      this.memoryForge.render(this.stagePanel);
    } else if (mode === 'exam') {
      if (this.state.examSubMode !== 'treaty') {
        this.stagePanel.classList.add('panel-wide');
      }
      this.examArena.render(this.stagePanel);
    }
  }

  private renderHubPanel(): void {
    const eras = contentRegistry.getEras();
    const nodes = contentRegistry.getNodes();
    const forgeItems = contentRegistry.getForgeItems();
    const stats = contentRegistry.computeSyllabusStats(this.state.save.completedNodeIds);
    const unlockedCount = this.state.save.unlockedEraIds.length;
    const syncCount = this.state.save.discoveredSyncIds.length;
    const mastery = this.state.getOverallMasteryPercent();
    const dueCount = this.memoryForge.getDueCount();
    const autopsyCount = this.state.save.examAutopsyLog.length;
    const heatmapOn = this.state.save.weaknessHeatmapEnabled;
    const goal = this.state.getGoalCountdownSummary();
    const rank = this.state.getRankInfo();

    this.stagePanel.innerHTML = `
      <div class="panel-header">
        <div>
          <div class="panel-kicker">COMMAND DECK • JAPANESE HIGH SCHOOL CURRICULUM HUB</div>
          <h2 class="panel-title">Select Chronometric Module</h2>
        </div>
        <button id="btn-close-panel" class="close-btn" title="Minimize to Globe">✕</button>
      </div>

      <div class="hub-nexus-banner">
        <div class="hcb-head">
          <div>
            <div class="hub-card-tag">NEW • CROSS-BORDER EMPATHY, REVERSE BRIDGES, AUDIO COMMUTE & CO-OP</div>
            <h3>🔭 Nexus Discovery & Co-op Suite (多角視点・逆行ブリッジ・ラジオ・協力)</h3>
          </div>
          <button class="btn-primary-gold btn-sm" data-launch-nx="lens">Open Perspective Lens →</button>
        </div>
        <div class="hcb-quick-pills">
          <button class="hcb-pill nx-hub-pill" data-launch-nx="lens">🔭 Multi-Perspective Lens (${this.state.save.clearedLensIds.length}/3)</button>
          <button class="hcb-pill nx-hub-pill" data-launch-nx="bridge">🌉 Present-to-Past Bridge (${this.state.save.clearedBridgeIds.length}/3)</button>
          <button class="hcb-pill nx-hub-pill" data-launch-nx="radio">📻 Chrono-Radio Commute (${this.state.save.clearedRadioIds.length}/3)</button>
          <button class="hcb-pill nx-hub-pill" data-launch-nx="coop">🤝 Dual-Historian Co-op (${this.state.save.clearedCoopIds.length}/2)</button>
          <button class="hcb-pill nx-hub-pill" data-launch-ea="source">🎯 Target Exam Presets (${this.state.save.targetExamPreset.replace('_', ' ').toUpperCase()})</button>
        </div>
      </div>

      <div class="hub-goal-widget">
        <div class="hgw-left">
          <div class="hgw-days"><b>D-${goal.daysRemaining}</b><span>${goal.examDate}</span></div>
          <div>
            <div class="hub-card-tag">🎯 GOAL COUNTDOWN WIDGET • ${rank.current.icon} ${rank.current.title.toUpperCase()} (${this.state.save.xp} XP)</div>
            <h3>${goal.examName}</h3>
            <p class="hgw-msg">${goal.encouragement}</p>
          </div>
        </div>
        <div class="hgw-right">
          <div class="hgw-pace-head">
            <span>Daily XP Pace</span>
            <b>${goal.dailyXpEarned} / ${goal.dailyXpTarget} XP (${goal.pacePct}%)</b>
          </div>
          <div class="ps-bar-track"><div class="ps-bar-fill emerald" style="width:${goal.pacePct}%"></div></div>
          <button class="ps-mini-btn" data-launch-ps="profile" style="margin-top:6px;">Edit Exam Date & Profile →</button>
        </div>
      </div>

      <div class="hub-sanctuary-banner">
        <div class="hcb-head">
          <div>
            <div class="hub-card-tag">NEW • 10-FEATURE PROGRESSION, RETENTION & FOCUS SUITE (🔥 ${this.state.save.dailyStreak}d STREAK • ${this.state.save.unlockedBadges.length}/10 BADGES)</div>
            <h3>🏺 Personal Chrono-Museum & Historian Sanctuary (時空博物館・日替わり謎・集中聖域)</h3>
          </div>
          <button class="btn-primary-gold btn-sm" data-launch-ps="gallery">Open Chrono-Museum →</button>
        </div>
        <div class="hcb-quick-pills">
          <button class="hcb-pill ps-hub-pill" data-launch-ps="gallery">🏺 3D/2D Chrono-Museum (${this.state.save.museumUnlockedRelics.length}/12)</button>
          <button class="hcb-pill ps-hub-pill" data-launch-ps="daily">🔮 Daily Mystery & Streak Freeze</button>
          <button class="hcb-pill ps-hub-pill" data-launch-ps="rival">👻 AI Ghost Rival (${this.state.save.ghostRivalWins}W)</button>
          <button class="hcb-pill ps-hub-pill" data-launch-ps="profile">🎖️ Profile, Badges & Themes</button>
          <button class="hcb-pill ps-hub-pill" data-launch-ps="pomodoro">🕯️ Pomodoro Focus Sanctuary</button>
          <button class="hcb-pill ps-hub-pill" data-launch-ps="challenge">🔗 Async 5Q Challenge Link</button>
        </div>
      </div>

      <div class="hub-ai-banner">
        <div class="hcb-head">
          <div>
            <div class="hub-card-tag">10-FEATURE TEXTBOOK-VERIFIED AI TUTOR & ADAPTIVE PREP SUITE</div>
            <h3>🤖 AI Tutor & Adaptive Prep Studio (論述道場・同時代対談・弱点診断)</h3>
          </div>
          <button class="btn-primary-gold btn-sm" data-launch-ai="roundtable">Open AI Studio →</button>
        </div>
        <div class="hcb-quick-pills">
          <button class="hcb-pill ai-hub-pill" data-launch-ai="roundtable">🗣️ Historical Roundtable</button>
          <button class="hcb-pill ai-hub-pill" data-launch-ai="essay">✍️ Essay Dojo (論述)</button>
          <button class="hcb-pill ai-hub-pill" data-launch-ai="quest">🎯 5-Min Study Quest</button>
          <button class="hcb-pill ai-hub-pill" data-launch-ai="connect">🔗 Connect-Any-Two</button>
          <button class="hcb-pill ai-hub-pill" data-launch-ai="storyteller">🎧 Audio Storyteller (90s)</button>
          <button class="hcb-pill ai-hub-pill" data-launch-ai="trends">📈 Exam Trend Predictor</button>
          <button class="hcb-pill ai-hub-pill" data-launch-ai="teachback">🧑‍🏫 Teach-Back Mode</button>
          <button class="hcb-pill ai-hub-pill ${heatmapOn ? 'pill-heat-on' : ''}" id="btn-hub-heatmap">🔥 Weakness Heatmap: ${heatmapOn ? 'ON' : 'OFF'}</button>
        </div>
      </div>

      <div class="hub-exam-banner">
        <div class="hcb-head">
          <div>
            <div class="hub-card-tag">COMMON TEST & UNIVERSITY ENTRANCE SUITE (10 FEATURES • MOCK BEST ${this.state.save.examMockBestScore}%)</div>
            <h3>📜 Exam Arena Suite (共通テスト・入試対策)</h3>
          </div>
          <button class="btn-primary-gold btn-sm" data-launch-ea="source">Open Exam Arena →</button>
        </div>
        <div class="hcb-quick-pills">
          <button class="hcb-pill ea-hub-pill" data-launch-ea="source">🔍 Primary Source & Kanbun</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="presentation">📊 Slide Builder (探究発表)</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="dialogue">💬 Dialogue Puzzle</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="fact">⚖ Fact vs Opinion</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="cartoon">🖼 Cartoon Analyzer</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="map">🗺 Dynamic Map</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="graph">📈 Graph Detective</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="treaty">✍ Treaty Clauses 3D</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="mock">⏱ Mock Exam + Pacing Triage</button>
          <button class="hcb-pill ea-hub-pill" data-launch-ea="autopsy">🩺 Post-Exam Autopsy${autopsyCount > 0 ? ` (${autopsyCount})` : ''}</button>
        </div>
      </div>

      <div class="hub-forge-banner">
        <div class="hcb-head">
          <div>
            <div class="hub-card-tag">SM-2 SPACED REPETITION & 8 MEMORY DRILL MODES (${dueCount} DUE)</div>
            <h3>⚒ Memory Forge Suite</h3>
          </div>
          <button class="btn-primary-gold btn-sm" data-launch-mf="srs">Open Memory Forge →</button>
        </div>
        <div class="hcb-quick-pills">
          <button class="hcb-pill mf-hub-pill" data-launch-mf="srs">🧠 SM-2 & Confidence</button>
          <button class="hcb-pill mf-hub-pill" data-launch-mf="rhythm">🎵 Rhythm-Chrono</button>
          <button class="hcb-pill mf-hub-pill" data-launch-mf="mnemonic">💡 Mnemonic Creator</button>
          <button class="hcb-pill mf-hub-pill" data-launch-mf="duel">⚔ Confusable Duel</button>
          <button class="hcb-pill mf-hub-pill" data-launch-mf="precision">✍ Kanji Check</button>
          <button class="hcb-pill mf-hub-pill" data-launch-mf="radar">📡 Decade Radar</button>
          <button class="hcb-pill mf-hub-pill" data-launch-mf="commute">🚆 3-Min Commute</button>
          <button class="hcb-pill mf-hub-pill" data-launch-mf="cram">📚 Cram Deck</button>
        </div>
      </div>

      <div class="hub-snapshot-banner">
        <div class="hcb-head">
          <div>
            <div class="hub-card-tag">SPLIT 2D DIORAMA & 6 CULTURAL MINI-GAMES</div>
            <h3>🏛 Era Snapshot Studio</h3>
          </div>
          <button class="btn-primary-gold btn-sm" data-launch-es="diorama">Open Era Snapshot →</button>
        </div>
        <div class="hcb-quick-pills">
          <button class="hcb-pill es-hub-pill" data-launch-es="diorama">🏛 2D Diorama & Class Lens</button>
          <button class="hcb-pill es-hub-pill" data-launch-es="crossover">🔄 Cultural Crossover</button>
          <button class="hcb-pill es-hub-pill" data-launch-es="mirror">🖼 Art & Arch Mirror</button>
          <button class="hcb-pill es-hub-pill" data-launch-es="newspaper">📰 Daily Newspaper</button>
          <button class="hcb-pill es-hub-pill" data-launch-es="trade">⛵ Trade Route Sim</button>
          <button class="hcb-pill es-hub-pill" data-launch-es="invention">🔊 Sound & Invention</button>
          <button class="hcb-pill es-hub-pill" data-launch-es="anachronism">🔍 Spot Anachronism</button>
        </div>
      </div>

      <div class="hub-causality-banner">
        <div class="hcb-head">
          <div>
            <div class="hub-card-tag">CAUSALITY, TIME-SCALE & 3D SIMULATION MODES</div>
            <h3>⛓ ChronoNexus Causality Lab</h3>
          </div>
          <button class="btn-primary-gold btn-sm" data-launch-clab="chain">Open Causality Lab →</button>
        </div>
        <div class="hcb-quick-pills">
          <button class="hcb-pill" data-launch-clab="chain">⛓ Causality Chain + Domino 3D</button>
          <button class="hcb-pill" data-launch-clab="timescale">📏 Time-Scale Proportion</button>
          <button class="hcb-pill" data-launch-clab="whatif">🦋 Butterfly What-If</button>
          <button class="hcb-pill" data-launch-clab="speedrun">⏱ 60s Speed-Run</button>
          <button class="hcb-pill" data-launch-clab="scale">⚖ Weighing Scale</button>
          <button class="hcb-pill" data-launch-clab="crisis">🌐 Crisis Manager</button>
          <button class="hcb-pill" data-launch-clab="boss">👑 Turning Point Boss</button>
          <button class="hcb-pill" data-launch-clab="ripple">📡 3D Ripple Map</button>
          <button class="hcb-pill" data-launch-clab="tugofwar">🪢 Chrono Tug-of-War</button>
        </div>
      </div>

      <div class="hub-grid hub-grid-3">
        <button class="hub-card card-gold" data-launch="campaign">
          <div class="hub-card-tag">STORY, BRIDGES & TIERS</div>
          <h3>⚡ Chrono-Campaign</h3>
          <p>Explore 3-subject timeline nodes with Global-Local Bridges, 5-publisher nuances, and 3 difficulty tiers.</p>
          <div class="hub-card-meta">${this.state.save.completedNodeIds.length}/${nodes.length} Nodes Mastered</div>
        </button>
        <button class="hub-card card-amber" data-launch="snapshot">
          <div class="hub-card-tag">DIORAMAS & 6 MINI-GAMES</div>
          <h3>🏛 Era Snapshot</h3>
          <p>Explore split Japan/World 2D dioramas, social class lenses, newspapers, trade routes, inventions & anachronisms.</p>
          <div class="hub-card-meta">${this.state.save.discoveredArtifacts.length} Artifacts • ${this.state.save.clearedSnapshotActivities.length} Cleared</div>
        </button>
        <button class="hub-card card-cyan" data-launch="forge">
          <div class="hub-card-tag">SM-2 • RHYTHM • CRAM</div>
          <h3>⚒ Memory Forge</h3>
          <p>SM-2 flashcards, Rhythm-Chrono Battle, Goroawase creator, Confusable Duels, Kanji check & 3-Min Commute.</p>
          <div class="hub-card-meta">${dueCount} Due • ${this.state.save.forgeTotalReviews} Reviews • ${FORGE_FLASHCARDS.filter((c) => this.state.save.clearedForgeIds.includes(c.id)).length}/${FORGE_FLASHCARDS.length} Forged</div>
        </button>
        <button class="hub-card card-crimson" data-launch="exam">
          <div class="hub-card-tag">10 COMMON TEST MODES</div>
          <h3>📜 Exam Arena</h3>
          <p>Primary Sources & Kanbun, Dialogue Puzzles, Cartoons, Dynamic Maps, Graphs, 3D Treaties, Mock Exam & Autopsy.</p>
          <div class="hub-card-meta">Mock Best: ${this.state.save.examMockBestScore}% • ${this.state.save.clearedExamActivities.length} Cleared</div>
        </button>
        <button class="hub-card card-cyan" data-launch="syllabus">
          <div class="hub-card-tag">KYOTSU WEIGHTING & PACKS</div>
          <h3>📊 Syllabus Tracker</h3>
          <p>Track completion by Subject (歴史総合/日本史/世界史), Era, Region, Common Test frequency, and JSON packs.</p>
          <div class="hub-card-meta">Kyotsu Readiness: ${stats.commonTestWeightedPct}%</div>
        </button>
        <button class="hub-card card-gold" data-launch="codex">
          <div class="hub-card-tag">AUTO-POPULATING ARCHIVE</div>
          <h3>📖 Chrono-Codex</h3>
          <p>Browse unlocked textbook-accurate summaries, 5-publisher matrices, term nuances, and Global-Local cross-links.</p>
          <div class="hub-card-meta">${this.state.save.completedNodeIds.length}/${nodes.length} Entries Unlocked</div>
        </button>
      </div>
      <div class="hub-footer-stats">
        <span>Eras Unlocked: <b>${unlockedCount}/${eras.length}</b></span>
        <span>Sync-Connections: <b>${syncCount}</b></span>
        <span>Historian XP: <b>${this.state.save.xp}</b></span>
        <span>Overall Mastery: <b>${mastery}%</b></span>
      </div>
    `;

    this.stagePanel.querySelector('#btn-close-panel')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setMode('explore');
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-launch-nx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        const target = btn.dataset.launchNx as GameMode;
        this.state.setMode(target);
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-launch-ps]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const sub = btn.dataset.launchPs as MuseumSubMode;
        this.state.setMuseumSubMode(sub);
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-launch-ai]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const sub = btn.dataset.launchAi as AiSubMode;
        this.state.setAiSubMode(sub);
      });
    });

    this.stagePanel.querySelector('#btn-hub-heatmap')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.state.toggleWeaknessHeatmap();
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-launch-ea]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const sub = btn.dataset.launchEa as ExamSubMode;
        this.state.setExamSubMode(sub);
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-launch-mf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const sub = btn.dataset.launchMf as ForgeSubMode;
        this.state.setForgeSubMode(sub);
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-launch-es]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const sub = btn.dataset.launchEs as SnapshotSubMode;
        this.state.setSnapshotSubMode(sub);
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-launch-clab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const sub = btn.dataset.launchClab as CausalitySubMode;
        this.state.setCausalitySubMode(sub);
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('.hub-card').forEach((card) => {
      card.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const target = card.dataset.launch as GameMode;
        this.state.setMode(target);
      });
    });
  }

  private renderSyllabusPanel(): void {
    this.stagePanel.innerHTML = renderSyllabusTrackerHtml(
      this.state,
      this.syllabusTab,
      this.customPackJsonDraft
    );

    this.stagePanel.querySelector('#btn-close-panel')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setMode('explore');
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-syl-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.syllabusTab = btn.dataset.sylTab as 'progress' | 'analytics' | 'packs';
        this.renderSyllabusPanel();
      });
    });

    this.stagePanel.querySelector('#btn-open-cheatsheet')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.activeModal = 'cheatsheet';
      this.renderActiveModal();
    });

    this.stagePanel.querySelector('#btn-download-cheatsheet-md')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.downloadTextFile(
        `chrononexus-cheatsheet-${new Date().toISOString().slice(0, 10)}.md`,
        buildCheatSheetMarkdown(this.state),
        'text/markdown;charset=utf-8'
      );
      this.showToast({ text: '📄 Study Cheat Sheet (.md) exported!', kind: 'emerald' });
    });

    this.stagePanel.querySelector('#btn-an-export-save')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.downloadTextFile(
        `chrononexus-backup-${new Date().toISOString().slice(0, 10)}.json`,
        this.state.exportBackupJson(),
        'application/json'
      );
      this.showToast({ text: '💾 Save backup JSON downloaded!', kind: 'emerald' });
    });

    this.stagePanel.querySelector('#btn-an-import-save')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.activeModal = 'backup';
      this.renderActiveModal();
    });

    this.stagePanel.querySelector('#btn-an-export-reports')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.downloadTextFile(
        `chrononexus-fact-reports-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(this.state.save.factReports, null, 2),
        'application/json'
      );
      this.showToast({ text: '⚑ Fact reports exported as JSON!', kind: 'cyan' });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-jump-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const id = btn.dataset.jumpNode;
        if (id && this.state.selectNode(id, true)) {
          this.audio.playTimeJump();
        }
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-install-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const pid = btn.dataset.installPack;
        const pack = BUILTIN_OPTIONAL_PACKS.find((p) => p.packId === pid);
        if (pack) {
          this.audio.playEraUnlock();
          this.state.loadContentPack(pack, true);
        }
      });
    });

    const ta = this.stagePanel.querySelector<HTMLTextAreaElement>('#custom-pack-json');
    ta?.addEventListener('input', () => {
      this.customPackJsonDraft = ta.value;
    });

    this.stagePanel.querySelector('#btn-fill-sample-json')?.addEventListener('click', () => {
      this.audio.playClick();
      const template: ContentPackJSON = {
        packId: 'custom_micro_1',
        version: '1.0.0',
        title: 'Custom Regional Micro-History',
        description: 'Adds a local cultural note to Heian-kyō.',
        revisionYear: 2026,
        nodePatches: [
          {
            nodeId: 'jp_heian',
            appendTermVariants: [
              {
                id: 'tv_custom_1',
                label: 'Regional Note: Dazaifu Trade Gateway',
                publishers: ['yamakawa', 'tokyo_shoseki'],
                nuanceNote: 'Highlights Dazaifu’s Kōrokan guest house as Heian Japan’s active maritime window to Song China.',
              },
            ],
          },
        ],
      };
      this.customPackJsonDraft = JSON.stringify(template, null, 2);
      this.renderSyllabusPanel();
    });

    this.stagePanel.querySelector('#btn-load-custom-json')?.addEventListener('click', () => {
      this.audio.unlock();
      try {
        const parsed = JSON.parse(this.customPackJsonDraft) as ContentPackJSON;
        const res = this.state.loadContentPack(parsed, false);
        if (res.ok) {
          this.audio.playEraUnlock();
          this.customPackJsonDraft = '';
        } else {
          this.audio.playWrong();
        }
      } catch {
        this.audio.playWrong();
        this.showToast({ text: 'Invalid JSON syntax — please check brackets & quotes.', kind: 'crimson' });
      }
    });
  }

  private renderCodexPanel(): void {
    this.stagePanel.innerHTML = renderCodexHtml(
      this.state,
      this.codexSearch,
      this.codexSubjectFilter,
      this.codexThemeFilter
    );

    this.stagePanel.querySelector('#btn-close-panel')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setMode('explore');
    });

    const input = this.stagePanel.querySelector<HTMLInputElement>('#codex-search');
    input?.addEventListener('input', () => {
      this.codexSearch = input.value;
      this.renderCodexPanel();
      const nextInput = this.stagePanel.querySelector<HTMLInputElement>('#codex-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });

    this.stagePanel.querySelector<HTMLSelectElement>('#codex-subject-sel')?.addEventListener('change', (e) => {
      this.codexSubjectFilter = (e.target as HTMLSelectElement).value as CurriculumSubject | 'all';
      this.renderCodexPanel();
    });

    this.stagePanel.querySelector<HTMLSelectElement>('#codex-theme-sel')?.addEventListener('change', (e) => {
      this.codexThemeFilter = (e.target as HTMLSelectElement).value as ThemeTag | 'all';
      this.renderCodexPanel();
    });

    this.stagePanel.querySelector('#btn-reset-codex-filters')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.codexSearch = '';
      this.codexSubjectFilter = 'all';
      this.codexThemeFilter = 'all';
      this.renderCodexPanel();
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-jump-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const id = btn.dataset.jumpNode;
        if (id && this.state.selectNode(id, true)) {
          this.audio.playTimeJump();
        }
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-nuance-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const node = contentRegistry.getNodeById(btn.dataset.nuanceNode);
        if (node) {
          this.openNuance({
            title: node.title,
            jpTerm: node.jpTerm,
            coverage: node.textbookCoverage,
            variants: node.termVariants ?? [],
          });
        }
      });
    });
  }

  private renderCampaignPanel(): void {
    const node = this.state.getSelectedNode() ?? contentRegistry.getNodes()[0];
    const partner = node.syncPartnerId ? contentRegistry.getNodeById(node.syncPartnerId) : undefined;
    const isCompleted = this.state.save.completedNodeIds.includes(node.id);
    const activeTier = this.state.save.activeDifficulty;
    const activeQuestion = contentRegistry.getQuestionForTier(node, activeTier);
    const completedTiers = this.state.save.completedNodeTiers[node.id] ?? [];
    const fb =
      this.state.answeredNodeFeedback?.nodeId === node.id &&
      this.state.answeredNodeFeedback?.tier === activeTier
        ? this.state.answeredNodeFeedback
        : null;
    const kindBadge =
      node.kind === 'boss' ? '👑 ERA BOSS' : node.kind === 'artifact' ? '🏺 ARTIFACT' : '✦ SUB-QUEST';
    const bridgeHighlighted = this.state.highlightedBridgeNodeId === node.id;

    this.stagePanel.innerHTML = `
      <div class="panel-header">
        <div>
          <div class="panel-kicker">
            <span class="track-badge ${node.track === 'japan' ? 'badge-gold' : 'badge-cyan'}">${node.track === 'japan' ? 'JAPAN' : 'WORLD'}</span>
            <span class="kind-badge">${kindBadge}</span>
            ${renderFrequencyBadge(node.commonTestWeight)}
            ${isCompleted ? '<span class="done-badge">✓ CODEX</span>' : ''}
          </div>
          <h2 class="panel-title">${node.title}</h2>
          <div class="panel-sub-jp">${renderRuby(node.jpTerm)} • ${node.yearLabel} • ${node.locationName}</div>
        </div>
        <button id="btn-collapse-stage" class="close-btn" title="Hide Panel to Inspect 3D Globe">✕</button>
      </div>

      <div class="panel-scroll">
        <p class="narrative-p">${node.summaryHtml}</p>

        ${
          partner
            ? `
          <div class="sync-box ${this.state.save.syncLockEnabled ? 'sync-active' : ''}">
            <div class="sync-box-head">
              <span>⚡ SYNC-LOCK: ${partner.title} (${partner.yearLabel})</span>
              <button id="btn-jump-partner" class="mini-cyan-btn">Jump →</button>
            </div>
            <p>${node.syncConnectionDescHtml ?? ''}</p>
          </div>
        `
            : ''
        }

        <details class="pd-accordion">
          <summary class="pd-summary">
            <span>📚 Textbook Notes, 5-Publisher Coverage & Nuance</span>
            <span class="pd-chev">▾</span>
          </summary>
          <div class="pd-content">
            <div class="curriculum-meta-strip">
              <div class="meta-badges-line">
                ${renderSubjectBadges(node.subjects)}
                ${renderThemeBadges(node.themes)}
              </div>
              <div class="meta-matrix-line">
                ${renderPublisherMatrix(node.textbookCoverage)}
                <button id="btn-node-nuance" class="nuance-btn" title="Inspect textbook phrasing & historiographical nuances">
                  ⚖ Nuance${(node.termVariants?.length ?? 0) > 0 ? ` (${node.termVariants!.length})` : ''}
                </button>
              </div>
            </div>

            <div class="causality-box">
              <div class="causality-box-head">
                <span class="box-label">CAUSALITY LINK</span>
                <div class="causality-quick-links">
                  <button class="mini-cyan-btn" data-node-clab="chain">⛓ Chain Puzzle</button>
                  ${node.kind === 'boss' ? '<button class="mini-gold-btn" data-node-clab="boss">👑 Turning Point Boss</button>' : '<button class="mini-gold-btn" data-node-clab="ripple">📡 3D Ripple Map</button>'}
                </div>
              </div>
              <p>${node.causalityNoteHtml}</p>
            </div>

            ${
              node.globalLocalBridge
                ? `
              <div class="bridge-box ${bridgeHighlighted ? 'bridge-active' : ''}">
                <div class="bridge-head">
                  <span>🌐 GLOBAL-LOCAL BRIDGE</span>
                  <button id="btn-highlight-bridge" class="mini-gold-btn">
                    ${bridgeHighlighted ? '★ On Globe' : 'Highlight on Globe'}
                  </button>
                </div>
                <div class="bridge-title">${node.globalLocalBridge.title}</div>
                <div class="bridge-mech">Mechanism: <b>${node.globalLocalBridge.mechanism}</b></div>
                <p>${node.globalLocalBridge.bridgeSummaryHtml}</p>
              </div>
            `
                : ''
            }
          </div>
        </details>

        <div class="quiz-box">
          <!-- Pre-Stage Input & Spelling Strictness Bar -->
          <div class="prestage-strict-bar" role="group" aria-label="Input and Spelling Strictness">
            <span class="prestage-lbl">✍ INPUT MODE:</span>
            ${(['tempo', 'balanced', 'strict'] as InputStrictnessMode[])
              .map((m) => {
                const meta = STRICTNESS_META[m];
                const act = this.state.save.inputStrictness === m;
                return `<button class="prestage-pill ${act ? 'active' : ''}" data-camp-strict="${m}" title="${meta.desc}">${meta.icon} ${meta.shortLabel}</button>`;
              })
              .join('')}
          </div>

          <div class="tier-selector-head">
            <span class="box-label">DIFFICULTY TIER • +${activeQuestion.shardsReward} SHARDS</span>
            <button class="report-mini-btn" data-report-node="${node.id}" data-report-title="${escapeHtml(node.title)}" title="Report Fact or Typo">⚑ Report</button>
          </div>
          <div class="tier-pills">
            ${DIFFICULTY_DEFINITIONS.map((d) => {
              const isAct = activeTier === d.id;
              const isCleared = completedTiers.includes(d.id);
              return `
                <button class="tier-pill ${isAct ? 'active' : ''} ${isCleared ? 'tier-done' : ''}" data-tier="${d.id}" title="${d.subtitle} (${d.jpLabel})">
                  <span class="tier-name">${d.label}${isCleared ? ' ✓' : ''}</span>
                  <span class="tier-sub">${d.subtitle}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${this.renderCampaignTermDrillHtml(node)}

          ${
            activeQuestion.sourceExcerptHtml
              ? `<div class="source-excerpt">${activeQuestion.sourceExcerptHtml}</div>`
              : ''
          }
          <div class="quiz-prompt">${activeQuestion.promptHtml}</div>
          <div class="quiz-options">
            ${activeQuestion.options
              .map((opt, idx) => {
                let cls = 'quiz-opt';
                if (fb) {
                  if (idx === activeQuestion.correctIndex && (fb.correct || this.campaignSocraticStep >= 3)) {
                    cls += ' opt-correct';
                  } else if (idx === fb.chosenIndex && !fb.correct) {
                    cls += ' opt-wrong';
                  }
                }
                return `<button class="${cls}" data-opt="${idx}">${opt}</button>`;
              })
              .join('')}
          </div>
          ${
            fb && !fb.correct
              ? renderSocraticTutorHtml(
                  `node_${node.id}_${activeTier}`,
                  this.campaignSocraticKey === `${node.id}_${activeTier}` ? this.campaignSocraticStep : 0,
                  {
                    questionId: activeQuestion.id,
                    eraId: node.eraId,
                    promptText: activeQuestion.promptHtml,
                    correctAnswerText: activeQuestion.options[activeQuestion.correctIndex] ?? '',
                    explanationText: activeQuestion.explanationHtml,
                  }
                )
              : ''
          }
          ${
            fb && (fb.correct || this.campaignSocraticStep >= 3)
              ? `<div class="quiz-explain ${fb.correct ? 'exp-ok' : 'exp-err'}">
                  <b>${fb.correct ? 'Verified!' : 'Not quite — Review Causality:'}</b> ${activeQuestion.explanationHtml}
                  ${
                    activeQuestion.essayKeywords?.length
                      ? `<div class="essay-kw-row">Essay Keywords: ${activeQuestion.essayKeywords.map((k) => `<span>${k}</span>`).join('')}</div>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>
      </div>
    `;

    this.stagePanel.querySelector('#btn-collapse-stage')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.stageCollapsed = true;
      this.renderStagePanel();
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-camp-strict]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.campaignTermResult = null;
        this.campaignTermDraft = '';
        this.campaignTermTiles = [];
        this.state.setInputStrictness(btn.dataset.campStrict as InputStrictnessMode);
      });
    });

    this.bindCampaignTermDrillEvents(node);

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-node-clab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const sub = btn.dataset.nodeClab as CausalitySubMode;
        this.state.setCausalitySubMode(sub);
      });
    });

    this.stagePanel.querySelector('#btn-node-nuance')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openNuance({
        title: node.title,
        jpTerm: node.jpTerm,
        coverage: node.textbookCoverage,
        variants: node.termVariants ?? [],
      });
    });

    this.stagePanel.querySelector('#btn-highlight-bridge')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSyncLock(!bridgeHighlighted);
      this.state.highlightGlobalLocalBridge(node.id);
    });

    this.stagePanel.querySelector('#btn-jump-partner')?.addEventListener('click', () => {
      if (partner) {
        this.audio.unlock();
        this.audio.playTimeJump();
        this.state.selectNode(partner.id, true);
      }
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('.tier-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.campaignSocraticStep = 0;
        this.state.setDifficulty(btn.dataset.tier as DifficultyTier);
      });
    });

    this.stagePanel.querySelectorAll<HTMLButtonElement>('.quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const idx = Number(btn.dataset.opt);
        const key = `${node.id}_${activeTier}`;
        if (this.campaignSocraticKey !== key) {
          this.campaignSocraticKey = key;
          this.campaignSocraticStep = 0;
        }
        this.state.answerNodeQuestion(node.id, idx);
      });
    });

    this.stagePanel.querySelector('[data-socratic-next]')?.addEventListener('click', () => {
      this.audio.playClick();
      const key = `${node.id}_${activeTier}`;
      if (this.campaignSocraticKey !== key) {
        this.campaignSocraticKey = key;
        this.campaignSocraticStep = 1;
      } else {
        this.campaignSocraticStep = Math.min(3, this.campaignSocraticStep + 1);
      }
      this.renderCampaignPanel();
    });

    this.stagePanel.querySelector('[data-socratic-retry]')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.answeredNodeFeedback = null;
      this.renderCampaignPanel();
    });
  }

  private renderCampaignTermDrillHtml(node: HistoricalNode): string {
    const strictness = this.state.save.inputStrictness;
    if (strictness === 'tempo') return '';

    const spec = buildTermSpecFromNode(node.title, node.jpTerm);
    const curRes =
      this.campaignTermResult?.nodeId === node.id ? this.campaignTermResult.res : null;
    const isStrict = strictness === 'strict';

    return `
      <div class="term-drill-box ${isStrict ? 'is-strict' : 'is-balanced'}">
        <div class="term-drill-head">
          <span class="box-label">
            ${isStrict ? '✍️ PRIVATE-UNIVERSITY STRICT KANJI / KATAKANA INPUT' : '⚖️ BALANCED CORE TERM INPUT / TILE ASSEMBLY'}
          </span>
          <span class="term-drill-hint-tag">
            ${isStrict ? 'Kanji/Katakana + Textbook Variants Only' : 'Accepts Kanji, Kana & Variants'}
          </span>
        </div>
        <div class="term-drill-prompt">
          Enter the Japanese textbook term for <b>${escapeHtml(node.title)}</b> (${node.yearLabel}):
        </div>
        ${
          !isStrict && spec.tiles && spec.tiles.length > 0
            ? `
          <div class="term-tiles-row">
            ${spec.tiles
              .map(
                (t) =>
                  `<button class="term-tile-btn" data-term-tile="${escapeHtml(t)}" type="button">${escapeHtml(t)}</button>`
              )
              .join('')}
            <button id="btn-term-clear" class="term-tile-clear" type="button" title="Clear input">⌫</button>
          </div>
        `
            : ''
        }
        <div class="term-input-row">
          <input
            id="inp-camp-term"
            class="term-input-field"
            type="text"
            value="${escapeHtml(this.campaignTermDraft)}"
            placeholder="${isStrict ? 'Type exact Kanji/Katakana (e.g. 明治維新 / ハンムラビ)...' : 'Type Kanji/Kana or tap tiles above...'}"
          />
          <button id="btn-camp-term-check" class="btn-primary-gold btn-sm" type="button">Check (+25 ◆)</button>
        </div>
        ${
          curRes
            ? `
          <div class="term-result-card ${curRes.matched ? 'ok' : 'err'}">
            <div><b>${curRes.matched ? '✓ ' : '✕ '}${escapeHtml(curRes.note)}</b></div>
            <div class="term-primary-kanji">
              Primary Textbook Kanji Form: <span class="term-kanji-badge">${renderRuby(node.jpTerm)}</span>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  private bindCampaignTermDrillEvents(node: HistoricalNode): void {
    const strictness = this.state.save.inputStrictness;
    if (strictness === 'tempo') return;

    const inp = this.stagePanel.querySelector<HTMLInputElement>('#inp-camp-term');
    inp?.addEventListener('input', () => {
      this.campaignTermDraft = inp.value;
    });

    const runCheck = () => {
      this.audio.unlock();
      const spec = buildTermSpecFromNode(node.title, node.jpTerm);
      const res = evaluateTermInput(this.campaignTermDraft, spec, strictness);
      this.campaignTermResult = { nodeId: node.id, res };
      if (res.matched) {
        this.state.save.chronoShards += strictness === 'strict' ? 35 : 25;
        this.state.awardXp(strictness === 'strict' ? 40 : 25, true);
        this.audio.playCorrect(1);
      } else {
        this.audio.playWrong();
      }
      this.renderCampaignPanel();
    };

    inp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runCheck();
      }
    });

    this.stagePanel.querySelector('#btn-camp-term-check')?.addEventListener('click', runCheck);

    this.stagePanel.querySelectorAll<HTMLButtonElement>('[data-term-tile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const chunk = btn.dataset.termTile ?? '';
        this.campaignTermDraft += chunk;
        this.campaignTermTiles.push(chunk);
        this.renderCampaignPanel();
      });
    });

    this.stagePanel.querySelector('#btn-term-clear')?.addEventListener('click', () => {
      this.audio.playClick();
      this.campaignTermDraft = '';
      this.campaignTermTiles = [];
      this.campaignTermResult = null;
      this.renderCampaignPanel();
    });
  }

  private renderSnapshotPanel(): void {
    const snaps = contentRegistry.getSnapshots();
    const snap = snaps[this.state.activeSnapshotIndex] ?? snaps[0];
    const archived = this.state.save.collectedSnapshotIds.includes(snap.id);
    const fb =
      this.state.answeredSnapshotFeedback?.snapId === snap.id
        ? this.state.answeredSnapshotFeedback
        : null;

    this.stagePanel.innerHTML = `
      <div class="panel-header">
        <div>
          <div class="panel-kicker">ERA SNAPSHOT • ${snap.category.toUpperCase()} ${archived ? '• ✓ ARCHIVED' : ''}</div>
          <h2 class="panel-title">${snap.title}</h2>
          <div class="panel-sub-jp">${renderRuby(snap.jpTerm)} • ${snap.yearLabel}</div>
        </div>
        <div class="snap-nav">
          <button id="btn-snap-prev" class="mini-icon-btn">◀</button>
          <span class="snap-count">${this.state.activeSnapshotIndex + 1}/${snaps.length}</span>
          <button id="btn-snap-next" class="mini-icon-btn">▶</button>
        </div>
      </div>

      <div class="panel-scroll">
        <div class="curriculum-meta-strip">
          <div class="meta-badges-line">
            ${renderSubjectBadges(snap.subjects)}
            ${renderThemeBadges(snap.themes)}
            ${renderFrequencyBadge(snap.commonTestWeight)}
          </div>
          ${renderPublisherMatrix(snap.textbookCoverage)}
        </div>

        <div class="artifact-card">
          <div class="box-label">DAILY LIFE & MUSEUM CURATOR NOTE</div>
          <p class="narrative-p">${snap.dailyLifeHtml}</p>
          <p class="insight-p">${snap.culturalInsightHtml}</p>
        </div>

        <div class="quiz-box">
          <div class="box-label">CULTURAL CURATION CHECK (+${snap.question.shardsReward} SHARDS)</div>
          <div class="quiz-prompt">${snap.question.promptHtml}</div>
          <div class="quiz-options">
            ${snap.question.options
              .map((opt, idx) => {
                let cls = 'quiz-opt';
                if (fb) {
                  if (idx === snap.question.correctIndex) cls += ' opt-correct';
                  else if (idx === fb.chosenIndex && !fb.correct) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-opt="${idx}">${opt}</button>`;
              })
              .join('')}
          </div>
          ${
            fb
              ? `<div class="quiz-explain ${fb.correct ? 'exp-ok' : 'exp-err'}">${snap.question.explanationHtml}</div>`
              : ''
          }
        </div>
      </div>
    `;

    this.stagePanel.querySelector('#btn-snap-prev')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.selectSnapshot(this.state.activeSnapshotIndex - 1);
    });
    this.stagePanel.querySelector('#btn-snap-next')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.selectSnapshot(this.state.activeSnapshotIndex + 1);
    });
    this.stagePanel.querySelectorAll<HTMLButtonElement>('.quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.state.answerSnapshotQuestion(snap.id, Number(btn.dataset.opt));
      });
    });
  }

  private renderForgePanel(): void {
    const items = contentRegistry.getForgeItems();
    const fs = this.state.forgeSession;
    const item = items[fs.itemIndex] ?? items[0];

    this.stagePanel.innerHTML = `
      <div class="panel-header">
        <div>
          <div class="panel-kicker">MEMORY FORGE • DRILL ${fs.itemIndex + 1}/${items.length}</div>
          <h2 class="panel-title">${renderRuby(item.jpTerm)}</h2>
        </div>
        <span class="track-badge ${item.track === 'japan' ? 'badge-gold' : 'badge-cyan'}">${item.track.toUpperCase()}</span>
      </div>

      <div class="panel-scroll">
        <div class="forge-prompt">${item.promptHtml}</div>
        <div class="forge-hint">Hint: ${item.hintHtml}</div>

        <div class="forge-grid">
          ${fs.options
            .map((opt) => {
              let cls = 'forge-opt';
              if (fs.answered) {
                if (opt === item.correctAnswer) cls += ' opt-correct';
                else if (opt === fs.chosenOption && !fs.wasCorrect) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-choice="${opt.replace(/"/g, '&quot;')}">${opt}</button>`;
            })
            .join('')}
        </div>

        ${
          fs.answered
            ? `
          <div class="forge-next-row">
            <span class="${fs.wasCorrect ? 'txt-emerald' : 'txt-crimson'}">
              ${fs.wasCorrect ? '✓ Memory Locked In!' : `✕ Correct Answer: ${item.correctAnswer}`}
            </span>
            <button id="btn-forge-next" class="btn-primary-gold">Next Card →</button>
          </div>
        `
            : ''
        }
      </div>
    `;

    this.stagePanel.querySelectorAll<HTMLButtonElement>('.forge-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.state.answerForge(btn.dataset.choice ?? '');
      });
    });

    this.stagePanel.querySelector('#btn-forge-next')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.nextForgeItem();
    });
  }

  private renderExamPanel(): void {
    const questions = contentRegistry.getExamQuestions();
    const ex = this.state.examSession;

    if (ex.finished) {
      const pct = Math.round((ex.correctCount / Math.max(1, questions.length)) * 100);
      this.stagePanel.innerHTML = `
        <div class="panel-header">
          <div>
            <div class="panel-kicker">EXAM ARENA • RESULTS</div>
            <h2 class="panel-title">Score: ${pct}% (${ex.correctCount}/${questions.length})</h2>
          </div>
        </div>
        <div class="panel-scroll">
          <p class="narrative-p">
            ${
              pct >= 80
                ? 'Outstanding historical synthesis! Your mastery of parallel Japan & World causality meets University Entrance honors.'
                : 'Solid effort! Review the Chrono-Codex and Sync-Lock arcs, then challenge the Exam Arena again.'
            }
          </p>
          <div class="exam-actions">
            <button id="btn-exam-retry" class="btn-primary-gold">Retake Exam Arena</button>
            <button id="btn-exam-hub" class="hud-btn">Return to Hub</button>
          </div>
        </div>
      `;
      this.stagePanel.querySelector('#btn-exam-retry')?.addEventListener('click', () => {
        this.audio.playClick();
        this.state.startExam();
      });
      this.stagePanel.querySelector('#btn-exam-hub')?.addEventListener('click', () => {
        this.audio.playClick();
        this.state.setMode('hub');
      });
      return;
    }

    const q = questions[ex.questionIndex] ?? questions[0];
    const answered = ex.selectedOption !== null;

    this.stagePanel.innerHTML = `
      <div class="panel-header">
        <div>
          <div class="panel-kicker">${q.examTag} • Q${ex.questionIndex + 1}/${questions.length}</div>
          <h2 class="panel-title">Exam Arena</h2>
        </div>
        <div class="exam-timer">⏱ <span id="exam-timer-val">${Math.ceil(ex.timeRemaining)}s</span></div>
      </div>

      <div class="panel-scroll">
        <div class="meta-badges-line">
          ${renderSubjectBadges(q.subjects)}
          ${renderThemeBadges(q.themes)}
        </div>
        <div class="quiz-prompt">${q.promptHtml}</div>
        <div class="quiz-options">
          ${q.options
            .map((opt, idx) => {
              let cls = 'quiz-opt';
              if (answered) {
                if (idx === q.correctIndex) cls += ' opt-correct';
                else if (idx === ex.selectedOption && idx !== q.correctIndex) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-opt="${idx}">${opt}</button>`;
            })
            .join('')}
        </div>
        ${
          answered
            ? `
          <div class="quiz-explain ${ex.selectedOption === q.correctIndex ? 'exp-ok' : 'exp-err'}">
            ${q.explanationHtml}
          </div>
          <div class="forge-next-row">
            <span>Correct so far: ${ex.correctCount}/${ex.questionIndex + 1}</span>
            <button id="btn-exam-next" class="btn-primary-gold">
              ${ex.questionIndex + 1 >= questions.length ? 'Finish Exam' : 'Next Question →'}
            </button>
          </div>
        `
            : ''
        }
      </div>
    `;

    this.stagePanel.querySelectorAll<HTMLButtonElement>('.quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.state.answerExam(Number(btn.dataset.opt));
      });
    });

    this.stagePanel.querySelector('#btn-exam-next')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.nextExamQuestion();
    });
  }

  private renderTimelineDock(): void {
    const syncOn = this.state.save.syncLockEnabled;
    const continuityOn = this.state.save.continuityModeEnabled;
    const heatmapOn = this.state.save.weaknessHeatmapEnabled;
    const eraHeatmap = this.state.getAllEraHeatmapMetrics();
    const selectedId = this.state.save.selectedNodeId;
    const sliderVal = Math.round(yearToSlider(this.state.targetYear) * 1000);
    const zoom = this.state.timelineZoom;
    const eras = contentRegistry.getEras();
    const allNodes = contentRegistry.getNodes();
    const continuityArcs = contentRegistry.getContinuityArcs();
    const activeArc =
      continuityArcs.find((a) => a.id === this.state.save.activeContinuityArcId) ?? continuityArcs[0];
    const continuitySet = new Set(continuityOn && activeArc ? activeArc.nodeIds : []);
    const subFilter = this.state.save.activeSubjectFilter;
    const thmFilter = this.state.save.activeThemeFilter;
    const anyFilter = subFilter !== 'all' || thmFilter !== 'all';
    const matchingCount = anyFilter
      ? allNodes.filter((n) => this.state.nodeMatchesFilters(n)).length
      : allNodes.length;
    const activeThemeMorph =
      VERTICAL_THEME_THREADS.find((t) => t.id === this.activeThemeMorphId) ?? VERTICAL_THEME_THREADS[0];
    const themeMorphSet = new Set(this.themeMorphEnabled ? activeThemeMorph.nodeIds : []);

    this.timelineDock.classList.toggle(
      'has-continuity-ribbon',
      continuityOn || this.themeMorphEnabled || this.lifespanOverlapEnabled
    );
    this.timelineDock.classList.toggle('tl-tools-open', this.timelineToolsExpanded);
    this.timelineDock.classList.toggle('tl-theme-morph-on', this.themeMorphEnabled);
    this.timelineDock.classList.toggle('tl-lifespan-on', this.lifespanOverlapEnabled);

    this.timelineDock.innerHTML = `
      ${
        this.lifespanOverlapEnabled
          ? renderLifespanInspectorCardHtml(this.selectedLifespanFigureId, this.selectedLifespanOverlapId)
          : ''
      }

      <div class="timeline-controls">
        <div class="year-ticker-box">
          <span class="ticker-label">YEAR</span>
          <span id="year-ticker-value" class="ticker-value">${formatYear(this.state.displayYear)}</span>
        </div>

        <div class="scrubber-wrap">
          <span class="scrub-end">10k BCE</span>
          <input id="year-scrubber" type="range" min="0" max="1000" value="${sliderVal}" aria-label="Scrub historical year" />
          <span class="scrub-end">2026</span>
        </div>

        <button id="btn-sync-lock" class="sync-toggle-btn ${syncOn ? 'sync-on' : ''}" title="Toggle Sync-Lock (S)">
          <span class="sync-dot"></span>
          SYNC: ${syncOn ? 'ON' : 'OFF'}
        </button>

        <button id="btn-lifespan-overlap" class="sync-toggle-btn lifespan-btn ${this.lifespanOverlapEnabled ? 'sync-on' : ''}" title="Lifespan Overlap View — Compare historical figures as horizontal life-bars">
          ⏳ LIFESPANS: ${this.lifespanOverlapEnabled ? 'ON' : 'OFF'}
        </button>

        <button id="btn-theme-morph" class="sync-toggle-btn theme-morph-btn ${this.themeMorphEnabled ? 'cont-on' : ''}" title="Vertical Theme-History Morph — Collapse unrelated events & trace a single thematic thread">
          🧵 THEME: ${this.themeMorphEnabled ? 'ON' : 'OFF'}
        </button>

        <button id="btn-tl-tools" class="sync-toggle-btn tl-tools-toggle ${this.timelineToolsExpanded || anyFilter || continuityOn || heatmapOn ? 'cont-on' : ''}" title="Expand Timeline Filters & Overlays">
          ⚙ ${this.timelineToolsExpanded ? 'Less' : 'Filters'}
        </button>

        <div class="timeline-secondary-controls">
          <div class="timeline-filters">
            <select id="tl-subject-filter" class="tl-select" aria-label="Filter by Subject">
              <option value="all" ${subFilter === 'all' ? 'selected' : ''}>All Subjects</option>
              ${CURRICULUM_SUBJECTS.map(
                (s) => `<option value="${s.id}" ${subFilter === s.id ? 'selected' : ''}>${s.shortLabel}</option>`
              ).join('')}
            </select>
            <select id="tl-theme-filter" class="tl-select" aria-label="Filter by Theme">
              <option value="all" ${thmFilter === 'all' ? 'selected' : ''}>All Themes</option>
              ${THEME_DEFINITIONS.map(
                (t) => `<option value="${t.id}" ${thmFilter === t.id ? 'selected' : ''}>${t.icon} ${t.shortLabel}</option>`
              ).join('')}
            </select>
          </div>

          <div class="timeline-actions">
            <button id="btn-tl-timescale" class="sync-toggle-btn" title="Launch Time-Scale Proportion Mini-Game">
              📏 SCALE
            </button>
            <button id="btn-continuity-mode" class="sync-toggle-btn continuity-btn ${continuityOn ? 'cont-on' : ''}" title="Trace Pre-Modern to Modern long-term structural shifts (C)">
              <span class="cont-dot"></span>
              CONTINUITY: ${continuityOn ? 'ON' : 'OFF'}
            </button>
            <button id="btn-heatmap-mode" class="sync-toggle-btn heatmap-btn ${heatmapOn ? 'heat-on' : ''}" title="Toggle AI Weakness Heatmap on 3D Globe & Timeline">
              <span class="heat-dot"></span>
              HEATMAP: ${heatmapOn ? 'ON' : 'OFF'}
            </button>
            <div class="tl-zoom-group">
              <button id="btn-tl-out" class="mini-icon-btn" title="Zoom Timeline Out">−</button>
              <button id="btn-tl-in" class="mini-icon-btn" title="Zoom Timeline In">+</button>
            </div>
          </div>
        </div>
      </div>

      ${
        !this.lifespanOverlapEnabled && anyFilter && matchingCount === 0
          ? `
        <div class="tl-empty-recovery">
          <span>No historical nodes match your current Subject + Theme filter combination.</span>
          <button id="btn-reset-tl-filters" class="mini-cyan-btn">↺ Reset Filters</button>
        </div>
      `
          : ''
      }

      ${
        this.lifespanOverlapEnabled
          ? renderLifespanRibbonHtml(
              this.selectedLifespanFigureId,
              this.selectedLifespanOverlapId,
              this.meetQuizCorrectIds.size
            )
          : this.themeMorphEnabled
            ? renderThemeMorphRibbonHtml(
                activeThemeMorph,
                this.themeMorphQuizOpen,
                this.themeMorphQuizIdx,
                this.themeMorphQuizChosen
              )
            : ''
      }

      ${
        continuityOn && activeArc && !this.themeMorphEnabled && !this.lifespanOverlapEnabled
          ? `
        <div class="continuity-ribbon">
          <div class="cont-arc-pills">
            ${continuityArcs
              .map(
                (arc) => `
              <button class="cont-arc-pill ${arc.id === activeArc.id ? 'active' : ''}" data-arc-id="${arc.id}" style="--arc-col:${arc.color}">
                ${arc.title}
              </button>
            `
              )
              .join('')}
          </div>
          <div class="cont-steps">
            ${activeArc.chapterShifts
              .map(
                (step, idx) => `
              ${idx > 0 ? '<span class="cont-arrow">→</span>' : ''}
              <button class="cont-step-btn ${selectedId === step.nodeId ? 'active' : ''}" data-node="${step.nodeId}">
                ${step.stageLabel}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      <div class="timeline-scroll" id="timeline-scroll">
        ${
          this.lifespanOverlapEnabled
            ? renderLifespanTimelineHtml(
                zoom,
                this.selectedLifespanFigureId,
                this.selectedLifespanOverlapId
              )
            : `
        <div class="timeline-canvas" style="min-width: ${Math.round(1140 * zoom)}px">
          <div class="era-columns">
            ${eras.map((era) => {
              const unlocked = this.state.isEraUnlocked(era.id);
              const eraMastery = this.state.getEraMasteryPercent(era.id);
              const hm = eraHeatmap[era.id];
              const heatCls = heatmapOn && hm ? `heatmap-${hm.severity}` : '';
              const jpNodes = allNodes.filter((n) => n.eraId === era.id && n.track === 'japan');
              const wdNodes = allNodes.filter((n) => n.eraId === era.id && n.track === 'world');

              const renderNodeBtn = (n: (typeof allNodes)[number], track: 'japan' | 'world') => {
                const done = this.state.save.completedNodeIds.includes(n.id);
                const active = selectedId === n.id;
                const inCont = continuitySet.has(n.id);
                const inThemeMorph = themeMorphSet.has(n.id);
                const collapsedByMorph = this.themeMorphEnabled && !inThemeMorph;
                const matches = this.state.nodeMatchesFilters(n);
                const dimmed = (anyFilter && !matches) || collapsedByMorph;
                const icon = n.kind === 'boss' ? '👑' : n.kind === 'artifact' ? '🏺' : track === 'japan' ? '◆' : '◈';
                return `
                  <button class="tl-node node-${track} ${active ? 'is-selected' : ''} ${done ? 'is-done' : ''} ${inCont ? 'is-continuity' : ''} ${inThemeMorph ? 'is-theme-thread' : ''} ${collapsedByMorph ? 'is-morph-collapsed' : ''} ${dimmed ? 'is-dimmed' : ''}" data-node="${n.id}" title="${n.title} (${n.yearLabel})">
                    <span class="node-icon">${icon}</span>
                    <span class="node-info">
                      <span class="node-yr">${n.yearLabel}${(n.commonTestWeight ?? 0) >= 5 ? ' ★' : ''}</span>
                      <span class="node-tt">${n.title}</span>
                    </span>
                  </button>
                `;
              };

              return `
                <div class="era-col ${unlocked ? 'era-unlocked' : 'era-locked'} ${this.state.save.selectedEraId === era.id ? 'era-active' : ''} ${heatCls}" data-era="${era.id}" title="${hm ? `Accuracy: ${hm.accuracy}% • Avg Recall: ${hm.avgSec}s` : ''}">
                  <div class="era-col-head">
                    <span class="era-col-name">${era.name}</span>
                    <span class="era-col-meta">
                      ${
                        heatmapOn && hm
                          ? `<span class="hm-pill hm-${hm.severity}">${hm.accuracy}% • ${hm.avgSec}s</span> <button class="hm-drill-btn" data-hm-drill="${era.id}" title="Launch Targeted 5-Min Drill for ${era.name}">⚡ Drill</button>`
                          : unlocked
                            ? `${era.rangeLabel} • ${eraMastery}%${eraMastery >= 50 ? ` <button class="hm-drill-btn" data-blank-slate="1" title="Launch Blank-Slate Recall Challenge">🗺 Recall</button>` : ''}`
                            : `<button class="unlock-era-btn" data-unlock-era="${era.id}">🔒 Unlock (${era.unlockCostShards}◆)</button>`
                      }
                    </span>
                  </div>

                  <div class="track-row track-japan">
                    <span class="track-label">${renderRuby([{ text: '日本史', ruby: 'にほんし' }])}</span>
                    <div class="track-nodes">
                      ${jpNodes.map((n) => renderNodeBtn(n, 'japan')).join('')}
                    </div>
                  </div>

                  <div class="sync-bridge ${syncOn && unlocked ? 'bridge-glow' : ''} ${this.themeMorphEnabled ? 'bridge-theme-glow' : ''}"></div>

                  <div class="track-row track-world">
                    <span class="track-label">${renderRuby([{ text: '世界史', ruby: 'せかいし' }])}</span>
                    <div class="track-nodes">
                      ${wdNodes.map((n) => renderNodeBtn(n, 'world')).join('')}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
        `
        }
      </div>
    `;

    const scrubber = this.timelineDock.querySelector<HTMLInputElement>('#year-scrubber');
    scrubber?.addEventListener('input', () => {
      this.audio.unlock();
      this.audio.playScrubTick();
      const t = Number(scrubber.value) / 1000;
      const yr = sliderToYear(t);
      this.state.scrubToYear(yr);
    });

    this.timelineDock.querySelector('#btn-reset-tl-filters')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.state.resetAllFilters();
    });

    this.timelineDock.querySelector('#btn-lifespan-overlap')?.addEventListener('click', () => {
      this.audio.unlock();
      this.lifespanOverlapEnabled = !this.lifespanOverlapEnabled;
      if (this.lifespanOverlapEnabled) {
        this.themeMorphEnabled = false;
        if (!this.selectedLifespanOverlapId && !this.selectedLifespanFigureId) {
          this.selectedLifespanOverlapId = 'ov_ieyasu_shakespeare';
        }
      }
      this.audio.playSyncLock(this.lifespanOverlapEnabled);
      this.renderTimelineDock();
      if (this.lifespanOverlapEnabled) {
        const sc = this.timelineDock.querySelector<HTMLElement>('#timeline-scroll');
        if (sc) {
          const ratio = (1580 - LIFESPAN_MIN_YEAR) / (LIFESPAN_MAX_YEAR - LIFESPAN_MIN_YEAR);
          sc.scrollLeft = Math.max(0, ratio * sc.scrollWidth - sc.clientWidth * 0.45);
        }
      }
    });

    this.timelineDock.querySelector('#btn-tl-timescale')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.stageCollapsed = false;
      this.state.setCausalitySubMode('timescale');
    });

    this.timelineDock.querySelector('#btn-ls-quiz-open')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.meetQuizChosen = null;
      this.activeModal = 'meetquiz';
      this.renderActiveModal();
    });

    this.timelineDock.querySelector('#btn-ls-close-insp')?.addEventListener('click', () => {
      this.audio.playClick();
      this.selectedLifespanFigureId = null;
      this.selectedLifespanOverlapId = null;
      this.renderTimelineDock();
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-ls-fig]').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        this.audio.playHoverTick();
      });
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.selectedLifespanFigureId = btn.dataset.lsFig ?? null;
        this.selectedLifespanOverlapId = null;
        this.renderTimelineDock();
      });
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-ls-ov]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.selectedLifespanOverlapId = btn.dataset.lsOv ?? null;
        this.selectedLifespanFigureId = null;
        this.renderTimelineDock();
      });
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-ls-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const yr = Number(btn.dataset.lsJump ?? 1570);
        const sc = this.timelineDock.querySelector<HTMLElement>('#timeline-scroll');
        if (sc) {
          const ratio = (yr - LIFESPAN_MIN_YEAR) / (LIFESPAN_MAX_YEAR - LIFESPAN_MIN_YEAR);
          sc.scrollTo({
            left: Math.max(0, ratio * sc.scrollWidth - sc.clientWidth * 0.35),
            behavior: 'smooth',
          });
        }
      });
    });

    this.timelineDock.querySelector('#btn-theme-morph')?.addEventListener('click', () => {
      this.audio.unlock();
      this.themeMorphEnabled = !this.themeMorphEnabled;
      if (this.themeMorphEnabled) {
        this.lifespanOverlapEnabled = false;
      }
      this.audio.playSyncLock(this.themeMorphEnabled);
      this.renderTimelineDock();
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-tm-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.activeThemeMorphId = btn.dataset.tmId as VerticalThemeThread['id'];
        this.themeMorphQuizIdx = 0;
        this.themeMorphQuizChosen = null;
        this.renderTimelineDock();
      });
    });

    this.timelineDock.querySelector('#btn-tm-quiz')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.themeMorphQuizOpen = !this.themeMorphQuizOpen;
      this.themeMorphQuizChosen = null;
      this.renderTimelineDock();
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-tm-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.themeMorphQuizChosen !== null) return;
        this.audio.unlock();
        const chosen = Number(btn.dataset.tmOpt);
        const q = activeThemeMorph.quiz[this.themeMorphQuizIdx % activeThemeMorph.quiz.length];
        this.themeMorphQuizChosen = chosen;
        if (chosen === q.correctIndex) {
          this.state.awardCausalityReward(
            `tm_${activeThemeMorph.id}_${this.themeMorphQuizIdx}`,
            45,
            `Theme Thread Mastered (${activeThemeMorph.title})`
          );
        } else {
          this.audio.playWrong();
        }
        this.renderTimelineDock();
      });
    });

    this.timelineDock.querySelector('#btn-tm-next-q')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.themeMorphQuizIdx = (this.themeMorphQuizIdx + 1) % activeThemeMorph.quiz.length;
      this.themeMorphQuizChosen = null;
      this.renderTimelineDock();
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-blank-slate]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.unlock();
        this.audio.playCardSnap();
        this.state.setExamSubMode('blank_slate');
      });
    });

    this.timelineDock.querySelector('#btn-tl-tools')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.timelineToolsExpanded = !this.timelineToolsExpanded;
      this.renderTimelineDock();
    });

    this.timelineDock.querySelector<HTMLSelectElement>('#tl-subject-filter')?.addEventListener('change', (e) => {
      this.audio.playClick();
      this.state.setSubjectFilter((e.target as HTMLSelectElement).value as CurriculumSubject | 'all');
    });

    this.timelineDock.querySelector<HTMLSelectElement>('#tl-theme-filter')?.addEventListener('change', (e) => {
      this.audio.playClick();
      this.state.setThemeFilter((e.target as HTMLSelectElement).value as ThemeTag | 'all');
    });

    this.timelineDock.querySelector('#btn-sync-lock')?.addEventListener('click', () => {
      this.audio.unlock();
      this.state.toggleSyncLock();
      this.audio.playSyncLock(this.state.save.syncLockEnabled);
    });

    this.timelineDock.querySelector('#btn-continuity-mode')?.addEventListener('click', () => {
      this.audio.unlock();
      this.state.toggleContinuityMode();
      this.audio.playSyncLock(this.state.save.continuityModeEnabled);
    });

    this.timelineDock.querySelector('#btn-heatmap-mode')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.state.toggleWeaknessHeatmap();
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-hm-drill]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.unlock();
        this.audio.playClick();
        const eraId = btn.dataset.hmDrill ?? null;
        this.state.launchTargetedStudyQuest(eraId);
      });
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-arc-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        if (btn.dataset.arcId) this.state.setContinuityArc(btn.dataset.arcId);
      });
    });

    this.timelineDock.querySelector('#btn-tl-in')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setTimelineZoom(this.state.timelineZoom + 0.25);
    });
    this.timelineDock.querySelector('#btn-tl-out')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setTimelineZoom(this.state.timelineZoom - 0.25);
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('[data-node]').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        this.audio.playHoverTick();
      });
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        const id = btn.dataset.node;
        if (id && this.state.selectNode(id, true)) {
          this.audio.playTimeJump();
        }
      });
    });

    this.timelineDock.querySelectorAll<HTMLButtonElement>('.unlock-era-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.unlock();
        const eraId = btn.dataset.unlockEra;
        if (eraId) {
          this.state.unlockEraWithShards(eraId);
        }
      });
    });

    // Touch & pointer swipe-scrubbing + 2-finger pinch-to-zoom on timeline scroll
    const tlScroll = this.timelineDock.querySelector<HTMLElement>('#timeline-scroll');
    if (tlScroll) {
      let dragActive = false;
      let dragStartX = 0;
      let startScrollLeft = 0;
      let pinchStartDist = 0;
      let pinchStartZoom = this.state.timelineZoom;

      tlScroll.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        dragActive = true;
        dragStartX = e.clientX;
        startScrollLeft = tlScroll.scrollLeft;
        tlScroll.classList.add('is-scrubbing');
      });

      tlScroll.addEventListener('pointermove', (e) => {
        if (!dragActive) return;
        const dx = e.clientX - dragStartX;
        tlScroll.scrollLeft = startScrollLeft - dx;
        const maxScroll = Math.max(1, tlScroll.scrollWidth - tlScroll.clientWidth);
        const ratio = Math.max(0, Math.min(1, tlScroll.scrollLeft / maxScroll));
        const yr = sliderToYear(ratio);
        if (Math.abs(yr - this.state.targetYear) >= 12) {
          this.audio.unlock();
          this.audio.playScrubTick();
          this.state.scrubToYear(yr);
        }
      });

      const stopDrag = () => {
        dragActive = false;
        tlScroll.classList.remove('is-scrubbing');
      };
      tlScroll.addEventListener('pointerup', stopDrag);
      tlScroll.addEventListener('pointercancel', stopDrag);
      tlScroll.addEventListener('pointerleave', stopDrag);

      tlScroll.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length === 2) {
            pinchStartDist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            pinchStartZoom = this.state.timelineZoom;
          }
        },
        { passive: true }
      );

      tlScroll.addEventListener(
        'touchmove',
        (e) => {
          if (e.touches.length === 2 && pinchStartDist > 10) {
            const dist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            const scale = dist / pinchStartDist;
            const nextZoom = Math.max(0.75, Math.min(2.4, Number((pinchStartZoom * scale).toFixed(2))));
            if (Math.abs(nextZoom - this.state.timelineZoom) >= 0.08) {
              this.state.setTimelineZoom(nextZoom);
            }
          }
        },
        { passive: true }
      );
    }
  }

  private renderGlossaryDrawer(): void {
    this.glossaryDrawer.classList.toggle('hidden', !this.state.glossaryOpen);
    if (!this.state.glossaryOpen) return;

    const eras = contentRegistry.getEras();
    const entries = contentRegistry.getGlossary();
    const query = this.glossarySearch.trim().toLowerCase();
    const filtered = entries.filter((entry) => {
      if (this.glossaryEraFilter !== 'all' && entry.eraId !== this.glossaryEraFilter) return false;
      if (
        this.glossarySubjectFilter !== 'all' &&
        !(entry.subjects ?? []).includes(this.glossarySubjectFilter)
      ) {
        return false;
      }
      if (!query) return true;
      const jpPlain = entry.jpTerm.map((s) => `${s.text}${s.ruby ?? ''}`).join('');
      return (
        entry.term.toLowerCase().includes(query) ||
        jpPlain.toLowerCase().includes(query) ||
        entry.definitionHtml.toLowerCase().includes(query)
      );
    });

    this.glossaryDrawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <div class="panel-kicker">TEXTBOOK GLOSSARY • ${renderRuby([{ text: '歴史用語辞典', ruby: 'れきしようごじてん' }])}</div>
          <h3>Historical Reference</h3>
        </div>
        <button id="btn-close-glossary" class="close-btn">✕</button>
      </div>
      <div class="drawer-controls">
        <input id="glossary-search" type="text" placeholder="Search term or kanji..." value="${this.glossarySearch.replace(/"/g, '&quot;')}" />
      </div>
      <div class="drawer-controls">
        <select id="glossary-subject-select">
          <option value="all" ${this.glossarySubjectFilter === 'all' ? 'selected' : ''}>All Subjects</option>
          ${CURRICULUM_SUBJECTS.map(
            (s) =>
              `<option value="${s.id}" ${this.glossarySubjectFilter === s.id ? 'selected' : ''}>${s.shortLabel}</option>`
          ).join('')}
        </select>
        <select id="glossary-era-select">
          <option value="all" ${this.glossaryEraFilter === 'all' ? 'selected' : ''}>All Eras</option>
          ${eras
            .map(
              (e) =>
                `<option value="${e.id}" ${this.glossaryEraFilter === e.id ? 'selected' : ''}>${e.name}</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="drawer-list">
        ${
          filtered.length === 0
            ? `
          <div class="empty-filter-card">
            <h4>No matching glossary terms</h4>
            <p>No terms match the current search and subject/era filters.</p>
            <button id="btn-reset-glossary-filters" class="btn-primary-gold btn-sm">Reset Glossary Filters</button>
          </div>
        `
            : filtered
                .map(
                  (g) => `
          <div class="glossary-item">
            <div class="glossary-item-head">
              <span class="glossary-term">${g.term}</span>
              <span class="glossary-yr">${g.yearLabel}</span>
            </div>
            <div class="glossary-jp">${renderRuby(g.jpTerm)}</div>
            <div class="meta-badges-line">${renderSubjectBadges(g.subjects)} ${renderFrequencyBadge(g.commonTestWeight)}</div>
            <p class="glossary-def">${g.definitionHtml}</p>
            <div class="glossary-item-foot">
              ${renderPublisherMatrix(g.textbookCoverage)}
              ${
                (g.termVariants?.length ?? 0) > 0
                  ? `<button class="nuance-btn" data-gl-nuance="${g.id}">⚖ Nuance</button>`
                  : ''
              }
            </div>
          </div>
        `
                )
                .join('')
        }
      </div>
    `;

    this.glossaryDrawer.querySelector('#btn-reset-glossary-filters')?.addEventListener('click', () => {
      this.audio.playClick();
      this.glossarySearch = '';
      this.glossarySubjectFilter = 'all';
      this.glossaryEraFilter = 'all';
      this.renderGlossaryDrawer();
    });

    this.glossaryDrawer.querySelector('#btn-close-glossary')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.toggleGlossary(false);
    });

    const input = this.glossaryDrawer.querySelector<HTMLInputElement>('#glossary-search');
    input?.addEventListener('input', () => {
      this.glossarySearch = input.value;
      this.renderGlossaryDrawer();
      const nextInput = this.glossaryDrawer.querySelector<HTMLInputElement>('#glossary-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });

    this.glossaryDrawer.querySelector<HTMLSelectElement>('#glossary-subject-select')?.addEventListener('change', (e) => {
      this.glossarySubjectFilter = (e.target as HTMLSelectElement).value as CurriculumSubject | 'all';
      this.renderGlossaryDrawer();
    });

    this.glossaryDrawer.querySelector<HTMLSelectElement>('#glossary-era-select')?.addEventListener('change', (e) => {
      this.glossaryEraFilter = (e.target as HTMLSelectElement).value;
      this.renderGlossaryDrawer();
    });

    this.glossaryDrawer.querySelectorAll<HTMLButtonElement>('[data-gl-nuance]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const entry = entries.find((x) => x.id === btn.dataset.glNuance);
        if (entry) {
          this.openNuance({
            title: entry.term,
            jpTerm: entry.jpTerm,
            coverage: entry.textbookCoverage,
            variants: entry.termVariants ?? [],
          });
        }
      });
    });
  }
}
