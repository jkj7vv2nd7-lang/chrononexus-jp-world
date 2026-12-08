import { ChronoAudio } from './audio';
import { contentRegistry } from './data/contentLoader';
import {
  ACHIEVEMENT_BADGES,
  createSeededRng,
  DAILY_MYSTERIES,
  getCalibratedGhostProfile,
  getLocalDateKey,
  hashSeedToUint32,
  MUSEUM_RELICS,
  MuseumRelic,
  PROFILE_CRESTS,
  RANK_TIERS,
  RECOVERY_GAUNTLET_QUESTIONS,
  RIVAL_QUESTIONS,
  STREAK_REWARD_CALENDAR,
  TIMELINE_THEMES,
} from './data/progressionData';
import { GameStateManager } from './gameState';
import { ChronoGlobe } from './globe';
import { escapeHtml, renderRuby } from './textEngine';
import { MuseumSubMode, TimelineThemeId } from './types';

interface SuiteTabDef {
  id: MuseumSubMode;
  icon: string;
  label: string;
}

const SUITE_TABS: SuiteTabDef[] = [
  { id: 'gallery', icon: '🏺', label: 'Chrono-Museum' },
  { id: 'daily', icon: '🔮', label: 'Daily & Streak' },
  { id: 'rival', icon: '👻', label: 'Ghost Rival' },
  { id: 'profile', icon: '🎖️', label: 'Profile & Themes' },
  { id: 'pomodoro', icon: '🕯️', label: 'Focus Sanctuary' },
  { id: 'challenge', icon: '🔗', label: 'Duel Links' },
];

interface DuelQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  tag: string;
}

export class ProgressionSuiteController {
  private state: GameStateManager;
  private globe: ChronoGlobe;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;

  // 1. Personal Chrono-Museum state
  private selectedPedestalIdx = 0;
  private inspectedRelicId: string = MUSEUM_RELICS[0].id;
  private inspectorViewMode: '3d' | '2d' = '3d';
  private relicRotY = 0.4;
  private relicRotX = 0.25;
  private draggingRelic = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activeRelicCanvas: HTMLCanvasElement | null = null;

  // 2. Daily Chrono-Mystery & Recovery Quest state
  private dailyActive = false;
  private dailyTimeRemaining = 120;
  private dailyCluesRevealed = 1;
  private dailyChosenOption: number | null = null;
  private dailySolvedToday = false;
  private recoveryActive = false;
  private recoveryIdx = 0;
  private recoveryCorrect = 0;
  private recoveryFeedback: { chosen: number; correct: boolean } | null = null;

  // 3. AI Ghost Rival state
  private rivalMode: 'chrono' | 'term' = 'chrono';
  private rivalActive = false;
  private rivalFinished = false;
  private rivalQuestions: typeof RIVAL_QUESTIONS = [];
  private rivalQIdx = 0;
  private rivalPlayerScore = 0;
  private rivalPlayerCorrect = 0;
  private rivalGhostScore = 0;
  private rivalGhostProgress = 0; // 0..5
  private rivalGhostTimer = 0;
  private rivalElapsed = 0;
  private rivalFeedback: { chosen: number; correct: boolean } | null = null;

  // 5. Pomodoro Focus Sanctuary state
  private pomoRunning = false;
  private pomoRemainingSec = 25 * 60;
  private pomoChecklist: boolean[] = [false, false, false];
  private pomoTickAccum = 0;

  // 7. Asynchronous Challenge Link Generator state
  private duelSeed = 'CN-7X4K-26';
  private duelFriendScore: number | null = null;
  private duelInputDraft = '';
  private duelActive = false;
  private duelFinished = false;
  private duelQuestions: DuelQuestion[] = [];
  private duelIdx = 0;
  private duelScore = 0;
  private duelFeedback: { chosen: number; correct: boolean } | null = null;
  private duelCopiedNotice = false;

  // Profile editor drafts
  private profileNameDraft = '';
  private profileCrestDraft = '';
  private profileTitleDraft = '';
  private goalNameDraft = '';
  private goalDateDraft = '';
  private goalTargetDraft = 150;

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

    this.syncDraftsFromSave();
  }

  public syncDraftsFromSave(): void {
    this.profileNameDraft = this.state.save.profileName;
    this.profileCrestDraft = this.state.save.profileCrestId;
    this.profileTitleDraft = this.state.save.equippedTitle;
    this.goalNameDraft = this.state.save.goalExamName;
    this.goalDateDraft = this.state.save.goalExamDate;
    this.goalTargetDraft = this.state.save.goalDailyXpTarget;
    const today = getLocalDateKey();
    this.dailySolvedToday = this.state.save.completedDailyDates.includes(today);
    if (this.state.pendingDuelSeed) {
      this.parseAndLoadSeed(this.state.pendingDuelSeed);
      this.state.pendingDuelSeed = null;
    }
  }

  public isPomodoroRunning(): boolean {
    return this.pomoRunning;
  }

  public getPomodoroFormatted(): string {
    const mins = Math.floor(this.pomoRemainingSec / 60);
    const secs = Math.floor(this.pomoRemainingSec % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  public step(dt: number): void {
    // 1. Rotate 3D relic turntable if visible
    if (this.state.mode === 'museum' && this.state.museumSubMode === 'gallery' && this.inspectorViewMode === '3d') {
      if (!this.draggingRelic) {
        this.relicRotY += dt * 0.85;
      }
      if (this.activeRelicCanvas && this.activeRelicCanvas.isConnected) {
        const relic = MUSEUM_RELICS.find((r) => r.id === this.inspectedRelicId) ?? MUSEUM_RELICS[0];
        this.drawRelic3D(this.activeRelicCanvas, relic);
      }
    }

    // 2. Daily Mystery 2-minute countdown
    if (
      this.state.mode === 'museum' &&
      this.state.museumSubMode === 'daily' &&
      this.dailyActive &&
      this.dailyChosenOption === null
    ) {
      const prev = Math.ceil(this.dailyTimeRemaining);
      this.dailyTimeRemaining = Math.max(0, this.dailyTimeRemaining - dt);
      const next = Math.ceil(this.dailyTimeRemaining);
      if (this.dailyTimeRemaining <= 0) {
        const el = document.getElementById('daily-timer-val');
        if (el) el.textContent = '00:00';
        this.dailyActive = false;
        this.dailyTimeRemaining = 120;
        this.audio.playWrong();
        this.state.emit('toast', {
          text: '⏱ Daily Mystery time expired! Tap Start Mystery to try again.',
          kind: 'crimson',
        });
        this.onRenderRequest();
      } else if (next !== prev) {
        const el = document.getElementById('daily-timer-val');
        if (el) el.textContent = this.formatClock(next);
      }
    }

    // 3. AI Ghost Rival real-time simulation
    if (
      this.state.mode === 'museum' &&
      this.state.museumSubMode === 'rival' &&
      this.rivalActive &&
      !this.rivalFinished
    ) {
      this.rivalElapsed += dt;
      const ghost = getCalibratedGhostProfile(this.state.getRankInfo().current.level);
      this.rivalGhostTimer += dt;
      if (this.rivalGhostProgress < this.rivalQuestions.length && this.rivalGhostTimer >= ghost.targetSecPerQuestion) {
        this.rivalGhostTimer -= ghost.targetSecPerQuestion;
        this.rivalGhostProgress += 1;
        // Deterministic-ish calibrated accuracy per step
        const hit = ((this.rivalGhostProgress * 37 + Math.round(this.rivalElapsed)) % 100) / 100 < ghost.accuracyRate;
        if (hit) {
          this.rivalGhostScore += 100 + Math.round(Math.max(0, 12 - ghost.targetSecPerQuestion) * 5);
        }
        const ghostBar = document.getElementById('rival-ghost-bar');
        const ghostScoreEl = document.getElementById('rival-ghost-score');
        if (ghostBar) {
          ghostBar.style.width = `${Math.round((this.rivalGhostProgress / Math.max(1, this.rivalQuestions.length)) * 100)}%`;
        }
        if (ghostScoreEl) {
          ghostScoreEl.textContent = `${this.rivalGhostScore} pts (${this.rivalGhostProgress}/${this.rivalQuestions.length})`;
        }
      }
    }

    // 5. Pomodoro Focus Timer
    if (this.pomoRunning) {
      this.pomoTickAccum += dt;
      if (this.pomoTickAccum >= 1) {
        const whole = Math.floor(this.pomoTickAccum);
        this.pomoTickAccum -= whole;
        this.pomoRemainingSec = Math.max(0, this.pomoRemainingSec - whole);
        const timerEl = document.getElementById('pomo-clock-val');
        if (timerEl) timerEl.textContent = this.getPomodoroFormatted();
        const hudEl = document.getElementById('hud-pomo-clock');
        if (hudEl) hudEl.textContent = this.getPomodoroFormatted();
        const fillEl = document.getElementById('pomo-progress-fill');
        if (fillEl) {
          const pct = Math.min(100, Math.round(((25 * 60 - this.pomoRemainingSec) / (25 * 60)) * 100));
          fillEl.style.width = `${pct}%`;
        }
        if (this.pomoRemainingSec <= 0) {
          this.pomoRunning = false;
          this.pomoRemainingSec = 25 * 60;
          this.state.completePomodoroSession();
          this.audio.playEraUnlock();
          this.onRenderRequest();
        }
      }
    }
  }

  private formatClock(sec: number): string {
    const safe = Math.max(0, Math.floor(sec));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  public render(container: HTMLElement): void {
    const sub = this.state.museumSubMode;
    const rank = this.state.getRankInfo();
    const freePlaySec = this.state.getPomodoroFreePlayRemainingSec();

    container.innerHTML = `
      <div class="panel-header">
        <div>
          <div class="panel-kicker">PROGRESSION, RETENTION & FOCUS SANCTUARY • ${rank.current.icon} ${rank.current.title.toUpperCase()}</div>
          <h2 class="panel-title">Chrono-Museum & Historian Sanctuary</h2>
        </div>
        <div class="ps-header-badges">
          ${
            freePlaySec > 0
              ? `<span class="ps-freeplay-pill">✨ Free-Play Active (${this.formatClock(freePlaySec)})</span>`
              : ''
          }
          <span class="ps-streak-pill">🔥 ${this.state.save.dailyStreak}d Streak</span>
          <button id="btn-close-panel" class="close-btn" title="Minimize to Globe">✕</button>
        </div>
      </div>

      <div class="ps-subtabs">
        ${SUITE_TABS.map(
          (t) => `
          <button class="ps-subtab ${sub === t.id ? 'active' : ''}" data-ps-tab="${t.id}">
            <span>${t.icon}</span>
            <span>${t.label}</span>
          </button>
        `
        ).join('')}
      </div>

      <div id="ps-body" class="ps-body"></div>
    `;

    container.querySelector('#btn-close-panel')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-ps-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.state.setMuseumSubMode(btn.dataset.psTab as MuseumSubMode);
      });
    });

    const body = container.querySelector<HTMLElement>('#ps-body')!;
    this.activeRelicCanvas = null;

    if (sub === 'gallery') this.renderGalleryTab(body);
    else if (sub === 'daily') this.renderDailyTab(body);
    else if (sub === 'rival') this.renderRivalTab(body);
    else if (sub === 'profile') this.renderProfileTab(body);
    else if (sub === 'pomodoro') this.renderPomodoroTab(body);
    else if (sub === 'challenge') this.renderChallengeTab(body);
  }

  // ==================== 1. PERSONAL CHRONO-MUSEUM ====================

  private renderGalleryTab(body: HTMLElement): void {
    const unlockedIds = this.state.save.museumUnlockedRelics;
    const pedestals = this.state.save.museumPedestals;
    const inspected = MUSEUM_RELICS.find((r) => r.id === this.inspectedRelicId) ?? MUSEUM_RELICS[0];
    const inspectedUnlocked = unlockedIds.includes(inspected.id);
    const placedCount = pedestals.filter(Boolean).length;

    body.innerHTML = `
      <div class="ps-museum-layout">
        <div class="ps-museum-left">
          <div class="ps-section-head">
            <div>
              <h3>🏛️ Personal Gallery Floor (${placedCount}/6 Pedestals Filled)</h3>
              <p class="ps-subtext">Select a pedestal slot below, then click any unlocked relic in your vault to arrange your museum exhibition.</p>
            </div>
            <button id="btn-auto-curate" class="btn-secondary-cyan btn-sm">✨ Auto-Curate</button>
          </div>

          <div class="ps-pedestal-grid">
            ${pedestals
              .map((rid, idx) => {
                const relic = rid ? MUSEUM_RELICS.find((r) => r.id === rid) : null;
                const isSelected = idx === this.selectedPedestalIdx;
                return `
                <div class="ps-pedestal-slot ${isSelected ? 'selected' : ''} ${relic ? 'occupied' : ''}" data-pedestal="${idx}">
                  <div class="ps-pedestal-num">PEDESTAL #${idx + 1}</div>
                  ${
                    relic
                      ? `
                    <div class="ps-pedestal-icon" style="--relic-color:${relic.primaryColor}">${relic.icon}</div>
                    <div class="ps-pedestal-name">${escapeHtml(relic.title)}</div>
                    <div class="ps-pedestal-yr">${relic.yearLabel}</div>
                    <div class="ps-pedestal-actions">
                      <button class="ps-mini-btn" data-inspect-relic="${relic.id}">Inspect</button>
                      <button class="ps-mini-btn danger" data-clear-pedestal="${idx}">Remove</button>
                    </div>
                  `
                      : `
                    <div class="ps-pedestal-empty">＋</div>
                    <div class="ps-pedestal-hint">${isSelected ? 'Pick a relic below' : 'Empty Slot'}</div>
                  `
                  }
                </div>
              `;
              })
              .join('')}
          </div>

          <div class="ps-section-head" style="margin-top:14px;">
            <h3>🗝️ Era Relic Vault (${unlockedIds.length}/${MUSEUM_RELICS.length} Unlocked)</h3>
            <span class="ps-hint-chip">Selected Slot: Pedestal #${this.selectedPedestalIdx + 1}</span>
          </div>

          <div class="ps-vault-grid">
            ${MUSEUM_RELICS.map((r) => {
              const isUnlocked = unlockedIds.includes(r.id);
              const isPlaced = pedestals.includes(r.id);
              const isInspected = r.id === inspected.id;
              return `
                <div class="ps-vault-card ${isUnlocked ? 'unlocked' : 'locked'} ${isInspected ? 'inspected' : ''}" data-vault-relic="${r.id}">
                  <div class="ps-vault-top">
                    <span class="ps-vault-ico">${isUnlocked ? r.icon : '🔒'}</span>
                    <span class="ps-vault-cat">${r.category.toUpperCase()}</span>
                  </div>
                  <div class="ps-vault-title">${escapeHtml(r.title)}</div>
                  <div class="ps-vault-jp">${renderRuby(r.jpTerm)}</div>
                  <div class="ps-vault-foot">
                    <span>${r.yearLabel}</span>
                    ${
                      isUnlocked
                        ? `<button class="ps-place-btn" data-place-relic="${r.id}">${isPlaced ? 'Move Here' : 'Place #' + (this.selectedPedestalIdx + 1)}</button>`
                        : `<button class="ps-unlock-btn" data-buy-relic="${r.id}">90 ◆</button>`
                    }
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="ps-museum-inspector">
          <div class="ps-inspector-head">
            <div>
              <div class="ps-inspector-kicker">${inspected.category.toUpperCase()} • ${inspected.yearLabel}</div>
              <h3>${inspected.icon} ${escapeHtml(inspected.title)}</h3>
              <div class="ps-inspector-jp">${renderRuby(inspected.jpTerm)}</div>
            </div>
            <div class="ps-view-toggle">
              <button class="ps-toggle-btn ${this.inspectorViewMode === '3d' ? 'active' : ''}" data-view-mode="3d">3D View</button>
              <button class="ps-toggle-btn ${this.inspectorViewMode === '2d' ? 'active' : ''}" data-view-mode="2d">2D Plate</button>
            </div>
          </div>

          ${
            this.inspectorViewMode === '3d'
              ? `
            <div class="ps-3d-stage">
              <canvas id="relic-3d-canvas" width="320" height="220"></canvas>
              <div class="ps-3d-caption">${inspectedUnlocked ? 'Drag to rotate 3D holographic relic' : 'Locked Silhouette Preview — ' + escapeHtml(inspected.unlockHint)}</div>
            </div>
          `
              : `
            <div class="ps-2d-plate" style="--relic-color:${inspected.primaryColor};--relic-accent:${inspected.accentColor}">
              <div class="ps-2d-frame">
                <div class="ps-2d-emblem">${inspected.icon}</div>
                <div class="ps-2d-label">${escapeHtml(inspected.title)}</div>
                <div class="ps-2d-sub">${renderRuby(inspected.jpTerm)} • ${inspected.yearLabel}</div>
              </div>
            </div>
          `
          }

          <div class="ps-inspector-card">
            <div class="ps-card-label">HISTORICAL SUMMARY</div>
            <p>${escapeHtml(inspected.historicalSummary)}</p>
          </div>
          <div class="ps-inspector-card curator">
            <div class="ps-card-label">CURATOR’S CROSS-ERA NOTE</div>
            <p>${escapeHtml(inspected.curatorNote)}</p>
          </div>

          <div class="ps-inspector-actions">
            ${
              inspectedUnlocked
                ? `<button id="btn-place-inspected" class="btn-primary-gold btn-sm">Place on Pedestal #${this.selectedPedestalIdx + 1}</button>`
                : `<button id="btn-buy-inspected" class="btn-primary-gold btn-sm">Acquire Early (90 ◆)</button>`
            }
            <button id="btn-jump-relic-era" class="btn-secondary-cyan btn-sm">Jump to Era Node →</button>
          </div>
        </div>
      </div>
    `;

    // Bind 3D canvas if active
    const canvas = body.querySelector<HTMLCanvasElement>('#relic-3d-canvas');
    if (canvas) {
      this.activeRelicCanvas = canvas;
      this.drawRelic3D(canvas, inspected);
      canvas.addEventListener('pointerdown', (e) => {
        this.draggingRelic = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!this.draggingRelic) return;
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.relicRotY += dx * 0.015;
        this.relicRotX = Math.max(-0.9, Math.min(0.9, this.relicRotX + dy * 0.01));
        this.drawRelic3D(canvas, inspected);
      });
      const stopDrag = () => {
        this.draggingRelic = false;
      };
      canvas.addEventListener('pointerup', stopDrag);
      canvas.addEventListener('pointercancel', stopDrag);
    }

    body.querySelector('#btn-auto-curate')?.addEventListener('click', () => {
      this.audio.playClick();
      const avail = this.state.save.museumUnlockedRelics;
      for (let i = 0; i < 6; i++) {
        this.state.setMuseumPedestal(i, avail[i] ?? null);
      }
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLElement>('[data-pedestal]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        this.audio.playClick();
        this.selectedPedestalIdx = Number(el.dataset.pedestal);
        const rid = this.state.save.museumPedestals[this.selectedPedestalIdx];
        if (rid) this.inspectedRelicId = rid;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-inspect-relic]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.playClick();
        this.inspectedRelicId = btn.dataset.inspectRelic!;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-clear-pedestal]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.playClick();
        this.state.setMuseumPedestal(Number(btn.dataset.clearPedestal), null);
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLElement>('[data-vault-relic]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        this.audio.playClick();
        this.inspectedRelicId = card.dataset.vaultRelic!;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-place-relic]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.playClick();
        const rid = btn.dataset.placeRelic!;
        this.inspectedRelicId = rid;
        this.state.setMuseumPedestal(this.selectedPedestalIdx, rid);
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-buy-relic]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.unlock();
        const rid = btn.dataset.buyRelic!;
        if (this.state.unlockRelicWithShards(rid)) {
          this.audio.playEraUnlock();
          this.inspectedRelicId = rid;
          this.onRenderRequest();
        } else {
          this.audio.playWrong();
        }
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-view-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.inspectorViewMode = btn.dataset.viewMode as '3d' | '2d';
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-place-inspected')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setMuseumPedestal(this.selectedPedestalIdx, inspected.id);
      this.onRenderRequest();
    });

    body.querySelector('#btn-buy-inspected')?.addEventListener('click', () => {
      this.audio.unlock();
      if (this.state.unlockRelicWithShards(inspected.id)) {
        this.audio.playEraUnlock();
        this.onRenderRequest();
      } else {
        this.audio.playWrong();
      }
    });

    body.querySelector('#btn-jump-relic-era')?.addEventListener('click', () => {
      this.audio.unlock();
      if (this.state.selectNode(inspected.linkedNodeId, true)) {
        this.audio.playTimeJump();
      } else {
        const era = contentRegistry.getEras().find((er) => er.id === inspected.eraId);
        if (era) {
          this.state.scrubToYear(Math.round((era.startYear + era.endYear) / 2));
          this.state.setMode('explore');
          this.audio.playTimeJump();
        }
      }
    });
  }

  private drawRelic3D(canvas: HTMLCanvasElement, relic: MuseumRelic): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const unlocked = this.state.save.museumUnlockedRelics.includes(relic.id);

    ctx.clearRect(0, 0, w, h);

    // Museum spotlight backdrop
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 12, w * 0.5, h * 0.5, w * 0.65);
    bg.addColorStop(0, unlocked ? 'rgba(0, 240, 255, 0.16)' : 'rgba(158, 178, 204, 0.08)');
    bg.addColorStop(0.55, 'rgba(10, 17, 40, 0.85)');
    bg.addColorStop(1, 'rgba(7, 13, 31, 0.98)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Pedestal ring
    const cx = w * 0.5;
    const cy = h * 0.46;
    ctx.save();
    ctx.strokeStyle = unlocked ? 'rgba(212, 175, 55, 0.45)' : 'rgba(158, 178, 204, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.82, 74, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.82, 54, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Build 3D wireframe/faceted geometry per shape3d
    const pts: Array<[number, number, number]> = [];
    const edges: Array<[number, number]> = [];

    const addRing = (y: number, r: number, segs: number): number => {
      const start = pts.length;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      }
      for (let i = 0; i < segs; i++) {
        edges.push([start + i, start + ((i + 1) % segs)]);
      }
      return start;
    };

    const connectRings = (a: number, b: number, segs: number) => {
      for (let i = 0; i < segs; i++) {
        edges.push([a + i, b + i]);
      }
    };

    if (relic.shape3d === 'vessel') {
      const r0 = addRing(48, 26, 10);
      const r1 = addRing(12, 46, 10);
      const r2 = addRing(-24, 34, 10);
      const r3 = addRing(-52, 48, 10);
      connectRings(r0, r1, 10);
      connectRings(r1, r2, 10);
      connectRings(r2, r3, 10);
    } else if (relic.shape3d === 'astrolabe' || relic.shape3d === 'globe') {
      const r0 = addRing(0, 56, 16);
      const r1 = addRing(0, 42, 12);
      // Vertical meridian rings
      const mStart = pts.length;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        pts.push([Math.cos(a) * 56, Math.sin(a) * 56, 0]);
        edges.push([mStart + i, mStart + ((i + 1) % 16)]);
      }
      const m2Start = pts.length;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        pts.push([0, Math.sin(a) * 56, Math.cos(a) * 56]);
        edges.push([m2Start + i, m2Start + ((i + 1) % 16)]);
      }
      void r0;
      void r1;
    } else if (relic.shape3d === 'katana') {
      const blade: Array<[number, number, number]> = [
        [-68, 22, 0],
        [-22, 12, 4],
        [30, -4, 4],
        [72, -26, 0],
        [30, 4, -4],
        [-22, 20, -4],
      ];
      blade.forEach((p) => pts.push(p));
      for (let i = 0; i < blade.length; i++) {
        edges.push([i, (i + 1) % blade.length]);
      }
      edges.push([0, 3], [1, 5], [2, 4]);
      addRing(18, 14, 8);
    } else if (relic.shape3d === 'prism' || relic.shape3d === 'crown') {
      const top = pts.push([0, -62, 0]) - 1;
      const bot = pts.push([0, 56, 0]) - 1;
      const mid = addRing(-4, 50, 6);
      for (let i = 0; i < 6; i++) {
        edges.push([top, mid + i], [bot, mid + i]);
      }
    } else {
      // Architectural / Scroll / Printing / Locomotive / Satellite / Plate box+ring
      const r0 = addRing(40, 44, 6);
      const r1 = addRing(-40, 44, 6);
      connectRings(r0, r1, 6);
      const inner0 = addRing(18, 26, 6);
      const inner1 = addRing(-18, 26, 6);
      connectRings(inner0, inner1, 6);
    }

    const cosY = Math.cos(this.relicRotY);
    const sinY = Math.sin(this.relicRotY);
    const cosX = Math.cos(this.relicRotX);
    const sinX = Math.sin(this.relicRotX);

    const projected = pts.map(([x, y, z]) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const scale = 230 / (230 + z2);
      return { sx: cx + x1 * scale, sy: cy + y2 * scale, z: z2 };
    });

    ctx.save();
    ctx.strokeStyle = unlocked ? relic.primaryColor : 'rgba(158, 178, 204, 0.35)';
    ctx.shadowColor = unlocked ? relic.accentColor : 'transparent';
    ctx.shadowBlur = unlocked ? 10 : 0;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const [a, b] of edges) {
      const pa = projected[a];
      const pb = projected[b];
      if (!pa || !pb) continue;
      ctx.moveTo(pa.sx, pa.sy);
      ctx.lineTo(pb.sx, pb.sy);
    }
    ctx.stroke();

    // Glowing vertices
    ctx.fillStyle = unlocked ? relic.accentColor : 'rgba(158, 178, 204, 0.45)';
    for (const p of projected) {
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center holographic icon watermark
    ctx.shadowBlur = 0;
    ctx.font = '28px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = unlocked ? 0.9 : 0.35;
    ctx.fillText(unlocked ? relic.icon : '🔒', cx, cy);
    ctx.restore();
  }

  // ==================== 2. DAILY CHRONO-MYSTERY & STREAK ====================

  private getTodaysMystery() {
    const key = getLocalDateKey();
    const idx = hashSeedToUint32(`chrono-daily-${key}`) % DAILY_MYSTERIES.length;
    return { dateKey: key, riddle: DAILY_MYSTERIES[idx] };
  }

  private renderDailyTab(body: HTMLElement): void {
    const { dateKey, riddle } = this.getTodaysMystery();
    const solved = this.state.save.completedDailyDates.includes(dateKey);
    this.dailySolvedToday = solved;
    const { dailyStreak, bestStreak, streakFreezes, streakBrokenPending } = this.state.save;

    body.innerHTML = `
      <div class="ps-two-col">
        <div class="ps-card">
          <div class="ps-card-head">
            <div>
              <div class="ps-kicker">DAILY CHRONO-MYSTERY • ${dateKey} • ${riddle.eraPairLabel}</div>
              <h3>🔮 ${escapeHtml(riddle.title)} <span class="ps-jp-inline">${renderRuby(riddle.jpSub)}</span></h3>
            </div>
            <div class="ps-timer-badge ${this.dailyActive ? 'running' : ''}">
              ⏱ <span id="daily-timer-val">${this.formatClock(this.dailyTimeRemaining)}</span>
            </div>
          </div>

          ${
            solved
              ? `
            <div class="ps-solved-box">
              <div class="ps-solved-title">✓ Today’s Chrono-Mystery Solved!</div>
              <p>${escapeHtml(riddle.explanation)}</p>
              <div class="ps-reward-line">Rewarded +${riddle.xpReward} XP • +${riddle.shardsReward} Chrono-Shards • Streak: ${dailyStreak} days</div>
            </div>
          `
              : !this.dailyActive && this.dailyChosenOption === null
              ? `
            <p class="ps-subtext">Solve today’s cross-history riddle within <b>2 minutes</b> using up to 3 progressive clues to extend your Streak Calendar and earn escalating cosmetic rewards.</p>
            <button id="btn-start-daily" class="btn-primary-gold">Start 2-Minute Daily Mystery</button>
          `
              : `
            <div class="ps-clue-list">
              ${riddle.clues
                .slice(0, this.dailyCluesRevealed)
                .map((c) => `<div class="ps-clue-item">${escapeHtml(c)}</div>`)
                .join('')}
              ${
                this.dailyCluesRevealed < 3 && this.dailyChosenOption === null
                  ? `<button id="btn-next-clue" class="btn-secondary-cyan btn-sm">Reveal Clue ${this.dailyCluesRevealed + 1}/3</button>`
                  : ''
              }
            </div>
            <div class="ps-question-text">${escapeHtml(riddle.question)}</div>
            <div class="ps-options-grid">
              ${riddle.options
                .map((opt, idx) => {
                  const cls =
                    this.dailyChosenOption !== null
                      ? idx === riddle.correctIndex
                        ? 'correct'
                        : idx === this.dailyChosenOption
                        ? 'wrong'
                        : ''
                      : '';
                  return `<button class="ps-opt-btn ${cls}" data-daily-opt="${idx}" ${this.dailyChosenOption !== null ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
                })
                .join('')}
            </div>
            ${
              this.dailyChosenOption !== null
                ? `
              <div class="ps-feedback-box ${this.dailyChosenOption === riddle.correctIndex ? 'ok' : 'err'}">
                <p>${escapeHtml(riddle.explanation)}</p>
                ${
                  this.dailyChosenOption !== riddle.correctIndex
                    ? `<button id="btn-retry-daily" class="btn-secondary-cyan btn-sm">Try Again</button>`
                    : ''
                }
              </div>
            `
                : ''
            }
          `
          }
        </div>

        <div class="ps-card">
          <div class="ps-card-head">
            <div>
              <div class="ps-kicker">STREAK CALENDAR & COSMETIC REWARDS</div>
              <h3>🔥 ${dailyStreak}-Day Streak <span class="ps-muted-sm">(Best: ${bestStreak}d)</span></h3>
            </div>
            <span class="ps-freeze-pill">❄️ ${streakFreezes} Freeze${streakFreezes === 1 ? '' : 's'}</span>
          </div>

          <div class="ps-streak-grid">
            ${STREAK_REWARD_CALENDAR.map((tier) => {
              const reached = dailyStreak >= tier.day;
              return `
                <div class="ps-streak-node ${reached ? 'reached' : ''}">
                  <div class="ps-sn-day">${tier.label}</div>
                  <div class="ps-sn-ico">${tier.icon}</div>
                  <div class="ps-sn-desc">${escapeHtml(tier.rewardDesc)}</div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="ps-recovery-panel ${streakBrokenPending ? 'alert' : ''}">
            <div class="ps-rec-head">
              <div>
                <div class="ps-kicker">${streakBrokenPending ? '⚠️ STREAK AT RISK — REPAIR AVAILABLE' : '❄️ STREAK FREEZE & RECOVERY QUEST'}</div>
                <h4>${streakBrokenPending ? 'Missed a Study Day? Repair Your Streak!' : 'Exam-Student Streak Protection'}</h4>
              </div>
              ${
                !streakBrokenPending && !this.recoveryActive
                  ? `<button id="btn-sim-missed" class="ps-mini-btn">Test Recovery</button>`
                  : ''
              }
            </div>

            ${
              this.recoveryActive
                ? this.renderRecoveryGauntletHtml()
                : `
              <p class="ps-subtext">Busy with exams? Spend a <b>Streak Freeze</b> or clear a quick <b>3-Question Review Gauntlet</b> to restore your streak without losing momentum.</p>
              <div class="ps-rec-actions">
                <button id="btn-use-freeze" class="btn-secondary-cyan btn-sm" ${streakFreezes <= 0 ? 'disabled' : ''}>❄️ Use Streak Freeze (${streakFreezes})</button>
                <button id="btn-start-recovery" class="btn-primary-gold btn-sm">⚔️ Start Recovery Gauntlet</button>
              </div>
            `
            }
          </div>
        </div>
      </div>
    `;

    body.querySelector('#btn-start-daily')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.dailyActive = true;
      this.dailyTimeRemaining = 120;
      this.dailyCluesRevealed = 1;
      this.dailyChosenOption = null;
      this.onRenderRequest();
    });

    body.querySelector('#btn-next-clue')?.addEventListener('click', () => {
      this.audio.playClick();
      this.dailyCluesRevealed = Math.min(3, this.dailyCluesRevealed + 1);
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-daily-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.dailyOpt);
        this.dailyChosenOption = idx;
        this.dailyActive = false;
        if (idx === riddle.correctIndex) {
          this.state.completeDailyMystery(dateKey, riddle.shardsReward, riddle.xpReward);
        } else {
          this.audio.playWrong();
        }
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-retry-daily')?.addEventListener('click', () => {
      this.audio.playClick();
      this.dailyChosenOption = null;
      this.dailyActive = true;
      this.dailyTimeRemaining = Math.max(45, this.dailyTimeRemaining);
      this.onRenderRequest();
    });

    body.querySelector('#btn-sim-missed')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.triggerSimulatedMissedDay();
      this.onRenderRequest();
    });

    body.querySelector('#btn-use-freeze')?.addEventListener('click', () => {
      this.audio.unlock();
      if (this.state.useStreakFreeze()) {
        this.audio.playEraUnlock();
        this.onRenderRequest();
      }
    });

    body.querySelector('#btn-start-recovery')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.recoveryActive = true;
      this.recoveryIdx = 0;
      this.recoveryCorrect = 0;
      this.recoveryFeedback = null;
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-rec-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.recOpt);
        const q = RECOVERY_GAUNTLET_QUESTIONS[this.recoveryIdx];
        const correct = idx === q.correctIndex;
        if (correct) {
          this.recoveryCorrect += 1;
          this.audio.playCorrect(this.recoveryCorrect);
        } else {
          this.audio.playWrong();
        }
        this.recoveryFeedback = { chosen: idx, correct };
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-rec-next')?.addEventListener('click', () => {
      this.audio.playClick();
      if (this.recoveryIdx + 1 >= RECOVERY_GAUNTLET_QUESTIONS.length) {
        const passed = this.recoveryCorrect >= 2;
        const perfect = this.recoveryCorrect === RECOVERY_GAUNTLET_QUESTIONS.length;
        this.recoveryActive = false;
        if (passed) {
          this.state.completeStreakRecoveryQuest(perfect);
        } else {
          this.state.emit('toast', {
            text: `Got ${this.recoveryCorrect}/3 — Need at least 2/3 to repair streak. Try again!`,
            kind: 'crimson',
          });
        }
      } else {
        this.recoveryIdx += 1;
        this.recoveryFeedback = null;
      }
      this.onRenderRequest();
    });
  }

  private renderRecoveryGauntletHtml(): string {
    const q = RECOVERY_GAUNTLET_QUESTIONS[this.recoveryIdx];
    return `
      <div class="ps-gauntlet-box">
        <div class="ps-kicker">RECOVERY GAUNTLET • QUESTION ${this.recoveryIdx + 1}/${RECOVERY_GAUNTLET_QUESTIONS.length} (Score: ${this.recoveryCorrect})</div>
        <div class="ps-question-text">${escapeHtml(q.prompt)}</div>
        <div class="ps-options-grid">
          ${q.options
            .map((opt, idx) => {
              const cls = this.recoveryFeedback
                ? idx === q.correctIndex
                  ? 'correct'
                  : idx === this.recoveryFeedback.chosen
                  ? 'wrong'
                  : ''
                : '';
              return `<button class="ps-opt-btn ${cls}" data-rec-opt="${idx}" ${this.recoveryFeedback ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
            })
            .join('')}
        </div>
        ${
          this.recoveryFeedback
            ? `
          <div class="ps-feedback-box ${this.recoveryFeedback.correct ? 'ok' : 'err'}">
            <p>${escapeHtml(q.note)}</p>
            <button id="btn-rec-next" class="btn-primary-gold btn-sm">${this.recoveryIdx + 1 >= RECOVERY_GAUNTLET_QUESTIONS.length ? 'Finish Recovery' : 'Next Question →'}</button>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  // ==================== 3. AI GHOST RIVAL ====================

  private startRivalMatch(mode: 'chrono' | 'term'): void {
    this.rivalMode = mode;
    const pool = RIVAL_QUESTIONS.filter((q) => q.mode === mode);
    this.rivalQuestions = pool.slice(0, 5);
    this.rivalActive = true;
    this.rivalFinished = false;
    this.rivalQIdx = 0;
    this.rivalPlayerScore = 0;
    this.rivalPlayerCorrect = 0;
    this.rivalGhostScore = 0;
    this.rivalGhostProgress = 0;
    this.rivalGhostTimer = 0;
    this.rivalElapsed = 0;
    this.rivalFeedback = null;
  }

  private renderRivalTab(body: HTMLElement): void {
    const rank = this.state.getRankInfo().current;
    const ghost = getCalibratedGhostProfile(rank.level);
    const { ghostRivalWins, ghostRivalMatches, ghostRivalBestScore } = this.state.save;

    body.innerHTML = `
      <div class="ps-card">
        <div class="ps-rival-banner">
          <div class="ps-rival-fighter">
            <span class="ps-fighter-ico">${rank.icon}</span>
            <div>
              <div class="ps-kicker">YOU • ${rank.title.toUpperCase()}</div>
              <div class="ps-fighter-name">${escapeHtml(this.state.save.profileName)}</div>
            </div>
          </div>
          <div class="ps-vs-badge">VS</div>
          <div class="ps-rival-fighter ghost">
            <span class="ps-fighter-ico">👻</span>
            <div>
              <div class="ps-kicker">CALIBRATED AI GHOST RIVAL</div>
              <div class="ps-fighter-name">${escapeHtml(ghost.name)} • <span class="ps-muted-sm">${escapeHtml(ghost.title)}</span></div>
            </div>
          </div>
        </div>

        ${
          !this.rivalActive && !this.rivalFinished
            ? `
          <div class="ps-rival-lobby">
            <p class="ps-subtext">
              Your AI Ghost Rival is calibrated slightly above <b>${rank.title}</b> (${ghost.targetSecPerQuestion.toFixed(1)}s/question pace, ${Math.round(ghost.accuracyRate * 100)}% accuracy).
              Beat the ghost in 5 rapid-fire questions to earn bonus XP and the <b>Ghost Outrunner</b> badge!
            </p>
            <div class="ps-stat-row">
              <span>Matches: <b>${ghostRivalMatches}</b></span>
              <span>Wins: <b>${ghostRivalWins}</b></span>
              <span>Best Score: <b>${ghostRivalBestScore} pts</b></span>
            </div>
            <div class="ps-rival-mode-btns">
              <button id="btn-rival-chrono" class="btn-primary-gold">⏱ Speed-Chronology Race (5Q)</button>
              <button id="btn-rival-term" class="btn-secondary-cyan">⚔ Term Battle Race (5Q)</button>
            </div>
          </div>
        `
            : this.rivalFinished
            ? `
          <div class="ps-rival-result ${this.rivalPlayerScore >= this.rivalGhostScore ? 'win' : 'lose'}">
            <h3>${this.rivalPlayerScore >= this.rivalGhostScore ? '🏆 Victory! You Outran the Ghost Rival!' : '👻 Ghost Rival Edged Ahead!'}</h3>
            <div class="ps-score-compare">
              <div class="ps-sc-col">
                <span>YOUR SCORE</span>
                <b>${this.rivalPlayerScore} pts</b>
                <small>${this.rivalPlayerCorrect}/${this.rivalQuestions.length} Correct</small>
              </div>
              <div class="ps-sc-col ghost">
                <span>${escapeHtml(ghost.name).toUpperCase()}</span>
                <b>${this.rivalGhostScore} pts</b>
                <small>Calibrated Lv.${Math.min(RANK_TIERS.length, rank.level + 1)}</small>
              </div>
            </div>
            <div class="ps-rival-mode-btns">
              <button id="btn-rival-chrono" class="btn-primary-gold btn-sm">Rematch Speed-Chronology</button>
              <button id="btn-rival-term" class="btn-secondary-cyan btn-sm">Switch to Term Battle</button>
            </div>
          </div>
        `
            : this.renderActiveRivalRaceHtml(ghost.name)
        }
      </div>
    `;

    body.querySelector('#btn-rival-chrono')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.startRivalMatch('chrono');
      this.onRenderRequest();
    });

    body.querySelector('#btn-rival-term')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.startRivalMatch('term');
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-rival-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.rivalFeedback) return;
        const idx = Number(btn.dataset.rivalOpt);
        const q = this.rivalQuestions[this.rivalQIdx];
        const correct = idx === q.correctIndex;
        if (correct) {
          this.rivalPlayerCorrect += 1;
          const speedBonus = Math.max(10, Math.round(60 - this.rivalElapsed * 1.5));
          this.rivalPlayerScore += 100 + speedBonus;
          this.audio.playCorrect(this.rivalPlayerCorrect);
        } else {
          this.audio.playWrong();
        }
        this.rivalFeedback = { chosen: idx, correct };
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-rival-next')?.addEventListener('click', () => {
      this.audio.playClick();
      if (this.rivalQIdx + 1 >= this.rivalQuestions.length) {
        // Finalize remaining ghost steps so comparison is fair
        const ghost = getCalibratedGhostProfile(this.state.getRankInfo().current.level);
        while (this.rivalGhostProgress < this.rivalQuestions.length) {
          this.rivalGhostProgress += 1;
          const hit = ((this.rivalGhostProgress * 29) % 100) / 100 < ghost.accuracyRate;
          if (hit) this.rivalGhostScore += 105;
        }
        this.rivalActive = false;
        this.rivalFinished = true;
        const won = this.rivalPlayerScore >= this.rivalGhostScore;
        const perfect = this.rivalPlayerCorrect === this.rivalQuestions.length;
        this.state.recordGhostRivalMatch(won, this.rivalPlayerScore, perfect);
      } else {
        this.rivalQIdx += 1;
        this.rivalFeedback = null;
      }
      this.onRenderRequest();
    });
  }

  private renderActiveRivalRaceHtml(ghostName: string): string {
    const q = this.rivalQuestions[this.rivalQIdx];
    const playerPct = Math.round(((this.rivalQIdx + (this.rivalFeedback ? 1 : 0)) / this.rivalQuestions.length) * 100);
    const ghostPct = Math.round((this.rivalGhostProgress / this.rivalQuestions.length) * 100);

    return `
      <div class="ps-race-bars">
        <div class="ps-race-row">
          <span>You (${this.rivalPlayerScore} pts)</span>
          <div class="ps-bar-track"><div class="ps-bar-fill player" style="width:${playerPct}%"></div></div>
        </div>
        <div class="ps-race-row">
          <span>${escapeHtml(ghostName)} (<span id="rival-ghost-score">${this.rivalGhostScore} pts (${this.rivalGhostProgress}/${this.rivalQuestions.length})</span>)</span>
          <div class="ps-bar-track"><div id="rival-ghost-bar" class="ps-bar-fill ghost" style="width:${ghostPct}%"></div></div>
        </div>
      </div>

      <div class="ps-kicker">${this.rivalMode === 'chrono' ? 'SPEED-CHRONOLOGY' : 'TERM BATTLE'} • QUESTION ${this.rivalQIdx + 1}/${this.rivalQuestions.length}</div>
      <div class="ps-question-text">${escapeHtml(q.prompt)}</div>
      <div class="ps-options-grid">
        ${q.options
          .map((opt, idx) => {
            const cls = this.rivalFeedback
              ? idx === q.correctIndex
                ? 'correct'
                : idx === this.rivalFeedback.chosen
                ? 'wrong'
                : ''
              : '';
            return `<button class="ps-opt-btn ${cls}" data-rival-opt="${idx}" ${this.rivalFeedback ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
          })
          .join('')}
      </div>
      ${
        this.rivalFeedback
          ? `
        <div class="ps-feedback-box ${this.rivalFeedback.correct ? 'ok' : 'err'}">
          <p>${escapeHtml(q.explanation)}</p>
          <button id="btn-rival-next" class="btn-primary-gold btn-sm">${this.rivalQIdx + 1 >= this.rivalQuestions.length ? 'See Race Results' : 'Next Question →'}</button>
        </div>
      `
          : ''
      }
    `;
  }

  // ==================== 4, 6, 8, 9. PROFILE, RANKS, BADGES, THEMES & GOAL ====================

  private renderProfileTab(body: HTMLElement): void {
    const rank = this.state.getRankInfo();
    const save = this.state.save;
    const goal = this.state.getGoalCountdownSummary();
    const currentCrest = PROFILE_CRESTS.find((c) => c.id === save.profileCrestId) ?? PROFILE_CRESTS[0];
    const unlockedRankTitles = RANK_TIERS.filter((r) => r.level <= rank.current.level).map((r) => r.title);

    body.innerHTML = `
      <div class="ps-profile-grid">
        <div class="ps-card ps-profile-card">
          <div class="ps-profile-hero">
            <div class="ps-crest-emblem" style="border-color:${currentCrest.color}">${currentCrest.icon}</div>
            <div class="ps-profile-meta">
              <div class="ps-kicker">RANK LV.${rank.current.level} • ${renderRuby(rank.current.jpTitle)}</div>
              <h3>${escapeHtml(save.profileName)}</h3>
              <div class="ps-equipped-title" style="color:${rank.current.badgeColor}">${rank.current.icon} ${escapeHtml(save.equippedTitle)}</div>
            </div>
          </div>

          <div class="ps-xp-block">
            <div class="ps-xp-row">
              <span>Total Historian XP: <b>${save.xp} XP</b></span>
              <span>${rank.next ? `Next: ${rank.next.title} (${rank.next.minXp} XP)` : 'MAX RANK ACHIEVED'}</span>
            </div>
            <div class="ps-bar-track"><div class="ps-bar-fill gold" style="width:${rank.progressPct}%"></div></div>
          </div>

          <div class="ps-profile-stats">
            <div><span>Mastery</span><b>${this.state.getOverallMasteryPercent()}%</b></div>
            <div><span>Streak</span><b>🔥 ${save.dailyStreak}d</b></div>
            <div><span>Relics</span><b>${save.museumUnlockedRelics.length}/${MUSEUM_RELICS.length}</b></div>
            <div><span>Badges</span><b>${save.unlockedBadges.length}/${ACHIEVEMENT_BADGES.length}</b></div>
            <div><span>Rival Wins</span><b>${save.ghostRivalWins}</b></div>
            <div><span>Focus Runs</span><b>${save.pomodoroCompletedSessions}</b></div>
          </div>

          <div class="ps-form-section">
            <div class="ps-kicker">CUSTOMIZE PROFILE CARD</div>
            <div class="ps-form-row">
              <input id="inp-prof-name" class="ps-input" type="text" maxlength="24" value="${escapeHtml(this.profileNameDraft)}" placeholder="Historian Name" />
              <select id="sel-prof-title" class="ps-input">
                ${unlockedRankTitles
                  .map((t) => `<option value="${escapeHtml(t)}" ${t === this.profileTitleDraft ? 'selected' : ''}>${escapeHtml(t)}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="ps-crest-picker">
              ${PROFILE_CRESTS.map((c) => {
                const isSelected = c.id === this.profileCrestDraft;
                return `<button class="ps-crest-btn ${isSelected ? 'active' : ''}" data-pick-crest="${c.id}" title="${escapeHtml(c.name)}">${c.icon}</button>`;
              }).join('')}
            </div>
            <button id="btn-save-profile" class="btn-primary-gold btn-sm">Save Profile Card</button>
          </div>
        </div>

        <div class="ps-card">
          <div class="ps-kicker">🎯 GOAL COUNTDOWN WIDGET</div>
          <h3>${escapeHtml(goal.examName)}</h3>
          <div class="ps-goal-highlight">
            <div class="ps-goal-days"><b>${goal.daysRemaining}</b><span>DAYS LEFT</span></div>
            <div class="ps-goal-pace">
              <div class="ps-xp-row">
                <span>Today’s Pace: <b>${goal.dailyXpEarned} / ${goal.dailyXpTarget} XP</b></span>
                <span>${goal.pacePct}%</span>
              </div>
              <div class="ps-bar-track"><div class="ps-bar-fill emerald" style="width:${goal.pacePct}%"></div></div>
              <p class="ps-encouragement">${escapeHtml(goal.encouragement)}</p>
            </div>
          </div>
          <div class="ps-form-row" style="margin-top:10px;">
            <input id="inp-goal-name" class="ps-input" type="text" maxlength="42" value="${escapeHtml(this.goalNameDraft)}" placeholder="Exam Name (e.g. Common Test Day)" />
            <input id="inp-goal-date" class="ps-input" type="date" value="${escapeHtml(this.goalDateDraft)}" />
            <input id="inp-goal-xp" class="ps-input" type="number" min="50" max="1000" step="25" value="${this.goalTargetDraft}" style="max-width:105px;" title="Daily XP Target" />
          </div>
          <button id="btn-save-goal" class="btn-secondary-cyan btn-sm" style="margin-top:8px;">Update Exam Countdown</button>

          <div class="ps-kicker" style="margin-top:16px;">🎨 TIMELINE VISUAL THEMES (LEVELING REWARDS)</div>
          <div class="ps-theme-grid">
            ${TIMELINE_THEMES.map((th) => {
              const unlocked = save.unlockedThemes.includes(th.id);
              const active = save.activeTheme === th.id;
              return `
                <div class="ps-theme-card ${active ? 'active' : ''} ${unlocked ? 'unlocked' : 'locked'}">
                  <div class="ps-theme-swatches">
                    ${th.swatches.map((hex) => `<span style="background:${hex}"></span>`).join('')}
                  </div>
                  <div class="ps-theme-name">${escapeHtml(th.name)}</div>
                  <div class="ps-theme-jp">${escapeHtml(th.jpName)}</div>
                  <p class="ps-theme-desc">${escapeHtml(th.subtitle)}</p>
                  ${
                    active
                      ? `<span class="ps-theme-active-tag">✓ ACTIVE</span>`
                      : unlocked
                      ? `<button class="btn-secondary-cyan btn-sm" data-activate-theme="${th.id}">Activate</button>`
                      : `<button class="btn-primary-gold btn-sm" data-unlock-theme="${th.id}">Unlock (${th.unlockShards} ◆ or Lv.${th.unlockRankLevel})</button>`
                  }
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="ps-card" style="margin-top:12px;">
        <div class="ps-card-head">
          <div>
            <div class="ps-kicker">CREATIVE MASTERY ACHIEVEMENTS</div>
            <h3>🏅 Achievement Badges (${save.unlockedBadges.length}/${ACHIEVEMENT_BADGES.length})</h3>
          </div>
          <span class="ps-hint-chip">Rank Path: Time Apprentice → Cross-Era Strategist → Grand Historian</span>
        </div>
        <div class="ps-badge-grid">
          ${ACHIEVEMENT_BADGES.map((b) => {
            const owned = save.unlockedBadges.includes(b.id);
            return `
              <div class="ps-badge-card ${owned ? 'owned' : 'locked'}">
                <div class="ps-badge-ico">${owned ? b.icon : '🔒'}</div>
                <div class="ps-badge-body">
                  <div class="ps-badge-title">${escapeHtml(b.title)} <span class="ps-muted-sm">${escapeHtml(b.jpTitle)}</span></div>
                  <p>${escapeHtml(b.description)}</p>
                  <div class="ps-badge-meta">${owned ? '✓ UNLOCKED' : `Reward: +${b.xpReward} XP • +${b.shardsReward} ◆`}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    body.querySelector<HTMLInputElement>('#inp-prof-name')?.addEventListener('input', (e) => {
      this.profileNameDraft = (e.target as HTMLInputElement).value;
    });
    body.querySelector<HTMLSelectElement>('#sel-prof-title')?.addEventListener('change', (e) => {
      this.profileTitleDraft = (e.target as HTMLSelectElement).value;
    });
    body.querySelectorAll<HTMLButtonElement>('[data-pick-crest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.profileCrestDraft = btn.dataset.pickCrest!;
        this.onRenderRequest();
      });
    });
    body.querySelector('#btn-save-profile')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.updateProfile(this.profileNameDraft, this.profileCrestDraft, this.profileTitleDraft);
      this.onRenderRequest();
    });

    body.querySelector<HTMLInputElement>('#inp-goal-name')?.addEventListener('input', (e) => {
      this.goalNameDraft = (e.target as HTMLInputElement).value;
    });
    body.querySelector<HTMLInputElement>('#inp-goal-date')?.addEventListener('change', (e) => {
      this.goalDateDraft = (e.target as HTMLInputElement).value;
    });
    body.querySelector<HTMLInputElement>('#inp-goal-xp')?.addEventListener('input', (e) => {
      this.goalTargetDraft = Number((e.target as HTMLInputElement).value) || 150;
    });
    body.querySelector('#btn-save-goal')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.updateGoalSettings(this.goalNameDraft, this.goalDateDraft, this.goalTargetDraft);
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-activate-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.state.setTimelineTheme(btn.dataset.activateTheme as TimelineThemeId);
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-unlock-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const th = btn.dataset.unlockTheme as TimelineThemeId;
        if (this.state.unlockThemeWithShards(th)) {
          this.audio.playEraUnlock();
          this.onRenderRequest();
        } else {
          this.audio.playWrong();
        }
      });
    });
  }

  // ==================== 5. POMODORO FOCUS SANCTUARY ====================

  private renderPomodoroTab(body: HTMLElement): void {
    const freePlaySec = this.state.getPomodoroFreePlayRemainingSec();
    const pct = Math.round(((25 * 60 - this.pomoRemainingSec) / (25 * 60)) * 100);
    const checklistLabels = [
      'Read 1 textbook chapter or review 15 SM-2 flashcards',
      'Trace 1 Japan–World Sync-Connection on the timeline',
      'Write down 3 key historical causality keywords',
    ];

    body.innerHTML = `
      <div class="ps-two-col">
        <div class="ps-card ps-pomo-card">
          <div class="ps-kicker">POMODORO FOCUS SANCTUARY • 25 MIN STUDY → 5 MIN FREE-PLAY</div>
          <h3>🕯️ Deep Study Timer</h3>
          <div class="ps-pomo-clock" id="pomo-clock-val">${this.getPomodoroFormatted()}</div>
          <div class="ps-bar-track" style="margin:10px 0;"><div class="ps-bar-fill cyan" style="width:${pct}%"></div></div>
          <div class="ps-pomo-controls">
            <button id="btn-pomo-toggle" class="btn-primary-gold">${this.pomoRunning ? '⏸ Pause Focus' : '▶ Start 25:00 Focus'}</button>
            <button id="btn-pomo-reset" class="btn-secondary-cyan btn-sm">↺ Reset</button>
            <button id="btn-pomo-preview" class="ps-mini-btn" title="Quickly complete session to preview 5-minute Free-Play unlock">⚡ Quick Preview Unlock</button>
          </div>
          <div class="ps-pomo-meta">Completed Focus Sessions: <b>${this.state.save.pomodoroCompletedSessions}</b> • Reward: <b>+150 XP & 5:00 Free-Play</b></div>
        </div>

        <div class="ps-card">
          <div class="ps-kicker">SANCTUARY STUDY RITUAL & FREE-PLAY REWARD</div>
          <h3>📚 Deep Study Checklist</h3>
          <div class="ps-checklist">
            ${checklistLabels
              .map(
                (lbl, idx) => `
              <label class="ps-check-item">
                <input type="checkbox" data-pomo-chk="${idx}" ${this.pomoChecklist[idx] ? 'checked' : ''} />
                <span>${escapeHtml(lbl)}</span>
              </label>
            `
              )
              .join('')}
          </div>

          <div class="ps-freeplay-box ${freePlaySec > 0 ? 'unlocked' : ''}">
            <div class="ps-kicker">${freePlaySec > 0 ? `✨ FREE-PLAY SANCTUARY UNLOCKED (${this.formatClock(freePlaySec)})` : '🔒 5-MINUTE FREE-PLAY REWARD'}</div>
            <p class="ps-subtext">
              ${
                freePlaySec > 0
                  ? 'You earned 5 minutes of relaxing historical exploration! Launch the Era Snapshot 2D Diorama or customize your Personal Chrono-Museum.'
                  : 'Complete a 25-minute deep focus block (or click Quick Preview Unlock) to earn 5 minutes of Free-Play in the Era Snapshot diorama or Chrono-Museum.'
              }
            </p>
            <div class="ps-rec-actions">
              <button id="btn-pomo-diorama" class="btn-primary-gold btn-sm">🏛️ Launch Era Snapshot Diorama</button>
              <button id="btn-pomo-museum" class="btn-secondary-cyan btn-sm">🏺 Customize Chrono-Museum</button>
            </div>
          </div>
        </div>
      </div>
    `;

    body.querySelector('#btn-pomo-toggle')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.pomoRunning = !this.pomoRunning;
      this.onRenderRequest();
    });

    body.querySelector('#btn-pomo-reset')?.addEventListener('click', () => {
      this.audio.playClick();
      this.pomoRunning = false;
      this.pomoRemainingSec = 25 * 60;
      this.onRenderRequest();
    });

    body.querySelector('#btn-pomo-preview')?.addEventListener('click', () => {
      this.audio.unlock();
      this.pomoRunning = false;
      this.pomoRemainingSec = 25 * 60;
      this.state.completePomodoroSession();
      this.audio.playEraUnlock();
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLInputElement>('[data-pomo-chk]').forEach((chk) => {
      chk.addEventListener('change', () => {
        this.pomoChecklist[Number(chk.dataset.pomoChk)] = chk.checked;
      });
    });

    body.querySelector('#btn-pomo-diorama')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setSnapshotSubMode('diorama');
    });

    body.querySelector('#btn-pomo-museum')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setMuseumSubMode('gallery');
    });
  }

  // ==================== 7. ASYNCHRONOUS CHALLENGE LINK GENERATOR ====================

  private generateRandomSeed(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'CN-';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    code += '-' + String(new Date().getFullYear()).slice(-2);
    return code;
  }

  private parseAndLoadSeed(raw: string): void {
    const trimmed = raw.trim();
    if (!trimmed) return;
    let decoded = trimmed;
    try {
      decoded = decodeURIComponent(trimmed);
    } catch {
      // Keep raw if malformed URI sequence
    }
    let extracted = decoded;
    const match = decoded.match(/duel=([A-Za-z0-9\-:]+)/);
    if (match) extracted = match[1];
    const [seedPart, scorePart] = extracted.split(':');
    this.duelSeed = seedPart.toUpperCase().slice(0, 20);
    const parsedScore = scorePart !== undefined ? Number(scorePart) : NaN;
    this.duelFriendScore = Number.isFinite(parsedScore) ? Math.max(0, Math.min(5, parsedScore)) : null;
  }

  private buildSeededDuelQuestions(seed: string): DuelQuestion[] {
    const rng = createSeededRng(`chrononexus-duel-${seed}`);
    const pool: DuelQuestion[] = [];

    for (const node of contentRegistry.getNodes()) {
      const q = node.question;
      pool.push({
        prompt: `${node.title} (${node.yearLabel}): ${q.promptHtml.replace(/<[^>]+>/g, '')}`,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanationHtml.replace(/<[^>]+>/g, ''),
        tag: node.track === 'japan' ? 'JAPAN HISTORY' : 'WORLD HISTORY',
      });
    }
    for (const rq of RIVAL_QUESTIONS) {
      pool.push({
        prompt: rq.prompt,
        options: rq.options,
        correctIndex: rq.correctIndex,
        explanation: rq.explanation,
        tag: rq.mode === 'chrono' ? 'CHRONOLOGY' : 'KEY TERM',
      });
    }

    // Deterministic Fisher-Yates shuffle
    const arr = [...pool];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.slice(0, 5);
  }

  private getShareableDuelUrl(): string {
    const base =
      typeof window !== 'undefined' && window.location
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://chrononexus.app/';
    const scoreSuffix = this.duelFinished ? `:${this.duelScore}` : '';
    return `${base}#duel=${encodeURIComponent(this.duelSeed + scoreSuffix)}`;
  }

  private renderChallengeTab(body: HTMLElement): void {
    const shareUrl = this.getShareableDuelUrl();
    const history = this.state.save.challengeHistory;

    body.innerHTML = `
      <div class="ps-two-col">
        <div class="ps-card">
          <div class="ps-kicker">ASYNCHRONOUS 5-QUESTION DUEL SEED GENERATOR</div>
          <h3>🔗 Shareable Challenge Link</h3>
          <p class="ps-subtext">Generate a deterministic 5-question cross-history duel seed. Share the link or seed code so classmates play the exact same 5 questions and compare scores!</p>

          <div class="ps-seed-box">
            <div class="ps-seed-code">${escapeHtml(this.duelSeed)}${this.duelFriendScore !== null ? ` <span class="ps-friend-tag">Friend Score: ${this.duelFriendScore}/5</span>` : ''}</div>
            <div class="ps-seed-url">${escapeHtml(shareUrl)}</div>
            <div class="ps-rec-actions">
              <button id="btn-gen-seed" class="btn-secondary-cyan btn-sm">🎲 New Seed</button>
              <button id="btn-copy-link" class="btn-secondary-cyan btn-sm">${this.duelCopiedNotice ? '✓ Copied!' : '📋 Copy Challenge Link'}</button>
              <button id="btn-play-duel" class="btn-primary-gold btn-sm">⚔️ Play 5-Question Duel</button>
            </div>
          </div>

          <div class="ps-form-section" style="margin-top:12px;">
            <div class="ps-kicker">LOAD A CLASSMATE’S SEED OR URL</div>
            <div class="ps-form-row">
              <input id="inp-duel-seed" class="ps-input" type="text" value="${escapeHtml(this.duelInputDraft)}" placeholder="Paste seed (e.g. CN-7X4K-26:4) or link..." />
              <button id="btn-load-seed" class="btn-secondary-cyan btn-sm">Load Seed</button>
            </div>
          </div>

          ${
            history.length > 0
              ? `
            <div class="ps-history-list">
              <div class="ps-kicker">RECENT DUEL RESULTS</div>
              ${history
                .slice(0, 4)
                .map(
                  (h) => `
                <div class="ps-hist-row">
                  <span><b>${escapeHtml(h.seed)}</b> • ${h.date}</span>
                  <span>Score: <b>${h.score}/${h.total}</b>${h.rivalScore !== undefined ? ` (vs Friend ${h.rivalScore}/${h.total})` : ''}</span>
                </div>
              `
                )
                .join('')}
            </div>
          `
              : ''
          }
        </div>

        <div class="ps-card">
          ${
            !this.duelActive && !this.duelFinished
              ? `
            <div class="ps-kicker">DUEL ARENA PREVIEW • SEED ${escapeHtml(this.duelSeed)}</div>
            <h3>Ready for 5-Question Seeded Duel</h3>
            <p class="ps-subtext">Every player who opens seed <b>${escapeHtml(this.duelSeed)}</b> receives the identical 5-question lineup spanning Japanese and World history. Click <b>Play 5-Question Duel</b> to set your benchmark score!</p>
          `
              : this.duelFinished
              ? `
            <div class="ps-kicker">DUEL COMPLETE • SEED ${escapeHtml(this.duelSeed)}</div>
            <h3>🏆 Score: ${this.duelScore} / 5</h3>
            ${
              this.duelFriendScore !== null
                ? `<div class="ps-solved-box">
                    <b>Head-to-Head Comparison:</b> You scored <b>${this.duelScore}/5</b> vs. Friend’s <b>${this.duelFriendScore}/5</b> — ${
                    this.duelScore > this.duelFriendScore
                      ? 'You won the duel! 🎉'
                      : this.duelScore === this.duelFriendScore
                      ? 'Dead heat! Share a new seed for a tiebreaker.'
                      : 'Close match! Try a fresh seed for a rematch.'
                  }
                  </div>`
                : `<p class="ps-subtext">Your benchmark score (${this.duelScore}/5) is now embedded in your Challenge Link! Copy it on the left to challenge a classmate.</p>`
            }
            <button id="btn-play-duel" class="btn-primary-gold btn-sm" style="margin-top:10px;">Replay Seed</button>
          `
              : this.renderActiveDuelHtml()
          }
        </div>
      </div>
    `;

    body.querySelector('#btn-gen-seed')?.addEventListener('click', () => {
      this.audio.playClick();
      this.duelSeed = this.generateRandomSeed();
      this.duelFriendScore = null;
      this.duelActive = false;
      this.duelFinished = false;
      this.duelCopiedNotice = false;
      this.onRenderRequest();
    });

    body.querySelector('#btn-copy-link')?.addEventListener('click', () => {
      this.audio.playClick();
      const url = this.getShareableDuelUrl();
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      this.duelCopiedNotice = true;
      this.state.unlockBadge('duel_architect');
      this.state.emit('toast', {
        text: `📋 Challenge Link copied! Seed: ${this.duelSeed}`,
        kind: 'cyan',
      });
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('#btn-play-duel').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.duelQuestions = this.buildSeededDuelQuestions(this.duelSeed);
        this.duelActive = true;
        this.duelFinished = false;
        this.duelIdx = 0;
        this.duelScore = 0;
        this.duelFeedback = null;
        this.onRenderRequest();
      });
    });

    body.querySelector<HTMLInputElement>('#inp-duel-seed')?.addEventListener('input', (e) => {
      this.duelInputDraft = (e.target as HTMLInputElement).value;
    });

    body.querySelector('#btn-load-seed')?.addEventListener('click', () => {
      this.audio.playClick();
      this.parseAndLoadSeed(this.duelInputDraft);
      this.duelInputDraft = '';
      this.duelActive = false;
      this.duelFinished = false;
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-duel-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.duelFeedback) return;
        const idx = Number(btn.dataset.duelOpt);
        const q = this.duelQuestions[this.duelIdx];
        const correct = idx === q.correctIndex;
        if (correct) {
          this.duelScore += 1;
          this.audio.playCorrect(this.duelScore);
        } else {
          this.audio.playWrong();
        }
        this.duelFeedback = { chosen: idx, correct };
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-duel-next')?.addEventListener('click', () => {
      this.audio.playClick();
      if (this.duelIdx + 1 >= this.duelQuestions.length) {
        this.duelActive = false;
        this.duelFinished = true;
        this.state.recordChallengeDuel({
          seed: this.duelSeed,
          score: this.duelScore,
          total: this.duelQuestions.length,
          rivalScore: this.duelFriendScore ?? undefined,
          date: getLocalDateKey(),
        });
      } else {
        this.duelIdx += 1;
        this.duelFeedback = null;
      }
      this.onRenderRequest();
    });
  }

  private renderActiveDuelHtml(): string {
    const q = this.duelQuestions[this.duelIdx];
    return `
      <div class="ps-kicker">SEED ${escapeHtml(this.duelSeed)} • ${q.tag} • Q${this.duelIdx + 1}/${this.duelQuestions.length} (Score: ${this.duelScore})</div>
      <div class="ps-question-text">${escapeHtml(q.prompt)}</div>
      <div class="ps-options-grid">
        ${q.options
          .map((opt, idx) => {
            const cls = this.duelFeedback
              ? idx === q.correctIndex
                ? 'correct'
                : idx === this.duelFeedback.chosen
                ? 'wrong'
                : ''
              : '';
            return `<button class="ps-opt-btn ${cls}" data-duel-opt="${idx}" ${this.duelFeedback ? 'disabled' : ''}>${escapeHtml(opt)}</button>`;
          })
          .join('')}
      </div>
      ${
        this.duelFeedback
          ? `
        <div class="ps-feedback-box ${this.duelFeedback.correct ? 'ok' : 'err'}">
          <p>${escapeHtml(q.explanation)}</p>
          <button id="btn-duel-next" class="btn-primary-gold btn-sm">${this.duelIdx + 1 >= this.duelQuestions.length ? 'Finish Duel' : 'Next Question →'}</button>
        </div>
      `
          : ''
      }
    `;
  }
}
