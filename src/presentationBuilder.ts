import { ChronoAudio } from './audio';
import { GameStateManager } from './gameState';
import { escapeHtml, rb, renderRuby } from './textEngine';
import { CurriculumSubject, RubySegment } from './types';
import { renderSubjectBadges } from './uiComponents';

export interface SlideChartOption {
  id: string;
  title: string;
  caption: string;
  bars: Array<{ label: string; value: number; color: string; unit?: string }>;
}

export interface PresentationOption {
  id: string;
  label: string;
  detailHtml: string;
}

export interface PresentationScenario {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  subject: CurriculumSubject;
  eraTag: string;
  teammateName: string;
  flawedSlideTitle: string;
  flawedClaimHtml: string;
  flawTypeLabel: string;
  sources: PresentationOption[];
  correctSourceId: string;
  charts: SlideChartOption[];
  correctChartId: string;
  theses: PresentationOption[];
  correctThesisId: string;
  explanationHtml: string;
  shardsReward: number;
}

export const PRESENTATION_SCENARIOS: PresentationScenario[] = [
  {
    id: 'pres_edo_silver',
    title: 'Edo Silver & Global Trade Flows',
    jpTitle: [{ text: '江戸の銀と世界商業', ruby: 'えどのぎんとせかいしょうぎょう' }],
    subject: 'rekishi_sogo',
    eraTag: '17th–18th Century',
    teammateName: 'Ren (Slide Draft v1)',
    flawedSlideTitle: 'Japan’s Isolation & Global Silver (DRAFT)',
    flawedClaimHtml:
      '“After the 1639 Sakoku edicts, Japan <b>completely severed all maritime trade</b> and stopped exporting precious metals to Asia and Europe.”',
    flawTypeLabel: 'SOURCE & STRUCTURAL ERROR',
    sources: [
      {
        id: 'src_hakuseki',
        label: 'Arai Hakuseki — Shōtoku Shinrei (1715)',
        detailHtml:
          '“Because vast quantities of gold, silver, and copper have flowed out through Nagasaki, we must cap annual Chinese and Dutch ships and issue trade tallies (<i>Shinpai</i>).”',
      },
      {
        id: 'src_perry',
        label: 'Convention of Kanagawa (1854)',
        detailHtml:
          '“The ports of Shimoda and Hakodate shall be opened to American vessels for wood, water, and provisions.”',
      },
      {
        id: 'src_kenchi',
        label: 'Toyotomi Hideyoshi — Taikō Kenchi Edict (1588)',
        detailHtml:
          '“All fields shall be measured by uniform masu boxes and registered directly to cultivating peasants.”',
      },
    ],
    correctSourceId: 'src_hakuseki',
    charts: [
      {
        id: 'ch_silver_copper',
        title: '17th-Century Metal Outflows via Four Portals',
        caption: 'Silver dominated early 1600s; copper surged after 1668 silver export ban',
        bars: [
          { label: '1620s Ag', value: 92, color: '#00F0FF', unit: 'High' },
          { label: '1660s Ag', value: 58, color: '#38BDF8', unit: 'Mid' },
          { label: '1690s Cu', value: 88, color: '#D4AF37', unit: 'Peak' },
          { label: '1715 Cap', value: 42, color: '#2CE69B', unit: 'Capped' },
        ],
      },
      {
        id: 'ch_zero_trade',
        title: 'Hypothetical Zero-Trade Flatline (1640–1850)',
        caption: 'Claims 0 ships arrived at Nagasaki, Tsushima, Satsuma, or Matsumae',
        bars: [
          { label: '1640', value: 5, color: '#FF4D6D', unit: '0' },
          { label: '1680', value: 5, color: '#FF4D6D', unit: '0' },
          { label: '1720', value: 5, color: '#FF4D6D', unit: '0' },
          { label: '1760', value: 5, color: '#FF4D6D', unit: '0' },
        ],
      },
      {
        id: 'ch_steel_1960',
        title: 'Postwar Japanese Crude Steel Output (1955–1973)',
        caption: 'Rapid heavy-industry expansion during high-speed economic growth',
        bars: [
          { label: '1955', value: 18, color: '#A78BFA' },
          { label: '1965', value: 52, color: '#A78BFA' },
          { label: '1973', value: 98, color: '#A78BFA' },
        ],
      },
    ],
    correctChartId: 'ch_silver_copper',
    theses: [
      {
        id: 'th_four_portals',
        label: 'Fix: Managed Trade via Four Portals (四つの口)',
        detailHtml:
          'Rather than total isolation, the Shogunate tightly controlled foreign trade through <b>Nagasaki, Tsushima, Satsuma, and Matsumae</b>—exporting silver (and later copper & marine goods) so heavily that Hakuseki had to restrict outflows in 1715.',
      },
      {
        id: 'th_gold_import',
        label: 'Fix: Japan Imported Silver from Britain in 1639',
        detailHtml:
          'Japan had no domestic silver mines and relied on British steamships to import silver bullion into Edo.',
      },
      {
        id: 'th_meiji_tariff',
        label: 'Fix: Unequal Treaties Blocked Edo Trade',
        detailHtml:
          'The 1858 unequal treaties prevented Tokugawa Japan from trading with Ming China in the 1640s.',
      },
    ],
    correctThesisId: 'th_four_portals',
    explanationHtml:
      'Common Test exams frequently test the myth of “total Sakoku.” Arai Hakuseki’s 1715 <i>Shōtoku Shinrei</i> proves maritime trade through the <b>Four Portals (四つの口)</b> was so vigorous that silver and copper depletion became a major fiscal concern!',
    shardsReward: 115,
  },
  {
    id: 'pres_meiji_silk',
    title: 'Meiji Industrialization & Raw Silk Exports',
    jpTitle: [{ text: '明治の殖産興業と生糸輸出', ruby: 'めいじのしょくさんこうぎょうときいとゆしゅつ' }],
    subject: 'nihonshi_tankyu',
    eraTag: '1870s – 1890s',
    teammateName: 'Hana (Slide Draft v2)',
    flawedSlideTitle: 'How Meiji Japan Funded Modernization (DRAFT)',
    flawedClaimHtml:
      '“In the 1870s–1880s, Meiji Japan earned its foreign currency primarily by <b>exporting finished steel and steam locomotives</b> to Western Europe.”',
    flawTypeLabel: 'CAUSAL & ECONOMIC DATA ERROR',
    sources: [
      {
        id: 'src_tomioka',
        label: 'Wada Ei — Tomioka Diary (富岡日記, 1873)',
        detailHtml:
          '“Daughters of former samurai traveled to Tomioka Silk Mill to master French steam-powered reeling machines, spreading modern silk production nationwide.”',
      },
      {
        id: 'src_charter',
        label: 'Charter Oath of Five Articles (1868)',
        detailHtml:
          '“Deliberative assemblies shall be widely established and all matters decided by open discussion.”',
      },
      {
        id: 'src_zaibatsu',
        label: 'GHQ Zaibatsu Dissolution Directive (1945)',
        detailHtml:
          '“Holding companies of the major financial conglomerates shall be liquidated to democratize the economy.”',
      },
    ],
    correctSourceId: 'src_tomioka',
    charts: [
      {
        id: 'ch_silk_tea',
        title: 'Meiji Export Share by Commodity (1880s)',
        caption: 'Raw silk & green tea earned foreign exchange to buy Western machinery',
        bars: [
          { label: 'Raw Silk', value: 94, color: '#D4AF37', unit: '~42%' },
          { label: 'Green Tea', value: 52, color: '#2CE69B', unit: '~22%' },
          { label: 'Coal/Cu', value: 24, color: '#38BDF8', unit: '~10%' },
          { label: 'Machinery', value: 6, color: '#FF4D6D', unit: '<2%' },
        ],
      },
      {
        id: 'ch_locomotives',
        title: 'Export Share Claimed by Draft (1880s)',
        caption: 'Assumes heavy machinery made up 80% of early Meiji exports',
        bars: [
          { label: 'Steel', value: 86, color: '#FF4D6D' },
          { label: 'Trains', value: 78, color: '#FF4D6D' },
          { label: 'Silk', value: 12, color: '#D4AF37' },
        ],
      },
      {
        id: 'ch_rice_edoperiod',
        title: 'Edo Period Shogunate Rice Stipends (Koku)',
        caption: 'Domainal agricultural output measured in koku during 1700',
        bars: [
          { label: 'Kaga', value: 95, color: '#F59E0B' },
          { label: 'Satsuma', value: 72, color: '#F59E0B' },
          { label: 'Sendai', value: 60, color: '#F59E0B' },
        ],
      },
    ],
    correctChartId: 'ch_silk_tea',
    theses: [
      {
        id: 'th_light_funds_heavy',
        label: 'Fix: Light Industry (Raw Silk) Funded Heavy Imports',
        detailHtml:
          'Meiji Japan’s industrial revolution began in <b>light textiles (raw silk & cotton spinning)</b> powered largely by young female mill workers; silk exports to the US/Europe earned the foreign currency needed to import Western iron, ships, and machinery.',
      },
      {
        id: 'th_yawata_1872',
        label: 'Fix: Yawata Steel Works Funded Tomioka in 1872',
        detailHtml:
          'Yawata Steel Works opened in 1872 and financed silk reeling across Gunma Prefecture.',
      },
      {
        id: 'th_no_exports',
        label: 'Fix: Japan Used Zero Foreign Trade Until 1905',
        detailHtml:
          'Meiji Japan banned silk exports to protect domestic kimono weavers until after the Russo-Japanese War.',
      },
    ],
    correctThesisId: 'th_light_funds_heavy',
    explanationHtml:
      'Yawata Steel Works did not begin operation until <b>1901</b>! Throughout the 1870s–1890s, <b>raw silk (生糸)</b> and tea were Japan’s primary foreign-currency earners, financing imports of Western capital goods.',
    shardsReward: 115,
  },
  {
    id: 'pres_opium_triangle',
    title: '19th-Century Imperialism & the Triangular Trade',
    jpTitle: [{ text: '19世紀の帝国主義と三角貿易', ruby: 'じゅうきゅうせいきのていこくしゅぎとさんかくぼうえき' }],
    subject: 'sekaishi_tankyu',
    eraTag: '1800 – 1842',
    teammateName: 'Kenji (Slide Draft v1)',
    flawedSlideTitle: 'Britain–Qing China Trade Balance (DRAFT)',
    flawedClaimHtml:
      '“Britain balanced its massive imports of Qing Chinese tea simply by <b>selling British woolen textiles directly to Canton</b>, keeping silver flowing into China.”',
    flawTypeLabel: 'GLOBAL TRADE & CAUSAL ERROR',
    sources: [
      {
        id: 'src_linzexu',
        label: 'Lin Zexu — Letter to Queen Victoria (1839)',
        detailHtml:
          '“Your merchants bring poison (opium) to China, draining our silver and harming our people, though it is forbidden in your own homeland.”',
      },
      {
        id: 'src_balfour',
        label: 'Balfour Declaration (1917)',
        detailHtml:
          '“His Majesty’s Government view with favour the establishment in Palestine of a national home for the Jewish people.”',
      },
      {
        id: 'src_magna',
        label: 'Magna Carta (1215)',
        detailHtml:
          '“No free man shall be seized or imprisoned except by the lawful judgment of his equals.”',
      },
    ],
    correctSourceId: 'src_linzexu',
    charts: [
      {
        id: 'ch_opium_surge',
        title: 'Bengal Opium Chests Smuggled into Qing China',
        caption: 'Surging opium sales reversed the silver flow out of Qing China by the 1830s',
        bars: [
          { label: '1800', value: 14, color: '#38BDF8', unit: '4.5k' },
          { label: '1820', value: 26, color: '#00F0FF', unit: '9.7k' },
          { label: '1830', value: 56, color: '#F59E0B', unit: '19k' },
          { label: '1838', value: 98, color: '#FF4D6D', unit: '40k!' },
        ],
      },
      {
        id: 'ch_wool_boom',
        title: 'British Woolen Sales in Canton (Draft Claim)',
        caption: 'Incorrectly shows woolens covering 100% of tea imports',
        bars: [
          { label: '1800', value: 70, color: '#2CE69B' },
          { label: '1820', value: 85, color: '#2CE69B' },
          { label: '1838', value: 95, color: '#2CE69B' },
        ],
      },
      {
        id: 'ch_suez_1869',
        title: 'Suez Canal Tonnage (1870–1890)',
        caption: 'Post-1869 Mediterranean–Red Sea steamship traffic',
        bars: [
          { label: '1870', value: 22, color: '#A78BFA' },
          { label: '1880', value: 60, color: '#A78BFA' },
          { label: '1890', value: 92, color: '#A78BFA' },
        ],
      },
    ],
    correctChartId: 'ch_opium_surge',
    theses: [
      {
        id: 'th_triangle',
        label: 'Fix: Britain–India–Qing Triangular Trade Reversed Silver',
        detailHtml:
          'British textiles sold poorly in self-sufficient Qing China, so Britain built a <b>triangular network</b>: British cottons → colonial India → Indian opium smuggled to Qing → Chinese tea & silver to Britain, triggering the Opium War (1840).',
      },
      {
        id: 'th_silk_only',
        label: 'Fix: Qing China Exported Opium to London',
        detailHtml:
          'Qing China exported opium to Britain to pay for French silk and Spanish silver.',
      },
      {
        id: 'th_nanjing_1793',
        label: 'Fix: Treaty of Nanjing Ended Tea Imports in 1793',
        detailHtml:
          'The 1793 Macartney Embassy signed the Treaty of Nanjing, halting British tea imports.',
      },
    ],
    correctThesisId: 'th_triangle',
    explanationHtml:
      'A classic World History / Rekishi Sōgō inquiry theme: Britain solved its silver deficit by inserting <b>Indian opium</b> into a triangular trade network, causing silver inflation inside Qing China and prompting Lin Zexu’s 1839 crackdown.',
    shardsReward: 120,
  },
  {
    id: 'pres_oil_shock',
    title: 'Post-WWII Economic Miracle & 1973 Oil Shock',
    jpTitle: [{ text: '高度経済成長と石油危機', ruby: 'こうどけいざいせいちょうとせきゆきき' }],
    subject: 'rekishi_sogo',
    eraTag: '1955 – 1980',
    teammateName: 'Sora (Slide Draft v1)',
    flawedSlideTitle: 'Japan’s Unbroken 10% Growth (DRAFT)',
    flawedClaimHtml:
      '“Japan’s High-Speed Economic Growth continued smoothly at <b>~10% annual GDP growth throughout the 1970s</b> thanks to cheap Middle Eastern oil.”',
    flawTypeLabel: 'CHRONOLOGICAL & MACRO-DATA ERROR',
    sources: [
      {
        id: 'src_opec_1973',
        label: '1973 Fourth Middle East War & OPEC Oil Strategy',
        detailHtml:
          '“OAPEC states cut crude oil output and quadrupled posted prices, triggering acute inflation (‘Frenzied Prices’) and energy-saving decrees across Japan.”',
      },
      {
        id: 'src_dodge_1949',
        label: 'Dodge Line Deflation Policy (1949)',
        detailHtml:
          '“A balanced super-budget and fixed 360 yen/dollar exchange rate shall curb postwar hyperinflation.”',
      },
      {
        id: 'src_plaza_1985',
        label: 'Plaza Accord Communiqué (1985)',
        detailHtml:
          '“G5 finance ministers agree on coordinated intervention to appreciate the yen and Deutsche Mark against the US dollar.”',
      },
    ],
    correctSourceId: 'src_opec_1973',
    charts: [
      {
        id: 'ch_gdp_drop',
        title: 'Japan Real GDP Growth Rate (1968–1976)',
        caption: 'Sharp plunge to negative growth (-1.2%) in 1974 ended High-Speed Growth',
        bars: [
          { label: '1968', value: 94, color: '#2CE69B', unit: '+11.9%' },
          { label: '1970', value: 84, color: '#00F0FF', unit: '+10.3%' },
          { label: '1974', value: 8, color: '#FF4D6D', unit: '-1.2%!' },
          { label: '1976', value: 42, color: '#D4AF37', unit: '+4.0%' },
        ],
      },
      {
        id: 'ch_flat_ten',
        title: 'Unbroken 10% Growth (Draft Claim)',
        caption: 'Incorrectly shows zero disruption during 1973–1975',
        bars: [
          { label: '1968', value: 85, color: '#2CE69B', unit: '10%' },
          { label: '1972', value: 85, color: '#2CE69B', unit: '10%' },
          { label: '1974', value: 85, color: '#2CE69B', unit: '10%' },
          { label: '1976', value: 85, color: '#2CE69B', unit: '10%' },
        ],
      },
      {
        id: 'ch_cotton_1914',
        title: 'WWI Shipping Boom Profits (1914–1918)',
        caption: 'Taishō era wartime export surplus during WWI',
        bars: [
          { label: '1914', value: 20, color: '#F59E0B' },
          { label: '1916', value: 65, color: '#F59E0B' },
          { label: '1918', value: 96, color: '#F59E0B' },
        ],
      },
    ],
    correctChartId: 'ch_gdp_drop',
    theses: [
      {
        id: 'th_oil_pivot',
        label: 'Fix: 1973 Oil Shock Ended High Growth → Energy-Saving Pivot',
        detailHtml:
          'The <b>1973 Oil Shock</b> (after the Fourth Middle East War) caused Japan’s first postwar negative GDP growth in 1974, ending High-Speed Growth and driving a structural shift from energy-heavy petrochemicals toward <b>fuel-efficient autos & electronics</b>.',
      },
      {
        id: 'th_korean_war',
        label: 'Fix: Korean War Special Procurements Ended Growth in 1974',
        detailHtml:
          'The Korean War broke out in 1973 and halted Japanese industrial exports.',
      },
      {
        id: 'th_coal_return',
        label: 'Fix: Japan Returned to Coal-Only Steam Power in 1975',
        detailHtml:
          'Japan abandoned electronics and reopened Edo-era coal mines to sustain 12% GDP growth.',
      },
    ],
    correctThesisId: 'th_oil_pivot',
    explanationHtml:
      'The <b>1973 Oil Shock (第一次石油危機)</b> is the decisive watershed ending Japan’s High-Speed Growth (1955–1973). Japan entered a “stable growth” era (~3–5%) by pivoting to energy-efficient, high-tech manufacturing.',
    shardsReward: 120,
  },
];

export class PresentationBuilderController {
  private state: GameStateManager;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;

  private scenarioIdx = 0;
  private pickedSource: Record<string, string> = {};
  private pickedChart: Record<string, string> = {};
  private pickedThesis: Record<string, string> = {};
  private verified: Record<string, boolean> = {};

  constructor(state: GameStateManager, audio: ChronoAudio, onRenderRequest: () => void) {
    this.state = state;
    this.audio = audio;
    this.onRenderRequest = onRenderRequest;
  }

  private renderMiniChartSvg(chart: SlideChartOption): string {
    const w = 220;
    const h = 76;
    const padX = 14;
    const barGap = 10;
    const count = chart.bars.length;
    const barW = Math.max(20, (w - padX * 2 - barGap * (count - 1)) / count);

    return `
      <svg class="pb-chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(chart.title)}">
        <line x1="8" y1="${h - 18}" x2="${w - 8}" y2="${h - 18}" stroke="rgba(243,229,171,0.28)" stroke-width="1" />
        ${chart.bars
          .map((b, i) => {
            const x = padX + i * (barW + barGap);
            const bh = Math.max(4, (b.value / 100) * (h - 32));
            const y = h - 18 - bh;
            return `
              <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${b.color}" opacity="0.9" />
              ${b.unit ? `<text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(10, y - 3).toFixed(1)}" text-anchor="middle" fill="#F8FAFC" font-size="7.5" font-weight="700">${escapeHtml(b.unit)}</text>` : ''}
              <text x="${(x + barW / 2).toFixed(1)}" y="${h - 5}" text-anchor="middle" fill="#CBD5E1" font-size="8">${escapeHtml(b.label)}</text>
            `;
          })
          .join('')}
      </svg>
    `;
  }

  public renderHtml(): string {
    const sc = PRESENTATION_SCENARIOS[this.scenarioIdx] ?? PRESENTATION_SCENARIOS[0];
    const selSrc = this.pickedSource[sc.id] ?? null;
    const selCh = this.pickedChart[sc.id] ?? null;
    const selTh = this.pickedThesis[sc.id] ?? null;
    const isVer = Boolean(this.verified[sc.id]);

    const srcOk = selSrc === sc.correctSourceId;
    const chOk = selCh === sc.correctChartId;
    const thOk = selTh === sc.correctThesisId;
    const allReady = Boolean(selSrc && selCh && selTh);
    const allOk = isVer && srcOk && chOk && thOk;

    const chosenSrcObj = sc.sources.find((s) => s.id === selSrc);
    const chosenChObj = sc.charts.find((c) => c.id === selCh);
    const chosenThObj = sc.theses.find((t) => t.id === selTh);

    return `
      <div class="ea-case-bar">
        ${PRESENTATION_SCENARIOS.map((item, idx) => {
          const done = this.state.save.clearedExamActivities.includes(item.id);
          return `
            <button class="ea-case-pill ${idx === this.scenarioIdx ? 'active' : ''} ${done ? 'done' : ''}" data-pb-case="${idx}">
              ${done ? '✓ ' : ''}${idx + 1}. ${escapeHtml(item.title)}
            </button>
          `;
        }).join('')}
      </div>

      <div class="pb-intro-row">
        <div>
          <div class="ea-type-badge">COMMON TEST INQUIRY • ${rb('探究発表スライド修正', 'たんきゅうはっぴょうすらいどしゅうせい')}</div>
          <h3 class="pb-main-title">${escapeHtml(sc.title)} <span class="ea-jp-sub">${renderRuby(sc.jpTitle)}</span></h3>
        </div>
        <div class="pb-meta-badges">
          ${renderSubjectBadges([sc.subject])}
          <span class="pb-era-pill">${escapeHtml(sc.eraTag)}</span>
        </div>
      </div>

      <!-- Live Draft Slide Preview -->
      <div class="pb-slide-preview ${allOk ? 'slide-repaired' : isVer ? 'slide-needs-fix' : ''}">
        <div class="pb-slide-topbar">
          <span class="pb-slide-file">📊 ${escapeHtml(sc.flawedSlideTitle)}</span>
          <span class="pb-slide-status ${allOk ? 'status-ok' : 'status-flaw'}">
            ${allOk ? '✓ VERIFIED FOR CLASS PRESENTATION' : `⚠ ${escapeHtml(sc.flawTypeLabel)}`}
          </span>
        </div>

        <div class="pb-flawed-box">
          <span class="pb-speaker-tag">👤 ${escapeHtml(sc.teammateName)} wrote:</span>
          <p class="pb-flawed-claim ${allOk ? 'is-struck' : ''}">${sc.flawedClaimHtml}</p>
        </div>

        <div class="pb-slots-row">
          <div class="pb-slot ${selSrc ? 'is-filled' : ''} ${isVer ? (srcOk ? 'slot-ok' : 'slot-err') : ''}">
            <span class="pb-slot-lbl">1. PRIMARY SOURCE</span>
            <div class="pb-slot-val">${chosenSrcObj ? escapeHtml(chosenSrcObj.label) : 'Select primary source below…'}</div>
          </div>
          <div class="pb-slot ${selCh ? 'is-filled' : ''} ${isVer ? (chOk ? 'slot-ok' : 'slot-err') : ''}">
            <span class="pb-slot-lbl">2. DATA CHART</span>
            <div class="pb-slot-val">${chosenChObj ? escapeHtml(chosenChObj.title) : 'Select statistical chart below…'}</div>
          </div>
          <div class="pb-slot ${selTh ? 'is-filled' : ''} ${isVer ? (thOk ? 'slot-ok' : 'slot-err') : ''}">
            <span class="pb-slot-lbl">3. THESIS CORRECTION</span>
            <div class="pb-slot-val">${chosenThObj ? escapeHtml(chosenThObj.label) : 'Select corrective thesis below…'}</div>
          </div>
        </div>
      </div>

      <!-- Step 1: Primary Source -->
      <div class="pb-step-section">
        <div class="box-label">STEP 1 — CHOOSE PRIMARY SOURCE QUOTE / DOCUMENT</div>
        <div class="pb-options-grid">
          ${sc.sources
            .map((opt) => {
              const selected = selSrc === opt.id;
              const cls = isVer
                ? opt.id === sc.correctSourceId
                  ? 'opt-correct'
                  : selected
                    ? 'opt-wrong'
                    : ''
                : selected
                  ? 'is-picked'
                  : '';
              return `
                <button class="pb-opt-card ${cls}" data-pb-src="${opt.id}">
                  <div class="pb-opt-title">${escapeHtml(opt.label)}</div>
                  <div class="pb-opt-detail">${opt.detailHtml}</div>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>

      <!-- Step 2: Statistical Chart -->
      <div class="pb-step-section">
        <div class="box-label">STEP 2 — CHOOSE STATISTICAL CHART / DATA EVIDENCE</div>
        <div class="pb-options-grid">
          ${sc.charts
            .map((ch) => {
              const selected = selCh === ch.id;
              const cls = isVer
                ? ch.id === sc.correctChartId
                  ? 'opt-correct'
                  : selected
                    ? 'opt-wrong'
                    : ''
                : selected
                  ? 'is-picked'
                  : '';
              return `
                <button class="pb-opt-card pb-chart-card ${cls}" data-pb-chart="${ch.id}">
                  <div class="pb-opt-title">${escapeHtml(ch.title)}</div>
                  ${this.renderMiniChartSvg(ch)}
                  <div class="pb-opt-caption">${escapeHtml(ch.caption)}</div>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>

      <!-- Step 3: Corrective Note / Thesis Fix -->
      <div class="pb-step-section">
        <div class="box-label">STEP 3 — CHOOSE CORRECTIVE NOTE / THESIS FIX</div>
        <div class="pb-options-grid">
          ${sc.theses
            .map((th) => {
              const selected = selTh === th.id;
              const cls = isVer
                ? th.id === sc.correctThesisId
                  ? 'opt-correct'
                  : selected
                    ? 'opt-wrong'
                    : ''
                : selected
                  ? 'is-picked'
                  : '';
              return `
                <button class="pb-opt-card ${cls}" data-pb-thesis="${th.id}">
                  <div class="pb-opt-title">${escapeHtml(th.label)}</div>
                  <div class="pb-opt-detail">${th.detailHtml}</div>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="ea-map-actions">
        <button id="btn-pb-verify" class="btn-primary-gold" ${!allReady ? 'disabled' : ''}>
          📊 Submit Repaired Slide (+${sc.shardsReward} Shards)
        </button>
        ${
          isVer
            ? `<button id="btn-pb-next" class="hud-btn active-cyan">Next Inquiry Slide →</button>`
            : ''
        }
      </div>

      ${
        isVer
          ? `
        <div class="quiz-explain ${allOk ? 'exp-ok' : 'exp-err'}" style="margin-top:10px;">
          <b>${
            allOk
              ? `✓ Presentation Slide Repaired! (+${sc.shardsReward} Shards & +50 XP)`
              : `✕ Partial Repair (${[srcOk, chOk, thOk].filter(Boolean).length}/3 Correct) — Review Highlighted Evidence:`
          }</b>
          ${sc.explanationHtml}
        </div>
      `
          : ''
      }
    `;
  }

  public bindEvents(container: HTMLElement): void {
    const sc = PRESENTATION_SCENARIOS[this.scenarioIdx] ?? PRESENTATION_SCENARIOS[0];

    container.querySelectorAll<HTMLButtonElement>('[data-pb-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.scenarioIdx = Number(btn.dataset.pbCase);
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-pb-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.pickedSource[sc.id] = btn.dataset.pbSrc ?? '';
        this.verified[sc.id] = false;
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-pb-chart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.pickedChart[sc.id] = btn.dataset.pbChart ?? '';
        this.verified[sc.id] = false;
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-pb-thesis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playCardSnap();
        this.pickedThesis[sc.id] = btn.dataset.pbThesis ?? '';
        this.verified[sc.id] = false;
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-pb-verify')?.addEventListener('click', () => {
      this.audio.unlock();
      this.verified[sc.id] = true;
      const srcOk = this.pickedSource[sc.id] === sc.correctSourceId;
      const chOk = this.pickedChart[sc.id] === sc.correctChartId;
      const thOk = this.pickedThesis[sc.id] === sc.correctThesisId;
      if (srcOk && chOk && thOk) {
        this.state.awardExamReward(sc.id, sc.shardsReward, `Slide Repaired: ${sc.title}`);
        this.audio.playCorrect(2);
      } else {
        this.audio.playWrong();
      }
      this.onRenderRequest();
    });

    container.querySelector('#btn-pb-next')?.addEventListener('click', () => {
      this.audio.playClick();
      this.scenarioIdx = (this.scenarioIdx + 1) % PRESENTATION_SCENARIOS.length;
      this.onRenderRequest();
    });
  }
}
