import { rb } from '../textEngine';
import { CognitiveSkillTag, CurriculumSubject, ExamSubMode, RubySegment } from '../types';

// ==================== 1 & 2. PRIMARY SOURCE DECODER + KANBUN/CLASSICAL HELPER ====================

export interface SourcePassageToken {
  id: string;
  textHtml: string;
  isKeyword: boolean;
  tagLabel?: string;
  magnifyingNote?: string;
}

export interface PrimarySourceCase {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  yearLabel: string;
  docType: 'classical_jp' | 'kanbun' | 'diary_charter';
  docTypeLabel: string;
  isClassicalOrKanbun: boolean;
  requiredKeywordAttempts: number;
  subject: CurriculumSubject;
  contextHtml: string;
  tokens: SourcePassageToken[];
  modernTranslationHtml: string;
  questionPromptHtml: string;
  options: string[];
  correctIndex: number;
  explanationHtml: string;
  skill: CognitiveSkillTag;
  reviewNodeId: string;
  shardsReward: number;
}

export const PRIMARY_SOURCE_CASES: PrimarySourceCase[] = [
  {
    id: 'src_charter_oath',
    title: 'Charter Oath of Five Articles (1868)',
    jpTitle: [
      { text: '五箇条', ruby: 'ごかじょう' },
      { text: 'の' },
      { text: '御誓文', ruby: 'ごせいもん' },
    ],
    yearLabel: '1868 CE',
    docType: 'classical_jp',
    docTypeLabel: 'CLASSICAL JAPANESE (文語体)',
    isClassicalOrKanbun: true,
    requiredKeywordAttempts: 2,
    subject: 'nihonshi_tankyu',
    contextHtml: `Proclaimed in Kyoto on April 6, 1868, in the name of Emperor Meiji to outline the new government's foundational policy during the ${rb('戊辰戦争', 'ぼしんせんそう')}.`,
    tokens: [
      { id: 'co_1', textHtml: '一、広ク会議ヲ興シ、', isKeyword: false },
      {
        id: 'co_2',
        textHtml: rb('万機公論', 'ばんきこうろん'),
        isKeyword: true,
        tagLabel: 'Deliberative Assemblies',
        magnifyingNote:
          'Magnifier Lens: Literally "all state affairs decided by public discussion." Initially aimed at winning daimyo consensus, later invoked by the Freedom and People’s Rights Movement (自由民権運動).',
      },
      { id: 'co_3', textHtml: 'ニ決スベシ。 一、上下心ヲ一ニシテ、盛ニ経綸ヲ行フベシ。 （中略） 一、', isKeyword: false },
      {
        id: 'co_4',
        textHtml: rb('旧来ノ陋習', 'きゅうらいのろうしゅう'),
        isKeyword: true,
        tagLabel: 'Abolishing Old Customs',
        magnifyingNote:
          'Magnifier Lens: "Evil customs of the past" — refers to rigid Tokugawa status barriers and exclusionist anti-foreignism (攘夷), signaling pivot to international law (天地ノ公道).',
      },
      { id: 'co_5', textHtml: 'ヲ破リ、天地ノ公道ニ基クベシ。 一、', isKeyword: false },
      {
        id: 'co_6',
        textHtml: rb('知識ヲ世界ニ求メ', 'ちしきをせかいにもとめ'),
        isKeyword: true,
        tagLabel: 'Global Knowledge',
        magnifyingNote:
          'Magnifier Lens: Directly justifies dispatching the Iwakura Mission (岩倉使節団) and hiring foreign advisors (お雇い外国人) to build modern industry and law.',
      },
      { id: 'co_7', textHtml: '大ニ皇基ヲ振起スベシ。', isKeyword: false },
    ],
    modernTranslationHtml: `
      <p><b>Article 1:</b> Deliberative assemblies shall be widely established and all matters decided by open discussion (広く会議を開き、すべての政治は公の議論によって決定する).</p>
      <p><b>Article 2:</b> All classes, high and low, shall unite in vigorously carrying out the administration of affairs of state (身分の別なく心を一つにして、盛んに国政を行う).</p>
      <p><b>Article 4:</b> Evil customs of the past shall be broken off and everything based upon the just laws of Nature / international law (昔からの悪い慣習を改め、国際法などの普遍的な道理に基づく).</p>
      <p><b>Article 5:</b> Knowledge shall be sought throughout the world so as to strengthen the foundation of imperial rule (広く世界に知識を求め、新国家の基盤を強固にする).</p>
    `,
    questionPromptHtml:
      'Based on the highlighted passages in the Charter Oath, how did the Meiji government immediately balance domestic legitimacy with foreign diplomacy in 1868?',
    options: [
      'By pivoting from anti-foreign exclusion (攘夷) to international law while promising daimyo participation in national policy',
      'By immediately granting universal male suffrage and abolishing the imperial court',
      'By renewing Tokugawa Sakoku restrictions and banning Western ships from Yokohama',
      'By ceding tariff sovereignty to Britain in exchange for a parliamentary constitution',
    ],
    correctIndex: 0,
    explanationHtml:
      'The Charter Oath calmed feudal lords via "public discussion" (万機公論) while signaling to Western powers that Japan abandoned anti-foreignism ("evil customs of the past") and embraced international law.',
    skill: 'textbook_detail_gap',
    reviewNodeId: 'jp_meiji',
    shardsReward: 65,
  },
  {
    id: 'src_weizhi_wajinden',
    title: 'Wei Zhi Wajin-den — Account of Yamatai (c. 280s)',
    jpTitle: [
      { text: '魏志倭人伝', ruby: 'ぎしわじんでん' },
      { text: '（' },
      { text: '漢文', ruby: 'かんぶん' },
      { text: '）' },
    ],
    yearLabel: '239–280s CE',
    docType: 'kanbun',
    docTypeLabel: 'KANBUN CLASSICAL CHINESE (漢文)',
    isClassicalOrKanbun: true,
    requiredKeywordAttempts: 2,
    subject: 'nihonshi_tankyu',
    contextHtml: `From Chen Shou’s <i>Records of the Three Kingdoms</i> (${rb('三国志', 'さんごくし')}). The earliest detailed written source on the Japanese archipelago, recorded from a Chinese tributary perspective.`,
    tokens: [
      { id: 'wz_1', textHtml: '其国本亦以男子為王、住七八十年、倭国乱、相攻伐歴年、乃共立一女子為王、名曰', isKeyword: false },
      {
        id: 'wz_2',
        textHtml: rb('卑弥呼', 'ひみこ'),
        isKeyword: true,
        tagLabel: 'Queen Himiko',
        magnifyingNote:
          'Magnifier Lens: Chosen by confederated chiefdoms to end prolonged civil war (倭国大乱) in the late 2nd century CE.',
      },
      { id: 'wz_3', textHtml: '。事', isKeyword: false },
      {
        id: 'wz_4',
        textHtml: rb('鬼道', 'きどう'),
        isKeyword: true,
        tagLabel: 'Shamanistic Ritual Authority',
        magnifyingNote:
          'Magnifier Lens: "Way of spirits" — indicates sacred-ritual authority (祭政一致) rather than a bureaucratic ritsuryō legal state.',
      },
      { id: 'wz_5', textHtml: '、能惑衆。景初二年〔三年の誤りか〕六月、倭女王遣大夫難升米等詣郡、求詣天子朝献。詔書報倭女王曰、制詔', isKeyword: false },
      {
        id: 'wz_6',
        textHtml: rb('親魏倭王', 'しんぎわおう'),
        isKeyword: true,
        tagLabel: 'Tributary Title & Gold Seal',
        magnifyingNote:
          'Magnifier Lens: "Ruler of Wa Friendly to Wei" — Wei bestowed this title, a gold seal (金印), and 100 bronze mirrors to secure an eastern ally against Wu (呉) and Koguryo.',
      },
      { id: 'wz_7', textHtml: '卑弥呼、……今以汝為親魏倭王、仮金印紫綬。', isKeyword: false },
    ],
    modernTranslationHtml: `
      <p><b>Modern Japanese & English Translation:</b> Originally a male king ruled Wa, but after 70–80 years great civil war broke out. Together the chiefdoms installed a woman named <b>Himiko</b> as queen. She practiced <b>spirit rituals (鬼道)</b> and guided the people. In 239 CE (the transmitted text writes Keishō 2 / 238, widely regarded by historians as a scribal error for Keishō 3 / 239 CE), she sent envoys to the Wei commandery to offer tribute. The Wei Emperor decreed: "We hereby invest Himiko as <b>Ruler of Wa Friendly to Wei (親魏倭王)</b> and bestow upon her a gold seal with purple ribbon."</p>
    `,
    questionPromptHtml:
      'What geopolitical motive explains why the Wei Dynasty granted Himiko the prestigious title "親魏倭王" and 100 bronze mirrors?',
    options: [
      'Wei sought a diplomatic counterweight behind rival states (Wu and Koguryo) within the East Asian tributary order',
      'Wei wished to purchase Japanese silver from Iwami Ginzan mines',
      'Himiko had conquered the Korean peninsula and forced Wei to sign an equal treaty',
      'Wei aimed to spread Zen Buddhism directly to the Yayoi archipelago',
    ],
    correctIndex: 0,
    explanationHtml:
      'In the Three Kingdoms era, Wei used the tributary investiture system (冊封体制) to ally with Yamatai against rival southern Wu and northern Koguryo (having already defeated the Gongsun clan in 238), while Himiko used Wei’s prestige and bronze mirrors to solidify domestic authority.',
    skill: 'cause_effect_confusion',
    reviewNodeId: 'jp_himiko',
    shardsReward: 70,
  },
  {
    id: 'src_iwakura_diary',
    title: 'Iwakura Mission Journal — Kume Kunitake (1872–1873)',
    jpTitle: [
      { text: '米欧回覧実記', ruby: 'べいおうかいらんじっき' },
    ],
    yearLabel: '1872–1873 CE',
    docType: 'diary_charter',
    docTypeLabel: 'HISTORICAL DIARY & OBSERVATION',
    isClassicalOrKanbun: false,
    requiredKeywordAttempts: 2,
    subject: 'rekishi_sogo',
    contextHtml: `Secretary ${rb('久米邦武', 'くめくにたけ')} accompanied the ${rb('岩倉使節団', 'いわくらしせつだん')} to Britain and Germany, recording firsthand observations of industrial capitalism and realpolitik.`,
    tokens: [
      { id: 'iw_1', textHtml: 'In Manchester and Sheffield, ', isKeyword: false },
      {
        id: 'iw_2',
        textHtml: 'Britain’s modern industrial wealth is not ancient—it arose only after 1800',
        isKeyword: true,
        tagLabel: 'Late-Starter Optimism',
        magnifyingNote:
          'Magnifier Lens: Kume realized Europe’s industrial lead was only ~70 years old (coal + steam), convincing Meiji leaders that Japan could rapidly catch up.',
      },
      { id: 'iw_3', textHtml: ' through steam power, iron railways, and joint-stock trade. Later in Berlin, Chancellor ', isKeyword: false },
      {
        id: 'iw_4',
        textHtml: 'Bismarck warned that international law protects great powers, while small states rely on real strength',
        isKeyword: true,
        tagLabel: 'Realpolitik Warning',
        magnifyingNote:
          'Magnifier Lens: Bismarck’s 1873 speech deeply influenced Ōkubo Toshimichi and Itō Hirobumi toward "Rich Nation, Strong Army" (富国強兵) and gradual treaty revision.',
      },
      { id: 'iw_5', textHtml: ' rather than empty treaties alone.', isKeyword: false },
    ],
    modernTranslationHtml: `
      <p><b>Curator Summary:</b> The Iwakura Mission failed to revise the Unequal Treaties in 1872, but its diary revealed two decisive insights: Western industrialization was recent enough to emulate, and legal/military modernization had to precede diplomatic equality.</p>
    `,
    questionPromptHtml:
      'Why did the Iwakura Mission leaders oppose the 1873 "Seikanron" (invasion of Korea proposal) immediately upon returning to Japan?',
    options: [
      'Their firsthand diary observations convinced them that domestic industrialization (殖産興業) and institutional reform had to come before overseas conflict',
      'Britain had already agreed to abolish extraterritoriality in 1872 on condition of Japanese disarmament',
      'They concluded steam railways were unsuitable for mountainous terrain',
      'Bismarck promised Germany would defend Japan without a Japanese army',
    ],
    correctIndex: 0,
    explanationHtml:
      'Seeing the gap in industrial capacity and heeding Bismarck’s realpolitik advice, Ōkubo Toshimichi and Iwakura Tomomi prioritized domestic modernization (内治優先) over immediate military adventure.',
    skill: 'cause_effect_confusion',
    reviewNodeId: 'jp_meiji',
    shardsReward: 65,
  },
];

// ==================== 3. COMMON TEST DIALOGUE PUZZLE ====================

export interface DialogueSourceBox {
  label: string;
  title: string;
  contentHtml: string;
}

export interface DialogueOption {
  speaker: string;
  role: string;
  avatar: string;
  statementHtml: string;
  isCorrect: boolean;
  critiqueHtml: string;
}

export interface DialoguePuzzle {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  subject: CurriculumSubject;
  eraLabel: string;
  sources: DialogueSourceBox[];
  promptHtml: string;
  options: DialogueOption[];
  skill: CognitiveSkillTag;
  reviewNodeId: string;
  shardsReward: number;
}

export const DIALOGUE_PUZZLES: DialoguePuzzle[] = [
  {
    id: 'dlg_silver_sakoku',
    title: 'Seminar Debate: Silver Flows & Tokugawa Trade',
    jpTitle: [
      { text: '銀', ruby: 'ぎん' },
      { text: 'の' },
      { text: '流通', ruby: 'りゅうつう' },
      { text: 'と' },
      { text: '海禁', ruby: 'かいきん' },
    ],
    subject: 'rekishi_sogo',
    eraLabel: '16th–17th Century',
    sources: [
      {
        label: 'Source A (Economic Data)',
        title: 'Early 17th c. Global Silver Production',
        contentHtml:
          'Potosí (Spanish Americas) and <b>Iwami Ginzan</b> (Japan) together supplied the majority of silver flowing into Ming China, where the <i>Single Whip Tax Reform</i> (一条鞭法) required tax payments in silver.',
      },
      {
        label: 'Source B (Diplomatic Map Note)',
        title: 'Four Gateways of Edo Japan (四つの口)',
        contentHtml:
          'After 1639, the Tokugawa Shogunate barred Portuguese ships, yet maintained regulated trade & diplomacy via <b>Nagasaki</b> (Dutch/Chinese), <b>Tsushima</b> (Joseon Korea), <b>Satsuma</b> (Ryukyu), and <b>Matsumae</b> (Ainu).',
      },
    ],
    promptHtml:
      'Four students discuss Sources A & B. Select the <b>only statement</b> that accurately synthesizes both sources without logical leaps or factual errors:',
    options: [
      {
        speaker: 'Aoi',
        role: 'History Seminar Lead',
        avatar: '👩‍🎓',
        statementHtml:
          'Combining Sources A and B shows that even after restricting Iberian ships in 1639, Tokugawa Japan was not totally isolated—it stayed linked to East Asian silver and goods circuits through four regulated gateways.',
        isCorrect: true,
        critiqueHtml:
          'Exact Common Test synthesis! Connects Source A’s silver network with Source B’s Four Gateways (四つの口) without overclaiming total closure.',
      },
      {
        speaker: 'Ren',
        role: 'Debate Club',
        avatar: '🧑‍🎓',
        statementHtml:
          'Since Source B says Portuguese ships were banned in 1639, Source A proves that Ming China immediately collapsed because zero silver ever left Japan again.',
        isCorrect: false,
        critiqueHtml:
          'Logical leap! Japanese silver continued flowing through Dutch, Chinese, and Tsushima channels well into the late 17th century.',
      },
      {
        speaker: 'Haruto',
        role: 'Archivist',
        avatar: '👨‍💻',
        statementHtml:
          'Source A proves that Spain conquered Iwami Ginzan in Japan to fund the Single Whip Tax Reform in Europe.',
        isCorrect: false,
        critiqueHtml:
          'Factual distortion! Spain controlled Potosí, not Iwami Ginzan, and the Single Whip Reform was in Ming China, not Europe.',
      },
      {
        speaker: 'Sora',
        role: 'Cartographer',
        avatar: '🧭',
        statementHtml:
          'Because Tokugawa Japan traded through Tsushima and Satsuma, Source B proves Japan signed free-trade treaties with Britain in 1639.',
        isCorrect: false,
        critiqueHtml:
          'Anachronism & leap! Britain left Hirado in 1623 and did not sign a treaty with Japan until the 1850s.',
      },
    ],
    skill: 'cause_effect_confusion',
    reviewNodeId: 'jp_sakoku',
    shardsReward: 65,
  },
  {
    id: 'dlg_interwar_crisis',
    title: 'Seminar Debate: Interwar Order & Economic Blocs',
    jpTitle: [
      { text: '戦間期', ruby: 'せんかんき' },
      { text: 'の' },
      { text: '国際協調', ruby: 'こくさいきょうちょう' },
      { text: 'と' },
      { text: '世界恐慌', ruby: 'せかいきょうこう' },
    ],
    subject: 'rekishi_sogo',
    eraLabel: '1920–1936 CE',
    sources: [
      {
        label: 'Source A (Treaty Summary)',
        title: 'Washington Naval Conference (1921–1922)',
        contentHtml:
          'Established capital-ship tonnage ratios (US 5 : UK 5 : Japan 3), replaced the Anglo-Japanese Alliance with the Four-Power Treaty, and reaffirmed the Open Door in China via the Nine-Power Treaty.',
      },
      {
        label: 'Source B (Trade Chart Note)',
        title: 'Post-1929 Tariff & Bloc Shift',
        contentHtml:
          'Following the 1929 Wall Street Crash, Britain formed the Sterling Bloc (1932 Ottawa Conference) and the US raised tariffs, shrinking global trade by ~60% and collapsing Japanese raw silk exports to America.',
      },
    ],
    promptHtml:
      'Which student accurately combines Sources A and B to explain the shift from 1920s diplomacy to 1930s instability?',
    options: [
      {
        speaker: 'Kana',
        role: 'Diplomacy Track',
        avatar: '👩‍🏫',
        statementHtml:
          'Source A shows Japan participated in 1920s multilateral disarmament, but Source B reveals how the 1929 Depression and Western tariff blocs undercut export-dependent economies, strengthening arguments for regional self-sufficiency.',
        isCorrect: true,
        critiqueHtml:
          'Spot-on! Integrates 1920s international cooperation (協調外交 / Washington System, Source A) with the 1929 economic bloc shock (Source B) accurately.',
      },
      {
        speaker: 'Daiki',
        role: 'Econ Track',
        avatar: '📊',
        statementHtml:
          'Source A proves the Washington Conference caused the 1929 Wall Street Crash by banning Britain from trading with the United States.',
        isCorrect: false,
        critiqueHtml:
          'False causality! The Washington Conference concerned Pacific naval ratios and diplomacy, not a US–UK trade ban.',
      },
      {
        speaker: 'Yui',
        role: 'Timeline Club',
        avatar: '⏳',
        statementHtml:
          'Because Source B occurred in 1932, the Ottawa Conference must have happened before the 1921 Washington Conference.',
        isCorrect: false,
        critiqueHtml:
          'Chronology error! 1932 is eleven years after 1921.',
      },
      {
        speaker: 'Toma',
        role: 'Archive Lead',
        avatar: '📜',
        statementHtml:
          'Source B proves Japan’s raw silk exports boomed after 1929 because American tariffs made Japanese silk cheaper.',
        isCorrect: false,
        critiqueHtml:
          'Misread source! Source B explicitly states tariffs and the crash collapsed Japanese raw silk exports.',
      },
    ],
    skill: 'cause_effect_confusion',
    reviewNodeId: 'wd_interwar',
    shardsReward: 70,
  },
];

// ==================== 4. FACT VS. OPINION SORTER ====================

export interface FactOpinionCard {
  id: string;
  statementHtml: string;
  jpBadge: RubySegment[];
  category: 'fact' | 'opinion';
  rubricExplanation: string;
  eraTag: string;
}

export interface FactOpinionSet {
  id: string;
  title: string;
  subtitle: string;
  cards: FactOpinionCard[];
  shardsReward: number;
}

export const FACT_OPINION_SETS: FactOpinionSet[] = [
  {
    id: 'fo_set_modern',
    title: 'Set 1: Meiji Transformation & Global Imperialism',
    subtitle: 'Common Test Standard — Separate verifiable historical records (事実) from value judgments or historiographical bias (解釈・偏見).',
    shardsReward: 75,
    cards: [
      {
        id: 'fo_1',
        statementHtml: 'In 1854, the Tokugawa Shogunate signed the Treaty of Kanagawa, opening Shimoda and Hakodate to American vessels.',
        jpBadge: [{ text: '日米和親条約', ruby: 'にちべいわしんじょうやく' }],
        category: 'fact',
        rubricExplanation: 'Verifiable Fact (事実): Date, treaty name, signatories, and opened ports are directly documented in primary treaty records.',
        eraTag: '1854 CE',
      },
      {
        id: 'fo_2',
        statementHtml: 'Commodore Perry’s arrival made the collapse of Tokugawa governance completely inevitable and proved Edo culture was stagnant.',
        jpBadge: [{ text: '史観・評価', ruby: 'しかん・ひょうか' }],
        category: 'opinion',
        rubricExplanation: 'Interpretation / Bias (解釈): "Completely inevitable" and "stagnant" are evaluative judgments debated by historians (modern scholarship highlights Edo literacy & commerce).',
        eraTag: 'Historiography',
      },
      {
        id: 'fo_3',
        statementHtml: 'The 1873 Land Tax Reform (地租改正) changed agricultural taxes from rice yields to a 3% cash tax based on assessed land value.',
        jpBadge: [{ text: '地租改正', ruby: 'ちそかいせい' }],
        category: 'fact',
        rubricExplanation: 'Verifiable Fact (事実): The legal rate (3% of land value) and shift from payment-in-kind to cash are statutory facts.',
        eraTag: '1873 CE',
      },
      {
        id: 'fo_4',
        statementHtml: 'Western 19th-century cartoons claiming to bring "civilization" to Asia objectively reflected the true humanitarian motives of empire.',
        jpBadge: [{ text: '同時代の偏見', ruby: 'どうじだいのへんけん' }],
        category: 'opinion',
        rubricExplanation: 'Period Bias / Propaganda (偏見): "Civilizing mission" was an ideological justification used by imperial powers, not an objective fact.',
        eraTag: 'Period Bias',
      },
      {
        id: 'fo_5',
        statementHtml: 'In 1889, the Constitution of the Empire of Japan was promulgated, establishing a bicameral Imperial Diet that convened in 1890.',
        jpBadge: [{ text: '大日本帝国憲法', ruby: 'だいにっぽんていこくけんぽう' }],
        category: 'fact',
        rubricExplanation: 'Verifiable Fact (事実): The promulgation year (1889), bicameral structure, and first Diet session (1890) are established institutional facts.',
        eraTag: '1889 CE',
      },
      {
        id: 'fo_6',
        statementHtml: 'The Meiji Constitution was superior to all European constitutions because it avoided every form of political conflict.',
        jpBadge: [{ text: '価値判断', ruby: 'かちはんだん' }],
        category: 'opinion',
        rubricExplanation: 'Value Judgment (解釈): "Superior" is subjective, and fierce conflicts actually occurred between early cabinets (藩閥) and Diet parties (民党).',
        eraTag: 'Evaluation',
      },
    ],
  },
  {
    id: 'fo_set_premodern',
    title: 'Set 2: Classical & Medieval Eurasia',
    subtitle: 'Distinguish documented institutions from later romanticized narratives or Eurocentric/Sino-centric framing.',
    shardsReward: 75,
    cards: [
      {
        id: 'fo_7',
        statementHtml: 'In 794, Emperor Kanmu relocated the imperial capital from Nagaoka-kyō to Heian-kyō (modern Kyoto).',
        jpBadge: [{ text: '平安京遷都', ruby: 'へいあんきょうせんと' }],
        category: 'fact',
        rubricExplanation: 'Verifiable Fact (事実): Recorded directly in the Nihon Kiryaku and official court chronicles.',
        eraTag: '794 CE',
      },
      {
        id: 'fo_8',
        statementHtml: 'The Mongol Empire was purely a destructive force that contributed nothing to Eurasian cultural or commercial exchange.',
        jpBadge: [{ text: '一面的な評価', ruby: 'いちめんてきなひょうか' }],
        category: 'opinion',
        rubricExplanation: 'Biased Interpretation (偏見): While conquests were brutal, Pax Mongolica also enabled relay stations (駅伝制), Marco Polo, Ibn Battuta, and trans-Eurasian trade.',
        eraTag: 'Historiography',
      },
      {
        id: 'fo_9',
        statementHtml: 'The 1648 Peace of Westphalia concluded the Thirty Years’ War and recognized the territorial sovereignty of German princes.',
        jpBadge: [{ text: 'ウェストファリア条約', ruby: 'うぇすとふぁりあじょうやく' }],
        category: 'fact',
        rubricExplanation: 'Verifiable Fact (事実): The treaty date (1648) and legal provisions on territorial sovereignty (Landeshoheit) are primary treaty facts.',
        eraTag: '1648 CE',
      },
      {
        id: 'fo_10',
        statementHtml: 'Medieval European feudalism and Japanese bushi lord-vassal ties were identical in every legal and religious respect.',
        jpBadge: [{ text: '過度な一般化', ruby: 'かどないっぱんか' }],
        category: 'opinion',
        rubricExplanation: 'Overgeneralized Interpretation (解釈): Historians note key differences—European feudalism was explicitly legal-contractual (契約的), whereas Japanese bushi ties emphasized patriarchal/familial loyalty (家族的・主従的) and later evolved toward one-sided (片務的) subordination in the Edo period.',
        eraTag: 'Comparative Claim',
      },
    ],
  },
];

// ==================== 5. SATIRICAL CARTOON & PROPAGANDA ANALYZER ====================

export interface CartoonHotspot {
  id: string;
  xPct: number;
  yPct: number;
  label: string;
  question: string;
  options: string[];
  correctIndex: number;
  decodedMeaning: string;
}

export interface SatiricalCartoonCase {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  eraLabel: string;
  imagePath: string;
  captionHtml: string;
  hotspots: CartoonHotspot[];
  reviewNodeId: string;
  shardsReward: number;
}

export const SATIRICAL_CARTOON_CASES: SatiricalCartoonCase[] = [
  {
    id: 'cart_meiji_punch',
    title: 'Plate I: Meiji Modernization & Civilizing Satire (c. 1889)',
    jpTitle: [
      { text: '明治風刺画', ruby: 'めいじふうしが' },
      { text: '・' },
      { text: '文明開化', ruby: 'ぶんめいかいか' },
    ],
    eraLabel: 'Late 19th Century Japan',
    imagePath: 'assets/exam/cartoon_meiji_modernization.jpg',
    captionHtml:
      'Click the <b>4 glowing symbolic zones</b> in this Meiji-era lithograph caricature to decode how satirists portrayed rapid Westernization, constitutional politics, and trade.',
    reviewNodeId: 'jp_meiji',
    shardsReward: 85,
    hotspots: [
      {
        id: 'mp_ship',
        xPct: 16,
        yPct: 45,
        label: '1. Black Steamship at Harbor',
        question: 'What political reality does the smoking Western steamship at the harbor symbolize?',
        options: [
          'Western naval pressure & opening of Treaty Ports under Unequal Treaties',
          'Tokugawa expansion into South America',
          'Complete closure of Japanese ports to foreign trade',
        ],
        correctIndex: 0,
        decodedMeaning:
          'The iron steamship represents Western industrial-naval power ("Western Influence") that ended Sakoku and forced Japan into treaty-port trade.',
      },
      {
        id: 'mp_statesman',
        xPct: 38,
        yPct: 38,
        label: '2. Top-Hatted Statesman & Scroll',
        question: 'Why is the Japanese official dressed in a Victorian tailcoat holding the Meiji Constitution?',
        options: [
          'Satirizing Rokumeikan-era Westernization designed to prove Japan was a "civilized" constitutional state to revise Unequal Treaties',
          'Showing that British parliamentarians directly ruled Kyoto',
          'Mocking the abolition of all written laws in Japan',
        ],
        correctIndex: 0,
        decodedMeaning:
          'Adopting Western dress and constitutional law signaled diplomatic parity to Western powers to abolish extraterritoriality and restore tariff autonomy.',
      },
      {
        id: 'mp_merchant',
        xPct: 61,
        yPct: 62,
        label: '3. Kimono Merchant & Silk/Gold Scales',
        question: 'What economic tension is symbolized by weighing raw silk (生糸) and gold coins against a miniature locomotive?',
        options: [
          'Japan financed industrial imports (railways, machinery) largely through raw silk exports and gold/silver outflows',
          'Merchants refused to use coinage during the Meiji era',
          'Raw silk was banned from export in 1889',
        ],
        correctIndex: 0,
        decodedMeaning:
          'Raw silk was Meiji Japan’s #1 foreign-exchange earner, funding imported industrial technology while domestic artisans faced severe price and tax shifts.',
      },
      {
        id: 'mp_train',
        xPct: 84,
        yPct: 50,
        label: '4. "Progress" Locomotive & Telegraph',
        question: 'What state policy do the iron bridge, steam train, and telegraph lines represent?',
        options: [
          'Shokusan Kōgyō (殖産興業) — state-led infrastructure unifying national markets and military mobilization',
          'Returning to Sankin-kōtai foot travel along the Tōkaidō',
          'Abolishing communication between Tokyo and port cities',
        ],
        correctIndex: 0,
        decodedMeaning:
          'Railways (starting with Shinbashi–Yokohama in 1872) and telegraphs compressed space-time, binding the new nation-state economically and militarily.',
      },
    ],
  },
  {
    id: 'cart_imperial_pie',
    title: 'Plate II: 19th-Century Imperial Partition & Armed Peace',
    jpTitle: [
      { text: '帝国主義', ruby: 'ていこくしゅぎ' },
      { text: 'と' },
      { text: '列強', ruby: 'れっきょう' },
      { text: 'の' },
      { text: '世界分割', ruby: 'せかいぶんかつ' },
    ],
    eraLabel: '1880s–1890s Europe & East Asia',
    imagePath: 'assets/exam/cartoon_imperial_balance.jpg',
    captionHtml:
      'Inspect the <b>4 symbolic elements</b> in this European balance-of-power caricature to decode the visual rhetoric of 19th-century imperialism.',
    reviewNodeId: 'wd_unification',
    shardsReward: 85,
    hotspots: [
      {
        id: 'ip_knife',
        xPct: 18,
        yPct: 45,
        label: '1. Carving Knife & Globe Cake',
        question: 'What major late-19th-century geopolitical process is mocked by slicing a globe like a pastry?',
        options: [
          'European powers partitioning Africa and spheres of influence in Asia (e.g., Berlin Conference 1884–85)',
          'The breakup of the Roman Empire in 476 CE',
          'The creation of the European Union single market',
        ],
        correctIndex: 0,
        decodedMeaning:
          'The "cake/pie" motif was a classic 1890s caricature trope criticizing Great Powers carving colonized territories without consulting local populations.',
      },
      {
        id: 'ip_admiral',
        xPct: 40,
        yPct: 45,
        label: '2. Naval Admiral with Brass Dividers',
        question: 'Why does the naval officer measure the globe with drafting dividers?',
        options: [
          'Symbolizing sea-lane hegemony, coaling stations, and the naval arms race protecting overseas empires',
          'Mapping ancient Silk Road camel caravans',
          'Promoting immediate global naval disarmament',
        ],
        correctIndex: 0,
        decodedMeaning:
          'Control of maritime chokepoints (Suez, Singapore, Cape) and steam battleship fleets underpinned late-19th-century imperial rivalry.',
      },
      {
        id: 'ip_scales',
        xPct: 66,
        yPct: 48,
        label: '3. Tipping Scales: Cannon vs. Olive Branch',
        question: 'What does the cannon outweighing the olive branch signify about European diplomacy before 1914?',
        options: [
          '"Armed Peace" — alliance blocs and arms races destabilized peace treaties, foreshadowing World War I',
          'Total pacifism had eliminated European armies by 1890',
          'Agricultural exports were more valuable than steel',
        ],
        correctIndex: 0,
        decodedMeaning:
          'Despite peace conferences (Hague 1899), rival alliances (Triple Alliance vs. Triple Entente) and militarism tipped Europe toward total war.',
      },
      {
        id: 'ip_scholar',
        xPct: 88,
        yPct: 48,
        label: '4. Watching East Asian Scholar',
        question: 'Why does the cartoonist place an East Asian scholar holding a scroll and lantern on the periphery?',
        options: [
          'Depicting Qing China and East Asia observing foreign treaty encroachments while debating Self-Strengthening (洋務運動) reforms',
          'Showing that East Asia was presiding over the Berlin Conference',
          'Illustrating the invention of the printing press in 1450',
        ],
        correctIndex: 0,
        decodedMeaning:
          'Excluded from the Great Power table, East Asian reformers urgently studied Western diplomacy and technology to preserve sovereignty.',
      },
    ],
  },
];

// ==================== 6. DYNAMIC HISTORICAL MAP CHALLENGE ====================

export interface MapPinTarget {
  id: string;
  label: string;
  jpLabel: string;
  x: number; // SVG viewBox 0..560
  y: number; // SVG viewBox 0..320
  isTarget: boolean;
  hint: string;
  kind: 'capital' | 'port' | 'empire';
}

export interface MapZonePolygon {
  id: string;
  label: string;
  points: string;
  isTarget: boolean;
  fillHint: string;
}

export interface DynamicMapChallenge {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  centuryLabel: string;
  modeType: 'pinpoint' | 'shade_border';
  instructionsHtml: string;
  focusLat: number;
  focusLon: number;
  landmassPaths: string[];
  pins: MapPinTarget[];
  zones: MapZonePolygon[];
  explanationHtml: string;
  reviewNodeId: string;
  shardsReward: number;
}

export const DYNAMIC_MAP_CHALLENGES: DynamicMapChallenge[] = [
  {
    id: 'map_japan_ports',
    title: '1854–1859 Japan: Shifting Capitals & Treaty Ports',
    jpTitle: [
      { text: '開国', ruby: 'かいこく' },
      { text: 'と' },
      { text: '開港場', ruby: 'かいこうじょう' },
    ],
    centuryLabel: '19th Century (Bakumatsu)',
    modeType: 'pinpoint',
    instructionsHtml:
      'Click the <b>3 historical sites</b> on the archipelago map that served as: (1) the Tokugawa shogunal capital <b>Edo</b>, (2) the first 1854 Treaty of Kanagawa southern port <b>Shimoda</b>, and (3) the historic Dutch-trade port <b>Nagasaki</b>.',
    focusLat: 35.5,
    focusLon: 136.5,
    landmassPaths: [
      'M 365 42 L 425 28 L 452 56 L 418 92 L 372 86 Z', // Hokkaido
      'M 342 104 L 380 112 L 382 178 L 348 214 L 278 228 L 210 232 L 178 214 L 236 196 L 302 184 L 338 148 Z', // Honshu
      'M 224 242 L 268 238 L 260 264 L 218 262 Z', // Shikoku
      'M 142 238 L 182 236 L 186 286 L 148 296 L 130 266 Z', // Kyushu
    ],
    pins: [
      { id: 'pin_hakodate', label: 'Hakodate', jpLabel: '箱館', x: 382, y: 84, isTarget: false, hint: 'Northern 1854 port in Ezo (Hokkaido)', kind: 'port' },
      { id: 'pin_edo', label: 'Edo (Tokyo)', jpLabel: '江戸', x: 356, y: 192, isTarget: true, hint: 'Tokugawa Shogunate seat, renamed Tokyo in 1868', kind: 'capital' },
      { id: 'pin_shimoda', label: 'Shimoda', jpLabel: '下田', x: 336, y: 214, isTarget: true, hint: 'Izu Peninsula port opened in 1854 & site of first US Consulate', kind: 'port' },
      { id: 'pin_kyoto', label: 'Kyoto (Heian-kyō)', jpLabel: '京都', x: 274, y: 212, isTarget: false, hint: 'Imperial Court capital from 794 to 1868', kind: 'capital' },
      { id: 'pin_nagasaki', label: 'Nagasaki (Dejima)', jpLabel: '長崎', x: 146, y: 266, isTarget: true, hint: 'Exclusive Edo-era Dutch/Chinese port & 1859 Treaty Port', kind: 'port' },
      { id: 'pin_niigata', label: 'Niigata', jpLabel: '新潟', x: 332, y: 148, isTarget: false, hint: 'Sea of Japan port opened under the 1858 Treaty', kind: 'port' },
    ],
    zones: [],
    explanationHtml:
      'Edo anchored shogunal power, Shimoda (on the Izu Peninsula) and Hakodate were opened in 1854 by the Treaty of Kanagawa, and Nagasaki transitioned from Edo’s Dejima gateway to a major 1859 Ansei Treaty Port.',
    reviewNodeId: 'jp_perry',
    shardsReward: 75,
  },
  {
    id: 'map_mongol_borders',
    title: '13th–14th c. Eurasia: Shade the Mongol Empire Sphere',
    jpTitle: [
      { text: 'モンゴル帝国', ruby: 'もんごるていこく' },
      { text: 'の' },
      { text: '領域', ruby: 'りょういき' },
    ],
    centuryLabel: '13th–14th Century',
    modeType: 'shade_border',
    instructionsHtml:
      'Click to <b>shade the 3 regions</b> that belonged to the Mongol Empire & its Four Khanates (Yuan Dynasty, Ilkhanate, Golden Horde) around 1300 CE—leaving unconquered maritime/Western realms unshaded!',
    focusLat: 42,
    focusLon: 78,
    landmassPaths: [
      'M 34 86 L 146 66 L 236 74 L 352 60 L 472 78 L 498 158 L 444 236 L 354 252 L 266 232 L 188 214 L 116 196 L 44 166 Z',
      'M 505 148 L 534 156 L 520 202 L 494 196 Z', // Japan
    ],
    pins: [],
    zones: [
      { id: 'z_w_europe', label: 'Western Europe (France/England)', points: '42,92 128,84 134,158 48,162', isTarget: false, fillHint: 'Remained outside Mongol control' },
      { id: 'z_golden_horde', label: 'Kipchak / Golden Horde (Steppe & Rus)', points: '142,74 264,74 258,148 144,148', isTarget: true, fillHint: 'Batu Khan’s Golden Horde controlled Russian principalities' },
      { id: 'z_ilkhanate', label: 'Ilkhanate (Persia & Mesopotamia)', points: '176,154 282,154 274,224 184,212', isTarget: true, fillHint: 'Hulegu established the Ilkhanate after Baghdad (1258)' },
      { id: 'z_yuan', label: 'Yuan Dynasty (China & Mongolia)', points: '318,78 468,84 456,226 322,216', isTarget: true, fillHint: 'Kublai Khan ruled China, Mongolia, and Tibet from Dadu' },
      { id: 'z_japan', label: 'Kamakura Japan', points: '492,142 542,148 530,214 486,204', isTarget: false, fillHint: 'Repelled Mongol invasions in 1274 & 1281 (元寇)' },
    ],
    explanationHtml:
      'By 1300, the Mongol world-system united the Golden Horde, Ilkhanate, Chagatai Khanate, and Yuan China across overland Eurasia, while Western Europe and Kamakura Japan remained outside Mongol rule.',
    reviewNodeId: 'wd_mongol',
    shardsReward: 80,
  },
];

// ==================== 7. DATA & GRAPH DETECTIVE ====================

export interface GraphPoint {
  xLabel: string;
  value: number;
  isAnomaly?: boolean;
  anomalyId?: string;
}

export interface DataGraphCase {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  metricUnit: string;
  subject: CurriculumSubject;
  subtitle: string;
  points: GraphPoint[];
  targetAnomalyId: string;
  questionHtml: string;
  options: string[];
  correctIndex: number;
  explanationHtml: string;
  skill: CognitiveSkillTag;
  reviewNodeId: string;
  shardsReward: number;
}

export const DATA_GRAPH_CASES: DataGraphCase[] = [
  {
    id: 'grp_silk_export',
    title: 'Domestic Price & Raw Silk Surge Index (1855–1872)',
    jpTitle: [
      { text: '生糸', ruby: 'きいと' },
      { text: '輸出量', ruby: 'ゆしゅつりょう' },
      { text: 'と' },
      { text: '物価変動', ruby: 'ぶっかへんどう' },
    ],
    metricUnit: 'Domestic Price Index (1855 = 100)',
    subject: 'nihonshi_tankyu',
    subtitle: 'Step 1: Click the dramatic spike/anomaly on the chart. Step 2: Match it to the historical catalyst.',
    points: [
      { xLabel: '1855', value: 100 },
      { xLabel: '1857', value: 108 },
      { xLabel: '1859', value: 265, isAnomaly: true, anomalyId: 'anom_1859' },
      { xLabel: '1862', value: 390, isAnomaly: true, anomalyId: 'anom_1862' },
      { xLabel: '1866', value: 440 },
      { xLabel: '1872', value: 520 },
    ],
    targetAnomalyId: 'anom_1859',
    questionHtml:
      'What sudden 1859 historical event triggered the vertical jump in Japanese raw silk exports and severe domestic inflation (物価高騰)?',
    options: [
      'Opening of Yokohama, Nagasaki, and Hakodate under the Ansei Five-Power Commercial Treaties (安政五カ国条約)',
      'Outbreak of World War I cutting off European textiles',
      'Enactment of the Tokugawa Sakoku Edict restricting trade',
      'Completion of the Trans-Siberian Railway',
    ],
    correctIndex: 0,
    explanationHtml:
      'When Yokohama opened in July 1859, foreign demand for Japanese raw silk (especially as European silkworm disease struck France/Italy) caused massive export surges, domestic shortages, gold outflow, and samurai/peasant unrest.',
    skill: 'cause_effect_confusion',
    reviewNodeId: 'jp_perry',
    shardsReward: 70,
  },
  {
    id: 'grp_global_trade_1929',
    title: 'World Merchandise Trade Volume (1925–1935)',
    jpTitle: [
      { text: '世界貿易額', ruby: 'せかいぼうえきがく' },
      { text: 'の' },
      { text: '急減', ruby: 'きゅうげん' },
    ],
    metricUnit: 'Billion USD (Gold Basis)',
    subject: 'rekishi_sogo',
    subtitle: 'Step 1: Click the sharp downward collapse on the chart. Step 2: Identify the linked economic crisis.',
    points: [
      { xLabel: '1925', value: 62 },
      { xLabel: '1927', value: 65 },
      { xLabel: '1929', value: 68 },
      { xLabel: '1931', value: 39, isAnomaly: true, anomalyId: 'anom_1931' },
      { xLabel: '1933', value: 24, isAnomaly: true, anomalyId: 'anom_1933' },
      { xLabel: '1935', value: 25 },
    ],
    targetAnomalyId: 'anom_1931',
    questionHtml:
      'What combined shock caused world trade volume to plummet by nearly two-thirds between 1929 and 1933?',
    options: [
      'The 1929 Great Depression compounded by protective tariffs (Smoot-Hawley) and rival imperial currency blocs',
      'The Industrial Revolution in 18th-century Britain',
      'The 1973 Oil Shock triggered by OPEC',
      'The Meiji Land Tax Reform of 1873',
    ],
    correctIndex: 0,
    explanationHtml:
      'After the 1929 Wall Street Crash, nations abandoned the gold standard and erected tariff walls (bloc economies), triggering a deflationary spiral that devastated global trade and fueled political extremism.',
    skill: 'chronology_error',
    reviewNodeId: 'wd_interwar',
    shardsReward: 70,
  },
  {
    id: 'grp_europe_pop_1348',
    title: 'Medieval European Population Estimate (1250–1500)',
    jpTitle: [
      { text: '中世ヨーロッパ', ruby: 'ちゅうせいよーろっぱ' },
      { text: '人口推移', ruby: 'じんこうすいい' },
    ],
    metricUnit: 'Millions of People',
    subject: 'sekaishi_tankyu',
    subtitle: 'Step 1: Click the catastrophic demographic plunge on the graph. Step 2: Match the historical event.',
    points: [
      { xLabel: '1250', value: 64 },
      { xLabel: '1300', value: 73 },
      { xLabel: '1340', value: 75 },
      { xLabel: '1355', value: 49, isAnomaly: true, anomalyId: 'anom_1355' },
      { xLabel: '1400', value: 45 },
      { xLabel: '1500', value: 62 },
    ],
    targetAnomalyId: 'anom_1355',
    questionHtml:
      'Which 14th-century Eurasian catastrophe caused this ~35% population drop and accelerated the decline of European serfdom (農奴制)?',
    options: [
      'The Black Death (ペスト大流行), spread along Pax Mongolica trade routes from 1347 onward',
      'The Thirty Years’ War (1618–1648)',
      'The Discovery of the Americas by Columbus in 1492',
      'The Fall of the Western Roman Empire in 476',
    ],
    correctIndex: 0,
    explanationHtml:
      'The Black Death (plague) killed roughly one-third of Europe’s population, creating a severe labor shortage that gave surviving peasants leverage to demand wages and commute serfdom.',
    skill: 'chronology_error',
    reviewNodeId: 'wd_mongol',
    shardsReward: 70,
  },
];

// ==================== 8. DIPLOMATIC TREATY CLAUSE RECONSTRUCTION (+ 3D GLOBE) ====================

export interface TreatyBlank {
  id: string;
  label: string;
  options: string[];
  correctOption: string;
}

export interface TreatyGlobeSpec {
  focusLat: number;
  focusLon: number;
  focusDist: number;
  beacons: Array<{ lat: number; lon: number; colorHex: number; size?: number }>;
  arcs: Array<{ latA: number; lonA: number; latB: number; lonB: number; colorHex: number }>;
  consequenceSummaryHtml: string;
}

export interface TreatyCase {
  id: string;
  title: string;
  jpTitle: RubySegment[];
  year: number;
  yearLabel: string;
  signatories: string;
  clauseParts: Array<string | { blankId: string }>;
  blanks: TreatyBlank[];
  globePreviewBefore: TreatyGlobeSpec;
  globeConsequenceAfter: TreatyGlobeSpec;
  reviewNodeId: string;
  shardsReward: number;
}

export const TREATY_CASES: TreatyCase[] = [
  {
    id: 'tr_nerchinsk',
    title: 'Treaty of Nerchinsk (1689)',
    jpTitle: [
      { text: 'ネルチンスク条約', ruby: 'ねるちんすくじょうやく' },
    ],
    year: 1689,
    yearLabel: '1689 CE',
    signatories: 'Qing Empire (Kangxi) ↔ Tsardom of Russia (Peter I)',
    clauseParts: [
      'Article I: The northern border between the Qing Empire and Russia shall be demarcated along the ',
      { blankId: 'b_border' },
      ' and the Argun River, halting Russian expansion into the Amur basin. Article II: Diplomatic negotiations were conducted on ',
      { blankId: 'b_status' },
      ' terms (with Jesuit interpreters using Latin), marking China’s first modern international boundary treaty.',
    ],
    blanks: [
      {
        id: 'b_border',
        label: 'Northern Border Landmark',
        options: ['Stanovoy Mountains (外興安嶺)', 'Himalaya Mountains', 'Ural Mountains'],
        correctOption: 'Stanovoy Mountains (外興安嶺)',
      },
      {
        id: 'b_status',
        label: 'Diplomatic Principle',
        options: ['equal sovereign (対等)', 'tributary vassal', 'extraterritorial unequal'],
        correctOption: 'equal sovereign (対等)',
      },
    ],
    globePreviewBefore: {
      focusLat: 52,
      focusLon: 118,
      focusDist: 5.4,
      beacons: [
        { lat: 51.9, lon: 116.6, colorHex: 0xd4af37 },
      ],
      arcs: [],
      consequenceSummaryHtml: 'Fill in the missing treaty clauses to project the 1689 Siberian–Manchurian border onto the 3D Globe.',
    },
    globeConsequenceAfter: {
      focusLat: 52,
      focusLon: 118,
      focusDist: 5.1,
      beacons: [
        { lat: 51.9, lon: 116.6, colorHex: 0x2ce69b, size: 0.09 }, // Nerchinsk
        { lat: 39.9, lon: 116.4, colorHex: 0xf3e5ab, size: 0.085 }, // Beijing
        { lat: 55.7, lon: 37.6, colorHex: 0x00f0ff, size: 0.085 }, // Moscow
        { lat: 55.8, lon: 132.0, colorHex: 0x2ce69b, size: 0.08 }, // Stanovoy Range
      ],
      arcs: [
        { latA: 51.9, lonA: 116.6, latB: 55.8, lonB: 132.0, colorHex: 0x2ce69b },
        { latA: 39.9, lonA: 116.4, latB: 51.9, lonB: 116.6, colorHex: 0xf3e5ab },
        { latA: 55.7, lonA: 37.6, latB: 51.9, lonB: 116.6, colorHex: 0x00f0ff },
      ],
      consequenceSummaryHtml:
        '<b>3D Globe Updated:</b> The glowing emerald arc marks the Stanovoy–Argun frontier! Qing China secured Manchuria for 169 years until the 1858 Treaty of Aigun.',
    },
    reviewNodeId: 'jp_sakoku',
    shardsReward: 80,
  },
  {
    id: 'tr_kanagawa',
    title: 'Treaty of Kanagawa (1854)',
    jpTitle: [
      { text: '日米和親条約', ruby: 'にちべいわしんじょうやく' },
    ],
    year: 1854,
    yearLabel: '1854 CE',
    signatories: 'Tokugawa Shogunate ↔ United States (Commodore Perry)',
    clauseParts: [
      'Article II: The ports of ',
      { blankId: 'b_ports' },
      ' shall be opened (Shimoda immediately, Hakodate one year later) to American vessels for wood, water, coal, and shelter. Article IX: Japan grants the United States a unilateral ',
      { blankId: 'b_mfn' },
      ', automatically extending any future privileges granted to other nations.',
    ],
    blanks: [
      {
        id: 'b_ports',
        label: 'Opened Treaty Ports',
        options: ['Shimoda & Hakodate (下田・箱館)', 'Osaka & Kyoto', 'Yokohama & Kobe'],
        correctOption: 'Shimoda & Hakodate (下田・箱館)',
      },
      {
        id: 'b_mfn',
        label: 'Key Diplomatic Clause',
        options: ['Most-Favored-Nation clause (片務的最恵国待遇)', 'Tariff autonomy guarantee', 'Mutual defense alliance'],
        correctOption: 'Most-Favored-Nation clause (片務的最恵国待遇)',
      },
    ],
    globePreviewBefore: {
      focusLat: 36,
      focusLon: 145,
      focusDist: 5.5,
      beacons: [{ lat: 35.4, lon: 139.6, colorHex: 0xd4af37 }],
      arcs: [],
      consequenceSummaryHtml: 'Reconstruct the 1854 clauses to visualize the Pacific fleet arc and Japan’s first opened ports on the 3D Globe.',
    },
    globeConsequenceAfter: {
      focusLat: 36,
      focusLon: 150,
      focusDist: 5.2,
      beacons: [
        { lat: 34.68, lon: 138.94, colorHex: 0x00f0ff, size: 0.09 }, // Shimoda
        { lat: 41.76, lon: 140.72, colorHex: 0x00f0ff, size: 0.09 }, // Hakodate
        { lat: 35.68, lon: 139.76, colorHex: 0xf3e5ab, size: 0.085 }, // Edo
        { lat: 37.77, lon: -122.41, colorHex: 0xff9f1c, size: 0.085 }, // San Francisco
      ],
      arcs: [
        { latA: 37.77, lonA: -122.41, latB: 34.68, lonB: 138.94, colorHex: 0x00f0ff },
        { latA: 34.68, lonA: 138.94, latB: 41.76, lonB: 140.72, colorHex: 0xf3e5ab },
      ],
      consequenceSummaryHtml:
        '<b>3D Globe Updated:</b> Trans-Pacific steamship lanes now connect San Francisco to Shimoda & Hakodate—ending 200+ years of Sakoku and paving the way for the 1858 Commercial Treaty.',
    },
    reviewNodeId: 'jp_perry',
    shardsReward: 80,
  },
  {
    id: 'tr_versailles',
    title: 'Treaty of Versailles (1919)',
    jpTitle: [
      { text: 'ヴェルサイユ' },
      { text: '条約', ruby: 'じょうやく' },
    ],
    year: 1919,
    yearLabel: '1919 CE',
    signatories: 'Allied & Associated Powers (incl. Japan) ↔ Germany',
    clauseParts: [
      'Part III: Germany shall return ',
      { blankId: 'b_alsace' },
      ' to France and permanently demilitarize the Rhineland. Part IV: Germany renounces all overseas colonies; German concessions in Shandong and Pacific islands north of the equator are transferred to ',
      { blankId: 'b_pacific' },
      '.',
    ],
    blanks: [
      {
        id: 'b_alsace',
        label: 'European Border Territory',
        options: ['Alsace-Lorraine (アルザス・ロレーヌ)', 'Crimea', 'Sudetenland'],
        correctOption: 'Alsace-Lorraine (アルザス・ロレーヌ)',
      },
      {
        id: 'b_pacific',
        label: 'East Asian & Pacific Outcome',
        options: ['Japan (League of Nations Mandate & Shandong transfer)', 'Ottoman Empire', 'Imperial Russia'],
        correctOption: 'Japan (League of Nations Mandate & Shandong transfer)',
      },
    ],
    globePreviewBefore: {
      focusLat: 48,
      focusLon: 10,
      focusDist: 5.5,
      beacons: [{ lat: 48.8, lon: 2.1, colorHex: 0xd4af37 }],
      arcs: [],
      consequenceSummaryHtml: 'Complete the 1919 clauses to display the European & Pacific territorial transfers on the 3D Globe.',
    },
    globeConsequenceAfter: {
      focusLat: 42,
      focusLon: 65,
      focusDist: 6.2,
      beacons: [
        { lat: 48.8, lon: 2.1, colorHex: 0xf3e5ab, size: 0.09 }, // Versailles
        { lat: 48.6, lon: 7.7, colorHex: 0x00f0ff, size: 0.085 }, // Alsace-Lorraine
        { lat: 36.0, lon: 120.3, colorHex: 0xff4d6d, size: 0.085 }, // Shandong (Qingdao)
        { lat: 15.2, lon: 145.7, colorHex: 0x2ce69b, size: 0.085 }, // South Seas Mandate
      ],
      arcs: [
        { latA: 48.8, lonA: 2.1, latB: 48.6, lonB: 7.7, colorHex: 0x00f0ff },
        { latA: 48.8, lonA: 2.1, latB: 36.0, lonB: 120.3, colorHex: 0xff4d6d },
        { latA: 35.68, lonA: 139.76, latB: 15.2, lonB: 145.7, colorHex: 0x2ce69b },
      ],
      consequenceSummaryHtml:
        '<b>3D Globe Updated:</b> Alsace-Lorraine returned to France, while Shandong’s transfer sparked China’s May Fourth Movement (五・四運動) and Japan gained the South Seas Mandate.',
    },
    reviewNodeId: 'wd_interwar',
    shardsReward: 85,
  },
];

// ==================== 9. TIMED MOCK EXAM SIMULATOR (COMMON TEST FORMAT) ====================

export interface MockExamItem {
  id: string;
  sectionTag: string;
  subject: CurriculumSubject;
  sourceBoxTitle?: string;
  sourceBoxHtml?: string;
  promptHtml: string;
  options: string[];
  correctIndex: number;
  explanationHtml: string;
  skill: CognitiveSkillTag;
  reviewNodeId: string;
  reviewSubMode: ExamSubMode;
}

export const MOCK_EXAM_QUESTIONS: MockExamItem[] = [
  {
    id: 'mock_q1',
    sectionTag: '第1問 • 歴史総合 (Modern Global Connections)',
    subject: 'rekishi_sogo',
    sourceBoxTitle: 'Multi-Source Brief: 1850s Silver & Silk',
    sourceBoxHtml:
      '<b>Source I:</b> Treaty of Kanagawa (1854) opened Shimoda & Hakodate. <b>Source II:</b> Ansei Commercial Treaties (1858) lacked tariff autonomy and granted extraterritoriality.',
    promptHtml:
      'Which consequence directly linked the 1858 Unequal Treaties to domestic politics in late-Edo Japan?',
    options: [
      'A surge in raw silk exports and gold-silver exchange arbitrage triggered steep domestic inflation, fueling Sonnō Jōi (尊王攘夷) unrest',
      'Japan immediately gained tariff protection that doubled Shogunate customs revenue',
      'The Shogunate abolished all feudal domains (廃藩置県) in 1859',
      'Western powers recognized Edo as an equal member of the Concert of Europe',
    ],
    correctIndex: 0,
    explanationHtml:
      'Japan’s 1:5 gold-to-silver ratio vs. the global 1:15 ratio caused massive gold outflow and inflation after 1859, destabilizing Tokugawa authority.',
    skill: 'cause_effect_confusion',
    reviewNodeId: 'jp_perry',
    reviewSubMode: 'graph',
  },
  {
    id: 'mock_q2',
    sectionTag: '第2問 • 日本史探究 (Chronological Order)',
    subject: 'nihonshi_tankyu',
    promptHtml:
      'Arrange the following Meiji-era milestones in correct chronological order from earliest to latest:<br><b>I.</b> Promulgation of the Meiji Constitution &nbsp; <b>II.</b> Charter Oath of Five Articles &nbsp; <b>III.</b> Land Tax Reform (地租改正)',
    options: ['II → III → I', 'I → II → III', 'III → II → I', 'II → I → III'],
    correctIndex: 0,
    explanationHtml:
      'Charter Oath (1868) → Land Tax Reform (1873) → Meiji Constitution (1889). Knowing anchor years prevents Common Test chronology traps!',
    skill: 'chronology_error',
    reviewNodeId: 'jp_meiji',
    reviewSubMode: 'source',
  },
  {
    id: 'mock_q3',
    sectionTag: '第3問 • 世界史探究 (Historical Geography)',
    subject: 'sekaishi_tankyu',
    sourceBoxTitle: 'Map Reference: 17th c. Eurasian Treaties',
    sourceBoxHtml:
      'Two landmark 17th-century treaties stabilized borders at opposite ends of Eurasia: one in Germany (1648) and one along the Amur/Stanovoy frontier (1689).',
    promptHtml:
      'Which pairing correctly matches the 1689 Eurasian border treaty with its geographical demarcation?',
    options: [
      'Treaty of Nerchinsk — Stanovoy Mountains & Argun River between Qing China and Russia',
      'Treaty of Westphalia — Rhine River between Ming China and Portugal',
      'Treaty of Nanking — Yangtze River between Qing China and Russia',
      'Treaty of Portsmouth — Ural Mountains between Japan and Russia',
    ],
    correctIndex: 0,
    explanationHtml:
      'The 1689 Treaty of Nerchinsk fixed the Qing–Russian frontier along the Stanovoy Mountains (外興安嶺) and Argun River.',
    skill: 'map_misread',
    reviewNodeId: 'wd_westphalia',
    reviewSubMode: 'treaty',
  },
  {
    id: 'mock_q4',
    sectionTag: '第4問 • 歴史総合 (Primary Source & Bias)',
    subject: 'rekishi_sogo',
    sourceBoxTitle: 'Source Evaluation Rubric',
    sourceBoxHtml:
      'A 19th-century European newspaper print shows crowned diplomats slicing a globe cake while cannons outweigh an olive branch.',
    promptHtml:
      'When analyzing this satirical cartoon as a historical source in a Common Test essay, which statement is most methodologically sound?',
    options: [
      'It is primary evidence of contemporary anxieties about imperial partition and "armed peace," not an objective statistical record',
      'It proves European powers peacefully shared all colonies with East Asian states',
      'It is a verifiable census of European artillery stockpiles',
      'It demonstrates that caricatures cannot be used as historical sources',
    ],
    correctIndex: 0,
    explanationHtml:
      'Satirical cartoons reveal period perceptions, public critique, and political propaganda—a core Common Test primary-source competency.',
    skill: 'textbook_detail_gap',
    reviewNodeId: 'wd_unification',
    reviewSubMode: 'cartoon',
  },
  {
    id: 'mock_q5',
    sectionTag: '第5問 • 日本史探究 (Classical Source)',
    subject: 'nihonshi_tankyu',
    sourceBoxTitle: 'Kanbun Excerpt: 魏志倭人伝',
    sourceBoxHtml:
      '「制詔親魏倭王卑弥呼、今以汝為親魏倭王、仮金印紫綬。」',
    promptHtml:
      'What does this Kanbun decree from the Wei Dynasty reveal about 3rd-century Yamatai’s foreign relations?',
    options: [
      'Himiko engaged in the East Asian tributary investiture system (冊封体制) to bolster domestic legitimacy through Wei’s title and bronze mirrors',
      'Yamatai conquered Luoyang and forced Wei to pay annual rice tribute',
      'Himiko abolished all diplomatic contact with mainland Asia',
      'Wei established a permanent ritsuryō governor-general in Kyoto',
    ],
    correctIndex: 0,
    explanationHtml:
      'Receiving the title 親魏倭王 and bronze mirrors from Wei exemplifies the tributary investiture framework of ancient East Asia.',
    skill: 'textbook_detail_gap',
    reviewNodeId: 'jp_himiko',
    reviewSubMode: 'source',
  },
  {
    id: 'mock_q6',
    sectionTag: '第6問 • 世界史探究 (Data & Demographics)',
    subject: 'sekaishi_tankyu',
    sourceBoxTitle: 'Demographic Anomaly: 1340 → 1355',
    sourceBoxHtml:
      'European population fell from ~75 million (1340) to ~49 million (1355), followed by rising urban wages and Western European peasant revolts (Jacquerie, Wat Tyler).',
    promptHtml:
      'Which causal chain best explains how this 14th-century demographic shock reshaped European society?',
    options: [
      'Black Death mortality created acute labor shortages, empowering peasants to demand wage labor and accelerating the breakdown of serfdom',
      'Population growth forced kings to abolish all manorial estates',
      'The 1929 Great Depression caused medieval wheat prices to collapse',
      'Mongol naval blockades prevented England from importing coal',
    ],
    correctIndex: 0,
    explanationHtml:
      'Severe labor scarcity after the Black Death strengthened peasants’ bargaining power, turning feudal dues into money rents (貨幣地代) and weakening serfdom.',
    skill: 'cause_effect_confusion',
    reviewNodeId: 'wd_mongol',
    reviewSubMode: 'graph',
  },
  {
    id: 'mock_q7',
    sectionTag: '第7問 • 歴史総合 (Interwar Map & Diplomacy)',
    subject: 'rekishi_sogo',
    promptHtml:
      'Which territorial transfer decided at the 1919 Paris Peace Conference (formalized in the Treaty of Versailles) directly ignited China’s May Fourth Movement (五・四運動)?',
    options: [
      'Transferring former German concessions in Shandong (山東省) to Japan rather than returning them directly to China',
      'Ceding Hokkaido to the Soviet Union',
      'Returning Alsace-Lorraine to Germany',
      'Granting the Philippines independence from Britain',
    ],
    correctIndex: 0,
    explanationHtml:
      'Chinese students protested on May 4, 1919 after the Paris Peace Conference awarded Germany’s former Shandong rights to Japan.',
    skill: 'map_misread',
    reviewNodeId: 'wd_interwar',
    reviewSubMode: 'treaty',
  },
  {
    id: 'mock_q8',
    sectionTag: '第8問 • 歴史総合 (Chronology & Synthesis)',
    subject: 'rekishi_sogo',
    promptHtml:
      'Which sequence correctly orders three turning points of the 20th-century interwar crisis?',
    options: [
      'Treaty of Versailles (1919) → Washington Naval Conference (1921) → Wall Street Crash (1929)',
      'Wall Street Crash (1929) → Treaty of Versailles (1919) → Washington Naval Conference (1921)',
      'Washington Naval Conference (1921) → Treaty of Versailles (1919) → Wall Street Crash (1929)',
      'Treaty of Versailles (1919) → Wall Street Crash (1929) → Washington Naval Conference (1921)',
    ],
    correctIndex: 0,
    explanationHtml:
      'Post-WWI settlement (1919 Versailles) → Pacific naval order (1921–22 Washington) → Global economic collapse (1929 Crash).',
    skill: 'chronology_error',
    reviewNodeId: 'wd_interwar',
    reviewSubMode: 'dialogue',
  },
];

// ==================== 10. POST-EXAM AUTOPSY SKILL DEFINITIONS ====================

export interface CognitiveSkillMeta {
  id: CognitiveSkillTag;
  label: string;
  jpLabel: RubySegment[];
  color: string;
  icon: string;
  prescription: string;
  recommendedSubMode: ExamSubMode;
}

export const COGNITIVE_SKILL_META: CognitiveSkillMeta[] = [
  {
    id: 'chronology_error',
    label: 'Chronology Error',
    jpLabel: [
      { text: '年代', ruby: 'ねんだい' },
      { text: '・' },
      { text: '時期', ruby: 'じき' },
      { text: 'の' },
      { text: '誤認', ruby: 'ごにん' },
    ],
    color: '#00f0ff',
    icon: '⏳',
    prescription: 'Drill anchor dates in Data & Graph Detective and Memory Forge Decade Radar.',
    recommendedSubMode: 'graph',
  },
  {
    id: 'map_misread',
    label: 'Map Misread',
    jpLabel: [
      { text: '地図', ruby: 'ちず' },
      { text: '・' },
      { text: '空間把握', ruby: 'くうかんはあく' },
      { text: 'の' },
      { text: '誤読', ruby: 'ごどく' },
    ],
    color: '#2ce69b',
    icon: '🗺',
    prescription: 'Practice treaty port locations & empire frontiers in Dynamic Map and Treaty Clauses.',
    recommendedSubMode: 'map',
  },
  {
    id: 'cause_effect_confusion',
    label: 'Cause-Effect Confusion',
    jpLabel: [
      { text: '因果関係', ruby: 'いんがかんけい' },
      { text: 'の' },
      { text: '混同', ruby: 'こんどう' },
    ],
    color: '#f3e5ab',
    icon: '⛓',
    prescription: 'Train multi-source synthesis in Dialogue Puzzles and Causality Lab.',
    recommendedSubMode: 'dialogue',
  },
  {
    id: 'textbook_detail_gap',
    label: 'Textbook Detail Gap',
    jpLabel: [
      { text: '教科書', ruby: 'きょうかしょ' },
      { text: '基本事項', ruby: 'きほんじこう' },
      { text: 'の' },
      { text: '不足', ruby: 'ふそく' },
    ],
    color: '#ff4d6d',
    icon: '📖',
    prescription: 'Review primary-source keywords in Primary Source Decoder & Fact vs. Opinion Sorter.',
    recommendedSubMode: 'source',
  },
];
