import { ChronoAudio } from './audio';
import {
  COOP_SCENARIOS,
  PERSPECTIVE_EVENTS,
  PRESENT_BRIDGES,
  RADIO_EPISODES,
} from './data/nexusFeaturesData';
import { GameStateManager } from './gameState';
import { ChronoGlobe } from './globe';
import { escapeHtml, renderRuby } from './textEngine';
import { TrackType } from './types';

export class NexusFeaturesController {
  private state: GameStateManager;
  private globe: ChronoGlobe;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;

  // 1. Multi-Perspective Lens state
  private lensEventIdx = 0;
  private lensViewpointIdx = 0;
  private lensVisitedVps: Record<string, string[]> = {};
  private lensQuizChoice: Record<string, number> = {};

  // 3. Present-to-Past Bridge state
  private bridgeTopicIdx = 0;
  private bridgeActiveStepIdx = 0;
  private bridgeTracing = false;
  private bridgeTraceTimer = 0;
  private bridgeQuizChoice: Record<string, number> = {};

  // 4. Chrono-Radio Commute state
  private radioEpIdx = 0;
  private radioPlaying = false;
  private radioCurrentSec = 0;
  private radioSpeed = 1.0;
  private radioLastSpokenTurn = -1;
  private radioShowTranscript = true;
  private radioQuizMode = false;
  private radioQuizIdx = 0;
  private radioQuizAnswers: Record<string, Record<number, number>> = {};
  private radioQuizFinished: Record<string, boolean> = {};

  // 5. Dual-Historian Co-op state
  private coopScenarioIdx = 0;
  private coopRole: TrackType = 'japan';
  private coopRoundIdx = 0;
  private coopSentClueId: Record<string, string> = {};
  private coopPickedResId: Record<string, string> = {};
  private coopSyncScore = 0;
  private coopPartnerMode: 'ai' | 'async' = 'ai';
  private coopAsyncPartnerScore: number | null = null;
  private coopSeed = '';
  private coopJoinInput = '';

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

    this.coopSeed = this.generateCoopSeed();

    this.state.on('mode', (mode: string) => {
      if (mode !== 'radio' && this.radioPlaying) {
        this.pauseRadio();
      }
      if (mode === 'lens') {
        this.syncLensGlobe();
      } else if (mode === 'bridge') {
        this.syncBridgeGlobe();
      } else if (mode === 'coop') {
        if (this.state.pendingCoopSeed) {
          this.applyCoopSeed(this.state.pendingCoopSeed);
          this.state.pendingCoopSeed = null;
        }
        this.syncCoopGlobe();
      } else if (mode !== 'exam' && mode !== 'causality') {
        this.globe.clearSpecialOverlays();
      }
    });

    this.state.on('commuteMode', (silent: boolean) => {
      if (silent) {
        this.cancelSpeech();
      }
    });
  }

  private cancelSpeech(): void {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Ignore speech synthesis errors in restricted contexts
    }
  }

  private speakText(text: string, pitch = 1.0, rate = 1.0): void {
    if (this.state.save.commuteMode || this.audio.isMuted()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.pitch = pitch;
      u.rate = Math.min(1.8, Math.max(0.7, rate));
      window.speechSynthesis.speak(u);
    } catch {
      // Graceful fallback to visual transcript
    }
  }

  public step(dt: number): void {
    // Bridge reverse-chronological animated trace
    if (this.state.mode === 'bridge' && this.bridgeTracing) {
      this.bridgeTraceTimer += dt;
      if (this.bridgeTraceTimer >= 1.15) {
        this.bridgeTraceTimer = 0;
        const topic = PRESENT_BRIDGES[this.bridgeTopicIdx] ?? PRESENT_BRIDGES[0];
        if (this.bridgeActiveStepIdx + 1 < topic.steps.length) {
          this.bridgeActiveStepIdx += 1;
          this.syncBridgeGlobe();
          this.onRenderRequest();
        } else {
          this.bridgeTracing = false;
          this.onRenderRequest();
        }
      }
    }

    // Chrono-Radio Commute playback loop
    if (this.state.mode === 'radio' && this.radioPlaying && !this.radioQuizMode) {
      const ep = RADIO_EPISODES[this.radioEpIdx] ?? RADIO_EPISODES[0];
      const prevTurn = this.getRadioTurnIndex(ep, this.radioCurrentSec);
      this.radioCurrentSec = Math.min(ep.totalDurationSec, this.radioCurrentSec + dt * this.radioSpeed);
      const nextTurn = this.getRadioTurnIndex(ep, this.radioCurrentSec);

      // Update live progress bar without full DOM churn every frame
      const fill = document.getElementById('cr-progress-fill');
      const timeLbl = document.getElementById('cr-time-cur');
      const rangeEl = document.getElementById('cr-scrub-range') as HTMLInputElement | null;
      if (fill) {
        fill.style.width = `${Math.round((this.radioCurrentSec / ep.totalDurationSec) * 100)}%`;
      }
      if (timeLbl) {
        timeLbl.textContent = this.fmtSec(this.radioCurrentSec);
      }
      if (rangeEl) {
        rangeEl.value = String(Math.floor(this.radioCurrentSec));
      }

      if (nextTurn !== prevTurn || this.radioLastSpokenTurn !== nextTurn) {
        this.radioLastSpokenTurn = nextTurn;
        const turn = ep.turns[nextTurn];
        if (turn) {
          this.speakText(turn.text, turn.speaker === 'ren' ? 0.92 : 1.18, this.radioSpeed * 1.05);
          if (this.state.save.commuteMode) {
            this.audio.playCardSnap();
          }
        }
        this.onRenderRequest();
      }

      if (this.radioCurrentSec >= ep.totalDurationSec) {
        this.radioPlaying = false;
        this.radioQuizMode = true;
        this.radioQuizIdx = 0;
        this.cancelSpeech();
        this.audio.playEraUnlock();
        this.onRenderRequest();
      }
    }
  }

  // ============================================================================
  // 1. MULTI-PERSPECTIVE LENS
  // ============================================================================

  private syncLensGlobe(): void {
    const ev = PERSPECTIVE_EVENTS[this.lensEventIdx] ?? PERSPECTIVE_EVENTS[0];
    const vp = ev.viewpoints[this.lensViewpointIdx] ?? ev.viewpoints[0];
    this.globe.setTreatyOverlay({
      focusLat: vp.mapFocus.lat,
      focusLon: vp.mapFocus.lon,
      focusDist: vp.mapFocus.dist,
      beacons: vp.mapLabels.map((m) => ({
        lat: m.lat,
        lon: m.lon,
        colorHex: m.colorHex,
        size: 0.09,
      })),
      arcs: vp.arcs,
    });
  }

  public renderLens(container: HTMLElement): void {
    const ev = PERSPECTIVE_EVENTS[this.lensEventIdx] ?? PERSPECTIVE_EVENTS[0];
    const vp = ev.viewpoints[this.lensViewpointIdx] ?? ev.viewpoints[0];
    const visited = this.lensVisitedVps[ev.id] ?? [ev.viewpoints[0].id];
    if (!this.lensVisitedVps[ev.id]) {
      this.lensVisitedVps[ev.id] = visited;
    }
    const chosen = this.lensQuizChoice[ev.id];
    const answered = chosen !== undefined;
    const isCleared = this.state.save.clearedLensIds.includes(ev.id);

    container.innerHTML = `
      <div class="panel-header nx-header">
        <div>
          <div class="panel-kicker">MULTI-PERSPECTIVE LENS • HISTORICAL EMPATHY TRAINER</div>
          <h2 class="panel-title">🔭 ${ev.title}</h2>
        </div>
        <div class="ea-header-meta">
          <span class="ea-cleared-pill">✓ ${this.state.save.clearedLensIds.length}/${PERSPECTIVE_EVENTS.length} Events</span>
          <button id="btn-nx-close" class="close-btn" title="Return to Globe">✕</button>
        </div>
      </div>

      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${PERSPECTIVE_EVENTS.map(
            (item, idx) => `
            <button class="ea-case-pill ${idx === this.lensEventIdx ? 'active' : ''}" data-lens-ev="${idx}">
              🔭 ${item.year} • ${item.title.split('&')[0].trim()}
            </button>
          `
          ).join('')}
        </div>
        <span class="ea-year-chip">${ev.yearLabel}</span>
      </div>

      <div class="panel-scroll nx-body">
        <div class="ea-doc-title-row">
          <span class="ea-type-badge">${ev.eraTag}</span>
          <span class="ea-jp-sub">${renderRuby(ev.jpTitle)}</span>
          ${isCleared ? '<span class="nx-done-tag">✓ EMPATHY MASTERED</span>' : ''}
        </div>
        <p class="ea-context-p">${ev.summaryHtml}</p>

        <div class="box-label" style="margin-top:8px;">TOGGLE HISTORICAL VIEWPOINT (${visited.length}/${ev.viewpoints.length} INSPECTED — UPDATES QUOTE, 3D GLOBE LABELS & OBJECTIVES)</div>
        <div class="nx-vp-tabs">
          ${ev.viewpoints
            .map((v, idx) => {
              const active = idx === this.lensViewpointIdx;
              const seen = visited.includes(v.id);
              return `
                <button class="nx-vp-btn ${active ? 'active' : ''}" data-lens-vp="${idx}" style="--vp-col:${v.factionColor};">
                  <span class="nx-vp-ico">${v.icon}</span>
                  <span class="nx-vp-txt">
                    <b>${escapeHtml(v.name)}</b>
                    <small>${renderRuby(v.jpName)}</small>
                  </span>
                  ${seen ? '<span class="nx-vp-seen">✓</span>' : ''}
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="nx-lens-stage" style="--vp-col:${vp.factionColor};">
          <div class="nx-lens-quote-card">
            <div class="nx-lens-role">${vp.icon} ${vp.roleBadge} • PRIMARY SOURCE VOICE</div>
            <blockquote class="nx-quote-body">${vp.quoteHtml}</blockquote>
            <div class="nx-quote-src">— ${escapeHtml(vp.quoteSource)}</div>
          </div>

          <div class="nx-lens-grid">
            <div class="nx-lens-col">
              <div class="box-label">STRATEGIC OBJECTIVES</div>
              <ul class="nx-obj-list">
                ${vp.strategicObjectives.map((obj) => `<li>${obj}</li>`).join('')}
              </ul>
              <div class="nx-blindspot">
                <b>⚠ Historical Blind Spot:</b> ${vp.blindSpotHtml}
              </div>
            </div>

            <div class="nx-lens-col">
              <div class="box-label">LIVE 3D GLOBE MAP LABELS (${vp.name.split('(')[0].trim().toUpperCase()})</div>
              <div class="nx-map-labels">
                ${vp.mapLabels
                  .map(
                    (ml) => `
                  <button class="nx-map-lbl-chip" data-lens-focus="${ml.lat},${ml.lon}">
                    <span class="nx-dot" style="background:#${ml.colorHex.toString(16).padStart(6, '0')};"></span>
                    <div>
                      <div class="nx-ml-reg">${escapeHtml(ml.region)} <small>${renderRuby(ml.jpLabel)}</small></div>
                      <div class="nx-ml-desc">${escapeHtml(ml.label)}</div>
                    </div>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>

        <div class="quiz-box ea-quiz-box" style="margin-top:12px;">
          <div class="box-label">MULTI-ANGLE EMPATHY CHECK (+${ev.comprehension.shardsReward} SHARDS)</div>
          <div class="quiz-prompt">${ev.comprehension.promptHtml}</div>
          <div class="quiz-options">
            ${ev.comprehension.options
              .map((opt, idx) => {
                let cls = 'quiz-opt';
                if (answered) {
                  if (idx === ev.comprehension.correctIndex) cls += ' opt-correct';
                  else if (idx === chosen) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-lens-opt="${idx}">${escapeHtml(opt)}</button>`;
              })
              .join('')}
          </div>
          ${
            answered
              ? `<div class="quiz-explain ${chosen === ev.comprehension.correctIndex ? 'exp-ok' : 'exp-err'}">
                  <b>${chosen === ev.comprehension.correctIndex ? '✓ Multi-Perspective Synthesis!' : '✕ Re-check the Viewpoints:'}</b> ${ev.comprehension.explanationHtml}
                </div>`
              : ''
          }
        </div>
      </div>
    `;

    container.querySelector('#btn-nx-close')?.addEventListener('click', () => {
      this.audio.playClick();
      this.globe.clearSpecialOverlays();
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-lens-ev]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.lensEventIdx = Number(btn.dataset.lensEv);
        this.lensViewpointIdx = 0;
        const nextEv = PERSPECTIVE_EVENTS[this.lensEventIdx];
        if (nextEv && !this.lensVisitedVps[nextEv.id]) {
          this.lensVisitedVps[nextEv.id] = [nextEv.viewpoints[0].id];
        }
        this.syncLensGlobe();
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-lens-vp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.lensViewpointIdx = Number(btn.dataset.lensVp);
        const curVp = ev.viewpoints[this.lensViewpointIdx];
        const prev = this.lensVisitedVps[ev.id] ?? [];
        if (curVp && !prev.includes(curVp.id)) {
          this.lensVisitedVps[ev.id] = [...prev, curVp.id];
        }
        this.syncLensGlobe();
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-lens-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [lat, lon] = (btn.dataset.lensFocus ?? '35,139').split(',').map(Number);
        this.audio.playClick();
        this.globe.focusLatLon(lat, lon, 4.3);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-lens-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.lensQuizChoice[ev.id] !== undefined) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.lensOpt);
        this.lensQuizChoice[ev.id] = idx;
        if (idx === ev.comprehension.correctIndex) {
          this.state.awardNexusFeatureReward(
            'lens',
            ev.id,
            ev.comprehension.shardsReward,
            65,
            `🔭 Perspective Lens Cleared: ${ev.title.split('&')[0].trim()}`
          );
        } else {
          this.audio.playWrong();
        }
        this.onRenderRequest();
      });
    });
  }

  // ============================================================================
  // 3. PRESENT-TO-PAST BRIDGE
  // ============================================================================

  private syncBridgeGlobe(): void {
    const topic = PRESENT_BRIDGES[this.bridgeTopicIdx] ?? PRESENT_BRIDGES[0];
    const activeSlice = topic.steps.slice(0, this.bridgeActiveStepIdx + 1);
    const waypoints = activeSlice.map((st) => ({
      lat: st.lat,
      lon: st.lon,
      colorHex: st.track === 'modern' ? 0x2ce69b : st.track === 'japan' ? 0xf3e5ab : 0x00f0ff,
      label: st.title,
    }));
    this.globe.triggerDominoChain(waypoints);
  }

  public renderBridge(container: HTMLElement): void {
    const topic = PRESENT_BRIDGES[this.bridgeTopicIdx] ?? PRESENT_BRIDGES[0];
    const activeStep = topic.steps[this.bridgeActiveStepIdx] ?? topic.steps[0];
    const chosen = this.bridgeQuizChoice[topic.id];
    const answered = chosen !== undefined;

    container.innerHTML = `
      <div class="panel-header nx-header">
        <div>
          <div class="panel-kicker">PRESENT-TO-PAST BRIDGE • REVERSE-CHRONOLOGICAL DISCOVERY</div>
          <h2 class="panel-title">🌉 ${topic.title}</h2>
        </div>
        <div class="ea-header-meta">
          <span class="ea-cleared-pill">✓ ${this.state.save.clearedBridgeIds.length}/${PRESENT_BRIDGES.length} Traced</span>
          <button id="btn-nx-close" class="close-btn" title="Return to Globe">✕</button>
        </div>
      </div>

      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${PRESENT_BRIDGES.map(
            (t, idx) => `
            <button class="ea-case-pill ${idx === this.bridgeTopicIdx ? 'active' : ''}" data-br-topic="${idx}">
              ${t.icon} ${t.title.split('&')[0].trim()}
            </button>
          `
          ).join('')}
        </div>
        <button id="btn-br-trace" class="btn-secondary-cyan btn-sm">
          ${this.bridgeTracing ? '⏸ Tracing Backward...' : '⏪ Trace Path Backward on 3D Globe'}
        </button>
      </div>

      <div class="panel-scroll nx-body">
        <div class="ea-doc-title-row">
          <span class="ea-type-badge" style="color:${topic.accentColor};">MODERN → PAST LINEAGE</span>
          <span class="ea-jp-sub">${renderRuby(topic.jpTitle)}</span>
        </div>
        <p class="ea-context-p">${topic.modernHookHtml}</p>

        <div class="nx-bridge-chain">
          ${topic.steps
            .map((st, idx) => {
              const isActive = idx === this.bridgeActiveStepIdx;
              const isLit = idx <= this.bridgeActiveStepIdx;
              const trackCls =
                st.track === 'modern'
                  ? 'br-modern'
                  : st.track === 'japan'
                    ? 'br-japan'
                    : 'br-world';
              return `
                <button class="nx-bridge-node ${trackCls} ${isActive ? 'active' : ''} ${isLit ? 'lit' : ''}" data-br-step="${idx}">
                  <div class="nx-br-top">
                    <span class="nx-br-badge">${st.takeawayTag}</span>
                    <span class="nx-br-yr">${st.yearLabel}</span>
                  </div>
                  <div class="nx-br-title">${escapeHtml(st.title)}</div>
                  <div class="nx-br-jp">${renderRuby(st.jpTerm)} • ${escapeHtml(st.location)}</div>
                </button>
                ${idx < topic.steps.length - 1 ? '<div class="nx-br-arrow">↓ shaped by</div>' : ''}
              `;
            })
            .join('')}
        </div>

        <div class="nx-bridge-detail">
          <div class="nx-br-detail-head">
            <div>
              <div class="box-label">STEP ${this.bridgeActiveStepIdx + 1}/${topic.steps.length} • ${activeStep.yearLabel} (${activeStep.location})</div>
              <h3>${escapeHtml(activeStep.title)} <span class="ea-jp-sub">${renderRuby(activeStep.jpTerm)}</span></h3>
            </div>
            ${
              activeStep.linkedNodeId
                ? `<button class="mini-gold-btn" data-br-jump="${activeStep.linkedNodeId}">🌐 Inspect Timeline Node</button>`
                : ''
            }
          </div>
          <p class="narrative-p">${activeStep.mechanismHtml}</p>
        </div>

        <div class="quiz-box ea-quiz-box" style="margin-top:12px;">
          <div class="box-label">REVERSE-CAUSALITY CHECK (+${topic.synthesisQuestion.shardsReward} SHARDS)</div>
          <div class="quiz-prompt">${topic.synthesisQuestion.promptHtml}</div>
          <div class="quiz-options">
            ${topic.synthesisQuestion.options
              .map((opt, idx) => {
                let cls = 'quiz-opt';
                if (answered) {
                  if (idx === topic.synthesisQuestion.correctIndex) cls += ' opt-correct';
                  else if (idx === chosen) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-br-opt="${idx}">${escapeHtml(opt)}</button>`;
              })
              .join('')}
          </div>
          ${
            answered
              ? `<div class="quiz-explain ${chosen === topic.synthesisQuestion.correctIndex ? 'exp-ok' : 'exp-err'}">
                  <b>${chosen === topic.synthesisQuestion.correctIndex ? '✓ Bridge Connected!' : '✕ Review the Reverse Path:'}</b> ${topic.synthesisQuestion.explanationHtml}
                </div>`
              : ''
          }
        </div>
      </div>
    `;

    container.querySelector('#btn-nx-close')?.addEventListener('click', () => {
      this.audio.playClick();
      this.bridgeTracing = false;
      this.globe.clearSpecialOverlays();
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-br-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.bridgeTopicIdx = Number(btn.dataset.brTopic);
        this.bridgeActiveStepIdx = 0;
        this.bridgeTracing = false;
        this.syncBridgeGlobe();
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-br-trace')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playTimeJump();
      this.bridgeActiveStepIdx = 0;
      this.bridgeTracing = !this.bridgeTracing;
      this.bridgeTraceTimer = 0;
      this.syncBridgeGlobe();
      this.onRenderRequest();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-br-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.bridgeTracing = false;
        this.bridgeActiveStepIdx = Number(btn.dataset.brStep);
        this.syncBridgeGlobe();
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-br-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = btn.dataset.brJump!;
        this.audio.playTimeJump();
        this.bridgeTracing = false;
        this.globe.clearSpecialOverlays();
        this.state.selectNode(nid, true);
        this.state.setMode('campaign');
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-br-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.bridgeQuizChoice[topic.id] !== undefined) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.brOpt);
        this.bridgeQuizChoice[topic.id] = idx;
        if (idx === topic.synthesisQuestion.correctIndex) {
          this.state.awardNexusFeatureReward(
            'bridge',
            topic.id,
            topic.synthesisQuestion.shardsReward,
            60,
            `🌉 Bridge Mastered: ${topic.title.split('&')[0].trim()}`
          );
        } else {
          this.audio.playWrong();
        }
        this.onRenderRequest();
      });
    });
  }

  // ============================================================================
  // 4. CHRONO-RADIO COMMUTE (2-HOST MINI-PODCAST + 3Q AUDIO QUIZ)
  // ============================================================================

  private getRadioTurnIndex(ep: (typeof RADIO_EPISODES)[number], sec: number): number {
    let acc = 0;
    for (let i = 0; i < ep.turns.length; i++) {
      acc += ep.turns[i].durationSec;
      if (sec < acc) return i;
    }
    return ep.turns.length - 1;
  }

  private fmtSec(sec: number): string {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  private playRadio(): void {
    const ep = RADIO_EPISODES[this.radioEpIdx] ?? RADIO_EPISODES[0];
    if (this.radioCurrentSec >= ep.totalDurationSec) {
      this.radioCurrentSec = 0;
    }
    this.radioPlaying = true;
    this.radioQuizMode = false;
    const tIdx = this.getRadioTurnIndex(ep, this.radioCurrentSec);
    this.radioLastSpokenTurn = tIdx;
    const turn = ep.turns[tIdx];
    if (turn) {
      this.speakText(turn.text, turn.speaker === 'ren' ? 0.92 : 1.18, this.radioSpeed * 1.05);
    }
  }

  private pauseRadio(): void {
    this.radioPlaying = false;
    this.cancelSpeech();
  }

  public renderRadio(container: HTMLElement): void {
    const ep = RADIO_EPISODES[this.radioEpIdx] ?? RADIO_EPISODES[0];
    const turnIdx = this.getRadioTurnIndex(ep, this.radioCurrentSec);
    const activeTurn = ep.turns[turnIdx] ?? ep.turns[0];
    const pct = Math.min(100, Math.round((this.radioCurrentSec / ep.totalDurationSec) * 100));
    const isSilent = this.state.save.commuteMode;
    const epAns = this.radioQuizAnswers[ep.id] ?? {};
    const epDone = Boolean(this.radioQuizFinished[ep.id]);

    container.innerHTML = `
      <div class="panel-header nx-header">
        <div>
          <div class="panel-kicker">CHRONO-RADIO COMMUTE • 2-HOST AUDIO-FIRST PODCAST</div>
          <h2 class="panel-title">📻 ${ep.title}</h2>
        </div>
        <div class="ea-header-meta">
          <span class="ea-cleared-pill">✓ ${this.state.save.clearedRadioIds.length}/${RADIO_EPISODES.length} Episodes</span>
          <button id="btn-nx-close" class="close-btn" title="Return to Globe">✕</button>
        </div>
      </div>

      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${RADIO_EPISODES.map(
            (e, idx) => `
            <button class="ea-case-pill ${idx === this.radioEpIdx ? 'active' : ''}" data-rad-ep="${idx}">
              📻 ${e.year} (${this.fmtSec(e.totalDurationSec)})
            </button>
          `
          ).join('')}
        </div>
        <button id="btn-rad-toggle-quiz" class="btn-secondary-cyan btn-sm">
          ${this.radioQuizMode ? '◀ Back to Podcast' : '🎧 Jump to 3Q Audio Quiz →'}
        </button>
      </div>

      <div class="panel-scroll nx-body">
        <div class="nx-radio-hero">
          <div class="nx-radio-sync-strip">
            <span class="nx-r-chip gold">🇯🇵 ${escapeHtml(ep.jpEventLabel)}</span>
            <span class="nx-r-link">⇄ ${ep.yearLabel}</span>
            <span class="nx-r-chip cyan">🌐 ${escapeHtml(ep.worldEventLabel)}</span>
          </div>
          <div class="ea-jp-sub" style="margin-top:4px;">${renderRuby(ep.jpTitle)}</div>
          <p class="ea-context-p" style="margin:6px 0 0;">${escapeHtml(ep.subtitle)}</p>
          ${
            isSilent
              ? '<div class="nx-silent-banner">🚆 Silent / Commute Mode Active — Audio muted; synced visual captions running automatically.</div>'
              : ''
          }
        </div>

        <!-- Lock-Screen-Friendly Playback Bar -->
        <div class="nx-lockbar" role="region" aria-label="Chrono-Radio Lock-Screen Playback Controls">
          <div class="nx-lock-top">
            <div class="nx-host-badge ${activeTurn.speaker === 'ren' ? 'host-ren' : 'host-mika'}">
              ${activeTurn.speaker === 'ren' ? '🎙️ Prof. Ren (World)' : '🎧 Mika (Japan)'}
              ${this.radioPlaying ? '<span class="nx-wave"><span></span><span></span><span></span></span>' : ''}
            </div>
            <span class="nx-lock-tag">${activeTurn.factTag ?? ep.yearLabel}</span>
          </div>

          <div class="nx-scrub-wrap">
            <span id="cr-time-cur" class="nx-time-mono">${this.fmtSec(this.radioCurrentSec)}</span>
            <div class="nx-scrub-track">
              <div id="cr-progress-fill" class="nx-scrub-fill" style="width:${pct}%"></div>
              <input id="cr-scrub-range" type="range" min="0" max="${ep.totalDurationSec}" value="${Math.floor(this.radioCurrentSec)}" aria-label="Scrub Episode" />
            </div>
            <span class="nx-time-mono">${this.fmtSec(ep.totalDurationSec)}</span>
          </div>

          <div class="nx-lock-controls">
            <button id="btn-rad-back10" class="nx-lock-btn" title="Rewind 10s">⏪ 10s</button>
            <button id="btn-rad-play" class="nx-lock-play" title="Play or Pause">
              ${this.radioPlaying ? '⏸ PAUSE' : '▶ PLAY'}
            </button>
            <button id="btn-rad-fwd10" class="nx-lock-btn" title="Forward 10s">10s ⏩</button>
            <button id="btn-rad-speed" class="nx-lock-btn" title="Cycle Speed">${this.radioSpeed.toFixed(2).replace(/\.00$/, '')}x</button>
            <button id="btn-rad-caption" class="nx-lock-btn ${this.radioShowTranscript || isSilent ? 'active' : ''}" title="Toggle Transcript">CC</button>
          </div>
        </div>

        ${
          !this.radioQuizMode
            ? `
          ${
            this.radioShowTranscript || isSilent
              ? `
            <div class="nx-transcript-list">
              ${ep.turns
                .map(
                  (t, i) => `
                <button class="nx-turn-card ${i === turnIdx ? 'active' : ''} ${t.speaker === 'ren' ? 'spk-ren' : 'spk-mika'}" data-rad-turn="${i}">
                  <div class="nx-turn-head">
                    <b>${t.speaker === 'ren' ? '🎙️ Prof. Ren' : '🎧 Mika'}</b>
                    ${t.jpHighlight ? `<span class="nx-turn-jp">${renderRuby(t.jpHighlight)}</span>` : ''}
                    <span class="nx-turn-sec">${t.durationSec}s</span>
                  </div>
                  <p>${escapeHtml(t.text)}</p>
                </button>
              `
                )
                .join('')}
            </div>
          `
              : `
            <div class="nx-audio-only-card">
              <div class="nx-ao-icon">🎧</div>
              <h4>Eyes-Free Commute Listening</h4>
              <p>Transcript hidden for true audio-only practice. Tap <b>CC</b> anytime to reveal captions.</p>
            </div>
          `
          }
        `
            : this.renderRadioQuizHtml(ep, epAns, epDone)
        }
      </div>
    `;

    container.querySelector('#btn-nx-close')?.addEventListener('click', () => {
      this.pauseRadio();
      this.audio.playClick();
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-rad-ep]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.pauseRadio();
        this.audio.playCardSnap();
        this.radioEpIdx = Number(btn.dataset.radEp);
        this.radioCurrentSec = 0;
        this.radioLastSpokenTurn = -1;
        this.radioQuizMode = false;
        this.radioQuizIdx = 0;
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-rad-toggle-quiz')?.addEventListener('click', () => {
      this.pauseRadio();
      this.audio.playClick();
      this.radioQuizMode = !this.radioQuizMode;
      this.radioQuizIdx = 0;
      if (this.radioQuizMode && !isSilent) {
        const q = ep.quiz[0];
        if (q) this.speakText(`Question 1. ${q.prompt}`, 1.0, this.radioSpeed);
      }
      this.onRenderRequest();
    });

    container.querySelector('#btn-rad-play')?.addEventListener('click', () => {
      this.audio.unlock();
      if (this.radioPlaying) {
        this.pauseRadio();
      } else {
        this.playRadio();
      }
      this.onRenderRequest();
    });

    container.querySelector('#btn-rad-back10')?.addEventListener('click', () => {
      this.radioCurrentSec = Math.max(0, this.radioCurrentSec - 10);
      this.radioLastSpokenTurn = -1;
      if (this.radioPlaying) this.playRadio();
      this.onRenderRequest();
    });

    container.querySelector('#btn-rad-fwd10')?.addEventListener('click', () => {
      this.radioCurrentSec = Math.min(ep.totalDurationSec, this.radioCurrentSec + 10);
      this.radioLastSpokenTurn = -1;
      if (this.radioPlaying) this.playRadio();
      this.onRenderRequest();
    });

    container.querySelector('#btn-rad-speed')?.addEventListener('click', () => {
      const speeds = [0.75, 1.0, 1.25, 1.5];
      const next = speeds[(speeds.indexOf(this.radioSpeed) + 1) % speeds.length];
      this.radioSpeed = next;
      this.audio.playClick();
      this.onRenderRequest();
    });

    container.querySelector('#btn-rad-caption')?.addEventListener('click', () => {
      this.radioShowTranscript = !this.radioShowTranscript;
      this.audio.playClick();
      this.onRenderRequest();
    });

    container.querySelector<HTMLInputElement>('#cr-scrub-range')?.addEventListener('input', (e) => {
      const val = Number((e.target as HTMLInputElement).value);
      this.radioCurrentSec = val;
      this.radioLastSpokenTurn = -1;
      if (this.radioPlaying) this.playRadio();
      this.onRenderRequest();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-rad-turn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.radTurn);
        let acc = 0;
        for (let i = 0; i < idx; i++) acc += ep.turns[i].durationSec;
        this.radioCurrentSec = acc;
        this.radioLastSpokenTurn = -1;
        this.playRadio();
        this.onRenderRequest();
      });
    });

    // Audio Quiz events
    container.querySelector('#btn-rad-speak-q')?.addEventListener('click', () => {
      const q = ep.quiz[this.radioQuizIdx];
      if (q) {
        this.speakText(
          `Question ${this.radioQuizIdx + 1}. ${q.prompt}. Option A: ${q.options[0]}. Option B: ${q.options[1]}. Option C: ${q.options[2]}.`,
          1.0,
          this.radioSpeed
        );
      }
    });

    container.querySelectorAll<HTMLButtonElement>('[data-rad-qopt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const curMap = this.radioQuizAnswers[ep.id] ?? {};
        if (curMap[this.radioQuizIdx] !== undefined) return;
        this.audio.unlock();
        const picked = Number(btn.dataset.radQopt);
        this.radioQuizAnswers[ep.id] = { ...curMap, [this.radioQuizIdx]: picked };
        const q = ep.quiz[this.radioQuizIdx];
        if (picked === q.correctIndex) {
          this.audio.playCorrect(this.radioQuizIdx + 1);
        } else {
          this.audio.playWrong();
        }
        // Check if all 3 answered
        const updated = this.radioQuizAnswers[ep.id];
        if (Object.keys(updated).length >= ep.quiz.length && !this.radioQuizFinished[ep.id]) {
          this.radioQuizFinished[ep.id] = true;
          const right = ep.quiz.filter((qq, i) => updated[i] === qq.correctIndex).length;
          if (right >= 2) {
            this.state.awardNexusFeatureReward(
              'radio',
              ep.id,
              ep.shardsReward,
              65,
              `📻 Chrono-Radio Quiz (${right}/3): ${ep.yearLabel}`
            );
          }
        }
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-rad-next-q')?.addEventListener('click', () => {
      this.audio.playClick();
      this.radioQuizIdx = Math.min(ep.quiz.length - 1, this.radioQuizIdx + 1);
      const q = ep.quiz[this.radioQuizIdx];
      if (q && !isSilent) {
        this.speakText(`Question ${this.radioQuizIdx + 1}. ${q.prompt}`, 1.0, this.radioSpeed);
      }
      this.onRenderRequest();
    });
  }

  private renderRadioQuizHtml(
    ep: (typeof RADIO_EPISODES)[number],
    epAns: Record<number, number>,
    epDone: boolean
  ): string {
    const q = ep.quiz[this.radioQuizIdx] ?? ep.quiz[0];
    const picked = epAns[this.radioQuizIdx];
    const answered = picked !== undefined;
    const rightCount = ep.quiz.filter((qq, i) => epAns[i] === qq.correctIndex).length;

    return `
      <div class="quiz-box ea-quiz-box nx-radio-quiz">
        <div class="nx-rq-top">
          <div class="box-label">🎧 3-QUESTION AUDIO COMMUTE QUIZ • Q${this.radioQuizIdx + 1}/${ep.quiz.length}</div>
          <button id="btn-rad-speak-q" class="mini-cyan-btn">🔊 Read Question Aloud</button>
        </div>
        <div class="quiz-prompt">${escapeHtml(q.prompt)}</div>
        <div class="quiz-options">
          ${q.options
            .map((opt, idx) => {
              let cls = 'quiz-opt';
              if (answered) {
                if (idx === q.correctIndex) cls += ' opt-correct';
                else if (idx === picked) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-rad-qopt="${idx}"><b>${String.fromCharCode(65 + idx)}.</b> ${escapeHtml(opt)}</button>`;
            })
            .join('')}
        </div>
        ${
          answered
            ? `
          <div class="quiz-explain ${picked === q.correctIndex ? 'exp-ok' : 'exp-err'}">
            <b>${picked === q.correctIndex ? '✓ Sharp Ears!' : '✕ Audio Recap:'}</b> ${escapeHtml(q.explanation)}
          </div>
          <div class="forge-next-row" style="margin-top:8px;">
            ${
              this.radioQuizIdx + 1 < ep.quiz.length
                ? `<button id="btn-rad-next-q" class="btn-primary-gold btn-sm">Next Question (${this.radioQuizIdx + 2}/3) →</button>`
                : `<span class="nx-done-tag">✓ Audio Quiz Complete: ${rightCount}/3 Correct${epDone ? '' : ''}</span>`
            }
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  // ============================================================================
  // 5. DUAL-HISTORIAN CO-OP (AI PARTNER + ASYNC SHAREABLE LINK)
  // ============================================================================

  private generateCoopSeed(): string {
    const sc = COOP_SCENARIOS[this.coopScenarioIdx] ?? COOP_SCENARIOS[0];
    const rand = Math.floor(1000 + Math.random() * 8999);
    const partnerRole = this.coopRole === 'japan' ? 'world' : 'japan';
    return `${sc.seedPrefix}-${partnerRole.toUpperCase()}-${rand}-${this.coopSyncScore}`;
  }

  private applyCoopSeed(raw: string): boolean {
    const cleaned = raw.trim().replace(/^.*coop=/i, '');
    const parts = cleaned.split('-');
    if (parts.length < 3) return false;
    const prefix = parts[0].toUpperCase();
    const scIdx = COOP_SCENARIOS.findIndex((s) => s.seedPrefix === prefix);
    if (scIdx < 0) return false;
    const roleToken = parts[1].toLowerCase();
    this.coopScenarioIdx = scIdx;
    this.coopRole = roleToken === 'world' ? 'world' : 'japan';
    this.coopPartnerMode = 'async';
    this.coopAsyncPartnerScore = Number.isFinite(Number(parts[3])) ? Number(parts[3]) : 85;
    this.coopRoundIdx = 0;
    this.coopSentClueId = {};
    this.coopPickedResId = {};
    this.coopSyncScore = 0;
    this.coopSeed = cleaned;
    this.syncCoopGlobe();
    this.state.emit('toast', {
      text: `🤝 Joined Async Co-op Crisis as ${this.coopRole === 'japan' ? 'Japan' : 'World'} Historian!`,
      kind: 'cyan',
    });
    return true;
  }

  private syncCoopGlobe(): void {
    const sc = COOP_SCENARIOS[this.coopScenarioIdx] ?? COOP_SCENARIOS[0];
    const rd = sc.rounds[this.coopRoundIdx] ?? sc.rounds[0];
    this.globe.setTreatyOverlay({
      focusLat: (rd.jpSide.lat + rd.worldSide.lat) / 2,
      focusLon: (rd.jpSide.lon + rd.worldSide.lon) / 2,
      focusDist: 5.8,
      beacons: [
        { lat: rd.jpSide.lat, lon: rd.jpSide.lon, colorHex: 0xf3e5ab, size: 0.095 },
        { lat: rd.worldSide.lat, lon: rd.worldSide.lon, colorHex: 0x00f0ff, size: 0.095 },
      ],
      arcs: [
        {
          latA: rd.jpSide.lat,
          lonA: rd.jpSide.lon,
          latB: rd.worldSide.lat,
          lonB: rd.worldSide.lon,
          colorHex: 0x2ce69b,
        },
      ],
    });
  }

  public renderCoop(container: HTMLElement): void {
    const sc = COOP_SCENARIOS[this.coopScenarioIdx] ?? COOP_SCENARIOS[0];
    const rd = sc.rounds[this.coopRoundIdx] ?? sc.rounds[0];
    const mySide = this.coopRole === 'japan' ? rd.jpSide : rd.worldSide;
    const roundKey = `${sc.id}_r${rd.roundNum}_${this.coopRole}`;
    const sentClue = this.coopSentClueId[roundKey];
    const pickedRes = this.coopPickedResId[roundKey];
    const chosenChoice = mySide.resolutionChoices.find((c) => c.id === pickedRes);
    const allResolved = sc.rounds.every(
      (r) => Boolean(this.coopPickedResId[`${sc.id}_r${r.roundNum}_${this.coopRole}`])
    );
    const shareUrl = `${window.location.origin}${window.location.pathname}#coop=${encodeURIComponent(this.coopSeed)}`;

    container.innerHTML = `
      <div class="panel-header nx-header">
        <div>
          <div class="panel-kicker">DUAL-HISTORIAN CO-OP • SYNCHRONIZED GLOBAL CRISIS LAB</div>
          <h2 class="panel-title">🤝 ${sc.title}</h2>
        </div>
        <div class="ea-header-meta">
          <span class="ea-cleared-pill">Sync Score: ${this.coopSyncScore}%</span>
          <button id="btn-nx-close" class="close-btn" title="Return to Globe">✕</button>
        </div>
      </div>

      <div class="ea-case-bar">
        <div class="ea-case-pills">
          ${COOP_SCENARIOS.map(
            (s, idx) => `
            <button class="ea-case-pill ${idx === this.coopScenarioIdx ? 'active' : ''}" data-coop-sc="${idx}">
              🤝 ${s.title.split(':')[0]}
            </button>
          `
          ).join('')}
        </div>
        <div class="nx-role-seg">
          <button class="ea-tool-btn ${this.coopRole === 'japan' ? 'active-gold' : ''}" data-coop-role="japan">🇯🇵 Japan Track</button>
          <button class="ea-tool-btn ${this.coopRole === 'world' ? 'active-cyan' : ''}" data-coop-role="world">🌐 World Track</button>
        </div>
      </div>

      <div class="panel-scroll nx-body">
        <div class="nx-coop-partner-bar">
          <div>
            <span class="ea-type-badge">${this.coopPartnerMode === 'ai' ? '🤖 AI CO-OP PARTNER ACTIVE' : '🔗 ASYNC HUMAN PARTNER SEED'}</span>
            <span class="nx-cp-sub">
              You manage <b>${this.coopRole === 'japan' ? 'Japan Timeline (日本史)' : 'World Timeline (世界史)'}</b> •
              Partner manages <b>${this.coopRole === 'japan' ? 'World Timeline (世界史)' : 'Japan Timeline (日本史)'}</b>
              ${this.coopAsyncPartnerScore !== null ? ` (Partner Sync: ${this.coopAsyncPartnerScore}%)` : ''}
            </span>
          </div>
          <span class="ea-year-chip">Round ${rd.roundNum}/${sc.rounds.length} • ${rd.yearLabel}</span>
        </div>

        <!-- Incoming Clue Card from Partner -->
        <div class="nx-clue-incoming">
          <div class="nx-clue-head">
            <span>📩 INCOMING CLUE CARD FROM ${this.coopRole === 'japan' ? 'WORLD' : 'JAPAN'} HISTORIAN</span>
            <span class="ea-jp-sub">${renderRuby(mySide.incomingClueFromPartner.jpLabel)}</span>
          </div>
          <div class="nx-clue-title">${escapeHtml(mySide.incomingClueFromPartner.cardTitle)}</div>
          <p>${escapeHtml(mySide.incomingClueFromPartner.clueText)}</p>
        </div>

        <!-- Step 1: Send Clue Card to Partner -->
        <div class="nx-coop-step">
          <div class="box-label">STEP 1: TRANSMIT A CLUE CARD TO YOUR PARTNER (+15% SYNC BONUS)</div>
          <div class="nx-clue-hand">
            ${mySide.outgoingCluesToSend
              .map((cl) => {
                const isSent = sentClue === cl.id;
                return `
                  <button class="nx-clue-card ${isSent ? 'sent' : ''}" data-coop-clue="${cl.id}">
                    <div class="nx-cc-title">🃏 ${escapeHtml(cl.title)} ${isSent ? '✓ SENT' : ''}</div>
                    <div class="nx-cc-desc">${escapeHtml(cl.detail)}</div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- Step 2: Resolve Your Track's Crisis -->
        <div class="quiz-box ea-quiz-box" style="margin-top:10px;">
          <div class="box-label">STEP 2: RESOLVE ${this.coopRole.toUpperCase()} TIMELINE CRISIS — ${rd.crisisTitle}</div>
          <div class="quiz-prompt">${mySide.situationHtml}</div>
          <div class="quiz-options">
            ${mySide.resolutionChoices
              .map((ch) => {
                let cls = 'quiz-opt';
                if (pickedRes) {
                  if (ch.isCorrect) cls += ' opt-correct';
                  else if (ch.id === pickedRes) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-coop-res="${ch.id}">${escapeHtml(ch.label)}</button>`;
              })
              .join('')}
          </div>
          ${
            chosenChoice
              ? `
            <div class="quiz-explain ${chosenChoice.isCorrect ? 'exp-ok' : 'exp-err'}">
              <b>${chosenChoice.isCorrect ? '✓ Dual-Timeline Synchronized!' : '✕ Timeline Desync:'}</b> ${chosenChoice.feedbackHtml}
            </div>
            <div class="forge-next-row" style="margin-top:8px;">
              ${
                this.coopRoundIdx + 1 < sc.rounds.length
                  ? `<button id="btn-coop-next" class="btn-primary-gold btn-sm">Next Crisis Round (${this.coopRoundIdx + 2}/${sc.rounds.length}) →</button>`
                  : `<span class="nx-done-tag">✓ Co-op Crisis Completed! Sync Score: ${this.coopSyncScore}%</span>`
              }
            </div>
          `
              : ''
          }
        </div>

        <!-- Async Shareable Co-op Challenge Link -->
        <div class="nx-coop-share">
          <div class="box-label">🔗 ASYNC CO-OP CHALLENGE LINK (PLAY OPPOSITE TRACK WITH A FRIEND)</div>
          <div class="nx-share-row">
            <input type="text" class="nx-share-input" readonly value="${escapeHtml(shareUrl)}" aria-label="Shareable Co-op Link" />
            <button id="btn-coop-copy" class="mini-gold-btn">📋 Copy Link</button>
          </div>
          <div class="nx-share-row" style="margin-top:6px;">
            <input id="inp-coop-join" type="text" class="nx-share-input" placeholder="Paste friend's Co-op seed or #coop=... link to play opposite track" value="${escapeHtml(this.coopJoinInput)}" />
            <button id="btn-coop-join" class="mini-cyan-btn">Join Seed</button>
          </div>
          ${allResolved ? '<div class="nx-cp-sub" style="margin-top:6px;color:#2ce69b;">Share your link above so a partner can resolve the opposite timeline using your clues!</div>' : ''}
        </div>
      </div>
    `;

    container.querySelector('#btn-nx-close')?.addEventListener('click', () => {
      this.audio.playClick();
      this.globe.clearSpecialOverlays();
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-coop-sc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.coopScenarioIdx = Number(btn.dataset.coopSc);
        this.coopRoundIdx = 0;
        this.coopSyncScore = 0;
        this.coopSeed = this.generateCoopSeed();
        this.syncCoopGlobe();
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-coop-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playCardSnap();
        this.coopRole = btn.dataset.coopRole as TrackType;
        this.coopRoundIdx = 0;
        this.coopSyncScore = 0;
        this.coopSeed = this.generateCoopSeed();
        this.syncCoopGlobe();
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-coop-clue]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.coopSentClueId[roundKey]) return;
        this.audio.unlock();
        const cid = btn.dataset.coopClue!;
        this.coopSentClueId[roundKey] = cid;
        const cl = mySide.outgoingCluesToSend.find((x) => x.id === cid);
        if (cl?.isOptimalForPartner) {
          this.coopSyncScore = Math.min(100, this.coopSyncScore + 15);
          this.audio.playCorrect(1);
          this.state.emit('toast', {
            text: `📩 Optimal Clue Transmitted! Partner acknowledged & boosted Sync +15%`,
            kind: 'cyan',
          });
        } else {
          this.audio.playCardSnap();
          this.state.emit('toast', {
            text: `📩 Clue sent (Partner notes a more direct causal clue was available)`,
            kind: 'gold',
          });
        }
        this.coopSeed = this.generateCoopSeed();
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-coop-res]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.coopPickedResId[roundKey]) return;
        this.audio.unlock();
        const rid = btn.dataset.coopRes!;
        this.coopPickedResId[roundKey] = rid;
        const ch = mySide.resolutionChoices.find((x) => x.id === rid);
        const perRoundGain = Math.round(70 / sc.rounds.length);
        if (ch?.isCorrect) {
          this.coopSyncScore = Math.min(100, this.coopSyncScore + perRoundGain);
          this.audio.playCorrect(this.coopRoundIdx + 1);
          if (this.coopRoundIdx + 1 === sc.rounds.length) {
            this.state.awardNexusFeatureReward(
              'coop',
              sc.id,
              sc.shardsReward,
              80,
              `🤝 Dual-Historian Crisis Resolved (${this.coopSyncScore}% Sync)`
            );
          }
        } else {
          this.audio.playWrong();
        }
        this.coopSeed = this.generateCoopSeed();
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-coop-next')?.addEventListener('click', () => {
      this.audio.playTimeJump();
      this.coopRoundIdx = Math.min(sc.rounds.length - 1, this.coopRoundIdx + 1);
      this.syncCoopGlobe();
      this.onRenderRequest();
    });

    container.querySelector('#btn-coop-copy')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      this.audio.playClick();
      this.state.emit('toast', { text: '🔗 Async Co-op Challenge Link copied!', kind: 'emerald' });
    });

    const joinInp = container.querySelector<HTMLInputElement>('#inp-coop-join');
    joinInp?.addEventListener('input', () => {
      this.coopJoinInput = joinInp.value;
    });

    container.querySelector('#btn-coop-join')?.addEventListener('click', () => {
      this.audio.unlock();
      if (this.applyCoopSeed(this.coopJoinInput)) {
        this.coopJoinInput = '';
        this.onRenderRequest();
      } else {
        this.audio.playWrong();
        this.state.emit('toast', { text: 'Invalid Co-op seed format (expected PAC1858-WORLD-...)', kind: 'crimson' });
      }
    });
  }
}
