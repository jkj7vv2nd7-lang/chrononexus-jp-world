import { ChronoAudio } from './audio';
import {
  CAUSALITY_CHAIN_STAGES,
  CAUSALITY_RELATIONS,
  ChainEventCard,
  CRISIS_SCENARIOS,
  RIPPLE_MAP_SCENARIOS,
  SPEED_RUN_CHALLENGES,
  TUG_OF_WAR_STAGES,
  TURNING_POINT_BOSSES,
  WEIGHING_SCALE_SCENARIOS,
} from './data/causalityData';
import { GameStateManager } from './gameState';
import { ChronoGlobe } from './globe';
import { escapeHtml, renderRuby } from './textEngine';
import { TimeScaleGameController } from './timeScaleGame';
import { CausalityRelationType, CausalitySubMode, CauseCategory } from './types';

interface ChainLinkState {
  fromId: string;
  toId: string;
  relation: CausalityRelationType;
}

interface ErrorDiagnostic {
  title: string;
  detailHtml: string;
  fromId?: string;
  toId?: string;
  severity: 'crimson' | 'amber';
}

interface CapitalMetrics {
  stability: number;
  tension: number;
  lastReaction: string;
}

const SUBMODES: Array<{ id: CausalitySubMode; label: string; icon: string }> = [
  { id: 'chain', label: 'Causality Chain', icon: '⛓' },
  { id: 'timescale', label: 'Time-Scale', icon: '📏' },
  { id: 'whatif', label: 'What-If Sandbox', icon: '🦋' },
  { id: 'speedrun', label: '60s Speed-Run', icon: '⏱' },
  { id: 'scale', label: 'Weighing Scale', icon: '⚖' },
  { id: 'crisis', label: 'Crisis Manager', icon: '🌐' },
  { id: 'boss', label: 'Boss Battle', icon: '👑' },
  { id: 'ripple', label: '3D Ripple Map', icon: '📡' },
  { id: 'tugofwar', label: 'Tug-of-War', icon: '🪢' },
];

const CATEGORY_META: Record<CauseCategory, { label: string; color: string; icon: string }> = {
  economic: { label: 'Economic', color: '#F3E5AB', icon: '💰' },
  political: { label: 'Political', color: '#00F0FF', icon: '🏛' },
  religious: { label: 'Ideology / Religion', color: '#C084FC', icon: '✦' },
  environmental: { label: 'Env / Tech', color: '#2CE69B', icon: '🌿' },
};

export class CausalityLabController {
  private state: GameStateManager;
  private globe: ChronoGlobe;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;
  private timeScale: TimeScaleGameController;

  // 1 & 2 & 3: Causality Chain + Domino + Error Feedback
  private chainStageIdx = 0;
  private chainDisplayOrder: string[] = [];
  private chainLinks: ChainLinkState[] = [];
  private selectedSourceId: string | null = null;
  private selectedRelation: CausalityRelationType = 'triggered';
  private chainError: ErrorDiagnostic | null = null;
  private chainCompleted = false;
  private dominoStepActive = -1;
  private dominoTimer = 0;

  // 4: What-If Sandbox
  private whatIfStageIdx = 0;
  private whatIfChosenId: string | null = null;

  // 5: Multi-Cause Weighing Scale
  private scaleScenarioIdx = 0;
  private scaleAssignments: Record<string, 'pool' | 'primary' | 'secondary'> = {};
  private scaleFeedback: { ok: boolean; html: string } | null = null;
  private draggedFactorId: string | null = null;

  // 6: Simultaneous Crisis Manager
  private crisisScenarioIdx = 0;
  private crisisTurnIdx = 0;
  private crisisMetrics: Record<string, CapitalMetrics> = {};
  private crisisLastOutcome: string | null = null;
  private crisisFinished = false;

  // 7: Chain Speed-Run (60s)
  private speedRunIdx = 0;
  private speedRunActive = false;
  private speedRunFinished = false;
  private speedRunWon = false;
  private speedRunTimeLeft = 60;
  private speedRunAssembled: string[] = [];
  private speedRunPoolOrder: string[] = [];
  private speedRunCombo = 0;
  private speedRunScore = 0;
  private speedRunError: ErrorDiagnostic | null = null;

  // 8: Turning Point Boss Battle
  private bossIdx = 0;
  private bossClaimIdx = 0;
  private bossShield = 3;
  private bossDefeated = false;
  private bossHitFlash = false;
  private bossFeedback: { ok: boolean; html: string } | null = null;

  // 9: Visual Ripple Map (3D Globe)
  private rippleScenarioIdx = 0;
  private rippleStep = 1; // 0..waves.length
  private ripplePlaying = false;
  private ripplePlayTimer = 0;

  // 10: Chronological Ordering Tug-of-War
  private tugStageIdx = 0;
  private tugCardIdx = 0;
  private tugRopePos = 50; // 0 (Temporal Drift) .. 100 (Historian Victory)
  private tugPlaced: Array<{ slotIndex: number; cardId: string }> = [];
  private tugFeedback: { ok: boolean; html: string } | null = null;
  private tugFinished = false;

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
    this.timeScale = new TimeScaleGameController(state, audio, onRenderRequest);

    this.initChainStage(0);
    this.initScaleScenario(0);
    this.initCrisisScenario(0);
    this.initSpeedRun(0, false);
    this.initBoss(0);
    this.initTugStage(0);

    this.state.on('mode', (mode: string) => {
      if (mode !== 'causality') {
        this.ripplePlaying = false;
        this.dominoStepActive = -1;
        this.bossHitFlash = false;
        this.globe.clearSpecialOverlays();
      } else {
        this.syncGlobeForSubMode();
      }
    });

    this.state.on('causalitySubMode', () => {
      this.ripplePlaying = false;
      this.dominoStepActive = -1;
      this.bossHitFlash = false;
      this.syncGlobeForSubMode();
    });
  }

  public syncGlobeForSubMode(): void {
    if (this.state.mode !== 'causality') return;
    const sub = this.state.causalitySubMode;
    if (sub === 'ripple') {
      this.applyRippleToGlobe();
    } else if (sub === 'crisis') {
      this.applyCrisisToGlobe();
    } else if (sub !== 'chain' && sub !== 'speedrun') {
      this.globe.clearSpecialOverlays();
    }
  }

  // ==================== INITIALIZERS ====================

  private shuffleIds(ids: string[], seed: number): string[] {
    const arr = [...ids];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = (seed * 17 + i * 31) % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    // Ensure it is not already in exact chronological order
    if (arr.every((id, idx) => id === ids[idx]) && arr.length > 1) {
      [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    return arr;
  }

  private initChainStage(idx: number): void {
    this.chainStageIdx = idx % CAUSALITY_CHAIN_STAGES.length;
    const stage = CAUSALITY_CHAIN_STAGES[this.chainStageIdx];
    this.chainDisplayOrder = this.shuffleIds(
      stage.cards.map((c) => c.id),
      this.chainStageIdx + 3
    );
    this.chainLinks = [];
    this.selectedSourceId = null;
    this.selectedRelation = 'triggered';
    this.chainError = null;
    this.chainCompleted = false;
    this.dominoStepActive = -1;
    this.dominoTimer = 0;
  }

  private initScaleScenario(idx: number): void {
    this.scaleScenarioIdx = idx % WEIGHING_SCALE_SCENARIOS.length;
    const scen = WEIGHING_SCALE_SCENARIOS[this.scaleScenarioIdx];
    this.scaleAssignments = {};
    for (const f of scen.factors) {
      this.scaleAssignments[f.id] = 'pool';
    }
    this.scaleFeedback = null;
  }

  private initCrisisScenario(idx: number): void {
    this.crisisScenarioIdx = idx % CRISIS_SCENARIOS.length;
    const scen = CRISIS_SCENARIOS[this.crisisScenarioIdx];
    this.crisisTurnIdx = 0;
    this.crisisMetrics = {};
    for (const p of scen.perspectives) {
      this.crisisMetrics[p.id] = {
        stability: p.initialStability,
        tension: p.initialTension,
        lastReaction: 'Awaiting diplomatic dispatch...',
      };
    }
    this.crisisLastOutcome = null;
    this.crisisFinished = false;
    if (this.state.mode === 'causality' && this.state.causalitySubMode === 'crisis') {
      this.applyCrisisToGlobe();
    }
  }

  private initSpeedRun(idx: number, startNow: boolean): void {
    this.speedRunIdx = idx % SPEED_RUN_CHALLENGES.length;
    const ch = SPEED_RUN_CHALLENGES[this.speedRunIdx];
    this.speedRunActive = startNow;
    this.speedRunFinished = false;
    this.speedRunWon = false;
    this.speedRunTimeLeft = ch.timeLimitSec;
    this.speedRunAssembled = [];
    this.speedRunPoolOrder = this.shuffleIds(
      ch.cards.map((c) => c.id),
      this.speedRunIdx + 11
    );
    this.speedRunCombo = 0;
    this.speedRunScore = 0;
    this.speedRunError = null;
  }

  private initBoss(idx: number): void {
    this.bossIdx = idx % TURNING_POINT_BOSSES.length;
    const boss = TURNING_POINT_BOSSES[this.bossIdx];
    this.bossClaimIdx = 0;
    this.bossShield = boss.maxShield;
    this.bossDefeated = false;
    this.bossHitFlash = false;
    this.bossFeedback = null;
  }

  private initTugStage(idx: number): void {
    this.tugStageIdx = idx % TUG_OF_WAR_STAGES.length;
    this.tugCardIdx = 0;
    this.tugRopePos = 50;
    this.tugPlaced = [];
    this.tugFeedback = null;
    this.tugFinished = false;
  }

  // ==================== TICK / SIMULATION ====================

  public step(dt: number): void {
    // Domino UI cascade animation
    if (
      this.dominoStepActive >= 0 &&
      this.state.mode === 'causality' &&
      this.state.causalitySubMode === 'chain'
    ) {
      this.dominoTimer += dt;
      const stage = CAUSALITY_CHAIN_STAGES[this.chainStageIdx];
      const nextStep = Math.floor(this.dominoTimer / 0.48);
      if (nextStep !== this.dominoStepActive) {
        if (nextStep < stage.cards.length) {
          this.dominoStepActive = nextStep;
          this.audio.playDominoStep(nextStep);
          this.onRenderRequest();
        } else {
          this.dominoStepActive = -1;
          this.onRenderRequest();
        }
      }
    }

    // Speed-Run 60s countdown timer
    if (
      this.state.mode === 'causality' &&
      this.state.causalitySubMode === 'speedrun' &&
      this.speedRunActive &&
      !this.speedRunFinished
    ) {
      const prevSec = Math.ceil(this.speedRunTimeLeft);
      this.speedRunTimeLeft = Math.max(0, this.speedRunTimeLeft - dt);
      const nextSec = Math.ceil(this.speedRunTimeLeft);
      if (this.speedRunTimeLeft <= 0) {
        const timerEl = document.getElementById('sr-timer-val');
        if (timerEl) timerEl.textContent = '0s';
        this.speedRunActive = false;
        this.speedRunFinished = true;
        this.speedRunWon = false;
        this.audio.playWrong();
        this.onRenderRequest();
      } else if (nextSec !== prevSec) {
        const timerEl = document.getElementById('sr-timer-val');
        if (timerEl) timerEl.textContent = `${nextSec}s`;
      }
    }

    // Visual Ripple Map auto-playback
    if (
      this.state.mode === 'causality' &&
      this.state.causalitySubMode === 'ripple' &&
      this.ripplePlaying
    ) {
      this.ripplePlayTimer += dt;
      if (this.ripplePlayTimer >= 1.75) {
        this.ripplePlayTimer = 0;
        const scen = RIPPLE_MAP_SCENARIOS[this.rippleScenarioIdx];
        if (this.rippleStep < scen.waves.length) {
          this.rippleStep += 1;
          this.audio.playRipplePulse();
          this.applyRippleToGlobe();
          this.onRenderRequest();
        } else {
          this.ripplePlaying = false;
          this.onRenderRequest();
        }
      }
    }
  }

  // ==================== 3D GLOBE SYNC HELPERS ====================

  private triggerDominoOnGlobe(cards: ChainEventCard[]): void {
    this.globe.triggerDominoChain(
      cards.map((c) => ({
        lat: c.lat,
        lon: c.lon,
        colorHex: c.track === 'japan' ? 0xf3e5ab : 0x00f0ff,
        label: c.title,
      }))
    );
  }

  private applyRippleToGlobe(): void {
    const scen = RIPPLE_MAP_SCENARIOS[this.rippleScenarioIdx];
    this.globe.setRippleMap({
      epicenterLat: scen.epicenterLat,
      epicenterLon: scen.epicenterLon,
      colorHex: scen.colorHex,
      activeStep: this.rippleStep,
      waves: scen.waves.map((w) => ({
        lat: w.lat,
        lon: w.lon,
        colorHex: w.track === 'japan' ? 0xf3e5ab : 0x00f0ff,
      })),
    });
  }

  private applyCrisisToGlobe(): void {
    const scen = CRISIS_SCENARIOS[this.crisisScenarioIdx];
    this.globe.setCrisisCapitals(
      scen.perspectives.map((p) => ({
        lat: p.lat,
        lon: p.lon,
        colorHex: p.track === 'japan' ? 0xf3e5ab : 0x00f0ff,
        tension: this.crisisMetrics[p.id]?.tension ?? p.initialTension,
      }))
    );
  }

  // ==================== MAIN RENDERER ====================

  public render(container: HTMLElement): void {
    const sub = this.state.causalitySubMode;

    container.innerHTML = `
      <div class="panel-header">
        <div>
          <div class="panel-kicker">CAUSALITY & CRISIS LAB • ${renderRuby([{ text: '因果連鎖', ruby: 'いんがれんさ' }, { text: '・' }, { text: '危機管理ラボ', ruby: 'ききかんりらぼ' }])}</div>
          <h2 class="panel-title">ChronoNexus Causality Lab</h2>
        </div>
        <div class="ea-header-meta">
          <button id="btn-clab-lens" class="mini-cyan-btn" title="Open Multi-Perspective Lens">🔭 Perspective Lens</button>
          <button id="btn-close-panel" class="close-btn" title="Minimize to Globe">✕</button>
        </div>
      </div>

      <div class="clab-subnav">
        ${SUBMODES.map(
          (m) => `
          <button class="clab-tab ${sub === m.id ? 'active' : ''}" data-clab-sub="${m.id}">
            <span>${m.icon}</span>
            <span>${m.label}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="clab-body">
        ${this.renderSubModeHtml(sub)}
      </div>
    `;

    // Bind header & subnav
    container.querySelector('#btn-clab-lens')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playCardSnap();
      this.state.setMode('lens');
    });

    container.querySelector('#btn-close-panel')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-clab-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const nextSub = btn.dataset.clabSub as CausalitySubMode;
        this.state.setCausalitySubMode(nextSub);
      });
    });

    this.bindSubModeEvents(container, sub);
  }

  private renderSubModeHtml(sub: CausalitySubMode): string {
    switch (sub) {
      case 'chain':
        return this.renderChainHtml();
      case 'whatif':
        return this.renderWhatIfHtml();
      case 'speedrun':
        return this.renderSpeedRunHtml();
      case 'scale':
        return this.renderScaleHtml();
      case 'crisis':
        return this.renderCrisisHtml();
      case 'boss':
        return this.renderBossHtml();
      case 'ripple':
        return this.renderRippleHtml();
      case 'tugofwar':
        return this.renderTugOfWarHtml();
      case 'timescale':
        return this.timeScale.renderHtml();
    }
  }

  // ==================== 1, 2, 3: CAUSALITY CHAIN + DOMINO + ERROR FEEDBACK ====================

  private renderChainHtml(): string {
    const stage = CAUSALITY_CHAIN_STAGES[this.chainStageIdx];
    const cardMap = new Map(stage.cards.map((c) => [c.id, c]));
    const orderedCards = this.chainCompleted
      ? stage.cards
      : this.chainDisplayOrder.map((id) => cardMap.get(id)!).filter(Boolean);

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${CAUSALITY_CHAIN_STAGES.map((st, idx) => {
            const done = this.state.save.clearedCausalityIds.includes(st.id);
            return `<button class="stage-pill ${idx === this.chainStageIdx ? 'active' : ''}" data-chain-stage="${idx}">
              ${idx + 1}. ${escapeHtml(st.title)}${done ? ' ✓' : ''}
            </button>`;
          }).join('')}
        </div>
        <button id="btn-chain-reset" class="mini-cyan-btn">↺ Reset Chain</button>
      </div>

      <div class="clab-intro-strip">
        <div>
          <div class="clab-stage-title">${escapeHtml(stage.title)} <span class="clab-jp">${renderRuby(stage.jpTitle)}</span></div>
          <p class="clab-subtitle">${escapeHtml(stage.subtitle)}</p>
        </div>
        <span class="clab-progress-badge">${this.chainLinks.length}/${stage.solution.length} Links Verified</span>
      </div>

      <div class="relation-selector-bar">
        <span class="box-label">1. PICK SOURCE CARD → 2. SELECT ARROW TYPE → 3. CLICK TARGET CARD</span>
        <div class="relation-pills">
          ${CAUSALITY_RELATIONS.map(
            (rel) => `
            <button class="rel-pill ${this.selectedRelation === rel.id ? 'active' : ''}" data-rel="${rel.id}" style="--rel-col:${rel.color}">
              <span>${rel.symbol} ${rel.label}</span>
              <span class="rel-jp">${renderRuby(rel.jpLabel)}</span>
            </button>
          `
          ).join('')}
        </div>
      </div>

      ${
        this.chainError
          ? `
        <div class="error-feedback-box err-${this.chainError.severity}">
          <div class="err-head">⚠ ERROR FEEDBACK ENGINE — ${escapeHtml(this.chainError.title)}</div>
          <p>${this.chainError.detailHtml}</p>
        </div>
      `
          : ''
      }

      <div class="chain-cards-grid ${this.chainCompleted ? 'domino-completed' : ''}">
        ${orderedCards
          .map((card, idx) => {
            const isSource = this.selectedSourceId === card.id;
            const isBad =
              this.chainError &&
              (this.chainError.fromId === card.id || this.chainError.toId === card.id);
            const hasOut = this.chainLinks.some((l) => l.fromId === card.id);
            const hasIn = this.chainLinks.some((l) => l.toId === card.id);
            const dominoLit = this.chainCompleted && this.dominoStepActive === idx;
            return `
            <button class="chain-card track-${card.track} ${isSource ? 'is-source' : ''} ${isBad ? 'is-error-shake' : ''} ${hasOut || hasIn ? 'is-linked' : ''} ${dominoLit ? 'domino-pulse' : ''}" data-chain-card="${card.id}">
              <div class="chain-card-top">
                <span class="track-badge ${card.track === 'japan' ? 'badge-gold' : 'badge-cyan'}">${card.track.toUpperCase()}</span>
                <span class="chain-year">${card.yearLabel}</span>
              </div>
              <div class="chain-card-title">${escapeHtml(card.title)}</div>
              <div class="chain-card-jp">${renderRuby(card.jpTerm)}</div>
              <div class="chain-card-loc">📍 ${escapeHtml(card.location)}</div>
              <p class="chain-card-desc">${escapeHtml(card.summary)}</p>
              ${isSource ? '<div class="source-tag">SELECTED SOURCE → CLICK TARGET</div>' : ''}
            </button>
          `;
          })
          .join('')}
      </div>

      <div class="chain-links-strip">
        <div class="box-label">RECONSTRUCTED CAUSAL CHAIN</div>
        ${
          this.chainLinks.length === 0
            ? `<div class="chain-empty-hint">No links connected yet. Select an earlier event card, choose an arrow relation above, then click the effect it caused.</div>`
            : `<div class="chain-links-flow">
                ${this.chainLinks
                  .map((lnk) => {
                    const from = cardMap.get(lnk.fromId)!;
                    const to = cardMap.get(lnk.toId)!;
                    const rel = CAUSALITY_RELATIONS.find((r) => r.id === lnk.relation)!;
                    return `
                      <div class="verified-link-chip" style="--rel-col:${rel.color}">
                        <span class="vl-node">${escapeHtml(from.title)} (${from.yearLabel})</span>
                        <span class="vl-arrow">${rel.symbol} ${rel.label} →</span>
                        <span class="vl-node">${escapeHtml(to.title)} (${to.yearLabel})</span>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>

      ${
        this.chainCompleted
          ? `
        <div class="domino-victory-banner">
          <div>
            <div class="box-label">⚡ DOMINO EFFECT SIMULATION COMPLETE</div>
            <p>All ${stage.solution.length} causal links verified! Watch the glowing cyan & gold energy arcs ripple across the 3D globe.</p>
          </div>
          <div class="domino-cta-row">
            <button id="btn-replay-domino" class="hud-btn active-cyan">▶ Replay 3D Domino</button>
            <button id="btn-launch-whatif" class="btn-primary-gold btn-sm">🦋 Launch Butterfly What-If →</button>
          </div>
        </div>
      `
          : ''
      }
    `;
  }

  private handleChainCardClick(cardId: string): void {
    const stage = CAUSALITY_CHAIN_STAGES[this.chainStageIdx];
    if (this.chainCompleted) return;

    if (!this.selectedSourceId) {
      this.selectedSourceId = cardId;
      this.chainError = null;
      this.audio.playClick();
      this.onRenderRequest();
      return;
    }

    if (this.selectedSourceId === cardId) {
      this.selectedSourceId = null;
      this.audio.playClick();
      this.onRenderRequest();
      return;
    }

    const fromCard = stage.cards.find((c) => c.id === this.selectedSourceId)!;
    const toCard = stage.cards.find((c) => c.id === cardId)!;
    const rel = this.selectedRelation;

    // Check if link already exists
    if (this.chainLinks.some((l) => l.fromId === fromCard.id && l.toId === toCard.id)) {
      this.selectedSourceId = null;
      this.onRenderRequest();
      return;
    }

    // Error Feedback Engine: Chronological impossibility check
    if (fromCard.year > toCard.year) {
      this.chainError = {
        title: `Chronological Impossibility (${fromCard.yearLabel} → ${toCard.yearLabel})`,
        detailHtml: `<b>${escapeHtml(fromCard.title)}</b> (${fromCard.yearLabel}) occurred <i>after</i> <b>${escapeHtml(toCard.title)}</b> (${toCard.yearLabel}). Historical causality must flow forward in time!`,
        fromId: fromCard.id,
        toId: toCard.id,
        severity: 'crimson',
      };
      this.selectedSourceId = null;
      this.audio.playWrong();
      this.onRenderRequest();
      return;
    }

    // Check exact match in solution
    const exactMatch = stage.solution.find((s) => s.fromId === fromCard.id && s.toId === toCard.id);
    if (!exactMatch) {
      // Skipped intermediate step or unrelated link
      const fromIdx = stage.cards.findIndex((c) => c.id === fromCard.id);
      const toIdx = stage.cards.findIndex((c) => c.id === toCard.id);
      const skipped =
        toIdx - fromIdx > 1
          ? stage.cards[fromIdx + 1]
          : null;
      this.chainError = {
        title: `Missing Intermediate Causality (${fromCard.yearLabel} → ${toCard.yearLabel})`,
        detailHtml: skipped
          ? `<b>${escapeHtml(fromCard.title)}</b> (${fromCard.yearLabel}) did not skip directly to <b>${escapeHtml(toCard.title)}</b> (${toCard.yearLabel}). Connect through the crucial intermediate link: <b>${escapeHtml(skipped.title)}</b> (${skipped.yearLabel}).`
          : `<b>${escapeHtml(fromCard.title)}</b> (${fromCard.yearLabel}) and <b>${escapeHtml(toCard.title)}</b> (${toCard.yearLabel}) are not directly linked in this causal sequence.`,
        fromId: fromCard.id,
        toId: toCard.id,
        severity: 'amber',
      };
      this.selectedSourceId = null;
      this.audio.playWrong();
      this.onRenderRequest();
      return;
    }

    // Check relation type match
    if (exactMatch.relation !== rel) {
      const expectedRel = CAUSALITY_RELATIONS.find((r) => r.id === exactMatch.relation)!;
      const chosenRel = CAUSALITY_RELATIONS.find((r) => r.id === rel)!;
      this.chainError = {
        title: `Causal Relation Nuance (${fromCard.yearLabel} → ${toCard.yearLabel})`,
        detailHtml: `Right pair, wrong arrow type! Instead of <b>"${chosenRel.label}"</b>, historians classify this link as <b>"${expectedRel.symbol} ${expectedRel.label}"</b>. ${exactMatch.rationaleHtml}`,
        fromId: fromCard.id,
        toId: toCard.id,
        severity: 'amber',
      };
      this.selectedSourceId = null;
      this.audio.playWrong();
      this.onRenderRequest();
      return;
    }

    // Valid link!
    this.chainLinks.push({ fromId: fromCard.id, toId: toCard.id, relation: rel });
    this.selectedSourceId = null;
    this.chainError = null;
    this.audio.playCorrect(this.chainLinks.length);

    // Check completion -> Trigger Domino Effect Simulation!
    if (this.chainLinks.length === stage.solution.length) {
      this.chainCompleted = true;
      this.dominoStepActive = 0;
      this.dominoTimer = 0;
      this.audio.playDominoStep(0);
      this.triggerDominoOnGlobe(stage.cards);
      this.state.awardCausalityReward(
        stage.id,
        stage.shardsReward,
        `Causality Chain Reconstructed: ${stage.title}`
      );
    }

    this.onRenderRequest();
  }

  // ==================== 4: BUTTERFLY EFFECT / WHAT-IF SANDBOX ====================

  private renderWhatIfHtml(): string {
    const stage = CAUSALITY_CHAIN_STAGES[this.whatIfStageIdx];
    const wi = stage.whatIf;
    const chosen = wi.options.find((o) => o.id === this.whatIfChosenId) ?? null;
    const collapsedSet = new Set(chosen ? chosen.collapsedCardIds : []);

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${CAUSALITY_CHAIN_STAGES.map(
            (st, idx) => `
            <button class="stage-pill ${idx === this.whatIfStageIdx ? 'active' : ''}" data-whatif-stage="${idx}">
              🦋 ${escapeHtml(st.title)}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="whatif-chain-visual">
        ${stage.cards
          .map((c, idx) => {
            const isRemoved = c.id === wi.removedCardId;
            const isCollapsed = collapsedSet.has(c.id);
            return `
            ${idx > 0 ? `<span class="whatif-arrow ${isCollapsed ? 'arrow-broken' : ''}">→</span>` : ''}
            <div class="whatif-node ${isRemoved ? 'node-removed' : ''} ${isCollapsed ? 'node-collapsed' : ''}">
              <div class="wn-yr">${c.yearLabel}</div>
              <div class="wn-title">${escapeHtml(c.title)}</div>
              ${isRemoved ? '<div class="wn-badge badge-removed">REMOVED CAUSE</div>' : ''}
              ${isCollapsed ? '<div class="wn-badge badge-collapsed">COLLAPSES</div>' : ''}
            </div>
          `;
          })
          .join('')}
      </div>

      <div class="whatif-prompt-card">
        <div class="box-label">BUTTERFLY EFFECT COUNTERFACTUAL PREDICTION</div>
        <p class="quiz-prompt">${wi.promptHtml}</p>
        <div class="quiz-options">
          ${wi.options
            .map((opt) => {
              let cls = 'quiz-opt';
              if (chosen) {
                if (opt.correct) cls += ' opt-correct';
                else if (opt.id === chosen.id && !opt.correct) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-whatif-opt="${opt.id}">${escapeHtml(opt.label)}</button>`;
            })
            .join('')}
        </div>
        ${
          chosen
            ? `<div class="quiz-explain ${chosen.correct ? 'exp-ok' : 'exp-err'}">${chosen.explanationHtml}</div>`
            : ''
        }
      </div>
    `;
  }

  // ==================== 7: CHAIN SPEED-RUN (60 SECONDS) ====================

  private renderSpeedRunHtml(): string {
    const ch = SPEED_RUN_CHALLENGES[this.speedRunIdx];
    const cardMap = new Map(ch.cards.map((c) => [c.id, c]));
    const assembledSet = new Set(this.speedRunAssembled);

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${SPEED_RUN_CHALLENGES.map(
            (c, idx) => `
            <button class="stage-pill ${idx === this.speedRunIdx ? 'active' : ''}" data-sr-idx="${idx}">
              ⚡ ${escapeHtml(c.title)}
            </button>
          `
          ).join('')}
        </div>
        <div class="sr-hud-stats">
          <span class="sr-combo">COMBO x${Math.max(1, this.speedRunCombo)}</span>
          <span class="sr-score">SCORE: ${this.speedRunScore}</span>
          <span class="exam-timer">⏱ <span id="sr-timer-val">${Math.ceil(this.speedRunTimeLeft)}s</span></span>
        </div>
      </div>

      ${
        !this.speedRunActive && !this.speedRunFinished
          ? `
        <div class="sr-start-box">
          <h3>${escapeHtml(ch.title)}</h3>
          <div class="clab-jp">${renderRuby(ch.jpTitle)}</div>
          <p>Assemble all <b>5 cross-track Japan & World historical causes</b> in exact chronological causal order under <b>60 seconds</b> for combo multiplier bonus Shards!</p>
          <div class="sr-best">Personal Best: <b>${this.state.save.speedRunBestScore} pts</b></div>
          <button id="btn-sr-start" class="btn-primary-gold">START 60s SPEED-RUN</button>
        </div>
      `
          : `
        ${
          this.speedRunError
            ? `
          <div class="error-feedback-box err-${this.speedRunError.severity}">
            <div class="err-head">⚠ ERROR FEEDBACK ENGINE — ${escapeHtml(this.speedRunError.title)}</div>
            <p>${this.speedRunError.detailHtml}</p>
          </div>
        `
            : ''
        }

        <div class="sr-slots-bar">
          ${[0, 1, 2, 3, 4]
            .map((slotIdx) => {
              const cid = this.speedRunAssembled[slotIdx];
              const c = cid ? cardMap.get(cid) : null;
              return `
              <div class="sr-slot ${c ? 'sr-slot-filled' : slotIdx === this.speedRunAssembled.length ? 'sr-slot-next' : ''}">
                <span class="sr-step-num">STEP ${slotIdx + 1}</span>
                ${
                  c
                    ? `<span class="sr-slot-title">${escapeHtml(c.title)}</span><span class="sr-slot-yr">${c.yearLabel}</span>`
                    : `<span class="sr-slot-empty">${slotIdx === this.speedRunAssembled.length ? 'Click Next Event ↓' : 'Locked'}</span>`
                }
              </div>
            `;
            })
            .join('')}
        </div>

        ${
          this.speedRunFinished
            ? `
          <div class="domino-victory-banner ${this.speedRunWon ? '' : 'banner-crimson'}">
            <div>
              <div class="box-label">${this.speedRunWon ? '⚡ SPEED-RUN CLEARED!' : '⏱ TIME EXPIRED'}</div>
              <p>Final Score: <b>${this.speedRunScore} pts</b> • Time Left: <b>${Math.ceil(this.speedRunTimeLeft)}s</b> • Best: <b>${this.state.save.speedRunBestScore} pts</b></p>
            </div>
            <button id="btn-sr-retry" class="btn-primary-gold btn-sm">Run Again</button>
          </div>
        `
            : `
          <div class="sr-pool-grid">
            ${this.speedRunPoolOrder
              .filter((id) => !assembledSet.has(id))
              .map((id) => {
                const c = cardMap.get(id)!;
                return `
                  <button class="chain-card track-${c.track}" data-sr-pick="${c.id}">
                    <div class="chain-card-top">
                      <span class="track-badge ${c.track === 'japan' ? 'badge-gold' : 'badge-cyan'}">${c.track.toUpperCase()}</span>
                      <span class="chain-year">${c.location}</span>
                    </div>
                    <div class="chain-card-title">${escapeHtml(c.title)}</div>
                    <div class="chain-card-jp">${renderRuby(c.jpTerm)}</div>
                    <p class="chain-card-desc">${escapeHtml(c.summary)}</p>
                  </button>
                `;
              })
              .join('')}
          </div>
        `
        }
      `
      }
    `;
  }

  private handleSpeedRunPick(cardId: string): void {
    if (!this.speedRunActive || this.speedRunFinished) return;
    if (this.speedRunAssembled.includes(cardId)) return;
    const ch = SPEED_RUN_CHALLENGES[this.speedRunIdx];
    const nextIdx = this.speedRunAssembled.length;
    const expectedId = ch.correctOrder[nextIdx];
    const picked = ch.cards.find((c) => c.id === cardId);
    const expected = ch.cards.find((c) => c.id === expectedId);
    if (!picked || !expected) return;

    if (cardId === expectedId) {
      this.speedRunAssembled.push(cardId);
      this.speedRunCombo += 1;
      this.speedRunScore += 100 * this.speedRunCombo;
      this.speedRunError = null;
      this.audio.playDominoStep(nextIdx);

      if (this.speedRunAssembled.length === ch.correctOrder.length) {
        this.speedRunActive = false;
        this.speedRunFinished = true;
        this.speedRunWon = true;
        const timeBonus = Math.ceil(this.speedRunTimeLeft) * 15;
        this.speedRunScore += timeBonus;
        this.state.recordSpeedRunScore(this.speedRunScore);
        this.triggerDominoOnGlobe(ch.cards);
        const shards = Math.min(180, 75 + Math.round(this.speedRunScore / 25));
        this.state.awardCausalityReward(ch.id, shards, `Speed-Run Cleared (${this.speedRunScore} pts)!`);
      }
    } else {
      this.speedRunCombo = 0;
      this.speedRunTimeLeft = Math.max(0, this.speedRunTimeLeft - 3);
      this.speedRunError = {
        title: `Out-of-Sequence Link (-3s Penalty)`,
        detailHtml: `<b>${escapeHtml(picked.title)}</b> happened in <b>${picked.yearLabel}</b>, which is too late for Step ${nextIdx + 1}. The next causal event occurred earlier (around <b>${expected.yearLabel}</b>)!`,
        severity: 'crimson',
      };
      this.audio.playWrong();
      if (this.speedRunTimeLeft <= 0) {
        this.speedRunActive = false;
        this.speedRunFinished = true;
        this.speedRunWon = false;
      }
    }
    this.onRenderRequest();
  }

  // ==================== 5: MULTI-CAUSE WEIGHING SCALE ====================

  private renderScaleHtml(): string {
    const scen = WEIGHING_SCALE_SCENARIOS[this.scaleScenarioIdx];
    const primaryFactors = scen.factors.filter((f) => this.scaleAssignments[f.id] === 'primary');
    const secondaryFactors = scen.factors.filter((f) => this.scaleAssignments[f.id] === 'secondary');
    const poolFactors = scen.factors.filter((f) => this.scaleAssignments[f.id] === 'pool');

    const leftWeight = primaryFactors.reduce((s, f) => s + f.weight, 0);
    const rightWeight = secondaryFactors.reduce((s, f) => s + f.weight, 0);
    // Tilt angle in degrees: heavier left pan tilts down-left (negative deg)
    const tiltDeg = Math.max(-16, Math.min(16, (rightWeight - leftWeight) * 2.2));
    const allPlaced = poolFactors.length === 0;

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${WEIGHING_SCALE_SCENARIOS.map(
            (sc, idx) => `
            <button class="stage-pill ${idx === this.scaleScenarioIdx ? 'active' : ''}" data-scale-idx="${idx}">
              ⚖ ${escapeHtml(sc.crisisTitle)}
            </button>
          `
          ).join('')}
        </div>
        <button id="btn-scale-reset" class="mini-cyan-btn">↺ Clear Scale</button>
      </div>

      <div class="clab-intro-strip">
        <div>
          <div class="clab-stage-title">${escapeHtml(scen.crisisTitle)} (${scen.yearLabel}) <span class="clab-jp">${renderRuby(scen.jpTitle)}</span></div>
          <p class="clab-subtitle">${scen.promptHtml}</p>
        </div>
      </div>

      <div class="scale-arena">
        <div class="scale-beam-stage">
          <div class="scale-pillar"></div>
          <div class="scale-beam" style="transform: rotate(${tiltDeg}deg)">
            <div class="scale-pan-wrap pan-left">
              <div class="scale-pan-head">PRIMARY CAUSES (Weight: ${leftWeight})</div>
              <div class="scale-dropzone" data-drop-pan="primary">
                ${
                  primaryFactors.length === 0
                    ? '<span class="drop-hint">Drop or click "Primary"</span>'
                    : primaryFactors
                        .map(
                          (f) => `
                      <div class="scale-chip" style="--cat-col:${CATEGORY_META[f.category].color}" data-unassign="${f.id}">
                        <span>${CATEGORY_META[f.category].icon} ${escapeHtml(f.label)}</span>
                        <span class="chip-x">✕</span>
                      </div>
                    `
                        )
                        .join('')
                }
              </div>
            </div>

            <div class="scale-fulcrum">◆</div>

            <div class="scale-pan-wrap pan-right">
              <div class="scale-pan-head">SECONDARY FACTORS (Weight: ${rightWeight})</div>
              <div class="scale-dropzone" data-drop-pan="secondary">
                ${
                  secondaryFactors.length === 0
                    ? '<span class="drop-hint">Drop or click "Secondary"</span>'
                    : secondaryFactors
                        .map(
                          (f) => `
                      <div class="scale-chip" style="--cat-col:${CATEGORY_META[f.category].color}" data-unassign="${f.id}">
                        <span>${CATEGORY_META[f.category].icon} ${escapeHtml(f.label)}</span>
                        <span class="chip-x">✕</span>
                      </div>
                    `
                        )
                        .join('')
                }
              </div>
            </div>
          </div>
        </div>

        <div class="scale-pool">
          <div class="box-label">UNASSIGNED HISTORICAL FACTORS (DRAG OR TAP TO PLACE)</div>
          <div class="scale-factor-cards">
            ${
              poolFactors.length === 0
                ? `<div class="chain-empty-hint">All 4 factors placed on the scale! Click "Verify Causal Balance" below.</div>`
                : poolFactors
                    .map((f) => {
                      const cat = CATEGORY_META[f.category];
                      return `
                    <div class="factor-card" draggable="true" data-drag-factor="${f.id}" style="--cat-col:${cat.color}">
                      <div class="factor-head">
                        <span class="factor-cat">${cat.icon} ${cat.label}</span>
                        <span class="factor-jp">${renderRuby(f.jpLabel)}</span>
                      </div>
                      <div class="factor-title">${escapeHtml(f.label)}</div>
                      <p class="factor-detail">${escapeHtml(f.detail)}</p>
                      <div class="factor-assign-btns">
                        <button class="mini-gold-btn" data-assign-pan="primary" data-factor-id="${f.id}">← Primary</button>
                        <button class="mini-cyan-btn" data-assign-pan="secondary" data-factor-id="${f.id}">Secondary →</button>
                      </div>
                    </div>
                  `;
                    })
                    .join('')
            }
          </div>
        </div>

        <div class="scale-verify-row">
          <button id="btn-scale-verify" class="btn-primary-gold" ${allPlaced ? '' : 'disabled'}>
            ⚖ Verify Causal Balance
          </button>
        </div>

        ${
          this.scaleFeedback
            ? `<div class="quiz-explain ${this.scaleFeedback.ok ? 'exp-ok' : 'exp-err'}">${this.scaleFeedback.html}</div>`
            : ''
        }
      </div>
    `;
  }

  // ==================== 6: SIMULTANEOUS CRISIS MANAGER ====================

  private renderCrisisHtml(): string {
    const scen = CRISIS_SCENARIOS[this.crisisScenarioIdx];
    const turn = scen.turns[this.crisisTurnIdx];

    const avgStab = Math.round(
      scen.perspectives.reduce((s, p) => s + (this.crisisMetrics[p.id]?.stability ?? 50), 0) /
        scen.perspectives.length
    );
    const avgTens = Math.round(
      scen.perspectives.reduce((s, p) => s + (this.crisisMetrics[p.id]?.tension ?? 50), 0) /
        scen.perspectives.length
    );

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${CRISIS_SCENARIOS.map(
            (sc, idx) => `
            <button class="stage-pill ${idx === this.crisisScenarioIdx ? 'active' : ''}" data-crisis-idx="${idx}">
              🌐 ${escapeHtml(sc.title)}
            </button>
          `
          ).join('')}
        </div>
        <button id="btn-crisis-reset" class="mini-cyan-btn">↺ Restart Crisis</button>
      </div>

      <div class="crisis-capitals-grid">
        ${scen.perspectives
          .map((p) => {
            const m = this.crisisMetrics[p.id];
            return `
            <div class="capital-card track-${p.track}">
              <div class="capital-head">
                <span class="capital-city">${escapeHtml(p.city)} <small>${renderRuby(p.jpCity)}</small></span>
                <span class="capital-faction">${escapeHtml(p.faction)}</span>
              </div>
              <div class="cap-meter-row">
                <span>Stability</span>
                <div class="prog-track"><div class="prog-fill fill-emerald" style="width:${m.stability}%"></div></div>
                <b>${m.stability}</b>
              </div>
              <div class="cap-meter-row">
                <span>Tension</span>
                <div class="prog-track"><div class="prog-fill fill-crimson" style="width:${m.tension}%"></div></div>
                <b>${m.tension}</b>
              </div>
              <div class="cap-reaction">${escapeHtml(m.lastReaction)}</div>
            </div>
          `;
          })
          .join('')}
      </div>

      ${
        this.crisisLastOutcome
          ? `<div class="quiz-explain exp-ok"><b>Previous Turn Outcome:</b> ${this.crisisLastOutcome}</div>`
          : ''
      }

      ${
        this.crisisFinished
          ? `
        <div class="domino-victory-banner">
          <div>
            <div class="box-label">🌐 CRISIS SIMULATION COMPLETE</div>
            <p>Global Stability Average: <b>${avgStab}%</b> • Average Geopolitical Tension: <b>${avgTens}%</b>. You experienced how one domestic policy ripples across all four capitals simultaneously!</p>
          </div>
          <button id="btn-crisis-replay" class="btn-primary-gold btn-sm">Play Alternate Path</button>
        </div>
      `
          : `
        <div class="crisis-dilemma-box">
          <div class="box-label">TURN ${this.crisisTurnIdx + 1}/${scen.turns.length} • ${turn.yearLabel} — ${escapeHtml(turn.headline)}</div>
          <p class="quiz-prompt">${turn.dilemmaHtml}</p>
          <div class="crisis-choices">
            ${turn.choices
              .map(
                (ch) => `
              <button class="crisis-choice-btn" data-crisis-choice="${ch.id}">
                <span class="choice-tag">${ch.historicalTag}</span>
                <span class="choice-label">${escapeHtml(ch.label)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `
      }
    `;
  }

  // ==================== 8: TURNING POINT BOSS BATTLE ====================

  private renderBossHtml(): string {
    const boss = TURNING_POINT_BOSSES[this.bossIdx];
    const claim = boss.claims[this.bossClaimIdx];

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${TURNING_POINT_BOSSES.map((b, idx) => {
            const done = this.state.save.clearedBossIds.includes(b.id);
            return `<button class="stage-pill ${idx === this.bossIdx ? 'active' : ''}" data-boss-idx="${idx}">
              👑 ${escapeHtml(b.bossName)}${done ? ' ✓' : ''}
            </button>`;
          }).join('')}
        </div>
        <button id="btn-boss-reset" class="mini-cyan-btn">↺ Rematch</button>
      </div>

      <div class="boss-arena ${this.bossHitFlash ? 'boss-hit-shake' : ''}">
        <div class="boss-header-card">
          <div>
            <div class="panel-kicker">${escapeHtml(boss.title)} • ${escapeHtml(boss.eraName)}</div>
            <h3 class="boss-name">👑 ${escapeHtml(boss.bossName)} <span class="clab-jp">${renderRuby(boss.jpBossName)}</span></h3>
          </div>
          <div class="boss-shield-box">
            <span class="box-label">MISCONCEPTION SHIELD</span>
            <div class="shield-pips">
              ${Array.from({ length: boss.maxShield })
                .map(
                  (_, i) =>
                    `<span class="shield-pip ${i < this.bossShield ? 'pip-intact' : 'pip-broken'}">🛡</span>`
                )
                .join('')}
            </div>
          </div>
        </div>

        ${
          this.bossDefeated
            ? `
          <div class="domino-victory-banner">
            <div>
              <div class="box-label">👑 HISTORICAL MISCONCEPTION SHATTERED!</div>
              <p>You dismantled every flawed claim of <b>${escapeHtml(boss.bossName)}</b> using primary evidence and cross-regional causality!</p>
            </div>
            <button id="btn-boss-next" class="btn-primary-gold btn-sm">Challenge Next Boss →</button>
          </div>
        `
            : `
          <div class="boss-claim-bubble">
            <div class="box-label">BOSS MISCONCEPTION (${this.bossClaimIdx + 1}/${boss.claims.length})</div>
            <div class="claim-en">${escapeHtml(claim.misconceptionText)}</div>
            <div class="claim-jp">${escapeHtml(claim.jpSubtext)}</div>
          </div>

          ${
            this.bossFeedback
              ? `<div class="quiz-explain ${this.bossFeedback.ok ? 'exp-ok' : 'exp-err'}">${this.bossFeedback.html}</div>`
              : ''
          }

          <div class="box-label">PLAY AN EVIDENCE & CAUSE CARD FROM YOUR DECK</div>
          <div class="boss-deck-grid">
            ${boss.deck
              .map(
                (card) => `
              <button class="evidence-card" data-ev-card="${card.id}">
                <div class="ev-top">
                  <span class="ev-tag">EVIDENCE CARD</span>
                  <span class="ev-yr">${card.yearLabel}</span>
                </div>
                <div class="ev-title">${escapeHtml(card.title)}</div>
                <div class="ev-jp">${renderRuby(card.jpTerm)}</div>
                <p class="ev-desc">${escapeHtml(card.evidenceSummary)}</p>
              </button>
            `
              )
              .join('')}
          </div>
        `
        }
      </div>
    `;
  }

  // ==================== 9: VISUAL RIPPLE MAP (3D GLOBE) ====================

  private renderRippleHtml(): string {
    const scen = RIPPLE_MAP_SCENARIOS[this.rippleScenarioIdx];
    const activeWaves = scen.waves.slice(0, this.rippleStep);

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${RIPPLE_MAP_SCENARIOS.map(
            (sc, idx) => `
            <button class="stage-pill ${idx === this.rippleScenarioIdx ? 'active' : ''}" data-ripple-idx="${idx}">
              📡 ${escapeHtml(sc.title)}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="ripple-control-card" style="--rip-col:${scen.accentCss}">
        <div class="ripple-head-row">
          <div>
            <div class="clab-stage-title">${escapeHtml(scen.title)} <span class="clab-jp">${renderRuby(scen.jpTitle)}</span></div>
            <div class="ripple-meta">Epicenter: <b>${escapeHtml(scen.epicenterName)}</b> • Span: <b>${scen.yearSpan}</b></div>
          </div>
          <div class="ripple-play-btns">
            <button id="btn-ripple-play" class="btn-primary-gold btn-sm">${this.ripplePlaying ? '⏸ Pause' : '▶ Play Shockwave'}</button>
            <button id="btn-ripple-step" class="mini-cyan-btn">Next Wave →</button>
          </div>
        </div>
        <p class="clab-subtitle">${scen.overviewHtml}</p>

        <div class="ripple-scrubber-row">
          <span>Epicenter</span>
          <input id="ripple-slider" type="range" min="0" max="${scen.waves.length}" value="${this.rippleStep}" />
          <span>Wave ${this.rippleStep}/${scen.waves.length}</span>
        </div>
      </div>

      <div class="ripple-waves-grid">
        ${scen.waves
          .map((w, idx) => {
            const lit = idx < this.rippleStep;
            return `
            <button class="ripple-wave-card track-${w.track} ${lit ? 'wave-active' : 'wave-dim'}" data-ripple-wave="${idx + 1}">
              <div class="chain-card-top">
                <span class="track-badge ${w.track === 'japan' ? 'badge-gold' : 'badge-cyan'}">WAVE ${w.step} • ${w.track.toUpperCase()}</span>
                <span class="chain-year">${w.yearLabel}</span>
              </div>
              <div class="chain-card-title">${escapeHtml(w.regionName)}</div>
              <div class="chain-card-jp">${renderRuby(w.jpRegion)}</div>
              <p class="chain-card-desc">${w.impactHtml}</p>
            </button>
          `;
          })
          .join('')}
      </div>
      ${
        activeWaves.length > 0
          ? `<div class="ripple-globe-hint">✨ Look at the 3D Globe behind this panel (or click ✕ to inspect full-screen) — concentric shockwaves and radial arcs are actively pulsing from ${escapeHtml(scen.epicenterName)}!</div>`
          : ''
      }
    `;
  }

  // ==================== 10: CHRONOLOGICAL ORDERING TUG-OF-WAR ====================

  private renderTugOfWarHtml(): string {
    const stage = TUG_OF_WAR_STAGES[this.tugStageIdx];
    const currentCard = stage.cards[this.tugCardIdx];
    const cardMap = new Map(stage.cards.map((c) => [c.id, c]));

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${TUG_OF_WAR_STAGES.map(
            (st, idx) => `
            <button class="stage-pill ${idx === this.tugStageIdx ? 'active' : ''}" data-tug-stage="${idx}">
              🪢 ${escapeHtml(st.title)}
            </button>
          `
          ).join('')}
        </div>
        <button id="btn-tug-reset" class="mini-cyan-btn">↺ Reset Rope</button>
      </div>

      <div class="tug-meter-box">
        <div class="tug-meter-labels">
          <span class="txt-crimson">◀ TEMPORAL DRIFT</span>
          <span class="box-label">CHRONO TUG-OF-WAR EQUILIBRIUM (${this.tugRopePos}%)</span>
          <span class="txt-emerald">HISTORIAN VICTORY ▶</span>
        </div>
        <div class="tug-track">
          <div class="tug-fill-left" style="width:${100 - this.tugRopePos}%"></div>
          <div class="tug-knot" style="left:${this.tugRopePos}%">◆</div>
        </div>
      </div>

      ${
        this.tugFinished
          ? `
        <div class="domino-victory-banner">
          <div>
            <div class="box-label">🪢 DUAL TIMELINE LOCKED IN SEQUENCE!</div>
            <p>All ${stage.cards.length} un-dated Japan & World events slotted accurately! Final Tug-of-War Pull: <b>${this.tugRopePos}%</b>.</p>
          </div>
          <button id="btn-tug-next" class="btn-primary-gold btn-sm">Next Tug-of-War Stage →</button>
        </div>
      `
          : `
        <div class="tug-active-card track-${currentCard.track}">
          <div class="chain-card-top">
            <span class="track-badge ${currentCard.track === 'japan' ? 'badge-gold' : 'badge-cyan'}">${currentCard.track.toUpperCase()} • CARD ${this.tugCardIdx + 1}/${stage.cards.length}</span>
            <span class="chain-year">DATE HIDDEN (????)</span>
          </div>
          <div class="tug-card-title">${escapeHtml(currentCard.title)} <span class="clab-jp">${renderRuby(currentCard.jpTerm)}</span></div>
          <p class="clab-subtitle">Clue: ${escapeHtml(currentCard.clue)}</p>
        </div>
      `
      }

      ${
        this.tugFeedback
          ? `<div class="quiz-explain ${this.tugFeedback.ok ? 'exp-ok' : 'exp-err'}">${this.tugFeedback.html}</div>`
          : ''
      }

      <div class="tug-timeline-strip">
        ${Array.from({ length: stage.anchors.length + 1 })
          .map((_, slotIdx) => {
            const placedHere = this.tugPlaced
              .filter((p) => p.slotIndex === slotIdx)
              .map((p) => cardMap.get(p.cardId)!)
              .filter(Boolean);
            const anchorAfter = stage.anchors[slotIdx];
            return `
            <div class="tug-slot-col">
              <button class="tug-slot-btn" data-tug-slot="${slotIdx}" ${this.tugFinished ? 'disabled' : ''}>
                ${placedHere.length > 0 ? placedHere.map((pc) => `<span class="tug-placed-pill">${pc.yearLabel}: ${escapeHtml(pc.title)}</span>`).join('') : ''}
                ${!this.tugFinished ? '<span class="slot-cta">+ Slot Here</span>' : ''}
              </button>
            </div>
            ${
              anchorAfter
                ? `
              <div class="tug-anchor-card track-${anchorAfter.track}">
                <div class="ta-yr">${anchorAfter.yearLabel}</div>
                <div class="ta-title">${escapeHtml(anchorAfter.title)}</div>
              </div>
            `
                : ''
            }
          `;
          })
          .join('')}
      </div>
    `;
  }

  // ==================== EVENT BINDINGS ====================

  private bindSubModeEvents(container: HTMLElement, sub: CausalitySubMode): void {
    if (sub === 'chain') {
      container.querySelectorAll<HTMLButtonElement>('[data-chain-stage]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.initChainStage(Number(btn.dataset.chainStage));
          this.globe.clearSpecialOverlays();
          this.onRenderRequest();
        });
      });
      container.querySelector('#btn-chain-reset')?.addEventListener('click', () => {
        this.audio.playClick();
        this.initChainStage(this.chainStageIdx);
        this.globe.clearSpecialOverlays();
        this.onRenderRequest();
      });
      container.querySelectorAll<HTMLButtonElement>('[data-rel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.selectedRelation = btn.dataset.rel as CausalityRelationType;
          this.onRenderRequest();
        });
      });
      container.querySelectorAll<HTMLButtonElement>('[data-chain-card]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          const cid = btn.dataset.chainCard;
          if (cid) this.handleChainCardClick(cid);
        });
      });
      container.querySelector('#btn-replay-domino')?.addEventListener('click', () => {
        const stage = CAUSALITY_CHAIN_STAGES[this.chainStageIdx];
        this.dominoStepActive = 0;
        this.dominoTimer = 0;
        this.audio.playDominoStep(0);
        this.triggerDominoOnGlobe(stage.cards);
        this.onRenderRequest();
      });
      container.querySelector('#btn-launch-whatif')?.addEventListener('click', () => {
        this.audio.playClick();
        this.whatIfStageIdx = this.chainStageIdx;
        this.whatIfChosenId = null;
        this.state.setCausalitySubMode('whatif');
      });
    } else if (sub === 'whatif') {
      container.querySelectorAll<HTMLButtonElement>('[data-whatif-stage]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.whatIfStageIdx = Number(btn.dataset.whatifStage);
          this.whatIfChosenId = null;
          this.onRenderRequest();
        });
      });
      container.querySelectorAll<HTMLButtonElement>('[data-whatif-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.whatIfChosenId !== null) return;
          this.audio.unlock();
          const optId = btn.dataset.whatifOpt!;
          const stage = CAUSALITY_CHAIN_STAGES[this.whatIfStageIdx];
          const opt = stage.whatIf.options.find((o) => o.id === optId);
          if (!opt) return;
          this.whatIfChosenId = optId;
          if (opt.correct) {
            this.audio.playCorrect(2);
            this.state.awardCausalityReward(`whatif_${stage.id}`, 65, 'Butterfly Effect Predicted!');
          } else {
            this.audio.playWrong();
          }
          this.onRenderRequest();
        });
      });
    } else if (sub === 'speedrun') {
      container.querySelectorAll<HTMLButtonElement>('[data-sr-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.initSpeedRun(Number(btn.dataset.srIdx), false);
          this.onRenderRequest();
        });
      });
      container.querySelector('#btn-sr-start')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playTimeJump();
        this.initSpeedRun(this.speedRunIdx, true);
        this.onRenderRequest();
      });
      container.querySelector('#btn-sr-retry')?.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playTimeJump();
        this.initSpeedRun(this.speedRunIdx, true);
        this.onRenderRequest();
      });
      container.querySelectorAll<HTMLButtonElement>('[data-sr-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          if (btn.dataset.srPick) this.handleSpeedRunPick(btn.dataset.srPick);
        });
      });
    } else if (sub === 'scale') {
      container.querySelectorAll<HTMLButtonElement>('[data-scale-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.initScaleScenario(Number(btn.dataset.scaleIdx));
          this.onRenderRequest();
        });
      });
      container.querySelector('#btn-scale-reset')?.addEventListener('click', () => {
        this.audio.playClick();
        this.initScaleScenario(this.scaleScenarioIdx);
        this.onRenderRequest();
      });
      container.querySelectorAll<HTMLButtonElement>('[data-assign-pan]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playScaleTilt();
          const fid = btn.dataset.factorId!;
          const pan = btn.dataset.assignPan as 'primary' | 'secondary';
          this.scaleAssignments[fid] = pan;
          this.scaleFeedback = null;
          this.onRenderRequest();
        });
      });
      container.querySelectorAll<HTMLElement>('[data-unassign]').forEach((el) => {
        el.addEventListener('click', () => {
          this.audio.playScaleTilt();
          const fid = el.dataset.unassign!;
          this.scaleAssignments[fid] = 'pool';
          this.scaleFeedback = null;
          this.onRenderRequest();
        });
      });
      // Drag-and-drop support
      container.querySelectorAll<HTMLElement>('[data-drag-factor]').forEach((el) => {
        el.addEventListener('dragstart', () => {
          this.draggedFactorId = el.dataset.dragFactor ?? null;
        });
      });
      container.querySelectorAll<HTMLElement>('[data-drop-pan]').forEach((zone) => {
        zone.addEventListener('dragover', (e) => {
          e.preventDefault();
          zone.classList.add('drop-hover');
        });
        zone.addEventListener('dragleave', () => zone.classList.remove('drop-hover'));
        zone.addEventListener('drop', (e) => {
          e.preventDefault();
          zone.classList.remove('drop-hover');
          if (this.draggedFactorId) {
            this.audio.playScaleTilt();
            this.scaleAssignments[this.draggedFactorId] = zone.dataset.dropPan as 'primary' | 'secondary';
            this.draggedFactorId = null;
            this.scaleFeedback = null;
            this.onRenderRequest();
          }
        });
      });
      container.querySelector('#btn-scale-verify')?.addEventListener('click', () => {
        if (this.scaleFeedback?.ok) return;
        this.audio.unlock();
        const scen = WEIGHING_SCALE_SCENARIOS[this.scaleScenarioIdx];
        const allCorrect = scen.factors.every(
          (f) => this.scaleAssignments[f.id] === f.correctPan
        );
        if (allCorrect) {
          this.audio.playCorrect(3);
          this.scaleFeedback = { ok: true, html: `<b>Balanced!</b> ${scen.synthesisHtml}` };
          this.state.awardCausalityReward(scen.id, scen.shardsReward, `Causal Scale Balanced: ${scen.crisisTitle}`);
        } else {
          this.audio.playWrong();
          const wrong = scen.factors.find((f) => this.scaleAssignments[f.id] !== f.correctPan)!;
          this.scaleFeedback = {
            ok: false,
            html: `<b>Scale Imbalanced!</b> Re-evaluate <b>${escapeHtml(wrong.label)}</b> — consider whether it was a <i>Primary structural driver</i> or a <i>Secondary catalyst</i>.`,
          };
        }
        this.onRenderRequest();
      });
    } else if (sub === 'crisis') {
      container.querySelectorAll<HTMLButtonElement>('[data-crisis-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.initCrisisScenario(Number(btn.dataset.crisisIdx));
          this.onRenderRequest();
        });
      });
      container.querySelector('#btn-crisis-reset')?.addEventListener('click', () => {
        this.audio.playClick();
        this.initCrisisScenario(this.crisisScenarioIdx);
        this.onRenderRequest();
      });
      container.querySelector('#btn-crisis-replay')?.addEventListener('click', () => {
        this.audio.playClick();
        this.initCrisisScenario(this.crisisScenarioIdx);
        this.onRenderRequest();
      });
      container.querySelectorAll<HTMLButtonElement>('[data-crisis-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.crisisFinished) return;
          this.audio.unlock();
          const scen = CRISIS_SCENARIOS[this.crisisScenarioIdx];
          const turn = scen.turns[this.crisisTurnIdx];
          if (!turn) return;
          const choice = turn.choices.find((c) => c.id === btn.dataset.crisisChoice);
          if (!choice) return;

          for (const [capId, eff] of Object.entries(choice.effects)) {
            const cur = this.crisisMetrics[capId];
            if (cur) {
              cur.stability = Math.max(0, Math.min(100, cur.stability + eff.stabilityDelta));
              cur.tension = Math.max(0, Math.min(100, cur.tension + eff.tensionDelta));
              cur.lastReaction = eff.reaction;
            }
          }
          this.crisisLastOutcome = choice.outcomeNoteHtml;
          this.audio.playSyncLock(true);

          if (this.crisisTurnIdx + 1 >= scen.turns.length) {
            this.crisisFinished = true;
            this.state.awardCausalityReward(scen.id, scen.shardsReward, `Crisis Managed: ${scen.title}`);
          } else {
            this.crisisTurnIdx += 1;
          }
          this.applyCrisisToGlobe();
          this.onRenderRequest();
        });
      });
    } else if (sub === 'boss') {
      container.querySelectorAll<HTMLButtonElement>('[data-boss-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.initBoss(Number(btn.dataset.bossIdx));
          this.onRenderRequest();
        });
      });
      container.querySelector('#btn-boss-reset')?.addEventListener('click', () => {
        this.audio.playClick();
        this.initBoss(this.bossIdx);
        this.onRenderRequest();
      });
      container.querySelector('#btn-boss-next')?.addEventListener('click', () => {
        this.audio.playClick();
        this.initBoss(this.bossIdx + 1);
        this.onRenderRequest();
      });
      container.querySelectorAll<HTMLButtonElement>('[data-ev-card]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          const boss = TURNING_POINT_BOSSES[this.bossIdx];
          const claim = boss.claims[this.bossClaimIdx];
          const card = boss.deck.find((c) => c.id === btn.dataset.evCard);
          if (!card || this.bossDefeated) return;

          if (card.countersClaimId === claim.id) {
            this.bossShield = Math.max(0, this.bossShield - 1);
            this.bossHitFlash = true;
            setTimeout(() => {
              this.bossHitFlash = false;
            }, 350);
            this.bossFeedback = { ok: true, html: claim.rebuttalSuccessHtml };
            this.audio.playBossHit();

            if (this.bossClaimIdx + 1 >= boss.claims.length) {
              this.bossDefeated = true;
              this.audio.playBossDefeat();
              this.state.emit('bossDefeat', { name: boss.bossName });
              this.state.awardCausalityReward(
                boss.id,
                boss.shardsReward,
                `Turning Point Boss Defeated: ${boss.bossName}`,
                true
              );
            } else {
              this.bossClaimIdx += 1;
            }
          } else {
            this.audio.playWrong();
            this.bossFeedback = {
              ok: false,
              html: `<b>Rebuttal Deflected!</b> "${escapeHtml(card.title)}" (${card.yearLabel}) does not directly refute this claim. <i>Hint: ${claim.wrongHintHtml}</i>`,
            };
          }
          this.onRenderRequest();
        });
      });
    } else if (sub === 'ripple') {
      container.querySelectorAll<HTMLButtonElement>('[data-ripple-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playRipplePulse();
          this.rippleScenarioIdx = Number(btn.dataset.rippleIdx);
          this.rippleStep = 1;
          this.ripplePlaying = false;
          this.applyRippleToGlobe();
          this.onRenderRequest();
        });
      });
      container.querySelector('#btn-ripple-play')?.addEventListener('click', () => {
        this.audio.unlock();
        const scen = RIPPLE_MAP_SCENARIOS[this.rippleScenarioIdx];
        if (!this.ripplePlaying && this.rippleStep >= scen.waves.length) {
          this.rippleStep = 0;
        }
        this.ripplePlaying = !this.ripplePlaying;
        this.ripplePlayTimer = 1.4;
        this.audio.playRipplePulse();
        this.applyRippleToGlobe();
        this.onRenderRequest();
      });
      container.querySelector('#btn-ripple-step')?.addEventListener('click', () => {
        this.audio.unlock();
        const scen = RIPPLE_MAP_SCENARIOS[this.rippleScenarioIdx];
        this.ripplePlaying = false;
        this.rippleStep = (this.rippleStep % scen.waves.length) + 1;
        this.audio.playRipplePulse();
        this.applyRippleToGlobe();
        this.onRenderRequest();
      });
      container.querySelector<HTMLInputElement>('#ripple-slider')?.addEventListener('input', (e) => {
        this.audio.unlock();
        this.ripplePlaying = false;
        this.rippleStep = Number((e.target as HTMLInputElement).value);
        this.audio.playScrubTick();
        this.applyRippleToGlobe();
        this.onRenderRequest();
      });
      container.querySelectorAll<HTMLButtonElement>('[data-ripple-wave]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.ripplePlaying = false;
          this.rippleStep = Number(btn.dataset.rippleWave);
          this.audio.playRipplePulse();
          this.applyRippleToGlobe();
          this.onRenderRequest();
        });
      });
    } else if (sub === 'tugofwar') {
      container.querySelectorAll<HTMLButtonElement>('[data-tug-stage]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.initTugStage(Number(btn.dataset.tugStage));
          this.onRenderRequest();
        });
      });
      container.querySelector('#btn-tug-reset')?.addEventListener('click', () => {
        this.audio.playClick();
        this.initTugStage(this.tugStageIdx);
        this.onRenderRequest();
      });
      container.querySelector('#btn-tug-next')?.addEventListener('click', () => {
        this.audio.playClick();
        this.initTugStage(this.tugStageIdx + 1);
        this.onRenderRequest();
      });
      container.querySelectorAll<HTMLButtonElement>('[data-tug-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          if (this.tugFinished) return;
          const stage = TUG_OF_WAR_STAGES[this.tugStageIdx];
          const card = stage.cards[this.tugCardIdx];
          const chosenSlot = Number(btn.dataset.tugSlot);

          if (chosenSlot === card.correctSlotIndex) {
            this.tugPlaced.push({ slotIndex: chosenSlot, cardId: card.id });
            this.tugRopePos = Math.min(100, this.tugRopePos + 12);
            this.tugFeedback = {
              ok: true,
              html: `<b>Exact Placement!</b> ${escapeHtml(card.title)} occurred in <b>${card.yearLabel}</b> — rope pulled toward Historian Victory!`,
            };
            this.audio.playCorrect(this.tugCardIdx + 1);
            if (this.tugCardIdx + 1 >= stage.cards.length) {
              this.tugFinished = true;
              this.state.awardCausalityReward(stage.id, stage.shardsReward, `Chronological Tug-of-War Cleared!`);
            } else {
              this.tugCardIdx += 1;
            }
          } else {
            this.tugRopePos = Math.max(10, this.tugRopePos - 10);
            const beforeAnchor = stage.anchors[chosenSlot - 1];
            const afterAnchor = stage.anchors[chosenSlot];
            const rangeText = beforeAnchor && afterAnchor
              ? `between ${beforeAnchor.yearLabel} and ${afterAnchor.yearLabel}`
              : beforeAnchor
                ? `after ${beforeAnchor.yearLabel}`
                : `before ${afterAnchor.yearLabel}`;
            this.tugFeedback = {
              ok: false,
              html: `<b>Temporal Drift!</b> You placed <b>${escapeHtml(card.title)}</b> ${rangeText}, but check the clue: <i>${escapeHtml(card.clue)}</i>`,
            };
            this.audio.playWrong();
          }
          this.onRenderRequest();
        });
      });
    }

    if (sub === 'timescale') {
      this.timeScale.bindEvents(container);
    }
  }
}
