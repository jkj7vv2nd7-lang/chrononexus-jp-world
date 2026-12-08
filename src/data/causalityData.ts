import { rb } from '../textEngine';
import {
  CausalityRelationType,
  CauseCategory,
  RubySegment,
  TrackType,
} from '../types';

// ==================== RELATION METADATA ====================

export interface RelationMeta {
  id: CausalityRelationType;
  label: string;
  jpLabel: RubySegment[];
  color: string;
  symbol: string;
  description: string;
}

export const CAUSALITY_RELATIONS: RelationMeta[] = [
  {
    id: 'triggered',
    label: 'Triggered',
    jpLabel: [
      { text: '直接', ruby: 'ちょくせつ' },
      { text: '引', ruby: 'ひ' },
      { text: 'き', },
      { text: '起', ruby: 'お' },
      { text: 'こした' },
    ],
    color: '#00F0FF',
    symbol: '⚡',
    description: 'Direct immediate spark or decisive causal trigger.',
  },
  {
    id: 'accelerated',
    label: 'Accelerated',
    jpLabel: [
      { text: '加速', ruby: 'かそく' },
      { text: 'させた' },
    ],
    color: '#F3E5AB',
    symbol: '⏩',
    description: 'Intensified, escalated, or sped up an unfolding transformation.',
  },
  {
    id: 'indirect',
    label: 'Indirectly Caused',
    jpLabel: [
      { text: '間接的', ruby: 'かんせつてき' },
      { text: 'に' },
      { text: '影響', ruby: 'えいきょう' },
      { text: 'した' },
    ],
    color: '#2CE69B',
    symbol: '〰',
    description: 'Created structural pressure or distant shockwaves across regions.',
  },
];

// ==================== 1, 2, 3, 4: CAUSALITY CHAIN + DOMINO + ERROR + WHAT-IF ====================

export interface ChainEventCard {
  id: string;
  title: string;
  jpTerm: RubySegment[];
  year: number;
  yearLabel: string;
  track: TrackType;
  location: string;
  lat: number;
  lon: number;
  summary: string;
}

export interface ChainSolutionLink {
  fromId: string;
  toId: string;
  relation: CausalityRelationType;
  rationaleHtml: string;
}

export interface WhatIfScenario {
  removedCardId: string;
  removedTitle: string;
  promptHtml: string;
  options: Array<{
    id: string;
    label: string;
    collapsedCardIds: string[];
    correct: boolean;
    explanationHtml: string;
  }>;
}

export interface CausalityChainStage {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  eraLabel: string;
  subtitle: string;
  shardsReward: number;
  cards: ChainEventCard[];
  solution: ChainSolutionLink[];
  whatIf: WhatIfScenario;
}

export const CAUSALITY_CHAIN_STAGES: CausalityChainStage[] = [
  {
    id: 'chain_meiji_domino',
    title: 'Steam to Meiji: The East Asian Domino',
    jpTitle: [
      { text: '産業革命', ruby: 'さんぎょうかくめい' },
      { text: 'から' },
      { text: '明治維新', ruby: 'めいじいしん' },
      { text: 'へ' },
    ],
    eraLabel: '1760 – 1868 CE',
    subtitle: 'Reconstruct how British industrialization triggered a geopolitical chain reaction culminating in the Meiji Restoration.',
    shardsReward: 95,
    cards: [
      {
        id: 'c_ind_rev',
        title: 'Industrial Revolution',
        jpTerm: [{ text: '産業革命', ruby: 'さんぎょうかくめい' }],
        year: 1760,
        yearLabel: '1760s',
        track: 'world',
        location: 'Manchester & London',
        lat: 53.48,
        lon: -2.24,
        summary: 'Steam-powered textile mills and steamships drive Britain to seek Asian raw materials and markets.',
      },
      {
        id: 'c_opium_war',
        title: 'First Opium War',
        jpTerm: [{ text: 'アヘン戦争', ruby: 'あへんせんそう' }],
        year: 1840,
        yearLabel: '1840',
        track: 'world',
        location: 'Guangzhou & Nanjing',
        lat: 23.13,
        lon: 113.26,
        summary: 'British gunboats defeat Qing China, forcing the 1842 Treaty of Nanjing and shocking Edo leadership.',
      },
      {
        id: 'c_unequal_treaties',
        title: 'Black Ships & Unequal Treaties',
        jpTerm: [{ text: '開国', ruby: 'かいこく' }, { text: '・' }, { text: '不平等条約', ruby: 'ふびょうどうじょうやく' }],
        year: 1858,
        yearLabel: '1853–1858',
        track: 'japan',
        location: 'Uraga & Edo',
        lat: 35.24,
        lon: 139.72,
        summary: 'Perry’s steam fleet and the 1858 Harris Treaty end Sakoku, imposing extraterritoriality and tariff loss.',
      },
      {
        id: 'c_meiji_restoration',
        title: 'Meiji Restoration',
        jpTerm: [{ text: '明治維新', ruby: 'めいじいしん' }],
        year: 1868,
        yearLabel: '1868',
        track: 'japan',
        location: 'Kyoto & Tokyo',
        lat: 35.68,
        lon: 139.76,
        summary: 'Satsuma-Chōshū reformers topple the Tokugawa shogunate and launch rapid constitutional modernization.',
      },
    ],
    solution: [
      {
        fromId: 'c_ind_rev',
        toId: 'c_opium_war',
        relation: 'indirect',
        rationaleHtml: `Britain's ${rb('産業革命', 'さんぎょうかくめい')} (1760s) created industrial overproduction and steam gunboats, indirectly driving the triangular trade dispute that erupted into the 1840 ${rb('アヘン戦争', 'あへんせんそう')}.`,
      },
      {
        fromId: 'c_opium_war',
        toId: 'c_unequal_treaties',
        relation: 'accelerated',
        rationaleHtml: `Qing China's 1840–1842 defeat proved Western naval dominance, accelerating Western pressure and prompting the shogunate to sign the 1858 ${rb('日米修好通商条約', 'にちべいしゅうこうつうしょうじょうやく')} rather than risk war.`,
      },
      {
        fromId: 'c_unequal_treaties',
        toId: 'c_meiji_restoration',
        relation: 'triggered',
        rationaleHtml: `Inflation, loss of tariff autonomy, and political humiliation from the 1858 ${rb('不平等条約', 'ふびょうどうじょうやく')} directly triggered the anti-shogunate alliance that achieved the 1868 ${rb('明治維新', 'めいじいしん')}.`,
      },
    ],
    whatIf: {
      removedCardId: 'c_opium_war',
      removedTitle: 'First Opium War (1840)',
      promptHtml: `Suppose the ${rb('アヘン戦争', 'あへんせんそう')} (1840) never occurred and Qing China successfully repelled British gunboats. Which structural consequence would most likely collapse in Japan?`,
      options: [
        {
          id: 'wi_m_1',
          label: 'The Bakufu would lose its urgent cautionary example, delaying the 1858 treaty concessions and slowing the 1868 anti-shogunate crisis.',
          collapsedCardIds: ['c_unequal_treaties', 'c_meiji_restoration'],
          correct: true,
          explanationHtml: `Correct! Edo officials studied Qing's 1842 defeat closely (leading to the 1842 ${rb('薪水給与令', 'しんすいきゅうよれい')}). Without China's collapse, the urgency driving both rapid treaty concessions and Meiji state centralization would fracture.`,
        },
        {
          id: 'wi_m_2',
          label: 'The British Industrial Revolution of the 1760s would immediately reverse.',
          collapsedCardIds: ['c_ind_rev'],
          correct: false,
          explanationHtml: `Chronological fallacy! An event in 1840 cannot undo Britain's ${rb('産業革命', 'さんぎょうかくめい')} from the 1760s—causality flows forward in time.`,
        },
        {
          id: 'wi_m_3',
          label: 'Japan would instantly industrialize in 1841 with zero foreign contact.',
          collapsedCardIds: [],
          correct: false,
          explanationHtml: `Without Western geopolitical pressure and treaty-port technology transfers, the Tokugawa system had little structural incentive to dismantle feudal domains.`,
        },
      ],
    },
  },
  {
    id: 'chain_silver_firearms',
    title: 'Global Silver & Sengoku Unification',
    jpTitle: [
      { text: '大航海時代', ruby: 'だいこうかいじだい' },
      { text: 'と' },
      { text: '天下統一', ruby: 'てんかとういつ' },
    ],
    eraLabel: '1492 – 1575 CE',
    subtitle: 'Connect Iberian maritime expansion, Iwami Ginzan silver, and matchlock firearms to Japan’s Sengoku unification.',
    shardsReward: 95,
    cards: [
      {
        id: 'c_exploration',
        title: 'Age of Exploration',
        jpTerm: [{ text: '大航海時代', ruby: 'だいこうかいじだい' }],
        year: 1492,
        yearLabel: '1492–1510s',
        track: 'world',
        location: 'Lisbon & Malacca',
        lat: 38.72,
        lon: -9.14,
        summary: 'Portuguese and Spanish caravels establish Indian Ocean & Southeast Asian spice and silver trade routes.',
      },
      {
        id: 'c_iwami_silver',
        title: 'Iwami Ginzan Silver Boom',
        jpTerm: [{ text: '石見銀山', ruby: 'いわみぎんざん' }],
        year: 1533,
        yearLabel: '1533',
        track: 'japan',
        location: 'Shimane, Japan',
        lat: 35.11,
        lon: 132.44,
        summary: 'Cupellation refining turns Japan into one of the world’s largest silver exporters, attracting East Asian & European merchants.',
      },
      {
        id: 'c_tanegashima',
        title: 'Arrival of Matchlock Firearms',
        jpTerm: [{ text: '鉄砲伝来', ruby: 'てっぽうでんらい' }],
        year: 1543,
        yearLabel: '1543',
        track: 'japan',
        location: 'Tanegashima, Kagoshima',
        lat: 30.73,
        lon: 131.0,
        summary: 'Portuguese traders aboard a Chinese junk introduce arquebuses, rapidly mass-produced by Sakai smiths.',
      },
      {
        id: 'c_nagashino',
        title: 'Battle of Nagashino & Unification',
        jpTerm: [{ text: '長篠の戦い', ruby: 'ながしののたたかい' }],
        year: 1575,
        yearLabel: '1575',
        track: 'japan',
        location: 'Mikawa (Aichi)',
        lat: 34.92,
        lon: 137.56,
        summary: 'Oda Nobunaga deploys disciplined volley-fire musketeers behind palisades, shattering traditional cavalry warfare.',
      },
    ],
    solution: [
      {
        fromId: 'c_exploration',
        toId: 'c_iwami_silver',
        relation: 'indirect',
        rationaleHtml: `European maritime expansion into Asian waters during the ${rb('大航海時代', 'だいこうかいじだい')} (1492–1510s) converged with Ming China's booming silver demand, indirectly elevating the global value of ${rb('石見銀山', 'いわみぎんざん')} silver (1533+).`,
      },
      {
        fromId: 'c_iwami_silver',
        toId: 'c_tanegashima',
        relation: 'accelerated',
        rationaleHtml: `Japan's booming silver trade drew Portuguese-Chinese maritime networks directly to Kyushu, accelerating the 1543 ${rb('鉄砲伝来', 'てっぽうでんらい')} and funding mass gun production.`,
      },
      {
        fromId: 'c_tanegashima',
        toId: 'c_nagashino',
        relation: 'triggered',
        rationaleHtml: `Widespread domestic arquebus manufacturing after 1543 directly triggered Nobunaga's tactical revolution at the 1575 ${rb('長篠の戦い', 'ながしののたたかい')}.`,
      },
    ],
    whatIf: {
      removedCardId: 'c_tanegashima',
      removedTitle: 'Arrival of Firearms (1543)',
      promptHtml: `If ${rb('鉄砲伝来', 'てっぽうでんらい')} (1543) had never reached Japan, which downstream military transformation would collapse?`,
      options: [
        {
          id: 'wi_s_1',
          label: 'Oda Nobunaga’s volley-fire defeat of Takeda cavalry at Nagashino (1575) and rapid castle-architecture redesign would collapse.',
          collapsedCardIds: ['c_nagashino'],
          correct: true,
          explanationHtml: `Spot on! Without matchlocks mass-produced in Sakai and Kunitomo, ${rb('長篠の戦い', 'ながしののたたかい')} (1575) and the shift to stone-walled castles would not have unfolded in the same way.`,
        },
        {
          id: 'wi_s_2',
          label: 'Columbus’s 1492 voyage across the Atlantic would be erased.',
          collapsedCardIds: ['c_exploration'],
          correct: false,
          explanationHtml: `Removing a 1543 event in Kyushu cannot alter a 1492 Atlantic voyage—check the timeline direction!`,
        },
        {
          id: 'wi_s_3',
          label: 'Silver deposits at Iwami Ginzan would physically disappear in 1533.',
          collapsedCardIds: ['c_iwami_silver'],
          correct: false,
          explanationHtml: `Iwami Ginzan's silver refining boom began in 1533—ten years before firearms arrived in 1543.`,
        },
      ],
    },
  },
  {
    id: 'chain_interwar_shock',
    title: 'Great Depression to Postwar Order',
    jpTitle: [
      { text: '世界恐慌', ruby: 'せかいきょうこう' },
      { text: 'から' },
      { text: '戦後体制', ruby: 'せんごたいせい' },
      { text: 'へ' },
    ],
    eraLabel: '1929 – 1947 CE',
    subtitle: 'Trace how the Wall Street Crash rippled into bloc economies, wartime mobilization, and the postwar constitutional order.',
    shardsReward: 100,
    cards: [
      {
        id: 'c_crash_1929',
        title: 'Wall Street Crash & Great Depression',
        jpTerm: [{ text: '世界恐慌', ruby: 'せかいきょうこう' }],
        year: 1929,
        yearLabel: '1929',
        track: 'world',
        location: 'New York, USA',
        lat: 40.71,
        lon: -74.01,
        summary: 'US stock collapse freezes international credit and devastates Japanese raw silk exports.',
      },
      {
        id: 'c_showa_dep',
        title: 'Shōwa Depression & Bloc Economies',
        jpTerm: [{ text: '昭和恐慌', ruby: 'しょうわきょうこう' }, { text: '・' }, { text: 'ブロック経済', ruby: 'ぶろっくけいざい' }],
        year: 1930,
        yearLabel: '1930–1932',
        track: 'japan',
        location: 'Tokyo & Rural Tohoku',
        lat: 35.68,
        lon: 139.76,
        summary: 'Lifting the gold embargo amid global deflation ruins farmers; Western powers raise protective tariff walls.',
      },
      {
        id: 'c_manchuria',
        title: 'Manchurian Incident & Isolation',
        jpTerm: [{ text: '満州事変', ruby: 'まんしゅうじへん' }],
        year: 1931,
        yearLabel: '1931–1933',
        track: 'japan',
        location: 'Shenyang / Geneva',
        lat: 41.8,
        lon: 123.43,
        summary: 'Kwantung Army expansion and Japan’s 1933 League of Nations withdrawal fracture interwar diplomacy.',
      },
      {
        id: 'c_postwar_const',
        title: 'Postwar Constitution & Bretton Woods',
        jpTerm: [{ text: '日本国憲法', ruby: 'にほんこくけんぽう' }],
        year: 1946,
        yearLabel: '1945–1947',
        track: 'japan',
        location: 'Tokyo & Washington',
        lat: 35.67,
        lon: 139.74,
        summary: 'Total war collapse leads to popular sovereignty, pacifism, and an open global trade architecture.',
      },
    ],
    solution: [
      {
        fromId: 'c_crash_1929',
        toId: 'c_showa_dep',
        relation: 'triggered',
        rationaleHtml: `The 1929 ${rb('世界恐慌', 'せかいきょうこう')} collapsed US demand for Japanese silk, directly triggering Japan's 1930 ${rb('昭和恐慌', 'しょうわきょうこう')}.`,
      },
      {
        fromId: 'c_showa_dep',
        toId: 'c_manchuria',
        relation: 'accelerated',
        rationaleHtml: `Rural poverty and rising Western protectionist tariffs (such as the 1930 US Smoot-Hawley Tariff) accelerated military radicalism in the 1931 ${rb('満州事変', 'まんしゅうじへん')}, while 1932 ${rb('ブロック経済', 'ぶろっくけいざい')} blocs further hardened expansionism.`,
      },
      {
        fromId: 'c_manchuria',
        toId: 'c_postwar_const',
        relation: 'indirect',
        rationaleHtml: `The 1931–1945 escalation into total war and defeat indirectly reshaped both Japan's 1946 ${rb('日本国憲法', 'にほんこくけんぽう')} and global multilateral trade institutions.`,
      },
    ],
    whatIf: {
      removedCardId: 'c_crash_1929',
      removedTitle: '1929 Wall Street Crash',
      promptHtml: `If the 1929 ${rb('世界恐慌', 'せかいきょうこう')} had been averted and global silk trade stayed stable, which structural chain would most likely collapse?`,
      options: [
        {
          id: 'wi_i_1',
          label: 'The 1930 Shōwa rural collapse and Western protectionist tariffs would ease, weakening the domestic crisis that accelerated 1931 militarism.',
          collapsedCardIds: ['c_showa_dep', 'c_manchuria'],
          correct: true,
          explanationHtml: `Accurate structural analysis! The simultaneous shock of the 1929 crash and Japan's 1930 gold-embargo lift (${rb('金解禁', 'きんかいきん')}) devastated silk-farming villages and discredited party cabinets.`,
        },
        {
          id: 'wi_i_2',
          label: 'The 1868 Meiji Restoration would never have taken place.',
          collapsedCardIds: [],
          correct: false,
          explanationHtml: `The Meiji Restoration occurred in 1868—more than 60 years before 1929!`,
        },
        {
          id: 'wi_i_3',
          label: 'European empires would immediately abolish all tariffs in 1929.',
          collapsedCardIds: [],
          correct: false,
          explanationHtml: `Tariffs existed before 1929; what collapsed was the sudden retreat into closed sterling/dollar imperial blocs triggered by the Depression.`,
        },
      ],
    },
  },
];

// ==================== 7: CHAIN SPEED-RUN (5-STEP, 60 SECONDS) ====================

export interface SpeedRunChallenge {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  timeLimitSec: number;
  cards: ChainEventCard[];
  /** Ordered IDs from step 1 -> step 5 */
  correctOrder: string[];
  linkReasons: string[];
}

export const SPEED_RUN_CHALLENGES: SpeedRunChallenge[] = [
  {
    id: 'sr_modern_nexus',
    title: '5-Step Global Modernity Sprint',
    jpTitle: [{ text: '近代化', ruby: 'きんだいか' }, { text: '5連因果スプリント', ruby: 'ごれんいんがすぷりんと' }],
    timeLimitSec: 60,
    cards: [
      { id: 'sr1_1', title: 'British Industrial Revolution', jpTerm: [{ text: '産業革命', ruby: 'さんぎょうかくめい' }], year: 1760, yearLabel: '1760s', track: 'world', location: 'Britain', lat: 53.5, lon: -2.2, summary: 'Steam mechanization transforms global trade & naval power.' },
      { id: 'sr1_2', title: 'First Opium War', jpTerm: [{ text: 'アヘン戦争', ruby: 'あへんせんそう' }], year: 1840, yearLabel: '1840', track: 'world', location: 'China', lat: 23.1, lon: 113.2, summary: 'Treaty of Nanjing shatters the traditional Sinocentric order.' },
      { id: 'sr1_3', title: 'Perry’s Black Ships & Opening', jpTerm: [{ text: 'ペリー来航', ruby: 'ぺりーらいこう' }], year: 1853, yearLabel: '1853', track: 'japan', location: 'Uraga', lat: 35.2, lon: 139.7, summary: 'US steam fleet demands ports for trans-Pacific coaling.' },
      { id: 'sr1_4', title: 'Meiji Restoration', jpTerm: [{ text: '明治維新', ruby: 'めいじいしん' }], year: 1868, yearLabel: '1868', track: 'japan', location: 'Tokyo', lat: 35.7, lon: 139.8, summary: 'Centralized nation-state launches Fukoku Kyōhei reforms.' },
      { id: 'sr1_5', title: 'Meiji Constitution & Diet', jpTerm: [{ text: '大日本帝国憲法', ruby: 'だいにっぽんていこくけんぽう' }], year: 1889, yearLabel: '1889–1890', track: 'japan', location: 'Tokyo', lat: 35.7, lon: 139.7, summary: 'First modern constitutional parliamentary state in East Asia.' },
    ],
    correctOrder: ['sr1_1', 'sr1_2', 'sr1_3', 'sr1_4', 'sr1_5'],
    linkReasons: [
      'Steam power & factory exports drove Britain into Asian markets (1760s → 1840).',
      'Qing China’s defeat opened East Asia to Western treaty diplomacy (1840 → 1853).',
      'Foreign treaty pressure destabilized the Tokugawa shogunate (1853 → 1868).',
      'Meiji leaders pursued constitutional reform to revise unequal treaties (1868 → 1889–1890).',
    ],
  },
  {
    id: 'sr_eurasian_trade',
    title: '5-Step Eurasian Exchange Sprint',
    jpTitle: [{ text: 'ユーラシア交流', ruby: 'ゆーらしあこうりゅう' }, { text: '5連スプリント', ruby: 'ごれんすぷりんと' }],
    timeLimitSec: 60,
    cards: [
      { id: 'sr2_1', title: 'Mongol Empire & Pax Mongolica', jpTerm: [{ text: 'モンゴル帝国', ruby: 'もんごるていこく' }], year: 1206, yearLabel: '1206', track: 'world', location: 'Karakorum', lat: 47.2, lon: 102.8, summary: 'Trans-Eurasian postal relay unites overland commerce.' },
      { id: 'sr2_2', title: 'Mongol Invasions of Japan', jpTerm: [{ text: '元寇', ruby: 'げんこう' }], year: 1274, yearLabel: '1274–1281', track: 'japan', location: 'Hakata Bay', lat: 33.6, lon: 130.4, summary: 'Kamakura samurai repel Yuan fleets but exhaust shogunal finances.' },
      { id: 'sr2_3', title: 'Age of Exploration', jpTerm: [{ text: '大航海時代', ruby: 'だいこうかいじだい' }], year: 1492, yearLabel: '1492–1498', track: 'world', location: 'Iberian Peninsula', lat: 38.7, lon: -9.1, summary: 'Iberian navigators open direct maritime lanes to Asia.' },
      { id: 'sr2_4', title: 'Nanban Trade & Firearms', jpTerm: [{ text: '南蛮貿易', ruby: 'なんばんぼうえき' }], year: 1543, yearLabel: '1543–1549', track: 'japan', location: 'Tanegashima & Kyushu', lat: 30.7, lon: 131.0, summary: 'Portuguese merchants introduce matchlock firearms at Tanegashima (1543), followed by Christianity (1549).' },
      { id: 'sr2_5', title: 'Tokugawa Sakoku Maritime Control', jpTerm: [{ text: '鎖国体制', ruby: 'さこくたいせい' }], year: 1639, yearLabel: '1639–1641', track: 'japan', location: 'Dejima, Nagasaki', lat: 32.7, lon: 129.9, summary: 'Shogunate channels foreign trade through four controlled gateways.' },
    ],
    correctOrder: ['sr2_1', 'sr2_2', 'sr2_3', 'sr2_4', 'sr2_5'],
    linkReasons: [
      'Yuan Dynasty expansion projected Mongol power toward Japan (1206 → 1274).',
      'Marco Polo’s tales of Zipangu under Pax Mongolica inspired European explorers (1274 → 1492).',
      'Portuguese maritime networks reached East Asia and Kyushu (1492 → 1543).',
      'Fear of Iberian colonial influence led Tokugawa Iemitsu to ban Portuguese ships (1639) and relocate Dutch trade to Dejima (1641) (1543 → 1639–1641).',
    ],
  },
];

// ==================== 5: MULTI-CAUSE WEIGHING SCALE ====================

export interface CauseFactor {
  id: string;
  label: string;
  jpLabel: RubySegment[];
  category: CauseCategory;
  detail: string;
  /** Target pan: 'primary' (heavier structural driver) or 'secondary' (catalyst/supporting) */
  correctPan: 'primary' | 'secondary';
  weight: number; // 1 to 4
}

export interface WeighingScaleScenario {
  id: string;
  crisisTitle: string;
  jpTitle: RubySegment[];
  yearLabel: string;
  promptHtml: string;
  shardsReward: number;
  factors: CauseFactor[];
  synthesisHtml: string;
}

export const WEIGHING_SCALE_SCENARIOS: WeighingScaleScenario[] = [
  {
    id: 'scale_tokugawa',
    crisisTitle: 'Fall of the Tokugawa Shogunate',
    jpTitle: [{ text: '江戸幕府', ruby: 'えどばくふ' }, { text: 'の' }, { text: '滅亡', ruby: 'めつぼう' }],
    yearLabel: '1853 – 1868',
    promptHtml: `Weigh the multi-dimensional causes of the ${rb('幕末', 'ばくまつ')} crisis! Place the <b>2 Primary Structural Causes</b> on the heavy Left Pan and the <b>2 Secondary / Accelerating Factors</b> on the Right Pan.`,
    shardsReward: 85,
    factors: [
      {
        id: 'f_tok_econ',
        label: 'Treaty-Port Inflation & Fiscal Collapse',
        jpLabel: [{ text: '経済的要因', ruby: 'けいざいてきよういん' }],
        category: 'economic',
        detail: 'Gold outflow & silk export shock after 1858 crippled samurai stipends and sparked urban riots.',
        correctPan: 'primary',
        weight: 4,
      },
      {
        id: 'f_tok_pol',
        label: 'Loss of Diplomatic Sovereignty & Satsuma-Chōshū Alliance',
        jpLabel: [{ text: '政治的要因', ruby: 'せいじてきよういん' }],
        category: 'political',
        detail: 'Signing the Harris Treaty without imperial consent shattered shogunal legitimacy.',
        correctPan: 'primary',
        weight: 4,
      },
      {
        id: 'f_tok_rel',
        label: 'Sonnō Jōi & Kokugaku Ideology',
        jpLabel: [{ text: '思想・宗教的要因', ruby: 'しそう・しゅうきょうてきよういん' }],
        category: 'religious',
        detail: 'National Learning & Mito ideology gave reformers a unifying imperial vocabulary.',
        correctPan: 'secondary',
        weight: 2,
      },
      {
        id: 'f_tok_env',
        label: 'Tenpō Famine & Ansei Earthquakes',
        jpLabel: [{ text: '環境的要因', ruby: 'かんきょうてきよういん' }],
        category: 'environmental',
        detail: '1830s crop failures and 1855 Edo quake strained disaster relief budgets.',
        correctPan: 'secondary',
        weight: 2,
      },
    ],
    synthesisHtml: `Historians identify <b>Political Legitimacy Collapse</b> (imperial-shogunal rift) and <b>Economic Shock</b> (post-1858 inflation & fiscal insolvency) as the primary structural drivers, amplified by Sonnō Jōi ideology and environmental disasters.`,
  },
  {
    id: 'scale_ww1',
    crisisTitle: 'Outbreak of World War I',
    jpTitle: [{ text: '第一次世界大戦', ruby: 'だいいちじせかいたいせん' }, { text: 'の' }, { text: '勃発', ruby: 'ぼっぱつ' }],
    yearLabel: '1914',
    promptHtml: `Balance the causal weights behind the 1914 outbreak of ${rb('第一次世界大戦', 'だいいちじせかいたいせん')}. Separate the <b>2 Primary Structural Causes</b> from the <b>2 Secondary Amplifiers</b>.`,
    shardsReward: 85,
    factors: [
      {
        id: 'f_ww1_pol',
        label: 'Entangling Alliance Blocs & Imperialist Rivalry',
        jpLabel: [{ text: '政治的要因', ruby: 'せいじてきよういん' }],
        category: 'political',
        detail: 'Triple Alliance vs. Triple Entente turned a regional Balkan dispute into continental mobilization.',
        correctPan: 'primary',
        weight: 4,
      },
      {
        id: 'f_ww1_econ',
        label: 'Industrial Arms Race & Colonial Market Competition',
        jpLabel: [{ text: '経済的要因', ruby: 'けいざいてきよういん' }],
        category: 'economic',
        detail: 'Anglo-German dreadnought shipbuilding and railway rivalries (3B vs 3C policy) heightened tension.',
        correctPan: 'primary',
        weight: 4,
      },
      {
        id: 'f_ww1_rel',
        label: 'Pan-Slavism & Ethno-Religious Nationalism',
        jpLabel: [{ text: '思想・宗教的要因', ruby: 'しそう・しゅうきょうてきよういん' }],
        category: 'religious',
        detail: 'Cultural and confessional identities in the Balkans fueled the Sarajevo spark.',
        correctPan: 'secondary',
        weight: 2,
      },
      {
        id: 'f_ww1_env',
        label: 'Rail Timetable Rigidity & Resource Geography',
        jpLabel: [{ text: '環境・技術的要因', ruby: 'かんきょう・ぎじゅつてきよういん' }],
        category: 'environmental',
        detail: 'Coal/steel geography and inflexible railway mobilization schedules compressed diplomacy.',
        correctPan: 'secondary',
        weight: 2,
      },
    ],
    synthesisHtml: `While Pan-Slavic ideology sparked Sarajevo and rigid rail logistics accelerated mobilization, the <b>Entangling Alliance System</b> and <b>Imperialist Industrial Rivalry</b> formed the primary structural powder keg.`,
  },
  {
    id: 'scale_depression',
    crisisTitle: '1929 Great Depression & Global Contagion',
    jpTitle: [{ text: '世界恐慌', ruby: 'せかいきょうこう' }, { text: 'と' }, { text: '国際連鎖', ruby: 'こくさいれんさ' }],
    yearLabel: '1929 – 1933',
    promptHtml: `Sort the causes of the global ${rb('世界恐慌', 'せかいきょうこう')} into <b>2 Primary Structural Causes</b> and <b>2 Secondary Amplifiers</b>.`,
    shardsReward: 90,
    factors: [
      {
        id: 'f_dep_econ',
        label: 'Overproduction & Speculative Credit Bubble',
        jpLabel: [{ text: '経済的要因', ruby: 'けいざいてきよういん' }],
        category: 'economic',
        detail: 'Post-WWI US agricultural/industrial surplus met fragile margin-debt stock speculation.',
        correctPan: 'primary',
        weight: 4,
      },
      {
        id: 'f_dep_pol',
        label: 'Gold Standard Rigidity & Smoot-Hawley Tariff Blocs',
        jpLabel: [{ text: '政治的要因', ruby: 'せいじてきよういん' }],
        category: 'political',
        detail: 'Beggar-thy-neighbor tariffs and inflexible gold parities transmitted collapse worldwide.',
        correctPan: 'primary',
        weight: 4,
      },
      {
        id: 'f_dep_env',
        label: 'Dust Bowl Drought & Rural Crop Crisis',
        jpLabel: [{ text: '環境的要因', ruby: 'かんきょうてきよういん' }],
        category: 'environmental',
        detail: 'Severe 1930s Great Plains droughts and Tohoku cold snaps deepened agrarian misery.',
        correctPan: 'secondary',
        weight: 2,
      },
      {
        id: 'f_dep_rel',
        label: 'Laissez-Faire Orthodoxy & Social Anxiety',
        jpLabel: [{ text: '思想的要因', ruby: 'しそうてきよういん' }],
        category: 'religious',
        detail: 'Faith in self-correcting markets delayed fiscal stimulus until New Deal & Takahashi reforms.',
        correctPan: 'secondary',
        weight: 2,
      },
    ],
    synthesisHtml: `<b>Overproduction + Credit Fragility</b> and <b>Protectionist/Gold-Standard Policy Traps</b> were the primary engines of global contagion, worsened by ecological droughts and laissez-faire hesitation.`,
  },
];

// ==================== 6: SIMULTANEOUS CRISIS MANAGER ====================

export interface CrisisPerspective {
  id: string;
  city: string;
  jpCity: RubySegment[];
  faction: string;
  lat: number;
  lon: number;
  track: TrackType;
  initialStability: number; // 0..100
  initialTension: number; // 0..100
}

export interface CrisisChoice {
  id: string;
  label: string;
  historicalTag: string;
  effects: Record<string, { stabilityDelta: number; tensionDelta: number; reaction: string }>;
  outcomeNoteHtml: string;
}

export interface CrisisTurn {
  yearLabel: string;
  headline: string;
  dilemmaHtml: string;
  choices: CrisisChoice[];
}

export interface SimultaneousCrisisScenario {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  subtitle: string;
  shardsReward: number;
  perspectives: CrisisPerspective[];
  turns: CrisisTurn[];
}

export const CRISIS_SCENARIOS: SimultaneousCrisisScenario[] = [
  {
    id: 'crisis_bakumatsu',
    title: 'Bakumatsu Four-Capital Crisis',
    jpTitle: [{ text: '幕末', ruby: 'ばくまつ' }, { text: '・' }, { text: '四都市同時危機', ruby: 'よんとしどうじきき' }],
    subtitle: 'Navigate 1858–1867 simultaneously from Edo, Satsuma, London, and Washington.',
    shardsReward: 100,
    perspectives: [
      { id: 'edo', city: 'Edo', jpCity: [{ text: '江戸', ruby: 'えど' }], faction: 'Tokugawa Bakufu', lat: 35.68, lon: 139.76, track: 'japan', initialStability: 60, initialTension: 50 },
      { id: 'satsuma', city: 'Satsuma', jpCity: [{ text: '薩摩', ruby: 'さつま' }], faction: 'Reformist Domain', lat: 31.59, lon: 130.55, track: 'japan', initialStability: 65, initialTension: 45 },
      { id: 'london', city: 'London', jpCity: [{ text: 'ロンドン', ruby: 'ろんどん' }], faction: 'British Empire', lat: 51.5, lon: -0.12, track: 'world', initialStability: 75, initialTension: 40 },
      { id: 'washington', city: 'Washington', jpCity: [{ text: 'ワシントン', ruby: 'わしんとん' }], faction: 'United States', lat: 38.9, lon: -77.03, track: 'world', initialStability: 70, initialTension: 45 },
    ],
    turns: [
      {
        yearLabel: '1858',
        headline: 'Turn 1: The Harris Commercial Treaty Dilemma',
        dilemmaHtml: `US Consul Townsend Harris warns that British & French fleets—fresh from the Arrow War in China—will demand harsher terms unless Edo signs the ${rb('日米修好通商条約', 'にちべいしゅうこうつうしょうじょうやく')} now. Emperor Kōmei withholds imperial consent.`,
        choices: [
          {
            id: 'bak_t1_a',
            label: 'Sign the treaty immediately without Imperial sanction (Ii Naosuke’s Historical Path)',
            historicalTag: 'HISTORICAL',
            effects: {
              edo: { stabilityDelta: -18, tensionDelta: +18, reaction: 'Domestic backlash erupts into the Ansei Purge.' },
              satsuma: { stabilityDelta: -5, tensionDelta: +20, reaction: 'Sonnō Jōi radicals denounce unilateral Bakufu rule.' },
              london: { stabilityDelta: +10, tensionDelta: -12, reaction: 'Britain secures parallel Ansei Five-Power Treaties.' },
              washington: { stabilityDelta: +15, tensionDelta: -15, reaction: 'US achieves peaceful treaty ports & coaling rights.' },
            },
            outcomeNoteHtml: `Signing avoided immediate war with Britain and the US, but cost the ${rb('江戸幕府', 'えどばくふ')} its domestic legitimacy in Kyoto and Satsuma.`,
          },
          {
            id: 'bak_t1_b',
            label: 'Convene a broad Daimyō council (Kōbu Gattai) before signing',
            historicalTag: 'DIPLOMATIC DELAY',
            effects: {
              edo: { stabilityDelta: +8, tensionDelta: -6, reaction: 'Domain lords feel consulted, easing immediate domestic fury.' },
              satsuma: { stabilityDelta: +12, tensionDelta: -10, reaction: 'Satsuma gains leverage in national council politics.' },
              london: { stabilityDelta: -6, tensionDelta: +14, reaction: 'Royal Navy moves warships closer to Nagasaki.' },
              washington: { stabilityDelta: -8, tensionDelta: +12, reaction: 'Harris grows impatient over stalled trade talks.' },
            },
            outcomeNoteHtml: `Consulting domains stabilized internal consensus temporarily, while raising diplomatic pressure from London and Washington.`,
          },
        ],
      },
      {
        yearLabel: '1863',
        headline: 'Turn 2: Aftermath of the Bombardment of Kagoshima',
        dilemmaHtml: `Following the Namamugi Incident, Royal Navy warships shell Kagoshima (${rb('薩英戦争', 'さつえいせんそう')}). Both Satsuma and Britain realize military stalemate is costly.`,
        choices: [
          {
            id: 'bak_t2_a',
            label: 'Pivot Satsuma from anti-foreignism to British naval & industrial partnership',
            historicalTag: 'HISTORICAL',
            effects: {
              edo: { stabilityDelta: -12, tensionDelta: +10, reaction: 'Bakufu loses monopoly on Western arms imports.' },
              satsuma: { stabilityDelta: +18, tensionDelta: -14, reaction: 'Satsuma sends 19 students to London & modernizes rapidly.' },
              london: { stabilityDelta: +14, tensionDelta: -16, reaction: 'Britain backs pragmatic regional reformers in Japan.' },
              washington: { stabilityDelta: 0, tensionDelta: -4, reaction: 'Preoccupied by the US Civil War, Washington watches cautiously.' },
            },
            outcomeNoteHtml: `Recognizing Western industrial strength transformed ${rb('薩摩藩', 'さつまはん')} into the engine of Meiji modernization.`,
          },
          {
            id: 'bak_t2_b',
            label: 'Escalate Jōi (Expel the Barbarians) coastal blockades across Kyushu',
            historicalTag: 'HARDLINE',
            effects: {
              edo: { stabilityDelta: -10, tensionDelta: +16, reaction: 'Shogunate faces massive indemnity demands from four powers.' },
              satsuma: { stabilityDelta: -16, tensionDelta: +18, reaction: 'Coastal forts & textile workshops suffer heavy shelling.' },
              london: { stabilityDelta: -8, tensionDelta: +20, reaction: 'Britain coordinates a four-power fleet expedition.' },
              washington: { stabilityDelta: -5, tensionDelta: +10, reaction: 'US merchant vessels join joint naval escort.' },
            },
            outcomeNoteHtml: `Rigid expulsion without industrial parity risked turning Japan into a semi-colonial treaty zone like Qing China.`,
          },
        ],
      },
      {
        yearLabel: '1867',
        headline: 'Turn 3: Taisei Hōkan — Return of Sovereignty',
        dilemmaHtml: `Shogun Tokugawa Yoshinobu faces the Satsuma-Chōshū alliance while France courts Edo and Britain backs the southwestern domains. How should the transition proceed?`,
        choices: [
          {
            id: 'bak_t3_a',
            label: 'Peacefully return authority to the Imperial Court & honor international treaties',
            historicalTag: 'HISTORICAL',
            effects: {
              edo: { stabilityDelta: +10, tensionDelta: -12, reaction: 'Edo avoids destructive siege via Katsu-Saigō talks.' },
              satsuma: { stabilityDelta: +14, tensionDelta: -8, reaction: 'New Meiji government launches Charter Oath reforms.' },
              london: { stabilityDelta: +12, tensionDelta: -14, reaction: 'Britain recognizes the Meiji cabinet and expands trade.' },
              washington: { stabilityDelta: +10, tensionDelta: -10, reaction: 'Post-Civil War US welcomes a unified treaty partner.' },
            },
            outcomeNoteHtml: `Honoring existing treaties during ${rb('大政奉還', 'たいせいほうかん')} prevented foreign intervention and preserved Japanese independence.`,
          },
          {
            id: 'bak_t3_b',
            label: 'Invite direct foreign military intervention to defend the Shogunate',
            historicalTag: 'HIGH RISK',
            effects: {
              edo: { stabilityDelta: -14, tensionDelta: +22, reaction: 'Prolonged civil war fractures the archipelago.' },
              satsuma: { stabilityDelta: -12, tensionDelta: +20, reaction: 'Counter-intervention escalates proxy conflict.' },
              london: { stabilityDelta: -10, tensionDelta: +18, reaction: 'Anglo-French rivalry spills directly onto Japanese soil.' },
              washington: { stabilityDelta: -6, tensionDelta: +12, reaction: 'Pacific commerce halts amid maritime blockade.' },
            },
            outcomeNoteHtml: `Both Tokugawa Yoshinobu and Meiji leaders deliberately rejected foreign troop intervention to avoid the fate of partitioned states.`,
          },
        ],
      },
    ],
  },
  {
    id: 'crisis_interwar',
    title: '1931–1933 Interwar Diplomatic Crisis',
    jpTitle: [{ text: '戦間期', ruby: 'せんかんき' }, { text: '・' }, { text: '国際協調の岐路', ruby: 'こくさいきょうちょうのきろ' }],
    subtitle: 'Manage the Shōwa Depression & diplomatic shock across Tokyo, Nanjing, Geneva, and Washington.',
    shardsReward: 100,
    perspectives: [
      { id: 'tokyo', city: 'Tokyo', jpCity: [{ text: '東京', ruby: 'とうきょう' }], faction: 'Imperial Cabinet', lat: 35.68, lon: 139.76, track: 'japan', initialStability: 55, initialTension: 55 },
      { id: 'nanjing', city: 'Nanjing', jpCity: [{ text: '南京', ruby: 'なんきん' }], faction: 'Nationalist China', lat: 32.06, lon: 118.79, track: 'world', initialStability: 50, initialTension: 60 },
      { id: 'geneva', city: 'Geneva', jpCity: [{ text: 'ジュネーブ', ruby: 'じゅねーぶ' }], faction: 'League of Nations', lat: 46.2, lon: 6.14, track: 'world', initialStability: 65, initialTension: 45 },
      { id: 'dc', city: 'Washington', jpCity: [{ text: 'ワシントン', ruby: 'わしんとん' }], faction: 'US State Dept.', lat: 38.9, lon: -77.03, track: 'world', initialStability: 55, initialTension: 50 },
    ],
    turns: [
      {
        yearLabel: '1931',
        headline: 'Turn 1: Shōwa Depression & Economic Policy',
        dilemmaHtml: `The 1929 Great Depression collapses silk exports. Finance Minister Takahashi Korekiyo proposes leaving the gold standard to stimulate domestic recovery.`,
        choices: [
          {
            id: 'iw_t1_a',
            label: 'Adopt Takahashi Fiscal Stimulus & re-impose gold embargo',
            historicalTag: 'HISTORICAL RECOVERY',
            effects: {
              tokyo: { stabilityDelta: +18, tensionDelta: -10, reaction: 'Japan achieves the fastest industrial recovery among major economies.' },
              nanjing: { stabilityDelta: +4, tensionDelta: -4, reaction: 'Regional textile commerce steadies temporarily.' },
              geneva: { stabilityDelta: +6, tensionDelta: -4, reaction: 'Economists note Japan’s early Keynesian-style rebound.' },
              dc: { stabilityDelta: -4, tensionDelta: +8, reaction: 'Cheaper yen exports spark US tariff complaints.' },
            },
            outcomeNoteHtml: `Takahashi Korekiyo’s ${rb('高橋財政', 'たかはしざいせい')} ended deflation ahead of Europe and America.`,
          },
          {
            id: 'iw_t1_b',
            label: 'Maintain strict deflationary gold parity despite rural distress',
            historicalTag: 'AUSTERITY',
            effects: {
              tokyo: { stabilityDelta: -18, tensionDelta: +18, reaction: 'Rural bankruptcy fuels extremist radicalization.' },
              nanjing: { stabilityDelta: -6, tensionDelta: +8, reaction: 'Regional demand contracts sharply.' },
              geneva: { stabilityDelta: +4, tensionDelta: 0, reaction: 'Orthodox bankers approve, but political unrest spreads.' },
              dc: { stabilityDelta: +2, tensionDelta: -2, reaction: 'Exchange rates stay fixed amid shrinking trade.' },
            },
            outcomeNoteHtml: `Prolonged austerity deepened the 1930–1931 rural crisis and undermined parliamentary stability.`,
          },
        ],
      },
      {
        yearLabel: '1933',
        headline: 'Turn 2: The Lytton Report in Geneva',
        dilemmaHtml: `The League of Nations votes 42–1 to adopt the ${rb('リットン報告書', 'りっとんほうこくしょ')}, refusing to recognize Manchukuo while acknowledging Japanese economic interests.`,
        choices: [
          {
            id: 'iw_t2_a',
            label: 'Negotiate internationalized autonomous zone under League mediation',
            historicalTag: 'COOPERATIVE PATH',
            effects: {
              tokyo: { stabilityDelta: -6, tensionDelta: -10, reaction: 'Hardliners protest, but international credit remains open.' },
              nanjing: { stabilityDelta: +16, tensionDelta: -18, reaction: 'Chinese sovereignty principle is upheld diplomatically.' },
              geneva: { stabilityDelta: +18, tensionDelta: -16, reaction: 'Collective security gains vital credibility.' },
              dc: { stabilityDelta: +12, tensionDelta: -14, reaction: 'US Stimson Doctrine tensions de-escalate.' },
            },
            outcomeNoteHtml: `Remaining inside the ${rb('国際連盟', 'こくさいれんめい')} preserved Shidehara-era cooperative diplomacy.`,
          },
          {
            id: 'iw_t2_b',
            label: 'Walk out and withdraw from the League of Nations (Historical 1933)',
            historicalTag: 'HISTORICAL',
            effects: {
              tokyo: { stabilityDelta: +4, tensionDelta: +20, reaction: 'Short-term nationalist cheer masks strategic isolation.' },
              nanjing: { stabilityDelta: -14, tensionDelta: +22, reaction: 'Diplomatic containment collapses across North China.' },
              geneva: { stabilityDelta: -18, tensionDelta: +16, reaction: 'League authority weakens globally.' },
              dc: { stabilityDelta: -8, tensionDelta: +18, reaction: 'Pacific naval rivalry intensifies.' },
            },
            outcomeNoteHtml: `Japan's 1933 withdrawal (${rb('国際連盟脱退', 'こくさいれんめいだったい')}) marked the decisive break from the Washington-Versailles system.`,
          },
        ],
      },
    ],
  },
];

// ==================== 8: TURNING POINT BOSS BATTLE ====================

export interface EvidenceCard {
  id: string;
  title: string;
  jpTerm: RubySegment[];
  yearLabel: string;
  evidenceSummary: string;
  countersClaimId: string;
}

export interface BossClaim {
  id: string;
  misconceptionText: string;
  jpSubtext: string;
  rebuttalSuccessHtml: string;
  wrongHintHtml: string;
}

export interface TurningPointBoss {
  id: string;
  eraId: string;
  eraName: string;
  bossName: string;
  jpBossName: RubySegment[];
  title: string;
  shardsReward: number;
  maxShield: number;
  claims: BossClaim[];
  deck: EvidenceCard[];
}

export const TURNING_POINT_BOSSES: TurningPointBoss[] = [
  {
    id: 'boss_meiji_mirage',
    eraId: 'modern',
    eraName: 'Modernization & Upheaval',
    bossName: 'The Isolationist Mirage',
    jpBossName: [{ text: '孤立史観', ruby: 'こりつしかん' }, { text: 'の' }, { text: '幻影', ruby: 'げんえい' }],
    title: 'Turning Point Boss • Meiji & Global Causality',
    shardsReward: 130,
    maxShield: 3,
    claims: [
      {
        id: 'cl_m1',
        misconceptionText: '"Japan’s 1868 Meiji Restoration happened in total isolation from global events—nothing happening in Britain or China mattered!"',
        jpSubtext: '「明治維新は日本国内だけで完結し、世界史とは無関係だった！」',
        rebuttalSuccessHtml: `<b>SHIELD SHATTERED!</b> Britain's Industrial Revolution and Qing China's defeat in the 1840 ${rb('アヘン戦争', 'あへんせんそう')} directly convinced Edo and Meiji leaders that rapid reform was essential for survival.`,
        wrongHintHtml: 'Look for an Evidence Card proving that global industrial & East Asian geopolitical shocks directly pressured Japan.',
      },
      {
        id: 'cl_m2',
        misconceptionText: '"Meiji Japan simply copied Western factories overnight without sending any scholars abroad or studying foreign constitutions!"',
        jpSubtext: '「明治政府は海外視察もせず、一夜にして近代国家を作った！」',
        rebuttalSuccessHtml: `<b>SHIELD SHATTERED!</b> The 1871–1873 ${rb('岩倉使節団', 'いわくらしせつだん')} spent nearly two years touring the US and Europe to inspect industry, schools, and Bismarck’s state-building and Western institutions.`,
        wrongHintHtml: 'Choose the card documenting Meiji leaders’ landmark 1871 overseas study mission to the US and Europe.',
      },
      {
        id: 'cl_m3',
        misconceptionText: '"Japan’s 1858 Unequal Treaties were abolished automatically in 1868 as soon as the Emperor moved to Tokyo!"',
        jpSubtext: '「不平等条約は1868年に自動的に撤廃された！」',
        rebuttalSuccessHtml: `<b>BOSS DEFEATED!</b> Revising extraterritoriality (1894, effective 1899) and regaining full tariff autonomy (1911) required decades of legal codification and diplomatic negotiation (${rb('条約改正', 'じょうやくかいせい')}).`,
        wrongHintHtml: 'Play the Evidence Card showing how long legal & diplomatic reform actually took to revise the Unequal Treaties.',
      },
    ],
    deck: [
      {
        id: 'ev_opium_shock',
        title: 'Opium War & Industrial Gunboat Shock',
        jpTerm: [{ text: 'アヘン戦争', ruby: 'あへんせんそう' }, { text: 'の' }, { text: '衝撃', ruby: 'しょうげき' }],
        yearLabel: '1840–1853',
        evidenceSummary: 'Qing’s 1842 defeat alarmed Edo & Satsuma, prompting coastal reform and opening.',
        countersClaimId: 'cl_m1',
      },
      {
        id: 'ev_iwakura',
        title: 'Iwakura Mission Study Tour',
        jpTerm: [{ text: '岩倉使節団', ruby: 'いわくらしせつだん' }],
        yearLabel: '1871–1873',
        evidenceSummary: 'Senior ministers studied US & European factories, parliaments, and legal systems.',
        countersClaimId: 'cl_m2',
      },
      {
        id: 'ev_treaty_rev',
        title: 'Unequal Treaty Revisions',
        jpTerm: [{ text: '条約改正', ruby: 'じょうやくかいせい' }],
        yearLabel: '1894 / 1911',
        evidenceSummary: 'Mutsu Munemitsu’s 1894 Anglo-Japanese treaty ended consular courts (effective 1899); Komura Jutarō’s 1911 US-Japan treaty regained full tariff autonomy.',
        countersClaimId: 'cl_m3',
      },
      {
        id: 'ev_jomon_decoy',
        title: 'Jōmon Flame-Style Pottery',
        jpTerm: [{ text: '火焔型土器', ruby: 'かえんがたどき' }],
        yearLabel: 'c. 3000 BCE',
        evidenceSummary: 'Prehistoric earthenware from Niigata—unrelated to 19th-century diplomacy.',
        countersClaimId: 'none',
      },
    ],
  },
  {
    id: 'boss_sakoku_myth',
    eraId: 'early-modern',
    eraName: 'Seclusion & Enlightenment',
    bossName: 'The Hermit Kingdom Fallacy',
    jpBossName: [{ text: '完全鎖国', ruby: 'かんぜんさこく' }, { text: 'の' }, { text: '迷信', ruby: 'めいしん' }],
    title: 'Turning Point Boss • Edo’s Four Gateways',
    shardsReward: 120,
    maxShield: 3,
    claims: [
      {
        id: 'cl_s1',
        misconceptionText: '"During Edo Sakoku, Japan sealed every single border and had ZERO trade or diplomacy with any foreign country!"',
        jpSubtext: '「江戸時代の鎖国では外国との交流が一切ゼロだった！」',
        rebuttalSuccessHtml: `<b>SHIELD SHATTERED!</b> Modern textbooks emphasize the ${rb('四つの口', 'よっつのくち')} (Four Gateways): Nagasaki (Dutch/Qing), Tsushima (Joseon Korea), Satsuma (Ryūkyū), and Matsumae (Ainu).`,
        wrongHintHtml: 'Play the card proving Edo Japan maintained four regulated diplomatic & trade gateways.',
      },
      {
        id: 'cl_s2',
        misconceptionText: '"Edo scholars knew nothing about European science, medicine, or world geography until 1853!"',
        jpSubtext: '「1853年まで西洋科学や医学は一切知られていなかった！」',
        rebuttalSuccessHtml: `<b>SHIELD SHATTERED!</b> Through ${rb('蘭学', 'らんがく')} (Dutch Learning), Sugita Genpaku published <i>Kaitai Shinsho</i> (1774) and the shogunate received annual Dutch <i>Oranda Fūsetsugaki</i> world reports!`,
        wrongHintHtml: 'Select the Evidence Card detailing Dutch Learning (Rangaku) & medical translation in 1774.',
      },
      {
        id: 'cl_s3',
        misconceptionText: '"Japan’s Tokugawa economy was completely disconnected from East Asian silver and copper flows!"',
        jpSubtext: '「江戸経済は東アジアの銀・銅交易と無関係だった！」',
        rebuttalSuccessHtml: `<b>BOSS DEFEATED!</b> Japanese silver and later Nagasaki copper exports powered Ming/Qing commerce and VOC Asian trade networks!`,
        wrongHintHtml: 'Counter with the card detailing Nagasaki copper & silver bullion flows into East Asia.',
      },
    ],
    deck: [
      {
        id: 'ev_four_ports',
        title: 'The Four Gateways (Yottsu no Kuchi)',
        jpTerm: [{ text: '四つの口', ruby: 'よっつのくち' }],
        yearLabel: '1639–1854',
        evidenceSummary: 'Regulated diplomacy & commerce via Nagasaki, Tsushima, Satsuma, and Matsumae.',
        countersClaimId: 'cl_s1',
      },
      {
        id: 'ev_kaitai',
        title: 'Kaitai Shinsho & Rangaku Network',
        jpTerm: [{ text: '解体新書', ruby: 'かいたいしんしょ' }],
        yearLabel: '1774',
        evidenceSummary: 'Translation of Dutch anatomy text proved active scientific exchange through Dejima.',
        countersClaimId: 'cl_s2',
      },
      {
        id: 'ev_nagasaki_copper',
        title: 'Nagasaki Bullion & VOC Asian Trade',
        jpTerm: [{ text: '長崎貿易', ruby: 'ながさきぼうえき' }],
        yearLabel: '17th Century',
        evidenceSummary: 'Japanese silver & copper supplied Asian monetary systems via Dutch and Chinese ships.',
        countersClaimId: 'cl_s3',
      },
      {
        id: 'ev_taika_decoy',
        title: 'Taika Reforms of 645 CE',
        jpTerm: [{ text: '大化の改新', ruby: 'たいかのかいしん' }],
        yearLabel: '645 CE',
        evidenceSummary: '7th-century Asuka centralization—centuries before Tokugawa maritime control.',
        countersClaimId: 'none',
      },
    ],
  },
];

// ==================== 9: VISUAL RIPPLE MAP (3D GLOBE SHOCKWAVES) ====================

export interface RippleImpactWave {
  step: number;
  yearLabel: string;
  regionName: string;
  jpRegion: RubySegment[];
  lat: number;
  lon: number;
  track: TrackType;
  radiusDeg: number;
  impactHtml: string;
}

export interface RippleMapScenario {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  yearSpan: string;
  epicenterName: string;
  epicenterLat: number;
  epicenterLon: number;
  colorHex: number;
  accentCss: string;
  overviewHtml: string;
  waves: RippleImpactWave[];
}

export const RIPPLE_MAP_SCENARIOS: RippleMapScenario[] = [
  {
    id: 'ripple_pax_mongolica',
    title: 'Pax Mongolica: Eurasian Shockwave',
    jpTitle: [{ text: 'パクス・モンゴリカ', ruby: 'ぱくす・もんごりか' }],
    yearSpan: '1206 – 1368 CE',
    epicenterName: 'Karakorum & Dadu (Mongol Core)',
    epicenterLat: 47.2,
    epicenterLon: 102.8,
    colorHex: 0xf3e5ab,
    accentCss: '#F3E5AB',
    overviewHtml: `The Mongol unification of Eurasia created the ${rb('駅伝制', 'えきでんせい')} (Yam postal relay), radiating military, commercial, and technological shockwaves from Baghdad to Hakata Bay.`,
    waves: [
      {
        step: 1,
        yearLabel: '1258',
        regionName: 'West Asia (Baghdad & Ilkhanate)',
        jpRegion: [{ text: 'イルハン国', ruby: 'いるはんこく' }],
        lat: 33.3,
        lon: 44.4,
        track: 'world',
        radiusDeg: 18,
        impactHtml: 'Fall of Abbasid Baghdad links Persian astronomy, medicine, and Silk Road silver directly to Yuan China.',
      },
      {
        step: 2,
        yearLabel: '1274–1281',
        regionName: 'Japan (Hakata Bay & Kamakura)',
        jpRegion: [{ text: '元寇', ruby: 'げんこう' }, { text: '・' }, { text: '博多湾', ruby: 'はかたわん' }],
        lat: 33.6,
        lon: 130.4,
        track: 'japan',
        radiusDeg: 14,
        impactHtml: `Two Yuan-Goryeo invasions (${rb('文永・弘安の役', 'ぶんえい・こうあんのえき')}) introduce gunpowder bombs (<i>tetsuhau</i>) and strain Kamakura samurai finances.`,
      },
      {
        step: 3,
        yearLabel: '1295',
        regionName: 'Mediterranean Europe (Venice)',
        jpRegion: [{ text: 'ヴェネツィア', ruby: 'ゔぇねつぃあ' }],
        lat: 45.4,
        lon: 12.3,
        track: 'world',
        radiusDeg: 20,
        impactHtml: 'Marco Polo’s <i>Travels</i> publicizes "Zipangu" (Japan) and Chinese paper currency across Europe.',
      },
      {
        step: 4,
        yearLabel: '1347',
        regionName: 'Afro-Eurasian Trade Nodes',
        jpRegion: [{ text: '黒死病', ruby: 'こくしびょう' }, { text: '・' }, { text: '銀流通', ruby: 'ぎんりゅうつう' }],
        lat: 41.0,
        lon: 29.0,
        track: 'world',
        radiusDeg: 26,
        impactHtml: 'Hyper-connected overland and maritime routes accelerate both silver monetization and the Black Death pandemic.',
      },
    ],
  },
  {
    id: 'ripple_silver_trade',
    title: 'Global Silver Boom: Iwami & Potosí',
    jpTitle: [{ text: '世界銀貿易', ruby: 'せかいぎんぼうえき' }, { text: 'と' }, { text: '石見銀山', ruby: 'いわみぎんざん' }],
    yearSpan: '1533 – 1640 CE',
    epicenterName: 'Iwami Ginzan (Japan) & Manila Axis',
    epicenterLat: 35.11,
    epicenterLon: 132.44,
    colorHex: 0x00f0ff,
    accentCss: '#00F0FF',
    overviewHtml: `In the 16th century, Japan’s ${rb('石見銀山', 'いわみぎんざん')} supplied up to a third of the world’s silver, interlocking with Spanish Potosí silver to power the first truly global monetary network.`,
    waves: [
      {
        step: 1,
        yearLabel: '1543–1570',
        regionName: 'Kyushu & Nagasaki (Japan)',
        jpRegion: [{ text: '長崎', ruby: 'ながさき' }, { text: '・' }, { text: '南蛮貿易', ruby: 'なんばんぼうえき' }],
        lat: 32.75,
        lon: 129.87,
        track: 'japan',
        radiusDeg: 13,
        impactHtml: 'Japanese silver buys Chinese raw silk via Portuguese carracks and stimulates domestic castle-town markets.',
      },
      {
        step: 2,
        yearLabel: '1571',
        regionName: 'Manila Galleon Hub (Philippines)',
        jpRegion: [{ text: 'マニラ', ruby: 'まにら' }],
        lat: 14.6,
        lon: 121.0,
        track: 'world',
        radiusDeg: 16,
        impactHtml: 'Spanish silver from Potosí crosses the Pacific to Manila, meeting Japanese and Chinese merchant ships.',
      },
      {
        step: 3,
        yearLabel: '1581',
        regionName: 'Ming China (Single Whip Tax)',
        jpRegion: [{ text: '明', ruby: 'みん' }, { text: '・' }, { text: '一条鞭法', ruby: 'いちじょうべんぽう' }],
        lat: 31.2,
        lon: 121.4,
        track: 'world',
        radiusDeg: 20,
        impactHtml: `Ming China consolidates taxes into silver (${rb('一条鞭法', 'いちじょうべんぽう')}), turning China into the global sink for Japanese and American bullion.`,
      },
      {
        step: 4,
        yearLabel: '1602',
        regionName: 'Europe (Amsterdam)',
        jpRegion: [{ text: 'オランダ東インド会社', ruby: 'おらんだひがしいんどがいしゃ' }],
        lat: 52.37,
        lon: 4.89,
        track: 'world',
        radiusDeg: 22,
        impactHtml: 'The Dutch East India Company (VOC) arbitrages Japanese silver & copper in intra-Asian trade, fueling Amsterdam’s 17th-century commercial golden age.',
      },
    ],
  },
  {
    id: 'ripple_1929_crash',
    title: '1929 Great Depression: Financial Shockwave',
    jpTitle: [{ text: '1929年' }, { text: '世界恐慌', ruby: 'せかいきょうこう' }, { text: 'の' }, { text: '波及', ruby: 'はきゅう' }],
    yearSpan: '1929 – 1933 CE',
    epicenterName: 'Wall Street, New York',
    epicenterLat: 40.71,
    epicenterLon: -74.01,
    colorHex: 0xff4d6d,
    accentCss: '#FF4D6D',
    overviewHtml: `When the New York Stock Exchange crashed on October 24, 1929 (${rb('暗黒の木曜日', 'あんこくのもくようび')}), collapsing US capital flows radiated outward across Europe, Japan, and colonial economies.`,
    waves: [
      {
        step: 1,
        yearLabel: '1930',
        regionName: 'Japan (Shōwa Depression)',
        jpRegion: [{ text: '昭和恐慌', ruby: 'しょうわきょうこう' }],
        lat: 35.68,
        lon: 139.76,
        track: 'japan',
        radiusDeg: 15,
        impactHtml: `US silk demand plunges; coinciding with Japan's ${rb('金解禁', 'きんかいきん')}, rural silk farmers face catastrophic deflation.`,
      },
      {
        step: 2,
        yearLabel: '1931',
        regionName: 'Central Europe (Berlin & Vienna)',
        jpRegion: [{ text: 'ドイツ金融危機', ruby: 'どいつきんゆうきき' }],
        lat: 52.52,
        lon: 13.4,
        track: 'world',
        radiusDeg: 18,
        impactHtml: 'Withdrawal of US Dawes Plan loans collapses German banks, pushing unemployment past 6 million.',
      },
      {
        step: 3,
        yearLabel: '1931–1932',
        regionName: 'Britain & Sterling Bloc (London)',
        jpRegion: [{ text: 'ポンド・ブロック', ruby: 'ぽんど・ぶろっく' }],
        lat: 51.5,
        lon: -0.12,
        track: 'world',
        radiusDeg: 20,
        impactHtml: 'Britain leaves the gold standard (Sept 1931) and adopts imperial preference tariffs at the Ottawa Conference (1932).',
      },
      {
        step: 4,
        yearLabel: '1931–1933',
        regionName: 'East Asia & Manchuria',
        jpRegion: [{ text: '満州事変', ruby: 'まんしゅうじへん' }],
        lat: 41.8,
        lon: 123.43,
        track: 'japan',
        radiusDeg: 16,
        impactHtml: 'Following the Sept 1931 Manchurian Incident, 1932 Western tariff blocs harden Japan’s push for a Japan-Manchuria economic bloc and 1933 League withdrawal.',
      },
    ],
  },
];

// ==================== 10: CHRONOLOGICAL ORDERING TUG-OF-WAR ====================

export interface TugAnchor {
  id: string;
  year: number;
  yearLabel: string;
  title: string;
  track: TrackType;
}

export interface TugEventCard {
  id: string;
  title: string;
  jpTerm: RubySegment[];
  year: number;
  yearLabel: string;
  track: TrackType;
  clue: string;
  /** Index of the gap between anchors: 0 means before anchor[0], i means between anchor[i-1] and anchor[i] */
  correctSlotIndex: number;
}

export interface TugOfWarStage {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  subtitle: string;
  shardsReward: number;
  anchors: TugAnchor[];
  cards: TugEventCard[];
}

export const TUG_OF_WAR_STAGES: TugOfWarStage[] = [
  {
    id: 'tug_classical_feudal',
    title: 'Dual Timeline: Classical to Early Modern',
    jpTitle: [{ text: '年代配列', ruby: 'ねんだいはいれつ' }, { text: '・綱引きチャレンジ', ruby: 'つなひきちゃれんじ' }],
    subtitle: 'Slot un-dated Japan & World events into the exact interval between anchor dates to pull the Chrono-Scale to Victory!',
    shardsReward: 90,
    anchors: [
      { id: 'ta1', year: 794, yearLabel: '794 CE', title: 'Heian-kyō Founded', track: 'japan' },
      { id: 'ta2', year: 1185, yearLabel: '1185 CE', title: 'Kamakura Shogunate Dawn', track: 'japan' },
      { id: 'ta3', year: 1492, yearLabel: '1492 CE', title: 'Columbus Reaches Americas', track: 'world' },
      { id: 'ta4', year: 1603, yearLabel: '1603 CE', title: 'Tokugawa Shogunate Founded', track: 'japan' },
    ],
    cards: [
      {
        id: 'tc_taika',
        title: 'Taika Reforms & Ritsuryō Foundation',
        jpTerm: [{ text: '大化の改新', ruby: 'たいかのかいしん' }],
        year: 645,
        yearLabel: '645 CE',
        track: 'japan',
        clue: 'Pre-Heian Asuka court reform modeled on Tang China.',
        correctSlotIndex: 0, // before 794
      },
      {
        id: 'tc_crusade',
        title: 'First Crusade Launched in Europe',
        jpTerm: [{ text: '第1回十字軍', ruby: 'だいいっかいじゅうじぐん' }],
        year: 1096,
        yearLabel: '1096 CE',
        track: 'world',
        clue: 'Unfolded during Japan’s late Heian cloistered-emperor era.',
        correctSlotIndex: 1, // 794..1185
      },
      {
        id: 'tc_genko',
        title: 'Mongol Invasions of Japan (Genkō)',
        jpTerm: [{ text: '元寇', ruby: 'げんこう' }],
        year: 1274,
        yearLabel: '1274 CE',
        track: 'japan',
        clue: 'Kamakura samurai defended Hakata Bay against Kublai Khan.',
        correctSlotIndex: 2, // 1185..1492
      },
      {
        id: 'tc_tanegashima',
        title: 'Matchlock Firearms Arrive at Tanegashima',
        jpTerm: [{ text: '鉄砲伝来', ruby: 'てっぽうでんらい' }],
        year: 1543,
        yearLabel: '1543 CE',
        track: 'japan',
        clue: 'Portuguese merchants reached Kyushu half a century after 1492.',
        correctSlotIndex: 3, // 1492..1603
      },
      {
        id: 'tc_sakoku',
        title: 'Completion of Sakoku (Dejima Transfer)',
        jpTerm: [{ text: '鎖国完成', ruby: 'さこくかんせい' }],
        year: 1641,
        yearLabel: '1641 CE',
        track: 'japan',
        clue: 'Tokugawa Iemitsu moved Dutch traders to Dejima in Nagasaki.',
        correctSlotIndex: 4, // after 1603
      },
    ],
  },
  {
    id: 'tug_modern_world',
    title: 'Dual Timeline: Modern & Contemporary',
    jpTitle: [{ text: '近現代', ruby: 'きんげんだい' }, { text: '・年代綱引き', ruby: 'ねんだいつなひき' }],
    subtitle: 'Place 5 un-dated Modern Japan & World turning points into the exact chronological gaps.',
    shardsReward: 100,
    anchors: [
      { id: 'tb1', year: 1840, yearLabel: '1840', title: 'First Opium War', track: 'world' },
      { id: 'tb2', year: 1868, yearLabel: '1868', title: 'Meiji Restoration', track: 'japan' },
      { id: 'tb3', year: 1914, yearLabel: '1914', title: 'Outbreak of WWI', track: 'world' },
      { id: 'tb4', year: 1945, yearLabel: '1945', title: 'End of WWII', track: 'world' },
    ],
    cards: [
      {
        id: 'tc_french_rev',
        title: 'French Revolution & Declaration of Rights',
        jpTerm: [{ text: 'フランス革命', ruby: 'ふらんすかくめい' }],
        year: 1789,
        yearLabel: '1789',
        track: 'world',
        clue: 'Overthrew the Bourbon monarchy decades before the Opium War.',
        correctSlotIndex: 0, // before 1840
      },
      {
        id: 'tc_perry',
        title: 'Commodore Perry’s Black Ships at Uraga',
        jpTerm: [{ text: 'ペリー来航', ruby: 'ぺりーらいこう' }],
        year: 1853,
        yearLabel: '1853',
        track: 'japan',
        clue: 'Forced the Tokugawa shogunate to open ports after Qing’s defeat.',
        correctSlotIndex: 1, // 1840..1868
      },
      {
        id: 'tc_meiji_const',
        title: 'Promulgation of the Meiji Constitution',
        jpTerm: [{ text: '大日本帝国憲法発布', ruby: 'だいにっぽんていこくけんぽうはっぷ' }],
        year: 1889,
        yearLabel: '1889',
        track: 'japan',
        clue: 'Enacted two decades after the Restoration, before World War I.',
        correctSlotIndex: 2, // 1868..1914
      },
      {
        id: 'tc_crash',
        title: 'Wall Street Crash & Great Depression',
        jpTerm: [{ text: '世界恐慌', ruby: 'せかいきょうこう' }],
        year: 1929,
        yearLabel: '1929',
        track: 'world',
        clue: 'Interwar financial shock that triggered the Shōwa Depression.',
        correctSlotIndex: 3, // 1914..1945
      },
      {
        id: 'tc_sf_treaty',
        title: 'San Francisco Peace Treaty',
        jpTerm: [{ text: 'サンフランシスコ平和条約', ruby: 'さんふらんしすこへいわじょうやく' }],
        year: 1951,
        yearLabel: '1951',
        track: 'japan',
        clue: 'Restored Japan’s postwar sovereignty during the early Cold War.',
        correctSlotIndex: 4, // after 1945
      },
    ],
  },
];
