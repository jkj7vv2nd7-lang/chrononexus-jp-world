import { ChronoAudio } from './audio';
import {
  COGNITIVE_SKILL_META,
  DATA_GRAPH_CASES,
  DIALOGUE_PUZZLES,
  DYNAMIC_MAP_CHALLENGES,
  FACT_OPINION_SETS,
  MOCK_EXAM_QUESTIONS,
  PRIMARY_SOURCE_CASES,
  SATIRICAL_CARTOON_CASES,
  TREATY_CASES,
} from './data/examArenaData';
import {
  BLANK_SLATE_CHALLENGES,
  EXAM_TRAP_PATTERNS,
  EXAM_TRAP_QUESTIONS,
  ExamTrapPatternId,
  renderBlankMapContinentOutlinesSvg,
} from './examSpecialModes';
import {
  TARGET_EXAM_PRESETS,
  TARGET_EXAM_PRESET_LIST,
} from './data/nexusFeaturesData';
import { GameStateManager } from './gameState';
import { ChronoGlobe } from './globe';
import { PresentationBuilderController } from './presentationBuilder';
import { renderSocraticTutorHtml } from './socraticTutor';
import { STRICTNESS_META } from './spellingEngine';
import { escapeHtml, renderRuby } from './textEngine';
import { CognitiveSkillTag, ExamSubMode, InputStrictnessMode, TargetExamPresetId } from './types';
import { renderSubjectBadges } from './uiComponents';

interface ExamTabDef {
  id: ExamSubMode;
  icon: string;
  label: string;
}

interface TriageAutopsyStats {
  enabled: boolean;
  totalElapsedSec: number;
  idealTotalSec: number;
  paceStatus: 'ahead' | 'on_pace' | 'behind';
  fastTriagedCount: number;
  denseCount: number;
  triageBonusShards: number;
  avgSecPerQuestion: number;
  flaggedCount: number;
  flaggedAnsweredCount: number;
}

const EXAM_TABS: ExamTabDef[] = [
  { id: 'source', icon: '🔍', label: 'Primary Source' },
  { id: 'presentation', icon: '📊', label: 'Slide Builder' },
  { id: 'trap', icon: '🕵️', label: 'Trap Breaker' },
  { id: 'blank_slate', icon: '🗺', label: 'Blank-Slate Recall' },
  { id: 'dialogue', icon: '💬', label: 'Dialogue Puzzle' },
  { id: 'fact', icon: '⚖', label: 'Fact vs Opinion' },
  { id: 'cartoon', icon: '🖼', label: 'Cartoon Analyzer' },
  { id: 'map', icon: '🧭', label: 'Dynamic Map' },
  { id: 'graph', icon: '📈', label: 'Graph Detective' },
  { id: 'treaty', icon: '✍', label: 'Treaty Clauses' },
  { id: 'mock', icon: '⏱', label: 'Mock Exam' },
  { id: 'autopsy', icon: '🩺', label: 'Exam Autopsy' },
];

export class ExamArenaController {
  private state: GameStateManager;
  private globe: ChronoGlobe;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;
  private presentationBuilder: PresentationBuilderController;

  // 1 & 2. Primary Source Decoder + Kanbun Helper state
  private sourceIdx = 0;
  private magnifierOn = true;
  private inspectedTokenId: string | null = null;
  private attemptedKeywordIds: Record<string, string[]> = {};
  private translationOpen: Record<string, boolean> = {};
  private sourceAnswerIdx: Record<string, number> = {};

  // 3. Common Test Dialogue Puzzle state
  private dialogueIdx = 0;
  private dialogueAnswerIdx: Record<string, number> = {};

  // 4. Fact vs. Opinion Sorter state
  private factSetIdx = 0;
  private factCardIdx = 0;
  private factChoices: Record<string, 'fact' | 'opinion'> = {};
  private factSetRewarded: Record<string, boolean> = {};

  // 5. Satirical Cartoon Analyzer state
  private cartoonIdx = 0;
  private activeHotspotId: string | null = null;
  private decodedHotspots: Record<string, string[]> = {};
  private hotspotLastWrong: string | null = null;

  // 6. Dynamic Historical Map Challenge state
  private mapIdx = 0;
  private mapSelections: Record<string, string[]> = {};
  private mapVerified: Record<string, boolean> = {};

  // 7. Data & Graph Detective state
  private graphIdx = 0;
  private selectedAnomalyId: Record<string, string> = {};
  private graphAnswerIdx: Record<string, number> = {};

  // 8. Diplomatic Treaty Clause Reconstruction state
  private treatyIdx = 0;
  private treatySelections: Record<string, Record<string, string>> = {};
  private treatyVerified: Record<string, boolean> = {};

  // 9. Timed Mock Exam Simulator + Exam Pacing & Triage Trainer state
  private mockActive = false;
  private mockSubmitted = false;
  private mockQuestionIdx = 0;
  private mockTimeLeft = 360; // 6 minutes
  private mockTotalSec = 360;
  private mockAnswers: Record<string, number> = {};
  private mockFlagged: Record<string, boolean> = {};
  private mockLastScorePct = 0;
  private mockLastCorrect = 0;
  private pacingTrainerEnabled = true;
  private mockQuestionElapsed: Record<string, number> = {};
  private mockQuickTriaged: Record<string, boolean> = {};
  private mockTriageFeedback: string | null = null;
  private lastTriageReport: TriageAutopsyStats | null = null;

  // 10. Post-Exam Autopsy filter
  private autopsyFilter: CognitiveSkillTag | 'all' = 'all';
  private socraticSteps: Record<string, number> = {};

  // 11. Exam Trap Breaker state
  private trapIdx = 0;
  private trapSelectedStatement: number | null = null;
  private trapSelectedPattern: ExamTrapPatternId | null = null;
  private trapSubmitted = false;

  // 12. Blank-Slate Recall state
  private bsChallengeIdx = 0;
  private bsActiveTargetId: string = BLANK_SLATE_CHALLENGES[0].targets[0].id;
  private bsPlacedPins: Record<string, { x: number; y: number }> = {};
  private bsPlacedYears: Record<string, number> = {};
  private bsGraded = false;
  private bsSpatialScore = 0;
  private bsChronoScore = 0;

  private lastTreatyOverlayKey = '';

  // 13. Target Exam Preset Boss Encounter state
  private presetBossOpen = false;
  private presetBossEvidenceChecked = false;
  private presetBossChoice: number | null = null;
  private presetBossEssayPicks: string[] = [];
  private presetBossSubmitted = false;

  constructor(
    state: GameStateManager,
    globe: ChronoGlobe,
    audio: ChronoAudio,
    onRenderRequest: () => void
  ) {
    this.state = state;
    this.globe = globe;
    this.audio = audio;
    this.onRenderRequest = onRenderRequest;
    this.presentationBuilder = new PresentationBuilderController(state, audio, onRenderRequest);

    this.state.on('mode', (mode: string) => {
      if (mode !== 'exam') {
        this.globe.clearSpecialOverlays();
        this.lastTreatyOverlayKey = '';
      } else {
        this.syncGlobeForSubMode();
      }
    });

    this.state.on('examSubMode', () => {
      this.syncGlobeForSubMode();
    });
  }

  private syncGlobeForSubMode(): void {
    const sub = this.state.examSubMode;
    if (sub === 'treaty') {
      const tr = TREATY_CASES[this.treatyIdx] ?? TREATY_CASES[0];
      const isSolved = Boolean(this.treatyVerified[tr.id]);
      const key = `${tr.id}:${isSolved ? 'after' : 'before'}`;
      if (key !== this.lastTreatyOverlayKey) {
        this.lastTreatyOverlayKey = key;
        const spec = isSolved ? tr.globeConsequenceAfter : tr.globePreviewBefore;
        this.globe.setTreatyOverlay({
          focusLat: spec.focusLat,
          focusLon: spec.focusLon,
          focusDist: spec.focusDist,
          beacons: spec.beacons,
          arcs: spec.arcs,
        });
      }
    } else if (sub === 'map') {
      const mc = DYNAMIC_MAP_CHALLENGES[this.mapIdx] ?? DYNAMIC_MAP_CHALLENGES[0];
      this.globe.clearSpecialOverlays();
      this.lastTreatyOverlayKey = '';
      this.globe.focusLatLon(mc.focusLat, mc.focusLon, 5.2);
    } else {
      if (this.lastTreatyOverlayKey) {
        this.globe.clearSpecialOverlays();
        this.lastTreatyOverlayKey = '';
      }
    }
  }

  public step(dt: number): void {
    if (this.state.mode === 'exam' && this.state.examSubMode === 'mock' && this.mockActive && !this.mockSubmitted) {
      const prevSec = Math.ceil(this.mockTimeLeft);
      this.mockTimeLeft = Math.max(0, this.mockTimeLeft - dt);
      const q = MOCK_EXAM_QUESTIONS[this.mockQuestionIdx];
      if (q) {
        this.mockQuestionElapsed[q.id] = (this.mockQuestionElapsed[q.id] ?? 0) + dt;
      }
      const nextSec = Math.ceil(this.mockTimeLeft);
      if (this.mockTimeLeft <= 0) {
        const timerEl = document.getElementById('ea-mock-timer');
        if (timerEl) timerEl.textContent = '00:00';
        this.submitMockExam();
      } else if (nextSec !== prevSec) {
        const timerEl = document.getElementById('ea-mock-timer');
        if (timerEl) {
          timerEl.textContent = this.formatClock(nextSec);
        }
        this.updateLivePacingBarDom();
      }
    }
  }

  private isDenseMockQuestion(q: (typeof MOCK_EXAM_QUESTIONS)[number]): boolean {
    const plainPromptLen = q.promptHtml.replace(/<[^>]+>/g, '').length;
    return Boolean(q.sourceBoxHtml) || plainPromptLen >= 135;
  }

  private computePacingMetrics(): {
    elapsedSec: number;
    idealSecForCurrent: number;
    elapsedPct: number;
    idealPct: number;
    status: 'ahead' | 'on_pace' | 'behind';
    statusLabel: string;
    secPerQ: number;
    curQElapsed: number;
  } {
    const total = Math.max(1, MOCK_EXAM_QUESTIONS.length);
    const totalSec = Math.max(60, this.mockTotalSec);
    const elapsedSec = Math.max(0, totalSec - this.mockTimeLeft);
    const secPerQ = Math.round(totalSec / total);
    const answeredCount = Object.keys(this.mockAnswers).length;
    const progressIndex = Math.max(answeredCount, this.mockQuestionIdx + 0.5);
    const idealSecForCurrent = Math.min(totalSec, Math.round(progressIndex * secPerQ));
    const delta = elapsedSec - idealSecForCurrent;
    const status: 'ahead' | 'on_pace' | 'behind' =
      delta < -12 ? 'ahead' : delta <= 18 ? 'on_pace' : 'behind';
    const statusLabel =
      status === 'ahead' ? '🟢 AHEAD OF PACE' : status === 'on_pace' ? '🟡 ON PACE' : '🔴 BEHIND PACE';
    const curQ = MOCK_EXAM_QUESTIONS[this.mockQuestionIdx];
    const curQElapsed = curQ ? Math.floor(this.mockQuestionElapsed[curQ.id] ?? 0) : 0;

    return {
      elapsedSec,
      idealSecForCurrent,
      elapsedPct: Math.min(100, (elapsedSec / totalSec) * 100),
      idealPct: Math.min(100, (idealSecForCurrent / totalSec) * 100),
      status,
      statusLabel,
      secPerQ,
      curQElapsed,
    };
  }

  private updateLivePacingBarDom(): void {
    if (!this.pacingTrainerEnabled) return;
    const m = this.computePacingMetrics();
    const fill = document.getElementById('ea-pace-elapsed-fill');
    if (fill) fill.style.width = `${m.elapsedPct.toFixed(1)}%`;
    const badge = document.getElementById('ea-pace-status-badge');
    if (badge) {
      badge.textContent = m.statusLabel;
      badge.className = `ea-pace-badge pace-${m.status}`;
    }
    const qClock = document.getElementById('ea-q-elapsed-clock');
    if (qClock) {
      qClock.textContent = `${m.curQElapsed}s on Q${this.mockQuestionIdx + 1}`;
    }
  }

  private formatClock(totalSeconds: number): string {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  public render(container: HTMLElement): void {
    const sub = this.state.examSubMode;
    const autopsyCount = this.state.save.examAutopsyLog.length;
    const activePreset = TARGET_EXAM_PRESETS[this.state.save.targetExamPreset] ?? TARGET_EXAM_PRESETS.common_test;
    const activeStrictness = this.state.save.inputStrictness;
    const weightMap = new Map(activePreset.preferredTabs.map((p) => [p.sub, p.weightLabel]));

    container.innerHTML = `
      <div class="panel-header ea-header">
        <div>
          <div class="panel-kicker">EXAM ARENA • ${activePreset.name.toUpperCase()}</div>
          <h2 class="panel-title">📜 ${this.getSubModeTitle(sub)}</h2>
        </div>
        <div class="ea-header-meta">
          <button id="btn-ea-lens" class="mini-cyan-btn" title="Open Multi-Perspective Lens">🔭 Lens</button>
          <button id="btn-ea-trends" class="mini-cyan-btn" title="Open Exam Trend Predictor">📈 Trends</button>
          <span class="ea-cleared-pill">✓ ${this.state.save.clearedExamActivities.length} Cleared</span>
          <span class="ea-best-pill">★ Mock: ${this.state.save.examMockBestScore}%</span>
          <button id="btn-close-exam" class="close-btn" title="Return to Globe">✕</button>
        </div>
      </div>

      <!-- Target Exam Preset & Pre-Stage Strictness Bar -->
      <div class="ea-preset-bar" style="--preset-col:${activePreset.badgeColor};">
        <div class="ea-preset-top">
          <div class="ea-preset-selector" role="group" aria-label="Target Exam Preset">
            <span class="ea-preset-kicker">🎯 TARGET EXAM PRESET:</span>
            ${TARGET_EXAM_PRESET_LIST.map(
              (p) => `
              <button class="ea-preset-btn ${p.id === activePreset.id ? 'active' : ''}" data-ea-preset="${p.id}" style="--p-col:${p.badgeColor};">
                <b>${p.shortName}</b>
                <small>${renderRuby(p.jpLabel)}</small>
              </button>
            `
            ).join('')}
          </div>
          <div class="ea-strict-mini" role="group" aria-label="Input Strictness">
            <span class="ea-preset-kicker">✍ INPUT:</span>
            ${(['tempo', 'balanced', 'strict'] as InputStrictnessMode[])
              .map(
                (m) => `
              <button class="ea-strict-pill ${activeStrictness === m ? 'active' : ''}" data-ea-strict="${m}" title="${STRICTNESS_META[m].desc}">
                ${STRICTNESS_META[m].icon} ${STRICTNESS_META[m].shortLabel}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
        <div class="ea-preset-meta-row">
          <div class="ea-preset-specs">
            <span><b>Weighting:</b> ${activePreset.weightingSummary}</span>
            <span><b>Distractors:</b> ${activePreset.distractorProfile}</span>
            <span><b>Boss Mechanic:</b> ${activePreset.bossMechanicName} (${Math.round(activePreset.shardMultiplier * 100)}% Shards)</span>
          </div>
          <button id="btn-ea-preset-boss" class="mini-gold-btn">
            ${this.presetBossOpen ? '▲ Hide Preset Boss' : `👑 Fight ${activePreset.shortName} Boss`}
          </button>
        </div>
        ${this.presetBossOpen ? this.renderPresetBossHtml(activePreset) : ''}
      </div>

      <div class="ea-subnav">
        ${EXAM_TABS.map((t) => {
          const wt = weightMap.get(t.id);
          return `
          <button class="ea-tab ${sub === t.id ? 'active' : ''} ${wt ? 'ea-tab-weighted' : ''}" data-ea-tab="${t.id}">
            <span>${t.icon}</span>
            <span>${t.label}${t.id === 'autopsy' && autopsyCount > 0 ? ` (${autopsyCount})` : ''}</span>
            ${wt ? `<span class="ea-wt-dot" title="Prioritized by ${activePreset.name}">${wt.includes('★★★') ? '★' : '•'}</span>` : ''}
          </button>
        `;
        }).join('')}
      </div>

      <div class="panel-scroll ea-body" id="ea-body">
        ${this.renderSubModeBody(sub)}
      </div>
    `;

    container.querySelector('#btn-ea-lens')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.state.setMode('lens');
    });

    container.querySelector('#btn-ea-trends')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.state.setAiSubMode('trends');
    });

    container.querySelector('#btn-close-exam')?.addEventListener('click', () => {
      this.audio.playClick();
      this.globe.clearSpecialOverlays();
      this.lastTreatyOverlayKey = '';
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-ea-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        const nextPreset = btn.dataset.eaPreset as TargetExamPresetId;
        this.presetBossEvidenceChecked = false;
        this.presetBossChoice = null;
        this.presetBossEssayPicks = [];
        this.presetBossSubmitted = false;
        this.state.setTargetExamPreset(nextPreset);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-ea-strict]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.state.setInputStrictness(btn.dataset.eaStrict as InputStrictnessMode);
      });
    });

    container.querySelector('#btn-ea-preset-boss')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.presetBossOpen = !this.presetBossOpen;
      this.onRenderRequest();
    });

    this.bindPresetBossEvents(container, activePreset);

    container.querySelectorAll<HTMLButtonElement>('[data-ea-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const nextSub = btn.dataset.eaTab as ExamSubMode;
        this.state.setExamSubMode(nextSub);
      });
    });

    this.bindSubModeEvents(container, sub);
  }

  private renderPresetBossHtml(preset: (typeof TARGET_EXAM_PRESETS)[TargetExamPresetId]): string {
    const bc = preset.bossChallenge;
    const isEssayBoss = Boolean(bc.essayKeywordPool);
    const shieldLocked = preset.id === 'common_test' && !this.presetBossEvidenceChecked;

    let bossResultHtml = '';
    if (this.presetBossSubmitted) {
      let ok = false;
      if (isEssayBoss && bc.requiredKeywords) {
        ok =
          this.presetBossEssayPicks.length === bc.requiredKeywords.length &&
          bc.requiredKeywords.every((k) => this.presetBossEssayPicks.includes(k));
      } else {
        ok = this.presetBossChoice === bc.correctIndex;
      }
      bossResultHtml = `
        <div class="quiz-explain ${ok ? 'exp-ok' : 'exp-err'}" style="margin-top:8px;">
          <b>${ok ? `👑 ${bc.bossTitle} Defeated! (+${bc.shardsReward} Shards)` : '✕ Boss Counterattacked:'}</b> ${bc.explanationHtml}
        </div>
      `;
    }

    return `
      <div class="ea-preset-boss-card">
        <div class="ea-pb-head">
          <div>
            <span class="ea-type-badge" style="color:${preset.badgeColor};">${bc.mechanicTag}</span>
            <h4>${bc.bossIcon} ${bc.bossTitle} <span class="ea-jp-sub">${renderRuby(bc.bossJp)}</span></h4>
          </div>
          ${
            preset.id === 'common_test'
              ? `<button id="btn-pb-evidence" class="mini-cyan-btn ${this.presetBossEvidenceChecked ? 'active' : ''}">
                  ${this.presetBossEvidenceChecked ? '✓ Primary Evidence Verified' : '🔍 Inspect Source Evidence (Break Shield)'}
                </button>`
              : ''
          }
        </div>
        <p class="ea-context-p" style="margin:6px 0;">${bc.promptHtml}</p>
        ${
          this.presetBossEvidenceChecked || preset.id !== 'common_test'
            ? `<div class="ea-pb-hint">💡 ${bc.evidenceHintHtml}</div>`
            : `<div class="ea-pb-hint">🛡️ <b>Source Evidence Shield Active:</b> Click "Inspect Source Evidence" first to pierce the boss’s shield!</div>`
        }
        ${
          isEssayBoss && bc.essayKeywordPool
            ? `
          <div class="ea-pb-kw-grid">
            ${bc.essayKeywordPool
              .map((kw) => {
                const picked = this.presetBossEssayPicks.includes(kw);
                let cls = 'ea-pb-kw-btn';
                if (picked) cls += ' picked';
                if (this.presetBossSubmitted && bc.requiredKeywords) {
                  if (bc.requiredKeywords.includes(kw)) cls += ' opt-correct';
                  else if (picked) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-pb-kw="${escapeHtml(kw)}">${picked ? '✓ ' : ''}${escapeHtml(kw)}</button>`;
              })
              .join('')}
          </div>
          <div class="forge-next-row" style="margin-top:8px;">
            <button id="btn-pb-submit-essay" class="btn-primary-gold btn-sm" ${this.presetBossSubmitted || this.presetBossEssayPicks.length === 0 ? 'disabled' : ''}>
              Submit Essay Thesis (${this.presetBossEssayPicks.length}/3 Keywords) →
            </button>
          </div>
        `
            : `
          <div class="quiz-options" style="margin-top:8px;">
            ${(bc.options ?? [])
              .map((opt, idx) => {
                let cls = 'quiz-opt';
                if (this.presetBossSubmitted) {
                  if (idx === bc.correctIndex) cls += ' opt-correct';
                  else if (idx === this.presetBossChoice) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-pb-opt="${idx}" ${shieldLocked ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
              })
              .join('')}
          </div>
        `
        }
        ${bossResultHtml}
      </div>
    `;
  }

  private bindPresetBossEvents(
    container: HTMLElement,
    preset: (typeof TARGET_EXAM_PRESETS)[TargetExamPresetId]
  ): void {
    const bc = preset.bossChallenge;
    container.querySelector('#btn-pb-evidence')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCorrect(1);
      this.presetBossEvidenceChecked = true;
      this.onRenderRequest();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-pb-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.presetBossSubmitted) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.pbOpt);
        this.presetBossChoice = idx;
        this.presetBossSubmitted = true;
        if (idx === bc.correctIndex) {
          this.state.emit('bossDefeat');
          this.state.awardExamReward(`preset_boss_${preset.id}`, bc.shardsReward, `Defeated ${bc.bossTitle}`);
        } else {
          this.audio.playWrong();
        }
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-pb-kw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.presetBossSubmitted) return;
        const kw = btn.dataset.pbKw!;
        this.audio.playClick();
        if (this.presetBossEssayPicks.includes(kw)) {
          this.presetBossEssayPicks = this.presetBossEssayPicks.filter((x) => x !== kw);
        } else if (this.presetBossEssayPicks.length < 3) {
          this.presetBossEssayPicks = [...this.presetBossEssayPicks, kw];
        }
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-pb-submit-essay')?.addEventListener('click', () => {
      if (this.presetBossSubmitted || !bc.requiredKeywords) return;
      this.audio.unlock();
      this.presetBossSubmitted = true;
      const ok =
        this.presetBossEssayPicks.length === bc.requiredKeywords.length &&
        bc.requiredKeywords.every((k) => this.presetBossEssayPicks.includes(k));
      if (ok) {
        this.state.emit('bossDefeat');
        this.state.awardExamReward(`preset_boss_${preset.id}`, bc.shardsReward, `Essay Rubric Mastered: ${bc.bossTitle}`);
      } else {
        this.audio.playWrong();
      }
      this.onRenderRequest();
    });
  }

  private getSubModeTitle(sub: ExamSubMode): string {
    switch (sub) {
      case 'source':
        return 'Primary Source Decoder & Kanbun Helper';
      case 'trap':
        return 'Exam Trap Breaker (大学入試ひっかけ見破り)';
      case 'blank_slate':
        return 'Blank-Slate Recall Mastery Challenge (白地図・年表再現)';
      case 'presentation':
        return 'Student Presentation Builder Mode (探究発表スライド修正)';
      case 'dialogue':
        return 'Common Test Dialogue Puzzle';
      case 'fact':
        return 'Fact vs. Opinion Sorter';
      case 'cartoon':
        return 'Satirical Cartoon & Propaganda Analyzer';
      case 'map':
        return 'Dynamic Historical Map Challenge';
      case 'graph':
        return 'Data & Graph Detective';
      case 'treaty':
        return 'Diplomatic Treaty Clause Reconstruction';
      case 'mock':
        return 'Timed Mock Exam Simulator (共通テスト)';
      case 'autopsy':
        return 'Post-Exam Cognitive Skill Autopsy';
    }
  }

  private renderSubModeBody(sub: ExamSubMode): string {
    switch (sub) {
      case 'source':
        return this.renderPrimarySourceHtml();
      case 'presentation':
        return this.presentationBuilder.renderHtml();
      case 'trap':
        return this.renderTrapBreakerHtml();
      case 'blank_slate':
        return this.renderBlankSlateHtml();
      case 'dialogue':
        return this.renderDialoguePuzzleHtml();
      case 'fact':
        return this.renderFactOpinionHtml();
      case 'cartoon':
        return this.renderCartoonAnalyzerHtml();
      case 'map':
        return this.renderDynamicMapHtml();
      case 'graph':
        return this.renderGraphDetectiveHtml();
      case 'treaty':
        return this.renderTreatyClauseHtml();
      case 'mock':
        return this.renderMockExamHtml();
      case 'autopsy':
        return this.renderAutopsyHtml();
    }
  }

  // ==================== 1 & 2. PRIMARY SOURCE DECODER + KANBUN HELPER ====================

  private renderPrimarySourceHtml(): string {
    const sc = PRIMARY_SOURCE_CASES[this.sourceIdx] ?? PRIMARY_SOURCE_CASES[0];
    const foundIds = this.attemptedKeywordIds[sc.id] ?? [];
    const totalKeywords = sc.tokens.filter((t) => t.isKeyword).length;
    const unlockedTranslation = !sc.isClassicalOrKanbun || foundIds.length >= sc.requiredKeywordAttempts;
    const showTranslation = unlockedTranslation && Boolean(this.translationOpen[sc.id]);
    const activeToken = sc.tokens.find((t) => t.id === this.inspectedTokenId && t.isKeyword);
    const chosen = this.sourceAnswerIdx[sc.id];
    const answered = chosen !== undefined;

    return `
      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${PRIMARY_SOURCE_CASES.map(
            (c, i) => `
            <button class="ea-case-pill ${i === this.sourceIdx ? 'active' : ''}" data-src-idx="${i}">
              ${c.isClassicalOrKanbun ? '📜' : '📓'} ${c.title.split('—')[0].split('(')[0].trim()}
            </button>
          `
          ).join('')}
        </div>
        <div class="ea-tool-controls">
          <button id="btn-toggle-magnifier" class="ea-tool-btn ${this.magnifierOn ? 'active-cyan' : ''}">
            🔎 Magnifier ${this.magnifierOn ? 'ON' : 'OFF'}
          </button>
          <button id="btn-toggle-kanbun-helper" class="ea-tool-btn ${
            showTranslation ? 'active-gold' : unlockedTranslation ? '' : 'locked'
          }" ${unlockedTranslation ? '' : 'title="Identify key historical keywords in the original text first"'}>
            ${
              unlockedTranslation
                ? showTranslation
                  ? '📖 Hide 現代語訳 Helper'
                  : '📖 Show 現代語訳 Helper'
                : `🔒 現代語訳 (${foundIds.length}/${sc.requiredKeywordAttempts} Keywords)`
            }
          </button>
        </div>
      </div>

      <div class="ea-doc-meta">
        <span class="ea-type-badge">${sc.docTypeLabel}</span>
        ${renderSubjectBadges([sc.subject])}
        <span class="ea-year-chip">${sc.yearLabel}</span>
        <span class="ea-kw-counter">Keywords Tagged: <b>${foundIds.length}/${totalKeywords}</b></span>
      </div>

      <div class="ea-doc-title-row">
        <h3>${sc.title}</h3>
        <span class="ea-jp-sub">${renderRuby(sc.jpTitle)}</span>
      </div>
      <p class="ea-context-p">${sc.contextHtml}</p>

      <div class="ea-source-split ${showTranslation ? 'split-open' : ''}">
        <div class="ea-parchment-box ${this.magnifierOn ? 'magnifier-cursor' : ''}">
          <div class="ea-parchment-head">
            <span>ORIGINAL PRIMARY SOURCE — CLICK HIGHLIGHTABLE TERMS TO INSPECT & TAG</span>
          </div>
          <div class="ea-parchment-text">
            ${sc.tokens
              .map((tok) => {
                if (!tok.isKeyword) {
                  return `<span class="ea-plain-tok">${tok.textHtml}</span>`;
                }
                const isTagged = foundIds.includes(tok.id);
                const isInspected = this.inspectedTokenId === tok.id;
                return `<button class="ea-kw-tok ${isTagged ? 'tagged' : ''} ${
                  isInspected ? 'inspected' : ''
                }" data-tok-id="${tok.id}" title="Click to inspect with Magnifier & tag keyword">${tok.textHtml}${
                  isTagged ? ' <span class="ea-tag-check">✓</span>' : ''
                }</button>`;
              })
              .join('')}
          </div>
        </div>

        ${
          showTranslation
            ? `
          <div class="ea-translation-box">
            <div class="ea-parchment-head">
              <span>📖 MODERN JAPANESE & ENGLISH HELPER (現代語訳)</span>
            </div>
            <div class="ea-translation-body">${sc.modernTranslationHtml}</div>
          </div>
        `
            : ''
        }
      </div>

      ${
        this.magnifierOn && activeToken
          ? `
        <div class="ea-magnifier-lens">
          <div class="ea-lens-badge">🔎 MAGNIFYING LENS • ${activeToken.tagLabel ?? 'KEY TERM'}</div>
          <div class="ea-lens-zoom">${activeToken.textHtml}</div>
          <p class="ea-lens-note">${activeToken.magnifyingNote ?? ''}</p>
        </div>
      `
          : `
        <div class="ea-hint-strip">
          💡 Click highlighted historical terms inside the parchment document to activate the <b>Magnifying Lens</b> and unlock the <b>Kanbun / Classical Japanese 現代語訳 Helper</b>!
        </div>
      `
      }

      <div class="quiz-box ea-quiz-box">
        <div class="box-label">PRIMARY SOURCE INTERPRETATION (+${sc.shardsReward} SHARDS)</div>
        <div class="quiz-prompt">${sc.questionPromptHtml}</div>
        <div class="quiz-options">
          ${sc.options
            .map((opt, idx) => {
              let cls = 'quiz-opt';
              if (answered) {
                if (idx === sc.correctIndex) cls += ' opt-correct';
                else if (idx === chosen && idx !== sc.correctIndex) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-src-opt="${idx}">${opt}</button>`;
            })
            .join('')}
        </div>
        ${
          answered && chosen !== sc.correctIndex
            ? renderSocraticTutorHtml(`ea_src_${sc.id}`, this.socraticSteps[`ea_src_${sc.id}`] ?? 0, {
                questionId: sc.id,
                promptText: sc.questionPromptHtml,
                correctAnswerText: sc.options[sc.correctIndex] ?? '',
                explanationText: sc.explanationHtml,
              })
            : ''
        }
        ${
          answered && (chosen === sc.correctIndex || (this.socraticSteps[`ea_src_${sc.id}`] ?? 0) >= 3)
            ? `<div class="quiz-explain ${chosen === sc.correctIndex ? 'exp-ok' : 'exp-err'}">
                <b>${chosen === sc.correctIndex ? 'Source Decoded!' : 'Logged to Post-Exam Autopsy:'}</b> ${sc.explanationHtml}
              </div>`
            : ''
        }
      </div>
    `;
  }

  // ==================== 3. COMMON TEST DIALOGUE PUZZLE ====================

  private renderDialoguePuzzleHtml(): string {
    const dp = DIALOGUE_PUZZLES[this.dialogueIdx] ?? DIALOGUE_PUZZLES[0];
    const chosen = this.dialogueAnswerIdx[dp.id];
    const answered = chosen !== undefined;

    return `
      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${DIALOGUE_PUZZLES.map(
            (p, i) => `
            <button class="ea-case-pill ${i === this.dialogueIdx ? 'active' : ''}" data-dlg-idx="${i}">
              💬 ${p.title.replace('Seminar Debate: ', '')}
            </button>
          `
          ).join('')}
        </div>
        <span class="ea-year-chip">${dp.eraLabel}</span>
      </div>

      <div class="ea-doc-title-row">
        <h3>${dp.title}</h3>
        <span class="ea-jp-sub">${renderRuby(dp.jpTitle)}</span>
      </div>

      <div class="ea-sources-grid">
        ${dp.sources
          .map(
            (s) => `
          <div class="ea-mini-source">
            <div class="ea-mini-source-tag">${s.label}</div>
            <div class="ea-mini-source-title">${s.title}</div>
            <p>${s.contentHtml}</p>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="quiz-prompt ea-dlg-prompt">${dp.promptHtml}</div>

      <div class="ea-dialogue-list">
        ${dp.options
          .map((opt, idx) => {
            let cls = 'ea-dialogue-card';
            if (answered) {
              if (opt.isCorrect) cls += ' opt-correct';
              else if (idx === chosen) cls += ' opt-wrong';
            }
            return `
              <button class="${cls}" data-dlg-opt="${idx}">
                <div class="ea-dlg-avatar">${opt.avatar}</div>
                <div class="ea-dlg-content">
                  <div class="ea-dlg-speaker"><b>${opt.speaker}</b> <span>${opt.role}</span></div>
                  <div class="ea-dlg-speech">“${opt.statementHtml}”</div>
                  ${
                    answered
                      ? `<div class="ea-dlg-critique">${opt.isCorrect ? '✓ ' : '✕ '}${opt.critiqueHtml}</div>`
                      : ''
                  }
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // ==================== 4. FACT VS. OPINION SORTER ====================

  private renderFactOpinionHtml(): string {
    const set = FACT_OPINION_SETS[this.factSetIdx] ?? FACT_OPINION_SETS[0];
    const total = set.cards.length;
    const card = set.cards[Math.min(this.factCardIdx, total - 1)];
    const userChoice = this.factChoices[card.id];
    const sortedCount = set.cards.filter((c) => this.factChoices[c.id] !== undefined).length;
    const correctCount = set.cards.filter((c) => this.factChoices[c.id] === c.category).length;

    return `
      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${FACT_OPINION_SETS.map(
            (s, i) => `
            <button class="ea-case-pill ${i === this.factSetIdx ? 'active' : ''}" data-fo-set="${i}">
              ⚖ Set ${i + 1}: ${s.title.split(':')[1]?.trim() ?? s.title}
            </button>
          `
          ).join('')}
        </div>
        <span class="ea-kw-counter">Sorted: <b>${sortedCount}/${total}</b> • Accuracy: <b>${correctCount}/${Math.max(1, sortedCount)}</b></span>
      </div>

      <p class="ea-context-p">${set.subtitle}</p>

      <div class="ea-fo-progress">
        ${set.cards
          .map((c, i) => {
            const ch = this.factChoices[c.id];
            const st =
              ch === undefined
                ? ''
                : ch === c.category
                  ? 'fo-dot-ok'
                  : 'fo-dot-err';
            return `<button class="ea-fo-dot ${i === this.factCardIdx ? 'active' : ''} ${st}" data-fo-card="${i}">${
              i + 1
            }</button>`;
          })
          .join('')}
      </div>

      <div class="ea-fo-card">
        <div class="ea-fo-card-top">
          <span class="ea-type-badge">${card.eraTag}</span>
          <span class="ea-jp-sub">${renderRuby(card.jpBadge)}</span>
        </div>
        <div class="ea-fo-statement">“${card.statementHtml}”</div>

        <div class="ea-fo-bins">
          <button class="ea-bin-btn bin-fact ${userChoice === 'fact' ? 'selected' : ''}" data-fo-pick="fact">
            <span class="bin-icon">📋</span>
            <span class="bin-title">VERIFIABLE FACT</span>
            <span class="bin-sub">事実 (Documented Date / Treaty / Statute)</span>
          </button>
          <button class="ea-bin-btn bin-opinion ${userChoice === 'opinion' ? 'selected' : ''}" data-fo-pick="opinion">
            <span class="bin-icon">🎭</span>
            <span class="bin-title">INTERPRETATION / BIAS</span>
            <span class="bin-sub">解釈・偏見 (Value Judgment / Historiography)</span>
          </button>
        </div>

        ${
          userChoice !== undefined
            ? `
          <div class="quiz-explain ${userChoice === card.category ? 'exp-ok' : 'exp-err'}">
            <b>${userChoice === card.category ? '✓ Accurate Classification!' : '✕ Misclassified (Logged to Autopsy):'}</b>
            ${card.rubricExplanation}
          </div>
          <div class="forge-next-row">
            <span>Card ${this.factCardIdx + 1} of ${total}</span>
            ${
              this.factCardIdx + 1 < total
                ? `<button id="btn-fo-next" class="btn-primary-gold btn-sm">Next Statement →</button>`
                : `<span class="txt-emerald">★ Set Complete! (${correctCount}/${total} correct)</span>`
            }
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  // ==================== 5. SATIRICAL CARTOON & PROPAGANDA ANALYZER ====================

  private renderCartoonAnalyzerHtml(): string {
    const c = SATIRICAL_CARTOON_CASES[this.cartoonIdx] ?? SATIRICAL_CARTOON_CASES[0];
    const decoded = this.decodedHotspots[c.id] ?? [];
    const activeHs = c.hotspots.find((h) => h.id === this.activeHotspotId) ?? c.hotspots[0];
    const activeDecoded = decoded.includes(activeHs.id);

    return `
      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${SATIRICAL_CARTOON_CASES.map(
            (item, i) => `
            <button class="ea-case-pill ${i === this.cartoonIdx ? 'active' : ''}" data-cart-idx="${i}">
              🖼 Plate ${i + 1}: ${item.eraLabel}
            </button>
          `
          ).join('')}
        </div>
        <span class="ea-kw-counter">Symbols Decoded: <b>${decoded.length}/${c.hotspots.length}</b></span>
      </div>

      <div class="ea-doc-title-row">
        <h3>${c.title}</h3>
        <span class="ea-jp-sub">${renderRuby(c.jpTitle)}</span>
      </div>
      <p class="ea-context-p">${c.captionHtml}</p>

      <div class="ea-cartoon-layout">
        <div class="ea-cartoon-stage">
          <img src="${c.imagePath}" alt="${c.title}" class="ea-cartoon-img" loading="lazy" decoding="async" />
          ${c.hotspots
            .map((h, i) => {
              const isDone = decoded.includes(h.id);
              const isSel = activeHs.id === h.id;
              return `
                <button
                  class="ea-hotspot ${isDone ? 'hs-done' : ''} ${isSel ? 'hs-active' : ''}"
                  style="left:${h.xPct}%; top:${h.yPct}%;"
                  data-hs-id="${h.id}"
                  title="${h.label}"
                >
                  <span>${isDone ? '✓' : i + 1}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="quiz-box ea-quiz-box">
          <div class="box-label">SYMBOL INSPECTOR • ${activeHs.label.toUpperCase()}</div>
          ${
            activeDecoded
              ? `
            <div class="quiz-explain exp-ok">
              <b>✓ Symbol Decoded:</b> ${activeHs.decodedMeaning}
            </div>
          `
              : `
            <div class="quiz-prompt">${activeHs.question}</div>
            <div class="quiz-options">
              ${activeHs.options
                .map(
                  (opt, idx) => `
                <button class="quiz-opt ${
                  this.hotspotLastWrong === `${activeHs.id}:${idx}` ? 'opt-wrong' : ''
                }" data-hs-opt="${idx}">${opt}</button>
              `
                )
                .join('')}
            </div>
          `
          }
        </div>
      </div>
    `;
  }

  // ==================== 6. DYNAMIC HISTORICAL MAP CHALLENGE ====================

  private renderDynamicMapHtml(): string {
    const mc = DYNAMIC_MAP_CHALLENGES[this.mapIdx] ?? DYNAMIC_MAP_CHALLENGES[0];
    const selected = this.mapSelections[mc.id] ?? [];
    const verified = Boolean(this.mapVerified[mc.id]);

    const targetIds =
      mc.modeType === 'pinpoint'
        ? mc.pins.filter((p) => p.isTarget).map((p) => p.id)
        : mc.zones.filter((z) => z.isTarget).map((z) => z.id);
    const isExactMatch =
      selected.length === targetIds.length && targetIds.every((id) => selected.includes(id));

    return `
      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${DYNAMIC_MAP_CHALLENGES.map(
            (m, i) => `
            <button class="ea-case-pill ${i === this.mapIdx ? 'active' : ''}" data-map-idx="${i}">
              🗺 ${m.centuryLabel}
            </button>
          `
          ).join('')}
        </div>
        <span class="ea-kw-counter">Selected: <b>${selected.length}/${targetIds.length}</b></span>
      </div>

      <div class="ea-doc-title-row">
        <h3>${mc.title}</h3>
        <span class="ea-jp-sub">${renderRuby(mc.jpTitle)}</span>
      </div>
      <p class="ea-context-p">${mc.instructionsHtml}</p>

      <div class="ea-map-canvas-wrap">
        <svg viewBox="0 0 560 320" class="ea-map-svg" aria-label="${mc.title}">
          <defs>
            <linearGradient id="eaOcean" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#07132b" />
              <stop offset="100%" stop-color="#0d2244" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="560" height="320" fill="url(#eaOcean)" />
          ${[64, 128, 192, 256]
            .map((y) => `<line x1="0" y1="${y}" x2="560" y2="${y}" stroke="rgba(212,175,55,0.1)" stroke-dasharray="4 4" />`)
            .join('')}
          ${[112, 224, 336, 448]
            .map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="320" stroke="rgba(212,175,55,0.1)" stroke-dasharray="4 4" />`)
            .join('')}

          ${mc.landmassPaths
            .map(
              (d) =>
                `<path d="${d}" fill="#172c4d" stroke="#d4af37" stroke-opacity="0.55" stroke-width="1.6" />`
            )
            .join('')}

          ${mc.zones
            .map((z) => {
              const isSel = selected.includes(z.id);
              let fill = isSel ? 'rgba(0, 240, 255, 0.34)' : 'rgba(212, 175, 55, 0.08)';
              let stroke = isSel ? '#00f0ff' : 'rgba(243, 229, 171, 0.45)';
              if (verified) {
                if (z.isTarget && isSel) {
                  fill = 'rgba(44, 230, 155, 0.42)';
                  stroke = '#2ce69b';
                } else if (z.isTarget && !isSel) {
                  fill = 'rgba(243, 229, 171, 0.28)';
                  stroke = '#f3e5ab';
                } else if (!z.isTarget && isSel) {
                  fill = 'rgba(255, 77, 109, 0.38)';
                  stroke = '#ff4d6d';
                }
              }
              const pts = z.points.split(' ').map((p) => p.split(',').map(Number));
              const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
              const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
              return `
                <g class="ea-map-zone" data-map-item="${z.id}" style="cursor:pointer;">
                  <polygon points="${z.points}" fill="${fill}" stroke="${stroke}" stroke-width="2" />
                  <text x="${cx}" y="${cy}" text-anchor="middle" fill="#eef3fb" font-size="10.5" font-weight="700">${z.label.split('(')[0].trim()}</text>
                </g>
              `;
            })
            .join('')}

          ${mc.pins
            .map((p) => {
              const isSel = selected.includes(p.id);
              let fill = isSel ? '#00f0ff' : '#d4af37';
              if (verified) {
                if (p.isTarget && isSel) fill = '#2ce69b';
                else if (p.isTarget && !isSel) fill = '#f3e5ab';
                else if (!p.isTarget && isSel) fill = '#ff4d6d';
              }
              return `
                <g class="ea-map-pin" data-map-item="${p.id}" style="cursor:pointer;">
                  <circle cx="${p.x}" cy="${p.y}" r="${isSel ? 11 : 8}" fill="${fill}" fill-opacity="0.28" stroke="${fill}" stroke-width="2" />
                  <circle cx="${p.x}" cy="${p.y}" r="4.2" fill="${fill}" />
                  <text x="${p.x + 12}" y="${p.y + 4}" fill="#eef3fb" font-size="11" font-weight="700">${p.label} (${p.jpLabel})</text>
                </g>
              `;
            })
            .join('')}
        </svg>
      </div>

      <div class="ea-map-actions">
        <button id="btn-map-verify" class="btn-primary-gold btn-sm">Verify Historical Map (+${mc.shardsReward} Shards)</button>
        <button id="btn-map-reset" class="hud-btn">Clear Selection</button>
      </div>

      ${
        verified
          ? `
        <div class="quiz-explain ${isExactMatch ? 'exp-ok' : 'exp-err'}">
          <b>${isExactMatch ? '✓ Cartography Verified!' : '✕ Map Misread (Logged to Autopsy):'}</b> ${mc.explanationHtml}
        </div>
      `
          : ''
      }
    `;
  }

  // ==================== 7. DATA & GRAPH DETECTIVE ====================

  private renderGraphDetectiveHtml(): string {
    const gc = DATA_GRAPH_CASES[this.graphIdx] ?? DATA_GRAPH_CASES[0];
    const pickedAnomaly = this.selectedAnomalyId[gc.id];
    const chosenOpt = this.graphAnswerIdx[gc.id];
    const answered = chosenOpt !== undefined;

    const maxVal = Math.max(...gc.points.map((p) => p.value)) * 1.15;
    const minVal = 0;
    const W = 520;
    const H = 200;
    const padL = 46;
    const padR = 24;
    const padT = 22;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const coords = gc.points.map((p, i) => {
      const x = padL + (i / Math.max(1, gc.points.length - 1)) * plotW;
      const y = padT + plotH - ((p.value - minVal) / Math.max(1, maxVal - minVal)) * plotH;
      return { ...p, x, y };
    });

    const polylinePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPts = `${padL},${padT + plotH} ${polylinePts} ${padL + plotW},${padT + plotH}`;

    return `
      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${DATA_GRAPH_CASES.map(
            (g, i) => `
            <button class="ea-case-pill ${i === this.graphIdx ? 'active' : ''}" data-grp-idx="${i}">
              📈 Chart ${i + 1}: ${g.points[0].xLabel}–${g.points[g.points.length - 1].xLabel}
            </button>
          `
          ).join('')}
        </div>
        ${renderSubjectBadges([gc.subject])}
      </div>

      <div class="ea-doc-title-row">
        <h3>${gc.title}</h3>
        <span class="ea-jp-sub">${renderRuby(gc.jpTitle)}</span>
      </div>
      <p class="ea-context-p">${gc.subtitle}</p>

      <div class="ea-graph-wrap">
        <svg viewBox="0 0 ${W} ${H}" class="ea-graph-svg">
          <defs>
            <linearGradient id="eaGraphFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.34" />
              <stop offset="100%" stop-color="#00f0ff" stop-opacity="0.02" />
            </linearGradient>
          </defs>
          <text x="${padL}" y="14" fill="#9eb2cc" font-size="10">${gc.metricUnit}</text>
          ${[0, 0.25, 0.5, 0.75, 1]
            .map((t) => {
              const y = padT + plotH - t * plotH;
              const val = Math.round(minVal + t * (maxVal - minVal));
              return `
                <line x1="${padL}" y1="${y}" x2="${padL + plotW}" y2="${y}" stroke="rgba(255,255,255,0.09)" />
                <text x="${padL - 8}" y="${y + 3}" text-anchor="end" fill="#9eb2cc" font-size="9.5">${val}</text>
              `;
            })
            .join('')}

          <polygon points="${areaPts}" fill="url(#eaGraphFill)" />
          <polyline points="${polylinePts}" fill="none" stroke="#00f0ff" stroke-width="2.6" />

          ${coords
            .map((pt) => {
              const isPicked = pickedAnomaly && pt.anomalyId === pickedAnomaly;
              const isAnom = Boolean(pt.isAnomaly);
              return `
                <g class="ea-graph-pt" ${isAnom ? `data-anom-id="${pt.anomalyId}" style="cursor:pointer;"` : ''}>
                  ${
                    isAnom
                      ? `<circle cx="${pt.x}" cy="${pt.y}" r="${isPicked ? 13 : 10}" fill="${
                          isPicked ? 'rgba(44,230,155,0.32)' : 'rgba(243,229,171,0.22)'
                        }" stroke="${isPicked ? '#2ce69b' : '#f3e5ab'}" stroke-width="2" />`
                      : ''
                  }
                  <circle cx="${pt.x}" cy="${pt.y}" r="${isAnom ? 5 : 3.5}" fill="${
                isPicked ? '#2ce69b' : isAnom ? '#f3e5ab' : '#00f0ff'
              }" />
                  <text x="${pt.x}" y="${padT + plotH + 18}" text-anchor="middle" fill="${
                isAnom ? '#f3e5ab' : '#9eb2cc'
              }" font-size="10.5" font-weight="${isAnom ? '700' : '400'}">${pt.xLabel}</text>
                </g>
              `;
            })
            .join('')}
        </svg>
      </div>

      <div class="quiz-box ea-quiz-box">
        <div class="box-label">
          ${
            pickedAnomaly
              ? `✓ ANOMALY ISOLATED (${pickedAnomaly.replace('anom_', '')}) — MATCH HISTORICAL CATALYST (+${gc.shardsReward} SHARDS)`
              : 'STEP 1: CLICK A GLOWING GOLD ANOMALY POINT ON THE CHART ABOVE (OR ANSWER DIRECTLY)'
          }
        </div>
        <div class="quiz-prompt">${gc.questionHtml}</div>
        <div class="quiz-options">
          ${gc.options
            .map((opt, idx) => {
              let cls = 'quiz-opt';
              if (answered) {
                if (idx === gc.correctIndex) cls += ' opt-correct';
                else if (idx === chosenOpt && idx !== gc.correctIndex) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-grp-opt="${idx}">${opt}</button>`;
            })
            .join('')}
        </div>
        ${
          answered
            ? `<div class="quiz-explain ${chosenOpt === gc.correctIndex ? 'exp-ok' : 'exp-err'}">
                <b>${chosenOpt === gc.correctIndex ? '✓ Anomaly Explained!' : '✕ Logged to Post-Exam Autopsy:'}</b> ${gc.explanationHtml}
              </div>`
            : ''
        }
      </div>
    `;
  }

  // ==================== 8. DIPLOMATIC TREATY CLAUSE RECONSTRUCTION ====================

  private renderTreatyClauseHtml(): string {
    const tr = TREATY_CASES[this.treatyIdx] ?? TREATY_CASES[0];
    const selMap = this.treatySelections[tr.id] ?? {};
    const verified = Boolean(this.treatyVerified[tr.id]);
    const allCorrect = tr.blanks.every((b) => selMap[b.id] === b.correctOption);
    const globeSpec = verified && allCorrect ? tr.globeConsequenceAfter : tr.globePreviewBefore;

    return `
      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${TREATY_CASES.map(
            (t, i) => `
            <button class="ea-case-pill ${i === this.treatyIdx ? 'active' : ''}" data-tr-idx="${i}">
              ✍ ${t.title.split('(')[0].replace('Treaty of ', '')} (${t.year})
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="ea-doc-title-row">
        <h3>${tr.title}</h3>
        <span class="ea-jp-sub">${renderRuby(tr.jpTitle)}</span>
      </div>
      <div class="ea-treaty-sig">Signatories: <b>${tr.signatories}</b></div>

      <div class="ea-parchment-box ea-treaty-doc">
        <div class="ea-parchment-head"><span>DIPLOMATIC TREATY TEXT — FILL IN THE MISSING CLAUSES</span></div>
        <div class="ea-treaty-clauses">
          ${tr.clauseParts
            .map((part) => {
              if (typeof part === 'string') return `<span>${part}</span>`;
              const blank = tr.blanks.find((b) => b.id === part.blankId)!;
              const cur = selMap[blank.id] ?? '';
              const stClass = verified
                ? cur === blank.correctOption
                  ? 'sel-ok'
                  : 'sel-err'
                : '';
              return `
                <select class="ea-clause-select ${stClass}" data-tr-blank="${blank.id}" aria-label="${blank.label}">
                  <option value="">[ Select ${blank.label} ]</option>
                  ${blank.options
                    .map(
                      (o) =>
                        `<option value="${o.replace(/"/g, '&quot;')}" ${
                          cur === o ? 'selected' : ''
                        }>${o}</option>`
                    )
                    .join('')}
                </select>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="ea-map-actions">
        <button id="btn-treaty-ratify" class="btn-primary-gold btn-sm">
          🌐 Ratify Treaty & Project on 3D Globe (+${tr.shardsReward} Shards)
        </button>
      </div>

      <div class="ea-globe-consequence ${verified && allCorrect ? 'conseq-active' : ''}">
        <div class="box-label">3D GLOBE GEOPOLITICAL CONSEQUENCE</div>
        <p>${globeSpec.consequenceSummaryHtml}</p>
      </div>
    `;
  }

  // ==================== 9. TIMED MOCK EXAM SIMULATOR + PACING & TRIAGE TRAINER ====================

  private renderMockExamHtml(): string {
    const total = MOCK_EXAM_QUESTIONS.length;
    const answeredCount = Object.keys(this.mockAnswers).length;
    const preset = TARGET_EXAM_PRESETS[this.state.save.targetExamPreset] ?? TARGET_EXAM_PRESETS.common_test;
    const idealPerQ = Math.round(preset.mockTimeSec / Math.max(1, total));

    if (!this.mockActive && !this.mockSubmitted) {
      return `
        <div class="ea-mock-intro">
          <div class="ea-type-badge">UNIVERSITY ENTRANCE COMMON TEST • 大学入学共通テスト</div>
          <h3>Timed Mock Exam Simulator (歴史総合 + 日本史・世界史)</h3>
          <p class="ea-context-p">
            Replicates Common Test pacing and multi-source synthesis across <b>${total} exam questions</b> in <b>${this.formatClock(preset.mockTimeSec)}</b>.
            Use the Question Navigator to jump or strategically triage dense questions, then submit to generate your full <b>Post-Exam Cognitive & Triage Autopsy</b>.
          </p>

          <div class="ea-triage-toggle-card ${this.pacingTrainerEnabled ? 'triage-on' : ''}">
            <div class="ea-tt-info">
              <div class="ea-tt-title">⚡ Exam Pacing & Triage Trainer (時間配分・戦略的スキップ訓練)</div>
              <p class="ea-tt-desc">
                Adds a live <b>Pacing Bar</b> (ideal ~${idealPerQ}s/question vs. elapsed time) and a <b>Strategic Skip / Flag</b> button that awards <b>+30 Triage Bonus Shards</b> whenever you quickly flag a dense source/trap question in under 15s and sweep high-yield questions first!
              </p>
            </div>
            <button id="btn-toggle-pacing-trainer" class="sync-toggle-btn ${this.pacingTrainerEnabled ? 'sync-on' : ''}">
              <span class="sync-dot"></span>
              TRIAGE: ${this.pacingTrainerEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div class="ea-mock-specs">
            <div><span>Questions</span><b>${total} Multi-Source</b></div>
            <div><span>Time Limit</span><b>${this.formatClock(preset.mockTimeSec)}</b></div>
            <div><span>Ideal Pace</span><b>~${idealPerQ}s / Q</b></div>
            <div><span>Best Score</span><b>${this.state.save.examMockBestScore}%</b></div>
          </div>
          <button id="btn-start-mock" class="btn-primary-gold">Begin Timed Mock Exam →</button>
        </div>
      `;
    }

    if (this.mockSubmitted) {
      const tr = this.lastTriageReport;
      return `
        <div class="ea-mock-results">
          <div class="ea-type-badge">MOCK EXAM COMPLETE • COMMON TEST REPORT</div>
          <h3 class="ea-score-hero">${this.mockLastScorePct}% <span>(${this.mockLastCorrect}/${total} Correct)</span></h3>
          <p class="ea-context-p">
            ${
              this.mockLastScorePct >= 80
                ? 'Outstanding Common Test mastery! Your cross-source synthesis and chronological precision meet top university standards.'
                : 'Diagnostic complete! Every missed question has been tagged by cognitive skill inside the Post-Exam Autopsy.'
            }
          </p>
          ${
            tr && tr.enabled
              ? `
            <div class="ea-triage-summary-strip">
              <div class="ea-ts-cell"><span>Finish Pace</span><b class="pace-txt-${tr.paceStatus}">${tr.paceStatus === 'ahead' ? '🟢 Ahead' : tr.paceStatus === 'on_pace' ? '🟡 On Pace' : '🔴 Behind'} (${this.formatClock(tr.totalElapsedSec)})</b></div>
              <div class="ea-ts-cell"><span>Avg / Question</span><b>${tr.avgSecPerQuestion}s</b></div>
              <div class="ea-ts-cell"><span>Smart Skips (&lt;15s)</span><b>${tr.fastTriagedCount}/${tr.denseCount} Dense</b></div>
              <div class="ea-ts-cell"><span>Triage Bonus</span><b class="text-cyan">+${tr.triageBonusShards} Shards</b></div>
            </div>
          `
              : ''
          }
          <div class="ea-map-actions">
            <button id="btn-open-autopsy-now" class="btn-primary-gold">🩺 Open Post-Exam Autopsy →</button>
            <button id="btn-retry-mock" class="hud-btn">Retake Mock Exam</button>
          </div>
        </div>
      `;
    }

    const q = MOCK_EXAM_QUESTIONS[this.mockQuestionIdx] ?? MOCK_EXAM_QUESTIONS[0];
    const picked = this.mockAnswers[q.id];
    const isFlagged = Boolean(this.mockFlagged[q.id]);
    const isDense = this.isDenseMockQuestion(q);
    const pacing = this.computePacingMetrics();
    const flaggedIndices = MOCK_EXAM_QUESTIONS.map((item, idx) => ({ item, idx })).filter(
      ({ item }) => Boolean(this.mockFlagged[item.id])
    );

    return `
      <div class="ea-mock-topbar">
        <div class="ea-mock-nav">
          ${MOCK_EXAM_QUESTIONS.map((item, i) => {
            const isAns = this.mockAnswers[item.id] !== undefined;
            const isFlg = Boolean(this.mockFlagged[item.id]);
            const isTriaged = Boolean(this.mockQuickTriaged[item.id]);
            return `
              <button class="ea-qnav-btn ${i === this.mockQuestionIdx ? 'current' : ''} ${
                isAns ? 'answered' : ''
              } ${isFlg ? 'flagged' : ''} ${isTriaged ? 'triaged' : ''}" data-mock-q="${i}" title="Question ${i + 1}${isFlg ? ' (Flagged)' : ''}">
                Q${i + 1}${isFlg ? '⚑' : ''}
              </button>
            `;
          }).join('')}
        </div>
        <div class="ea-mock-clock-group">
          <button id="btn-toggle-pacing-live" class="ea-mini-triage-btn ${this.pacingTrainerEnabled ? 'on' : ''}" title="Toggle Pacing & Triage Trainer">
            ⚡ Pacing: ${this.pacingTrainerEnabled ? 'ON' : 'OFF'}
          </button>
          <div class="exam-timer">⏱ <span id="ea-mock-timer">${this.formatClock(Math.ceil(this.mockTimeLeft))}</span></div>
        </div>
      </div>

      ${
        this.pacingTrainerEnabled
          ? `
        <div class="ea-pacing-bar-panel">
          <div class="ea-pace-head">
            <span class="ea-pace-title">⚡ PACING BAR • Ideal ~${pacing.secPerQ}s/Q</span>
            <span id="ea-q-elapsed-clock" class="ea-q-clock">${pacing.curQElapsed}s on Q${this.mockQuestionIdx + 1}</span>
            <span id="ea-pace-status-badge" class="ea-pace-badge pace-${pacing.status}">${pacing.statusLabel}</span>
          </div>
          <div class="ea-pace-track">
            <div class="ea-pace-ideal-marker" style="left:${pacing.idealPct.toFixed(1)}%;" title="Ideal section progress marker">
              <span>Ideal</span>
            </div>
            <div id="ea-pace-elapsed-fill" class="ea-pace-fill pace-fill-${pacing.status}" style="width:${pacing.elapsedPct.toFixed(1)}%;"></div>
          </div>
          ${
            this.mockTriageFeedback
              ? `<div class="ea-triage-toast">${this.mockTriageFeedback}</div>`
              : ''
          }
          ${
            flaggedIndices.length > 0
              ? `
            <div class="ea-flagged-jump-strip">
              <span class="ea-fj-label">⚑ Flagged to Revisit (${flaggedIndices.length}):</span>
              ${flaggedIndices
                .map(({ item, idx }) => {
                  const ans = this.mockAnswers[item.id] !== undefined;
                  return `<button class="ea-fj-chip ${ans ? 'fj-answered' : ''}" data-mock-q="${idx}">Q${idx + 1} ${ans ? '✓' : '→'}</button>`;
                })
                .join('')}
            </div>
          `
              : ''
          }
        </div>
      `
          : ''
      }

      <div class="ea-doc-meta">
        <span class="ea-type-badge">${q.sectionTag}</span>
        ${renderSubjectBadges([q.subject])}
        ${
          this.pacingTrainerEnabled && isDense
            ? `<span class="ea-dense-pill" title="Multi-source or dense reading question — good candidate for <15s Strategic Skip if unsure">⚠ Dense Source Q</span>`
            : ''
        }
        <div class="ea-doc-meta-actions">
          ${
            this.pacingTrainerEnabled
              ? `<button id="btn-mock-strategic-skip" class="ea-tool-btn active-cyan" title="Flag this question & jump immediately to the next unanswered question (<15s on dense questions earns Triage Bonus!)">
                  ⚡ Strategic Skip / Flag
                </button>`
              : ''
          }
          <button id="btn-mock-flag" class="ea-tool-btn ${isFlagged ? 'active-gold' : ''}">
            ${isFlagged ? '⚑ Flagged' : '⚐ Flag'}
          </button>
        </div>
      </div>

      ${
        q.sourceBoxHtml
          ? `
        <div class="ea-mini-source ea-mock-source">
          <div class="ea-mini-source-tag">${q.sourceBoxTitle ?? 'EXAM SOURCE'}</div>
          <p>${q.sourceBoxHtml}</p>
        </div>
      `
          : ''
      }

      <div class="quiz-box ea-quiz-box">
        <div class="quiz-prompt">${q.promptHtml}</div>
        <div class="quiz-options">
          ${q.options
            .map(
              (opt, idx) => `
            <button class="quiz-opt ${picked === idx ? 'ea-mock-selected' : ''}" data-mock-opt="${idx}">
              <b>(${idx + 1})</b> ${opt}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="ea-mock-footer">
        <button id="btn-mock-prev" class="hud-btn" ${this.mockQuestionIdx === 0 ? 'disabled' : ''}>◀ Prev</button>
        <span class="ea-kw-counter">Answered: <b>${answeredCount}/${total}</b></span>
        <div class="ea-mock-footer-right">
          ${
            this.mockQuestionIdx + 1 < total
              ? `<button id="btn-mock-next" class="hud-btn active-cyan">Next ▶</button>`
              : ''
          }
          <button id="btn-mock-submit" class="btn-primary-gold btn-sm">Submit & Autopsy</button>
        </div>
      </div>
    `;
  }

  // ==================== 10. POST-EXAM AUTOPSY ====================

  private renderAutopsyHtml(): string {
    const log = this.state.save.examAutopsyLog;
    const totalMisses = log.length;
    const counts: Record<CognitiveSkillTag, number> = {
      chronology_error: 0,
      map_misread: 0,
      cause_effect_confusion: 0,
      textbook_detail_gap: 0,
    };
    for (const r of log) {
      counts[r.skill] = (counts[r.skill] ?? 0) + 1;
    }

    const filtered =
      this.autopsyFilter === 'all' ? log : log.filter((r) => r.skill === this.autopsyFilter);
    const tr = this.lastTriageReport;

    return `
      <div class="ea-autopsy-head">
        <div>
          <p class="ea-context-p">
            Breaks down every missed Mock Exam & Exam Arena question by Common Test cognitive skill and reports your Exam Pacing & Triage efficiency.
          </p>
        </div>
        ${
          totalMisses > 0
            ? `<button id="btn-clear-autopsy" class="hud-btn">Clear Log</button>`
            : ''
        }
      </div>

      ${
        tr
          ? `
        <div class="ea-triage-autopsy-card">
          <div class="ea-ta-head">
            <span class="ea-type-badge">⚡ EXAM PACING & TRIAGE EFFICIENCY REPORT</span>
            <span class="ea-pace-badge pace-${tr.paceStatus}">
              ${tr.paceStatus === 'ahead' ? '🟢 AHEAD OF PACE' : tr.paceStatus === 'on_pace' ? '🟡 ON PACE' : '🔴 BEHIND PACE'}
            </span>
          </div>
          <div class="ea-triage-summary-strip">
            <div class="ea-ts-cell"><span>Total Time</span><b>${this.formatClock(tr.totalElapsedSec)} / ${this.formatClock(tr.idealTotalSec)}</b></div>
            <div class="ea-ts-cell"><span>Avg Speed</span><b>${tr.avgSecPerQuestion}s / Q</b></div>
            <div class="ea-ts-cell"><span>Fast Triage (&lt;15s)</span><b>${tr.fastTriagedCount}/${tr.denseCount} Dense Qs</b></div>
            <div class="ea-ts-cell"><span>Flagged Revisited</span><b>${tr.flaggedAnsweredCount}/${tr.flaggedCount} Answered</b></div>
            <div class="ea-ts-cell"><span>Triage Bonus</span><b class="text-cyan">+${tr.triageBonusShards} Shards</b></div>
          </div>
        </div>
      `
          : ''
      }

      <div class="ea-skill-grid">
        ${COGNITIVE_SKILL_META.map((sk) => {
          const cnt = counts[sk.id];
          const pct = totalMisses > 0 ? Math.round((cnt / totalMisses) * 100) : 0;
          const isAct = this.autopsyFilter === sk.id;
          return `
            <button class="ea-skill-card ${isAct ? 'active' : ''}" data-autopsy-filter="${sk.id}" style="--sk-col:${sk.color};">
              <div class="ea-sk-top">
                <span class="ea-sk-icon">${sk.icon}</span>
                <span class="ea-sk-count">${cnt}</span>
              </div>
              <div class="ea-sk-label">${sk.label}</div>
              <div class="ea-sk-jp">${renderRuby(sk.jpLabel)}</div>
              <div class="ea-sk-bar"><div class="ea-sk-fill" style="width:${pct}%; background:${sk.color};"></div></div>
              <div class="ea-sk-rx">${sk.prescription}</div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="ea-autopsy-filter-row">
        <button class="ea-case-pill ${this.autopsyFilter === 'all' ? 'active' : ''}" data-autopsy-filter="all">
          All Missed Questions (${totalMisses})
        </button>
        <button class="ea-case-pill" data-ea-jump-sub="mock">⏱ Take Timed Mock Exam</button>
      </div>

      ${
        filtered.length === 0
          ? `
        <div class="ea-empty-autopsy">
          <div class="ea-empty-icon">🩺</div>
          <h4>${totalMisses === 0 ? 'Zero Missed Questions Recorded Yet!' : 'No Misses in This Cognitive Skill Category'}</h4>
          <p>Complete the <b>Timed Mock Exam Simulator</b> or any Exam Arena drill—any mistakes will automatically appear here with targeted 3D Globe & skill review links.</p>
        </div>
      `
          : `
        <div class="ea-autopsy-list">
          ${filtered
            .map((rec) => {
              const sk = COGNITIVE_SKILL_META.find((m) => m.id === rec.skill)!;
              return `
                <div class="ea-autopsy-item" style="border-left-color:${sk.color};">
                  <div class="ea-autopsy-item-top">
                    <span class="ea-sk-pill" style="color:${sk.color}; border-color:${sk.color};">${sk.icon} ${sk.label}</span>
                    <span class="ea-year-chip">From: ${rec.sourceMode.toUpperCase()}</span>
                  </div>
                  <div class="ea-autopsy-prompt">${rec.promptSummary}</div>
                  <div class="ea-autopsy-diff">
                    <span class="txt-crimson">✕ Your Answer: ${rec.chosenLabel}</span>
                    <span class="txt-emerald">✓ Correct: ${rec.correctLabel}</span>
                  </div>
                  <p class="ea-autopsy-exp">${rec.explanationHtml}</p>
                  <div class="ea-autopsy-links">
                    ${
                      rec.reviewNodeId
                        ? `<button class="mini-gold-btn" data-autopsy-node="${rec.reviewNodeId}">🌐 Inspect on 3D Globe</button>`
                        : ''
                    }
                    <button class="mini-cyan-btn" data-ea-jump-sub="${rec.reviewSubMode ?? sk.recommendedSubMode}">
                      🎯 Drill ${sk.label}
                    </button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `
      }
    `;
  }

  // ==================== EVENT BINDINGS ====================

  private bindSubModeEvents(container: HTMLElement, sub: ExamSubMode): void {
    container.querySelectorAll<HTMLButtonElement>('[data-socratic-next]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const key = btn.dataset.socraticNext ?? '';
        this.socraticSteps[key] = Math.min(3, (this.socraticSteps[key] ?? 0) + 1);
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-socratic-retry]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const key = btn.dataset.socraticRetry ?? '';
        if (key.startsWith('ea_src_')) {
          const id = key.slice('ea_src_'.length);
          delete this.sourceAnswerIdx[id];
        }
        this.onRenderRequest();
      });
    });

    if (sub === 'source') {
      const sc = PRIMARY_SOURCE_CASES[this.sourceIdx] ?? PRIMARY_SOURCE_CASES[0];

      container.querySelectorAll<HTMLButtonElement>('[data-src-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.sourceIdx = Number(btn.dataset.srcIdx);
          this.inspectedTokenId = null;
          this.onRenderRequest();
        });
      });

      container.querySelector('#btn-toggle-magnifier')?.addEventListener('click', () => {
        this.audio.playClick();
        this.magnifierOn = !this.magnifierOn;
        this.onRenderRequest();
      });

      container.querySelector('#btn-toggle-kanbun-helper')?.addEventListener('click', () => {
        const found = this.attemptedKeywordIds[sc.id] ?? [];
        const unlocked = !sc.isClassicalOrKanbun || found.length >= sc.requiredKeywordAttempts;
        if (!unlocked) {
          this.audio.playWrong();
          this.state.emit('toast', {
            text: `Identify at least ${sc.requiredKeywordAttempts} historical keywords in the original text to unlock 現代語訳!`,
            kind: 'crimson',
          });
          return;
        }
        this.audio.playClick();
        this.translationOpen[sc.id] = !this.translationOpen[sc.id];
        this.onRenderRequest();
      });

      container.querySelectorAll<HTMLButtonElement>('[data-tok-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          const tid = btn.dataset.tokId!;
          this.inspectedTokenId = tid;
          const prev = this.attemptedKeywordIds[sc.id] ?? [];
          if (!prev.includes(tid)) {
            this.attemptedKeywordIds[sc.id] = [...prev, tid];
            this.audio.playCorrect(this.attemptedKeywordIds[sc.id].length);
            if (
              sc.isClassicalOrKanbun &&
              this.attemptedKeywordIds[sc.id].length === sc.requiredKeywordAttempts
            ) {
              this.state.emit('toast', {
                text: '🔓 Modern Japanese (現代語訳) Helper Unlocked!',
                kind: 'cyan',
              });
            }
          } else {
            this.audio.playClick();
          }
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<HTMLButtonElement>('[data-src-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.sourceAnswerIdx[sc.id] !== undefined) return;
          this.audio.unlock();
          const idx = Number(btn.dataset.srcOpt);
          this.sourceAnswerIdx[sc.id] = idx;
          if (idx === sc.correctIndex) {
            this.state.awardExamReward(sc.id, sc.shardsReward, `Decoded ${sc.title}`);
          } else {
            this.state.recordExamAutopsyMistake({
              questionId: sc.id,
              sourceMode: 'source',
              promptSummary: `${sc.title}: ${sc.questionPromptHtml}`,
              chosenLabel: sc.options[idx],
              correctLabel: sc.options[sc.correctIndex],
              explanationHtml: sc.explanationHtml,
              skill: sc.skill,
              reviewNodeId: sc.reviewNodeId,
              reviewSubMode: 'source',
            });
          }
          this.onRenderRequest();
        });
      });
    } else if (sub === 'dialogue') {
      const dp = DIALOGUE_PUZZLES[this.dialogueIdx] ?? DIALOGUE_PUZZLES[0];
      container.querySelectorAll<HTMLButtonElement>('[data-dlg-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.dialogueIdx = Number(btn.dataset.dlgIdx);
          this.onRenderRequest();
        });
      });
      container.querySelectorAll<HTMLButtonElement>('[data-dlg-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.dialogueAnswerIdx[dp.id] !== undefined) return;
          this.audio.unlock();
          const idx = Number(btn.dataset.dlgOpt);
          this.dialogueAnswerIdx[dp.id] = idx;
          const opt = dp.options[idx];
          const correctOpt = dp.options.find((o) => o.isCorrect)!;
          if (opt.isCorrect) {
            this.state.awardExamReward(dp.id, dp.shardsReward, 'Dialogue Synthesis Mastered');
          } else {
            this.state.recordExamAutopsyMistake({
              questionId: dp.id,
              sourceMode: 'dialogue',
              promptSummary: `${dp.title} — Selected ${opt.speaker}`,
              chosenLabel: `${opt.speaker}: ${opt.statementHtml.slice(0, 80)}…`,
              correctLabel: `${correctOpt.speaker}: ${correctOpt.statementHtml.slice(0, 80)}…`,
              explanationHtml: opt.critiqueHtml,
              skill: dp.skill,
              reviewNodeId: dp.reviewNodeId,
              reviewSubMode: 'dialogue',
            });
          }
          this.onRenderRequest();
        });
      });
    } else if (sub === 'fact') {
      const set = FACT_OPINION_SETS[this.factSetIdx] ?? FACT_OPINION_SETS[0];
      const card = set.cards[Math.min(this.factCardIdx, set.cards.length - 1)];

      container.querySelectorAll<HTMLButtonElement>('[data-fo-set]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.factSetIdx = Number(btn.dataset.foSet);
          this.factCardIdx = 0;
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<HTMLButtonElement>('[data-fo-card]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.factCardIdx = Number(btn.dataset.foCard);
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<HTMLButtonElement>('[data-fo-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.factChoices[card.id] !== undefined) return;
          this.audio.unlock();
          const pick = btn.dataset.foPick as 'fact' | 'opinion';
          this.factChoices[card.id] = pick;
          if (pick === card.category) {
            this.audio.playCorrect(this.state.save.combo + 1);
          } else {
            this.state.recordExamAutopsyMistake({
              questionId: card.id,
              sourceMode: 'fact',
              promptSummary: `Fact vs. Opinion: "${card.statementHtml.slice(0, 95)}…"`,
              chosenLabel: pick === 'fact' ? 'Verifiable Fact (事実)' : 'Interpretation / Bias (解釈)',
              correctLabel: card.category === 'fact' ? 'Verifiable Fact (事実)' : 'Interpretation / Bias (解釈)',
              explanationHtml: card.rubricExplanation,
              skill: 'textbook_detail_gap',
              reviewSubMode: 'fact',
            });
          }
          const allDone = set.cards.every((c) => this.factChoices[c.id] !== undefined);
          if (allDone && !this.factSetRewarded[set.id]) {
            this.factSetRewarded[set.id] = true;
            const rightCount = set.cards.filter((c) => this.factChoices[c.id] === c.category).length;
            const acc = rightCount / Math.max(1, set.cards.length);
            if (acc >= 0.6) {
              this.state.awardExamReward(
                set.id,
                set.shardsReward,
                `Fact vs. Opinion Set Cleared (${rightCount}/${set.cards.length})`
              );
            }
          }
          this.onRenderRequest();
        });
      });

      container.querySelector('#btn-fo-next')?.addEventListener('click', () => {
        this.audio.playClick();
        this.factCardIdx = Math.min(set.cards.length - 1, this.factCardIdx + 1);
        this.onRenderRequest();
      });
    } else if (sub === 'cartoon') {
      const c = SATIRICAL_CARTOON_CASES[this.cartoonIdx] ?? SATIRICAL_CARTOON_CASES[0];
      const activeHs = c.hotspots.find((h) => h.id === this.activeHotspotId) ?? c.hotspots[0];

      container.querySelectorAll<HTMLButtonElement>('[data-cart-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.cartoonIdx = Number(btn.dataset.cartIdx);
          this.activeHotspotId = null;
          this.hotspotLastWrong = null;
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<HTMLButtonElement>('[data-hs-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.activeHotspotId = btn.dataset.hsId!;
          this.hotspotLastWrong = null;
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<HTMLButtonElement>('[data-hs-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          const idx = Number(btn.dataset.hsOpt);
          if (idx === activeHs.correctIndex) {
            this.hotspotLastWrong = null;
            const prev = this.decodedHotspots[c.id] ?? [];
            if (!prev.includes(activeHs.id)) {
              const next = [...prev, activeHs.id];
              this.decodedHotspots[c.id] = next;
              if (next.length === c.hotspots.length) {
                this.state.awardExamReward(
                  c.id,
                  c.shardsReward,
                  `Cartoon Plate Decoded (${next.length}/${c.hotspots.length})`
                );
              } else {
                this.audio.playCorrect(next.length);
              }
            }
          } else {
            this.hotspotLastWrong = `${activeHs.id}:${idx}`;
            this.state.recordExamAutopsyMistake({
              questionId: `${c.id}_${activeHs.id}`,
              sourceMode: 'cartoon',
              promptSummary: `${c.title} — ${activeHs.label}`,
              chosenLabel: activeHs.options[idx],
              correctLabel: activeHs.options[activeHs.correctIndex],
              explanationHtml: activeHs.decodedMeaning,
              skill: 'textbook_detail_gap',
              reviewNodeId: c.reviewNodeId,
              reviewSubMode: 'cartoon',
            });
          }
          this.onRenderRequest();
        });
      });
    } else if (sub === 'map') {
      const mc = DYNAMIC_MAP_CHALLENGES[this.mapIdx] ?? DYNAMIC_MAP_CHALLENGES[0];

      container.querySelectorAll<HTMLButtonElement>('[data-map-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.mapIdx = Number(btn.dataset.mapIdx);
          this.syncGlobeForSubMode();
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<SVGElement>('[data-map-item]').forEach((el) => {
        el.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playClick();
          const itemId = el.getAttribute('data-map-item')!;
          const prev = this.mapSelections[mc.id] ?? [];
          this.mapSelections[mc.id] = prev.includes(itemId)
            ? prev.filter((id) => id !== itemId)
            : [...prev, itemId];
          this.mapVerified[mc.id] = false;
          this.onRenderRequest();
        });
      });

      container.querySelector('#btn-map-reset')?.addEventListener('click', () => {
        this.audio.playClick();
        this.mapSelections[mc.id] = [];
        this.mapVerified[mc.id] = false;
        this.onRenderRequest();
      });

      container.querySelector('#btn-map-verify')?.addEventListener('click', () => {
        if (this.mapVerified[mc.id]) return;
        this.audio.unlock();
        const selected = this.mapSelections[mc.id] ?? [];
        const targetIds =
          mc.modeType === 'pinpoint'
            ? mc.pins.filter((p) => p.isTarget).map((p) => p.id)
            : mc.zones.filter((z) => z.isTarget).map((z) => z.id);
        this.mapVerified[mc.id] = true;
        const ok =
          selected.length === targetIds.length && targetIds.every((id) => selected.includes(id));
        if (ok) {
          this.state.awardExamReward(mc.id, mc.shardsReward, `Map Verified: ${mc.centuryLabel}`);
        } else {
          this.state.recordExamAutopsyMistake({
            questionId: mc.id,
            sourceMode: 'map',
            promptSummary: `Dynamic Map: ${mc.title}`,
            chosenLabel: `${selected.length} region(s)/pin(s) selected`,
            correctLabel: `${targetIds.length} exact historical targets`,
            explanationHtml: mc.explanationHtml,
            skill: 'map_misread',
            reviewNodeId: mc.reviewNodeId,
            reviewSubMode: 'map',
          });
        }
        this.onRenderRequest();
      });
    } else if (sub === 'graph') {
      const gc = DATA_GRAPH_CASES[this.graphIdx] ?? DATA_GRAPH_CASES[0];

      container.querySelectorAll<HTMLButtonElement>('[data-grp-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.graphIdx = Number(btn.dataset.grpIdx);
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<SVGElement>('[data-anom-id]').forEach((el) => {
        el.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playRadarPing(0.9);
          this.selectedAnomalyId[gc.id] = el.getAttribute('data-anom-id')!;
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<HTMLButtonElement>('[data-grp-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.graphAnswerIdx[gc.id] !== undefined) return;
          this.audio.unlock();
          const idx = Number(btn.dataset.grpOpt);
          this.graphAnswerIdx[gc.id] = idx;
          if (!this.selectedAnomalyId[gc.id]) {
            this.selectedAnomalyId[gc.id] = gc.targetAnomalyId;
          }
          if (idx === gc.correctIndex) {
            this.state.awardExamReward(gc.id, gc.shardsReward, 'Data Anomaly Solved');
          } else {
            this.state.recordExamAutopsyMistake({
              questionId: gc.id,
              sourceMode: 'graph',
              promptSummary: `Data Detective: ${gc.title}`,
              chosenLabel: gc.options[idx],
              correctLabel: gc.options[gc.correctIndex],
              explanationHtml: gc.explanationHtml,
              skill: gc.skill,
              reviewNodeId: gc.reviewNodeId,
              reviewSubMode: 'graph',
            });
          }
          this.onRenderRequest();
        });
      });
    } else if (sub === 'treaty') {
      const tr = TREATY_CASES[this.treatyIdx] ?? TREATY_CASES[0];

      container.querySelectorAll<HTMLButtonElement>('[data-tr-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.treatyIdx = Number(btn.dataset.trIdx);
          this.lastTreatyOverlayKey = '';
          this.syncGlobeForSubMode();
          this.onRenderRequest();
        });
      });

      container.querySelectorAll<HTMLSelectElement>('[data-tr-blank]').forEach((sel) => {
        sel.addEventListener('change', () => {
          const bid = sel.dataset.trBlank!;
          this.treatySelections[tr.id] = {
            ...(this.treatySelections[tr.id] ?? {}),
            [bid]: sel.value,
          };
          this.treatyVerified[tr.id] = false;
        });
      });

      container.querySelector('#btn-treaty-ratify')?.addEventListener('click', () => {
        if (this.treatyVerified[tr.id]) return;
        this.audio.unlock();
        const selMap = this.treatySelections[tr.id] ?? {};
        this.treatyVerified[tr.id] = true;
        const allCorrect = tr.blanks.every((b) => selMap[b.id] === b.correctOption);
        if (allCorrect) {
          this.lastTreatyOverlayKey = '';
          this.syncGlobeForSubMode();
          this.audio.playEraUnlock();
          this.state.awardExamReward(tr.id, tr.shardsReward, `Ratified ${tr.title}`);
        } else {
          this.state.recordExamAutopsyMistake({
            questionId: tr.id,
            sourceMode: 'treaty',
            promptSummary: `Treaty Clause Reconstruction: ${tr.title}`,
            chosenLabel: tr.blanks.map((b) => selMap[b.id] || '(blank)').join(' / '),
            correctLabel: tr.blanks.map((b) => b.correctOption).join(' / '),
            explanationHtml: tr.globeConsequenceAfter.consequenceSummaryHtml,
            skill: 'map_misread',
            reviewNodeId: tr.reviewNodeId,
            reviewSubMode: 'treaty',
          });
        }
        this.onRenderRequest();
      });
    } else if (sub === 'presentation') {
      this.presentationBuilder.bindEvents(container);
    } else if (sub === 'mock') {
      container.querySelector('#btn-toggle-pacing-trainer')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playSyncLock(!this.pacingTrainerEnabled);
        this.pacingTrainerEnabled = !this.pacingTrainerEnabled;
        this.onRenderRequest();
      });

      container.querySelector('#btn-toggle-pacing-live')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.pacingTrainerEnabled = !this.pacingTrainerEnabled;
        this.onRenderRequest();
      });

      container.querySelector('#btn-start-mock')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playTimeJump();
        this.startMockExam();
      });

      container.querySelector('#btn-retry-mock')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.startMockExam();
      });

      container.querySelector('#btn-open-autopsy-now')?.addEventListener('click', () => {
        this.audio.playClick();
        this.state.setExamSubMode('autopsy');
      });

      container.querySelectorAll<HTMLButtonElement>('[data-mock-q]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.mockQuestionIdx = Number(btn.dataset.mockQ);
          this.mockTriageFeedback = null;
          this.onRenderRequest();
        });
      });

      const q = MOCK_EXAM_QUESTIONS[this.mockQuestionIdx] ?? MOCK_EXAM_QUESTIONS[0];
      container.querySelector('#btn-mock-flag')?.addEventListener('click', () => {
        this.audio.playClick();
        this.mockFlagged[q.id] = !this.mockFlagged[q.id];
        this.onRenderRequest();
      });

      container.querySelector('#btn-mock-strategic-skip')?.addEventListener('click', () => {
        this.audio.unlock();
        this.mockFlagged[q.id] = true;
        const spent = this.mockQuestionElapsed[q.id] ?? 0;
        const dense = this.isDenseMockQuestion(q);
        if (dense && spent < 15) {
          this.mockQuickTriaged[q.id] = true;
          this.mockTriageFeedback = `⚡ Smart Triage! Flagged dense Q${this.mockQuestionIdx + 1} in ${Math.max(1, Math.round(spent))}s — +30 Triage Bonus banked!`;
          this.audio.playCardSnap();
        } else {
          this.mockTriageFeedback = `⚑ Flagged Q${this.mockQuestionIdx + 1} for revisit — jumping to next open question.`;
          this.audio.playClick();
        }
        // Jump to next unanswered & unflagged question, or next unanswered
        const total = MOCK_EXAM_QUESTIONS.length;
        let nextIdx = -1;
        for (let step = 1; step < total; step++) {
          const cand = (this.mockQuestionIdx + step) % total;
          const cq = MOCK_EXAM_QUESTIONS[cand];
          if (this.mockAnswers[cq.id] === undefined && !this.mockFlagged[cq.id]) {
            nextIdx = cand;
            break;
          }
        }
        if (nextIdx === -1) {
          for (let step = 1; step < total; step++) {
            const cand = (this.mockQuestionIdx + step) % total;
            const cq = MOCK_EXAM_QUESTIONS[cand];
            if (this.mockAnswers[cq.id] === undefined) {
              nextIdx = cand;
              break;
            }
          }
        }
        if (nextIdx !== -1) {
          this.mockQuestionIdx = nextIdx;
        }
        this.onRenderRequest();
      });

      container.querySelectorAll<HTMLButtonElement>('[data-mock-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playClick();
          this.mockAnswers[q.id] = Number(btn.dataset.mockOpt);
          this.onRenderRequest();
        });
      });

      container.querySelector('#btn-mock-prev')?.addEventListener('click', () => {
        this.audio.playClick();
        this.mockQuestionIdx = Math.max(0, this.mockQuestionIdx - 1);
        this.onRenderRequest();
      });

      container.querySelector('#btn-mock-next')?.addEventListener('click', () => {
        this.audio.playClick();
        this.mockQuestionIdx = Math.min(MOCK_EXAM_QUESTIONS.length - 1, this.mockQuestionIdx + 1);
        this.onRenderRequest();
      });

      container.querySelector('#btn-mock-submit')?.addEventListener('click', () => {
        this.audio.unlock();
        this.submitMockExam();
      });
    } else if (sub === 'autopsy') {
      container.querySelectorAll<HTMLButtonElement>('[data-autopsy-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.autopsyFilter = btn.dataset.autopsyFilter as CognitiveSkillTag | 'all';
          this.onRenderRequest();
        });
      });

      container.querySelector('#btn-clear-autopsy')?.addEventListener('click', () => {
        this.audio.playClick();
        this.state.clearExamAutopsyLog();
        this.onRenderRequest();
      });

      container.querySelectorAll<HTMLButtonElement>('[data-autopsy-node]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          const nid = btn.dataset.autopsyNode!;
          if (this.state.selectNode(nid, true)) {
            this.audio.playTimeJump();
          }
        });
      });

      container.querySelectorAll<HTMLButtonElement>('[data-ea-jump-sub]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.state.setExamSubMode(btn.dataset.eaJumpSub as ExamSubMode);
        });
      });
    } else if (sub === 'trap') {
      container.querySelectorAll<HTMLButtonElement>('[data-trap-case]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playCardSnap();
          this.trapIdx = Number(btn.dataset.trapCase);
          this.trapSelectedStatement = null;
          this.trapSelectedPattern = null;
          this.trapSubmitted = false;
          this.onRenderRequest();
        });
      });
      container.querySelectorAll<HTMLButtonElement>('[data-trap-stmt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.trapSubmitted) return;
          this.audio.playCardSnap();
          this.trapSelectedStatement = Number(btn.dataset.trapStmt);
          this.onRenderRequest();
        });
      });
      container.querySelectorAll<HTMLButtonElement>('[data-trap-pat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.trapSubmitted) return;
          this.audio.playCardSnap();
          this.trapSelectedPattern = btn.dataset.trapPat as ExamTrapPatternId;
          this.onRenderRequest();
        });
      });
      container.querySelector('#btn-trap-submit')?.addEventListener('click', () => {
        if (this.trapSelectedStatement === null || this.trapSubmitted) return;
        this.audio.unlock();
        const q = EXAM_TRAP_QUESTIONS[this.trapIdx];
        this.trapSubmitted = true;
        const stmtOk = this.trapSelectedStatement === q.falseIndex;
        const patOk = this.trapSelectedPattern === q.trapPattern;
        this.state.save.causalityAttempts += 1;
        this.state.recordWeaknessSample(q.eraId, ['politics'], stmtOk, stmtOk ? 6.0 : 12.0);
        if (stmtOk && patOk) {
          this.state.awardExamReward(`trap_${q.id}`, 85, `Trap Broken + Pattern Bonus! (${q.title})`);
        } else if (stmtOk) {
          this.state.awardExamReward(`trap_${q.id}`, 45, `False Statement Spotted! (${q.title})`);
        } else {
          this.audio.playWrong();
          this.state.recordExamAutopsyMistake({
            questionId: q.id,
            sourceMode: 'trap',
            promptSummary: `Trap Breaker: ${q.title}`,
            chosenLabel: `Statement ${String.fromCharCode(65 + this.trapSelectedStatement)}`,
            correctLabel: `Statement ${String.fromCharCode(65 + q.falseIndex)} (${q.trapPattern})`,
            explanationHtml: q.explanationHtml,
            skill: 'textbook_detail_gap',
            reviewSubMode: 'trap',
          });
        }
        this.onRenderRequest();
      });
      container.querySelector('#btn-trap-next')?.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.trapIdx = (this.trapIdx + 1) % EXAM_TRAP_QUESTIONS.length;
        this.trapSelectedStatement = null;
        this.trapSelectedPattern = null;
        this.trapSubmitted = false;
        this.onRenderRequest();
      });
    } else if (sub === 'blank_slate') {
      const ch = BLANK_SLATE_CHALLENGES[this.bsChallengeIdx];
      container.querySelectorAll<HTMLButtonElement>('[data-bs-era]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playCardSnap();
          this.bsChallengeIdx = Number(btn.dataset.bsEra);
          const nextCh = BLANK_SLATE_CHALLENGES[this.bsChallengeIdx];
          this.bsActiveTargetId = nextCh.targets[0].id;
          this.bsPlacedPins = {};
          this.bsPlacedYears = {};
          this.bsGraded = false;
          this.onRenderRequest();
        });
      });
      container.querySelectorAll<HTMLButtonElement>('[data-bs-target]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.bsActiveTargetId = btn.dataset.bsTarget!;
          this.onRenderRequest();
        });
      });
      const svgEl = container.querySelector<SVGSVGElement>('#bs-map-svg');
      svgEl?.addEventListener('click', (e) => {
        if (this.bsGraded) return;
        const rect = svgEl.getBoundingClientRect();
        const x = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 600);
        const y = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * 300);
        this.audio.unlock();
        this.audio.playCardSnap();
        this.bsPlacedPins[this.bsActiveTargetId] = { x, y };
        // Auto-advance to next unplaced target if available
        const nextUnplaced = ch.targets.find((t) => !this.bsPlacedPins[t.id]);
        if (nextUnplaced) this.bsActiveTargetId = nextUnplaced.id;
        this.onRenderRequest();
      });
      container.querySelectorAll<HTMLInputElement>('[data-bs-year]').forEach((inp) => {
        inp.addEventListener('input', () => {
          if (this.bsGraded) return;
          const tid = inp.dataset.bsYear!;
          this.bsPlacedYears[tid] = Number(inp.value);
          const lbl = container.querySelector(`[data-bs-year-lbl="${tid}"]`);
          if (lbl) lbl.textContent = `${inp.value} CE`;
        });
      });
      container.querySelector('#btn-bs-reset')?.addEventListener('click', () => {
        this.audio.playClick();
        this.bsPlacedPins = {};
        this.bsPlacedYears = {};
        this.bsGraded = false;
        this.bsActiveTargetId = ch.targets[0].id;
        this.onRenderRequest();
      });
      container.querySelector('#btn-bs-grade')?.addEventListener('click', () => {
        if (this.bsGraded) return;
        this.audio.unlock();
        const span = Math.max(1, ch.timelineEnd - ch.timelineStart);
        const midYear = Math.round((ch.timelineStart + ch.timelineEnd) / 2);
        let spatialSum = 0;
        let chronoSum = 0;
        for (const t of ch.targets) {
          const pin = this.bsPlacedPins[t.id];
          if (pin) {
            const dist = Math.hypot(pin.x - t.x, pin.y - t.y);
            spatialSum += Math.max(0, 100 - dist * 0.75);
          }
          const yrGuess = this.bsPlacedYears[t.id] ?? midYear;
          const errRatio = Math.abs(yrGuess - t.year) / span;
          chronoSum += Math.max(0, 100 - errRatio * 180);
        }
        const denom = Math.max(1, ch.targets.length);
        this.bsSpatialScore = Math.round(spatialSum / denom);
        this.bsChronoScore = Math.round(chronoSum / denom);
        this.bsGraded = true;
        const avg = Math.round((this.bsSpatialScore + this.bsChronoScore) / 2);
        this.state.save.causalityAttempts += 1;
        this.state.recordWeaknessSample(ch.eraId, ['politics'], avg >= 60, 8.0);
        if (avg >= 55) {
          this.state.awardExamReward(
            `blank_slate_${ch.id}`,
            60 + Math.round(avg * 0.5),
            `Blank-Slate Recall Graded (${avg}% Precision)`
          );
        } else {
          this.audio.playCardSnap();
        }
        this.onRenderRequest();
      });
    }
  }

  private renderTrapBreakerHtml(): string {
    const q = EXAM_TRAP_QUESTIONS[this.trapIdx];
    const stmtOk = this.trapSubmitted && this.trapSelectedStatement === q.falseIndex;
    const patOk = this.trapSubmitted && this.trapSelectedPattern === q.trapPattern;

    return `
      <div class="ea-case-pills">
        ${EXAM_TRAP_QUESTIONS.map(
          (item, idx) => `
          <button class="stage-pill ${idx === this.trapIdx ? 'active' : ''}" data-trap-case="${idx}">
            🕵️ ${idx + 1}. ${escapeHtml(item.title.slice(0, 22))}
          </button>
        `
        ).join('')}
      </div>

      <div class="ea-card">
        <div class="ea-card-head">
          <div>
            <div class="box-label">${escapeHtml(q.examTag)}</div>
            <h3 class="ea-card-title">${escapeHtml(q.title)}</h3>
          </div>
          <button class="report-mini-btn" data-report-node="${q.id}" data-report-title="${escapeHtml(q.title)}" title="Report Fact or Typo">⚑ Report</button>
        </div>
        <p class="ea-sub"><b>Step 1:</b> Pick the ONE <b>FALSE</b> statement among these four exam-style sentences. <b>Step 2:</b> Tag which Japanese university entrance exam trap makes it wrong for bonus Shards!</p>

        <div class="trap-stmt-list">
          ${q.statements
            .map((stmt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              let cls = 'trap-stmt-btn';
              if (this.trapSelectedStatement === idx) cls += ' is-picked';
              if (this.trapSubmitted) {
                if (idx === q.falseIndex) cls += ' opt-correct';
                else if (idx === this.trapSelectedStatement) cls += ' opt-wrong';
              }
              return `
                <button class="${cls}" data-trap-stmt="${idx}">
                  <span class="trap-letter">${letter}</span>
                  <span>${escapeHtml(stmt)}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="box-label" style="margin-top:12px;">STEP 2 • TAG THE EXAM TRAP PATTERN (+40 BONUS SHARDS)</div>
        <div class="trap-pattern-grid">
          ${EXAM_TRAP_PATTERNS.map((pat) => {
            let cls = 'trap-pat-btn';
            if (this.trapSelectedPattern === pat.id) cls += ' is-picked';
            if (this.trapSubmitted) {
              if (pat.id === q.trapPattern) cls += ' opt-correct';
              else if (pat.id === this.trapSelectedPattern) cls += ' opt-wrong';
            }
            return `
              <button class="${cls}" data-trap-pat="${pat.id}">
                <div class="trap-pat-title">${escapeHtml(pat.label)}</div>
                <div class="trap-pat-jp">${escapeHtml(pat.jpLabel)}</div>
                <div class="trap-pat-hint">${escapeHtml(pat.hint)}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="forge-next-row" style="margin-top:12px;">
          ${
            !this.trapSubmitted
              ? `<button id="btn-trap-submit" class="btn-primary-gold" ${this.trapSelectedStatement === null ? 'disabled' : ''}>Break Exam Trap →</button>`
              : `<button id="btn-trap-next" class="btn-primary-gold">Next Trap Puzzle →</button>`
          }
        </div>

        ${
          this.trapSubmitted
            ? `
          <div class="quiz-explain ${stmtOk ? 'exp-ok' : 'exp-err'}" style="margin-top:10px;">
            <b>${stmtOk && patOk ? '🕵️ PERFECT TRAP BREAK! (+85 Shards)' : stmtOk ? '✓ False Statement Caught! (+45 Shards — check trap tag)' : '✕ Fell for the Trap — Logged to Exam Autopsy:'}</b>
            ${q.explanationHtml}
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  private renderBlankSlateHtml(): string {
    const ch = BLANK_SLATE_CHALLENGES[this.bsChallengeIdx];
    const placedCount = ch.targets.filter((t) => Boolean(this.bsPlacedPins[t.id])).length;
    const midYear = Math.round((ch.timelineStart + ch.timelineEnd) / 2);

    return `
      <div class="ea-case-pills">
        ${BLANK_SLATE_CHALLENGES.map(
          (item, idx) => `
          <button class="stage-pill ${idx === this.bsChallengeIdx ? 'active' : ''}" data-bs-era="${idx}">
            🗺 ${escapeHtml(item.title)}
          </button>
        `
        ).join('')}
      </div>

      <div class="ea-card">
        <div class="ea-card-head">
          <div>
            <div class="box-label">ZERO-HINT MASTERY CHALLENGE • ${renderRuby(ch.jpTitle)}</div>
            <h3 class="ea-card-title">${escapeHtml(ch.title)}</h3>
          </div>
          <div class="an-btn-row">
            <button id="btn-bs-reset" class="hud-btn btn-sm">↺ Clear Slate</button>
            <button id="btn-bs-grade" class="btn-primary-gold btn-sm" ${this.bsGraded ? 'disabled' : ''}>✓ Grade Recall (${placedCount}/${ch.targets.length})</button>
          </div>
        </div>
        <p class="ea-sub">${escapeHtml(ch.causalPrompt)} ${this.bsGraded ? '<b class="txt-gold">Translucent Gold Overlay = Textbook Answer Key!</b>' : ''}</p>

        ${
          this.bsGraded
            ? `
          <div class="bs-score-banner">
            <span>🗺 Spatial Precision: <b class="txt-cyan">${this.bsSpatialScore}%</b></span>
            <span>⏱ Chronological Precision: <b class="txt-gold">${this.bsChronoScore}%</b></span>
            <span>★ Combined Mastery: <b class="txt-emerald">${Math.round((this.bsSpatialScore + this.bsChronoScore) / 2)}%</b></span>
          </div>
        `
            : ''
        }

        <div class="bs-target-pills">
          ${ch.targets
            .map((t, idx) => {
              const placed = Boolean(this.bsPlacedPins[t.id]);
              const active = this.bsActiveTargetId === t.id;
              return `
                <button class="bs-target-btn ${active ? 'active' : ''} ${placed ? 'placed' : ''}" data-bs-target="${t.id}">
                  <span class="bs-num">${idx + 1}</span>
                  <span>${escapeHtml(t.label)}</span>
                  <span class="bs-status">${placed ? '✓' : 'Click Map'}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="bs-map-wrap">
          <svg id="bs-map-svg" class="bs-map-svg" viewBox="0 0 600 300" aria-label="Blank World Map">
            ${renderBlankMapContinentOutlinesSvg()}

            ${
              this.bsGraded
                ? `
              <!-- Translucent Gold Textbook Answer Key Overlay -->
              <g class="bs-gold-answer-key">
                ${ch.targets
                  .map((t, idx) => {
                    const next = ch.targets[idx + 1];
                    return next
                      ? `<line x1="${t.x}" y1="${t.y}" x2="${next.x}" y2="${next.y}" stroke="rgba(243, 229, 171, 0.55)" stroke-width="2" stroke-dasharray="6 4" />`
                      : '';
                  })
                  .join('')}
                ${ch.targets
                  .map((t, idx) => {
                    const userPin = this.bsPlacedPins[t.id];
                    return `
                      ${
                        userPin
                          ? `<line x1="${userPin.x}" y1="${userPin.y}" x2="${t.x}" y2="${t.y}" stroke="rgba(255, 176, 0, 0.72)" stroke-width="1.5" stroke-dasharray="3 3" />`
                          : ''
                      }
                      <circle cx="${t.x}" cy="${t.y}" r="14" fill="rgba(212, 175, 55, 0.28)" stroke="rgba(243, 229, 171, 0.92)" stroke-width="2" />
                      <circle cx="${t.x}" cy="${t.y}" r="4.5" fill="#F3E5AB" />
                      <text x="${t.x}" y="${Math.max(14, t.y - 17)}" text-anchor="middle" fill="#F3E5AB" font-size="10" font-weight="700">${idx + 1}. ${escapeHtml(t.label.split(' ')[0])} (${t.yearLabel})</text>
                    `;
                  })
                  .join('')}
              </g>
            `
                : ''
            }

            <!-- Player Placed Pins -->
            <g class="bs-player-pins">
              ${ch.targets
                .map((t, idx) => {
                  const p = this.bsPlacedPins[t.id];
                  if (!p) return '';
                  return `
                    <circle cx="${p.x}" cy="${p.y}" r="7" fill="rgba(0, 240, 255, 0.3)" stroke="#00F0FF" stroke-width="2" />
                    <text x="${p.x}" y="${p.y + 3.5}" text-anchor="middle" fill="#FFFFFF" font-size="9.5" font-weight="700">${idx + 1}</text>
                  `;
                })
                .join('')}
            </g>
          </svg>
        </div>

        <div class="bs-timeline-box">
          <div class="box-label">BLANK TIMELINE PLACEMENT (${ch.timelineStart} CE — ${ch.timelineEnd} CE)</div>
          <div class="bs-timeline-rows">
            ${ch.targets
              .map((t, idx) => {
                const val = this.bsPlacedYears[t.id] ?? midYear;
                return `
                  <div class="bs-tl-row">
                    <span class="bs-tl-name"><b>${idx + 1}.</b> ${escapeHtml(t.label)}</span>
                    <input type="range" min="${ch.timelineStart}" max="${ch.timelineEnd}" value="${val}" data-bs-year="${t.id}" ${this.bsGraded ? 'disabled' : ''} />
                    <span class="bs-tl-val" data-bs-year-lbl="${t.id}">${val} CE</span>
                    ${this.bsGraded ? `<span class="bs-tl-key">Key: ${t.yearLabel}</span>` : ''}
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private startMockExam(): void {
    const preset = TARGET_EXAM_PRESETS[this.state.save.targetExamPreset] ?? TARGET_EXAM_PRESETS.common_test;
    this.mockActive = true;
    this.mockSubmitted = false;
    this.mockQuestionIdx = 0;
    this.mockTotalSec = preset.mockTimeSec;
    this.mockTimeLeft = preset.mockTimeSec;
    this.mockAnswers = {};
    this.mockFlagged = {};
    this.mockQuestionElapsed = {};
    this.mockQuickTriaged = {};
    this.mockTriageFeedback = null;
    this.onRenderRequest();
  }

  private submitMockExam(): void {
    if (!this.mockActive || this.mockSubmitted) return;
    this.mockActive = false;
    this.mockSubmitted = true;

    const preset = TARGET_EXAM_PRESETS[this.state.save.targetExamPreset] ?? TARGET_EXAM_PRESETS.common_test;
    let correct = 0;
    let denseCount = 0;
    let fastTriagedCount = 0;
    let flaggedCount = 0;
    let flaggedAnsweredCount = 0;

    for (const q of MOCK_EXAM_QUESTIONS) {
      const picked = this.mockAnswers[q.id];
      if (this.isDenseMockQuestion(q)) denseCount += 1;
      if (this.mockQuickTriaged[q.id]) fastTriagedCount += 1;
      if (this.mockFlagged[q.id]) {
        flaggedCount += 1;
        if (picked !== undefined) flaggedAnsweredCount += 1;
      }

      if (picked === q.correctIndex) {
        correct += 1;
      } else {
        this.state.recordExamAutopsyMistake({
          questionId: q.id,
          sourceMode: 'mock',
          promptSummary: `[${preset.shortName}] ${q.sectionTag}: ${q.promptHtml.replace(/<[^>]+>/g, ' ').slice(0, 105)}`,
          chosenLabel: picked !== undefined ? q.options[picked] : '(Unanswered)',
          correctLabel: q.options[q.correctIndex],
          explanationHtml: q.explanationHtml,
          skill: q.skill,
          reviewNodeId: q.reviewNodeId,
          reviewSubMode: q.reviewSubMode,
        });
      }
    }

    const total = Math.max(1, MOCK_EXAM_QUESTIONS.length);
    const pct = Math.round((correct / total) * 100);
    const totalElapsedSec = Math.max(1, Math.round(this.mockTotalSec - this.mockTimeLeft));
    const avgSecPerQuestion = Math.round(totalElapsedSec / total);
    const paceStatus: 'ahead' | 'on_pace' | 'behind' =
      totalElapsedSec <= this.mockTotalSec * 0.72
        ? 'ahead'
        : totalElapsedSec <= this.mockTotalSec * 0.95
          ? 'on_pace'
          : 'behind';
    const triageBonusShards = this.pacingTrainerEnabled ? fastTriagedCount * 30 : 0;

    this.lastTriageReport = {
      enabled: this.pacingTrainerEnabled,
      totalElapsedSec,
      idealTotalSec: this.mockTotalSec,
      paceStatus,
      fastTriagedCount,
      denseCount,
      triageBonusShards,
      avgSecPerQuestion,
      flaggedCount,
      flaggedAnsweredCount,
    };

    this.mockLastCorrect = correct;
    this.mockLastScorePct = pct;
    this.state.recordMockExamBestScore(pct);

    const baseReward = correct * 55 + (pct >= 75 ? 80 : 0) + triageBonusShards;
    const reward = Math.round(baseReward * preset.shardMultiplier);
    if (reward > 0) {
      this.state.awardExamReward(
        `mock_exam_${preset.id}_${pct >= 75 ? 'honors' : 'run'}`,
        reward,
        `${preset.shortName} Mock Exam Complete (${pct}%${triageBonusShards > 0 ? ` • +${triageBonusShards} Triage` : ''})`
      );
    } else {
      this.audio.playWrong();
    }
    this.onRenderRequest();
  }
}
