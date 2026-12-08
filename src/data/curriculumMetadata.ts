import { rb } from '../textEngine';
import {
  ContinuityArc,
  CurriculumSubject,
  DifficultyTier,
  GlobalLocalBridge,
  PublisherId,
  QuizQuestion,
  RegionTag,
  RubySegment,
  TermVariant,
  TextbookCoverageMatrix,
  ThemeTag,
} from '../types';

export interface SubjectMeta {
  id: CurriculumSubject;
  label: string;
  shortLabel: string;
  jpName: RubySegment[];
  description: string;
  accent: string;
}

export const CURRICULUM_SUBJECTS: SubjectMeta[] = [
  {
    id: 'rekishi_sogo',
    label: 'Rekishi Sogo',
    shortLabel: '歴史総合',
    jpName: [{ text: '歴史総合', ruby: 'れきしそうごう' }],
    description: 'Modern Integrated History (18th c.–Present): Global modernization, nation-states, mass society, and globalization.',
    accent: '#00f0ff',
  },
  {
    id: 'nihonshi_tankyu',
    label: 'Nihonshi Tankyu',
    shortLabel: '日本史探究',
    jpName: [{ text: '日本史探究', ruby: 'にほんしたんきゅう' }],
    description: 'Japanese History Inquiry (Prehistoric–Contemporary): Political institutions, culture, and archipelago-wide dynamics.',
    accent: '#f3e5ab',
  },
  {
    id: 'sekaishi_tankyu',
    label: 'Sekai-shi Tankyu',
    shortLabel: '世界史探究',
    jpName: [{ text: '世界史探究', ruby: 'せかいしたんきゅう' }],
    description: 'World History Inquiry (Ancient–Contemporary): Inter-regional networks, empires, trade systems, and modern transformations.',
    accent: '#38bdf8',
  },
];

export interface PublisherMeta {
  id: PublisherId;
  name: string;
  shortJp: string;
  fullJp: string;
  color: string;
}

export const PUBLISHERS: PublisherMeta[] = [
  { id: 'yamakawa', name: 'Yamakawa', shortJp: '山川', fullJp: '山川出版社', color: '#f3e5ab' },
  { id: 'tokyo_shoseki', name: 'Tokyo Shoseki', shortJp: '東書', fullJp: '東京書籍', color: '#38bdf8' },
  { id: 'jikkyo', name: 'Jikkyo', shortJp: '実教', fullJp: '実教出版', color: '#2ce69b' },
  { id: 'shimizu', name: 'Shimizu', shortJp: '清水', fullJp: '清水書院', color: '#c084fc' },
  { id: 'teikoku', name: 'Teikoku-Shoin', shortJp: '帝国', fullJp: '帝国書院', color: '#fb923c' },
];

export interface ThemeMeta {
  id: ThemeTag;
  label: string;
  shortLabel: string;
  jpLabel: string;
  icon: string;
  color: string;
}

export const THEME_DEFINITIONS: ThemeMeta[] = [
  { id: 'politics', label: 'Politics / Diplomacy', shortLabel: 'Politics', jpLabel: '政治・外交', icon: '⚖', color: '#f3e5ab' },
  { id: 'economy', label: 'Economy / Trade', shortLabel: 'Economy', jpLabel: '経済・交易', icon: '⚓', color: '#00f0ff' },
  { id: 'social', label: 'Social / Daily Life', shortLabel: 'Social', jpLabel: '社会・生活', icon: '🏘', color: '#2ce69b' },
  { id: 'religion', label: 'Religion / Thought', shortLabel: 'Thought', jpLabel: '宗教・思想', icon: '✦', color: '#c084fc' },
  { id: 'science', label: 'Science / Art', shortLabel: 'Science/Art', jpLabel: '科学・文化', icon: '◈', color: '#fb923c' },
];

export interface DifficultyMeta {
  id: DifficultyTier;
  label: string;
  subtitle: string;
  jpLabel: string;
  rewardMultiplier: number;
  badgeColor: string;
}

export const DIFFICULTY_DEFINITIONS: DifficultyMeta[] = [
  {
    id: 'standard',
    label: 'Standard',
    subtitle: 'Textbook Core',
    jpLabel: '教科書基礎',
    rewardMultiplier: 1.0,
    badgeColor: '#2ce69b',
  },
  {
    id: 'common_test',
    label: 'Common Test',
    subtitle: 'Application & Sources',
    jpLabel: '共通テスト応用',
    rewardMultiplier: 1.4,
    badgeColor: '#00f0ff',
  },
  {
    id: 'top_university',
    label: 'Top University',
    subtitle: 'Essay & Deep Detail',
    jpLabel: '難関大・論述',
    rewardMultiplier: 2.0,
    badgeColor: '#f3e5ab',
  },
];

export const CONTINUITY_ARCS: ContinuityArc[] = [
  {
    id: 'feudal_to_nation',
    title: 'Feudalism → Nation-States',
    jpTitle: [{ text: '封建制', ruby: 'ほうけんせい' }, { text: ' → ' }, { text: '国民国家', ruby: 'こくみんこっか' }],
    subtitle: 'Centralization, Sovereign Borders & Constitutional Law',
    color: '#f3e5ab',
    descriptionHtml: `Traces how political authority shifted from ancient ${rb('律令国家', 'りつりょうこっか')} and warrior vassalage (${rb('御恩と奉公', 'ごおんとほうこう')}) through Tokugawa domain balance into the modern constitutional ${rb('国民国家', 'こくみんこっか')} and postwar democracy.`,
    nodeIds: ['jp_taika', 'jp_mongol_defense', 'jp_sakoku', 'wd_westphalia', 'jp_meiji', 'jp_taisho', 'jp_reiwa'],
    chapterShifts: [
      { eraLabel: 'Classical', stageLabel: 'Ritsuryō Imperial Law', nodeId: 'jp_taika' },
      { eraLabel: 'Feudal', stageLabel: 'Samurai Vassalage', nodeId: 'jp_mongol_defense' },
      { eraLabel: 'Early Modern', stageLabel: 'Sovereign Gateways', nodeId: 'jp_sakoku' },
      { eraLabel: 'Modern', stageLabel: 'Meiji Nation-State', nodeId: 'jp_meiji' },
      { eraLabel: 'Interwar', stageLabel: 'Universal Suffrage', nodeId: 'jp_taisho' },
      { eraLabel: 'Contemporary', stageLabel: 'Constitutional Society 5.0', nodeId: 'jp_reiwa' },
    ],
  },
  {
    id: 'bullion_to_capitalism',
    title: 'Bullion Trade → Global Capitalism',
    jpTitle: [{ text: '銀貿易', ruby: 'ぎんぼうえき' }, { text: ' → ' }, { text: '国際資本主義', ruby: 'こくさいしほんしゅぎ' }],
    subtitle: 'Silk Road, Iwami Silver, Steam Markets & Digital Finance',
    color: '#00f0ff',
    descriptionHtml: `Connects Eurasian Silk Road exchange, 16th-century ${rb('石見銀山', 'いわみぎんざん')} silver-for-silk networks, Industrial Revolution steam markets, the 1929 ${rb('世界恐慌', 'せかいきょうこう')}, and 21st-century fiber-optic globalization.`,
    nodeIds: ['wd_han_rome', 'jp_tanegashima', 'wd_exploration', 'wd_industrial', 'wd_interwar', 'wd_digital'],
    chapterShifts: [
      { eraLabel: 'Ancient', stageLabel: 'Eurasian Silk Road', nodeId: 'wd_han_rome' },
      { eraLabel: '16th c.', stageLabel: 'Iwami Silver & Nanban', nodeId: 'jp_tanegashima' },
      { eraLabel: 'Global', stageLabel: 'Price Revolution & Ming Tax', nodeId: 'wd_exploration' },
      { eraLabel: '19th c.', stageLabel: 'Industrial Steam Trade', nodeId: 'wd_industrial' },
      { eraLabel: '1929', stageLabel: 'Synchronized Depression', nodeId: 'wd_interwar' },
      { eraLabel: '21st c.', stageLabel: 'Digital Global Economy', nodeId: 'wd_digital' },
    ],
  },
  {
    id: 'agrarian_to_industrial',
    title: 'Agrarian Society → Industrialization',
    jpTitle: [{ text: '農耕社会', ruby: 'のうこうしゃかい' }, { text: ' → ' }, { text: '産業・情報化', ruby: 'さんぎょう・じょうほうか' }],
    subtitle: 'Foraging & Farming to High-Speed Rail & Knowledge Economy',
    color: '#2ce69b',
    descriptionHtml: `Follows human livelihood transformations from Jōmon foraging and Neolithic grain domestication through aristocratic manuscript culture, steam mechanization, ${rb('高度経済成長', 'こうどけいざいせいちょう')}, and sustainable robotics.`,
    nodeIds: ['jp_jomon', 'wd_neolithic', 'jp_heian', 'wd_industrial', 'jp_miracle', 'jp_reiwa'],
    chapterShifts: [
      { eraLabel: 'Prehistoric', stageLabel: 'Jōmon Coastal Foraging', nodeId: 'jp_jomon' },
      { eraLabel: 'Neolithic', stageLabel: 'Cereal Domestication', nodeId: 'wd_neolithic' },
      { eraLabel: 'Classical', stageLabel: 'Estate & Court Culture', nodeId: 'jp_heian' },
      { eraLabel: '19th c.', stageLabel: 'Mechanized Factories', nodeId: 'wd_industrial' },
      { eraLabel: '1964', stageLabel: 'Shinkansen & High Growth', nodeId: 'jp_miracle' },
      { eraLabel: '2020s', stageLabel: 'Green Tech & Society 5.0', nodeId: 'jp_reiwa' },
    ],
  },
];

const ALL_CORE: TextbookCoverageMatrix = {
  yamakawa: 'core',
  tokyo_shoseki: 'core',
  jikkyo: 'core',
  shimizu: 'core',
  teikoku: 'core',
};

export interface NodeCurriculumMeta {
  subjects: CurriculumSubject[];
  themes: ThemeTag[];
  region: RegionTag;
  commonTestWeight: 1 | 2 | 3 | 4 | 5;
  textbookCoverage: TextbookCoverageMatrix;
  termVariants: TermVariant[];
  globalLocalBridge?: GlobalLocalBridge;
  tieredQuestions: Partial<Record<DifficultyTier, QuizQuestion>>;
  codexSummaryHtml: string;
}

export const NODE_CURRICULUM_META: Record<string, NodeCurriculumMeta> = {
  jp_jomon: {
    subjects: ['nihonshi_tankyu'],
    themes: ['social', 'science'],
    region: 'Japan',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_jomon_1',
        label: '定住生活と栽培植物 (Sedentary Life & Plant Management)',
        jpTerm: [{ text: '定住生活', ruby: 'ていじゅうせいかつ' }],
        publishers: ['yamakawa', 'tokyo_shoseki'],
        nuanceNote: 'Yamakawa and Tokyo Shoseki emphasize that Jōmon villages like Sannai-Maruyama practiced chestnut cultivation and long-term sedentism even without cereal agriculture.',
      },
      {
        id: 'tv_jomon_2',
        label: '新石器時代との比較 (Comparison with Neolithic)',
        jpTerm: [{ text: '新石器時代', ruby: 'しんせっきじだい' }],
        publishers: ['jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'Jikkyo, Shimizu, and Teikoku-Shoin highlight how Jōmon pottery predates West Asian farming, complicating classic "Neolithic = farming" textbook definitions.',
      },
    ],
    globalLocalBridge: {
      title: 'Post-Glacial Warming ↔ Global Holocene Adaptation',
      localAnchor: 'Jōmon Broadleaf Forests & Cord-Marked Pottery',
      globalTrend: 'Holocene Warming & Fertile Crescent Domestication',
      mechanism: 'Synchronized Climate Shift',
      bridgeSummaryHtml: `Global warming after ~10,000 BCE raised sea levels, separating the Japanese archipelago from Eurasia and nurturing beech/oak forests—allowing ${rb('縄文人', 'じょうもんじん')} to settle in villages simultaneously with early West Asian farmers.`,
      targetRegion: 'West Asia',
      targetLat: 36.2,
      targetLon: 43.1,
      linkedWorldNodeId: 'wd_neolithic',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_jomon_ct',
        sourceExcerptHtml: `<i>Archaeological Note:</i> Excavations at ${rb('三内丸山遺跡', 'さんないまるやまいせき')} revealed six-pillar chestnut wood structures, jade from Itoigawa (Niigata), and obsidian from Hokkaido.`,
        promptHtml: 'What does the presence of Niigata jade and Hokkaido obsidian at Sannai-Maruyama (Aomori) demonstrate about Jōmon society?',
        options: [
          'Jōmon villages were completely isolated and self-sufficient',
          'Wide-ranging inter-regional exchange networks existed across the archipelago',
          'Imperial Ritsuryō officials collected obsidian as tax',
          'Chinese Han ships delivered jade directly to Aomori',
        ],
        correctIndex: 1,
        explanationHtml: 'Material provenance analysis proves Jōmon communities participated in long-distance coastal and overland trade.',
        shardsReward: 56,
      },
      top_university: {
        id: 'q_jomon_uni',
        promptHtml: 'Essay Logic: Why do modern Japanese historians caution against equating the Jōmon period with nomadic Paleolithic foraging?',
        options: [
          'Because Jōmon people used iron plows and horse cavalry',
          'Because pottery boiling, chestnut-grove tending, storage pits, and large settlements show stable sedentism',
          'Because Jōmon society already had written legal codes',
          'Because Jōmon villages were built exclusively inside stone castles',
        ],
        correctIndex: 1,
        explanationHtml: 'Top-university essays require citing pottery-enabled detoxification of nuts, chestnut arboriculture, shell mounds, and large pit-dwelling complexes.',
        shardsReward: 80,
        essayKeywords: ['縄文土器', '定住生活', 'クリの栽培', '広域交易'],
      },
    },
    codexSummaryHtml: `The ${rb('縄文時代', 'じょうもんじだい')} (c. 14,000–400 BCE) represents a uniquely stable hunter-gatherer-fisher civilization sustained by Holocene warming, pottery boiling technology, and wide-area trade in obsidian and jade.`,
  },

  wd_neolithic: {
    subjects: ['sekaishi_tankyu'],
    themes: ['economy', 'social'],
    region: 'West Asia',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_neo_1',
        label: '食料生産革命 (Food Production Revolution)',
        jpTerm: [{ text: '食料生産革命', ruby: 'しょくりょうせいさんかくめい' }],
        publishers: ['yamakawa', 'teikoku'],
        nuanceNote: 'Yamakawa and Teikoku-Shoin often pair "Neolithic Revolution" with "Food Production Revolution" (Gordon Childe’s framing).',
      },
      {
        id: 'tv_neo_2',
        label: '農耕・牧畜の開始 (Gradual Transition)',
        jpTerm: [{ text: '農耕・牧畜', ruby: 'のうこう・ぼくちく' }],
        publishers: ['tokyo_shoseki', 'jikkyo', 'shimizu'],
        nuanceNote: 'Tokyo Shoseki and Jikkyo stress that domestication was a gradual multi-millennial transition rather than an overnight "revolution."',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_neolithic_ct',
        sourceExcerptHtml: '<i>Comparative Data:</i> Wheat/barley in the Fertile Crescent (~9000 BCE), Rice in the Yangtze basin (~7000 BCE), Maize in Mesoamerica (~5000 BCE).',
        promptHtml: 'Which conclusion is best supported by comparing early agricultural centers worldwide?',
        options: [
          'All crops originated in Mesopotamia and spread to America by 8000 BCE',
          'Agriculture emerged independently in multiple ecological zones using distinct staple crops',
          'Rice was first domesticated in Northern Europe',
          'Pastoralism never developed outside Japan',
        ],
        correctIndex: 1,
        explanationHtml: 'Common Test questions frequently test multi-centric independent origins of agriculture across Eurasia and the Americas.',
        shardsReward: 56,
      },
      top_university: {
        id: 'q_neolithic_uni',
        promptHtml: 'Essay Logic: How did irrigation-based surplus production in Mesopotamia directly catalyze social stratification and early statehood?',
        options: [
          'Surpluses freed non-farming specialists (priests, scribes, artisans) and required coordinated canal management under temple elites',
          'Surpluses immediately abolished all religious rituals',
          'Irrigation caused cities to disband into tiny nomadic bands',
          'Grain harvests eliminated the need for record-keeping',
        ],
        correctIndex: 0,
        explanationHtml: 'Canal labor coordination + grain redistribution at temple granaries produced cuneiform accounting and institutionalized hierarchy.',
        shardsReward: 80,
        essayKeywords: ['灌漑農業', '余剰生産物', '神殿経済', '階層分化'],
      },
    },
    codexSummaryHtml: `The ${rb('新石器革命', 'しんせっきかくめい')} shifted humanity from food collection to food production, generating grain surpluses, urban specialization, and early administrative writing.`,
  },

  jp_himiko: {
    subjects: ['nihonshi_tankyu'],
    themes: ['politics', 'religion'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_himiko_1',
        label: '邪馬台国所在地論争 (Kyūshū vs. Kinai Debate)',
        jpTerm: [{ text: '畿内説', ruby: 'きないせつ' }, { text: '・' }, { text: '九州説', ruby: 'きゅうしゅうせつ' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 publishers present both the Kinai (Makimuku/Nara) and Northern Kyūshū (Yoshinogari) hypotheses, noting that Yamakawa emphasizes archaeological continuity with early Kofun.',
      },
      {
        id: 'tv_himiko_2',
        label: '鬼道と共立 (Ritual Authority vs. Confederation)',
        jpTerm: [{ text: '鬼道', ruby: 'きどう' }],
        publishers: ['yamakawa', 'jikkyo'],
        nuanceNote: 'Jikkyo highlights that Himiko was "jointly elected" (共立) by warring chiefdoms as a ritual mediator rather than an absolute despot.',
      },
    ],
    globalLocalBridge: {
      title: 'Yamatai Tributary Diplomacy ↔ East Asian Investiture Order',
      localAnchor: 'Queen Himiko’s 239 CE Envoy & "Friend of Wei" Seal',
      globalTrend: 'Chinese Three Kingdoms (Wei–Wu–Shu) Geopolitical Rivalry',
      mechanism: 'Tributary Investiture System (冊封体制)',
      bridgeSummaryHtml: `Himiko’s diplomatic tribute plugged ${rb('邪馬台国', 'やまたいこく')} directly into China’s ${rb('冊封体制', 'さくほうたいせい')}: Wei awarded her a gold seal and 100 bronze mirrors to secure its eastern flank against rival Wu.`,
      targetRegion: 'East Asia',
      targetLat: 34.62,
      targetLon: 112.45,
      linkedWorldNodeId: 'wd_han_rome',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_himiko_ct',
        sourceExcerptHtml: `<i>Primary Source (${rb('魏志倭人伝', 'ぎしわじんでん')}):</i> "After years of warfare, they jointly installed a woman as ruler. Her name is Himiko. She practices kidō and unites the people."`,
        promptHtml: 'Based on the excerpt, how did Queen Himiko consolidate authority over the ~30 chiefdoms of Wa?',
        options: [
          'Through hereditary samurai shogunate succession',
          'Through religious charisma (kidō) combined with diplomatic legitimacy from Wei China',
          'By conquering the Roman Empire',
          'By abolishing all bronze ritual goods',
        ],
        correctIndex: 1,
        explanationHtml: 'Himiko paired ritual authority with external prestige goods (bronze mirrors and the Wei gold seal).',
        shardsReward: 90,
      },
      top_university: {
        id: 'q_himiko_uni',
        promptHtml: 'Essay Logic: Explain the dual significance of Wei granting Himiko the title 親魏倭王 (Ruler of Wa, Friend of Wei) in 239 CE.',
        options: [
          'Wei sought diplomatic encirclement of Wu/Goguryeo, while Himiko leveraged Wei prestige to stabilize domestic confederation rivals like Kuna-koku',
          'Wei wanted to purchase Japanese tea, while Himiko sought European cannons',
          'Wei annexed Kyūshū as a direct military province',
          'Himiko rejected Wei’s seal to maintain total isolation',
        ],
        correctIndex: 0,
        explanationHtml: 'University entrance rubrics expect both sides of the East Asian diplomatic equation: Wei’s strategic calculus and Yamatai’s domestic legitimation.',
        shardsReward: 130,
        essayKeywords: ['冊封体制', '親魏倭王', '狗奴国', '公孫氏滅亡'],
      },
    },
    codexSummaryHtml: `Recorded in China’s ${rb('魏志倭人伝', 'ぎしわじんでん')}, ${rb('卑弥呼', 'ひみこ')} led the ${rb('邪馬台国', 'やまたいこく')} confederation through ritual diplomacy and tributary investiture with Wei in 239 CE.`,
  },

  wd_han_rome: {
    subjects: ['sekaishi_tankyu'],
    themes: ['politics', 'economy'],
    region: 'East Asia',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_silk_1',
        label: 'オアシスの道・海の道 (Oasis & Maritime Routes)',
        jpTerm: [{ text: 'オアシスの道', ruby: 'おあしすのみち' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'teikoku'],
        nuanceNote: 'Teikoku-Shoin and Yamakawa distinguish three parallel Eurasian corridors: Steppe Route, Oasis Silk Road, and Maritime Spice/Silk Route.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_han_rome_ct',
        sourceExcerptHtml: '<i>Chronicle Note:</i> The Book of Later Han notes envoys from "Daqin" (Rome) arriving via the southern sea route in 166 CE.',
        promptHtml: 'What does the 166 CE arrival of "Daqin" traders in Han China reveal about 2nd-century Eurasian connectivity?',
        options: [
          'Overland and Indian Ocean maritime networks already linked the Mediterranean and East Asia indirectly',
          'Rome and Han China shared a land border in India',
          'All trade stopped after 100 BCE',
          'Europeans sailed around Cape Horn to reach Luoyang',
        ],
        correctIndex: 0,
        explanationHtml: 'Roman merchants used monsoon winds across the Indian Ocean to connect with Southeast Asian and Chinese ports.',
        shardsReward: 65,
      },
      top_university: {
        id: 'q_han_rome_uni',
        promptHtml: 'Essay Logic: How did the collapse of the Later Han (220 CE) reshape East Asian international relations?',
        options: [
          'Fragmentation into Wei, Shu, and Wu intensified competitive tributary diplomacy with peripheral states like Wa (Yamatai) and Korean polities',
          'It immediately unified Korea and Japan under one empire',
          'It ended all silk production in East Asia',
          'It caused the Roman Empire to adopt Confucianism',
        ],
        correctIndex: 0,
        explanationHtml: 'The fall of Han broke the single-pole tributary order, prompting Wei to actively court Yamatai after defeating the Gongsun warlords in Liaodong.',
        shardsReward: 95,
        essayKeywords: ['三国時代', '冊封体制', '公孫氏', '絹の道'],
      },
    },
    codexSummaryHtml: `The late Han and Roman eras anchored trans-Eurasian ${rb('絹の道', 'きぬのみち')} networks; Han’s 220 CE collapse triggered Three Kingdoms diplomacy that reached Japan’s Yamatai.`,
  },

  jp_taika: {
    subjects: ['nihonshi_tankyu'],
    themes: ['politics', 'religion'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_taika_1',
        label: '乙巳の変 vs 大化の改新 (Isshi Incident vs. Taika Reforms)',
        jpTerm: [{ text: '乙巳の変', ruby: 'いっしのへん' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'Modern textbooks separate the 645 coup (乙巳の変) from the longer multi-decade institutional reform process (大化の改新), noting that the 646 Reform Edict in Nihon Shoki likely reflects later Taihō Code wording.',
      },
    ],
    globalLocalBridge: {
      title: 'Taika & Ritsuryō State ↔ East Asian Tang Legal Sphere',
      localAnchor: 'Public Land & Citizens (公地公民) & Taihō Code (701)',
      globalTrend: 'Tang Dynasty Imperial Expansion & Battle of Baekgang (663)',
      mechanism: 'Defensive Legal & Institutional Adoption',
      bridgeSummaryHtml: `After Tang–Silla forces defeated Japan’s allies at ${rb('白村江の戦い', 'はくすきのえのたたかい')} (663), Japan rapidly centralized via Tang-style ${rb('律令制', 'りつりょうせい')} codes, fortifications (Mizuki), and nationwide census registries.`,
      targetRegion: 'East Asia',
      targetLat: 34.26,
      targetLon: 108.94,
      linkedWorldNodeId: 'wd_tang',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_taika_ct',
        sourceExcerptHtml: `<i>Reform Edict (646):</i> "Abolish private lands and private peoples held by ancient clans; establish provinces, districts, post-stations, and household registers."`,
        promptHtml: 'Which international crisis of 663 CE most urgently accelerated the implementation of these centralized Ritsuryō institutions?',
        options: [
          'The defeat of Yamato–Baekje forces by the Tang–Silla alliance at Baekgang (白村江)',
          'The arrival of Portuguese galleons',
          'The outbreak of the Thirty Years’ War',
          'The Mongol invasion of Hakata Bay',
        ],
        correctIndex: 0,
        explanationHtml: 'Defeat at Baekgang (663) created fear of Tang invasion, speeding up census registration (Kōgo Nenjaku) and centralized military/tax systems.',
        shardsReward: 65,
      },
      top_university: {
        id: 'q_taika_uni',
        promptHtml: 'Essay Logic: How did Japan adapt Tang China’s Ritsuryō system rather than copying it identically?',
        options: [
          'Japan created the Jingikan (Department of Kami Affairs) alongside the Daijōkan and did not adopt Tang’s meritocratic civil service exam (Kakyō)',
          'Japan abolished the emperor and instituted a Tang governor',
          'Japan replaced all taxation with silver bullion',
          'Japan banned Buddhism completely in 701 CE',
        ],
        correctIndex: 0,
        explanationHtml: 'Key essay points: Jingikan (神祇官) institutionalizing native Shinto rites + aristocratic rank privilege (蔭位の制) instead of Tang’s Kakyō examination.',
        shardsReward: 95,
        essayKeywords: ['神祇官', '太政官', '白村江の戦い', '科挙の不採用'],
      },
    },
    codexSummaryHtml: `Initiated after the 645 ${rb('乙巳の変', 'いっしのへん')}, the ${rb('大化の改新', 'たいかのかいしん')} and Taihō Code (701) built Japan’s centralized ${rb('律令国家', 'りつりょうこっか')} modeled on Tang China.`,
  },

  wd_tang: {
    subjects: ['sekaishi_tankyu'],
    themes: ['politics', 'science', 'religion'],
    region: 'East Asia',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_tang_1',
        label: '東アジア文化圏 (East Asian Cultural Sphere)',
        jpTerm: [{ text: '東アジア文化圏', ruby: 'ひがしあじあぶんかけん' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'teikoku'],
        nuanceNote: 'Yamakawa and Tokyo Shoseki define the Tang-centered East Asian Cultural Sphere through four shared pillars: Kanji, Confucianism, Mahayana Buddhism, and Ritsuryō law.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_tang_ct',
        sourceExcerptHtml: '<i>Cultural Map:</i> Chang’an’s West Market hosted Sogdian caravans, Nestorian Christian churches, Zoroastrian temples, and Japanese Kentōshi students like Abe no Nakamaro.',
        promptHtml: 'Which four cultural pillars spread from Tang China to form the classical East Asian Cultural Sphere?',
        options: [
          'Kanji, Confucianism, Buddhism, and Ritsuryō legal codes',
          'Latin, Feudal Chivalry, Guilds, and Gothic Architecture',
          'Steam engines, Telegraphs, Railways, and Parliaments',
          'Cuneiform, Ziggurats, Chariots, and Bronze Mirrors',
        ],
        correctIndex: 0,
        explanationHtml: 'These four shared elements shaped Japan, Silla/Goryeo Korea, Balhae, and Vietnam.',
        shardsReward: 65,
      },
      top_university: {
        id: 'q_tang_uni',
        promptHtml: 'Essay Logic: Why did Tang’s An Lushan Rebellion (755–763) alter both Chinese taxation and East Asian diplomacy?',
        options: [
          'Collapse of the equal-field (Juntian) system forced adoption of the Twice-a-Year Tax (両税法) and weakened Tang’s central prestige, contributing to Japan halting Kentōshi in 894',
          'It led directly to Tang conquering Japan',
          'It immediately introduced silver coinage from Mexico',
          'It permanently ended silk production in China',
        ],
        correctIndex: 0,
        explanationHtml: 'Connect the breakdown of 均田制/租庸調 → 両税法 (780) and Tang’s late-9th-century instability influencing Sugawara no Michizane’s 894 proposal.',
        shardsReward: 95,
        essayKeywords: ['東アジア文化圏', '安史の乱', '両税法', '遣唐使'],
      },
    },
    codexSummaryHtml: `Tang ${rb('長安', 'ちょうあん')} served as the cosmopolitan hub of the ${rb('東アジア文化圏', 'ひがしあじあぶんかけん')}, transmitting urban planning, Buddhism, and Ritsuryō law to Japan’s ${rb('遣唐使', 'けんとうし')}.`,
  },

  jp_heian: {
    subjects: ['nihonshi_tankyu'],
    themes: ['science', 'social', 'politics'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_heian_1',
        label: '国風文化の国際性 (Domestic vs. Song Trade Influences)',
        jpTerm: [{ text: '国風文化', ruby: 'こくふうぶんか' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo'],
        nuanceNote: 'Recent editions of Tokyo Shoseki and Jikkyo emphasize that Kokufū Culture was not purely "isolated"—private Song Chinese merchants continued bringing books, ceramics, and textiles to Hakata/Dazaifu.',
      },
    ],
    globalLocalBridge: {
      title: 'Heian Kana & Court Culture ↔ Eurasian Vernacular & Manuscript Boom',
      localAnchor: 'Halting Kentōshi (894) & Rise of Hiragana/Katakana',
      globalTrend: 'Late Tang Decline, Song Maritime Trade & Baghdad House of Wisdom',
      mechanism: 'Regional Indigenization amid Tang Decline',
      bridgeSummaryHtml: `As Tang authority fragmented and Eurasian centers like Baghdad’s ${rb('知恵の館', 'ちえのやかた')} flourished in manuscript scholarship, Japan ended state envoys in 894—digesting continental heritage into ${rb('国風文化', 'こくふうぶんか')} while trading privately with Song merchants.`,
      targetRegion: 'West Asia',
      targetLat: 33.31,
      targetLon: 44.36,
      linkedWorldNodeId: 'wd_abbasid',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_heian_ct',
        sourceExcerptHtml: `<i>Historical Context:</i> Even after official ${rb('遣唐使', 'けんとうし')} missions ceased in 894, Heian nobles eagerly purchased "Karamono" (Chinese silks, perfumes, and books) at the Kōrokan guest house in Dazaifu.`,
        promptHtml: 'What misconception about Heian Japan’s Kokufū Culture does this evidence correct?',
        options: [
          'That Heian Japan completely severed overseas trade and cultural exchange after 894',
          'That kana script was invented in Baghdad',
          'That Emperor Kanmu never moved the capital to Kyoto',
          'That Fujiwara regents banned poetry',
        ],
        correctIndex: 0,
        explanationHtml: 'Official state embassies stopped, but private maritime merchants from Tang/Wuyue/Song maintained active commercial and cultural exchange.',
        shardsReward: 98,
      },
      top_university: {
        id: 'q_heian_uni',
        promptHtml: 'Essay Logic: How did Fujiwara Sekkan (Regency) politics foster the flowering of female-authored kana literature?',
        options: [
          'Fujiwara leaders recruited talented literary women (such as Murasaki Shikibu and Sei Shōnagon) into imperial empresses’ salons to elevate court prestige',
          'Regents outlawed all male literacy in Kanbun',
          'The Shogunate required every samurai to write waka novels',
          'Printing presses mass-produced cheap novels in Kyoto',
        ],
        correctIndex: 0,
        explanationHtml: 'Competition between Fujiwara Michinaga’s daughter Shōshi (with Murasaki Shikibu) and Michitaka’s daughter Teishi (with Sei Shōnagon) directly stimulated Heian salon literature.',
        shardsReward: 140,
        essayKeywords: ['摂関政治', '国風文化', '仮名文字', '宋商との私貿易'],
      },
    },
    codexSummaryHtml: `Founded in 794, ${rb('平安京', 'へいあんきょう')} saw the rise of ${rb('摂関政治', 'せっかんせいじ')} and ${rb('国風文化', 'こくふうぶんか')}, where kana script unlocked vernacular literature alongside private East Asian maritime trade.`,
  },

  wd_abbasid: {
    subjects: ['sekaishi_tankyu'],
    themes: ['science', 'religion', 'economy'],
    region: 'West Asia',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_abbasid_1',
        label: 'イスラーム世界の知的統合 (Trans-Eurasian Synthesis)',
        jpTerm: [{ text: '翻訳運動', ruby: 'ほんやくうんどう' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'shimizu'],
        nuanceNote: 'Yamakawa and Shimizu highlight the Translation Movement at Baghdad’s House of Wisdom as the bridge that later sparked Europe’s 12th-century Renaissance.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_abbasid_ct',
        sourceExcerptHtml: '<i>Chronology:</i> Battle of Talas (751 CE) → Paper mills in Samarkand & Baghdad → Algebra by al-Khwarizmi (~820 CE).',
        promptHtml: 'How did the 751 CE Battle of Talas between Tang China and the Abbasid Caliphate unintentionally transform Islamic scholarship?',
        options: [
          'Chinese papermaking artisans transmitted paper production westward, lowering book costs across the Islamic world',
          'It introduced Japanese katakana to Baghdad',
          'It ended all Mediterranean shipping',
          'It destroyed the Silk Road permanently',
        ],
        correctIndex: 0,
        explanationHtml: 'Papermaking spread after Talas to Samarkand, Baghdad, Cairo, and Al-Andalus, fueling the Abbasid scientific golden age.',
        shardsReward: 70,
      },
      top_university: {
        id: 'q_abbasid_uni',
        promptHtml: 'Essay Logic: Contrast the economic and cultural dynamism of Abbasid Baghdad (~800 CE) with contemporary Carolingian Western Europe.',
        options: [
          'Baghdad anchored a monetized, urban, trans-oceanic trade and translation network, whereas Carolingian Europe was predominantly agrarian and manorial',
          'Carolingian Europe had larger cities and more paper mills than Baghdad',
          'Both regions banned maritime commerce completely',
          'Baghdad relied solely on silver mines in America',
        ],
        correctIndex: 0,
        explanationHtml: 'Highlighting the contrast between Abbasid urban commercial/scientific cosmopolitanism and Carolingian rural manorialism is a classic world-history essay axis.',
        shardsReward: 100,
        essayKeywords: ['タラス河畔の戦い', '製紙法', '知恵の館', 'アッバース朝'],
      },
    },
    codexSummaryHtml: `Centered on round-city Baghdad, the ${rb('アッバース朝', 'あっばーすちょう')} synthesized Greek, Persian, Indian, and Chinese knowledge via papermaking and the ${rb('知恵の館', 'ちえのやかた')}.`,
  },

  jp_mongol_defense: {
    subjects: ['nihonshi_tankyu'],
    themes: ['politics', 'economy'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_genko_1',
        label: '元寇 vs モンゴル襲来 (Genkō vs. Mongol Invasions)',
        jpTerm: [{ text: 'モンゴル襲来', ruby: 'もんごるしゅうらい' }],
        publishers: ['tokyo_shoseki', 'jikkyo', 'shimizu'],
        nuanceNote: 'While Yamakawa retains 元寇 (Genkō) prominently, Tokyo Shoseki and Jikkyo increasingly prefer モンゴル襲来 to avoid the pejorative nuance of "寇" (bandits/invaders) and to note Goryeo’s forced participation.',
      },
      {
        id: 'tv_genko_2',
        label: '鎌倉幕府成立年 1185 vs 1192 (Founding Year Debate)',
        jpTerm: [{ text: '守護・地頭', ruby: 'しゅご・じとう' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 modern textbooks emphasize 1185 (Shugo/Jitō appointment) alongside 1192 (Seii Taishōgun title) as a multi-stage founding process.',
      },
    ],
    globalLocalBridge: {
      title: 'Kamakura Defense Crisis ↔ Pax Mongolica & Eurasian Gunpowder',
      localAnchor: 'Hakata Stone Wall, Debt Relief (永仁の徳政令) & Vassal Strain',
      globalTrend: 'Kublai Khan’s Yuan Empire Maritime Expansion & Gunpowder Diffusion',
      mechanism: 'Imperial Frontier Shock & Military Technology Transfer',
      bridgeSummaryHtml: `Kublai Khan’s Yuan-Goryeo armadas brought Mongol collective tactics and explosive てつはう bombs to Hakata Bay; the fiscal cost of permanent coastal defense (異国警固番役) fractured ${rb('御恩と奉公', 'ごおんとほうこう')} and triggered the 1297 Tokuseirei debt-cancellation edict.`,
      targetRegion: 'East Asia',
      targetLat: 39.9,
      targetLon: 116.4,
      linkedWorldNodeId: 'wd_mongol',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_mongol_def_ct',
        sourceExcerptHtml: `<i>Illustrated Scroll (${rb('蒙古襲来絵詞', 'もうこしゅうらいえことば')}):</i> Takezaki Suenaga commissioned a painted scroll documenting his frontline wounds and charges at Hakata to petition the Kamakura Shogunate for rewards.`,
        promptHtml: 'Why did samurai like Takezaki Suenaga go to such lengths to document personal battle deeds during the Mongol Invasions?',
        options: [
          'Because defensive warfare yielded no confiscated enemy land, making proof of merit vital to claim scarce rewards',
          'Because the Shogunate paid all warriors in European gold coins',
          'Because scrolls were required to enter Buddhist monasteries',
          'Because Suenaga wanted to sell paintings to Marco Polo',
        ],
        correctIndex: 0,
        explanationHtml: 'Vassals bore their own armor and mobilization costs; without conquered territories to distribute, reward disputes and debt spiraled.',
        shardsReward: 78,
      },
      top_university: {
        id: 'q_mongol_def_uni',
        promptHtml: 'Essay Logic: Trace the causal chain from the Mongol Invasions (1274/1281) to the 1297 Einin Tokuseirei and the collapse of the Kamakura Shogunate.',
        options: [
          'Unrewarded war expenses + partible inheritance impoverished Gokenin → Shogunate issued 1297 Tokuseirei canceling debts → Credit froze and Hōjō Tokusō autocracy alienated both warriors and moneylenders',
          'Tokuseirei doubled Gokenin estates and permanently stabilized Hōjō rule for 300 years',
          'The invasions immediately ended the monetized economy in Japan',
          'Goryeo annexed Kamakura in 1297',
        ],
        correctIndex: 0,
        explanationHtml: 'Must link 分割相続 + 異国警固番役 + 貨幣経済浸透 → 永仁の徳政令 (1297) → 信用収縮 & 得宗専制への不満.',
        shardsReward: 115,
        essayKeywords: ['御恩と奉公', '永仁の徳政令', '分割相続', '得宗専制'],
      },
    },
    codexSummaryHtml: `The 1274 and 1281 ${rb('元寇', 'げんこう')} (Mongol Invasions) tested the ${rb('鎌倉幕府', 'かまくらばくふ')} against Kublai Khan’s Yuan-Goryeo fleets, exposing fiscal and structural limits of samurai vassalage.`,
  },

  wd_mongol: {
    subjects: ['sekaishi_tankyu'],
    themes: ['politics', 'economy'],
    region: 'East Asia',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_mongol_1',
        label: 'パクス＝モンゴリカと駅伝制 (Pax Mongolica & Jamchi)',
        jpTerm: [{ text: '駅伝制', ruby: 'えきでんせい' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'teikoku'],
        nuanceNote: 'Yamakawa and Teikoku-Shoin stress how the Jamchi (ジャムチ) relay network and paper currency (交鈔) integrated land and sea trade across Eurasia.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_mongol_ct',
        sourceExcerptHtml: '<i>Travelers’ Accounts:</i> Both Marco Polo (Venice) and Ibn Battuta (Tangier) marveled at Yuan China’s paper money (Chao / 交鈔) and safe highway relay stations.',
        promptHtml: 'Which combination of policies enabled unprecedented trans-Eurasian commercial integration under the Mongol Empire?',
        options: [
          'Protected Jamchi relay stations, religious tolerance, and paper currency / silver standards',
          'Total closure of all caravan roads',
          'Abolition of maritime shipping in the Indian Ocean',
          'Mandatory conversion of all merchants to Latin',
        ],
        correctIndex: 0,
        explanationHtml: 'Mongol rulers promoted merchant associations (Ortogh), standardized relay security, and linked overland and maritime routes.',
        shardsReward: 70,
      },
      top_university: {
        id: 'q_mongol_uni',
        promptHtml: 'Essay Logic: How did the Pax Mongolica simultaneously accelerate global commerce and trigger the 14th-century Eurasian demographic crisis?',
        options: [
          'The same integrated steppe-to-port caravan and maritime networks that carried silk, gunpowder, and compasses also transmitted the Black Death (bubonic plague) across Eurasia',
          'Mongol rulers banned all agriculture in Europe',
          'Paper money caused an instant Ice Age',
          'The Yuan Dynasty relocated all cities to Japan',
        ],
        correctIndex: 0,
        explanationHtml: 'Linking Pax Mongolica connectivity to both technological diffusion (three great inventions) and the 14th-century Black Death pandemic is a premier university exam theme.',
        shardsReward: 105,
        essayKeywords: ['パクス＝モンゴリカ', 'ジャムチ', '交鈔', 'ペスト（黒死病）'],
      },
    },
    codexSummaryHtml: `Under Kublai Khan’s ${rb('元', 'げん')} Dynasty and Mongol khanates, ${rb('パクス＝モンゴリカ', 'ぱくすもんごりか')} knitted Eurasia together via relay networks, silver/paper finance, and technological exchange.`,
  },

  jp_tanegashima: {
    subjects: ['nihonshi_tankyu', 'sekaishi_tankyu'],
    themes: ['economy', 'science', 'politics'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_tane_1',
        label: '石見銀山と灰吹法 (Iwami Ginzan & Cupellation)',
        jpTerm: [{ text: '石見銀山', ruby: 'いわみぎんざん' }, { text: '・' }, { text: '灰吹法', ruby: 'はいふきほう' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 publishers now connect 1543 firearms directly to the 1533 introduction of Korean cupellation (灰吹法) at Iwami Ginzan, which made Japan a top global silver supplier.',
      },
      {
        id: 'tv_tane_2',
        label: '倭寇と多国籍海商 (Multinational Wakō Networks)',
        jpTerm: [{ text: '後期倭寇', ruby: 'こうきわこう' }],
        publishers: ['tokyo_shoseki', 'jikkyo'],
        nuanceNote: 'Tokyo Shoseki and Jikkyo emphasize that the Portuguese arrived at Tanegashima aboard a Chinese merchant junk (Wang Zhi’s network), showing Japan was already embedded in East Asian maritime networks.',
      },
    ],
    globalLocalBridge: {
      title: 'Iwami Ginzan Silver ↔ European Price Revolution & Ming Single-Whip Tax',
      localAnchor: 'Iwami Ginzan Silver (灰吹法) & Tanegashima Firearms',
      globalTrend: 'European Price Revolution (価格革命) & Ming Single-Whip Tax System (一条鞭法)',
      mechanism: '16th-Century Global Silver Bullion Circuit',
      bridgeSummaryHtml: `By the late 16th century, Japan’s ${rb('石見銀山', 'いわみぎんざん')} supplied up to a third of world silver alongside Potosí. Portuguese ships exchanged Japanese silver for Ming Chinese raw silk—fueling Ming’s silver-based ${rb('一条鞭法', 'いちじょうべんぽう')} tax reform while American/global silver drove Europe’s ${rb('価格革命', 'かかくかくめい')}.`,
      targetRegion: 'Europe',
      targetLat: 38.72,
      targetLon: -9.14,
      linkedWorldNodeId: 'wd_exploration',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_tane_ct',
        sourceExcerptHtml: `<i>Economic Nexus (16th c.):</i> Ming China’s Haijin (maritime ban) restricted direct trade with Japan, yet Ming’s ${rb('一条鞭法', 'いちじょうべんぽう')} required taxes to be paid in silver.`,
        promptHtml: 'How did Portuguese merchants at Macau and Nagasaki profit from the gap between Ming silver demand and Japanese raw silk demand?',
        options: [
          'By acting as maritime intermediaries carrying Japanese silver to Macau and Chinese raw silk to Japan',
          'By mining silver inside Portugal and shipping it to Kyoto',
          'By forcing Ming China to abolish silver taxation',
          'By trading exclusively in Roman coins',
        ],
        correctIndex: 0,
        explanationHtml: 'This Macau–Nagasaki silver-for-silk brokerage is one of the highest-frequency Common Test topics bridging Japanese and World history.',
        shardsReward: 105,
      },
      top_university: {
        id: 'q_tane_uni',
        promptHtml: 'Essay Logic: Explain how the 1533 introduction of Korean cupellation (灰吹法) at Iwami Ginzan connected Sengoku unification to 16th-century global economic history.',
        options: [
          'Cupellation surged Japanese silver output, financing Sengoku warlords’ firearm purchases and integrating Japan into the global silver circuit alongside Potosí that underpinned Ming’s Single-Whip Tax',
          'Cupellation ended all silver mining in Japan and isolated Sengoku domains',
          'It caused Japan to adopt the British pound sterling',
          'It led Portugal to abandon Macau',
        ],
        correctIndex: 0,
        explanationHtml: 'Top-tier essays explicitly connect 灰吹法 (from Joseon Korea) → 石見銀山 → 南蛮貿易 (銀と生糸) → 明の一条鞭法 & 世界の一体化.',
        shardsReward: 150,
        essayKeywords: ['石見銀山', '灰吹法', '一条鞭法', '南蛮貿易', '価格革命'],
      },
    },
    codexSummaryHtml: `The 1543 ${rb('鉄砲伝来', 'てっぽうでんらい')} and ${rb('南蛮貿易', 'なんばんぼうえき')} plugged Sengoku Japan into the 16th-century global silver economy linking ${rb('石見銀山', 'いわみぎんざん')}, Macau, Ming China, and Iberian Europe.`,
  },

  wd_exploration: {
    subjects: ['sekaishi_tankyu', 'rekishi_sogo'],
    themes: ['economy', 'science', 'politics'],
    region: 'Europe',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_exp_1',
        label: '大航海時代 vs ヨーロッパの海外進出 (Age of Exploration vs. Expansion)',
        jpTerm: [{ text: '大航海時代', ruby: 'だいこうかいじだい' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'Jikkyo and Tokyo Shoseki increasingly frame this as "European Overseas Expansion & Global Integration," emphasizing indigenous perspectives and the Atlantic slave trade alongside navigational breakthroughs.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_exp_ct',
        sourceExcerptHtml: '<i>Global Bullion Flow:</i> Potosí (Spanish Peru) silver crossed the Atlantic to Seville and the Pacific via Manila Galleons to China, meeting Japanese silver from Iwami Ginzan.',
        promptHtml: 'What economic phenomenon occurred in 16th-century Europe due to massive inflows of American silver?',
        options: [
          'The Price Revolution (価格革命): sustained inflation that weakened feudal landlords on fixed rents and boosted commercial merchants',
          'Complete disappearance of coinage in Europe',
          'Immediate collapse of Ming China in 1543',
          'A century-long deflation in Spain',
        ],
        correctIndex: 0,
        explanationHtml: 'The Price Revolution (価格革命) eroded fixed-rent feudal nobility and accelerated Europe’s Commercial Revolution.',
        shardsReward: 78,
      },
      top_university: {
        id: 'q_exp_uni',
        promptHtml: 'Essay Logic: How did the Manila Galleon trade and Portuguese Macau–Nagasaki voyages together create the first truly global economy?',
        options: [
          'They linked American (Potosí) and Japanese (Iwami) silver production directly to Chinese silk/porcelain manufacturing and European consumer markets',
          'They connected only England and France',
          'They replaced all Asian goods with European wheat',
          'They ended Indian Ocean navigation permanently',
        ],
        correctIndex: 0,
        explanationHtml: 'Synthesizing Potosí → Acapulco → Manila + Iwami → Nagasaki → Macau → Ming China (一条鞭法) is a signature world-history essay synthesis.',
        shardsReward: 110,
        essayKeywords: ['ポトシ銀山', '価格革命', 'マニラ＝ガレオン貿易', '商業革命'],
      },
    },
    codexSummaryHtml: `The ${rb('大航海時代', 'だいこうかいじだい')} forged trans-oceanic silver, spice, and biological exchanges, triggering Europe’s ${rb('価格革命', 'かかくかくめい')} and linking the Americas, Europe, and East Asia.`,
  },

  jp_sakoku: {
    subjects: ['nihonshi_tankyu', 'rekishi_sogo'],
    themes: ['politics', 'economy', 'science'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_sakoku_1',
        label: '「鎖国」と「四つの口」 (Sakoku vs. Four Gateways / Haijin)',
        jpTerm: [{ text: '四つの口', ruby: 'よっつのくち' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 current textbooks qualify "鎖国" (a term coined only in 1801 by Shizuki Tadao) and teach the "Four Gateways" (Nagasaki, Tsushima, Satsuma, Matsumae), showing Tokugawa Japan maintained managed diplomacy (海禁・華夷秩序) rather than total isolation.',
      },
    ],
    globalLocalBridge: {
      title: 'Tokugawa Four Gateways ↔ Dutch VOC & Westphalian Sovereignty',
      localAnchor: 'Dejima (Nagasaki), Tsushima (Joseon), Satsuma (Ryūkyū), Matsumae (Ainu)',
      globalTrend: 'Dutch VOC Asian Network & 1648 Peace of Westphalia',
      mechanism: 'Managed Maritime Sovereignty & Intelligence Exchange',
      bridgeSummaryHtml: `While Europe codified state sovereignty at Westphalia (1648), the Tokugawa Shogunate regulated foreign trade through ${rb('四つの口', 'よっつのくち')}—receiving annual ${rb('オランダ風説書', 'おらんだふうせつがき')} global intelligence via VOC ships from Batavia and nurturing ${rb('蘭学', 'らんがく')}.`,
      targetRegion: 'Europe',
      targetLat: 52.37,
      targetLon: 4.9,
      linkedWorldNodeId: 'wd_westphalia',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_sakoku_ct',
        sourceExcerptHtml: `<i>Four Gateways Map:</i> Nagasaki (Dutch VOC & Qing), Tsushima (Joseon Korea), Satsuma (Ryūkyū Kingdom), Matsumae (Ezo / Ainu).`,
        promptHtml: 'Why do contemporary Japanese high school textbooks emphasize the "Four Gateways" (四つの口) when explaining Edo foreign policy?',
        options: [
          'To show that Edo Japan maintained regulated diplomatic and commercial ties with neighboring Asian polities and the Dutch rather than total isolation',
          'Because Edo Japan had four separate emperors',
          'Because all four ports were open to Britain and Spain',
          'Because the Shogunate banned all domestic travel between Osaka and Edo',
        ],
        correctIndex: 0,
        explanationHtml: 'The Four Gateways model is a cornerstone of modern Rekishi Sogo and Nihonshi Tankyu curricula.',
        shardsReward: 84,
      },
      top_university: {
        id: 'q_sakoku_uni',
        promptHtml: 'Essay Logic: Distinguish the diplomatic status of Joseon Korea & Ryūkyū ("Tsūshin" / 通信) from Qing China & the Netherlands ("Tsūshō" / 通商) under Tokugawa foreign policy.',
        options: [
          'Joseon and Ryūkyū exchanged formal state-to-state diplomatic embassies (朝鮮通信使 / 琉球使節), whereas Qing and Dutch merchants were restricted to commercial trade at Nagasaki',
          'Only the Netherlands had formal diplomatic embassies while Korea was banned',
          'Qing China governed Nagasaki directly',
          'All four partners held identical treaty-port extraterritoriality',
        ],
        correctIndex: 0,
        explanationHtml: 'Distinguishing 通信の国 (朝鮮・琉球) from 通商の国 (オランダ・中国) is a classic top-university Japanese history distinction.',
        shardsReward: 120,
        essayKeywords: ['四つの口', '通信と通商', 'オランダ風説書', '蘭学'],
      },
    },
    codexSummaryHtml: `Tokugawa maritime control (${rb('鎖国', 'さこく')} / ${rb('四つの口', 'よっつのくち')}) combined strict anti-Christian edicts with regulated Asian diplomacy, VOC intelligence, and ${rb('蘭学', 'らんがく')} science.`,
  },

  wd_westphalia: {
    subjects: ['sekaishi_tankyu', 'rekishi_sogo'],
    themes: ['politics', 'religion', 'economy'],
    region: 'Europe',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_west_1',
        label: '主権国家体制 (Sovereign State System)',
        jpTerm: [{ text: '主権国家体制', ruby: 'しゅけんこっかたいせい' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'teikoku'],
        nuanceNote: 'Yamakawa and Tokyo Shoseki present Westphalia (1648) as the birth of modern international law and balance-of-power diplomacy, contrasting it with East Asia’s tributary order.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_west_ct',
        sourceExcerptHtml: '<i>Comparative Order (17th c.):</i> Europe moved toward equal sovereign states (Westphalia), while East Asia operated under hierarchical tributary/managed trade orders.',
        promptHtml: 'Which European maritime republic achieved formal independence in the 1648 Peace of Westphalia and simultaneously operated the Dejima post in Japan?',
        options: [
          'The Dutch Republic (United Provinces of the Netherlands)',
          'The Venetian Republic',
          'The Kingdom of Portugal',
          'The Kingdom of Prussia',
        ],
        correctIndex: 0,
        explanationHtml: 'Dutch independence was formally confirmed in 1648 at the peak of VOC dominance in Asian maritime trade.',
        shardsReward: 78,
      },
      top_university: {
        id: 'q_west_uni',
        promptHtml: 'Essay Logic: Why did the Peace of Westphalia accelerate the decline of Holy Roman Imperial unity while strengthening territorial princes?',
        options: [
          'It granted over 300 German territorial states diplomatic sovereignty and religious choice (including Calvinism), turning the Empire into a loose confederation',
          'It unified Germany under Otto von Bismarck in 1648',
          'It transferred the imperial crown to the Dutch VOC',
          'It abolished all Protestant denominations',
        ],
        correctIndex: 0,
        explanationHtml: 'Key essay points: 領邦の主権承認, カルヴァン派公認, スイス・オランダの独立正式承認, 神聖ローマ帝国の形骸化.',
        shardsReward: 110,
        essayKeywords: ['主権国家体制', '領邦主権', 'オランダ独立', '三十年戦争'],
      },
    },
    codexSummaryHtml: `The 1648 ${rb('ウェストファリア条約', 'うえすとふぁりあじょうやく')} ended the Thirty Years’ War, confirmed Dutch independence, and established Europe’s sovereign-state diplomatic order.`,
  },

  jp_perry: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['politics', 'economy'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_perry_1',
        label: '日米和親条約 vs 日米修好通商条約 (1854 vs. 1858 Treaties)',
        jpTerm: [{ text: '不平等条約', ruby: 'ふびょうどうじょうやく' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 textbooks stress that 1854 (Kanagawa) opened coaling/supply ports, whereas 1858 (Harris Treaty) established commercial trade plus unequal clauses: consular jurisdiction (領事裁判権) and loss of tariff autonomy (関税自主権).',
      },
    ],
    globalLocalBridge: {
      title: 'Black Ships & Unequal Treaties ↔ Steam Imperialism & Opium Wars',
      localAnchor: 'Perry at Uraga (1853) & Ansei Five-Power Treaties (1858)',
      globalTrend: 'Industrial Steam Navigation, Pacific Whaling & Qing Opium War Shock (1840)',
      mechanism: 'Industrial Gunboat Diplomacy & Global Market Integration',
      bridgeSummaryHtml: `Tokugawa leaders had already read of Qing China’s defeat in the ${rb('アヘン戦争', 'あへんせんそう')} (1840–42) via Dutch reports; when industrial steamships arrived at Uraga in 1853, Japan’s abrupt entry into global trade triggered inflation and the ${rb('尊王攘夷', 'そんのうじょうい')} crisis.`,
      targetRegion: 'Europe',
      targetLat: 51.5,
      targetLon: -0.12,
      linkedWorldNodeId: 'wd_industrial',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_perry_ct',
        sourceExcerptHtml: `<i>Economic Impact (1859–1865):</i> After Yokohama opened to free trade, raw silk exports surged while cheap British cotton textiles flooded domestic markets, and gold flowed out due to Japan’s 1:5 gold-silver ratio vs. the world 1:15 ratio.`,
        promptHtml: 'How did the 1858 commercial treaties immediately destabilize everyday life in late-Edo Japan?',
        options: [
          'Gold outflow and export-driven shortages caused severe inflation, fueling anti-shogunate unrest',
          'Domestic prices fell to zero across Edo',
          'Japan immediately gained tariff autonomy over Britain',
          'Samurai stipends tripled in purchasing power',
        ],
        correctIndex: 0,
        explanationHtml: 'Gold-silver exchange arbitrage and export inflation hit lower-ranking samurai and urban commoners hard, accelerating Bakumatsu political upheaval.',
        shardsReward: 112,
      },
      top_university: {
        id: 'q_perry_uni',
        promptHtml: 'Essay Logic: Explain why the Tokugawa Shogunate abandoned its 1825 "Don’t Think Twice" expulsion edict (異国船打払令) even before Perry arrived.',
        options: [
          'Learning via Oranda Fūsetsugaki of Qing China’s defeat by British steam gunboats in the Opium War (1840–42), the shogunate shifted to the 1842 Fuel & Water Supply Edict (薪水給与令)',
          'Because Perry had already signed a treaty in 1830',
          'Because the Dutch VOC conquered Edo in 1840',
          'Because Japan had abolished coastal artillery',
        ],
        correctIndex: 0,
        explanationHtml: 'Connecting アヘン戦争 (1840) → オランダ風説書 → 1842 薪水給与令 → 1853 ペリー来航 is a classic Rekishi Sogo / Nihonshi Tankyu essay linkage.',
        shardsReward: 160,
        essayKeywords: ['アヘン戦争', '薪水給与令', '領事裁判権', '関税自主権', '金貨流出'],
      },
    },
    codexSummaryHtml: `Commodore Perry’s 1853 ${rb('黒船来航', 'くろふねらいこう')} and the 1854/1858 treaties integrated Japan into the industrial world economy under unequal terms, sparking Bakumatsu reform.`,
  },

  wd_industrial: {
    subjects: ['rekishi_sogo', 'sekaishi_tankyu'],
    themes: ['economy', 'science', 'social'],
    region: 'Europe',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_ind_1',
        label: '大西洋三角貿易と工業化 (Atlantic Trade & Capital Accumulation)',
        jpTerm: [{ text: '三角貿易', ruby: 'さんかくぼうえき' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'Rekishi Sogo textbooks emphasize that Britain’s Industrial Revolution was not purely domestic—it relied on colonial raw cotton, Indian calico competition, and capital from Atlantic triangular trade.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_ind_ct',
        sourceExcerptHtml: '<i>Global Trade Reversal:</i> In 1750, India exported handwoven cottons to Britain; by 1830, mechanized Lancashire cotton textiles flooded India, collapsing Indian handloom exports.',
        promptHtml: 'What global structural shift does this 1750–1830 textile reversal illustrate?',
        options: [
          'Industrialized Britain transformed colonies into raw-material suppliers and captive markets for factory goods',
          'India industrialized faster than Britain in 1830',
          'Britain banned cotton imports permanently',
          'Steamships were powered by cotton',
        ],
        correctIndex: 0,
        explanationHtml: 'This "Great Divergence" between mechanized European cores and de-industrialized colonies is a core Rekishi Sogo theme.',
        shardsReward: 84,
      },
      top_university: {
        id: 'q_ind_uni',
        promptHtml: 'Essay Logic: How did the Industrial Revolution generate both modern working-class movements and 19th-century liberal/socialist ideologies?',
        options: [
          'Factory urbanization, harsh child/female labor, and Luddite/Chartist protests spurred trade unions, Factory Acts, and socialist critiques alongside bourgeois laissez-faire liberalism',
          'Industrialization eliminated all urban poverty by 1820',
          'Factory owners voluntarily abolished wage labor',
          'Railways ended all class distinctions in Britain',
        ],
        correctIndex: 0,
        explanationHtml: 'Pair 産業資本家 (自由主義・穀物法廃止) with 労働者階級 (チャーティスト運動・工場法・社会主義).',
        shardsReward: 120,
        essayKeywords: ['産業革命', '大西洋三角貿易', 'チャーティスト運動', '自由貿易'],
      },
    },
    codexSummaryHtml: `Britain’s ${rb('産業革命', 'さんぎょうかくめい')} combined coal, steam power, mechanized textiles, and global colonial trade networks, reshaping worldwide military and economic balances.`,
  },

  jp_meiji: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['politics', 'economy', 'social'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_meiji_1',
        label: '廃藩置県と国民国家形成 (Nation-State Building)',
        jpTerm: [{ text: '廃藩置県', ruby: 'はいはんちけん' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'Rekishi Sogo textbooks explicitly compare Meiji Japan’s centralization (1871 Haihan Chiken, Land Tax Reform, Conscription) with simultaneous nation-state consolidation in Germany, Italy, and post-Civil War USA.',
      },
    ],
    globalLocalBridge: {
      title: 'Meiji Nation-State & Iwakura Mission ↔ Global 1860s–70s National Unifications',
      localAnchor: 'Meiji Restoration (1868), Land Tax Reform (1873) & Meiji Constitution (1889)',
      globalTrend: 'German Unification (1871), Italian Risorgimento & Western Constitutionalism',
      mechanism: 'Selective Institutional Borrowing & Sovereign Modernization',
      bridgeSummaryHtml: `The 1871–73 ${rb('岩倉使節団', 'いわくらしせつだん')} toured a newly industrializing America and freshly unified Bismarckian Germany—guiding Japan’s transition from feudal domains to a centralized constitutional state (${rb('大日本帝国憲法', 'だいにっぽんていこくけんぽう')}) capable of revising unequal treaties.`,
      targetRegion: 'Europe',
      targetLat: 52.52,
      targetLon: 13.4,
      linkedWorldNodeId: 'wd_unification',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_meiji_ct',
        sourceExcerptHtml: `<i>Reform Trio (1872–1873):</i> Education System Order (${rb('学制', 'がくせい')}), Conscription Ordinance (${rb('徴兵令', 'ちょうへいれい')}), and Land Tax Reform (${rb('地租改正', 'ちそかいせい')}: 3% cash tax on assessed land value).`,
        promptHtml: 'Why was the 1873 Land Tax Reform (地租改正) essential for financing Meiji industrialization?',
        options: [
          'Shifting from harvest-based rice taxes to fixed cash taxes on land value gave the state a stable, predictable fiscal revenue regardless of crop fluctuations',
          'It abolished all taxes on farmland',
          'It required farmers to pay taxes in raw silk directly to London',
          'It restored samurai rice stipends permanently',
        ],
        correctIndex: 0,
        explanationHtml: 'Stable cash revenues (地租) funded railways, model factories (Tomioka Silk Mill), and national schools.',
        shardsReward: 92,
      },
      top_university: {
        id: 'q_meiji_uni',
        promptHtml: 'Essay Logic: Why did the Meiji government choose the Prussian constitutional model over the British parliamentary model in drafting the 1889 Constitution?',
        options: [
          'Prussia combined a modern legislature and rule of law with strong monarchical/executive authority—allowing Meiji oligarchs to satisfy treaty-revision demands while limiting party-cabinet dominance',
          'Because Britain had no parliament in 1889',
          'Because Prussia was a direct democracy without an emperor',
          'Because Japan had a military alliance with Prussia in 1868',
        ],
        correctIndex: 0,
        explanationHtml: 'Cite 伊藤博文’s study under Rudolf von Gneist and Lorenz von Stein, balancing 自由民権運動 pressures with strong imperial prerogative.',
        shardsReward: 130,
        essayKeywords: ['岩倉使節団', '地租改正', '自由民権運動', '大日本帝国憲法'],
      },
    },
    codexSummaryHtml: `The 1868 ${rb('明治維新', 'めいじいしん')} dismantled feudal domains and built a centralized nation-state via ${rb('殖産興業', 'しょくさんこうぎょう')}, ${rb('文明開化', 'ぶんめいかいか')}, and constitutional law.`,
  },

  wd_unification: {
    subjects: ['rekishi_sogo', 'sekaishi_tankyu'],
    themes: ['politics', 'economy'],
    region: 'Europe',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_ger_1',
        label: '鉄血政策と飴と鞭 (Blood & Iron + Carrot & Stick)',
        jpTerm: [{ text: '鉄血政策', ruby: 'てっけつせいさく' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'shimizu'],
        nuanceNote: 'Yamakawa and Shimizu pair Bismarck’s military unification (鉄血政策) with his domestic "Carrot and Stick" (Socialist Law + pioneering social insurance) as a blueprint studied by Meiji officials.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_ger_ct',
        sourceExcerptHtml: '<i>1871–1889 Comparison:</i> Germany pioneered state-backed social insurance (1883) alongside an anti-socialist law; Japan promulgated the Meiji Constitution (1889) under Prussian legal inspiration.',
        promptHtml: 'Which economic precursor helped Prussia unify northern and southern German states before 1871?',
        options: [
          'The German Customs Union (Zollverein / ドイツ関税同盟) eliminating internal tariffs',
          'The European Union Eurozone',
          'The Tokugawa Sankin-kōtai system',
          'The Treaty of Kanagawa',
        ],
        correctIndex: 0,
        explanationHtml: 'Economic integration via the 1834 Zollverein laid the industrial and railway foundation for Prussian-led political unification.',
        shardsReward: 84,
      },
      top_university: {
        id: 'q_ger_uni',
        promptHtml: 'Essay Logic: How did Bismarck’s post-1871 diplomatic web (Three Emperors’ League, Triple Alliance, Reinsurance Treaty) aim to preserve German security?',
        options: [
          'By isolating France diplomatically so Germany would never face a two-front war against France and Russia',
          'By annexing Britain and the United States',
          'By dismantling the German railway network',
          'By forming an immediate alliance with France against Austria',
        ],
        correctIndex: 0,
        explanationHtml: 'Bismarck’s system centered on isolating France; Kaiser Wilhelm II’s abandonment of the Reinsurance Treaty (1890) opened the door to the Franco-Russian Alliance and WWI bloc polarization.',
        shardsReward: 120,
        essayKeywords: ['ドイツ関税同盟', 'ビスマルク体制', 'フランス孤立化', '社会保険制度'],
      },
    },
    codexSummaryHtml: `Prussian-led ${rb('ドイツ帝国統一', 'どいつていこくとういつ')} (1871) created an industrial constitutional empire whose legal and state-building models directly influenced Meiji Japan.`,
  },

  jp_taisho: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['politics', 'social', 'religion'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_taisho_1',
        label: '普通選挙法と治安維持法の同時成立 (Dual 1925 Legislation)',
        jpTerm: [{ text: '治安維持法', ruby: 'ちあんいじほう' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 publishers treat the 1925 Universal Male Suffrage Law and the 1925 Peace Preservation Law (治安維持法) as an inseparable pair ("carrot and stick" of Taishō party politics).',
      },
    ],
    globalLocalBridge: {
      title: 'Taishō Democracy & Mass Culture ↔ Interwar Global Suffrage & Washington System',
      localAnchor: 'Minponshugi (民本主義), Party Cabinets & 1925 Suffrage Law',
      globalTrend: 'Post-WWI Mass Democracy, League of Nations & 1929 Great Depression',
      mechanism: 'Synchronized Interwar Democratization & Economic Vulnerability',
      bridgeSummaryHtml: `Spurred by WWI industrial booms and global democratic ideals, ${rb('大正デモクラシー', 'たいしょうでもくらしー')} expanded urban mass media and suffrage—yet remained tightly coupled to U.S. silk markets, leaving party cabinets vulnerable when the 1929 ${rb('世界恐慌', 'せかいきょうこう')} struck.`,
      targetRegion: 'Americas',
      targetLat: 40.71,
      targetLon: -74.0,
      linkedWorldNodeId: 'wd_interwar',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_taisho_ct',
        sourceExcerptHtml: `<i>1925 Legislative Pair:</i> Katō Takaaki’s coalition cabinet passed both the ${rb('普通選挙法', 'ふつうせんきょほう')} (expanding male voters from ~3M to ~12.4M) and the ${rb('治安維持法', 'ちあんいじほう')}.`,
        promptHtml: 'Why did the same cabinet enact the Peace Preservation Law alongside Universal Male Suffrage in 1925?',
        options: [
          'To expand mainstream electoral participation while suppressing radical movements challenging the constitutional system (kokutai) or private property',
          'To grant voting rights exclusively to foreign diplomats',
          'To abolish all newspapers in Tokyo',
          'To restore the Tokugawa Shogunate',
        ],
        correctIndex: 0,
        explanationHtml: 'Understanding this dual 1925 legislative strategy is a recurring Common Test hallmark.',
        shardsReward: 118,
      },
      top_university: {
        id: 'q_taisho_uni',
        promptHtml: 'Essay Logic: Compare Yoshino Sakuzō’s Minponshugi (民本主義) with Minobe Tatsukichi’s Emperor Organ Theory (天皇機関説) in supporting Taishō party politics.',
        options: [
          'Minobe argued sovereignty resided in the state (with the emperor as its highest organ), while Yoshino argued politics should serve the people’s welfare via universal suffrage and party cabinets without directly amending the Meiji Constitution',
          'Both thinkers advocated abolishing the Imperial Diet',
          'Yoshino demanded immediate return to Sakoku',
          'Minobe argued the Shogun should replace the Diet',
        ],
        correctIndex: 0,
        explanationHtml: 'Explaining how both doctrines created constitutional space for 憲政の常道 (normal constitutional party government) under the Meiji Constitution earns full marks.',
        shardsReward: 170,
        essayKeywords: ['民本主義', '天皇機関説', '普通選挙法', '治安維持法', '憲政の常道'],
      },
    },
    codexSummaryHtml: `${rb('大正デモクラシー', 'たいしょうでもくらしー')} saw party cabinets, urban mass culture, and the 1925 ${rb('普通選挙法', 'ふつうせんきょほう')} paired with the ${rb('治安維持法', 'ちあんいじほう')}.`,
  },

  wd_interwar: {
    subjects: ['rekishi_sogo', 'sekaishi_tankyu'],
    themes: ['economy', 'politics'],
    region: 'Americas',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_dep_1',
        label: 'ブロック経済 vs ニューディール (Bloc Economies vs. New Deal)',
        jpTerm: [{ text: 'ブロック経済', ruby: 'ぶろっくけいざい' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 textbooks contrast three global responses to 1929: U.S. New Deal state intervention, British/French colonial Bloc Economies, and German/Italian/Japanese expansionist militarization.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_dep_ct',
        sourceExcerptHtml: '<i>Global Trade Contraction (1929–1933):</i> World trade fell by over 60% as Britain (Ottawa Conference 1932) and France erected tariff walls around their colonial empires.',
        promptHtml: 'How did Britain and France’s "Bloc Economies" (ブロック経済) worsen international tensions in the 1930s?',
        options: [
          'Protective tariffs excluded resource-poor industrial nations (Germany, Italy, Japan), fueling radical expansionism and trade-war rivalry',
          'They eliminated all tariffs worldwide',
          'They immediately created the European Union',
          'They ended the Soviet Five-Year Plans',
        ],
        correctIndex: 0,
        explanationHtml: 'Contrasting "have" bloc empires with "have-not" revisionist states is central to Rekishi Sogo’s analysis of the road to WWII.',
        shardsReward: 92,
      },
      top_university: {
        id: 'q_dep_uni',
        promptHtml: 'Essay Logic: Why did Japan’s 1930 lifting of the gold embargo (金解禁) intensify the domestic impact of the 1929 Wall Street Crash?',
        options: [
          'Returning to the gold standard at the old parity appreciated the yen right as global demand collapsed—causing the severe Shōwa Depression (昭和恐慌) until Takahashi Korekiyo re-imposed the gold ban in 1931',
          'Lifting the gold embargo immediately tripled Japanese silk exports',
          'It forced the United States to adopt the Japanese yen',
          'It ended all agricultural debt in 1930',
        ],
        correctIndex: 0,
        explanationHtml: 'Linking 浜口雄幸内閣の金解禁 (1930) + 世界恐慌 → 昭和恐慌 → 高橋是清の金輸出再禁止・管理通貨制度 is an elite Rekishi Sogo / Nihonshi synthesis.',
        shardsReward: 135,
        essayKeywords: ['世界恐慌', 'ブロック経済', 'ニューディール', '昭和恐慌', '金解禁'],
      },
    },
    codexSummaryHtml: `The 1929 ${rb('世界恐慌', 'せかいきょうこう')} shattered interwar global finance, triggering U.S. New Deal intervention, colonial ${rb('ブロック経済', 'ぶろっくけいざい')}, and Japan’s ${rb('昭和恐慌', 'しょうわきょうこう')}.`,
  },

  jp_miracle: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['economy', 'science', 'social'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_mir_1',
        label: '高度経済成長の光と影 (Growth & Environmental Costs)',
        jpTerm: [{ text: '公害問題', ruby: 'こうがいもんだい' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 textbooks balance the Income Doubling Plan & 1964 Shinkansen with the Four Major Pollution Diseases (四大公害病) and the 1971 creation of the Environment Agency.',
      },
    ],
    globalLocalBridge: {
      title: '1964 Shinkansen & Economic Miracle ↔ Bretton Woods & Cold War Satellite Age',
      localAnchor: 'Income Doubling Plan (1960), Tōkaidō Shinkansen & Tokyo Olympics (1964)',
      globalTrend: 'Fixed ¥360/$ Bretton Woods Trade System & Geostationary Satellite Broadcasts',
      mechanism: 'Export-Led Industrial Integration & Aerospace-Electronics Synergy',
      bridgeSummaryHtml: `Operating under the Bretton Woods fixed ¥360/USD exchange rate and cheap Middle Eastern oil, Japan’s ${rb('高度経済成長', 'こうどけいざいせいちょう')} culminated in 1964 with the ${rb('新幹線', 'しんかんせん')}, OECD entry, and live satellite Olympic broadcasts—until the 1971 Nixon Shock and 1973 Oil Crisis shifted the world to floating currencies.`,
      targetRegion: 'Americas',
      targetLat: 28.57,
      targetLon: -80.64,
      linkedWorldNodeId: 'wd_space_race',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_mir_ct',
        sourceExcerptHtml: '<i>Postwar Milestones (1964):</i> IMF Article 8 status, OECD membership, Tōkaidō Shinkansen opening, and Tokyo Olympic Games.',
        promptHtml: 'Which two external shocks in 1971 and 1973 brought Japan’s High Economic Growth era (高度経済成長) to an end?',
        options: [
          'The Nixon Shock (ending dollar-gold convertibility / ¥360 fixed rate) and the First Oil Crisis (第四次中東戦争)',
          'The arrival of Perry and the Meiji Restoration',
          'The Battle of Baekgang and the Taika Reforms',
          'The Peace of Westphalia and the French Revolution',
        ],
        correctIndex: 0,
        explanationHtml: '1971 Nixon Shock (leading to the ¥308 Smithsonian rate and full shift to 変動相場制 in Feb 1973) + 1973 Oil Shock ended double-digit growth and pushed Japan toward energy-efficient electronics/autos.',
        shardsReward: 98,
      },
      top_university: {
        id: 'q_mir_uni',
        promptHtml: 'Essay Logic: Analyze both the domestic institutional drivers and the global Bretton Woods conditions behind Japan’s 1955–1973 High Economic Growth.',
        options: [
          'Domestically: postwar democratization/land reform, high savings, lifetime employment, and technology imports; Globally: GATT/IMF free trade, ¥360 fixed exchange rate, and low-cost oil',
          'Japan grew solely by closing its ports under a new Sakoku policy',
          'Growth depended entirely on exporting raw silver from Iwami Ginzan',
          'Japan refused all foreign patents and trade agreements',
        ],
        correctIndex: 0,
        explanationHtml: 'Strong essays balance internal factors (農地改革・高い貯蓄率・技術導入) with external structures (ブレトン＝ウッズ体制・1ドル360円・安価な原油) and note 公害問題.',
        shardsReward: 140,
        essayKeywords: ['高度経済成長', 'ブレトン＝ウッズ体制', '所得倍増計画', '四大公害病', '石油危機'],
      },
    },
    codexSummaryHtml: `Japan’s ${rb('高度経済成長', 'こうどけいざいせいちょう')} (1955–1973) transformed the nation into an industrial powerhouse symbolized by the 1964 ${rb('新幹線', 'しんかんせん')}, while prompting modern environmental governance.`,
  },

  wd_space_race: {
    subjects: ['rekishi_sogo', 'sekaishi_tankyu'],
    themes: ['science', 'politics'],
    region: 'Americas',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_space_1',
        label: '冷戦と科学技術競争 (Cold War Scientific Rivalry)',
        jpTerm: [{ text: '宇宙開発競争', ruby: 'うちゅうかいはつきょうそう' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'teikoku'],
        nuanceNote: 'Rekishi Sogo textbooks connect Sputnik (1957) and Apollo 11 (1969) directly to ICBM deterrence, satellite telecommunications, and the birth of the Internet (ARPANET, 1969).',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_space_ct',
        sourceExcerptHtml: '<i>1969 Dual Milestone:</i> In the same year Apollo 11 landed on the Moon, the U.S. launched ARPANET—the packet-switched ancestor of the global Internet.',
        promptHtml: 'How did Cold War defense and aerospace spending reshape late-20th-century civilian economies?',
        options: [
          'Miniaturized semiconductors, communications satellites, and packet-switched networking laid the foundation for the Information Revolution',
          'It ended commercial air travel worldwide',
          'It forced all nations to abandon electricity',
          'It abolished television broadcasting',
        ],
        correctIndex: 0,
        explanationHtml: 'Civilian spin-offs from Cold War R&D—transistors, ICs, GPS, satellites, and ARPANET—catalyzed the digital age.',
        shardsReward: 98,
      },
      top_university: {
        id: 'q_space_uni',
        promptHtml: 'Essay Logic: How did the 1962 Cuban Missile Crisis shift Cold War dynamics from brinkmanship toward early Détente (緊張緩和)?',
        options: [
          'Near-nuclear catastrophe prompted the U.S.–USSR Hot Line (1963), Partial Nuclear Test Ban Treaty (PTBT), and eventual SALT arms-control diplomacy',
          'It immediately dissolved NATO and the Warsaw Pact in 1963',
          'It ended the Space Race before Apollo 11',
          'It led to Soviet annexation of West Berlin',
        ],
        correctIndex: 0,
        explanationHtml: 'Trace キューバ危機 (1962) → 部分的核実験禁止条約 (1963) → 核拡散防止条約 (NPT) & デタント.',
        shardsReward: 140,
        essayKeywords: ['冷戦', 'キューバ危機', 'デタント', '衛星通信', '情報革命'],
      },
    },
    codexSummaryHtml: `Cold War aerospace competition—from Sputnik to ${rb('アポロ計画', 'あぽろけいかく')} (1969)—accelerated satellite relays, semiconductors, and modern telecommunications.`,
  },

  jp_reiwa: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['social', 'science', 'economy'],
    region: 'Japan',
    commonTestWeight: 4,
    textbookCoverage: {
      yamakawa: 'core',
      tokyo_shoseki: 'core',
      jikkyo: 'core',
      shimizu: 'mention',
      teikoku: 'core',
    },
    termVariants: [
      {
        id: 'tv_reiwa_1',
        label: '少子高齢化と持続可能な社会 (Demographic Shift & SDGs)',
        jpTerm: [{ text: '少子高齢化', ruby: 'しょうしこうれいか' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'teikoku'],
        nuanceNote: 'New Rekishi Sogo textbooks frame contemporary Japan as a "front-runner of demographic aging" whose welfare, disaster-resilience, and green-tech responses offer lessons for East Asia and Europe.',
      },
    ],
    globalLocalBridge: {
      title: 'Japan’s Society 5.0 & Demographic Frontier ↔ Global Climate & Digital Governance',
      localAnchor: 'Aging Society, Disaster Resilience & Green Robotics',
      globalTrend: 'Paris Climate Accord, UN SDGs & AI-Era Globalization',
      mechanism: 'Shared 21st-Century Transnational Challenges',
      bridgeSummaryHtml: `Facing rapid ${rb('少子高齢化', 'しょうしこうれいか')} and energy transitions, ${rb('令和', 'れいわ')} Japan collaborates within global frameworks like the Paris Agreement and UN SDGs to pioneer sustainable robotics and resilient infrastructure.`,
      targetRegion: 'Global',
      targetLat: 46.2,
      targetLon: 6.14,
      linkedWorldNodeId: 'wd_digital',
    },
    tieredQuestions: {
      common_test: {
        id: 'q_reiwa_ct',
        sourceExcerptHtml: '<i>Contemporary Inquiry (Rekishi Sogo):</i> After the 1991 bubble collapse, Japan faced prolonged deflation alongside accelerating demographic aging and post-2011 energy restructuring.',
        promptHtml: 'Which global framework adopted in 2015 guides Japan and partner nations in balancing economic growth, social inclusion, and environmental protection?',
        options: [
          'The UN Sustainable Development Goals (SDGs) and the Paris Climate Agreement',
          'The Treaty of Westphalia',
          'The Corn Laws of 1815',
          'The Taihō Ritsuryō Code',
        ],
        correctIndex: 0,
        explanationHtml: 'SDGs and the 2015 Paris Agreement are capstone topics in modern Rekishi Sogo.',
        shardsReward: 140,
      },
      top_university: {
        id: 'q_reiwa_uni',
        promptHtml: 'Essay Logic: How does studying long-term historical continuity (from Edo literacy & Meiji industrialization to postwar growth) inform solutions to 21st-century demographic and climate challenges?',
        options: [
          'It reveals how institutional adaptability, human-capital investment, and international cooperation repeatedly enabled societies to overcome structural crises',
          'It proves technology never changes social structures',
          'It shows isolationism is the only response to climate change',
          'It demonstrates that historical causality ended in 1945',
        ],
        correctIndex: 0,
        explanationHtml: 'Connecting historical inquiry (探究) to contemporary global citizenship is the explicit culminating objective of Japan’s 2022–2026 curriculum guidelines.',
        shardsReward: 200,
        essayKeywords: ['少子高齢化', '持続可能な社会', 'SDGs', 'パリ協定', '歴史的思考力'],
      },
    },
    codexSummaryHtml: `Contemporary ${rb('令和', 'れいわ')} Japan navigates demographic aging, disaster resilience, and green digital transformation within global sustainability networks.`,
  },

  wd_digital: {
    subjects: ['rekishi_sogo', 'sekaishi_tankyu'],
    themes: ['science', 'economy', 'politics'],
    region: 'Global',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    termVariants: [
      {
        id: 'tv_dig_1',
        label: 'グローバリゼーションと地域統合 (Globalization & Regionalism)',
        jpTerm: [{ text: 'グローバリゼーション', ruby: 'ぐろーばりぜーしょん' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo', 'shimizu', 'teikoku'],
        nuanceNote: 'All 5 publishers examine both the benefits of post-Cold War ICT/WTO integration and its frictions: inequality, supply-chain shocks, and climate multilateralism.',
      },
    ],
    tieredQuestions: {
      common_test: {
        id: 'q_dig_ct',
        sourceExcerptHtml: '<i>Post-Cold War Timeline:</i> 1989 Fall of Berlin Wall → 1993 European Union (Maastricht) → 1995 World Trade Organization (WTO) → 2015 Paris Agreement.',
        promptHtml: 'What dual trend characterized the international order after the end of the Cold War?',
        options: [
          'Deepening global economic/digital integration alongside regional frameworks (EU, ASEAN) and new transnational challenges like climate change',
          'Complete abolition of all international trade organizations',
          'Return to 17th-century mercantilist silver galleons',
          'Disappearance of undersea communication cables',
        ],
        correctIndex: 0,
        explanationHtml: 'Post-Cold War history blends multilateral globalization (WTO/ICT) with regional integration and climate diplomacy.',
        shardsReward: 105,
      },
      top_university: {
        id: 'q_dig_uni',
        promptHtml: 'Essay Logic: Compare the 16th-century global silver network with 21st-century digital globalization in terms of speed, actors, and systemic risk.',
        options: [
          'Both connected distant economies into interdependent webs, but 21st-century fiber-optic finance and just-in-time supply chains transmit shocks instantaneously across non-state and state actors alike',
          '16th-century trade moved faster than fiber-optic networks',
          'Neither era involved East Asia in global commerce',
          '21st-century globalization eliminated all geopolitical tensions',
        ],
        correctIndex: 0,
        explanationHtml: 'Comparing historical waves of globalization (16th c. silver → 19th c. steam/telegraph → 21st c. digital) is a gold-standard Rekishi Sogo synthesis.',
        shardsReward: 150,
        essayKeywords: ['グローバリゼーション', 'WTO', 'EU', '気候変動', 'サプライチェーン'],
      },
    },
    codexSummaryHtml: `Post-Cold War ${rb('デジタル革命', 'でじたるかくめい')} and multilateral climate accords bind global economies and societies into instantaneous interdependence.`,
  },
};

export interface GlossaryCurriculumMeta {
  subjects: CurriculumSubject[];
  themes: ThemeTag[];
  region: RegionTag;
  commonTestWeight: 1 | 2 | 3 | 4 | 5;
  textbookCoverage: TextbookCoverageMatrix;
  termVariants?: TermVariant[];
  relatedNodeId?: string;
}

export const GLOSSARY_CURRICULUM_META: Record<string, GlossaryCurriculumMeta> = {
  gl_jomon: {
    subjects: ['nihonshi_tankyu'],
    themes: ['social', 'science'],
    region: 'Japan',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_jomon',
    termVariants: NODE_CURRICULUM_META.jp_jomon.termVariants,
  },
  gl_himiko: {
    subjects: ['nihonshi_tankyu'],
    themes: ['politics', 'religion'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_himiko',
    termVariants: NODE_CURRICULUM_META.jp_himiko.termVariants,
  },
  gl_taika: {
    subjects: ['nihonshi_tankyu'],
    themes: ['politics'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_taika',
    termVariants: NODE_CURRICULUM_META.jp_taika.termVariants,
  },
  gl_kentoshi: {
    subjects: ['nihonshi_tankyu', 'sekaishi_tankyu'],
    themes: ['politics', 'science'],
    region: 'East Asia',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'wd_tang',
    termVariants: [
      {
        id: 'tv_gl_kentoshi',
        label: '遣唐使の停止理由 (Reasons for 894 Halt)',
        jpTerm: [{ text: '菅原道真', ruby: 'すがわらのみちざね' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'jikkyo'],
        nuanceNote: 'Yamakawa cites Tang’s internal decline and dangerous sea crossings; Jikkyo adds that private Chinese merchant ships already supplied Tang goods safely.',
      },
    ],
  },
  gl_kokufu: {
    subjects: ['nihonshi_tankyu'],
    themes: ['science', 'social'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_heian',
    termVariants: NODE_CURRICULUM_META.jp_heian.termVariants,
  },
  gl_wisdom: {
    subjects: ['sekaishi_tankyu'],
    themes: ['science', 'religion'],
    region: 'West Asia',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'wd_abbasid',
    termVariants: NODE_CURRICULUM_META.wd_abbasid.termVariants,
  },
  gl_genko: {
    subjects: ['nihonshi_tankyu', 'sekaishi_tankyu'],
    themes: ['politics'],
    region: 'East Asia',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_mongol_defense',
    termVariants: NODE_CURRICULUM_META.jp_mongol_defense.termVariants,
  },
  gl_nanban: {
    subjects: ['nihonshi_tankyu', 'sekaishi_tankyu'],
    themes: ['economy', 'religion'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_tanegashima',
    termVariants: NODE_CURRICULUM_META.jp_tanegashima.termVariants,
  },
  gl_sakoku: {
    subjects: ['nihonshi_tankyu', 'rekishi_sogo'],
    themes: ['politics', 'economy'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_sakoku',
    termVariants: NODE_CURRICULUM_META.jp_sakoku.termVariants,
  },
  gl_rangaku: {
    subjects: ['nihonshi_tankyu', 'rekishi_sogo'],
    themes: ['science'],
    region: 'Japan',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_sakoku',
    termVariants: [
      {
        id: 'tv_gl_rangaku',
        label: '蘭学から洋学へ (Rangaku to Yōgaku)',
        jpTerm: [{ text: '洋学', ruby: 'ようがく' }],
        publishers: ['yamakawa', 'tokyo_shoseki', 'shimizu'],
        nuanceNote: 'Textbooks note how 18th-century Dutch medical translation (Kaitai Shinsho, 1774) broadened into 19th-century Yōgaku encompassing English, French, and German military/industrial science.',
      },
    ],
  },
  gl_terakoya: {
    subjects: ['nihonshi_tankyu', 'rekishi_sogo'],
    themes: ['social', 'science'],
    region: 'Japan',
    commonTestWeight: 4,
    textbookCoverage: {
      yamakawa: 'core',
      tokyo_shoseki: 'core',
      jikkyo: 'core',
      shimizu: 'core',
      teikoku: 'mention',
    },
    relatedNodeId: 'jp_sakoku',
  },
  gl_westphalia: {
    subjects: ['sekaishi_tankyu', 'rekishi_sogo'],
    themes: ['politics', 'religion'],
    region: 'Europe',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'wd_westphalia',
    termVariants: NODE_CURRICULUM_META.wd_westphalia.termVariants,
  },
  gl_meiji: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['politics', 'economy', 'social'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_meiji',
    termVariants: NODE_CURRICULUM_META.jp_meiji.termVariants,
  },
  gl_bunmei: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['social', 'science'],
    region: 'Japan',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_meiji',
  },
  gl_taisho: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['politics', 'social'],
    region: 'Japan',
    commonTestWeight: 5,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_taisho',
    termVariants: NODE_CURRICULUM_META.jp_taisho.termVariants,
  },
  gl_shinkansen: {
    subjects: ['rekishi_sogo', 'nihonshi_tankyu'],
    themes: ['economy', 'science'],
    region: 'Japan',
    commonTestWeight: 4,
    textbookCoverage: ALL_CORE,
    relatedNodeId: 'jp_miracle',
    termVariants: NODE_CURRICULUM_META.jp_miracle.termVariants,
  },
};

export const SNAPSHOT_CURRICULUM_META: Record<
  string,
  { subjects: CurriculumSubject[]; themes: ThemeTag[]; region: RegionTag; commonTestWeight: 1 | 2 | 3 | 4 | 5; textbookCoverage: TextbookCoverageMatrix }
> = {
  snap_jomon_flame: { subjects: ['nihonshi_tankyu'], themes: ['science', 'social'], region: 'Japan', commonTestWeight: 3, textbookCoverage: ALL_CORE },
  snap_genji: { subjects: ['nihonshi_tankyu'], themes: ['science', 'social'], region: 'Japan', commonTestWeight: 5, textbookCoverage: ALL_CORE },
  snap_chanoyu: { subjects: ['nihonshi_tankyu'], themes: ['religion', 'science'], region: 'Japan', commonTestWeight: 4, textbookCoverage: ALL_CORE },
  snap_ukiyoe: { subjects: ['nihonshi_tankyu', 'rekishi_sogo'], themes: ['social', 'science'], region: 'Japan', commonTestWeight: 5, textbookCoverage: ALL_CORE },
  snap_meiji_brick: { subjects: ['rekishi_sogo', 'nihonshi_tankyu'], themes: ['social', 'economy'], region: 'Japan', commonTestWeight: 4, textbookCoverage: ALL_CORE },
  snap_postwar_home: { subjects: ['rekishi_sogo', 'nihonshi_tankyu'], themes: ['social', 'economy'], region: 'Japan', commonTestWeight: 4, textbookCoverage: ALL_CORE },
};
