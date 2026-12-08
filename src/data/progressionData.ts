import { RubySegment, TimelineThemeId } from '../types';

export type RelicShape3D =
  | 'vessel'
  | 'crown'
  | 'scroll'
  | 'astrolabe'
  | 'katana'
  | 'globe'
  | 'printing'
  | 'woodblock'
  | 'locomotive'
  | 'treaty'
  | 'satellite'
  | 'prism';

export interface MuseumRelic {
  id: string;
  eraId: string;
  title: string;
  jpTerm: RubySegment[];
  yearLabel: string;
  category: 'artifact' | 'portrait' | 'relic';
  shape3d: RelicShape3D;
  primaryColor: string;
  accentColor: string;
  icon: string;
  starterUnlocked?: boolean;
  unlockHint: string;
  historicalSummary: string;
  curatorNote: string;
  linkedNodeId: string;
}

export const MUSEUM_RELICS: MuseumRelic[] = [
  {
    id: 'relic_flame_vessel',
    eraId: 'prehistoric',
    title: 'Jōmon Flame-Style Vessel',
    jpTerm: [{ text: '火焔型土器', ruby: 'かえんがたどき' }],
    yearLabel: 'c. 3000 BCE',
    category: 'artifact',
    shape3d: 'vessel',
    primaryColor: '#c97b4b',
    accentColor: '#f3e5ab',
    icon: '🏺',
    starterUnlocked: true,
    unlockHint: 'Starter Gallery Relic',
    historicalSummary:
      'Sculpted earthenware from Middle Jōmon Niigata, crowned with exuberant flame-like rims symbolizing hearth rituals and sedentary forest foraging.',
    curatorNote:
      'Compare its cord-marked texture against contemporary Mesopotamian wheel-thrown pottery to see divergent Neolithic craft traditions.',
    linkedNodeId: 'jp_jomon',
  },
  {
    id: 'relic_gold_seal',
    eraId: 'prehistoric',
    title: 'King of Na Gold Seal',
    jpTerm: [{ text: '漢委奴国王印', ruby: 'かんのわのなのこくおういん' }],
    yearLabel: '57 CE',
    category: 'relic',
    shape3d: 'crown',
    primaryColor: '#d4af37',
    accentColor: '#fff2b2',
    icon: '👑',
    starterUnlocked: true,
    unlockHint: 'Starter Gallery Relic',
    historicalSummary:
      'Solid gold diplomatic seal bestowed by Emperor Guangwu of the Later Han Dynasty upon an envoy from Na in northern Kyushu, unearthed on Shikanoshima.',
    curatorNote:
      'Material proof of early East Asian tributary diplomacy (冊封体制) linking Yayoi Japan directly to Han China.',
    linkedNodeId: 'jp_himiko',
  },
  {
    id: 'relic_genji_scroll',
    eraId: 'classical',
    title: 'Tale of Genji Illustrated Scroll',
    jpTerm: [{ text: '源氏物語絵巻', ruby: 'げんじものがたりえまき' }],
    yearLabel: 'c. 1130 CE',
    category: 'portrait',
    shape3d: 'scroll',
    primaryColor: '#d4af37',
    accentColor: '#e87a90',
    icon: '📜',
    starterUnlocked: true,
    unlockHint: 'Starter Gallery Relic',
    historicalSummary:
      'Masterpiece of late-Heian Insei-period culture (院政期の文化) rooted in Kokufū Bunka (国風文化), pairing kana calligraphy with blown-away-roof (fukinuki yatai) courtly interior scenes.',
    curatorNote:
      'Notice how suspending Kentōshi missions in 894 accelerated indigenous Japanese aesthetics even as Silk Road pigments still reached Kyoto.',
    linkedNodeId: 'jp_heian',
  },
  {
    id: 'relic_baghdad_astrolabe',
    eraId: 'classical',
    title: 'House of Wisdom Brass Astrolabe',
    jpTerm: [{ text: 'アストロラーベ', ruby: 'あすとろらーべ' }],
    yearLabel: 'c. 850 CE',
    category: 'artifact',
    shape3d: 'astrolabe',
    primaryColor: '#00f0ff',
    accentColor: '#d4af37',
    icon: '🧭',
    starterUnlocked: true,
    unlockHint: 'Starter Gallery Relic',
    historicalSummary:
      'Precision astronomical instrument refined in Abbasid Baghdad, enabling celestial navigation, timekeeping, and geometric calculation across Eurasia.',
    curatorNote:
      'Simultaneous with Heian court culture, Abbasid scholars preserved Greek science and Indian numerals that later sparked Europe’s Renaissance.',
    linkedNodeId: 'wd_abbasid',
  },
  {
    id: 'relic_kamakura_blade',
    eraId: 'feudal',
    title: 'Kamakura Tachi & Mongol Arrow',
    jpTerm: [{ text: '鎌倉太刀', ruby: 'かまくらたち' }],
    yearLabel: '1274–1281 CE',
    category: 'artifact',
    shape3d: 'katana',
    primaryColor: '#c0d6e4',
    accentColor: '#f0b429',
    icon: '⚔️',
    unlockHint: 'Unlock Feudal Era or Master 1 Feudal Node',
    historicalSummary:
      'Curved samurai cavalry blade paired with a Yuan-era iron arrowhead from Hakata Bay—emblems of the Genkō (Mongol Invasions) crisis.',
    curatorNote:
      'The financial strain of rewarding gokenin vassals after defensive wars weakened the Kamakura Shogunate from within.',
    linkedNodeId: 'jp_mongol_defense',
  },
  {
    id: 'relic_gutenberg_press',
    eraId: 'feudal',
    title: 'Movable-Type Printing Matrix',
    jpTerm: [{ text: '活版印刷機', ruby: 'かっぱんいんさつき' }],
    yearLabel: 'c. 1450 CE',
    category: 'relic',
    shape3d: 'printing',
    primaryColor: '#b8945f',
    accentColor: '#00f0ff',
    icon: '🖨️',
    unlockHint: 'Unlock Feudal Era or Master 2 Feudal Nodes',
    historicalSummary:
      'Metal movable-type printing mechanism from Mainz that multiplied literacy, humanist texts, and Reformation pamphlets across Europe.',
    curatorNote:
      'In 1590, Jesuit missionaries and the returning Tenshō Embassy brought a Western movable-type press to Kyushu (Kazusa, Amakusa, and Nagasaki), printing Kirishitan-ban editions in Japan.',
    linkedNodeId: 'wd_exploration',
  },
  {
    id: 'relic_ukiyoe_block',
    eraId: 'early-modern',
    title: 'Edo Nishiki-e Woodblock Plate',
    jpTerm: [{ text: '錦絵版木', ruby: 'にしきえはんぎ' }],
    yearLabel: 'c. 1831 CE',
    category: 'portrait',
    shape3d: 'woodblock',
    primaryColor: '#e05a47',
    accentColor: '#f2e5c6',
    icon: '🌊',
    unlockHint: 'Unlock Early Modern Era or Master 1 Edo Node',
    historicalSummary:
      'Carved cherrywood printing block using imported Prussian blue (bero-ai) pigment—proof that Sakoku Japan remained culturally connected to Europe.',
    curatorNote:
      'Ukiyo-e prints later reached Paris and inspired Japonisme among Impressionist painters like Monet and Van Gogh.',
    linkedNodeId: 'jp_sakoku',
  },
  {
    id: 'relic_dejima_globe',
    eraId: 'early-modern',
    title: 'Dejima Rangaku Celestial Globe',
    jpTerm: [{ text: '蘭学天球儀', ruby: 'らんがくてんきゅうぎ' }],
    yearLabel: '1774 CE',
    category: 'artifact',
    shape3d: 'globe',
    primaryColor: '#38bdf8',
    accentColor: '#d4af37',
    icon: '🌐',
    unlockHint: 'Unlock Early Modern Era or Master 2 Edo Nodes',
    historicalSummary:
      'Dutch-crafted brass globe traded through Nagasaki’s Dejima island, studied alongside Kaitai Shinsho by Edo scholars of Western science.',
    curatorNote:
      'Rangaku networks provided the intellectual foundation that allowed Japan to modernize rapidly after Perry’s 1853 arrival.',
    linkedNodeId: 'jp_sakoku',
  },
  {
    id: 'relic_meiji_locomotive',
    eraId: 'modern',
    title: 'Shinbashi–Yokohama Steam Model',
    jpTerm: [{ text: '一号機関車', ruby: 'いちごうきかんしゃ' }],
    yearLabel: '1872 CE',
    category: 'artifact',
    shape3d: 'locomotive',
    primaryColor: '#d4af37',
    accentColor: '#00f0ff',
    icon: '🚂',
    unlockHint: 'Unlock Modern Era or Master 1 Modern Node',
    historicalSummary:
      'Scale engineering replica of Japan’s first British-built steam locomotive, inaugurating the 1872 Shinbashi–Yokohama railway under Shokusan Kōgyō.',
    curatorNote:
      'Railways compressed travel time and unified domestic markets, mirroring Britain’s first public steam railways (1825–1830) nearly half a century earlier.',
    linkedNodeId: 'jp_meiji',
  },
  {
    id: 'relic_iwakura_portrait',
    eraId: 'modern',
    title: 'Iwakura Mission Portrait Plate',
    jpTerm: [{ text: '岩倉使節団', ruby: 'いわくらしせつだん' }],
    yearLabel: '1871–1873 CE',
    category: 'portrait',
    shape3d: 'treaty',
    primaryColor: '#9eb2cc',
    accentColor: '#f3e5ab',
    icon: '🎩',
    unlockHint: 'Unlock Modern Era or Master 2 Modern Nodes',
    historicalSummary:
      'Archival daguerreotype-style portrait commemorating the diplomatic embassy that toured the United States and Europe to study constitutional governance.',
    curatorNote:
      'Though unable to revise unequal treaties immediately, the mission’s observations shaped Meiji law, education, and industry.',
    linkedNodeId: 'jp_meiji',
  },
  {
    id: 'relic_orbital_prism',
    eraId: 'contemporary',
    title: 'Orbital Telemetry Satellite Core',
    jpTerm: [{ text: '人工衛星コア', ruby: 'じんこうえいせいこあ' }],
    yearLabel: '1970 CE',
    category: 'relic',
    shape3d: 'satellite',
    primaryColor: '#2ce69b',
    accentColor: '#00f0ff',
    icon: '🛰️',
    unlockHint: 'Unlock Contemporary Era or Master 1 Contemporary Node',
    historicalSummary:
      'Faceted gold-foil telemetry shell inspired by Ohsumi (1970) and the global Space Race—marking Japan’s postwar scientific resurgence.',
    curatorNote:
      'Cold War aerospace competition accelerated semiconductors, global telecommunications, and earth-observation science.',
    linkedNodeId: 'jp_miracle',
  },
  {
    id: 'relic_chrono_prism',
    eraId: 'contemporary',
    title: 'ChronoNexus Sovereign Prism',
    jpTerm: [{ text: '時空統合プリズム', ruby: 'じくうとうごうぷりずむ' }],
    yearLabel: '2026 CE',
    category: 'relic',
    shape3d: 'prism',
    primaryColor: '#00f0ff',
    accentColor: '#ff4d6d',
    icon: '💎',
    unlockHint: 'Reach 50% Overall Mastery or Rank 4',
    historicalSummary:
      'Crystalline symbol of synchronized historical mastery, refracting Japanese and world timelines into a unified causal tapestry.',
    curatorNote:
      'Reserved for historians who bridge local events and global currents with effortless precision.',
    linkedNodeId: 'wd_digital',
  },
];

// ==================== DAILY CHRONO-MYSTERY RIDDLES ====================

export interface DailyMysteryRiddle {
  id: string;
  eraPairLabel: string;
  title: string;
  jpSub: RubySegment[];
  clues: [string, string, string];
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  shardsReward: number;
  xpReward: number;
}

export const DAILY_MYSTERIES: DailyMysteryRiddle[] = [
  {
    id: 'dm_01',
    eraPairLabel: 'Classical • 894 CE Cross-Link',
    title: 'The Suspended Voyage',
    jpSub: [{ text: '遣唐使停止', ruby: 'けんとうしていし' }],
    clues: [
      'Clue 1: A court scholar argued that a great continental empire was fracturing under rebellion.',
      'Clue 2: Halting these maritime embassies catalyzed Japan’s indigenous kana literature and yamato-e art.',
      'Clue 3: Meanwhile in Europe, the Carolingian Empire had recently fractured after the Treaty of Verdun.',
    ],
    question: 'Who proposed halting the Kentōshi (遣唐使) missions to Tang China in 894 CE?',
    options: ['Sugawara no Michizane', 'Prince Shōtoku', 'Fujiwara no Michinaga', 'Ono no Imoko'],
    correctIndex: 0,
    explanation:
      'Sugawara no Michizane advised Emperor Uda to suspend Kentōshi envoys in 894 CE as Tang China declined, accelerating Heian Kokufū Bunka.',
    shardsReward: 75,
    xpReward: 120,
  },
  {
    id: 'dm_02',
    eraPairLabel: 'Early Modern • 1600s Maritime Nexus',
    title: 'The Silver Thread Across Oceans',
    jpSub: [{ text: '銀の世界循環', ruby: 'ぎんのせかいじゅんかん' }],
    clues: [
      'Clue 1: One mine in western Japan and one mountain in the Andes reshaped Ming China’s tax system.',
      'Clue 2: Ming China’s Single Whip Law (一条鞭法) demanded tax payments in this precious metal.',
      'Clue 3: Portuguese carracks and Manila galleons linked Nagasaki, Macau, and Acapulco.',
    ],
    question: 'Which Japanese silver mine supplied up to a third of world silver alongside Potosí in the 16th–17th centuries?',
    options: ['Iwami Ginzan (石見銀山)', 'Ashio Copper Mine', 'Sado Gold Mine', 'Besshi Copper Mine'],
    correctIndex: 0,
    explanation:
      'Iwami Ginzan silver flowed into Ming China alongside Spanish American silver from Potosí, fueling the first truly global bullion network.',
    shardsReward: 75,
    xpReward: 120,
  },
  {
    id: 'dm_03',
    eraPairLabel: 'Feudal • 1543–1575 Military Shift',
    title: 'Thunder from a Drifting Junk',
    jpSub: [{ text: '鉄砲伝来', ruby: 'てっぽうでんらい' }],
    clues: [
      'Clue 1: Iberian sailors aboard a Chinese junk washed ashore on a southern Kyushu island in 1543.',
      'Clue 2: Within decades, Japanese smiths in Sakai and Kunitomo mass-produced matchlock firearms.',
      'Clue 3: In Europe, the Scientific Revolution and Age of Exploration were simultaneously accelerating.',
    ],
    question: 'On which island did Portuguese traders first introduce matchlock firearms (鉄砲) to Japan in 1543?',
    options: ['Tanegashima (種子島)', 'Dejima (出島)', 'Tsushima (対馬)', 'Hirado (平戸)'],
    correctIndex: 0,
    explanation:
      'Matchlocks arrived at Tanegashima in 1543 and were famously deployed in rotating volley formations by Oda Nobunaga at Nagashino (1575).',
    shardsReward: 75,
    xpReward: 120,
  },
  {
    id: 'dm_04',
    eraPairLabel: 'Modern • 1853–1868 Global Shockwave',
    title: 'Steamships & Unequal Ink',
    jpSub: [{ text: '日米修好通商条約', ruby: 'にちべいしゅうこうつうしょうじょうやく' }],
    clues: [
      'Clue 1: American whaling fleets in the Pacific needed coaling ports on the way to Qing China.',
      'Clue 2: An 1858 treaty opened five Japanese ports but stripped Japan of tariff autonomy and granted extraterritoriality.',
      'Clue 3: Qing China had suffered a similar treaty regime after the 1842 Treaty of Nanjing.',
    ],
    question: 'Which 1858 treaty opened Kanagawa, Nagasaki, and Hakodate to US trade with extraterritoriality?',
    options: [
      'Treaty of Amity and Commerce (日米修好通商条約)',
      'Treaty of Shimonoseki',
      'Treaty of Portsmouth',
      'Anglo-Japanese Alliance',
    ],
    correctIndex: 0,
    explanation:
      'Authorized without imperial sanction by Tairō Ii Naosuke (signed by Japanese plenipotentiaries Inoue Kiyonao and Iwase Tadanari with Townsend Harris) in 1858, the Treaty of Amity and Commerce integrated Japan into the global market and triggered Bakumatsu upheaval.',
    shardsReward: 75,
    xpReward: 120,
  },
  {
    id: 'dm_05',
    eraPairLabel: 'Classical • 752 CE Silk Road Zenith',
    title: 'The Great Buddha’s Global Guests',
    jpSub: [{ text: '東大寺大仏開眼', ruby: 'とうだいじだいぶつかいげん' }],
    clues: [
      'Clue 1: An Indian monk named Bodhisena led the eye-opening ceremony in Nara in 752 CE.',
      'Clue 2: Nearby, the Shōsōin repository preserved Persian glass, Tang lutes, and Central Asian textiles.',
      'Clue 3: Just one year earlier (751), Tang China and the Abbasid Caliphate clashed at the Battle of Talas.',
    ],
    question: 'Which Nara emperor commissioned the Great Buddha of Tōdai-ji to protect the realm through Buddhism?',
    options: ['Emperor Shōmu (聖武天皇)', 'Emperor Kanmu', 'Emperor Tenji', 'Emperor Go-Daigo'],
    correctIndex: 0,
    explanation:
      'Emperor Shōmu built Tōdai-ji and provincial Kokubun-ji temples, making Nara the easternmost terminus of the Silk Road.',
    shardsReward: 75,
    xpReward: 120,
  },
  {
    id: 'dm_06',
    eraPairLabel: 'Early Modern • 1774 Scientific Bridge',
    title: 'Anatomy Translated by Candlelight',
    jpSub: [{ text: '解体新書', ruby: 'かいたいしんしょ' }],
    clues: [
      'Clue 1: Edo physicians compared a Dutch medical book’s diagrams to an actual dissection and marveled at its accuracy.',
      'Clue 2: Without a Dutch-Japanese dictionary, Sugita Genpaku and Maeno Ryōtaku translated it word by word.',
      'Clue 3: In the same decade, James Watt’s steam engine was transforming Britain’s Industrial Revolution.',
    ],
    question: 'What landmark 1774 Rangaku medical translation launched empirical Western science in Edo Japan?',
    options: ['Kaitai Shinsho (解体新書)', 'Kojiki (古事記)', 'Taihō Code', 'Goseibai Shikimoku'],
    correctIndex: 0,
    explanation:
      'Published in 1774, Kaitai Shinsho translated Johann Adam Kulmus’s anatomical tables via Dutch, proving the vigor of Edo intellectual exchange.',
    shardsReward: 75,
    xpReward: 120,
  },
  {
    id: 'dm_07',
    eraPairLabel: 'Modern • 1889 Constitutional Parallel',
    title: 'Prussian Blueprint in Tokyo',
    jpSub: [{ text: '大日本帝国憲法', ruby: 'だいにっぽんていこくけんぽう' }],
    clues: [
      'Clue 1: Itō Hirobumi traveled to Berlin and Vienna to study constitutional models with strong executive authority.',
      'Clue 2: Promulgated on February 11, 1889, it created East Asia’s first modern parliament (Imperial Diet).',
      'Clue 3: That very same year, the Eiffel Tower opened in Paris for the World’s Fair.',
    ],
    question: 'Which European constitutional system most heavily influenced the 1889 Meiji Constitution?',
    options: ['Prussia / German Empire', 'Third French Republic', 'United States Constitution', 'Swiss Confederation'],
    correctIndex: 0,
    explanation:
      'Itō Hirobumi modeled the Meiji Constitution closely on Prussia’s strong monarch-centered constitutional framework.',
    shardsReward: 75,
    xpReward: 120,
  },
  {
    id: 'dm_08',
    eraPairLabel: 'Contemporary • 1951–1956 Postwar Reset',
    title: 'Return to the International Stage',
    jpSub: [{ text: 'サンフランシスコ平和条約', ruby: 'さんふらんしすこへいわじょうやく' }],
    clues: [
      'Clue 1: Signed amid the Korean War in 1951, it formally restored Japan’s sovereignty after Allied occupation.',
      'Clue 2: Prime Minister Yoshida Shigeru signed both the peace treaty and a bilateral security pact on the same day.',
      'Clue 3: Five years later, normalizing ties with the USSR cleared Japan’s entry into the United Nations (1956).',
    ],
    question: 'Which 1951 treaty restored Japanese sovereignty and ended the postwar Allied occupation?',
    options: [
      'Treaty of San Francisco (サンフランシスコ平和条約)',
      'Treaty of Versailles',
      'Potsdam Declaration',
      'Plaza Accord',
    ],
    correctIndex: 0,
    explanation:
      'Signed in September 1951 and taking effect in April 1952, the Treaty of San Francisco formally ended the Allied occupation and set the stage for Japan’s rapid economic growth.',
    shardsReward: 75,
    xpReward: 120,
  },
];

export interface StreakRewardTier {
  day: number;
  label: string;
  rewardDesc: string;
  icon: string;
  shardsBonus: number;
  freezeBonus?: number;
  crestUnlock?: string;
}

export const STREAK_REWARD_CALENDAR: StreakRewardTier[] = [
  { day: 1, label: 'Day 1', rewardDesc: '+40 Shards', icon: '◆', shardsBonus: 40 },
  { day: 2, label: 'Day 2', rewardDesc: '+60 XP', icon: '⚡', shardsBonus: 30 },
  { day: 3, label: 'Day 3', rewardDesc: 'Astrolabe Crest', icon: '🧭', shardsBonus: 50, crestUnlock: 'crest_astrolabe' },
  { day: 5, label: 'Day 5', rewardDesc: '+1 Streak Freeze', icon: '❄️', shardsBonus: 60, freezeBonus: 1 },
  { day: 7, label: 'Day 7', rewardDesc: '150 Shards + Crest', icon: '🏛️', shardsBonus: 150, crestUnlock: 'crest_pillar' },
  { day: 10, label: 'Day 10', rewardDesc: '+1 Freeze + 180 Shards', icon: '🔥', shardsBonus: 180, freezeBonus: 1 },
  { day: 14, label: 'Day 14', rewardDesc: 'Grand Curator Crest', icon: '👑', shardsBonus: 250, crestUnlock: 'crest_sovereign' },
];

export interface RecoveryQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  note: string;
}

export const RECOVERY_GAUNTLET_QUESTIONS: RecoveryQuestion[] = [
  {
    prompt: 'Which 645 CE political reform centralized Japan under the imperial court, inspired by Tang China?',
    options: ['Taika Reforms (大化の改新)', 'Meiji Restoration', 'Jōkyū War', 'Kyōhō Reforms'],
    correctIndex: 0,
    note: 'Prince Naka no Ōe and Nakatomi no Kamatari initiated the Taika Reforms in 645 CE.',
  },
  {
    prompt: 'Which 1600 battle secured Tokugawa Ieyasu’s hegemony and ushered in the Edo Shogunate?',
    options: ['Battle of Sekigahara (関ヶ原の戦い)', 'Battle of Dan-no-ura', 'Battle of Nagashino', 'Battle of Okehazama'],
    correctIndex: 0,
    note: 'Sekigahara (1600) ended the Warring States period and led to the Tokugawa Shogunate in 1603.',
  },
  {
    prompt: 'In what year did Commodore Matthew Perry’s Black Ships arrive at Uraga Bay?',
    options: ['1853', '1639', '1868', '1894'],
    correctIndex: 0,
    note: 'Perry’s 1853 arrival led to the 1854 Convention of Kanagawa, ending over two centuries of Sakoku.',
  },
];

// ==================== RANK & TITLE PROGRESSION ====================

export interface RankTier {
  level: number;
  title: string;
  jpTitle: RubySegment[];
  minXp: number;
  badgeColor: string;
  icon: string;
  perk: string;
}

export const RANK_TIERS: RankTier[] = [
  {
    level: 1,
    title: 'Time Apprentice',
    jpTitle: [{ text: '時空見習い', ruby: 'じくうみならい' }],
    minXp: 0,
    badgeColor: '#9eb2cc',
    icon: '⏳',
    perk: 'Neo-Museum Theme & Starter Gallery',
  },
  {
    level: 2,
    title: 'Chronicle Seeker',
    jpTitle: [{ text: '年代記探求者', ruby: 'ねんだいきたんきゅうしゃ' }],
    minXp: 150,
    badgeColor: '#38bdf8',
    icon: '📜',
    perk: 'Unlocks Ukiyo-e Woodblock Theme',
  },
  {
    level: 3,
    title: 'Era Cartographer',
    jpTitle: [{ text: '時代製図官', ruby: 'じだいせいずかん' }],
    minXp: 350,
    badgeColor: '#2ce69b',
    icon: '🧭',
    perk: 'Unlocks Renaissance Blueprint Theme',
  },
  {
    level: 4,
    title: 'Cross-Era Strategist',
    jpTitle: [{ text: '超時代戦略家', ruby: 'ちょうじだいせんりゃくか' }],
    minXp: 650,
    badgeColor: '#d4af37',
    icon: '♟️',
    perk: 'Unlocks Cyber-Archive Theme & Prism Relic',
  },
  {
    level: 5,
    title: 'Nexus Curator',
    jpTitle: [{ text: '時空博物館長', ruby: 'じくうはくぶつかんちょう' }],
    minXp: 1100,
    badgeColor: '#f0b429',
    icon: '🏛️',
    perk: 'Master Curator Status + Bonus Duel XP',
  },
  {
    level: 6,
    title: 'Grand Historian',
    jpTitle: [{ text: '大歴史家', ruby: 'だいれきしか' }],
    minXp: 1800,
    badgeColor: '#00f0ff',
    icon: '👑',
    perk: 'Sovereign Rank of the ChronoNexus Archive',
  },
];

export interface ProfileCrest {
  id: string;
  name: string;
  icon: string;
  color: string;
  unlockNote: string;
  starter?: boolean;
}

export const PROFILE_CRESTS: ProfileCrest[] = [
  { id: 'crest_hourglass', name: 'Chrono Hourglass', icon: '⏳', color: '#d4af37', unlockNote: 'Starter Crest', starter: true },
  { id: 'crest_globe', name: 'Meridian Globe', icon: '🌐', color: '#00f0ff', unlockNote: 'Starter Crest', starter: true },
  { id: 'crest_scroll', name: 'Imperial Scroll', icon: '📜', color: '#f3e5ab', unlockNote: 'Starter Crest', starter: true },
  { id: 'crest_astrolabe', name: 'Silk Astrolabe', icon: '🧭', color: '#38bdf8', unlockNote: 'Reach Rank 2 or 3-Day Streak' },
  { id: 'crest_pillar', name: 'Museum Pillar', icon: '🏛️', color: '#2ce69b', unlockNote: 'Reach Rank 3 or 7-Day Streak' },
  { id: 'crest_sovereign', name: 'Grand Historian Crown', icon: '👑', color: '#ff4d6d', unlockNote: 'Reach Rank 5 or 14-Day Streak' },
];

export function getRankForXp(xp: number): { current: RankTier; next: RankTier | null; progressPct: number } {
  let current = RANK_TIERS[0];
  let next: RankTier | null = RANK_TIERS[1] ?? null;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] ?? null;
    }
  }
  if (!next) {
    return { current, next: null, progressPct: 100 };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return { current, next, progressPct };
}

// ==================== TIMELINE VISUAL THEMES ====================

export interface TimelineThemeDef {
  id: TimelineThemeId;
  name: string;
  jpName: string;
  subtitle: string;
  unlockRankLevel: number;
  unlockXp: number;
  unlockShards: number;
  swatches: [string, string, string];
}

export const TIMELINE_THEMES: TimelineThemeDef[] = [
  {
    id: 'default',
    name: 'Neo-Museum Classic',
    jpName: 'ネオ・ミュージアム標準',
    subtitle: 'Deep navy slate, warm parchment gold & glowing cyan chronometrics.',
    unlockRankLevel: 1,
    unlockXp: 0,
    unlockShards: 0,
    swatches: ['#070d1f', '#d4af37', '#00f0ff'],
  },
  {
    id: 'ukiyoe',
    name: 'Ukiyo-e Woodblock',
    jpName: '浮世絵木版テーマ',
    subtitle: 'Aizome indigo, vermilion shu-iro seals, washi parchment & pine teal.',
    unlockRankLevel: 2,
    unlockXp: 150,
    unlockShards: 80,
    swatches: ['#0f2030', '#e05a47', '#f2e5c6'],
  },
  {
    id: 'renaissance',
    name: 'Renaissance Blueprint',
    jpName: 'ルネサンス設計図テーマ',
    subtitle: 'Draftsman slate, Venetian bronze gold & da Vinci architectural cyan.',
    unlockRankLevel: 3,
    unlockXp: 350,
    unlockShards: 140,
    swatches: ['#151a24', '#e2b45a', '#5ec8e5'],
  },
  {
    id: 'cyber',
    name: 'Cyber-Archive',
    jpName: 'サイバー・アーカイブテーマ',
    subtitle: 'Obsidian telemetry grid, neon magenta relays & hyper-cyan scanlines.',
    unlockRankLevel: 4,
    unlockXp: 650,
    unlockShards: 200,
    swatches: ['#050712', '#ff3ec9', '#00f5d4'],
  },
];

// ==================== ACHIEVEMENT BADGES ====================

export interface AchievementBadgeDef {
  id: string;
  title: string;
  jpTitle: string;
  icon: string;
  category: 'mastery' | 'chronology' | 'retention' | 'focus';
  description: string;
  xpReward: number;
  shardsReward: number;
}

export const ACHIEVEMENT_BADGES: AchievementBadgeDef[] = [
  {
    id: 'silk_road_navigator',
    title: 'Silk Road Navigator',
    jpTitle: 'シルクロード航海士',
    icon: '🧭',
    category: 'mastery',
    description: 'Discover 2+ Japan–World Sync-Connections or master Classical Silk Road nodes.',
    xpReward: 90,
    shardsReward: 60,
  },
  {
    id: 'zero_miss_bakumatsu',
    title: 'Zero-Miss Bakumatsu',
    jpTitle: '幕末無失点',
    icon: '⚔️',
    category: 'mastery',
    description: 'Score 100% accuracy in a Challenge Duel, AI Ghost Battle, or Recovery Gauntlet.',
    xpReward: 120,
    shardsReward: 80,
  },
  {
    id: 'synchronized_mind',
    title: 'Synchronized Mind',
    jpTitle: '同時代シンクロ思考',
    icon: '⚡',
    category: 'chronology',
    description: 'Clear 10 Japan–World answers/pairs in a row (Combo x10 or 10 Sync-Connections).',
    xpReward: 150,
    shardsReward: 100,
  },
  {
    id: 'museum_curator',
    title: 'Curator of Ages',
    jpTitle: '時代キュレーター',
    icon: '🏛️',
    category: 'mastery',
    description: 'Arrange 4 or more relics on display pedestals in your Personal Chrono-Museum.',
    xpReward: 80,
    shardsReward: 50,
  },
  {
    id: 'daily_detective',
    title: 'Chrono-Mystery Solver',
    jpTitle: '日替わり謎解き師',
    icon: '🔍',
    category: 'retention',
    description: 'Solve a Daily Chrono-Mystery riddle within the 2-minute window.',
    xpReward: 80,
    shardsReward: 50,
  },
  {
    id: 'phoenix_streak',
    title: 'Streak Phoenix',
    jpTitle: '継続の不死鳥',
    icon: '🔥',
    category: 'retention',
    description: 'Repair a broken streak via the Recovery Quest or protect it with a Streak Freeze.',
    xpReward: 90,
    shardsReward: 60,
  },
  {
    id: 'ghost_slayer',
    title: 'Ghost Outrunner',
    jpTitle: 'ゴースト撃破',
    icon: '👻',
    category: 'chronology',
    description: 'Defeat a rank-calibrated AI Ghost Rival in Speed-Chronology or Term Battle.',
    xpReward: 110,
    shardsReward: 75,
  },
  {
    id: 'deep_focus_sage',
    title: 'Focus Sanctuary Sage',
    jpTitle: '集中聖域の賢者',
    icon: '🕯️',
    category: 'focus',
    description: 'Complete a Pomodoro Focus Sanctuary study session to unlock Free-Play.',
    xpReward: 100,
    shardsReward: 70,
  },
  {
    id: 'duel_architect',
    title: 'Duel Seed Architect',
    jpTitle: '決闘シード設計者',
    icon: '🔗',
    category: 'chronology',
    description: 'Generate or complete a custom 5-question Asynchronous Challenge Link duel.',
    xpReward: 90,
    shardsReward: 60,
  },
  {
    id: 'theme_connoisseur',
    title: 'Aesthetic Archivist',
    jpTitle: '様式収集家',
    icon: '🎨',
    category: 'retention',
    description: 'Unlock and activate an alternate Timeline Visual Theme.',
    xpReward: 70,
    shardsReward: 40,
  },
];

// ==================== AI GHOST RIVAL DATA ====================

export interface GhostRivalQuestion {
  id: string;
  mode: 'chrono' | 'term';
  prompt: string;
  jpHint?: RubySegment[];
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const RIVAL_QUESTIONS: GhostRivalQuestion[] = [
  // Speed-Chronology Questions
  {
    id: 'rc_1',
    mode: 'chrono',
    prompt: 'Which event occurred FIRST in history?',
    options: [
      'Taika Reforms in Japan (645 CE)',
      'Founding of Heian-kyō (794 CE)',
      'Battle of Talas (751 CE)',
      'Coronation of Charlemagne (800 CE)',
    ],
    correctIndex: 0,
    explanation: 'The Taika Reforms (645 CE) preceded Talas (751), Heian-kyō (794), and Charlemagne (800).',
  },
  {
    id: 'rc_2',
    mode: 'chrono',
    prompt: 'Which order correctly sequences these turning points from EARLIEST to LATEST?',
    options: [
      'Kamakura Shogunate → Mongol Invasions → Sekigahara',
      'Mongol Invasions → Kamakura Shogunate → Sekigahara',
      'Sekigahara → Kamakura Shogunate → Mongol Invasions',
      'Kamakura Shogunate → Sekigahara → Mongol Invasions',
    ],
    correctIndex: 0,
    explanation: 'Kamakura Shogunate (1185/1192) → Mongol Invasions (1274/1281) → Battle of Sekigahara (1600).',
  },
  {
    id: 'rc_3',
    mode: 'chrono',
    prompt: 'Which global event occurred closest to Japan’s Meiji Restoration (1868)?',
    options: [
      'Unification of Germany (1871)',
      'French Revolution (1789)',
      'Treaty of Westphalia (1648)',
      'Fall of Constantinople (1453)',
    ],
    correctIndex: 0,
    explanation: 'German Unification (1871) happened just 3 years after the 1868 Meiji Restoration.',
  },
  {
    id: 'rc_4',
    mode: 'chrono',
    prompt: 'Which event occurred LAST?',
    options: [
      'Treaty of San Francisco (1951)',
      'Meiji Constitution Promulgated (1889)',
      'First Sino-Japanese War (1894)',
      'Russo-Japanese War (1904)',
    ],
    correctIndex: 0,
    explanation: 'The Treaty of San Francisco (1951) ended postwar Allied occupation after WWII.',
  },
  {
    id: 'rc_5',
    mode: 'chrono',
    prompt: 'During the 1770s, when Sugita Genpaku published Kaitai Shinsho (1774), what happened in North America?',
    options: [
      'American Declaration of Independence (1776)',
      'American Civil War (1861)',
      'Louisiana Purchase (1803)',
      'Columbus’s First Voyage (1492)',
    ],
    correctIndex: 0,
    explanation: 'Kaitai Shinsho (1774) and the American Declaration of Independence (1776) unfolded in the same decade.',
  },
  {
    id: 'rc_6',
    mode: 'chrono',
    prompt: 'Which sequence correctly orders these Edo-to-Meiji milestones?',
    options: [
      'Perry Arrives (1853) → Taisei Hōkan (1867) → Charter Oath (1868)',
      'Charter Oath (1868) → Perry Arrives (1853) → Taisei Hōkan (1867)',
      'Taisei Hōkan (1867) → Perry Arrives (1853) → Charter Oath (1868)',
      'Perry Arrives (1853) → Charter Oath (1868) → Taisei Hōkan (1867)',
    ],
    correctIndex: 0,
    explanation: 'Perry (1853) opened Japan, Tokugawa Yoshinobu returned power in 1867, and Meiji issued the Charter Oath in 1868.',
  },

  // Term Battle Questions
  {
    id: 'rt_1',
    mode: 'term',
    prompt: 'Match the Japanese term for the Edo alternate attendance policy requiring daimyō to reside in Edo:',
    jpHint: [{ text: '参勤交代', ruby: 'さんきんこうたい' }],
    options: ['Sankin-kōtai (参勤交代)', 'Sakoku (鎖国)', 'Han-seki Hōkan (版籍奉還)', 'Ritsuryō (律令)'],
    correctIndex: 0,
    explanation: 'Sankin-kōtai drained daimyō finances while stimulating national road networks and urban commerce.',
  },
  {
    id: 'rt_2',
    mode: 'term',
    prompt: 'What is the Japanese historiographical term for indigenous Heian aristocratic culture?',
    jpHint: [{ text: '国風文化', ruby: 'こくふうぶんか' }],
    options: ['Kokufū Bunka (国風文化)', 'Genroku Bunka (元禄文化)', 'Tenpyō Bunka (天平文化)', 'Higashiyama Bunka (東山文化)'],
    correctIndex: 0,
    explanation: 'Kokufū Bunka flourished in the 10th–11th centuries after Kentōshi missions ended.',
  },
  {
    id: 'rt_3',
    mode: 'term',
    prompt: 'Which Meiji slogan translates to "Enrich the Country, Strengthen the Military"?',
    jpHint: [{ text: '富国強兵', ruby: 'ふこくきょうへい' }],
    options: ['Fukoku Kyōhei (富国強兵)', 'Sonnō Jōi (尊王攘夷)', 'Bunmei Kaika (文明開化)', 'Shokusan Kōgyō (殖産興業)'],
    correctIndex: 0,
    explanation: 'Fukoku Kyōhei guided Meiji industrialization and conscription to safeguard sovereignty.',
  },
  {
    id: 'rt_4',
    mode: 'term',
    prompt: 'Which Tang/Nara legal system combined penal laws (ritsu) and administrative codes (ryō)?',
    jpHint: [{ text: '律令制', ruby: 'りつりょうせい' }],
    options: ['Ritsuryō System (律令制)', 'Shōen System (荘園制)', 'Bakuhan System (幕藩体制)', 'Gokenin System (御家人制)'],
    correctIndex: 0,
    explanation: 'The Taihō Code (701) institutionalized the Ritsuryō state in classical Japan.',
  },
  {
    id: 'rt_5',
    mode: 'term',
    prompt: 'Which European peace settlement of 1648 established modern state sovereignty?',
    jpHint: [{ text: 'ウェストファリア条約', ruby: 'うえすとふぁりあじょうやく' }],
    options: ['Peace of Westphalia', 'Congress of Vienna', 'Treaty of Tordesillas', 'Treaty of Utrecht'],
    correctIndex: 0,
    explanation: 'The 1648 Peace of Westphalia ended the Thirty Years’ War and shaped sovereign state diplomacy.',
  },
  {
    id: 'rt_6',
    mode: 'term',
    prompt: 'What was the name of the 1868 Meiji policy document promising deliberative assemblies and seeking knowledge globally?',
    jpHint: [{ text: '五箇条の御誓文', ruby: 'ごかじょうのごせいもん' }],
    options: ['Charter Oath (五箇条の御誓文)', 'Imperial Rescript on Education', 'Buke Shohatto', 'Seventeen-Article Constitution'],
    correctIndex: 0,
    explanation: 'The Five Charter Oath (1868) set the modernizing agenda of the early Meiji government.',
  },
];

export function getCalibratedGhostProfile(playerRankLevel: number): {
  name: string;
  title: string;
  avatar: string;
  targetSecPerQuestion: number;
  accuracyRate: number;
} {
  const ghostLevel = Math.min(RANK_TIERS.length, playerRankLevel + 1);
  const tier = RANK_TIERS[ghostLevel - 1] ?? RANK_TIERS[1];
  const names = [
    'Ghost Ren (蓮)',
    'Ghost Aoi (葵)',
    'Ghost Haru (陽)',
    'Ghost Sora (宙)',
    'Ghost Kaito (海斗)',
    'Ghost Meridian-X',
  ];
  return {
    name: names[ghostLevel - 1] ?? 'Ghost Aoi (葵)',
    title: `${tier.title} • Ghost Lv.${ghostLevel}`,
    avatar: tier.icon,
    // Calibrated slightly faster & sharper than current rank, yet always beatable with focus
    targetSecPerQuestion: Math.max(4.5, 9.5 - ghostLevel * 0.75),
    accuracyRate: Math.min(0.92, 0.65 + ghostLevel * 0.045),
  };
}

// ==================== SEEDED PRNG FOR ASYNC CHALLENGE LINKS ====================

export function hashSeedToUint32(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seed: string): () => number {
  let state = hashSeedToUint32(seed) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultGoalDateKey(d = new Date()): string {
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 40);
  return getLocalDateKey(target);
}
