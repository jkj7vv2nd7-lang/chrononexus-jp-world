import { ChronoAudio } from './audio';
import { GameStateManager } from './gameState';
import { escapeHtml, rb, renderRuby } from './textEngine';
import { RubySegment } from './types';

export interface TimeScaleEraBar {
  id: string;
  label: string;
  jpLabel: RubySegment[];
  region: 'japan' | 'china' | 'europe' | 'global';
  dateRange: string;
  trueYears: number;
  initialGuess: number;
  isAnchor?: boolean;
  color: string;
  note: string;
}

export interface TimeScaleScenario {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  subtitle: string;
  maxScaleYears: number;
  tickStep: number;
  distortionInsight: string;
  shardsReward: number;
  bars: TimeScaleEraBar[];
}

export const TIME_SCALE_SCENARIOS: TimeScaleScenario[] = [
  {
    id: 'ts_japan_eras',
    title: 'Japan’s Great Eras: Heian vs. Edo vs. Meiji',
    jpTitle: [
      { text: '日本史時代比率', ruby: 'にほんしじだいひりつ' },
      { text: '（平安・鎌倉・江戸・明治）' },
    ],
    subtitle:
      'Textbooks devote huge chapters to Meiji, making it feel as long as Heian! Drag each bar’s handle to estimate its true duration in years.',
    maxScaleYears: 450,
    tickStep: 50,
    distortionInsight:
      'The Heian period (391 yrs) lasted nearly NINE TIMES longer than the Meiji period (44 yrs) and 126 years longer than the Edo period (265 yrs)!',
    shardsReward: 110,
    bars: [
      {
        id: 'heian',
        label: 'Heian Period',
        jpLabel: [{ text: '平安時代', ruby: 'へいあんじだい' }],
        region: 'japan',
        dateRange: '794 – 1185',
        trueYears: 391,
        initialGuess: 180,
        color: '#D4AF37',
        note: 'Nearly four full centuries of imperial court governance from Heian-kyō.',
      },
      {
        id: 'kamakura',
        label: 'Kamakura Period',
        jpLabel: [{ text: '鎌倉時代', ruby: 'かまくらじだい' }],
        region: 'japan',
        dateRange: '1185 – 1333',
        trueYears: 148,
        initialGuess: 180,
        color: '#E8A838',
        note: 'Japan’s first shogunate—less than two-fifths the length of Heian.',
      },
      {
        id: 'edo',
        label: 'Edo Period (Anchor)',
        jpLabel: [{ text: '江戸時代', ruby: 'えどじだい' }],
        region: 'japan',
        dateRange: '1603 – 1868',
        trueYears: 265,
        initialGuess: 265,
        isAnchor: true,
        color: '#00F0FF',
        note: 'Reference Anchor: 265 years of Tokugawa peace from Sekigahara to Meiji.',
      },
      {
        id: 'meiji',
        label: 'Meiji Period',
        jpLabel: [{ text: '明治時代', ruby: 'めいじじだい' }],
        region: 'japan',
        dateRange: '1868 – 1912',
        trueYears: 44,
        initialGuess: 150,
        color: '#2CE69B',
        note: 'Only 44 years—yet it transformed Japan from feudal domains into an industrial empire!',
      },
    ],
  },
  {
    id: 'ts_east_asia',
    title: 'Japanese Eras vs. Chinese Dynasties',
    jpTitle: [{ text: '日中王朝スケール比較', ruby: 'にっちゅうおうちょうすけーるひかく' }],
    subtitle:
      'Compare the durability of China’s major dynasties (Tang, Song, Ming, Qing) against Japan’s Heian and Edo periods.',
    maxScaleYears: 450,
    tickStep: 50,
    distortionInsight:
      'China’s great dynasties averaged ~280–320 years each (Tang 289y, Song 319y, Ming 276y, Qing 268y)—remarkably close to Tokugawa Edo’s 265 years, while Heian (391y) outlasted all of them!',
    shardsReward: 120,
    bars: [
      {
        id: 'heian_ref',
        label: 'Heian Japan (Anchor)',
        jpLabel: [{ text: '平安時代', ruby: 'へいあんじだい' }],
        region: 'japan',
        dateRange: '794 – 1185',
        trueYears: 391,
        initialGuess: 391,
        isAnchor: true,
        color: '#D4AF37',
        note: 'Reference Anchor: 391 years—spanned both late Tang and Northern/Southern Song.',
      },
      {
        id: 'tang',
        label: 'Tang Dynasty',
        jpLabel: [{ text: '唐', ruby: 'とう' }],
        region: 'china',
        dateRange: '618 – 907',
        trueYears: 289,
        initialGuess: 180,
        color: '#FF7B54',
        note: 'Cosmopolitan Silk Road empire that inspired Japan’s Ritsuryō state.',
      },
      {
        id: 'song',
        label: 'Song Dynasty',
        jpLabel: [{ text: '宋', ruby: 'そう' }],
        region: 'china',
        dateRange: '960 – 1279',
        trueYears: 319,
        initialGuess: 180,
        color: '#38BDF8',
        note: 'Northern + Southern Song combined lasted over three centuries of commercial innovation.',
      },
      {
        id: 'ming',
        label: 'Ming Dynasty',
        jpLabel: [{ text: '明', ruby: 'みん' }],
        region: 'china',
        dateRange: '1368 – 1644',
        trueYears: 276,
        initialGuess: 180,
        color: '#C084FC',
        note: 'Spanned from Muromachi tally trade through the early Edo Shogunate.',
      },
      {
        id: 'qing',
        label: 'Qing Dynasty',
        jpLabel: [{ text: '清', ruby: 'しん' }],
        region: 'china',
        dateRange: '1644 – 1912',
        trueYears: 268,
        initialGuess: 180,
        color: '#2CE69B',
        note: 'Last imperial dynasty—nearly identical in length to Tokugawa Edo (265y)!',
      },
    ],
  },
  {
    id: 'ts_global_eurasia',
    title: 'Middle Ages, Renaissance, Edo & Industrial Era',
    jpTitle: [{ text: '世界史スケール感覚', ruby: 'せかいしすけーるかんかく' }],
    subtitle:
      'Put European epochs side-by-side with Edo Japan on a 1,000-year ruler to see how vast the Middle Ages really were.',
    maxScaleYears: 1050,
    tickStep: 150,
    distortionInsight:
      'The European Middle Ages (~1,000 yrs) spanned roughly FOUR Edo periods back-to-back, while the Industrial Era (1760–1914, ~154 yrs) was shorter than Edo Japan (265 yrs)!',
    shardsReward: 125,
    bars: [
      {
        id: 'middle_ages',
        label: 'European Middle Ages',
        jpLabel: [{ text: 'ヨーロッパ中世', ruby: 'よーろっぱちゅうせい' }],
        region: 'europe',
        dateRange: 'c. 500 – 1500',
        trueYears: 1000,
        initialGuess: 500,
        color: '#A78BFA',
        note: 'A full millennium from the fall of Western Rome to the Age of Exploration.',
      },
      {
        id: 'renaissance',
        label: 'European Renaissance',
        jpLabel: [{ text: 'ルネサンス' }],
        region: 'europe',
        dateRange: 'c. 1350 – 1600',
        trueYears: 250,
        initialGuess: 400,
        color: '#F59E0B',
        note: 'About 250 years—roughly the same span as Japan’s Muromachi + Azuchi-Momoyama eras.',
      },
      {
        id: 'edo_ref2',
        label: 'Edo Period (Anchor)',
        jpLabel: [{ text: '江戸時代', ruby: 'えどじだい' }],
        region: 'japan',
        dateRange: '1603 – 1868',
        trueYears: 265,
        initialGuess: 265,
        isAnchor: true,
        color: '#00F0FF',
        note: 'Reference Anchor: 265 years of Tokugawa governance.',
      },
      {
        id: 'industrial',
        label: 'Industrial Era (1st–2nd)',
        jpLabel: [{ text: '産業革命期', ruby: 'さんぎょうかくめいき' }],
        region: 'europe',
        dateRange: 'c. 1760 – 1914',
        trueYears: 154,
        initialGuess: 350,
        color: '#2CE69B',
        note: 'Just ~154 years from Watt’s steam engine to WWI, yet it reshaped global GDP.',
      },
    ],
  },
  {
    id: 'ts_modern_shock',
    title: 'Modern Acceleration: Edo vs. Meiji, Taishō, Shōwa & Cold War',
    jpTitle: [{ text: '近現代の加速スケール', ruby: 'きんげんだいのかそくすけーる' }],
    subtitle:
      'Modern history feels dense because so much happened per decade. Stretch each modern era against the 265-year Edo anchor.',
    maxScaleYears: 300,
    tickStep: 50,
    distortionInsight:
      'Meiji (44y), Taishō (14y), and Shōwa (63y) COMBINED (121 years) are still less than HALF the duration of the Edo period (265 years)!',
    shardsReward: 115,
    bars: [
      {
        id: 'edo_anchor3',
        label: 'Edo Period (Anchor)',
        jpLabel: [{ text: '江戸時代', ruby: 'えどじだい' }],
        region: 'japan',
        dateRange: '1603 – 1868',
        trueYears: 265,
        initialGuess: 265,
        isAnchor: true,
        color: '#00F0FF',
        note: 'Reference Anchor: 265 years.',
      },
      {
        id: 'meiji3',
        label: 'Meiji Period',
        jpLabel: [{ text: '明治時代', ruby: 'めいじじだい' }],
        region: 'japan',
        dateRange: '1868 – 1912',
        trueYears: 44,
        initialGuess: 100,
        color: '#D4AF37',
        note: '44 years of rapid constitutional & industrial transformation.',
      },
      {
        id: 'taisho3',
        label: 'Taishō Period',
        jpLabel: [{ text: '大正時代', ruby: 'たいしょうじだい' }],
        region: 'japan',
        dateRange: '1912 – 1926',
        trueYears: 14,
        initialGuess: 70,
        color: '#F472B6',
        note: 'Only 14 years—spanning WWI, Taishō Democracy, and the 1923 Great Kantō Earthquake.',
      },
      {
        id: 'showa3',
        label: 'Shōwa Period',
        jpLabel: [{ text: '昭和時代', ruby: 'しょうわじだい' }],
        region: 'japan',
        dateRange: '1926 – 1989',
        trueYears: 63,
        initialGuess: 120,
        color: '#2CE69B',
        note: '63 years—longest imperial reign in Japanese history, spanning WWII to the Bubble Era.',
      },
      {
        id: 'coldwar3',
        label: 'Cold War',
        jpLabel: [{ text: '冷戦期', ruby: 'れいせんき' }],
        region: 'global',
        dateRange: '1947 – 1991',
        trueYears: 44,
        initialGuess: 95,
        color: '#38BDF8',
        note: '44 years—the exact same length as the Meiji Period!',
      },
    ],
  },
];

export class TimeScaleGameController {
  private state: GameStateManager;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;

  private scenarioIdx = 0;
  private guesses: Record<string, number> = {};
  private revealed = false;
  private lastAccuracy = 0;

  constructor(state: GameStateManager, audio: ChronoAudio, onRenderRequest: () => void) {
    this.state = state;
    this.audio = audio;
    this.onRenderRequest = onRenderRequest;
    this.initScenario(0);
  }

  public initScenario(idx: number): void {
    this.scenarioIdx = ((idx % TIME_SCALE_SCENARIOS.length) + TIME_SCALE_SCENARIOS.length) % TIME_SCALE_SCENARIOS.length;
    const sc = TIME_SCALE_SCENARIOS[this.scenarioIdx];
    this.guesses = {};
    for (const bar of sc.bars) {
      this.guesses[bar.id] = bar.isAnchor ? bar.trueYears : bar.initialGuess;
    }
    this.revealed = false;
    this.lastAccuracy = 0;
  }

  public renderHtml(): string {
    const sc = TIME_SCALE_SCENARIOS[this.scenarioIdx];
    const ticks: number[] = [];
    for (let y = 0; y <= sc.maxScaleYears; y += sc.tickStep) {
      ticks.push(y);
    }

    const regionLabel = (r: TimeScaleEraBar['region']) =>
      r === 'japan' ? '🇯🇵 Japan' : r === 'china' ? '🐉 China' : r === 'europe' ? '🏛 Europe' : '🌐 Global';

    return `
      <div class="clab-stage-bar">
        <div class="stage-pills">
          ${TIME_SCALE_SCENARIOS.map((s, idx) => {
            const done = this.state.save.clearedCausalityIds.includes(s.id);
            return `
              <button class="stage-pill ${idx === this.scenarioIdx ? 'active' : ''} ${done ? 'done' : ''}" data-ts-stage="${idx}">
                ${done ? '✓ ' : ''}${idx + 1}. ${escapeHtml(s.title.split(':')[0])}
              </button>
            `;
          }).join('')}
        </div>
        <button id="btn-ts-reset" class="hud-btn btn-sm">↺ Reset Bars</button>
      </div>

      <div class="ts-header-card">
        <div class="ts-kicker">📏 TIME-SCALE PROPORTION MINI-GAME • ${renderRuby(sc.jpTitle)}</div>
        <h3 class="ts-title">${escapeHtml(sc.title)}</h3>
        <p class="ts-sub">${escapeHtml(sc.subtitle)}</p>
      </div>

      <div class="ts-board">
        <!-- Proportional Year-Scale Ruler -->
        <div class="ts-ruler-row">
          <div class="ts-label-col">ERA / DYNASTY</div>
          <div class="ts-ruler-track">
            ${ticks
              .map((y) => {
                const pct = (y / sc.maxScaleYears) * 100;
                return `<span class="ts-ruler-tick" style="left:${pct.toFixed(2)}%;"><b>${y}y</b></span>`;
              })
              .join('')}
          </div>
          <div class="ts-val-col">ESTIMATE</div>
        </div>

        <!-- Draggable Era Blocks -->
        <div class="ts-rows">
          ${sc.bars
            .map((bar) => {
              const guess = this.guesses[bar.id] ?? bar.initialGuess;
              const guessPct = Math.max(2, Math.min(100, (guess / sc.maxScaleYears) * 100));
              const truePct = Math.max(2, Math.min(100, (bar.trueYears / sc.maxScaleYears) * 100));
              const diff = guess - bar.trueYears;
              const absDiff = Math.abs(diff);
              const errCls = absDiff <= 25 ? 'err-great' : absDiff <= 60 ? 'err-ok' : 'err-far';

              return `
                <div class="ts-row ${bar.isAnchor ? 'is-anchor' : ''}">
                  <div class="ts-label-col">
                    <div class="ts-bar-title">
                      <span class="ts-reg-tag">${regionLabel(bar.region)}</span>
                      <b>${escapeHtml(bar.label)}</b>
                    </div>
                    <div class="ts-bar-jp">${renderRuby(bar.jpLabel)} ${this.revealed || bar.isAnchor ? `<span class="ts-dates">(${bar.dateRange})</span>` : ''}</div>
                  </div>

                  <div class="ts-track-wrap" data-ts-track="${bar.id}">
                    ${ticks
                      .map((y) => `<div class="ts-grid-v" style="left:${((y / sc.maxScaleYears) * 100).toFixed(2)}%;"></div>`)
                      .join('')}

                    ${
                      this.revealed && !bar.isAnchor
                        ? `
                      <div class="ts-true-bar" style="width:${truePct.toFixed(2)}%; --bar-col:${bar.color};" title="True textbook duration: ${bar.trueYears} years">
                        <span class="ts-true-tag">TRUE: ${bar.trueYears}y (${bar.dateRange})</span>
                      </div>
                    `
                        : ''
                    }

                    <div
                      class="ts-guess-bar ${bar.isAnchor ? 'anchor-bar' : ''} ${this.revealed && !bar.isAnchor ? 'is-compared' : ''}"
                      data-ts-bar="${bar.id}"
                      style="width:${guessPct.toFixed(2)}%; --bar-col:${bar.color};"
                    >
                      <span class="ts-bar-readout">${bar.isAnchor ? `ANCHOR: ${bar.trueYears} yrs` : `${guess} yrs`}</span>
                      ${
                        !bar.isAnchor && !this.revealed
                          ? `<div class="ts-drag-handle" data-ts-handle="${bar.id}" title="Drag to stretch or shrink duration">⋮⋮</div>`
                          : ''
                      }
                    </div>
                  </div>

                  <div class="ts-val-col">
                    ${
                      bar.isAnchor
                        ? `<span class="ts-anchor-pill">🔒 ${bar.trueYears}y</span>`
                        : this.revealed
                          ? `<div class="ts-delta-box ${errCls}">
                              <b>${bar.trueYears}y</b>
                              <span>${diff === 0 ? 'Exact!' : `${diff > 0 ? '+' : ''}${diff}y`}</span>
                            </div>`
                          : `<div class="ts-step-controls">
                              <button class="ts-step-btn" data-ts-step="${bar.id}:-10" aria-label="Decrease 10 years">−</button>
                              <span class="ts-guess-num" data-ts-num="${bar.id}">${guess}y</span>
                              <button class="ts-step-btn" data-ts-step="${bar.id}:10" aria-label="Increase 10 years">+</button>
                            </div>`
                    }
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      ${
        !this.revealed
          ? `
        <div class="ts-action-bar">
          <span class="ts-hint">💡 Drag the glowing right-edge handles (or tap − / +) to match each era’s true span against the ruler!</span>
          <button id="btn-ts-submit" class="btn-primary-gold">📏 Lock & Compare True Scale →</button>
        </div>
      `
          : `
        <div class="ts-result-panel">
          <div class="ts-result-top">
            <div>
              <div class="ts-kicker">PROPORTIONAL ACCURACY REPORT</div>
              <h4 class="ts-score-title">${this.lastAccuracy}% Accuracy ${
                this.lastAccuracy >= 85
                  ? '— Master Chronometer! 🏆'
                  : this.lastAccuracy >= 65
                    ? '— Sharp Historical Scale! ✦'
                    : '— Chronological Distortion Revealed! 🔭'
              }</h4>
            </div>
            <div class="ts-result-btns">
              <button id="btn-ts-retry" class="hud-btn btn-sm">↺ Try Again</button>
              <button id="btn-ts-next" class="btn-primary-gold btn-sm">Next Scale Challenge →</button>
            </div>
          </div>
          <p class="ts-insight-p"><b>💡 Key Takeaway:</b> ${escapeHtml(sc.distortionInsight)}</p>
          <div class="ts-notes-grid">
            ${sc.bars
              .map(
                (b) => `
              <div class="ts-note-chip" style="border-left-color:${b.color};">
                <b>${escapeHtml(b.label)} (${b.trueYears} yrs • ${b.dateRange}):</b> ${escapeHtml(b.note)}
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
      }
    `;
  }

  public bindEvents(container: HTMLElement): void {
    const sc = TIME_SCALE_SCENARIOS[this.scenarioIdx];

    container.querySelectorAll<HTMLButtonElement>('[data-ts-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.initScenario(Number(btn.dataset.tsStage));
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-ts-reset')?.addEventListener('click', () => {
      this.audio.playClick();
      this.initScenario(this.scenarioIdx);
      this.onRenderRequest();
    });

    container.querySelector('#btn-ts-retry')?.addEventListener('click', () => {
      this.audio.playClick();
      this.initScenario(this.scenarioIdx);
      this.onRenderRequest();
    });

    container.querySelector('#btn-ts-next')?.addEventListener('click', () => {
      this.audio.playCardSnap();
      this.initScenario(this.scenarioIdx + 1);
      this.onRenderRequest();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-ts-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.revealed) return;
        this.audio.unlock();
        this.audio.playScrubTick();
        const [barId, deltaStr] = (btn.dataset.tsStep ?? '').split(':');
        const delta = Number(deltaStr);
        const cur = this.guesses[barId] ?? 50;
        const next = Math.max(10, Math.min(sc.maxScaleYears, cur + delta));
        this.guesses[barId] = next;
        this.updateBarDom(container, barId, next, sc.maxScaleYears);
      });
    });

    // Interactive drag/stretch handles + click-anywhere on track
    container.querySelectorAll<HTMLElement>('[data-ts-track]').forEach((track) => {
      const barId = track.dataset.tsTrack;
      if (!barId) return;
      const barDef = sc.bars.find((b) => b.id === barId);
      if (!barDef || barDef.isAnchor || this.revealed) return;

      const applyClientX = (clientX: number) => {
        const rect = track.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.max(0.02, Math.min(1, (clientX - rect.left) / rect.width));
        const rawYears = Math.round((ratio * sc.maxScaleYears) / 5) * 5;
        const clamped = Math.max(10, Math.min(sc.maxScaleYears, rawYears));
        if (clamped !== this.guesses[barId]) {
          this.guesses[barId] = clamped;
          this.updateBarDom(container, barId, clamped, sc.maxScaleYears);
        }
      };

      track.addEventListener('pointerdown', (e) => {
        if (this.revealed) return;
        this.audio.unlock();
        track.setPointerCapture(e.pointerId);
        applyClientX(e.clientX);
        this.audio.playScrubTick();

        const onMove = (me: PointerEvent) => {
          applyClientX(me.clientX);
        };
        const onUp = () => {
          track.removeEventListener('pointermove', onMove);
          track.removeEventListener('pointerup', onUp);
          track.removeEventListener('pointercancel', onUp);
        };
        track.addEventListener('pointermove', onMove);
        track.addEventListener('pointerup', onUp);
        track.addEventListener('pointercancel', onUp);
      });
    });

    container.querySelector('#btn-ts-submit')?.addEventListener('click', () => {
      this.audio.unlock();
      this.revealed = true;
      const adjustable = sc.bars.filter((b) => !b.isAnchor);
      let accSum = 0;
      for (const b of adjustable) {
        const g = this.guesses[b.id] ?? b.initialGuess;
        const relErr = Math.abs(g - b.trueYears) / Math.max(40, sc.maxScaleYears * 0.45);
        accSum += Math.max(0, 1 - relErr);
      }
      this.lastAccuracy = Math.round((accSum / Math.max(1, adjustable.length)) * 100);
      const reward = Math.max(35, Math.round(sc.shardsReward * (0.45 + 0.55 * (this.lastAccuracy / 100))));
      this.state.awardCausalityReward(
        sc.id,
        reward,
        `Time-Scale Proportion (${this.lastAccuracy}% Accuracy)`
      );
      if (this.lastAccuracy >= 70) {
        this.audio.playCorrect(2);
      } else {
        this.audio.playCardSnap();
      }
      this.onRenderRequest();
    });
  }

  private updateBarDom(container: HTMLElement, barId: string, years: number, maxYears: number): void {
    const barEl = container.querySelector<HTMLElement>(`[data-ts-bar="${barId}"]`);
    if (barEl) {
      barEl.style.width = `${Math.max(2, Math.min(100, (years / maxYears) * 100)).toFixed(2)}%`;
      const readout = barEl.querySelector('.ts-bar-readout');
      if (readout) readout.textContent = `${years} yrs`;
    }
    const numEl = container.querySelector<HTMLElement>(`[data-ts-num="${barId}"]`);
    if (numEl) {
      numEl.textContent = `${years}y`;
    }
  }
}

export function renderTimeScaleKickerBadge(): string {
  return rb('時間スケール比率', 'じかんすけーるひりつ');
}
