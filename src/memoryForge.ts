import { ChronoAudio } from './audio';
import { contentRegistry } from './data/contentLoader';
import {
  COMMUTE_ORDER_CHECKS,
  COMMUTE_SYNC_PAIRS,
  CONFUSABLE_DUELS,
  FORGE_FLASHCARDS,
  ForgeFlashcard,
  MOCK_EXAM_PRESETS,
  MockExamFocus,
  PRECISION_CHALLENGES,
  PRESET_MNEMONICS,
  RADAR_EVENTS,
  RHYTHM_PAIRS,
  RhythmPair,
} from './data/memoryForgeData';
import { GameStateManager } from './gameState';
import {
  applySm2Review,
  computeRetentionSummary,
  computeSpawnPriority,
  DrillComboState,
  evaluatePrecisionAnswer,
  formatIntervalLabel,
  isCardDue,
  PrecisionEvaluation,
  predictRetentionPct,
} from './memoryForgeEngine';
import { renderSocraticTutorHtml } from './socraticTutor';
import { escapeHtml, renderRuby } from './textEngine';
import { ConfidenceLevel, CustomMnemonicCard, ForgeSubMode } from './types';

const FORGE_SUBMODES: Array<{ id: ForgeSubMode; label: string; icon: string }> = [
  { id: 'srs', label: 'SM-2 Cards', icon: '🧠' },
  { id: 'rhythm', label: 'Rhythm Battle', icon: '🎵' },
  { id: 'mnemonic', label: 'Mnemonics', icon: '💡' },
  { id: 'duel', label: 'Confusable Duel', icon: '⚔' },
  { id: 'precision', label: 'Kanji Check', icon: '✍' },
  { id: 'radar', label: 'Decade Radar', icon: '📡' },
  { id: 'commute', label: '3-Min Commute', icon: '🚆' },
  { id: 'cram', label: 'Cram Deck', icon: '📚' },
];

const ANCHOR_ICONS = ['🏯', '📜', '⚔️', '🚢', '🧭', '🚂', '🐦', '🦌', '📦', '🌊', '💥', '🗽', '🏛', '⚡'];
const ACCENT_COLORS = ['#D4AF37', '#00F0FF', '#2CE69B', '#F59E0B', '#FF4D6D', '#C084FC'];

interface RhythmWave {
  pair: RhythmPair;
  lanes: string[]; // 4 labels
  correctLane: number;
  progress: number; // 0 (top) -> 1.15 (past hit line at 0.84)
  resolved: boolean;
}

interface CommuteItem {
  kind: 'weak_term' | 'sync_pair' | 'order_check';
  badge: string;
  promptHtml: string;
  subHtml?: string;
  options: string[];
  correctIndex: number;
  explanationHtml: string;
  cardId?: string;
}

export class MemoryForgeController {
  private state: GameStateManager;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;

  // Shared Drill Combo / Shield / Fever engine
  public comboEngine = new DrillComboState();

  // 1. SM-2 Flashcard state
  private srsActiveCardId: string = FORGE_FLASHCARDS[0].id;
  private srsFlipped = false;
  private srsShowMnemonic = false;
  private srsLastReviewBanner: string | null = null;

  // 2. Rhythm-Chrono Battle state
  private rhythmRunning = false;
  private rhythmFilter: 'all' | 'event_year' | 'person_achievement' = 'all';
  private rhythmScore = 0;
  private rhythmHits = 0;
  private rhythmTotal = 0;
  private rhythmMaxWaves = 12;
  private rhythmFinished = false;
  private rhythmBeatAccum = 0;
  private rhythmBeatCount = 0;
  private rhythmWave: RhythmWave | null = null;
  private rhythmFeedback: { text: string; kind: 'perfect' | 'good' | 'miss' | 'shield'; timer: number } | null = null;
  private rhythmDeck: RhythmPair[] = [];
  private rhythmContainerRef: HTMLElement | null = null;

  // 3. Mnemonic & Visual Association Creator state
  private mnemonicEraFilter = 'all';
  private mnemonicFormOpen = false;
  private mnemonicEditId: string | null = null;
  private mnemonicDraft = {
    eraId: 'classical',
    yearLabel: '',
    title: '',
    jpTermText: '',
    jpReading: '',
    goroawase: '',
    visualPun: '',
    anchorIcon: '📜',
    accentColor: '#D4AF37',
  };

  // 4. Confusable Terms Duel state
  private duelIdx = 0;
  private duelChosen: 0 | 1 | null = null;
  private duelSocraticStep = 0;
  private duelScore = 0;

  // 5. Kanji & Spelling Precision Check state
  private precIdx = 0;
  private precMode: 'strict' | 'mc' = 'strict';
  private precInputVal = '';
  private precEval: PrecisionEvaluation | null = null;
  private precMcChosen: number | null = null;

  // 6. Century & Decade Anchor Radar state
  private radarIdx = 0;
  private radarPhase: 'decade' | 'exact' | 'result' = 'decade';
  private radarDecadeGuess = 1600;
  private radarExactGuess = 1603;
  private radarDecadeHit = false;
  private radarPoints = 0;

  // 7. Quick-Fire 3-Minute Commute Mode state
  private commuteActive = false;
  private commuteFinished = false;
  private commuteItems: CommuteItem[] = [];
  private commuteIdx = 0;
  private commuteTimeLeft = 180;
  private commuteCorrect = 0;
  private commuteChosen: number | null = null;
  private commuteContainerRef: HTMLElement | null = null;

  // 8. Custom Cram Deck Builder state
  private cramExamFocus: MockExamFocus | 'all' = 'all';
  private cramEras: Set<string> = new Set(['prehistoric', 'classical', 'feudal', 'early-modern', 'modern', 'contemporary']);
  private cramTrack: 'all' | 'japan' | 'world' = 'all';
  private cramMissedOnly = false;
  private cramDueOnly = false;
  private cramActiveDeck: ForgeFlashcard[] | null = null;
  private cramDeckIdx = 0;
  private cramFlipped = false;

  constructor(state: GameStateManager, audio: ChronoAudio, onRenderRequest: () => void) {
    this.state = state;
    this.audio = audio;
    this.onRenderRequest = onRenderRequest;
    this.pickNextSrsCard();
    this.initRadarRound(0);
    this.state.on('mode', (mode: string) => {
      if (mode !== 'forge') {
        this.rhythmRunning = false;
      }
    });
    this.state.on('forgeSubMode', (sub: string) => {
      if (sub !== 'rhythm') {
        this.rhythmRunning = false;
      }
    });
  }

  public getDueCount(): number {
    return computeRetentionSummary(
      FORGE_FLASHCARDS.map((c) => c.id),
      this.state.save.sm2Records
    ).dueCount;
  }

  private getAllMnemonics(): CustomMnemonicCard[] {
    return [...this.state.save.customMnemonics, ...PRESET_MNEMONICS];
  }

  private pickNextSrsCard(excludeId?: string): void {
    const now = Date.now();
    const sorted = [...FORGE_FLASHCARDS].sort((a, b) => {
      const pa = computeSpawnPriority(this.state.save.sm2Records[a.id], now);
      const pb = computeSpawnPriority(this.state.save.sm2Records[b.id], now);
      return pb - pa;
    });
    const next = sorted.find((c) => c.id !== excludeId) ?? sorted[0];
    this.srsActiveCardId = next.id;
    this.srsFlipped = false;
    this.srsShowMnemonic = false;
  }

  private applyDrillCorrect(baseShards: number, baseXp: number, toastPrefix: string): number {
    const { multiplier, feverJustStarted, shieldJustCharged } = this.comboEngine.recordCorrect();
    const shards = Math.round(baseShards * multiplier);
    const xp = Math.round(baseXp * multiplier);

    this.state.awardForgeDrillReward(shards, xp, this.comboEngine.combo);

    if (feverJustStarted) {
      this.audio.playFeverActivate();
      this.state.emit('toast', {
        text: `🔥 FEVER TIME ACTIVATED! 2× XP & Chrono-Shards!`,
        kind: 'gold',
      });
    } else if (shieldJustCharged) {
      this.audio.playSyncLock(true);
      this.state.emit('toast', {
        text: `🛡 Combo Shield Charged! Absorbs 1 mistake.`,
        kind: 'cyan',
      });
    } else {
      this.audio.playCorrect(this.comboEngine.combo);
      this.state.emit('toast', {
        text: `${toastPrefix} +${shards} Shards • +${xp} XP${this.comboEngine.feverActive ? ' (2× FEVER!)' : ''}`,
        kind: this.comboEngine.feverActive ? 'gold' : 'emerald',
      });
    }
    return shards;
  }

  private applyDrillMistake(missedCardId?: string): boolean {
    if (missedCardId) {
      this.state.recordMissedForgeCard(missedCardId);
    }
    const { absorbedByShield } = this.comboEngine.recordMistake();
    if (absorbedByShield) {
      this.audio.playShieldBlock();
      this.state.emit('toast', {
        text: `🛡 Combo Shield Absorbed Mistake! Streak x${this.comboEngine.combo} Preserved!`,
        kind: 'cyan',
      });
      return true;
    }
    this.state.resetComboOnMistake();
    this.audio.playWrong();
    return false;
  }

  // ==================== REAL-TIME STEP LOOP ====================
  public step(dt: number): void {
    // 1. Rhythm-Chrono Battle loop
    if (this.state.mode === 'forge' && this.state.forgeSubMode === 'rhythm' && this.rhythmRunning && !this.rhythmFinished) {
      const beatInterval = 60 / 92; // 92 BPM steady groove
      this.rhythmBeatAccum += dt;
      if (this.rhythmBeatAccum >= beatInterval) {
        this.rhythmBeatAccum -= beatInterval;
        this.rhythmBeatCount += 1;
        this.audio.playBeatTick(this.rhythmBeatCount % 4 === 1);
        this.pulseRhythmBeatDom();
      }

      if (this.rhythmFeedback) {
        this.rhythmFeedback.timer -= dt;
        if (this.rhythmFeedback.timer <= 0) {
          this.rhythmFeedback = null;
          this.updateRhythmFeedbackDom();
        }
      }

      if (this.rhythmWave && !this.rhythmWave.resolved) {
        const speed = this.comboEngine.feverActive ? 0.25 : 0.21;
        this.rhythmWave.progress += dt * speed;
        this.updateRhythmNotesDom();

        if (this.rhythmWave.progress >= 1.06) {
          this.rhythmWave.resolved = true;
          this.rhythmTotal += 1;
          const saved = this.applyDrillMistake(this.rhythmWave.pair.id);
          this.rhythmFeedback = {
            text: saved ? '🛡 SHIELD SAVED!' : `MISSED! (${this.rhythmWave.pair.matchLabel})`,
            kind: saved ? 'shield' : 'miss',
            timer: 0.9,
          };
          this.advanceRhythmWave();
        }
      }
    }

    // 2. Quick-Fire 3-Minute Commute countdown
    if (this.state.mode === 'forge' && this.state.forgeSubMode === 'commute' && this.commuteActive && !this.commuteFinished) {
      const prevSec = Math.ceil(this.commuteTimeLeft);
      this.commuteTimeLeft = Math.max(0, this.commuteTimeLeft - dt);
      const nextSec = Math.ceil(this.commuteTimeLeft);
      if (nextSec !== prevSec) {
        if (this.commuteTimeLeft <= 0) {
          this.finishCommute();
        } else {
          const el = this.commuteContainerRef?.querySelector('#commute-timer-val');
          if (el) el.textContent = this.formatClock(nextSec);
        }
      }
    }
  }

  public handleKeyDown(e: KeyboardEvent): boolean {
    if (this.state.mode !== 'forge') return false;
    const sub = this.state.forgeSubMode;
    const k = e.key.toLowerCase();

    if (sub === 'rhythm') {
      if (this.rhythmRunning && !this.rhythmFinished) {
        let lane = -1;
        if (k === '1' || k === 'd') lane = 0;
        else if (k === '2' || k === 'f') lane = 1;
        else if (k === '3' || k === 'j') lane = 2;
        else if (k === '4' || k === 'k') lane = 3;
        if (lane >= 0) {
          e.preventDefault();
          this.audio.unlock();
          this.hitRhythmLane(lane);
          return true;
        }
      } else if (e.key === ' ' || e.key === 'Enter') {
        const startBtn = document.querySelector<HTMLButtonElement>('#btn-rhythm-start, #btn-rhythm-retry');
        if (startBtn) {
          e.preventDefault();
          startBtn.click();
          return true;
        }
      }
      return false;
    }

    if (sub === 'srs') {
      if ((e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        this.audio.unlock();
        if (!this.srsFlipped) {
          this.audio.playCardSnap();
          this.srsFlipped = true;
          this.onRenderRequest();
        } else {
          // Space/Enter on flipped card defaults to "Instant Recall" for rapid flow
          document.querySelector<HTMLButtonElement>('[data-conf="instant"]')?.click();
        }
        return true;
      }
      if (this.srsFlipped && (k === '1' || k === '2' || k === '3')) {
        e.preventDefault();
        const map: Record<string, ConfidenceLevel> = {
          '1': 'forgot',
          '2': 'hesitated',
          '3': 'instant',
        };
        document.querySelector<HTMLButtonElement>(`[data-conf="${map[k]}"]`)?.click();
        return true;
      }
      if (k === '4' || k === 'h') {
        const hintBtn = document.querySelector<HTMLButtonElement>('#btn-srs-mnemonic');
        if (hintBtn) {
          e.preventDefault();
          hintBtn.click();
          return true;
        }
      }
      return false;
    }

    if (sub === 'duel') {
      if (k === '1' || k === '2') {
        const btns = document.querySelectorAll<HTMLButtonElement>('[data-duel-pick]');
        const idx = Number(k) - 1;
        if (btns[idx]) {
          e.preventDefault();
          btns[idx].click();
          return true;
        }
      } else if ((e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
        const nextBtn = document.querySelector<HTMLButtonElement>('#btn-duel-next');
        if (nextBtn) {
          e.preventDefault();
          nextBtn.click();
          return true;
        }
      }
      return false;
    }

    if (sub === 'precision') {
      if (k === '1' || k === '2' || k === '3' || k === '4') {
        const btns = document.querySelectorAll<HTMLButtonElement>('[data-prec-opt]');
        const idx = Number(k) - 1;
        if (btns[idx]) {
          e.preventDefault();
          btns[idx].click();
          return true;
        }
      } else if ((e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
        const nextBtn = document.querySelector<HTMLButtonElement>('#btn-prec-next');
        if (nextBtn) {
          e.preventDefault();
          nextBtn.click();
          return true;
        }
      }
      return false;
    }

    if (sub === 'commute') {
      if (k === '1' || k === '2' || k === '3' || k === '4') {
        const btns = document.querySelectorAll<HTMLButtonElement>('[data-com-opt]');
        const idx = Number(k) - 1;
        if (btns[idx]) {
          e.preventDefault();
          btns[idx].click();
          return true;
        }
      } else if ((e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
        const actionBtn = document.querySelector<HTMLButtonElement>(
          '#btn-commute-next, #btn-commute-start, #btn-commute-retry'
        );
        if (actionBtn) {
          e.preventDefault();
          actionBtn.click();
          return true;
        }
      }
      return false;
    }

    if (sub === 'cram') {
      if ((e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
        const flipOrNext = document.querySelector<HTMLButtonElement>(
          '#btn-cram-flip, #btn-cram-next'
        );
        if (flipOrNext) {
          e.preventDefault();
          flipOrNext.click();
          return true;
        }
      } else if (k === '1' || k === '2' || k === '3') {
        const btns = document.querySelectorAll<HTMLButtonElement>('[data-cram-conf]');
        const idx = Number(k) - 1;
        if (btns[idx]) {
          e.preventDefault();
          btns[idx].click();
          return true;
        }
      }
      return false;
    }

    return false;
  }

  // ==================== MAIN RENDER ENTRYPOINT ====================
  public render(container: HTMLElement): void {
    const sub = this.state.forgeSubMode;
    const summary = computeRetentionSummary(
      FORGE_FLASHCARDS.map((c) => c.id),
      this.state.save.sm2Records
    );
    const fever = this.comboEngine.feverActive;
    const shield = this.comboEngine.shieldCharges > 0;
    const combo = this.comboEngine.combo;

    container.innerHTML = `
      <div class="mf-shell ${fever ? 'mf-fever-shell' : ''}">
        <div class="panel-header mf-header">
          <div>
            <div class="panel-kicker">MEMORY FORGE • SM-2 SPACED REPETITION & DRILL SUITE</div>
            <h2 class="panel-title">⚒ Memory Forge <span class="mf-jp-sub">${renderRuby([{ text: '記憶鍛造', ruby: 'きおくたんぞう' }])}</span></h2>
          </div>
          <div class="mf-header-right">
            <div class="mf-live-pill ${fever ? 'pill-fever' : ''}">
              <span>${fever ? '🔥 FEVER 2×' : `⚡ COMBO x${Math.max(1, combo)}`}</span>
            </div>
            <div class="mf-live-pill ${shield ? 'pill-shield-on' : 'pill-shield-off'}" title="Reaches 3+ combo to charge Combo Shield (absorbs 1 mistake)">
              <span>🛡 ${shield ? 'SHIELD READY' : `SHIELD ${Math.min(combo, 3)}/3`}</span>
            </div>
            <div class="mf-live-pill pill-due">
              <span>DUE: ${summary.dueCount}</span>
            </div>
            <button id="btn-mf-close" class="close-btn" title="Return to Globe">✕</button>
          </div>
        </div>

        <div class="mf-subtabs">
          ${FORGE_SUBMODES.map(
            (m) => `
            <button class="mf-subtab ${sub === m.id ? 'active' : ''}" data-mf-sub="${m.id}">
              <span class="mf-tab-ico">${m.icon}</span>
              <span>${m.label}</span>
              ${m.id === 'srs' && summary.dueCount > 0 ? `<span class="mf-tab-badge">${summary.dueCount}</span>` : ''}
            </button>
          `
          ).join('')}
        </div>

        <div id="mf-body" class="panel-scroll mf-body"></div>
      </div>
    `;

    container.querySelector('#btn-mf-close')?.addEventListener('click', () => {
      this.audio.playClick();
      this.rhythmRunning = false;
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-mf-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const nextSub = btn.dataset.mfSub as ForgeSubMode;
        if (nextSub !== 'rhythm') this.rhythmRunning = false;
        this.state.setForgeSubMode(nextSub);
      });
    });

    const body = container.querySelector<HTMLElement>('#mf-body')!;
    if (sub === 'srs') this.renderSrs(body);
    else if (sub === 'rhythm') this.renderRhythm(body);
    else if (sub === 'mnemonic') this.renderMnemonic(body);
    else if (sub === 'duel') this.renderDuel(body);
    else if (sub === 'precision') this.renderPrecision(body);
    else if (sub === 'radar') this.renderRadar(body);
    else if (sub === 'commute') this.renderCommute(body);
    else if (sub === 'cram') this.renderCram(body);
  }

  // ==================== 1 & 2. SM-2 ENGINE + CONFIDENCE METER ====================
  private renderSrs(body: HTMLElement): void {
    const card = FORGE_FLASHCARDS.find((c) => c.id === this.srsActiveCardId) ?? FORGE_FLASHCARDS[0];
    const rec = this.state.save.sm2Records[card.id];
    const summary = computeRetentionSummary(
      FORGE_FLASHCARDS.map((c) => c.id),
      this.state.save.sm2Records
    );
    const retention = predictRetentionPct(rec);
    const dueNow = isCardDue(rec);

    // Preview next intervals for the 3 confidence options
    const previewInstant = applySm2Review(rec, card.id, 'instant');
    const previewHesitated = applySm2Review(rec, card.id, 'hesitated');
    const previewForgot = applySm2Review(rec, card.id, 'forgot');

    body.innerHTML = `
      <div class="mf-stats-grid">
        <div class="mf-stat-box">
          <div class="mf-stat-label">DUE REVIEWS</div>
          <div class="mf-stat-val txt-cyan">${summary.dueCount} <span class="mf-stat-unit">/ ${summary.totalCards}</span></div>
        </div>
        <div class="mf-stat-box">
          <div class="mf-stat-label">PREDICTED RETENTION</div>
          <div class="mf-stat-val txt-emerald">${summary.avgRetentionPct}%</div>
        </div>
        <div class="mf-stat-box">
          <div class="mf-stat-label">MASTERED CARDS</div>
          <div class="mf-stat-val txt-gold">${summary.masteredCount}</div>
        </div>
        <div class="mf-stat-box">
          <div class="mf-stat-label">FORGE XP • REVIEWS</div>
          <div class="mf-stat-val">${this.state.save.forgeXp} <span class="mf-stat-unit">(${this.state.save.forgeTotalReviews})</span></div>
        </div>
      </div>

      ${
        this.srsLastReviewBanner
          ? `<div class="mf-banner-info">${this.srsLastReviewBanner}</div>`
          : ''
      }

      <div class="mf-flashcard ${this.srsFlipped ? 'is-flipped' : ''}">
        <div class="mf-card-top">
          <div class="mf-card-badges">
            <span class="track-badge ${card.track === 'japan' ? 'badge-gold' : 'badge-cyan'}">${card.track.toUpperCase()}</span>
            <span class="mf-pill-sm">${card.eraId.toUpperCase()}</span>
            <span class="mf-pill-sm ${dueNow ? 'pill-due-sm' : 'pill-ok-sm'}">${dueNow ? 'DUE NOW' : `NEXT: ${formatIntervalLabel(rec?.interval ?? 0)}`}</span>
          </div>
          <div class="mf-card-sm2-meta">
            <span>EF: <b>${(rec?.easeFactor ?? 2.5).toFixed(2)}</b></span>
            <span>Reps: <b>${rec?.repetitions ?? 0}</b></span>
            <span>Lapses: <b>${rec?.lapses ?? 0}</b></span>
            <span>Retention: <b>${rec ? `${retention}%` : 'NEW'}</b></span>
          </div>
        </div>

        <div class="mf-card-title">${card.term}</div>
        <div class="mf-card-jp">${renderRuby(card.jpTerm)}</div>
        <div class="mf-card-prompt">${card.frontPromptHtml}</div>

        ${
          card.mnemonicHint
            ? `
          <div class="mf-mnemonic-inline">
            <button id="btn-srs-mnemonic" class="mini-gold-btn">${this.srsShowMnemonic ? 'Hide Goroawase Hint' : '💡 Peek Goroawase Hint'}</button>
            ${this.srsShowMnemonic ? `<span class="mf-mnemonic-text">${escapeHtml(card.mnemonicHint)}</span>` : ''}
          </div>
        `
            : ''
        }

        ${
          !this.srsFlipped
            ? `
          <div class="mf-flip-row">
            <button id="btn-srs-flip" class="btn-primary-gold">Reveal Answer & Rate Confidence <kbd class="cn-kbd">Space</kbd></button>
          </div>
        `
            : `
          <div class="mf-card-back">
            <div class="mf-answer-big">${escapeHtml(card.backAnswer)}</div>
            <p class="mf-answer-detail">${card.backDetailHtml}</p>

            <div class="mf-curve-row">
              <div class="mf-curve-caption">SM-2 Forgetting Curve — Scheduled right before retention dips below 80%</div>
              ${this.renderForgettingCurveSvg(rec?.easeFactor ?? 2.5, rec?.repetitions ?? 0)}
            </div>

            <div class="mf-confidence-head">CONFIDENCE METER • Hotkeys: <kbd class="cn-kbd">1</kbd> <kbd class="cn-kbd">2</kbd> <kbd class="cn-kbd">3</kbd> • <kbd class="cn-kbd">4</kbd> Hint</div>
            <div class="mf-confidence-grid">
              <button class="mf-conf-btn conf-forgot" data-conf="forgot">
                <span class="conf-title"><kbd class="cn-kbd">1</kbd> ✕ Forgot</span>
                <span class="conf-sub">Re-queue in ${previewForgot.nextDueLabel} • High Spawn</span>
                <span class="conf-rew">+8 Shards • Resets Combo (unless Shielded)</span>
              </button>
              <button class="mf-conf-btn conf-hesitated" data-conf="hesitated">
                <span class="conf-title"><kbd class="cn-kbd">2</kbd> ◐ Hesitated</span>
                <span class="conf-sub">Next in ${previewHesitated.nextDueLabel} • Medium Spawn</span>
                <span class="conf-rew">+22 Shards • Keeps Streak</span>
              </button>
              <button class="mf-conf-btn conf-instant" data-conf="instant">
                <span class="conf-title"><kbd class="cn-kbd">3</kbd> ⚡ Instant Recall</span>
                <span class="conf-sub">Next in ${previewInstant.nextDueLabel} • Low Spawn</span>
                <span class="conf-rew">+32 Shards • 1.4× XP Boost</span>
              </button>
            </div>
          </div>
        `
        }
      </div>

      <div class="mf-queue-strip">
        <span class="mf-queue-label">UPCOMING SM-2 QUEUE:</span>
        <div class="mf-queue-chips">
          ${[...FORGE_FLASHCARDS]
            .sort((a, b) => computeSpawnPriority(this.state.save.sm2Records[b.id]) - computeSpawnPriority(this.state.save.sm2Records[a.id]))
            .slice(0, 8)
            .map((c) => {
              const r = this.state.save.sm2Records[c.id];
              const isAct = c.id === card.id;
              const isD = isCardDue(r);
              return `<button class="mf-qchip ${isAct ? 'active' : ''} ${isD ? 'due' : 'scheduled'}" data-pick-card="${c.id}">${escapeHtml(c.yearLabel)} • ${escapeHtml(c.term.slice(0, 16))}</button>`;
            })
            .join('')}
        </div>
      </div>
    `;

    body.querySelector('#btn-srs-mnemonic')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.srsShowMnemonic = !this.srsShowMnemonic;
      this.onRenderRequest();
    });

    body.querySelector('#btn-srs-flip')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.srsFlipped = true;
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-conf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.srsFlipped) return;
        this.audio.unlock();
        const conf = btn.dataset.conf as ConfidenceLevel;
        const result = applySm2Review(rec, card.id, conf);
        this.state.saveSm2Review(card.id, result.record);

        if (conf === 'forgot') {
          this.applyDrillMistake(card.id);
          this.state.awardForgeDrillReward(8, 0, this.comboEngine.combo);
          this.srsLastReviewBanner = `Card "${card.term}" flagged for rapid re-review in ${result.nextDueLabel} (Lapses: ${result.record.lapses}).`;
        } else {
          const baseShards = Math.round(22 * result.shardMultiplier);
          const baseXp = Math.round(25 * result.xpMultiplier);
          this.applyDrillCorrect(baseShards, baseXp, conf === 'instant' ? '⚡ Instant Recall!' : '✓ Recalled!');
          this.srsLastReviewBanner = `SM-2 Scheduled "${card.term}" → next review in ${result.nextDueLabel} (EF ${result.record.easeFactor.toFixed(2)}).`;
        }
        this.pickNextSrsCard(card.id);
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-pick-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const id = btn.dataset.pickCard;
        if (id) {
          this.srsActiveCardId = id;
          this.srsFlipped = false;
          this.srsShowMnemonic = false;
          this.onRenderRequest();
        }
      });
    });
  }

  private renderForgettingCurveSvg(ef: number, reps: number): string {
    const decay = Math.max(0.28, 1.0 - Math.min(reps, 5) * 0.13 - (ef - 1.3) * 0.12);
    const pts: string[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const y = 8 + (1 - Math.exp(-t * 2.1 * decay)) * 38;
      pts.push(`${(t * 260).toFixed(1)},${y.toFixed(1)}`);
    }
    const triggerX = Math.min(240, Math.max(48, Math.round((0.28 / Math.max(0.25, decay)) * 120)));
    return `
      <svg class="mf-curve-svg" viewBox="0 0 260 52" preserveAspectRatio="xMidYMid meet">
        <line x1="0" y1="20" x2="260" y2="20" stroke="rgba(0,240,255,0.28)" stroke-dasharray="4 3" stroke-width="1"/>
        <polyline fill="none" stroke="#d4af37" stroke-width="2.2" points="${pts.join(' ')}"/>
        <circle cx="${triggerX}" cy="20" r="4" fill="#00f0ff"/>
        <text x="${Math.min(175, triggerX + 7)}" y="16" fill="#00f0ff" font-size="9" font-family="Chakra Petch, sans-serif">SM-2 Trigger</text>
      </svg>
    `;
  }

  // ==================== 4. RHYTHM-CHRONO BATTLE ====================
  private startRhythmBattle(): void {
    const pool = RHYTHM_PAIRS.filter((p) => this.rhythmFilter === 'all' || p.kind === this.rhythmFilter);
    this.rhythmDeck = [...pool].sort(() => Math.random() - 0.5).slice(0, this.rhythmMaxWaves);
    this.rhythmScore = 0;
    this.rhythmHits = 0;
    this.rhythmTotal = 0;
    this.rhythmFinished = false;
    this.rhythmRunning = true;
    this.rhythmBeatAccum = 0;
    this.rhythmBeatCount = 0;
    this.rhythmFeedback = null;
    this.spawnRhythmWave(0);
    this.onRenderRequest();
  }

  private spawnRhythmWave(idx: number): void {
    if (idx >= this.rhythmDeck.length) {
      this.rhythmRunning = false;
      this.rhythmFinished = true;
      this.state.recordRhythmBestScore(this.rhythmScore);
      this.onRenderRequest();
      return;
    }
    const pair = this.rhythmDeck[idx];
    const correctLane = Math.floor(Math.random() * 4);
    const lanes = [...pair.wrongLabels];
    lanes.splice(correctLane, 0, pair.matchLabel);
    this.rhythmWave = {
      pair,
      lanes,
      correctLane,
      progress: 0,
      resolved: false,
    };
  }

  private advanceRhythmWave(): void {
    this.spawnRhythmWave(this.rhythmTotal);
    this.onRenderRequest();
  }

  private hitRhythmLane(laneIndex: number): void {
    if (!this.rhythmRunning || !this.rhythmWave || this.rhythmWave.resolved) return;
    const wave = this.rhythmWave;
    wave.resolved = true;
    this.rhythmTotal += 1;

    if (laneIndex === wave.correctLane) {
      const distFromLine = Math.abs(wave.progress - 0.84);
      const isPerfect = distFromLine <= 0.16;
      const pts = isPerfect ? 150 : 100;
      const mult = this.comboEngine.feverActive ? 2 : 1;
      this.rhythmScore += pts * mult;
      this.rhythmHits += 1;
      this.applyDrillCorrect(isPerfect ? 18 : 12, isPerfect ? 20 : 14, isPerfect ? 'PERFECT BEAT!' : 'GOOD MATCH!');
      this.audio.playRhythmHit(isPerfect, this.comboEngine.combo);
      this.rhythmFeedback = {
        text: isPerfect ? `✦ PERFECT! +${pts * mult}` : `✓ GOOD! +${pts * mult}`,
        kind: isPerfect ? 'perfect' : 'good',
        timer: 0.75,
      };
    } else {
      const saved = this.applyDrillMistake(wave.pair.id);
      this.rhythmFeedback = {
        text: saved ? `🛡 SHIELD BLOCKED! (${wave.pair.matchLabel})` : `✕ WRONG LANE! (${wave.pair.matchLabel})`,
        kind: saved ? 'shield' : 'miss',
        timer: 0.85,
      };
    }
    this.advanceRhythmWave();
  }

  private pulseRhythmBeatDom(): void {
    const el = this.rhythmContainerRef?.querySelector('.mf-hit-zone');
    if (!el) return;
    el.classList.add('beat-pulse');
    setTimeout(() => el.classList.remove('beat-pulse'), 130);
  }

  private updateRhythmNotesDom(): void {
    if (!this.rhythmContainerRef || !this.rhythmWave) return;
    const pct = Math.min(104, Math.max(0, this.rhythmWave.progress * 100));
    this.rhythmContainerRef.querySelectorAll<HTMLElement>('.mf-rhythm-note').forEach((note) => {
      note.style.top = `${pct}%`;
    });
  }

  private updateRhythmFeedbackDom(): void {
    const el = this.rhythmContainerRef?.querySelector('#mf-rhythm-fb');
    if (el && !this.rhythmFeedback) {
      el.textContent = '';
      el.className = 'mf-rhythm-fb';
    }
  }

  private renderRhythm(body: HTMLElement): void {
    this.rhythmContainerRef = body;
    const keys = ['1 / D', '2 / F', '3 / J', '4 / K'];

    if (!this.rhythmRunning && !this.rhythmFinished) {
      body.innerHTML = `
        <div class="mf-rhythm-intro">
          <div class="mf-section-kicker">4-LANE CHRONO GROOVE • 92 BPM</div>
          <h3 class="mf-section-title">🎵 Rhythm-Chrono Battle</h3>
          <p class="mf-desc">
            Historical answers fall down 4 lanes to the beat. Tap a lane button or press <b>1–4</b> / <b>D F J K</b>
            when the matching pair reaches the glowing Hit Zone to build combos, charge your <b>Combo Shield</b>, and ignite <b>Fever Time (2×)</b>!
          </p>
          <div class="mf-filter-pills">
            <button class="mf-fpill ${this.rhythmFilter === 'all' ? 'active' : ''}" data-rf="all">All Pairs</button>
            <button class="mf-fpill ${this.rhythmFilter === 'event_year' ? 'active' : ''}" data-rf="event_year">Event ↔ Year</button>
            <button class="mf-fpill ${this.rhythmFilter === 'person_achievement' ? 'active' : ''}" data-rf="person_achievement">Person ↔ Achievement</button>
          </div>
          <div class="mf-rhythm-best">Personal Best: <b>${this.state.save.rhythmBestScore} pts</b></div>
          <button id="btn-rhythm-start" class="btn-primary-gold">▶ Start Rhythm Battle (12 Waves)</button>
        </div>
      `;

      body.querySelectorAll<HTMLButtonElement>('[data-rf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.rhythmFilter = btn.dataset.rf as 'all' | 'event_year' | 'person_achievement';
          this.onRenderRequest();
        });
      });

      body.querySelector('#btn-rhythm-start')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playBeatTick(true);
        this.startRhythmBattle();
      });
      return;
    }

    if (this.rhythmFinished) {
      const acc = Math.round((this.rhythmHits / Math.max(1, this.rhythmTotal)) * 100);
      body.innerHTML = `
        <div class="mf-rhythm-intro">
          <div class="mf-section-kicker">RHYTHM-CHRONO COMPLETE</div>
          <h3 class="mf-section-title">Final Score: ${this.rhythmScore} pts</h3>
          <div class="mf-stats-grid">
            <div class="mf-stat-box"><div class="mf-stat-label">ACCURACY</div><div class="mf-stat-val txt-emerald">${acc}%</div></div>
            <div class="mf-stat-box"><div class="mf-stat-label">MATCHES</div><div class="mf-stat-val txt-cyan">${this.rhythmHits}/${this.rhythmTotal}</div></div>
            <div class="mf-stat-box"><div class="mf-stat-label">BEST COMBO</div><div class="mf-stat-val txt-gold">x${this.comboEngine.bestCombo}</div></div>
            <div class="mf-stat-box"><div class="mf-stat-label">HIGH SCORE</div><div class="mf-stat-val">${this.state.save.rhythmBestScore}</div></div>
          </div>
          <button id="btn-rhythm-again" class="btn-primary-gold">↻ Play Another Set</button>
        </div>
      `;
      body.querySelector('#btn-rhythm-again')?.addEventListener('click', () => {
        this.audio.unlock();
        this.startRhythmBattle();
      });
      return;
    }

    const wave = this.rhythmWave!;
    const pct = Math.min(104, Math.max(0, wave.progress * 100));

    body.innerHTML = `
      <div class="mf-rhythm-hud">
        <div class="mf-rhythm-cue">
          <span class="mf-pill-sm">${wave.pair.kind === 'event_year' ? 'EVENT ↔ YEAR' : 'PERSON ↔ ACHIEVEMENT'}</span>
          <div class="mf-cue-title">${escapeHtml(wave.pair.cueTitle)}</div>
          <div class="mf-cue-sub">${wave.pair.jpTerm ? renderRuby(wave.pair.jpTerm) : escapeHtml(wave.pair.cueSub)}</div>
        </div>
        <div class="mf-rhythm-scorebox">
          <div>WAVE <b>${this.rhythmTotal + 1}/${this.rhythmDeck.length}</b></div>
          <div>SCORE <b class="txt-gold">${this.rhythmScore}</b></div>
          <button id="btn-rhythm-stop" class="mini-gold-btn">Stop</button>
        </div>
      </div>

      <div id="mf-rhythm-fb" class="mf-rhythm-fb ${this.rhythmFeedback ? `fb-${this.rhythmFeedback.kind}` : ''}">
        ${this.rhythmFeedback ? escapeHtml(this.rhythmFeedback.text) : 'Tap the matching lane as notes cross the glowing line!'}
      </div>

      <div class="mf-rhythm-stage">
        <div class="mf-hit-zone"></div>
        ${wave.lanes
          .map(
            (label, idx) => `
          <div class="mf-lane" data-lane="${idx}">
            <div class="mf-rhythm-note" style="top:${pct}%">${escapeHtml(label)}</div>
            <button class="mf-lane-pad" data-lane-btn="${idx}">
              <span class="pad-key">${keys[idx]}</span>
              <span class="pad-lbl">${escapeHtml(label)}</span>
            </button>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    body.querySelector('#btn-rhythm-stop')?.addEventListener('click', () => {
      this.audio.playClick();
      this.rhythmRunning = false;
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-lane-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.hitRhythmLane(Number(btn.dataset.laneBtn));
      });
    });
  }

  // ==================== 5. MNEMONIC & VISUAL ASSOCIATION CREATOR ====================
  private renderMnemonic(body: HTMLElement): void {
    const eras = contentRegistry.getEras();
    const allCards = this.getAllMnemonics().filter(
      (m) => this.mnemonicEraFilter === 'all' || m.eraId === this.mnemonicEraFilter
    );

    body.innerHTML = `
      <div class="mf-toolbar">
        <div class="mf-filter-pills">
          <button class="mf-fpill ${this.mnemonicEraFilter === 'all' ? 'active' : ''}" data-mn-era="all">All Eras</button>
          ${eras
            .map(
              (e) =>
                `<button class="mf-fpill ${this.mnemonicEraFilter === e.id ? 'active' : ''}" data-mn-era="${e.id}">${escapeHtml(e.name.split(' ')[0])}</button>`
            )
            .join('')}
        </div>
        <button id="btn-mn-new" class="btn-primary-gold btn-sm">
          ${this.mnemonicFormOpen ? '✕ Close Creator' : '+ Create Mnemonic Card'}
        </button>
      </div>

      ${
        this.mnemonicFormOpen
          ? `
        <div class="mf-creator-card">
          <div class="mf-section-kicker">${this.mnemonicEditId ? 'EDIT CUSTOM MNEMONIC' : 'NEW MNEMONIC & VISUAL ASSOCIATION CARD'}</div>
          <div class="mf-form-grid">
            <label>Year Label
              <input id="mn-year" type="text" placeholder="e.g. 1603 CE" value="${escapeHtml(this.mnemonicDraft.yearLabel)}">
            </label>
            <label>Event / Term Title
              <input id="mn-title" type="text" placeholder="e.g. Edo Shogunate" value="${escapeHtml(this.mnemonicDraft.title)}">
            </label>
            <label>Japanese Term (Kanji)
              <input id="mn-jp" type="text" placeholder="e.g. 江戸幕府" value="${escapeHtml(this.mnemonicDraft.jpTermText)}">
            </label>
            <label>Furigana Reading
              <input id="mn-reading" type="text" placeholder="e.g. えどばくふ" value="${escapeHtml(this.mnemonicDraft.jpReading)}">
            </label>
            <label>Era
              <select id="mn-era">
                ${eras.map((e) => `<option value="${e.id}" ${this.mnemonicDraft.eraId === e.id ? 'selected' : ''}>${escapeHtml(e.name)}</option>`).join('')}
              </select>
            </label>
            <label>Spatial Anchor Icon
              <div class="mf-icon-picker">
                ${ANCHOR_ICONS.map((ico) => `<button type="button" class="mf-ico-opt ${this.mnemonicDraft.anchorIcon === ico ? 'active' : ''}" data-mn-ico="${ico}">${ico}</button>`).join('')}
              </div>
            </label>
          </div>
          <label class="mf-full-label">Rhythmic Goroawase / Sound Hook
            <input id="mn-goro" type="text" placeholder="e.g. なくよ(794)ウグイス平安京" value="${escapeHtml(this.mnemonicDraft.goroawase)}">
          </label>
          <label class="mf-full-label">Visual Pun / Mental Image
            <textarea id="mn-pun" rows="2" placeholder="Describe the memorable visual scene linking the date and event...">${escapeHtml(this.mnemonicDraft.visualPun)}</textarea>
          </label>
          <div class="mf-creator-actions">
            <div class="mf-color-picker">
              ${ACCENT_COLORS.map((col) => `<button type="button" class="mf-col-dot ${this.mnemonicDraft.accentColor === col ? 'active' : ''}" style="background:${col}" data-mn-col="${col}"></button>`).join('')}
            </div>
            <button id="btn-mn-save" class="btn-primary-gold btn-sm">💾 Save Mnemonic Card</button>
          </div>
        </div>
      `
          : ''
      }

      <div class="mf-mnemonic-grid">
        ${allCards
          .map(
            (m) => `
          <article class="mf-mn-card" style="--mn-accent:${m.accentColor}">
            <div class="mf-mn-head">
              <div class="mf-mn-icon">${escapeHtml(m.anchorIcon)}</div>
              <div>
                <div class="mf-mn-year">${escapeHtml(m.yearLabel)} ${m.isCustom ? '<span class="mf-custom-tag">CUSTOM</span>' : ''}</div>
                <div class="mf-mn-title">${escapeHtml(m.title)}</div>
                <div class="mf-mn-jp">${m.jpReading ? renderRuby([{ text: m.jpTermText, ruby: m.jpReading }]) : escapeHtml(m.jpTermText)}</div>
              </div>
            </div>
            <div class="mf-mn-goro">🎵 ${escapeHtml(m.goroawase)}</div>
            <p class="mf-mn-pun">🎨 ${escapeHtml(m.visualPun)}</p>
            ${
              m.isCustom
                ? `
              <div class="mf-mn-actions">
                <button class="mini-cyan-btn" data-mn-edit="${m.id}">Edit</button>
                <button class="mini-crimson-btn" data-mn-del="${m.id}">Delete</button>
              </div>
            `
                : ''
            }
          </article>
        `
          )
          .join('')}
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-mn-era]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.mnemonicEraFilter = btn.dataset.mnEra ?? 'all';
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-mn-new')?.addEventListener('click', () => {
      this.audio.playClick();
      this.mnemonicFormOpen = !this.mnemonicFormOpen;
      if (this.mnemonicFormOpen) {
        this.mnemonicEditId = null;
        this.mnemonicDraft = {
          eraId: 'classical',
          yearLabel: '',
          title: '',
          jpTermText: '',
          jpReading: '',
          goroawase: '',
          visualPun: '',
          anchorIcon: '📜',
          accentColor: '#D4AF37',
        };
      }
      this.onRenderRequest();
    });

    const bindInput = (id: string, key: keyof typeof this.mnemonicDraft) => {
      const el = body.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`#${id}`);
      el?.addEventListener('input', () => {
        this.mnemonicDraft[key] = el.value;
      });
    };
    bindInput('mn-year', 'yearLabel');
    bindInput('mn-title', 'title');
    bindInput('mn-jp', 'jpTermText');
    bindInput('mn-reading', 'jpReading');
    bindInput('mn-era', 'eraId');
    bindInput('mn-goro', 'goroawase');
    bindInput('mn-pun', 'visualPun');

    body.querySelectorAll<HTMLButtonElement>('[data-mn-ico]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mnemonicDraft.anchorIcon = btn.dataset.mnIco ?? '📜';
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-mn-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mnemonicDraft.accentColor = btn.dataset.mnCol ?? '#D4AF37';
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-mn-save')?.addEventListener('click', () => {
      this.audio.unlock();
      if (!this.mnemonicDraft.title.trim() || !this.mnemonicDraft.goroawase.trim()) {
        this.audio.playWrong();
        this.state.emit('toast', { text: 'Please enter at least a Title and Goroawase / Sound Hook.', kind: 'crimson' });
        return;
      }
      const card: CustomMnemonicCard = {
        id: this.mnemonicEditId ?? `cmn_${Date.now()}`,
        eraId: this.mnemonicDraft.eraId,
        yearLabel: this.mnemonicDraft.yearLabel.trim() || 'Custom Year',
        title: this.mnemonicDraft.title.trim(),
        jpTermText: this.mnemonicDraft.jpTermText.trim() || this.mnemonicDraft.title.trim(),
        jpReading: this.mnemonicDraft.jpReading.trim(),
        goroawase: this.mnemonicDraft.goroawase.trim(),
        visualPun: this.mnemonicDraft.visualPun.trim() || 'Personal spatial anchor card.',
        anchorIcon: this.mnemonicDraft.anchorIcon,
        accentColor: this.mnemonicDraft.accentColor,
        isCustom: true,
      };
      this.state.upsertCustomMnemonic(card);
      this.audio.playEraUnlock();
      this.mnemonicFormOpen = false;
      this.mnemonicEditId = null;
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-mn-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.mnEdit;
        const found = this.state.save.customMnemonics.find((c) => c.id === id);
        if (found) {
          this.mnemonicEditId = found.id;
          this.mnemonicDraft = {
            eraId: found.eraId,
            yearLabel: found.yearLabel,
            title: found.title,
            jpTermText: found.jpTermText,
            jpReading: found.jpReading,
            goroawase: found.goroawase,
            visualPun: found.visualPun,
            anchorIcon: found.anchorIcon,
            accentColor: found.accentColor,
          };
          this.mnemonicFormOpen = true;
          this.onRenderRequest();
        }
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-mn-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.mnDel;
        if (id) {
          this.audio.playClick();
          this.state.deleteCustomMnemonic(id);
          this.onRenderRequest();
        }
      });
    });
  }

  // ==================== 6. CONFUSABLE TERMS DUEL ====================
  private renderDuel(body: HTMLElement): void {
    const duel = CONFUSABLE_DUELS[this.duelIdx % CONFUSABLE_DUELS.length];
    const answered = this.duelChosen !== null;
    const isCorrect = answered && this.duelChosen === duel.correctSideIndex;

    body.innerHTML = `
      <div class="mf-duel-head">
        <div>
          <div class="mf-section-kicker">EXAM TRAP DUEL ${this.duelIdx + 1}/${CONFUSABLE_DUELS.length} • LOOK-ALIKE DISAMBIGUATION</div>
          <h3 class="mf-section-title">⚔ ${escapeHtml(duel.title)}</h3>
        </div>
        <div class="mf-pill-sm">SESSION HITS: ${this.duelScore}</div>
      </div>

      <div class="mf-duel-prompt">${duel.promptHtml}</div>

      <div class="mf-duel-arena">
        ${duel.sides
          .map((side, idx) => {
            let cls = 'mf-duel-card';
            if (answered) {
              if (idx === duel.correctSideIndex) cls += ' opt-correct';
              else if (idx === this.duelChosen) cls += ' opt-wrong';
            }
            return `
              <button class="${cls}" data-duel-pick="${idx}" ${answered ? 'disabled' : ''}>
                <div class="mf-duel-side-tag">${idx === 0 ? 'CONTENDER A' : 'CONTENDER B'}</div>
                <div class="mf-duel-side-title">${escapeHtml(side.label)}</div>
                <div class="mf-duel-side-jp">${renderRuby(side.jpTerm)}</div>
              </button>
            `;
          })
          .join('')}
      </div>

      ${
        answered
          ? `
        ${
          answered && !isCorrect
            ? renderSocraticTutorHtml(`mf_duel_${duel.id}`, this.duelSocraticStep, {
                questionId: duel.id,
                promptText: duel.promptHtml,
                correctAnswerText: duel.sides[duel.correctSideIndex]?.label ?? '',
                explanationText: duel.explanationHtml,
              })
            : ''
        }
        <div class="mf-duel-compare">
          <div class="mf-compare-verdict ${isCorrect ? 'txt-emerald' : 'txt-crimson'}">
            ${isCorrect ? '✓ Trap Dodged! Side-by-Side Exam Comparison:' : '✕ Exam Trap Triggered! Use Socratic Tutor or Compare:'}
          </div>
          <p class="mf-compare-exp">${duel.explanationHtml}</p>
          <div class="mf-compare-table">
            <div class="mf-ct-row mf-ct-head">
              <div>DIMENSION</div>
              <div>${escapeHtml(duel.sides[0].label)}</div>
              <div>${escapeHtml(duel.sides[1].label)}</div>
            </div>
            <div class="mf-ct-row">
              <div class="mf-ct-k">Year</div>
              <div>${escapeHtml(duel.sides[0].yearLabel)}</div>
              <div>${escapeHtml(duel.sides[1].yearLabel)}</div>
            </div>
            <div class="mf-ct-row">
              <div class="mf-ct-k">Key Figure</div>
              <div>${escapeHtml(duel.sides[0].keyFigure)}</div>
              <div>${escapeHtml(duel.sides[1].keyFigure)}</div>
            </div>
            <div class="mf-ct-row">
              <div class="mf-ct-k">Core Fact</div>
              <div>${escapeHtml(duel.sides[0].corePoint)}</div>
              <div>${escapeHtml(duel.sides[1].corePoint)}</div>
            </div>
            <div class="mf-ct-row">
              <div class="mf-ct-k">Trap Tip</div>
              <div class="txt-gold">${escapeHtml(duel.sides[0].examTrapTip)}</div>
              <div class="txt-cyan">${escapeHtml(duel.sides[1].examTrapTip)}</div>
            </div>
          </div>
          <div class="mf-next-row">
            <button id="btn-duel-next" class="btn-primary-gold">Next Confusable Duel →</button>
          </div>
        </div>
      `
          : ''
      }
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-duel-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.duelChosen !== null) return;
        this.audio.unlock();
        const pick = Number(btn.dataset.duelPick) as 0 | 1;
        this.duelChosen = pick;
        this.duelSocraticStep = 0;
        if (pick === duel.correctSideIndex) {
          this.duelScore += 1;
          this.applyDrillCorrect(28, 30, '⚔ Duel Won!');
        } else {
          this.applyDrillMistake(duel.id);
        }
        this.onRenderRequest();
      });
    });

    body.querySelector('[data-socratic-next]')?.addEventListener('click', () => {
      this.audio.playClick();
      this.duelSocraticStep = Math.min(3, this.duelSocraticStep + 1);
      this.onRenderRequest();
    });

    body.querySelector('[data-socratic-retry]')?.addEventListener('click', () => {
      this.audio.playClick();
      this.duelChosen = null;
      this.onRenderRequest();
    });

    body.querySelector('#btn-duel-next')?.addEventListener('click', () => {
      this.audio.playClick();
      this.duelIdx = (this.duelIdx + 1) % CONFUSABLE_DUELS.length;
      this.duelChosen = null;
      this.duelSocraticStep = 0;
      this.onRenderRequest();
    });
  }

  // ==================== 7. KANJI & SPELLING PRECISION CHECK ====================
  private renderPrecision(body: HTMLElement): void {
    const ch = PRECISION_CHALLENGES[this.precIdx % PRECISION_CHALLENGES.length];
    const answered = this.precMode === 'strict' ? this.precEval !== null : this.precMcChosen !== null;

    body.innerHTML = `
      <div class="mf-toolbar">
        <div>
          <div class="mf-section-kicker">${escapeHtml(ch.universityTag)} • CHALLENGE ${this.precIdx + 1}/${PRECISION_CHALLENGES.length}</div>
          <h3 class="mf-section-title">✍ Kanji & Spelling Precision Check</h3>
        </div>
        <div class="mf-filter-pills">
          <button class="mf-fpill ${this.precMode === 'strict' ? 'active' : ''}" data-pmode="strict">Strict Input (1.5× Shards)</button>
          <button class="mf-fpill ${this.precMode === 'mc' ? 'active' : ''}" data-pmode="mc">Fast Multiple-Choice</button>
        </div>
      </div>

      <div class="mf-prec-card">
        <div class="mf-duel-prompt">${ch.promptHtml}</div>
        <div class="mf-prec-hint">Hint: ${ch.hintHtml}</div>

        ${
          this.precMode === 'strict'
            ? `
          <form id="mf-prec-form" class="mf-prec-form">
            <input id="mf-prec-input" type="text" autocomplete="off" placeholder="Type Kanji, Kana, or Romaji/English..." value="${escapeHtml(this.precInputVal)}" ${answered ? 'disabled' : ''}>
            <button type="submit" class="btn-primary-gold" ${answered ? 'disabled' : ''}>Check Precision</button>
          </form>
        `
            : `
          <div class="forge-grid">
            ${ch.mcOptions
              .map((opt, idx) => {
                let cls = 'forge-opt';
                if (answered) {
                  if (idx === ch.mcCorrectIndex) cls += ' opt-correct';
                  else if (idx === this.precMcChosen) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-prec-mc="${idx}" ${answered ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
              })
              .join('')}
          </div>
        `
        }

        ${
          answered
            ? `
          <div class="mf-prec-result ${
            (this.precMode === 'strict' && this.precEval?.status !== 'wrong') ||
            (this.precMode === 'mc' && this.precMcChosen === ch.mcCorrectIndex)
              ? 'exp-ok'
              : 'exp-err'
          }">
            <div class="mf-prec-target">
              Official Term: <b>${renderRuby(ch.displayKanji)}</b>
              ${
                this.precMode === 'strict' && this.precEval?.status === 'forgiven'
                  ? `<span class="mf-forgiven-tag">✓ Typo Forgiven (Edit Distance: ${this.precEval.distance})</span>`
                  : ''
              }
            </div>
            <p>${ch.explanationHtml}</p>
            <div class="mf-next-row">
              <button id="btn-prec-next" class="btn-primary-gold">Next Precision Challenge →</button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-pmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.precMode = btn.dataset.pmode as 'strict' | 'mc';
        this.precEval = null;
        this.precMcChosen = null;
        this.precInputVal = '';
        this.onRenderRequest();
      });
    });

    const inputEl = body.querySelector<HTMLInputElement>('#mf-prec-input');
    inputEl?.addEventListener('input', () => {
      this.precInputVal = inputEl.value;
    });

    body.querySelector('#mf-prec-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.precEval) return;
      this.audio.unlock();
      const res = evaluatePrecisionAnswer(this.precInputVal, ch.acceptedAnswers);
      this.precEval = res;
      if (res.status === 'exact') {
        this.applyDrillCorrect(38, 40, '✍ Exact Precision!');
      } else if (res.status === 'forgiven') {
        this.applyDrillCorrect(28, 30, '✍ Accepted (Minor Typo Forgiven)!');
      } else {
        this.applyDrillMistake(ch.id);
      }
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-prec-mc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.precMcChosen !== null) return;
        this.audio.unlock();
        const pick = Number(btn.dataset.precMc);
        this.precMcChosen = pick;
        if (pick === ch.mcCorrectIndex) {
          this.applyDrillCorrect(24, 24, '✓ Correct!');
        } else {
          this.applyDrillMistake(ch.id);
        }
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-prec-next')?.addEventListener('click', () => {
      this.audio.playClick();
      this.precIdx = (this.precIdx + 1) % PRECISION_CHALLENGES.length;
      this.precEval = null;
      this.precMcChosen = null;
      this.precInputVal = '';
      this.onRenderRequest();
    });
  }

  // ==================== 8. CENTURY & DECADE ANCHOR RADAR ====================
  private initRadarRound(idx: number): void {
    this.radarIdx = ((idx % RADAR_EVENTS.length) + RADAR_EVENTS.length) % RADAR_EVENTS.length;
    const ev = RADAR_EVENTS[this.radarIdx];
    this.radarPhase = 'decade';
    this.radarDecadeGuess = Math.round((ev.minYear + ev.maxYear) / 2 / 10) * 10;
    this.radarExactGuess = this.radarDecadeGuess;
    this.radarDecadeHit = false;
  }

  private renderRadar(body: HTMLElement): void {
    const ev = RADAR_EVENTS[this.radarIdx];
    const span = Math.max(1, ev.maxYear - ev.minYear);
    const guessNorm = Math.max(0, Math.min(1, (this.radarDecadeGuess - ev.minYear) / span));
    const exactNorm = Math.max(0, Math.min(1, (ev.exactYear - ev.minYear) / span));

    // Circular radar angle (-135deg to +135deg)
    const guessAngleDeg = -135 + guessNorm * 270;
    const exactAngleDeg = -135 + exactNorm * 270;

    // Exact phase bounds: ±10 years around locked decade (or centered on true decade if missed)
    const vernierCenter = this.radarDecadeHit ? this.radarDecadeGuess : Math.round(ev.exactYear / 10) * 10;
    const vernierMin = Math.max(ev.minYear, vernierCenter - 12);
    const vernierMax = Math.min(ev.maxYear, vernierCenter + 12);

    const diffExact = Math.abs(this.radarExactGuess - ev.exactYear);

    body.innerHTML = `
      <div class="mf-duel-head">
        <div>
          <div class="mf-section-kicker">CENTURY & DECADE ANCHOR RADAR • EVENT ${this.radarIdx + 1}/${RADAR_EVENTS.length}</div>
          <h3 class="mf-section-title">📡 ${escapeHtml(ev.title)} <span class="mf-jp-sub">${renderRuby(ev.jpTerm)}</span></h3>
        </div>
        <div class="mf-pill-sm">RADAR SCORE: ${this.radarPoints}</div>
      </div>

      <div class="mf-radar-layout">
        <div class="mf-radar-dial-wrap">
          <svg class="mf-radar-svg" viewBox="0 0 220 220">
            <circle cx="110" cy="110" r="96" fill="rgba(7,13,31,0.85)" stroke="rgba(0,240,255,0.28)" stroke-width="2"/>
            <circle cx="110" cy="110" r="68" fill="none" stroke="rgba(212,175,55,0.2)" stroke-dasharray="4 4"/>
            <circle cx="110" cy="110" r="38" fill="none" stroke="rgba(0,240,255,0.18)"/>
            <line x1="110" y1="14" x2="110" y2="206" stroke="rgba(255,255,255,0.08)"/>
            <line x1="14" y1="110" x2="206" y2="110" stroke="rgba(255,255,255,0.08)"/>
            <g transform="rotate(${guessAngleDeg} 110 110)">
              <line x1="110" y1="110" x2="110" y2="22" stroke="#00f0ff" stroke-width="3" stroke-linecap="round"/>
              <circle cx="110" cy="24" r="5.5" fill="#00f0ff"/>
            </g>
            ${
              this.radarPhase === 'result'
                ? `
              <g transform="rotate(${exactAngleDeg} 110 110)">
                <line x1="110" y1="110" x2="110" y2="26" stroke="#d4af37" stroke-width="3" stroke-dasharray="3 2"/>
                <circle cx="110" cy="26" r="6" fill="#d4af37"/>
              </g>
            `
                : ''
            }
            <circle cx="110" cy="110" r="18" fill="#0b1530" stroke="#d4af37" stroke-width="2"/>
            <text x="110" y="114" text-anchor="middle" fill="#f3e5ab" font-size="11" font-weight="700" font-family="Chakra Petch, sans-serif">
              ${this.radarPhase === 'decade' ? `${this.radarDecadeGuess}` : `${this.radarExactGuess}`}
            </text>
          </svg>
          <div class="mf-radar-bounds">
            <span>${ev.minYear} CE</span>
            <span>±10 YR WINDOW</span>
            <span>${ev.maxYear} CE</span>
          </div>
        </div>

        <div class="mf-radar-controls">
          <p class="mf-desc">${ev.clueHtml}</p>

          ${
            this.radarPhase === 'decade'
              ? `
            <div class="mf-radar-step-box">
              <div class="mf-section-kicker">PHASE 1: LOCK 10-YEAR WINDOW</div>
              <div class="mf-radar-readout">Target Window: <b class="txt-cyan">${this.radarDecadeGuess - 10} – ${this.radarDecadeGuess + 10} CE</b></div>
              <input id="mf-radar-decade" type="range" min="${ev.minYear}" max="${ev.maxYear}" step="5" value="${this.radarDecadeGuess}">
              <button id="btn-radar-lock-decade" class="btn-primary-gold">📡 Lock 10-Year Window</button>
            </div>
          `
              : this.radarPhase === 'exact'
              ? `
            <div class="mf-radar-step-box">
              <div class="mf-section-kicker">${this.radarDecadeHit ? '✓ PHASE 1 LOCKED! NOW NARROW TO EXACT YEAR' : 'PHASE 1 MISSED — CALIBRATE EXACT YEAR'}</div>
              <div class="mf-radar-readout">Vernier Selection: <b class="txt-gold">${this.radarExactGuess} CE</b></div>
              <input id="mf-radar-exact" type="range" min="${vernierMin}" max="${vernierMax}" step="1" value="${this.radarExactGuess}">
              <div class="mf-vernier-ticks">
                <span>${vernierMin}</span><span>${vernierCenter}</span><span>${vernierMax}</span>
              </div>
              <button id="btn-radar-lock-exact" class="btn-primary-gold">🎯 Lock Exact Year</button>
            </div>
          `
              : `
            <div class="mf-radar-result ${diffExact <= 3 ? 'exp-ok' : 'exp-err'}">
              <div class="mf-answer-big">True Year: ${ev.exactYear} CE <span class="mf-diff-tag">(Off by ${diffExact} yr${diffExact === 1 ? '' : 's'})</span></div>
              <p>${escapeHtml(ev.anchorNote)}</p>
              <button id="btn-radar-next" class="btn-primary-gold">Next Radar Signal →</button>
            </div>
          `
          }
        </div>
      </div>
    `;

    const decSlider = body.querySelector<HTMLInputElement>('#mf-radar-decade');
    decSlider?.addEventListener('input', () => {
      this.radarDecadeGuess = Number(decSlider.value);
      this.audio.playScrubTick();
      const ro = body.querySelector<HTMLElement>('.mf-radar-readout b');
      if (ro) ro.textContent = `${this.radarDecadeGuess}s CE`;
    });

    body.querySelector('#btn-radar-lock-decade')?.addEventListener('click', () => {
      this.audio.unlock();
      const diff = Math.abs(this.radarDecadeGuess - ev.exactYear);
      this.radarDecadeHit = diff <= 10;
      const acc = Math.max(0, 1 - diff / 60);
      this.audio.playRadarPing(acc);
      if (this.radarDecadeHit) {
        this.radarPoints += 100;
        this.radarExactGuess = this.radarDecadeGuess;
        this.state.emit('toast', { text: '📡 Decade Window Locked (±10 yrs)! Narrow to Exact Year!', kind: 'cyan' });
      } else {
        this.radarExactGuess = Math.round(ev.exactYear / 10) * 10;
        this.state.emit('toast', { text: `Off by ${diff} yrs — Radar auto-centered for Exact Year practice.`, kind: 'crimson' });
      }
      this.radarPhase = 'exact';
      this.onRenderRequest();
    });

    const exSlider = body.querySelector<HTMLInputElement>('#mf-radar-exact');
    exSlider?.addEventListener('input', () => {
      this.radarExactGuess = Number(exSlider.value);
      this.audio.playScrubTick();
      const ro = body.querySelector<HTMLElement>('.mf-radar-readout b');
      if (ro) ro.textContent = `${this.radarExactGuess} CE`;
    });

    body.querySelector('#btn-radar-lock-exact')?.addEventListener('click', () => {
      this.audio.unlock();
      const diff = Math.abs(this.radarExactGuess - ev.exactYear);
      this.radarPhase = 'result';
      if (diff === 0) {
        this.radarPoints += 250;
        this.audio.playRadarPing(1.0);
        this.applyDrillCorrect(45, 45, '🎯 BULLSEYE EXACT YEAR!');
      } else if (diff <= 3) {
        this.radarPoints += 120;
        this.audio.playRadarPing(0.8);
        this.applyDrillCorrect(25, 25, `📡 Close Anchor (±${diff} yrs)!`);
      } else {
        this.applyDrillMistake();
      }
      this.onRenderRequest();
    });

    body.querySelector('#btn-radar-next')?.addEventListener('click', () => {
      this.audio.playClick();
      this.initRadarRound(this.radarIdx + 1);
      this.onRenderRequest();
    });
  }

  // ==================== 9. QUICK-FIRE 3-MINUTE COMMUTE MODE ====================
  private startCommuteMode(): void {
    const now = Date.now();
    // 10 Weak / Due SM-2 terms
    const weakCards = [...FORGE_FLASHCARDS]
      .sort((a, b) => computeSpawnPriority(this.state.save.sm2Records[b.id], now) - computeSpawnPriority(this.state.save.sm2Records[a.id], now))
      .slice(0, 10);

    const weakItems: CommuteItem[] = weakCards.map((c) => {
      const opts = [c.backAnswer, ...c.distractors.slice(0, 2)];
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      return {
        kind: 'weak_term',
        badge: 'WEAK / DUE TERM',
        promptHtml: c.frontPromptHtml,
        subHtml: `${c.term} • ${renderRuby(c.jpTerm)}`,
        options: opts,
        correctIndex: opts.indexOf(c.backAnswer),
        explanationHtml: c.backDetailHtml,
        cardId: c.id,
      };
    });

    // 3 Simultaneous Japan-World Pairs
    const syncItems: CommuteItem[] = [...COMMUTE_SYNC_PAIRS]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((s) => ({
        kind: 'sync_pair',
        badge: `SYNC PAIR • ${s.yearWindow}`,
        promptHtml: `Match the simultaneous World event for: <b>${s.japanEventHtml}</b>`,
        options: s.options,
        correctIndex: s.correctIndex,
        explanationHtml: s.explanationHtml,
      }));

    // 2 Year-Order Checks
    const orderItems: CommuteItem[] = [...COMMUTE_ORDER_CHECKS]
      .sort(() => Math.random() - 0.5)
      .slice(0, 2)
      .map((o) => ({
        kind: 'order_check',
        badge: 'YEAR-ORDER CHECK',
        promptHtml: o.prompt,
        options: o.options,
        correctIndex: o.correctIndex,
        explanationHtml: o.explanationHtml,
      }));

    this.commuteItems = [...weakItems, ...syncItems, ...orderItems];
    this.commuteIdx = 0;
    this.commuteTimeLeft = 180;
    this.commuteCorrect = 0;
    this.commuteChosen = null;
    this.commuteActive = true;
    this.commuteFinished = false;
    this.onRenderRequest();
  }

  private finishCommute(): void {
    if (this.commuteFinished) return;
    this.commuteActive = false;
    this.commuteFinished = true;
    const total = Math.max(1, this.commuteItems.length);
    const bonus = this.commuteCorrect >= Math.ceil(total * 0.8) ? 60 : 25;
    this.state.awardForgeDrillReward(bonus, bonus, this.comboEngine.combo);
    this.state.emit('toast', {
      text: `🚆 Commute Sprint Complete! ${this.commuteCorrect}/${total} Correct (+${bonus} Bonus Shards)`,
      kind: 'gold',
    });
    this.onRenderRequest();
  }

  private formatClock(sec: number): string {
    const safe = Math.max(0, Math.floor(sec));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  private renderCommute(body: HTMLElement): void {
    this.commuteContainerRef = body;

    if (!this.commuteActive && !this.commuteFinished) {
      body.innerHTML = `
        <div class="mf-commute-shell">
          <div class="mf-section-kicker">ONE-HANDED MOBILE SPRINT • 3:00 TIMER</div>
          <h3 class="mf-section-title">🚆 Quick-Fire 3-Minute Commute Mode</h3>
          <p class="mf-desc">
            Designed for effortless thumb-zone play on the train. Serves a scientifically balanced <b>15-item mix</b>:
          </p>
          <div class="mf-commute-mix">
            <div class="mf-mix-pill"><b class="txt-cyan">10</b> Weak / Due SM-2 Terms</div>
            <div class="mf-mix-pill"><b class="txt-gold">3</b> Simultaneous Japan-World Pairs</div>
            <div class="mf-mix-pill"><b class="txt-emerald">2</b> Chronological Year-Order Checks</div>
          </div>
          <button id="btn-commute-start" class="btn-primary-gold mf-thumb-cta">▶ Start 3-Minute Sprint</button>
        </div>
      `;
      body.querySelector('#btn-commute-start')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playTimeJump();
        this.startCommuteMode();
      });
      return;
    }

    if (this.commuteFinished) {
      const pct = Math.round((this.commuteCorrect / Math.max(1, this.commuteItems.length)) * 100);
      body.innerHTML = `
        <div class="mf-commute-shell">
          <div class="mf-section-kicker">COMMUTE SPRINT COMPLETE</div>
          <h3 class="mf-section-title">${this.commuteCorrect} / ${this.commuteItems.length} Correct (${pct}%)</h3>
          <div class="mf-stats-grid">
            <div class="mf-stat-box"><div class="mf-stat-label">TIME LEFT</div><div class="mf-stat-val txt-cyan">${this.formatClock(Math.ceil(this.commuteTimeLeft))}</div></div>
            <div class="mf-stat-box"><div class="mf-stat-label">BEST COMBO</div><div class="mf-stat-val txt-gold">x${this.comboEngine.bestCombo}</div></div>
          </div>
          <button id="btn-commute-retry" class="btn-primary-gold mf-thumb-cta">↻ New 3-Minute Sprint</button>
        </div>
      `;
      body.querySelector('#btn-commute-retry')?.addEventListener('click', () => {
        this.audio.unlock();
        this.startCommuteMode();
      });
      return;
    }

    const item = this.commuteItems[this.commuteIdx];
    const answered = this.commuteChosen !== null;

    body.innerHTML = `
      <div class="mf-commute-shell mf-commute-live">
        <div class="mf-commute-topbar">
          <span class="mf-pill-sm">${escapeHtml(item.badge)}</span>
          <span class="mf-commute-prog">${this.commuteIdx + 1} / ${this.commuteItems.length}</span>
          <span class="exam-timer">⏱ <span id="commute-timer-val">${this.formatClock(Math.ceil(this.commuteTimeLeft))}</span></span>
        </div>

        <div class="mf-commute-card">
          ${item.subHtml ? `<div class="mf-card-jp">${item.subHtml}</div>` : ''}
          <div class="mf-duel-prompt">${item.promptHtml}</div>
        </div>

        <div class="mf-thumb-options">
          ${item.options
            .map((opt, idx) => {
              let cls = 'mf-thumb-opt';
              if (answered) {
                if (idx === item.correctIndex) cls += ' opt-correct';
                else if (idx === this.commuteChosen) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-com-opt="${idx}" ${answered ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
            })
            .join('')}
        </div>

        ${
          answered
            ? `
          <div class="mf-commute-fb ${this.commuteChosen === item.correctIndex ? 'exp-ok' : 'exp-err'}">
            <p>${item.explanationHtml}</p>
            <button id="btn-commute-next" class="btn-primary-gold mf-thumb-cta">
              ${this.commuteIdx + 1 >= this.commuteItems.length ? 'Finish Sprint →' : 'Next Item →'}
            </button>
          </div>
        `
            : ''
        }
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-com-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.commuteChosen !== null) return;
        this.audio.unlock();
        const pick = Number(btn.dataset.comOpt);
        this.commuteChosen = pick;
        const ok = pick === item.correctIndex;
        if (ok) {
          this.commuteCorrect += 1;
          this.applyDrillCorrect(16, 18, '🚆 Snappy Recall!');
          if (item.cardId) {
            const res = applySm2Review(this.state.save.sm2Records[item.cardId], item.cardId, 'instant');
            this.state.saveSm2Review(item.cardId, res.record);
          }
        } else {
          this.applyDrillMistake(item.cardId);
          if (item.cardId) {
            const res = applySm2Review(this.state.save.sm2Records[item.cardId], item.cardId, 'forgot');
            this.state.saveSm2Review(item.cardId, res.record);
          }
        }
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-commute-next')?.addEventListener('click', () => {
      this.audio.playClick();
      if (this.commuteIdx + 1 >= this.commuteItems.length) {
        this.finishCommute();
      } else {
        this.commuteIdx += 1;
        this.commuteChosen = null;
        this.onRenderRequest();
      }
    });
  }

  // ==================== 10. CUSTOM CRAM DECK BUILDER ====================
  private getFilteredCramDeck(): ForgeFlashcard[] {
    const missedSet = new Set(this.state.save.missedCardIds);
    return FORGE_FLASHCARDS.filter((c) => {
      if (this.cramExamFocus !== 'all' && !c.examFocus.includes(this.cramExamFocus)) return false;
      if (!this.cramEras.has(c.eraId)) return false;
      if (this.cramTrack !== 'all' && c.track !== this.cramTrack) return false;
      if (this.cramMissedOnly && !missedSet.has(c.id)) return false;
      if (this.cramDueOnly && !isCardDue(this.state.save.sm2Records[c.id])) return false;
      return true;
    });
  }

  private renderCram(body: HTMLElement): void {
    // If actively drilling a custom cram deck, render focused drill
    if (this.cramActiveDeck && this.cramActiveDeck.length > 0) {
      const card = this.cramActiveDeck[this.cramDeckIdx % this.cramActiveDeck.length];
      body.innerHTML = `
        <div class="mf-toolbar">
          <div>
            <div class="mf-section-kicker">CUSTOM CRAM SESSION • CARD ${this.cramDeckIdx + 1}/${this.cramActiveDeck.length}</div>
            <h3 class="mf-section-title">📚 ${escapeHtml(card.term)}</h3>
          </div>
          <button id="btn-cram-exit" class="mini-gold-btn">← Edit Deck Filters</button>
        </div>

        <div class="mf-flashcard ${this.cramFlipped ? 'is-flipped' : ''}">
          <div class="mf-card-jp">${renderRuby(card.jpTerm)}</div>
          <div class="mf-card-prompt">${card.frontPromptHtml}</div>
          ${
            !this.cramFlipped
              ? `<div class="mf-flip-row"><button id="btn-cram-flip" class="btn-primary-gold">Reveal Answer</button></div>`
              : `
            <div class="mf-card-back">
              <div class="mf-answer-big">${escapeHtml(card.backAnswer)}</div>
              <p class="mf-answer-detail">${card.backDetailHtml}</p>
              <div class="mf-confidence-grid">
                <button class="mf-conf-btn conf-forgot" data-cram-conf="forgot"><span class="conf-title">✕ Forgot</span><span class="conf-sub">Keep in Missed Pool</span></button>
                <button class="mf-conf-btn conf-hesitated" data-cram-conf="hesitated"><span class="conf-title">◐ Hesitated</span><span class="conf-sub">Normal Interval</span></button>
                <button class="mf-conf-btn conf-instant" data-cram-conf="instant"><span class="conf-title">⚡ Instant Recall</span><span class="conf-sub">Boost SM-2 Ease</span></button>
              </div>
            </div>
          `
          }
        </div>
      `;

      body.querySelector('#btn-cram-exit')?.addEventListener('click', () => {
        this.audio.playClick();
        this.cramActiveDeck = null;
        this.onRenderRequest();
      });

      body.querySelector('#btn-cram-flip')?.addEventListener('click', () => {
        this.audio.playClick();
        this.cramFlipped = true;
        this.onRenderRequest();
      });

      body.querySelectorAll<HTMLButtonElement>('[data-cram-conf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!this.cramActiveDeck || !this.cramFlipped) return;
          this.audio.unlock();
          const conf = btn.dataset.cramConf as ConfidenceLevel;
          const res = applySm2Review(this.state.save.sm2Records[card.id], card.id, conf);
          this.state.saveSm2Review(card.id, res.record);
          if (conf === 'forgot') {
            this.applyDrillMistake(card.id);
          } else {
            this.applyDrillCorrect(24, 26, '📚 Cram Card Forged!');
          }
          if (this.cramDeckIdx + 1 >= this.cramActiveDeck.length) {
            this.cramActiveDeck = null;
            this.cramFlipped = false;
            this.state.emit('toast', { text: '📚 Custom Cram Deck Complete!', kind: 'emerald' });
          } else {
            this.cramDeckIdx += 1;
            this.cramFlipped = false;
          }
          this.onRenderRequest();
        });
      });
      return;
    }

    const eras = contentRegistry.getEras();
    const matched = this.getFilteredCramDeck();
    const validCardIds = new Set(FORGE_FLASHCARDS.map((c) => c.id));
    const missedCount = this.state.save.missedCardIds.filter((id) => validCardIds.has(id)).length;

    body.innerHTML = `
      <div class="mf-cram-builder">
        <div class="mf-section-kicker">CUSTOM CRAM DECK BUILDER</div>
        <h3 class="mf-section-title">📚 Assemble Targeted Mock Exam Deck</h3>

        <div class="mf-cram-section">
          <div class="mf-cram-label">1. Upcoming Mock Exam Focus</div>
          <div class="mf-filter-pills">
            <button class="mf-fpill ${this.cramExamFocus === 'all' ? 'active' : ''}" data-ce="all">All Exams</button>
            ${MOCK_EXAM_PRESETS.map(
              (p) =>
                `<button class="mf-fpill ${this.cramExamFocus === p.id ? 'active' : ''}" data-ce="${p.id}" title="${escapeHtml(p.desc)}">${escapeHtml(p.label)} (${p.jp})</button>`
            ).join('')}
          </div>
        </div>

        <div class="mf-cram-section">
          <div class="mf-cram-label-row">
            <span class="mf-cram-label">2. Select Historical Eras</span>
            <button id="btn-cram-weak-eras" class="mini-cyan-btn">Auto-Select Weak Eras</button>
          </div>
          <div class="mf-filter-pills">
            ${eras
              .map(
                (e) =>
                  `<button class="mf-fpill ${this.cramEras.has(e.id) ? 'active' : ''}" data-cera="${e.id}">${escapeHtml(e.name)} (${this.state.getEraMasteryPercent(e.id)}%)</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="mf-cram-section">
          <div class="mf-cram-label">3. Track & Mistake Filters</div>
          <div class="mf-filter-pills">
            <button class="mf-fpill ${this.cramTrack === 'all' ? 'active' : ''}" data-ctrack="all">Japan + World</button>
            <button class="mf-fpill ${this.cramTrack === 'japan' ? 'active' : ''}" data-ctrack="japan">Japan Only</button>
            <button class="mf-fpill ${this.cramTrack === 'world' ? 'active' : ''}" data-ctrack="world">World Only</button>
            <button class="mf-fpill ${this.cramDueOnly ? 'active' : ''}" id="btn-cram-due">Due / Weak Only</button>
            <button class="mf-fpill ${this.cramMissedOnly ? 'active' : ''}" id="btn-cram-missed">Previously Missed (${missedCount})</button>
          </div>
        </div>

        <div class="mf-cram-launch-bar">
          <div>
            <div class="mf-cram-count"><b>${matched.length}</b> Cards Matched</div>
            <div class="mf-cram-preview">${matched.slice(0, 4).map((c) => c.yearLabel).join(' • ') || 'Adjust filters to include cards'}</div>
          </div>
          <button id="btn-cram-launch" class="btn-primary-gold" ${matched.length === 0 ? 'disabled' : ''}>
            🚀 Launch Cram Deck (${matched.length})
          </button>
        </div>
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-ce]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.cramExamFocus = btn.dataset.ce as MockExamFocus | 'all';
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-cera]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const id = btn.dataset.cera!;
        if (this.cramEras.has(id)) this.cramEras.delete(id);
        else this.cramEras.add(id);
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-cram-weak-eras')?.addEventListener('click', () => {
      this.audio.playClick();
      const weak = eras.filter((e) => this.state.getEraMasteryPercent(e.id) < 50).map((e) => e.id);
      this.cramEras = new Set(weak.length > 0 ? weak : eras.map((e) => e.id));
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-ctrack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.cramTrack = btn.dataset.ctrack as 'all' | 'japan' | 'world';
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-cram-due')?.addEventListener('click', () => {
      this.audio.playClick();
      this.cramDueOnly = !this.cramDueOnly;
      this.onRenderRequest();
    });

    body.querySelector('#btn-cram-missed')?.addEventListener('click', () => {
      this.audio.playClick();
      this.cramMissedOnly = !this.cramMissedOnly;
      this.onRenderRequest();
    });

    body.querySelector('#btn-cram-launch')?.addEventListener('click', () => {
      if (matched.length === 0) return;
      this.audio.unlock();
      this.audio.playTimeJump();
      this.cramActiveDeck = [...matched];
      this.cramDeckIdx = 0;
      this.cramFlipped = false;
      this.onRenderRequest();
    });
  }
}
