import { ChronoAudio } from './audio';
import {
  ANACHRONISM_SCENES,
  AnachronismHotspot,
  AnachronismScene,
  ART_MIRROR_PAIRS,
  ArtClue,
  ArtMirrorPair,
  CROSSOVER_ITEMS,
  CrossoverDirection,
  DIORAMA_YEARS,
  DioramaHotspot,
  DioramaYearData,
  INVENTION_DISCOVERIES,
  InventionItem,
  NEWSPAPER_EDITIONS,
  SOCIAL_CLASS_META,
  TRADE_ROUTE_MISSIONS,
  TradeRouteMission,
} from './data/snapshotData';
import { GameStateManager } from './gameState';
import { escapeHtml, renderRuby } from './textEngine';
import { SnapshotSubMode, SocialClassId } from './types';

const SNAPSHOT_SUBMODES: Array<{ id: SnapshotSubMode; label: string; icon: string }> = [
  { id: 'diorama', label: '2D Diorama', icon: '🏛' },
  { id: 'crossover', label: 'Crossover', icon: '🔄' },
  { id: 'mirror', label: 'Art Mirror', icon: '🖼' },
  { id: 'newspaper', label: 'Newspaper', icon: '📰' },
  { id: 'trade', label: 'Trade Routes', icon: '⛵' },
  { id: 'invention', label: 'Sound & Tech', icon: '🔊' },
  { id: 'anachronism', label: 'Anachronism', icon: '🔍' },
];

const CATEGORY_LABELS: Record<string, { label: string; color: string }> = {
  ate: { label: 'ATE', color: '#f59e0b' },
  wore: { label: 'WORE', color: '#c084fc' },
  read: { label: 'READ', color: '#38bdf8' },
  traded: { label: 'TRADED', color: '#2ce69b' },
};

export class EraSnapshotController {
  private state: GameStateManager;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;

  // 1. Diorama state
  private selectedYearIdx = 2; // Default 1603 (Edo vs London)
  private activeClass: SocialClassId = 'merchant';
  private selectedHotspotId: string | null = 'd1603_jp_ate';
  private examModalOpen = false;
  private examFeedback: { hotspotId: string; correct: boolean; chosenIndex: number } | null = null;

  // 2. Crossover state
  private crossoverIdx = 0;
  private crossoverSelectedDir: CrossoverDirection | null = null;
  private crossoverSelectedImpact: number | null = null;
  private crossoverFeedback: { ok: boolean; text: string } | null = null;

  // 3. Art Mirror state
  private mirrorIdx = 0;
  private inspectedClueIds = new Set<string>();
  private activeClue: ArtClue | null = null;
  private mirrorFeedback: { pairId: string; ok: boolean; chosenIndex: number } | null = null;

  // 4. Newspaper state
  private newspaperIdx = 0;
  private newspaperFeedback: { editionId: string; ok: boolean; chosenIndex: number } | null = null;

  // 5. Trade Route state
  private tradeMissionIdx = 0;
  private tradePath: string[] = [];
  private tradeBudget = 100;
  private tradeHull = 3;
  private tradeStatus: 'playing' | 'won' | 'lost' = 'playing';
  private tradeLog = '';

  // 6. Sound & Invention state
  private inventionIdx = 0;
  private inventionAngle = -14;
  private selectedPartId: string | null = null;
  private soundPlaying = false;
  private soundTimer = 0;
  private inventionFeedback: { invId: string; ok: boolean; chosenIndex: number } | null = null;

  // 7. Spot the Anachronism state
  private anachSceneIdx = 0;
  private anachFoundIds = new Set<string>();
  private anachLastReport: { hotspot: AnachronismHotspot } | null = null;

  constructor(state: GameStateManager, audio: ChronoAudio, onRenderRequest: () => void) {
    this.state = state;
    this.audio = audio;
    this.onRenderRequest = onRenderRequest;
    this.initTradeMission(0);
    this.selectedPartId = INVENTION_DISCOVERIES[0].parts[0].id;
    this.state.on('mode', (mode: string) => {
      if (mode !== 'snapshot') {
        this.soundPlaying = false;
        this.soundTimer = 0;
      }
    });
    this.state.on('snapshotSubMode', () => {
      this.soundPlaying = false;
      this.soundTimer = 0;
    });
  }

  public step(dt: number): void {
    if (this.soundPlaying) {
      this.soundTimer -= dt;
      if (this.soundTimer <= 0) {
        this.soundPlaying = false;
        this.onRenderRequest();
      }
    }
  }

  private initTradeMission(idx: number): void {
    this.tradeMissionIdx = ((idx % TRADE_ROUTE_MISSIONS.length) + TRADE_ROUTE_MISSIONS.length) % TRADE_ROUTE_MISSIONS.length;
    const m = TRADE_ROUTE_MISSIONS[this.tradeMissionIdx];
    this.tradePath = [m.originId];
    this.tradeBudget = m.startBudget;
    this.tradeHull = m.startHull;
    this.tradeStatus = 'playing';
    this.tradeLog = `Docked at ${m.ports.find((p) => p.id === m.originId)?.name ?? m.originId}. Choose your next port!`;
  }

  public render(container: HTMLElement): void {
    const sub = this.state.snapshotSubMode;
    const clearedCount = this.state.save.clearedSnapshotActivities.length;
    const discoveredCount = this.state.save.discoveredArtifacts.length;

    container.innerHTML = `
      <div class="panel-header es-header">
        <div>
          <div class="panel-kicker">ERA SNAPSHOT STUDIO • DAILY LIFE, CULTURE & CROSS-TIMELINE MINI-GAMES</div>
          <h2 class="panel-title">🏛 Era Snapshot & Cultural Lab</h2>
        </div>
        <div class="es-header-meta">
          <span class="es-stat-chip">🏺 ${discoveredCount} Artifacts</span>
          <span class="es-stat-chip chip-gold">★ ${clearedCount} Cleared</span>
          <button id="btn-close-panel" class="close-btn" title="Return to Globe">✕</button>
        </div>
      </div>

      <div class="clab-subnav es-subnav">
        ${SNAPSHOT_SUBMODES.map(
          (m) => `
          <button class="clab-tab ${sub === m.id ? 'active' : ''}" data-es-sub="${m.id}">
            <span>${m.icon}</span>
            <span>${m.label}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="panel-scroll es-scroll" id="es-body"></div>
    `;

    container.querySelector('#btn-close-panel')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-es-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const nextSub = btn.dataset.esSub as SnapshotSubMode;
        this.state.setSnapshotSubMode(nextSub);
      });
    });

    const body = container.querySelector<HTMLElement>('#es-body');
    if (!body) return;

    if (sub === 'diorama') this.renderDiorama(body);
    else if (sub === 'crossover') this.renderCrossover(body);
    else if (sub === 'mirror') this.renderArtMirror(body);
    else if (sub === 'newspaper') this.renderNewspaper(body);
    else if (sub === 'trade') this.renderTradeSimulator(body);
    else if (sub === 'invention') this.renderInventionLab(body);
    else if (sub === 'anachronism') this.renderAnachronism(body);
  }

  // ==================== 1. SPLIT 2D DIORAMA & YEAR PICKER ====================

  private renderDiorama(body: HTMLElement): void {
    const data = DIORAMA_YEARS[this.selectedYearIdx] ?? DIORAMA_YEARS[2];
    const persp = data.perspectives[this.activeClass];
    const activeHotspot =
      data.hotspots.find((h) => h.id === this.selectedHotspotId) ?? data.hotspots[0];
    this.selectedHotspotId = activeHotspot.id;

    const jpHotspots = data.hotspots.filter((h) => h.side === 'japan');
    const wdHotspots = data.hotspots.filter((h) => h.side === 'world');
    const masteredIds = this.state.save.collectedSnapshotIds;
    const discoveredIds = this.state.save.discoveredArtifacts;
    const yearMasteredCount = data.hotspots.filter((h) => masteredIds.includes(h.id)).length;
    const activeClassMeta = SOCIAL_CLASS_META.find((c) => c.id === this.activeClass)!;

    const activeExamFb =
      this.examFeedback?.hotspotId === activeHotspot.id ? this.examFeedback : null;

    body.innerHTML = `
      <div class="es-top-controls">
        <div class="es-year-picker">
          <span class="es-ctrl-label">SELECT YEAR</span>
          <div class="es-pill-row">
            ${DIORAMA_YEARS.map(
              (y, idx) => `
              <button class="es-year-pill ${idx === this.selectedYearIdx ? 'active' : ''}" data-year-idx="${idx}">
                ${y.year}
              </button>
            `
            ).join('')}
          </div>
        </div>

        <div class="es-class-switcher">
          <span class="es-ctrl-label">SOCIAL CLASS LENS</span>
          <div class="es-pill-row">
            ${SOCIAL_CLASS_META.map(
              (c) => `
              <button class="es-class-pill ${this.activeClass === c.id ? 'active' : ''}" data-class-id="${c.id}">
                <span>${c.icon}</span>
                <span>${c.label}</span>
              </button>
            `
            ).join('')}
          </div>
        </div>
      </div>

      <div class="es-diorama-split">
        <div class="es-diorama-frame frame-gold">
          <div class="es-diorama-caption">
            <span>🇯🇵 ${data.japanCity} ${renderRuby(data.japanCityJp)}</span>
            <span class="es-cap-hint">Tap glowing hotspots • ${yearMasteredCount}/${data.hotspots.length} Mastered</span>
          </div>
          <div class="es-diorama-canvas">
            ${this.renderDioramaSvg(data.japanSceneKind)}
            ${jpHotspots
              .map((h) => this.renderHotspotPin(h, h.id === activeHotspot.id, discoveredIds.includes(h.id), masteredIds.includes(h.id)))
              .join('')}
          </div>
        </div>

        <div class="es-diorama-frame frame-cyan">
          <div class="es-diorama-caption">
            <span>🌍 ${data.worldCity} (${data.worldRegion})</span>
            <span class="es-cap-hint">${data.yearLabel} • Tap glowing hotspots</span>
          </div>
          <div class="es-diorama-canvas">
            ${this.renderDioramaSvg(data.worldSceneKind)}
            ${wdHotspots
              .map((h) => this.renderHotspotPin(h, h.id === activeHotspot.id, discoveredIds.includes(h.id), masteredIds.includes(h.id)))
              .join('')}
          </div>
        </div>
      </div>

      <div class="es-perspective-strip">
        <div class="es-persp-card persp-jp">
          <div class="es-persp-head">
            <span>${activeClassMeta.icon} ${persp.roleLabelJp}</span>
            <span class="es-city-tag">${data.japanCity}</span>
          </div>
          <div class="es-persp-quote">${persp.japanQuote}</div>
          <div class="es-persp-reality">${persp.japanReality}</div>
        </div>
        <div class="es-persp-card persp-wd">
          <div class="es-persp-head">
            <span>${activeClassMeta.icon} ${persp.roleLabelWorld}</span>
            <span class="es-city-tag tag-cyan">${data.worldCity}</span>
          </div>
          <div class="es-persp-quote">${persp.worldQuote}</div>
          <div class="es-persp-reality">${persp.worldReality}</div>
        </div>
      </div>

      <div class="es-artifact-inspector ${activeHotspot.side === 'japan' ? 'insp-gold' : 'insp-cyan'}">
        <div class="es-insp-head">
          <div>
            <div class="es-insp-badges">
              <span class="es-cat-badge" style="border-color:${CATEGORY_LABELS[activeHotspot.category].color};color:${CATEGORY_LABELS[activeHotspot.category].color}">
                ${activeHotspot.icon} ${CATEGORY_LABELS[activeHotspot.category].label}
              </span>
              <span class="es-side-badge">${activeHotspot.side === 'japan' ? data.japanCity : data.worldCity}</span>
              ${masteredIds.includes(activeHotspot.id) ? '<span class="done-badge">✓ EXAM MASTERED</span>' : ''}
            </div>
            <h3 class="es-insp-title">
              ${activeHotspot.title}
              ${activeHotspot.jpTerm ? `<span class="es-insp-jp">${renderRuby(activeHotspot.jpTerm)}</span>` : ''}
            </h3>
          </div>
          <button id="btn-open-artifact-exam" class="btn-primary-gold btn-sm">
            📜 ${this.examModalOpen ? 'Hide Exam Question' : 'Test This Knowledge'}
          </button>
        </div>

        <p class="es-insp-desc">${activeHotspot.summaryHtml}</p>

        <div class="es-class-lens-box">
          <span class="es-lens-k">${activeClassMeta.icon} ${activeClassMeta.label.toUpperCase()} PERSPECTIVE:</span>
          <span>${activeHotspot.classNotes[this.activeClass]}</span>
        </div>

        ${
          this.examModalOpen
            ? `
          <div class="quiz-box es-artifact-exam-box">
            <div class="box-label">${activeHotspot.examTag} • +${activeHotspot.examQuestion.shardsReward} SHARDS</div>
            <div class="quiz-prompt">${activeHotspot.examQuestion.promptHtml}</div>
            <div class="quiz-options">
              ${activeHotspot.examQuestion.options
                .map((opt, idx) => {
                  let cls = 'quiz-opt';
                  if (activeExamFb) {
                    if (idx === activeHotspot.examQuestion.correctIndex) cls += ' opt-correct';
                    else if (idx === activeExamFb.chosenIndex && !activeExamFb.correct) cls += ' opt-wrong';
                  }
                  return `<button class="${cls}" data-art-opt="${idx}">${opt}</button>`;
                })
                .join('')}
            </div>
            ${
              activeExamFb
                ? `<div class="quiz-explain ${activeExamFb.correct ? 'exp-ok' : 'exp-err'}">
                    <b>${activeExamFb.correct ? '✓ Textbook Exam Mastered!' : '✕ Review Historical Context:'}</b>
                    ${activeHotspot.examQuestion.explanationHtml}
                  </div>`
                : ''
            }
          </div>
        `
            : ''
        }
      </div>
    `;

    // Bind Year Picker
    body.querySelectorAll<HTMLButtonElement>('[data-year-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playTimeJump();
        this.selectedYearIdx = Number(btn.dataset.yearIdx);
        const yrData = DIORAMA_YEARS[this.selectedYearIdx];
        this.selectedHotspotId = yrData.hotspots[0].id;
        this.examModalOpen = false;
        this.examFeedback = null;
        this.state.scrubToYear(yrData.year);
        this.onRenderRequest();
      });
    });

    // Bind Social Class Switcher
    body.querySelectorAll<HTMLButtonElement>('[data-class-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.activeClass = btn.dataset.classId as SocialClassId;
        this.onRenderRequest();
      });
    });

    // Bind Hotspot Pins
    body.querySelectorAll<HTMLButtonElement>('[data-hotspot-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const hid = btn.dataset.hotspotId!;
        this.selectedHotspotId = hid;
        this.examModalOpen = false;
        this.examFeedback = null;
        this.state.recordArtifactDiscovery(hid);
        this.onRenderRequest();
      });
    });

    // Bind Artifact-to-Exam Button
    body.querySelector('#btn-open-artifact-exam')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.examModalOpen = !this.examModalOpen;
      this.onRenderRequest();
    });

    // Bind Exam Options
    body.querySelectorAll<HTMLButtonElement>('[data-art-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.examFeedback?.hotspotId === activeHotspot.id && this.examFeedback.correct) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.artOpt);
        const correct = idx === activeHotspot.examQuestion.correctIndex;
        this.examFeedback = { hotspotId: activeHotspot.id, correct, chosenIndex: idx };
        if (correct) {
          this.state.awardSnapshotReward(
            activeHotspot.id,
            activeHotspot.examQuestion.shardsReward,
            `Artifact Exam Cleared: ${activeHotspot.title}`,
            true
          );
        } else {
          this.state.resetComboOnMistake();
        }
        this.onRenderRequest();
      });
    });
  }

  private renderHotspotPin(
    h: DioramaHotspot,
    selected: boolean,
    discovered: boolean,
    mastered: boolean
  ): string {
    const cat = CATEGORY_LABELS[h.category];
    return `
      <button
        class="es-hotspot-pin ${selected ? 'selected' : ''} ${discovered ? 'discovered' : ''} ${mastered ? 'mastered' : ''}"
        style="left:${h.x}%;top:${h.y}%;--pin-color:${cat.color}"
        data-hotspot-id="${h.id}"
        title="${escapeHtml(h.title)} (${cat.label})"
      >
        <span class="es-pin-pulse"></span>
        <span class="es-pin-ico">${h.icon}</span>
        <span class="es-pin-tag">${cat.label}${mastered ? ' ✓' : ''}</span>
      </button>
    `;
  }

  private renderDioramaSvg(kind: DioramaYearData['japanSceneKind'] | DioramaYearData['worldSceneKind']): string {
    // Rich stylized Neo-Museum 2D vector illustrations for each historical city
    switch (kind) {
      case 'kamakura':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <defs>
              <linearGradient id="sk_kam" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#13203d"/><stop offset="100%" stop-color="#2c3e5e"/>
              </linearGradient>
            </defs>
            <rect width="420" height="210" fill="url(#sk_kam)"/>
            <circle cx="345" cy="42" r="22" fill="#e8c574" opacity="0.25"/>
            <path d="M0 140 Q95 85 190 130 T420 120 L420 210 L0 210 Z" fill="#182742"/>
            <rect x="0" y="150" width="420" height="60" fill="#1e2d3b"/>
            <!-- Torii Gate -->
            <rect x="76" y="96" width="8" height="58" fill="#b84a39"/>
            <rect x="132" y="96" width="8" height="58" fill="#b84a39"/>
            <path d="M62 94 Q108 86 154 94 L150 102 Q108 96 66 102 Z" fill="#d15843"/>
            <rect x="72" y="110" width="72" height="6" fill="#b84a39"/>
            <!-- Warrior Estate Hall -->
            <polygon points="200,108 280,76 360,108" fill="#3a4b63" stroke="#e8c574" stroke-width="1.5"/>
            <rect x="218" y="108" width="124" height="46" fill="#233147" stroke="#9eb2cc" stroke-width="1"/>
            <rect x="242" y="118" width="22" height="36" fill="#e8c574" opacity="0.45"/>
            <rect x="296" y="118" width="22" height="36" fill="#e8c574" opacity="0.45"/>
            <line x1="0" y1="154" x2="420" y2="154" stroke="#e8c574" stroke-opacity="0.3"/>
          </svg>`;
      case 'acre_paris':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#101d36"/>
            <path d="M0 154 L420 154 L420 210 L0 210 Z" fill="#192a44"/>
            <!-- Gothic Cathedral Twin Towers -->
            <rect x="180" y="42" width="32" height="112" fill="#283c5c" stroke="#38bdf8" stroke-opacity="0.5"/>
            <rect x="244" y="42" width="32" height="112" fill="#283c5c" stroke="#38bdf8" stroke-opacity="0.5"/>
            <rect x="212" y="68" width="32" height="86" fill="#20324f"/>
            <circle cx="228" cy="96" r="11" fill="#38bdf8" opacity="0.55" stroke="#e8c574" stroke-width="1.5"/>
            <polygon points="228,24 222,68 234,68" fill="#38bdf8" opacity="0.7"/>
            <!-- Fortress Wall & Arch -->
            <rect x="30" y="106" width="120" height="48" fill="#223450"/>
            <path d="M55 154 L55 128 Q75 114 95 128 L95 154 Z" fill="#0d172b"/>
            <path d="M310 150 Q355 122 405 150 Z" fill="#263c5e"/>
            <path d="M356 126 L356 96 L380 110 L356 118" fill="#38bdf8" opacity="0.65"/>
          </svg>`;
      case 'sakai':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#141e38"/>
            <rect x="0" y="148" width="420" height="62" fill="#122d44"/>
            <!-- Warehouses & Castle Keep -->
            <rect x="28" y="102" width="88" height="48" fill="#283854" stroke="#e8c574" stroke-opacity="0.5"/>
            <polygon points="20,102 72,78 124,102" fill="#3c4c66"/>
            <rect x="140" y="92" width="76" height="58" fill="#23324a"/>
            <polygon points="132,92 178,66 224,92" fill="#465874"/>
            <!-- Nanban Ship Silhouette -->
            <path d="M265 152 L380 152 L365 172 L280 172 Z" fill="#6b4b32" stroke="#e8c574" stroke-width="1"/>
            <line x1="305" y1="84" x2="305" y2="152" stroke="#e8c574" stroke-width="2"/>
            <line x1="345" y1="92" x2="345" y2="152" stroke="#e8c574" stroke-width="2"/>
            <path d="M286 100 Q305 114 324 100 L320 132 Q305 140 290 132 Z" fill="#eef3fb" opacity="0.82"/>
            <path d="M330 106 Q345 118 362 106 L358 134 Q345 140 332 134 Z" fill="#f3e5ab" opacity="0.75"/>
          </svg>`;
      case 'lisbon_nuremberg':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#0f1d35"/>
            <rect x="0" y="152" width="420" height="58" fill="#162e49"/>
            <!-- Half-Timbered Nuremberg & Lisbon Tower -->
            <rect x="44" y="80" width="66" height="72" fill="#273b59" stroke="#38bdf8" stroke-opacity="0.4"/>
            <polygon points="38,80 77,46 116,80" fill="#8b4238"/>
            <rect x="132" y="96" width="72" height="56" fill="#213450"/>
            <polygon points="126,96 168,66 210,96" fill="#475c7a"/>
            <!-- Belem Watchtower & Astrolabe Glow -->
            <rect x="274" y="64" width="44" height="88" fill="#324766" stroke="#e8c574" stroke-opacity="0.6"/>
            <circle cx="364" cy="60" r="24" fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3"/>
            <circle cx="364" cy="60" r="10" fill="#e8c574" opacity="0.6"/>
          </svg>`;
      case 'edo_early':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <defs>
              <linearGradient id="sk_edo" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0f1933"/><stop offset="100%" stop-color="#2c3554"/>
              </linearGradient>
            </defs>
            <rect width="420" height="210" fill="url(#sk_edo)"/>
            <!-- Distant Mt. Fuji -->
            <polygon points="270,148 338,68 408,148" fill="#213456"/>
            <polygon points="319,90 338,68 358,90 347,96 338,88 329,96" fill="#eef3fb" opacity="0.8"/>
            <!-- Early Edo Castle Tenshu (pre-1657 Meireki Fire) -->
            <rect x="210" y="98" width="68" height="48" fill="#eef3fb" opacity="0.16"/>
            <polygon points="196,102 244,82 292,102" fill="#364866" stroke="#e8c574" stroke-width="1.2"/>
            <polygon points="208,82 244,64 280,82" fill="#364866" stroke="#e8c574" stroke-width="1.2"/>
            <!-- Machiya Row & Nihonbashi Arch -->
            <rect x="18" y="108" width="150" height="44" fill="#222f46" stroke="#e8c574" stroke-opacity="0.35"/>
            <polygon points="10,108 93,86 176,108" fill="#3a465c"/>
            <circle cx="48" cy="126" r="6" fill="#ff7a59" opacity="0.85"/>
            <circle cx="96" cy="126" r="6" fill="#ff7a59" opacity="0.85"/>
            <circle cx="142" cy="126" r="6" fill="#ff7a59" opacity="0.85"/>
            <!-- River & Wooden Bridge -->
            <rect x="0" y="152" width="420" height="58" fill="#12273f"/>
            <path d="M90 170 Q210 136 330 170" fill="none" stroke="#e8c574" stroke-width="6"/>
            <path d="M90 162 Q210 128 330 162" fill="none" stroke="#c89d45" stroke-width="2"/>
          </svg>`;
      case 'edo_kansei':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <defs>
              <linearGradient id="sk_edo_k" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0f1933"/><stop offset="100%" stop-color="#2c3554"/>
              </linearGradient>
            </defs>
            <rect width="420" height="210" fill="url(#sk_edo_k)"/>
            <!-- Distant Mt. Fuji -->
            <polygon points="270,148 338,68 408,148" fill="#213456"/>
            <polygon points="319,90 338,68 358,90 347,96 338,88 329,96" fill="#eef3fb" opacity="0.8"/>
            <!-- Edo Castle Stone Walls & Corner Yagura (Tenshu never rebuilt after 1657 fire) -->
            <polygon points="196,152 208,118 280,118 292,152" fill="#2a3a54" stroke="#e8c574" stroke-opacity="0.45"/>
            <rect x="218" y="98" width="44" height="20" fill="#eef3fb" opacity="0.18"/>
            <polygon points="210,100 240,86 270,100" fill="#364866" stroke="#e8c574" stroke-width="1.2"/>
            <!-- Machiya Row & Nihonbashi Arch -->
            <rect x="18" y="108" width="150" height="44" fill="#222f46" stroke="#e8c574" stroke-opacity="0.35"/>
            <polygon points="10,108 93,86 176,108" fill="#3a465c"/>
            <circle cx="48" cy="126" r="6" fill="#ff7a59" opacity="0.85"/>
            <circle cx="96" cy="126" r="6" fill="#ff7a59" opacity="0.85"/>
            <circle cx="142" cy="126" r="6" fill="#ff7a59" opacity="0.85"/>
            <!-- River & Wooden Bridge -->
            <rect x="0" y="152" width="420" height="58" fill="#12273f"/>
            <path d="M90 170 Q210 136 330 170" fill="none" stroke="#e8c574" stroke-width="6"/>
            <path d="M90 162 Q210 128 330 162" fill="none" stroke="#c89d45" stroke-width="2"/>
          </svg>`;
      case 'london_1603':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#101b33"/>
            <rect x="0" y="154" width="420" height="56" fill="#122940"/>
            <!-- Globe Theatre Polygon -->
            <polygon points="260,152 260,92 314,76 368,92 368,152" fill="#2a3a54" stroke="#38bdf8" stroke-opacity="0.6"/>
            <polygon points="254,92 314,70 374,92" fill="#5e4934"/>
            <line x1="314" y1="70" x2="314" y2="46" stroke="#e8c574" stroke-width="2"/>
            <polygon points="314,46 336,52 314,58" fill="#ff4d6d"/>
            <!-- Timber-Framed London Houses & Bridge -->
            <rect x="26" y="96" width="54" height="58" fill="#243550"/>
            <polygon points="20,96 53,68 86,96" fill="#465874"/>
            <rect x="92" y="104" width="60" height="50" fill="#20314a"/>
            <polygon points="86,104 122,76 158,104" fill="#3a4c68"/>
            <path d="M168 154 Q205 130 242 154" fill="none" stroke="#9eb2cc" stroke-width="4"/>
          </svg>`;
      case 'paris_1789':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#121c36"/>
            <rect x="0" y="154" width="420" height="56" fill="#1b2942"/>
            <!-- Bastille Towers & Tricolor Banner -->
            <rect x="220" y="60" width="30" height="94" fill="#2e3f5c" stroke="#38bdf8" stroke-opacity="0.45"/>
            <rect x="250" y="76" width="58" height="78" fill="#24344e"/>
            <rect x="308" y="60" width="30" height="94" fill="#2e3f5c" stroke="#38bdf8" stroke-opacity="0.45"/>
            <!-- Tricolor Flag -->
            <line x1="278" y1="34" x2="278" y2="76" stroke="#e8c574" stroke-width="2"/>
            <rect x="278" y="36" width="10" height="16" fill="#2563eb"/>
            <rect x="288" y="36" width="10" height="16" fill="#f8fafc"/>
            <rect x="298" y="36" width="10" height="16" fill="#ef4444"/>
            <!-- Parisian Mansard Boulevard -->
            <rect x="24" y="88" width="144" height="66" fill="#23334e"/>
            <polygon points="18,88 32,70 160,70 174,88" fill="#3b4d6b"/>
            <rect x="42" y="102" width="16" height="22" fill="#e8c574" opacity="0.55"/>
            <rect x="76" y="102" width="16" height="22" fill="#e8c574" opacity="0.55"/>
            <rect x="110" y="102" width="16" height="22" fill="#e8c574" opacity="0.55"/>
          </svg>`;
      case 'meiji_tokyo':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#101d38"/>
            <rect x="0" y="154" width="420" height="56" fill="#1b2b44"/>
            <!-- Ginza Brick Building + Gas Lamp -->
            <rect x="32" y="84" width="130" height="70" fill="#6b3438" stroke="#e8c574" stroke-opacity="0.55"/>
            <rect x="48" y="100" width="18" height="24" fill="#f3e5ab" opacity="0.65"/>
            <rect x="86" y="100" width="18" height="24" fill="#f3e5ab" opacity="0.65"/>
            <rect x="124" y="100" width="18" height="24" fill="#f3e5ab" opacity="0.65"/>
            <line x1="186" y1="88" x2="186" y2="154" stroke="#9eb2cc" stroke-width="2.5"/>
            <circle cx="186" cy="84" r="7" fill="#f3e5ab"/>
            <!-- Meiji Steam Locomotive Silhouette -->
            <rect x="236" y="122" width="110" height="28" rx="4" fill="#23334f" stroke="#e8c574" stroke-width="1.2"/>
            <rect x="316" y="98" width="12" height="24" fill="#23334f"/>
            <circle cx="326" cy="84" r="9" fill="#eef3fb" opacity="0.22"/>
            <circle cx="342" cy="74" r="12" fill="#eef3fb" opacity="0.16"/>
            <circle cx="258" cy="152" r="9" fill="#e8c574"/>
            <circle cx="290" cy="152" r="9" fill="#e8c574"/>
            <circle cx="324" cy="152" r="9" fill="#e8c574"/>
          </svg>`;
      case 'london_1868':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#0d1930"/>
            <rect x="0" y="154" width="420" height="56" fill="#142942"/>
            <!-- Big Ben & Parliament -->
            <rect x="284" y="34" width="32" height="120" fill="#2c3e5a" stroke="#38bdf8" stroke-opacity="0.5"/>
            <polygon points="282,34 300,12 318,34" fill="#3a5275"/>
            <circle cx="300" cy="60" r="10" fill="#f3e5ab"/>
            <rect x="176" y="96" width="108" height="58" fill="#233550"/>
            <!-- Iron Railway Arch -->
            <path d="M24 154 L24 114 Q86 84 148 114 L148 154" fill="none" stroke="#38bdf8" stroke-width="3"/>
            <rect x="44" y="132" width="84" height="18" fill="#38bdf8" opacity="0.35"/>
          </svg>`;
      case 'taisho_tokyo':
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#131936"/>
            <rect x="0" y="154" width="420" height="56" fill="#1e2742"/>
            <!-- Ginza Department Store & Clock Tower -->
            <rect x="42" y="64" width="120" height="90" fill="#2a3556" stroke="#e8c574" stroke-opacity="0.6"/>
            <rect x="86" y="42" width="32" height="22" fill="#384770" stroke="#e8c574"/>
            <circle cx="102" cy="53" r="6" fill="#f3e5ab"/>
            <!-- Taisho Streetcar & Neon Café -->
            <rect x="210" y="116" width="114" height="36" rx="5" fill="#7c2d3b" stroke="#e8c574" stroke-width="1.3"/>
            <rect x="222" y="124" width="18" height="14" fill="#f3e5ab" opacity="0.75"/>
            <rect x="250" y="124" width="18" height="14" fill="#f3e5ab" opacity="0.75"/>
            <rect x="278" y="124" width="18" height="14" fill="#f3e5ab" opacity="0.75"/>
            <line x1="0" y1="106" x2="420" y2="106" stroke="#38bdf8" stroke-opacity="0.4" stroke-dasharray="6 4"/>
          </svg>`;
      case 'ny_1923':
      default:
        return `
          <svg viewBox="0 0 420 210" class="es-scene-svg" aria-hidden="true">
            <rect width="420" height="210" fill="#0d1730"/>
            <rect x="0" y="154" width="420" height="56" fill="#162440"/>
            <!-- Art Deco Stepped Skyscrapers -->
            <rect x="44" y="54" width="52" height="100" fill="#223555" stroke="#38bdf8" stroke-opacity="0.45"/>
            <rect x="56" y="34" width="28" height="20" fill="#2c436b"/>
            <rect x="132" y="36" width="60" height="118" fill="#273d63" stroke="#e8c574" stroke-opacity="0.5"/>
            <rect x="148" y="18" width="28" height="18" fill="#335080"/>
            <line x1="162" y1="6" x2="162" y2="18" stroke="#e8c574" stroke-width="2"/>
            <!-- Suspension Bridge Span -->
            <path d="M224 154 L224 78 M344 154 L344 78" stroke="#9eb2cc" stroke-width="4"/>
            <path d="M224 84 Q284 134 344 84" fill="none" stroke="#38bdf8" stroke-width="2"/>
            <line x1="210" y1="136" x2="395" y2="136" stroke="#e8c574" stroke-width="3"/>
          </svg>`;
    }
  }

  // ==================== 2. CULTURAL & TECH CROSSOVER ====================

  private renderCrossover(body: HTMLElement): void {
    const item = CROSSOVER_ITEMS[this.crossoverIdx];
    const clearedSet = this.state.save.clearedSnapshotActivities;
    const isCleared = clearedSet.includes(item.id);
    const totalCleared = CROSSOVER_ITEMS.filter((c) => clearedSet.includes(c.id)).length;

    const dirs: Array<{ id: CrossoverDirection; label: string; sub: string }> = [
      { id: 'world_to_japan', label: '🌍 World → Japan 🇯🇵', sub: 'Imported & adapted' },
      { id: 'japan_to_world', label: '🇯🇵 Japan → World 🌍', sub: 'Exported influence' },
      { id: 'mutual', label: '🔄 Mutual / Relay', sub: 'Multi-way fusion' },
    ];

    body.innerHTML = `
      <div class="es-sub-head">
        <div>
          <div class="es-era-tag">CULTURAL & TECH CROSSOVER • MATCHING GAME (${totalCleared}/${CROSSOVER_ITEMS.length} MASTERED)</div>
          <h3 class="es-sub-title">Trace How Goods, Crops & Ideas Moved Between Japan and the World</h3>
        </div>
        <div class="es-item-nav">
          ${CROSSOVER_ITEMS.map(
            (c, idx) => `
            <button class="es-dot-btn ${idx === this.crossoverIdx ? 'active' : ''} ${clearedSet.includes(c.id) ? 'done' : ''}" data-cross-idx="${idx}" title="${c.title}">
              ${c.icon}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="es-crossover-card">
        <div class="es-cross-hero">
          <div class="es-cross-ico">${item.icon}</div>
          <div>
            <div class="es-cross-year">${item.yearLabel} ${isCleared ? '• ✓ MASTERED' : ''}</div>
            <h3 class="es-cross-name">${item.title} <span class="es-insp-jp">${renderRuby(item.jpTerm)}</span></h3>
            <div class="es-cross-route">Pathway Hint: ${item.routeLabel}</div>
          </div>
        </div>

        <div class="es-step-block">
          <div class="box-label">STEP 1: IDENTIFY THE DIRECTION OF CULTURAL / TECH FLOW</div>
          <div class="es-dir-grid">
            ${dirs
              .map(
                (d) => `
              <button class="es-choice-card ${this.crossoverSelectedDir === d.id ? 'selected' : ''}" data-cross-dir="${d.id}">
                <div class="es-choice-main">${d.label}</div>
                <div class="es-choice-sub">${d.sub}</div>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="es-step-block">
          <div class="box-label">STEP 2: MATCH THE HISTORICAL IMPACT</div>
          <div class="quiz-options">
            ${item.impactChoices
              .map(
                (imp, idx) => `
              <button class="quiz-opt ${this.crossoverSelectedImpact === idx ? 'opt-selected' : ''}" data-cross-imp="${idx}">
                ${imp}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="es-action-row">
          <button id="btn-cross-verify" class="btn-primary-gold" ${this.crossoverSelectedDir && this.crossoverSelectedImpact !== null ? '' : 'disabled'}>
            Verify Crossover Match (+45 Shards)
          </button>
          <button id="btn-cross-next" class="hud-btn">Next Artifact →</button>
        </div>

        ${
          this.crossoverFeedback
            ? `
          <div class="quiz-explain ${this.crossoverFeedback.ok ? 'exp-ok' : 'exp-err'}">
            <b>${this.crossoverFeedback.ok ? '✓ Crossover Verified!' : '✕ Re-check Direction or Impact:'}</b>
            ${this.crossoverFeedback.text}
          </div>
        `
            : ''
        }
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-cross-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.crossoverIdx = Number(btn.dataset.crossIdx);
        this.crossoverSelectedDir = null;
        this.crossoverSelectedImpact = null;
        this.crossoverFeedback = null;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-cross-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.crossoverSelectedDir = btn.dataset.crossDir as CrossoverDirection;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-cross-imp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.crossoverSelectedImpact = Number(btn.dataset.crossImp);
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-cross-verify')?.addEventListener('click', () => {
      if (this.crossoverFeedback?.ok) return;
      this.audio.unlock();
      const dirOk = this.crossoverSelectedDir === item.direction;
      const impOk = this.crossoverSelectedImpact === item.correctImpactIndex;
      if (dirOk && impOk) {
        this.crossoverFeedback = { ok: true, text: item.textbookNote };
        this.state.awardSnapshotReward(item.id, 45, `Crossover Mastered: ${item.title}`);
      } else {
        this.crossoverFeedback = {
          ok: false,
          text: !dirOk
            ? `Check the movement direction! Hint: ${item.routeLabel}.`
            : 'Direction is spot-on, but check which historical impact matches this item!',
        };
        this.state.resetComboOnMistake();
      }
      this.onRenderRequest();
    });

    body.querySelector('#btn-cross-next')?.addEventListener('click', () => {
      this.audio.playClick();
      this.crossoverIdx = (this.crossoverIdx + 1) % CROSSOVER_ITEMS.length;
      this.crossoverSelectedDir = null;
      this.crossoverSelectedImpact = null;
      this.crossoverFeedback = null;
      this.onRenderRequest();
    });
  }

  // ==================== 3. ART & ARCHITECTURE MIRROR ====================

  private renderArtMirror(body: HTMLElement): void {
    const pair = ART_MIRROR_PAIRS[this.mirrorIdx];
    const clearedSet = this.state.save.clearedSnapshotActivities;
    const isCleared = clearedSet.includes(pair.id);
    const fb = this.mirrorFeedback?.pairId === pair.id ? this.mirrorFeedback : null;
    const pairCluesFound = pair.clues.filter((c) => this.inspectedClueIds.has(c.id)).length;

    body.innerHTML = `
      <div class="es-sub-head">
        <div>
          <div class="es-era-tag">ART & ARCHITECTURE MIRROR • ${pair.eraSpan} ${isCleared ? '• ✓ CURATED' : ''}</div>
          <h3 class="es-sub-title">${pair.title}</h3>
        </div>
        <div class="es-pill-row">
          ${ART_MIRROR_PAIRS.map(
            (p, idx) => `
            <button class="es-year-pill ${idx === this.mirrorIdx ? 'active' : ''}" data-mirror-idx="${idx}">
              ${p.leftTitle.split(' ')[0]} vs ${p.rightTitle.split(' ')[0]}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="es-diorama-split">
        <div class="es-mirror-plate frame-gold">
          <div class="es-diorama-caption">
            <span>🇯🇵 ${pair.leftTitle} ${renderRuby(pair.leftJp)}</span>
            <span class="es-cap-hint">Inspect 🔍 clues</span>
          </div>
          <div class="es-diorama-canvas">
            ${this.renderArtPlateSvg(pair.leftStyleId)}
            ${pair.clues
              .filter((c) => c.side === 'left')
              .map(
                (c) => `
              <button class="es-loupe-pin ${this.inspectedClueIds.has(c.id) ? 'inspected' : ''}" style="left:${c.x}%;top:${c.y}%" data-clue-id="${c.id}">
                🔍 ${c.label}
              </button>
            `
              )
              .join('')}
          </div>
          <p class="es-plate-summary">${pair.leftSummary}</p>
        </div>

        <div class="es-mirror-plate frame-cyan">
          <div class="es-diorama-caption">
            <span>🌍 ${pair.rightTitle} (${pair.rightRegion})</span>
            <span class="es-cap-hint">Inspect 🔍 clues</span>
          </div>
          <div class="es-diorama-canvas">
            ${this.renderArtPlateSvg(pair.rightStyleId)}
            ${pair.clues
              .filter((c) => c.side === 'right')
              .map(
                (c) => `
              <button class="es-loupe-pin ${this.inspectedClueIds.has(c.id) ? 'inspected' : ''}" style="left:${c.x}%;top:${c.y}%" data-clue-id="${c.id}">
                🔍 ${c.label}
              </button>
            `
              )
              .join('')}
          </div>
          <p class="es-plate-summary">${pair.rightSummary}</p>
        </div>
      </div>

      ${
        this.activeClue
          ? `
        <div class="es-clue-callout">
          <span class="es-lens-k">🔍 VISUAL CLUE (${pairCluesFound}/${pair.clues.length} INSPECTED): ${this.activeClue.label}</span>
          <p>${this.activeClue.detail}</p>
        </div>
      `
          : `<div class="es-clue-callout muted">Tap the 🔍 Visual Clue loupes on both art plates (${pairCluesFound}/${pair.clues.length} inspected) to examine shared stylistic DNA.</div>`
      }

      <div class="quiz-box">
        <div class="box-label">CURATOR MIRROR CHALLENGE • +50 SHARDS</div>
        <div class="quiz-prompt">${pair.challengePrompt}</div>
        <div class="quiz-options">
          ${pair.challengeOptions
            .map((opt, idx) => {
              let cls = 'quiz-opt';
              if (fb) {
                if (idx === pair.correctIndex) cls += ' opt-correct';
                else if (idx === fb.chosenIndex && !fb.ok) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-mirror-opt="${idx}">${opt}</button>`;
            })
            .join('')}
        </div>
        ${
          fb
            ? `<div class="quiz-explain ${fb.ok ? 'exp-ok' : 'exp-err'}">${pair.curatorExplanation}</div>`
            : ''
        }
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-mirror-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.mirrorIdx = Number(btn.dataset.mirrorIdx);
        this.activeClue = null;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-clue-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const cid = btn.dataset.clueId!;
        this.inspectedClueIds.add(cid);
        this.activeClue = pair.clues.find((c) => c.id === cid) ?? null;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-mirror-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.mirrorFeedback?.pairId === pair.id && this.mirrorFeedback.ok) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.mirrorOpt);
        const ok = idx === pair.correctIndex;
        this.mirrorFeedback = { pairId: pair.id, ok, chosenIndex: idx };
        if (ok) {
          this.state.awardSnapshotReward(pair.id, 50, `Gallery Mirror Curated: ${pair.leftTitle}`);
        } else {
          this.state.resetComboOnMistake();
        }
        this.onRenderRequest();
      });
    });
  }

  private renderArtPlateSvg(styleId: ArtMirrorPair['leftStyleId'] | ArtMirrorPair['rightStyleId']): string {
    switch (styleId) {
      case 'genroku':
        return `<svg viewBox="0 0 400 180" class="es-scene-svg"><rect width="400" height="180" fill="#2b2112"/><rect x="14" y="14" width="372" height="152" fill="#8f6c28" opacity="0.35" stroke="#e8c574" stroke-width="2"/><path d="M20 130 Q100 45 200 110 T380 80" fill="none" stroke="#38bdf8" stroke-width="14" opacity="0.75"/><path d="M20 148 Q120 72 220 128 T380 100" fill="none" stroke="#e8c574" stroke-width="5"/><circle cx="310" cy="56" r="24" fill="#d94848" opacity="0.78"/></svg>`;
      case 'baroque':
        return `<svg viewBox="0 0 400 180" class="es-scene-svg"><rect width="400" height="180" fill="#13192e"/><circle cx="140" cy="70" r="56" fill="#e8c574" opacity="0.22"/><path d="M60 164 L60 70 Q200 10 340 70 L340 164" fill="none" stroke="#e8c574" stroke-width="4"/><path d="M100 164 L100 90 Q200 44 300 90 L300 164" fill="none" stroke="#38bdf8" stroke-width="2.5"/><polygon points="200,34 212,68 248,68 218,88 228,122 200,102 172,122 182,88 152,68 188,68" fill="#e8c574" opacity="0.65"/></svg>`;
      case 'momoyama':
        return `<svg viewBox="0 0 400 180" class="es-scene-svg"><rect width="400" height="180" fill="#1d1812"/><polygon points="100,154 140,118 260,118 300,154" fill="#3a4a63"/><polygon points="120,118 200,82 280,118" fill="#2a3950" stroke="#e8c574" stroke-width="2"/><polygon points="145,82 200,50 255,82" fill="#2a3950" stroke="#e8c574" stroke-width="2"/><circle cx="200" cy="44" r="7" fill="#e8c574"/><path d="M30 154 L90 120 M370 154 L310 120" stroke="#e8c574" stroke-width="3" opacity="0.6"/></svg>`;
      case 'renaissance':
        return `<svg viewBox="0 0 400 180" class="es-scene-svg"><rect width="400" height="180" fill="#121c34"/><path d="M120 116 Q200 22 280 116 Z" fill="#2b4266" stroke="#38bdf8" stroke-width="2"/><rect x="90" y="116" width="220" height="46" fill="#213452" stroke="#e8c574" stroke-opacity="0.6"/><line x1="200" y1="116" x2="20" y2="176" stroke="#38bdf8" stroke-opacity="0.35"/><line x1="200" y1="116" x2="380" y2="176" stroke="#38bdf8" stroke-opacity="0.35"/></svg>`;
      case 'taisho':
        return `<svg viewBox="0 0 400 180" class="es-scene-svg"><rect width="400" height="180" fill="#1b1830"/><rect x="80" y="42" width="240" height="118" fill="#2b3354" stroke="#e8c574" stroke-width="2"/><path d="M140 160 L140 92 Q200 58 260 92 L260 160 Z" fill="#c084fc" opacity="0.35" stroke="#e8c574"/><rect x="104" y="64" width="22" height="34" fill="#38bdf8" opacity="0.5"/><rect x="274" y="64" width="22" height="34" fill="#38bdf8" opacity="0.5"/></svg>`;
      case 'artdeco':
        return `<svg viewBox="0 0 400 180" class="es-scene-svg"><rect width="400" height="180" fill="#0d172c"/><polygon points="200,16 236,68 256,68 256,162 144,162 144,68 164,68" fill="#1f3454" stroke="#e8c574" stroke-width="2"/><path d="M60 162 L120 100 L180 162 M220 162 L280 100 L340 162" fill="none" stroke="#38bdf8" stroke-width="2.5" opacity="0.7"/></svg>`;
      case 'higashiyama':
        return `<svg viewBox="0 0 400 180" class="es-scene-svg"><rect width="400" height="180" fill="#1b2230"/><path d="M20 130 Q110 70 210 118 T385 95" fill="none" stroke="#cbd5e1" stroke-width="3" opacity="0.45"/><rect x="144" y="76" width="112" height="62" fill="#2b3547" stroke="#e8c574" stroke-opacity="0.5"/><polygon points="128,76 200,48 272,76" fill="#3d4b63"/><line x1="30" y1="154" x2="370" y2="154" stroke="#e2e8f0" stroke-dasharray="8 6" opacity="0.5"/></svg>`;
      case 'northern_ren':
      default:
        return `<svg viewBox="0 0 400 180" class="es-scene-svg"><rect width="400" height="180" fill="#121e33"/><polygon points="120,158 120,76 150,76 150,56 180,56 180,38 220,38 220,56 250,56 250,76 280,76 280,158" fill="#293d5c" stroke="#38bdf8" stroke-opacity="0.6"/><circle cx="200" cy="108" r="24" fill="#e8c574" opacity="0.45" stroke="#f3e5ab" stroke-width="2"/></svg>`;
    }
  }

  // ==================== 4. DAILY NEWSPAPER GENERATOR ====================

  private renderNewspaper(body: HTMLElement): void {
    const ed = NEWSPAPER_EDITIONS[this.newspaperIdx];
    const clearedSet = this.state.save.clearedSnapshotActivities;
    const isCleared = clearedSet.includes(ed.id);
    const fb = this.newspaperFeedback?.editionId === ed.id ? this.newspaperFeedback : null;

    body.innerHTML = `
      <div class="es-sub-head">
        <div>
          <div class="es-era-tag">DAILY NEWSPAPER GENERATOR • ${ed.eraTag} ${isCleared ? '• ✓ ARCHIVED' : ''}</div>
          <h3 class="es-sub-title">Simultaneous Front Pages — ${ed.monthLabel}</h3>
        </div>
        <div class="es-pill-row">
          ${NEWSPAPER_EDITIONS.map(
            (n, idx) => `
            <button class="es-year-pill ${idx === this.newspaperIdx ? 'active' : ''}" data-news-idx="${idx}">
              ${n.year}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="es-broadsheet-split">
        <article class="es-paper paper-jp">
          <div class="es-paper-top">
            <span class="es-paper-city">${ed.japanPaper.cityTag}</span>
            <span class="es-paper-date">${ed.japanPaper.dateLine}</span>
          </div>
          <div class="es-masthead">${ed.japanPaper.masthead}</div>
          <div class="es-masthead-sub">${ed.japanPaper.mastheadSub}</div>
          <hr class="es-paper-rule"/>
          <h4 class="es-headline">${ed.japanPaper.leadHeadline}</h4>
          <p class="es-deck">${ed.japanPaper.leadDeck}</p>
          <p class="es-article-body">${ed.japanPaper.leadBody}</p>
          <div class="es-side-dispatch">
            <div class="es-side-title">✦ ${ed.japanPaper.sideDispatchTitle}</div>
            <p>${ed.japanPaper.sideDispatchBody}</p>
          </div>
          <div class="es-paper-ticker">
            <b>${ed.japanPaper.tickerLabel}:</b> ${ed.japanPaper.tickerValue}
          </div>
        </article>

        <article class="es-paper paper-wd">
          <div class="es-paper-top">
            <span class="es-paper-city city-cyan">${ed.worldPaper.cityTag}</span>
            <span class="es-paper-date">${ed.worldPaper.dateLine}</span>
          </div>
          <div class="es-masthead">${ed.worldPaper.masthead}</div>
          <div class="es-masthead-sub">${ed.worldPaper.mastheadSub}</div>
          <hr class="es-paper-rule"/>
          <h4 class="es-headline">${ed.worldPaper.leadHeadline}</h4>
          <p class="es-deck">${ed.worldPaper.leadDeck}</p>
          <p class="es-article-body">${ed.worldPaper.leadBody}</p>
          <div class="es-side-dispatch">
            <div class="es-side-title">✦ ${ed.worldPaper.sideDispatchTitle}</div>
            <p>${ed.worldPaper.sideDispatchBody}</p>
          </div>
          <div class="es-paper-ticker">
            <b>${ed.worldPaper.tickerLabel}:</b> ${ed.worldPaper.tickerValue}
          </div>
        </article>
      </div>

      <div class="quiz-box">
        <div class="box-label">CROSS-HEADLINE SYNTHESIS CHECK • +${ed.synthesisQuestion.shardsReward} SHARDS</div>
        <div class="quiz-prompt">${ed.synthesisQuestion.promptHtml}</div>
        <div class="quiz-options">
          ${ed.synthesisQuestion.options
            .map((opt, idx) => {
              let cls = 'quiz-opt';
              if (fb) {
                if (idx === ed.synthesisQuestion.correctIndex) cls += ' opt-correct';
                else if (idx === fb.chosenIndex && !fb.ok) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-news-opt="${idx}">${opt}</button>`;
            })
            .join('')}
        </div>
        ${
          fb
            ? `<div class="quiz-explain ${fb.ok ? 'exp-ok' : 'exp-err'}">${ed.synthesisQuestion.explanationHtml}</div>`
            : ''
        }
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-news-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.newspaperIdx = Number(btn.dataset.newsIdx);
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-news-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.newspaperFeedback?.editionId === ed.id && this.newspaperFeedback.ok) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.newsOpt);
        const ok = idx === ed.synthesisQuestion.correctIndex;
        this.newspaperFeedback = { editionId: ed.id, ok, chosenIndex: idx };
        if (ok) {
          this.state.awardSnapshotReward(
            ed.id,
            ed.synthesisQuestion.shardsReward,
            `Front Page Synthesized (${ed.year})`
          );
        } else {
          this.state.resetComboOnMistake();
        }
        this.onRenderRequest();
      });
    });
  }

  // ==================== 5. TRADE ROUTE SIMULATOR ====================

  private renderTradeSimulator(body: HTMLElement): void {
    const m = TRADE_ROUTE_MISSIONS[this.tradeMissionIdx];
    const currentPortId = this.tradePath[this.tradePath.length - 1];
    const outgoing = m.edges.filter((e) => e.from === currentPortId);
    const clearedSet = this.state.save.clearedSnapshotActivities;

    body.innerHTML = `
      <div class="es-sub-head">
        <div>
          <div class="es-era-tag">TRADE ROUTE SIMULATOR • ${m.yearLabel} ${clearedSet.includes(m.id) ? '• ✓ ROUTE MASTERED' : ''}</div>
          <h3 class="es-sub-title">${m.commodityIcon} ${m.title}</h3>
        </div>
        <div class="es-pill-row">
          ${TRADE_ROUTE_MISSIONS.map(
            (tm, idx) => `
            <button class="es-year-pill ${idx === this.tradeMissionIdx ? 'active' : ''}" data-trade-idx="${idx}">
              ${tm.commodityIcon} ${tm.yearLabel}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="es-trade-hud">
        <div class="es-trade-stat"><span>CARGO</span><b>${m.commodity}</b></div>
        <div class="es-trade-stat"><span>BUDGET</span><b class="${this.tradeBudget < 25 ? 'txt-crimson' : 'txt-gold'}">${this.tradeBudget} ${m.currencyName}</b></div>
        <div class="es-trade-stat"><span>HULL INTEGRITY</span><b class="${this.tradeHull <= 1 ? 'txt-crimson' : 'txt-cyan'}">${'🛡'.repeat(Math.max(0, this.tradeHull))} (${this.tradeHull}/${m.startHull})</b></div>
        <button id="btn-trade-reset" class="mini-cyan-btn">↺ Reset Voyage</button>
      </div>

      <p class="es-trade-brief">${m.briefing}</p>

      <div class="es-trade-map-wrap">
        <svg viewBox="0 0 640 315" class="es-trade-svg">
          <defs>
            <linearGradient id="oceanGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#08162b"/><stop offset="100%" stop-color="#0f2847"/>
            </linearGradient>
          </defs>
          <rect width="640" height="315" fill="url(#oceanGrad)"/>
          <!-- Stylized Eurasia / Asia-Pacific Coastlines -->
          <path d="M40 40 L260 30 L420 55 L480 120 L410 175 L350 200 L290 155 L210 185 L140 165 L90 120 Z" fill="#182d4a" stroke="#38bdf8" stroke-opacity="0.22"/>
          <path d="M510 78 Q555 82 562 128 Q535 142 512 115 Z" fill="#2b3d59" stroke="#e8c574" stroke-opacity="0.5"/>
          <path d="M165 205 L235 210 L215 280 L175 265 Z" fill="#182d4a" stroke="#38bdf8" stroke-opacity="0.2"/>
          <path d="M395 235 L495 245 L475 288 L410 272 Z" fill="#182d4a" stroke="#38bdf8" stroke-opacity="0.2"/>

          <!-- Route Edges -->
          ${m.edges
            .map((e) => {
              const p1 = m.ports.find((p) => p.id === e.from)!;
              const p2 = m.ports.find((p) => p.id === e.to)!;
              const traversed =
                this.tradePath.includes(e.from) &&
                this.tradePath.includes(e.to) &&
                Math.abs(this.tradePath.indexOf(e.from) - this.tradePath.indexOf(e.to)) === 1;
              const stroke = e.blocked
                ? '#ff4d6d'
                : traversed
                ? '#2ce69b'
                : e.hullRisk > 0
                ? '#f59e0b'
                : '#38bdf8';
              const dash = e.blocked ? '5 4' : traversed ? 'none' : '4 3';
              return `
                <line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${stroke}" stroke-width="${traversed ? 3.5 : 2}" stroke-dasharray="${dash}" opacity="${traversed ? 1 : 0.72}"/>
                <text x="${(p1.x + p2.x) / 2}" y="${(p1.y + p2.y) / 2 - 5}" fill="${stroke}" font-size="9.5" text-anchor="middle" font-weight="700">
                  ${e.blocked ? '⛔ BLOCKADE' : `-${e.cost}${e.hullRisk > 0 ? ` ⚠-${e.hullRisk}` : ''}`}
                </text>
              `;
            })
            .join('')}

          <!-- Port Nodes -->
          ${m.ports
            .map((p) => {
              const isCur = p.id === currentPortId;
              const isVisited = this.tradePath.includes(p.id);
              const fill =
                p.role === 'destination'
                  ? '#2ce69b'
                  : p.role === 'origin'
                  ? '#e8c574'
                  : isVisited
                  ? '#38bdf8'
                  : '#1e3554';
              return `
                <g class="es-port-node" data-svg-port="${p.id}" style="cursor:pointer">
                  ${isCur ? `<circle cx="${p.x}" cy="${p.y}" r="14" fill="none" stroke="#e8c574" stroke-width="2" stroke-dasharray="3 2"/>` : ''}
                  <circle cx="${p.x}" cy="${p.y}" r="8" fill="${fill}" stroke="#eef3fb" stroke-width="1.5"/>
                  <text x="${p.x}" y="${p.y + 20}" fill="#eef3fb" font-size="10.5" text-anchor="middle" font-weight="700">${p.name}</text>
                </g>
              `;
            })
            .join('')}
        </svg>
      </div>

      <div class="es-trade-log ${this.tradeStatus === 'won' ? 'log-win' : this.tradeStatus === 'lost' ? 'log-loss' : ''}">
        ${this.tradeLog}
      </div>

      ${
        this.tradeStatus === 'playing'
          ? `
        <div class="es-trade-actions">
          <span class="es-ctrl-label">SAIL TO NEXT PORT:</span>
          <div class="es-pill-row">
            ${outgoing
              .map((e) => {
                const dest = m.ports.find((p) => p.id === e.to)!;
                return `
                  <button class="es-route-btn ${e.blocked ? 'route-blocked' : ''}" data-sail-to="${e.to}">
                    <b>→ ${dest.name}</b>
                    <span>${e.blocked ? '⛔ Blocked' : `Cost: ${e.cost} • ${e.hazardTag ?? 'Clear'}`}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `
          : `
        <div class="quiz-explain ${this.tradeStatus === 'won' ? 'exp-ok' : 'exp-err'}">
          <b>${this.tradeStatus === 'won' ? '⚓ Cargo Delivered!' : '⛵ Voyage Failed — Try a Safer Route!'}</b>
          ${m.historicalTakeaway}
        </div>
      `
      }
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-trade-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.initTradeMission(Number(btn.dataset.tradeIdx));
        this.onRenderRequest();
      });
    });

    body.querySelector('#btn-trade-reset')?.addEventListener('click', () => {
      this.audio.playClick();
      this.initTradeMission(this.tradeMissionIdx);
      this.onRenderRequest();
    });

    const handleSail = (toPortId: string) => {
      if (this.tradeStatus !== 'playing') return;
      const edge = outgoing.find((e) => e.to === toPortId);
      if (!edge) return;
      this.audio.unlock();
      if (edge.blocked) {
        this.audio.playWrong();
        this.tradeLog = `⛔ BLOCKADE: ${edge.blockReason ?? 'Route closed by historical edict! Choose another port.'}`;
        this.onRenderRequest();
        return;
      }
      this.tradeBudget -= edge.cost;
      this.tradeHull -= edge.hullRisk;
      const outOfBudget = this.tradeBudget < 0;
      const outOfHull = this.tradeHull <= 0;
      this.tradeBudget = Math.max(0, this.tradeBudget);
      this.tradeHull = Math.max(0, this.tradeHull);
      this.tradePath.push(toPortId);
      const dest = m.ports.find((p) => p.id === toPortId)!;

      if (outOfBudget || outOfHull) {
        this.tradeStatus = 'lost';
        this.tradeLog = `Ship stranded near ${dest.name}! Out of ${outOfBudget ? m.currencyName : 'Hull Integrity'}. Reset and dodge tariffs/storms!`;
        this.state.resetComboOnMistake();
      } else if (toPortId === m.destinationId) {
        this.tradeStatus = 'won';
        this.tradeLog = `🎉 Delivered ${m.commodity} to ${dest.name} with ${this.tradeBudget} ${m.currencyName} profit!`;
        this.state.awardSnapshotReward(m.id, 55, `Trade Route Cleared: ${m.title}`);
      } else {
        const nextEdges = m.edges.filter((e) => e.from === toPortId && !e.blocked);
        const canContinue = nextEdges.some((e) => e.cost <= this.tradeBudget && e.hullRisk < this.tradeHull);
        if (nextEdges.length === 0 || !canContinue) {
          this.tradeStatus = 'lost';
          this.tradeLog = `Stranded at ${dest.name}! No affordable or seaworthy onward routes remain. Reset and choose a safer corridor!`;
          this.state.resetComboOnMistake();
        } else {
          this.audio.playClick();
          this.tradeLog = `Arrived at ${dest.name} (${edge.hazardTag ?? 'Clear passage'}). Choose your next leg!`;
        }
      }
      this.onRenderRequest();
    };

    body.querySelectorAll<HTMLButtonElement>('[data-sail-to]').forEach((btn) => {
      btn.addEventListener('click', () => handleSail(btn.dataset.sailTo!));
    });
    body.querySelectorAll<SVGGElement>('[data-svg-port]').forEach((g) => {
      g.addEventListener('click', () => handleSail(g.dataset.svgPort!));
    });
  }

  // ==================== 6. SOUND & INVENTION LAB ====================

  private renderInventionLab(body: HTMLElement): void {
    const inv = INVENTION_DISCOVERIES[this.inventionIdx];
    const clearedSet = this.state.save.clearedSnapshotActivities;
    const isCleared = clearedSet.includes(inv.id);
    const activePart = inv.parts.find((p) => p.id === this.selectedPartId) ?? inv.parts[0];
    const fb = this.inventionFeedback?.invId === inv.id ? this.inventionFeedback : null;

    body.innerHTML = `
      <div class="es-sub-head">
        <div>
          <div class="es-era-tag">SOUND & INVENTION LAB • INTERACTIVE BLUEPRINT ${isCleared ? '• ✓ UNLOCKED' : ''}</div>
          <h3 class="es-sub-title">${inv.title} <span class="es-insp-jp">${renderRuby(inv.jpTerm)}</span></h3>
        </div>
        <div class="es-pill-row">
          ${INVENTION_DISCOVERIES.map(
            (item, idx) => `
            <button class="es-year-pill ${idx === this.inventionIdx ? 'active' : ''}" data-inv-idx="${idx}">
              ${item.title.split(' ')[0]}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="es-inv-grid">
        <div class="es-inv-stage">
          <div class="es-inv-blueprint-wrap" style="perspective: 700px;">
            <div class="es-inv-blueprint-3d" style="transform: rotateY(${this.inventionAngle}deg) rotateX(6deg);">
              ${this.renderInventionBlueprintSvg(inv)}
              ${inv.parts
                .map(
                  (pt) => `
                <button class="es-part-pin ${pt.id === activePart.id ? 'active' : ''}" style="left:${pt.x}%;top:${pt.y}%" data-part-id="${pt.id}">
                  ✦ ${pt.label}
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="es-inv-controls">
            <label class="es-rotate-label">
              <span>3D Inspect Angle (${this.inventionAngle}°)</span>
              <input type="range" id="inv-angle-slider" min="-35" max="35" value="${this.inventionAngle}" />
            </label>
            <button id="btn-play-inv-sound" class="btn-primary-gold btn-sm ${this.soundPlaying ? 'playing' : ''}">
              ${this.soundPlaying ? '🔊 Playing Synth...' : `▶ Play: ${inv.soundLabel}`}
            </button>
          </div>

          <div class="es-eq-bars ${this.soundPlaying ? 'active' : ''}" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
          </div>

          <div class="es-clue-callout">
            <span class="es-lens-k">⚙ MECHANISM NOTE — ${activePart.label}:</span>
            <p>${activePart.note}</p>
          </div>
        </div>

        <div class="es-inv-info">
          <div class="es-adopt-box">
            <div class="box-label">WORLD ORIGIN → JAPANESE ADOPTION TIMELINE</div>
            <div class="es-adopt-meta">
              <div><b>World Origin (${inv.worldYear}):</b> ${inv.worldOrigin}</div>
              <div><b>Japan Adoption (${inv.japanYear}):</b> ${inv.japanAdoption}</div>
            </div>
            <div class="es-mini-timeline">
              ${inv.timelineSteps
                .map(
                  (st) => `
                <div class="es-tl-step">
                  <span class="es-tl-yr">${st.year}</span>
                  <span class="es-tl-txt">${st.label}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="quiz-box">
            <div class="box-label">INVENTION DISCOVERY CHECK • +${inv.quiz.shardsReward} SHARDS</div>
            <div class="quiz-prompt">${inv.quiz.promptHtml}</div>
            <div class="quiz-options">
              ${inv.quiz.options
                .map((opt, idx) => {
                  let cls = 'quiz-opt';
                  if (fb) {
                    if (idx === inv.quiz.correctIndex) cls += ' opt-correct';
                    else if (idx === fb.chosenIndex && !fb.ok) cls += ' opt-wrong';
                  }
                  return `<button class="${cls}" data-inv-opt="${idx}">${opt}</button>`;
                })
                .join('')}
            </div>
            ${
              fb
                ? `<div class="quiz-explain ${fb.ok ? 'exp-ok' : 'exp-err'}">${inv.quiz.explanationHtml}</div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-inv-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.inventionIdx = Number(btn.dataset.invIdx);
        this.selectedPartId = INVENTION_DISCOVERIES[this.inventionIdx].parts[0].id;
        this.soundPlaying = false;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-part-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.selectedPartId = btn.dataset.partId!;
        this.onRenderRequest();
      });
    });

    const slider = body.querySelector<HTMLInputElement>('#inv-angle-slider');
    slider?.addEventListener('input', () => {
      this.inventionAngle = Number(slider.value);
      const model = body.querySelector<HTMLElement>('.es-inv-blueprint-3d');
      if (model) {
        model.style.transform = `rotateY(${this.inventionAngle}deg) rotateX(6deg)`;
      }
      const lbl = body.querySelector<HTMLElement>('.es-rotate-label span');
      if (lbl) lbl.textContent = `3D Inspect Angle (${this.inventionAngle}°)`;
    });

    body.querySelector('#btn-play-inv-sound')?.addEventListener('click', () => {
      this.audio.playInventionSound(inv.soundKind);
      this.soundPlaying = true;
      this.soundTimer = 1.6;
      this.onRenderRequest();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-inv-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.inventionFeedback?.invId === inv.id && this.inventionFeedback.ok) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.invOpt);
        const ok = idx === inv.quiz.correctIndex;
        this.inventionFeedback = { invId: inv.id, ok, chosenIndex: idx };
        if (ok) {
          this.state.awardSnapshotReward(inv.id, inv.quiz.shardsReward, `Invention Unlocked: ${inv.title}`);
        } else {
          this.state.resetComboOnMistake();
        }
        this.onRenderRequest();
      });
    });
  }

  private renderInventionBlueprintSvg(inv: InventionItem): string {
    const grid = `<pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#38bdf8" stroke-opacity="0.14" stroke-width="1"/></pattern><rect width="340" height="190" fill="#091529"/><rect width="340" height="190" fill="url(#bpGrid)"/>`;
    if (inv.soundKind === 'press') {
      return `<svg viewBox="0 0 340 190" class="es-scene-svg">${grid}<rect x="92" y="24" width="14" height="142" fill="none" stroke="#e8c574" stroke-width="2.5"/><rect x="234" y="24" width="14" height="142" fill="none" stroke="#e8c574" stroke-width="2.5"/><rect x="86" y="24" width="168" height="16" fill="#1e3554" stroke="#e8c574" stroke-width="2"/><line x1="170" y1="40" x2="170" y2="92" stroke="#38bdf8" stroke-width="6" stroke-dasharray="4 3"/><rect x="122" y="92" width="96" height="16" fill="#38bdf8" opacity="0.35" stroke="#38bdf8" stroke-width="2"/><rect x="112" y="130" width="116" height="20" fill="#e8c574" opacity="0.25" stroke="#e8c574" stroke-width="2"/></svg>`;
    }
    if (inv.soundKind === 'steam') {
      return `<svg viewBox="0 0 340 190" class="es-scene-svg">${grid}<rect x="82" y="64" width="166" height="58" rx="14" fill="#183252" stroke="#38bdf8" stroke-width="2.2"/><rect x="230" y="28" width="20" height="40" fill="#183252" stroke="#e8c574" stroke-width="2"/><rect x="54" y="48" width="46" height="74" fill="#213d60" stroke="#e8c574" stroke-width="2"/><circle cx="112" cy="142" r="22" fill="none" stroke="#e8c574" stroke-width="3"/><circle cx="172" cy="142" r="22" fill="none" stroke="#e8c574" stroke-width="3"/><circle cx="228" cy="142" r="16" fill="none" stroke="#38bdf8" stroke-width="2.5"/><line x1="112" y1="142" x2="228" y2="142" stroke="#38bdf8" stroke-width="3"/></svg>`;
    }
    if (inv.soundKind === 'telegraph') {
      return `<svg viewBox="0 0 340 190" class="es-scene-svg">${grid}<rect x="44" y="128" width="252" height="22" rx="4" fill="#223552" stroke="#e8c574" stroke-width="2"/><line x1="66" y1="114" x2="150" y2="114" stroke="#e8c574" stroke-width="5"/><circle cx="76" cy="108" r="10" fill="#38bdf8" opacity="0.7"/><rect x="190" y="66" width="52" height="62" rx="6" fill="#1a3454" stroke="#38bdf8" stroke-width="2.2"/><path d="M242 84 Q278 44 316 54" fill="none" stroke="#e8c574" stroke-width="2" stroke-dasharray="5 3"/></svg>`;
    }
    if (inv.soundKind === 'shamisen') {
      return `<svg viewBox="0 0 340 190" class="es-scene-svg">${grid}<line x1="58" y1="44" x2="232" y2="122" stroke="#e8c574" stroke-width="8"/><rect x="196" y="96" width="76" height="62" rx="8" fill="#223552" stroke="#e8c574" stroke-width="2.5"/><line x1="62" y1="42" x2="254" y2="128" stroke="#38bdf8" stroke-width="1.2"/><line x1="58" y1="46" x2="250" y2="132" stroke="#38bdf8" stroke-width="1.2"/><polygon points="260,64 294,86 274,104" fill="#38bdf8" opacity="0.55" stroke="#e8c574"/></svg>`;
    }
    if (inv.soundKind === 'clock') {
      return `<svg viewBox="0 0 340 190" class="es-scene-svg">${grid}<rect x="116" y="42" width="108" height="120" rx="8" fill="#1c2f4d" stroke="#e8c574" stroke-width="2.2"/><line x1="110" y1="30" x2="230" y2="30" stroke="#38bdf8" stroke-width="4"/><circle cx="170" cy="100" r="34" fill="#0d1c34" stroke="#e8c574" stroke-width="2.5"/><line x1="170" y1="100" x2="170" y2="74" stroke="#38bdf8" stroke-width="2.5"/><line x1="170" y1="100" x2="192" y2="108" stroke="#e8c574" stroke-width="2.5"/><path d="M138 158 Q170 132 202 158 Z" fill="#e8c574" opacity="0.55"/></svg>`;
    }
    return `<svg viewBox="0 0 340 190" class="es-scene-svg">${grid}<rect x="58" y="76" width="152" height="84" rx="8" fill="#223452" stroke="#e8c574" stroke-width="2.2"/><circle cx="114" cy="116" r="22" fill="#0d1c34" stroke="#38bdf8" stroke-width="2"/><path d="M210 108 Q254 96 286 42 Q302 86 286 126 Q254 114 210 116 Z" fill="#e8c574" opacity="0.35" stroke="#e8c574" stroke-width="2"/></svg>`;
  }

  // ==================== 7. SPOT THE ANACHRONISM ====================

  private renderAnachronism(body: HTMLElement): void {
    const scene = ANACHRONISM_SCENES[this.anachSceneIdx];
    const totalAnachs = scene.hotspots.filter((h) => h.isAnachronism).length;
    const foundInScene = scene.hotspots.filter(
      (h) => h.isAnachronism && this.anachFoundIds.has(h.id)
    ).length;
    const caseSolved = foundInScene >= totalAnachs;

    body.innerHTML = `
      <div class="es-sub-head">
        <div>
          <div class="es-era-tag">SPOT THE ANACHRONISM • DETECTIVE LAB • ${scene.yearLabel}</div>
          <h3 class="es-sub-title">${scene.title} <span class="es-insp-jp">${renderRuby(scene.jpTerm)}</span></h3>
        </div>
        <div class="es-pill-row">
          ${ANACHRONISM_SCENES.map(
            (sc, idx) => `
            <button class="es-year-pill ${idx === this.anachSceneIdx ? 'active' : ''}" data-anach-idx="${idx}">
              ${sc.yearLabel.replace(' CE', '')}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="es-era-banner">
        <div>${scene.briefing}</div>
        <div class="es-era-progress">
          <span>Anachronisms Spotted: <b class="${caseSolved ? 'txt-emerald' : 'txt-gold'}">${foundInScene}/${totalAnachs}</b></span>
        </div>
      </div>

      <div class="es-anach-stage">
        ${this.renderAnachronismBgSvg(scene)}
        ${scene.hotspots
          .map((h) => {
            const found = this.anachFoundIds.has(h.id);
            const cls = found
              ? h.isAnachronism
                ? 'anach-caught'
                : 'anach-authentic'
              : '';
            return `
              <button
                class="es-anach-obj ${cls}"
                style="left:${h.x}%;top:${h.y}%"
                data-anach-obj="${h.id}"
                title="Inspect ${escapeHtml(h.label)}"
              >
                <span class="es-anach-ico">${h.icon}</span>
                <span class="es-anach-lbl">${found ? (h.isAnachronism ? `✕ ${h.label}` : `✓ ${h.label}`) : h.label}</span>
              </button>
            `;
          })
          .join('')}
      </div>

      ${
        this.anachLastReport
          ? `
        <div class="quiz-explain ${this.anachLastReport.hotspot.isAnachronism ? 'exp-ok' : 'exp-warn'}">
          <b>${this.anachLastReport.hotspot.icon} ${this.anachLastReport.hotspot.label}:</b>
          ${this.anachLastReport.hotspot.explanation}
        </div>
      `
          : `<div class="es-clue-callout muted">Tap any suspicious object in the ${scene.yearLabel} scene to run a forensic chronological scan!</div>`
      }
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-anach-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.anachSceneIdx = Number(btn.dataset.anachIdx);
        this.anachLastReport = null;
        this.onRenderRequest();
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-anach-obj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const hid = btn.dataset.anachObj!;
        const hs = scene.hotspots.find((h) => h.id === hid);
        if (!hs) return;
        const already = this.anachFoundIds.has(hid);
        this.anachFoundIds.add(hid);
        this.anachLastReport = { hotspot: hs };

        if (hs.isAnachronism) {
          this.audio.playCorrect(this.state.save.combo + 1);
          const nowFound = scene.hotspots.filter(
            (h) => h.isAnachronism && this.anachFoundIds.has(h.id)
          ).length;
          if (!already && nowFound >= totalAnachs) {
            this.state.awardSnapshotReward(
              scene.id,
              60,
              `Anachronism Case Solved: ${scene.title}`
            );
          } else if (!already) {
            this.state.awardSnapshotReward(
              hs.id,
              15,
              `Spotted Anachronism: ${hs.label}`
            );
          }
        } else {
          this.audio.playClick();
        }
        this.onRenderRequest();
      });
    });
  }

  private renderAnachronismBgSvg(scene: AnachronismScene): string {
    if (scene.sceneKind === 'kamakura_yard') {
      return `<svg viewBox="0 0 640 260" class="es-scene-svg"><rect width="640" height="260" fill="#13203b"/><path d="M0 165 L640 165 L640 260 L0 260 Z" fill="#213047"/><rect x="40" y="70" width="240" height="96" fill="#293952" stroke="#e8c574" stroke-opacity="0.45"/><polygon points="22,70 160,32 298,70" fill="#3a4c68" stroke="#e8c574" stroke-width="1.5"/><rect x="360" y="96" width="240" height="68" fill="#1d2c42" stroke="#9eb2cc" stroke-opacity="0.3"/><circle cx="530" cy="48" r="24" fill="#e8c574" opacity="0.22"/></svg>`;
    }
    if (scene.sceneKind === 'heian_veranda') {
      return `<svg viewBox="0 0 640 260" class="es-scene-svg"><rect width="640" height="260" fill="#1a1736"/><rect x="0" y="158" width="640" height="102" fill="#2b243f"/><rect x="40" y="54" width="560" height="104" fill="#241e3b" stroke="#e8c574" stroke-opacity="0.5"/><line x1="160" y1="54" x2="160" y2="158" stroke="#e8c574" stroke-width="3" opacity="0.5"/><line x1="480" y1="54" x2="480" y2="158" stroke="#e8c574" stroke-width="3" opacity="0.5"/><circle cx="320" cy="44" r="20" fill="#f3e5ab" opacity="0.3"/></svg>`;
    }
    return `<svg viewBox="0 0 640 260" class="es-scene-svg"><rect width="640" height="260" fill="#101b34"/><rect x="0" y="168" width="640" height="92" fill="#1c2a42"/><rect x="30" y="88" width="170" height="80" fill="#273650" stroke="#e8c574" stroke-opacity="0.45"/><polygon points="18,88 115,62 212,88" fill="#3c4c66"/><rect x="230" y="96" width="180" height="72" fill="#22314a" stroke="#e8c574" stroke-opacity="0.45"/><polygon points="218,96 320,68 422,96" fill="#3a4a64"/><rect x="440" y="82" width="170" height="86" fill="#273650" stroke="#38bdf8" stroke-opacity="0.35"/></svg>`;
  }
}
