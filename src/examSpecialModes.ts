import { escapeHtml, renderRuby } from './textEngine';
import { RubySegment } from './types';

// ==================== 1. EXAM TRAP BREAKER DATA ====================

export type ExamTrapPatternId =
  | 'chronological_swap'
  | 'subject_object'
  | 'exaggerated_absolute'
  | 'anachronistic_term';

export interface ExamTrapPatternMeta {
  id: ExamTrapPatternId;
  label: string;
  jpLabel: string;
  hint: string;
}

export const EXAM_TRAP_PATTERNS: ExamTrapPatternMeta[] = [
  {
    id: 'chronological_swap',
    label: 'Chronological Swap',
    jpLabel: '年代・前後のすり替え',
    hint: 'Events or treaties placed in the wrong century or reversed causal order.',
  },
  {
    id: 'subject_object',
    label: 'Subject-Object Reversal',
    jpLabel: '主語・対象の逆転',
    hint: 'Swaps who enacted a reform, won a war, or signed a treaty.',
  },
  {
    id: 'exaggerated_absolute',
    label: 'Exaggerated Absolute',
    jpLabel: '極端な限定（「すべて」「一切」）',
    hint: 'Uses absolute words like "all", "never", or "completely" to turn a partial truth false.',
  },
  {
    id: 'anachronistic_term',
    label: 'Anachronistic Term',
    jpLabel: '時代錯誤の用語混入',
    hint: 'Inserts an institution, currency, or title that did not yet exist in that era.',
  },
];

export interface ExamTrapQuestion {
  id: string;
  eraId: string;
  examTag: string;
  title: string;
  statements: string[];
  falseIndex: number;
  trapPattern: ExamTrapPatternId;
  explanationHtml: string;
}

export const EXAM_TRAP_QUESTIONS: ExamTrapQuestion[] = [
  {
    id: 'trap_edo_sakoku',
    eraId: 'early-modern',
    examTag: 'COMMON TEST • EDO DIPLOMACY',
    title: 'Early Modern Japan’s Maritime Policy',
    statements: [
      'The Tokugawa shogunate restricted European trade to Dutch merchants stationed on Dejima in Nagasaki.',
      'Diplomatic envoys from Joseon Korea (Tongsinsa) visited Edo to congratulate newly inaugurated shoguns.',
      'Under the Sakoku edicts, Tokugawa Japan completely severed all diplomatic and commercial contact with every foreign country, including Korea, Ryūkyū, and China.',
      'The Matsumae domain mediated trade with the Ainu people in Ezo (Hokkaido).',
    ],
    falseIndex: 2,
    trapPattern: 'exaggerated_absolute',
    explanationHtml:
      '<b>Exaggerated Absolute Trap:</b> Modern textbooks emphasize the "Four Gateways" (Nagasaki, Tsushima, Satsuma, Matsumae). Saying Japan severed <i>all</i> contact with <i>every</i> country is a classic extreme-absolute distractor.',
  },
  {
    id: 'trap_meiji_timeline',
    eraId: 'modern',
    examTag: 'UNIVERSITY ENTRANCE • MEIJI REFORMS',
    title: 'Sequence of Meiji State-Building',
    statements: [
      'The Charter Oath of Five Articles was promulgated in 1868 to outline the new Meiji government’s principles.',
      'The Meiji government enacted the Meiji Constitution (1889) before abolishing the feudal domains (Haihan Chiken) so that prefectural assemblies could draft it.',
      'The Land Tax Reform (Chiso Kaisei, 1873) shifted taxation from rice yields to cash payments based on assessed land value.',
      'The Iwakura Mission departed in 1871 to study Western legal, industrial, and educational systems.',
    ],
    falseIndex: 1,
    trapPattern: 'chronological_swap',
    explanationHtml:
      '<b>Chronological Swap Trap:</b> Haihan Chiken (abolition of domains) occurred in <b>1871</b> — 18 years <i>before</i> the Meiji Constitution was promulgated in <b>1889</b>.',
  },
  {
    id: 'trap_heian_tang',
    eraId: 'classical',
    examTag: 'COMMON TEST • CLASSICAL EAST ASIA',
    title: 'Heian Court & Continental Exchange',
    statements: [
      'Emperor Kanmu relocated the imperial capital to Heian-kyō in 794 CE.',
      'Sugawara no Michizane recommended suspending official Kentōshi missions to Tang China in 894 CE.',
      'Private merchant ships from Song China continued to arrive at Dazaifu and Hakata even after official envoys ceased.',
      'Emperor Kanmu ordered the Kamakura Shogunate to standardize the kana syllabary for court poetry.',
    ],
    falseIndex: 3,
    trapPattern: 'anachronistic_term',
    explanationHtml:
      '<b>Anachronistic Term Trap:</b> The <b>Kamakura Shogunate</b> was founded in <b>1185/1192</b> — nearly 400 years after Emperor Kanmu (r. 781–806)!',
  },
  {
    id: 'trap_opium_nanjing',
    eraId: 'modern',
    examTag: 'WORLD HISTORY • 19TH C. TREATIES',
    title: 'First Opium War & Treaty of Nanjing',
    statements: [
      'Lin Zexu confiscated and destroyed British opium stockpiles at Humen in 1839.',
      'Under the 1842 Treaty of Nanjing, Britain ceded Hong Kong Island to the Qing Dynasty in exchange for five open treaty ports.',
      'The treaty abolished the Cohong merchant guild monopoly in Canton.',
      'Subsequent supplementary treaties introduced extraterritoriality and most-favored-nation clauses.',
    ],
    falseIndex: 1,
    trapPattern: 'subject_object',
    explanationHtml:
      '<b>Subject-Object Reversal Trap:</b> The <b>Qing Dynasty</b> ceded Hong Kong Island to <b>Britain</b> — not the other way around!',
  },
  {
    id: 'trap_westphalia_discovery',
    eraId: 'early-modern',
    examTag: 'WORLD HISTORY • EARLY MODERN EUROPE',
    title: 'Reformation & Sovereign States',
    statements: [
      'Martin Luther’s Ninety-Five Theses (1517) sparked the Protestant Reformation in German lands.',
      'The Peace of Westphalia (1648) concluded the Thirty Years’ War and recognized territorial sovereignty.',
      'The Peace of Westphalia also dissolved the United Nations Security Council in Geneva.',
      'Silver mined at Potosí in the Spanish Americas flowed into both European and East Asian markets.',
    ],
    falseIndex: 2,
    trapPattern: 'anachronistic_term',
    explanationHtml:
      '<b>Anachronistic Term Trap:</b> The <b>United Nations</b> was founded in <b>1945</b> — nearly three centuries after the 1648 Peace of Westphalia.',
  },
  {
    id: 'trap_ww1_versailles',
    eraId: 'contemporary',
    examTag: 'REKISHI SOGO • INTERWAR DIPLOMACY',
    title: 'Post-WWI International Order',
    statements: [
      'Japan joined the League of Nations as a permanent Council member in 1920.',
      'The Washington Naval Conference (1921–22) set capital-ship tonnage ratios among major naval powers.',
      'The United States ratified the Treaty of Versailles immediately and served as the permanent chair of the League of Nations.',
      'The 1929 Wall Street Crash triggered a global depression that strained democratic governments.',
    ],
    falseIndex: 2,
    trapPattern: 'subject_object',
    explanationHtml:
      '<b>Subject-Object / Fact Reversal Trap:</b> Although President Wilson proposed the League of Nations, the U.S. Senate <b>rejected</b> the Treaty of Versailles and never joined the League!',
  },
];

// ==================== 2. VERTICAL THEME-HISTORY MORPH DATA ====================

export interface VerticalThemeStep {
  nodeId: string;
  yearLabel: string;
  title: string;
  eraLabel: string;
  mechanism: string;
}

export interface VerticalThemeQuizItem {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VerticalThemeThread {
  id: 'taxation_land' | 'silver_currency' | 'east_asian_diplomacy';
  title: string;
  jpTitle: RubySegment[];
  color: string;
  subtitle: string;
  nodeIds: string[];
  steps: VerticalThemeStep[];
  quiz: VerticalThemeQuizItem[];
}

export const VERTICAL_THEME_THREADS: VerticalThemeThread[] = [
  {
    id: 'taxation_land',
    title: 'Taxation & Land Systems',
    jpTitle: [
      { text: '税制', ruby: 'ぜいせい' },
      { text: 'と' },
      { text: '土地制度', ruby: 'とちせいど' },
    ],
    color: '#F3E5AB',
    subtitle: 'Public land allotments → private manors → village surveys → modern cash land tax',
    nodeIds: ['jp_taika', 'jp_heian', 'jp_mongol_defense', 'jp_sakoku', 'jp_meiji'],
    steps: [
      {
        nodeId: 'jp_taika',
        yearLabel: '645–701 CE',
        title: 'Ritsuryō Handen-Shūju',
        eraLabel: 'Classical',
        mechanism: 'State-owned farmland allotted per census head; grain/cloth/corvée tax.',
      },
      {
        nodeId: 'jp_heian',
        yearLabel: '8th–11th C.',
        title: 'Shōen Private Estates',
        eraLabel: 'Heian',
        mechanism: 'Tax-exempt noble & temple manors erode direct imperial land control.',
      },
      {
        nodeId: 'jp_sakoku',
        yearLabel: '1582–1598 / Edo',
        title: 'Taikō Kenchi & Kokudaka',
        eraLabel: 'Early Modern',
        mechanism: 'Standardized rice-yield village surveys separate warriors from peasants.',
      },
      {
        nodeId: 'jp_meiji',
        yearLabel: '1873 CE',
        title: 'Meiji Land Tax Reform',
        eraLabel: 'Modern',
        mechanism: '3% cash tax on assessed land value stabilizes modern state budgets.',
      },
    ],
    quiz: [
      {
        prompt: 'How did the 1873 Meiji Land Tax Reform fundamentally differ from Edo-period kokudaka taxation?',
        options: [
          'Taxes were paid in cash based on assessed land value rather than annual rice harvest yields',
          'Taxes were paid exclusively in silk textiles to Kyoto nobles',
          'Private land ownership was abolished in favor of Ritsuryō allotments',
          'Only foreign treaty-port merchants paid land taxes',
        ],
        correctIndex: 0,
        explanation: 'Switching from harvest-dependent rice payments to fixed cash taxes gave the Meiji state predictable annual revenue.',
      },
      {
        prompt: 'Which sequence correctly traces Japan’s long-term land-tax evolution?',
        options: [
          'Handen-Shūju → Shōen Manors → Kokudaka Village Surveys → Cash Land Tax (1873)',
          'Cash Land Tax → Shōen Manors → Handen-Shūju → Kokudaka',
          'Kokudaka → Handen-Shūju → Cash Land Tax → Shōen Manors',
          'Shōen Manors → Cash Land Tax → Kokudaka → Handen-Shūju',
        ],
        correctIndex: 0,
        explanation: 'From state allotment (Ritsuryō) to private estates (Shōen), unified rice surveys (Kenchi/Kokudaka), and modern cash taxation (1873).',
      },
    ],
  },
  {
    id: 'silver_currency',
    title: 'Global Silver & Currency Flows',
    jpTitle: [
      { text: '銀', ruby: 'ぎん' },
      { text: 'と' },
      { text: '貨幣', ruby: 'かへい' },
      { text: 'の' },
      { text: '世界史', ruby: 'せかいし' },
    ],
    color: '#00F0FF',
    subtitle: 'Tang/Song coinage → Iwami & Potosí silver boom → Industrial gold standard → Postwar finance',
    nodeIds: ['wd_tang', 'jp_tanegashima', 'wd_exploration', 'jp_sakoku', 'wd_interwar'],
    steps: [
      {
        nodeId: 'wd_tang',
        yearLabel: '7th–13th C.',
        title: 'Tang & Song Copper Coins',
        eraLabel: 'Classical',
        mechanism: 'Chinese bronze coins circulate across East Asia as standard maritime currency.',
      },
      {
        nodeId: 'wd_exploration',
        yearLabel: '1530s–1600s',
        title: 'Potosí & Iwami Silver Boom',
        eraLabel: 'Early Modern',
        mechanism: 'Andean and Japanese silver converge on Ming China’s Single-Whip silver tax economy.',
      },
      {
        nodeId: 'jp_sakoku',
        yearLabel: '1639–1853',
        title: 'Nagasaki Silver & Copper Trade',
        eraLabel: 'Edo',
        mechanism: 'Shogunate regulates bullion outflow via Dutch & Chinese merchants at Nagasaki.',
      },
      {
        nodeId: 'wd_interwar',
        yearLabel: '1929–1931',
        title: 'Gold Standard Crisis',
        eraLabel: 'Modern',
        mechanism: 'Global depression breaks the classical gold standard and triggers managed currencies.',
      },
    ],
    quiz: [
      {
        prompt: 'Why did 16th-century Japanese silver (Iwami Ginzan) and Andean silver (Potosí) both flow heavily toward Ming China?',
        options: [
          'Ming China’s Single-Whip Tax Reform required taxes to be paid in silver, creating massive demand',
          'Ming China had banned all silk and porcelain exports',
          'Europe prohibited the use of silver coins after 1543',
          'Japan and Spain shared a single central bank in Nagasaki',
        ],
        correctIndex: 0,
        explanation: 'China’s silver-denominated tax system made East Asia the world’s primary silver sink in the 16th–17th centuries.',
      },
      {
        prompt: 'What global monetary shock hit Japan and Western economies between 1929 and 1931?',
        options: [
          'The Great Depression forced major powers off the Gold Standard',
          'The invention of copper coins in Tang China',
          'The discovery of Potosí silver mines',
          'The signing of the Peace of Westphalia',
        ],
        correctIndex: 0,
        explanation: 'Britain and Japan abandoned the gold standard in 1931 during the Great Depression to allow monetary stimulus.',
      },
    ],
  },
  {
    id: 'east_asian_diplomacy',
    title: 'East Asian Diplomacy',
    jpTitle: [
      { text: '東アジア', ruby: 'ひがしあじあ' },
      { text: '外交秩序', ruby: 'がいこうちつじょ' },
    ],
    color: '#2CE69B',
    subtitle: 'Tributary envoys → Mongol shocks → Four Gateways → Treaty-port & postwar diplomacy',
    nodeIds: ['jp_heian', 'jp_mongol_defense', 'jp_sakoku', 'jp_perry', 'jp_miracle'],
    steps: [
      {
        nodeId: 'jp_heian',
        yearLabel: '630–894 CE',
        title: 'Kentōshi & Tang Order',
        eraLabel: 'Classical',
        mechanism: 'Official embassies import continental law and Buddhism before halting in 894.',
      },
      {
        nodeId: 'jp_mongol_defense',
        yearLabel: '1274–1281',
        title: 'Mongol Invasions (Genkō)',
        eraLabel: 'Feudal',
        mechanism: 'Yuan Dynasty’s maritime expeditions test Japan’s samurai coastal defense.',
      },
      {
        nodeId: 'jp_sakoku',
        yearLabel: '1639–1853',
        title: 'Four Gateways Diplomacy',
        eraLabel: 'Early Modern',
        mechanism: 'Managed ties via Korea (Tsushima), Ryūkyū (Satsuma), Dutch/Qing (Nagasaki), Ainu (Matsumae).',
      },
      {
        nodeId: 'jp_perry',
        yearLabel: '1853–1858',
        title: 'Treaty of Kanagawa & Opening',
        eraLabel: 'Modern',
        mechanism: 'Gunboat diplomacy pulls Japan into Western international treaty law.',
      },
    ],
    quiz: [
      {
        prompt: 'How did the 1854–1858 treaties transform Japan’s diplomatic framework compared to the Edo Four Gateways?',
        options: [
          'Japan entered Western-style unequal bilateral treaties with open ports and extraterritoriality',
          'Japan resumed official Kentōshi embassies to the Tang Dynasty',
          'All diplomatic missions were moved exclusively to Tsushima',
          'Japan joined the European Peace of Westphalia in 1854',
        ],
        correctIndex: 0,
        explanation: 'The 1854 Treaty of Kanagawa and 1858 commercial treaties replaced Edo’s managed gateways with Western treaty-port diplomacy.',
      },
    ],
  },
];

// ==================== 3. BLANK-SLATE RECALL MASTERY CHALLENGE ====================

export interface BlankSlatePinTarget {
  id: string;
  label: string;
  role: string;
  /** Normalized SVG coordinates on 600x300 equirectangular blank map */
  x: number;
  y: number;
  /** True historical year for blank timeline placement */
  year: number;
  yearLabel: string;
}

export interface BlankSlateChallenge {
  id: string;
  eraId: string;
  title: string;
  jpTitle: RubySegment[];
  timelineStart: number;
  timelineEnd: number;
  causalPrompt: string;
  targets: BlankSlatePinTarget[];
}

export const BLANK_SLATE_CHALLENGES: BlankSlateChallenge[] = [
  {
    id: 'bs_classical',
    eraId: 'classical',
    title: 'Classical Silk Road & Heian Recall',
    jpTitle: [{ text: '古典期', ruby: 'こてんき' }, { text: '・シルクロード白地図再現' }],
    timelineStart: 550,
    timelineEnd: 950,
    causalPrompt: 'Place each capital/hub on the blank map AND plot its year on the blank timeline from memory.',
    targets: [
      { id: 'bs_taika', label: 'Nara / Asuka (Taika Reforms)', role: 'Ritsuryō State Origin', x: 518, y: 112, year: 645, yearLabel: '645 CE' },
      { id: 'bs_changan', label: 'Chang’an (Tang Capital)', role: 'Silk Road Eastern Terminus', x: 468, y: 116, year: 618, yearLabel: '618 CE' },
      { id: 'bs_heian', label: 'Heian-kyō (Kyoto)', role: 'Kokufū Bunka Capital', x: 522, y: 108, year: 794, yearLabel: '794 CE' },
      { id: 'bs_baghdad', label: 'Baghdad (House of Wisdom)', role: 'Abbasid Scholarship Hub', x: 368, y: 120, year: 830, yearLabel: 'c. 830 CE' },
    ],
  },
  {
    id: 'bs_early_modern',
    eraId: 'early-modern',
    title: 'Early Modern Maritime & Edo Recall',
    jpTitle: [{ text: '近世', ruby: 'きんせい' }, { text: '・大航海と江戸白地図再現' }],
    timelineStart: 1500,
    timelineEnd: 1700,
    causalPrompt: 'Place the key trade ports & treaty cities on the blank world map and plot their dates without hints.',
    targets: [
      { id: 'bs_lisbon', label: 'Lisbon (Portuguese Reach Japan)', role: 'Iberian Maritime Hub → Tanegashima', x: 284, y: 104, year: 1543, yearLabel: '1543 CE' },
      { id: 'bs_nagasaki', label: 'Nagasaki (Sakoku / Dejima)', role: 'Edo Maritime Gateway', x: 506, y: 118, year: 1639, yearLabel: '1639 CE' },
      { id: 'bs_westphalia', label: 'Westphalia (Central Europe)', role: 'Sovereign State Treaty', x: 312, y: 84, year: 1648, yearLabel: '1648 CE' },
      { id: 'bs_potosi', label: 'Potosí (Andean Silver)', role: 'Global Silver Source', x: 186, y: 210, year: 1545, yearLabel: '1545 CE' },
    ],
  },
  {
    id: 'bs_modern',
    eraId: 'modern',
    title: '1868 Meiji & Global Steam Recall',
    jpTitle: [{ text: '近代', ruby: 'きんだい' }, { text: '・明治維新と産業世界白地図' }],
    timelineStart: 1840,
    timelineEnd: 1935,
    causalPrompt: 'Reconstruct the spatial & chronological arc of 19th-century modernization from memory.',
    targets: [
      { id: 'bs_london', label: 'London (Crystal Palace)', role: 'Industrial Core', x: 298, y: 78, year: 1851, yearLabel: '1851 CE' },
      { id: 'bs_tokyo', label: 'Tokyo / Edo (Meiji Restoration)', role: 'New Imperial Capital & Meiji Reform', x: 526, y: 109, year: 1868, yearLabel: '1868 CE' },
      { id: 'bs_berlin', label: 'Berlin (German Unification)', role: 'Central European Empire', x: 322, y: 76, year: 1871, yearLabel: '1871 CE' },
      { id: 'bs_ny', label: 'New York (Wall Street Crash)', role: 'Global Depression Epicenter', x: 176, y: 102, year: 1929, yearLabel: '1929 CE' },
    ],
  },
];

export function renderBlankMapContinentOutlinesSvg(): string {
  // Subtle unlabeled silhouette outlines of continents for Blank-Slate Recall (600x300 equirectangular)
  return `
    <g class="bs-continents" fill="rgba(26, 46, 82, 0.72)" stroke="rgba(158, 178, 204, 0.36)" stroke-width="1.2">
      <!-- North America -->
      <path d="M55,48 L120,42 L185,55 L205,90 L180,122 L155,148 L138,150 L118,124 L82,96 Z" />
      <!-- South America -->
      <path d="M155,156 L198,166 L224,198 L206,246 L184,274 L170,256 L166,204 L148,176 Z" />
      <!-- Europe -->
      <path d="M282,54 L338,48 L356,74 L334,98 L302,106 L278,96 L284,74 Z" />
      <!-- Africa -->
      <path d="M282,114 L344,114 L368,144 L356,202 L330,248 L306,236 L294,180 L272,146 Z" />
      <!-- Asia -->
      <path d="M352,48 L480,46 L536,68 L528,118 L494,148 L452,158 L412,152 L374,132 L348,104 Z" />
      <!-- Japan Archipelago -->
      <path d="M512,96 L528,94 L532,114 L518,124 L504,122 L508,108 Z" />
      <!-- Australia -->
      <path d="M474,202 L532,202 L542,238 L516,254 L478,242 Z" />
    </g>
    <g class="bs-graticule" stroke="rgba(255,255,255,0.06)" stroke-width="0.7">
      <line x1="0" y1="150" x2="600" y2="150" />
      <line x1="300" y1="0" x2="300" y2="300" />
      <line x1="0" y1="75" x2="600" y2="75" />
      <line x1="0" y1="225" x2="600" y2="225" />
      <line x1="150" y1="0" x2="150" y2="300" />
      <line x1="450" y1="0" x2="450" y2="300" />
    </g>
  `;
}

export function renderThemeMorphRibbonHtml(
  activeTheme: VerticalThemeThread,
  quizOpen: boolean,
  quizIdx: number,
  quizChosen: number | null
): string {
  const q = activeTheme.quiz[quizIdx % activeTheme.quiz.length];
  return `
    <div class="theme-morph-ribbon" style="--tm-col:${activeTheme.color}">
      <div class="tm-top-row">
        <div class="tm-pills">
          ${VERTICAL_THEME_THREADS.map(
            (th) => `
            <button class="cont-arc-pill ${th.id === activeTheme.id ? 'active' : ''}" data-tm-id="${th.id}" style="--arc-col:${th.color}">
              🧵 ${escapeHtml(th.title)}
            </button>
          `
          ).join('')}
        </div>
        <div class="tm-actions">
          <button id="btn-tm-quiz" class="mini-gold-btn">
            ${quizOpen ? '✕ Close Thread Quiz' : '⚡ Rapid-Fire Thread Quiz'}
          </button>
        </div>
      </div>

      <div class="tm-thread-strip">
        ${activeTheme.steps
          .map(
            (st, idx) => `
          ${idx > 0 ? '<span class="tm-thread-arrow">━━▶</span>' : ''}
          <button class="tm-step-chip" data-node="${st.nodeId}" title="${escapeHtml(st.mechanism)}">
            <span class="tm-step-yr">${escapeHtml(st.yearLabel)}</span>
            <span class="tm-step-tt">${escapeHtml(st.title)}</span>
          </button>
        `
          )
          .join('')}
      </div>

      ${
        quizOpen && q
          ? `
        <div class="tm-quiz-box">
          <div class="tm-quiz-head">
            <span class="box-label">THREAD RAPID-FIRE (${quizIdx + 1}/${activeTheme.quiz.length}) • ${renderRuby(activeTheme.jpTitle)}</span>
            <span class="tm-quiz-sub">${escapeHtml(activeTheme.subtitle)}</span>
          </div>
          <div class="tm-quiz-prompt">${escapeHtml(q.prompt)}</div>
          <div class="tm-quiz-opts">
            ${q.options
              .map((opt, idx) => {
                let cls = 'quiz-opt';
                if (quizChosen !== null) {
                  if (idx === q.correctIndex) cls += ' opt-correct';
                  else if (idx === quizChosen) cls += ' opt-wrong';
                }
                return `<button class="${cls}" data-tm-opt="${idx}">${escapeHtml(opt)}</button>`;
              })
              .join('')}
          </div>
          ${
            quizChosen !== null
              ? `
            <div class="quiz-explain ${quizChosen === q.correctIndex ? 'exp-ok' : 'exp-err'}">
              ${escapeHtml(q.explanation)}
              ${
                activeTheme.quiz.length > 1
                  ? `<button id="btn-tm-next-q" class="mini-cyan-btn" style="margin-left:8px;">Next Question →</button>`
                  : ''
              }
            </div>
          `
              : ''
          }
        </div>
      `
          : ''
      }
    </div>
  `;
}
