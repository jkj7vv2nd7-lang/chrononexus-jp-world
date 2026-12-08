import { ThemeTag } from '../types';

export type GuardrailTag = 'verified' | 'speculative';

// ==================== 1. HISTORICAL ROUNDTABLE ====================

export interface RoundtableFigure {
  id: string;
  name: string;
  jpName: string;
  title: string;
  region: 'Japan' | 'World';
  years: string;
  sigil: string;
  accentColor: string;
  bio: string;
}

export interface RoundtableExchange {
  topicId: 'religion' | 'trade' | 'governance' | 'military' | 'whatif';
  topicLabel: string;
  keywords: string[];
  guardrail: GuardrailTag;
  textbookRef: string;
  guardrailNote: string;
  figureALine: string;
  figureBLine: string;
  synthesisNote: string;
}

export interface RoundtablePair {
  id: string;
  eraId: string;
  eraLabel: string;
  title: string;
  subtitle: string;
  figureA: RoundtableFigure;
  figureB: RoundtableFigure;
  openingContext: string;
  exchanges: RoundtableExchange[];
}

export const ROUNDTABLE_PAIRS: RoundtablePair[] = [
  {
    id: 'nobunaga_elizabeth',
    eraId: 'feudal',
    eraLabel: 'Late 16th Century (c. 1560–1588)',
    title: 'Oda Nobunaga × Queen Elizabeth I',
    subtitle: 'Gunpowder, Maritime Trade & Religious Realpolitik',
    figureA: {
      id: 'nobunaga',
      name: 'Oda Nobunaga',
      jpName: '織田信長',
      title: 'Unifier of Sengoku Japan',
      region: 'Japan',
      years: '1534–1582',
      sigil: '⚔️',
      accentColor: '#D4AF37',
      bio: 'Broke feudal guild monopolies via Rakuichi-Rakuza and deployed massed matchlock volleys at Nagashino (1575).',
    },
    figureB: {
      id: 'elizabeth1',
      name: 'Queen Elizabeth I',
      jpName: 'エリザベス1世',
      title: 'Queen of England & Ireland',
      region: 'World',
      years: '1533–1603',
      sigil: '👑',
      accentColor: '#00F0FF',
      bio: 'Consolidated the Anglican Settlement (Act of Supremacy 1559), chartered privateers, and defeated the Spanish Armada (1588).',
    },
    openingContext:
      'Both rulers consolidated centralized states in the late 1500s amid Iberian maritime expansion, religious conflict, and gunpowder warfare.',
    exchanges: [
      {
        topicId: 'religion',
        topicLabel: 'Religion',
        keywords: ['religion', 'church', 'christian', 'buddh', 'jesuit', 'anglican', 'catholic', '宗教', 'キリスト', '仏教', '比叡山'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 日本史探究 / 世界史探究 (Act of Supremacy 1559 & Destruction of Enryaku-ji 1571)',
        guardrailNote: 'Grounded in established textbook historiography on state subordination of religious institutions.',
        figureALine:
          'Armed monasteries like Enryaku-ji on Mount Hiei and the Ikkō-ikki challenged secular authority, so I crushed their military power while welcoming Jesuit missionaries to counterbalance Buddhist sects and access Nanban trade.',
        figureBLine:
          'I too refused to let Rome dictate my realm’s sovereignty. Through the 1559 Act of Supremacy and Act of Uniformity, I established the Church of England as a via media—securing royal supremacy without tearing England apart in endless civil war.',
        synthesisNote:
          'Both rulers subordinated autonomous religious powers to central political authority, though Elizabeth institutionalized a state church while Nobunaga pragmatically played rival sects against each other.',
      },
      {
        topicId: 'trade',
        topicLabel: 'Trade',
        keywords: ['trade', 'economy', 'merchant', 'silver', 'rakuichi', 'guild', 'nanban', '貿易', '経済', '楽市', '南蛮', '銀'],
        guardrail: 'verified',
        textbookRef: 'MEXT 歴史総合 (Nanban Trade, Rakuichi-Rakuza & Tudor Mercantilism)',
        guardrailNote: 'Verified textbook consensus on 16th-century commercial centralization.',
        figureALine:
          'Old za monopolies strangled commerce! By proclaiming Rakuichi-Rakuza (楽市・楽座) at Azuchi and abolishing toll barriers (sekisho), I drew merchants and silver directly into my castle towns and bought Portuguese silk and firearms.',
        figureBLine:
          'In England, we nurtured domestic wool exports, founded the Royal Exchange, and backed maritime ventures—eventually chartering the East India Company in 1600—to break the Spanish-Portuguese monopoly over Atlantic and Asian bullion.',
        synthesisNote:
          'Both states dismantled local commercial bottlenecks to mobilize merchant capital, linking domestic markets to the 16th-century global silver network.',
      },
      {
        topicId: 'governance',
        topicLabel: 'Governance',
        keywords: ['govern', 'law', 'state', 'castle', 'parliament', 'central', 'unif', '政治', '統治', '天下布武', '絶対王政'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 日本史探究 (Tenka Fubu & Tudor Absolutism)',
        guardrailNote: 'Verified textbook framework comparing Sengoku unification with European early-modern state formation.',
        figureALine:
          'Under my seal Tenka Fubu (天下布武), I ousted the powerless Ashikaga shogun in 1573 and promoted retainers by merit rather than pedigree—even a foot soldier’s son like Hashiba Hideyoshi.',
        figureBLine:
          'Unlike continental monarchs who ignored assemblies, I ruled alongside Parliament and a loyal Privy Council, cultivating the gentry as Justices of the Peace so Tudor governance reached every shire.',
        synthesisNote:
          'Both transitioned away from fragmented medieval lordship toward centralized early-modern administration.',
      },
      {
        topicId: 'military',
        topicLabel: 'Military/Tech',
        keywords: ['military', 'war', 'gun', 'firearm', 'armada', 'nagashino', 'navy', 'ship', '軍事', '鉄砲', '長篠', '無敵艦隊'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 詳説日本史 & 詳説世界史 (Battle of Nagashino 1575 & Spanish Armada 1588)',
        guardrailNote: 'Verified textbook accounts of gunpowder-era tactical innovation.',
        figureALine:
          'At Nagashino in 1575, wooden palisades and organized matchlock gunners shattered the Takeda cavalry—proving that industrial-scale production of Tanegashima firearms (鉄砲) outmatched traditional mounted warriors.',
        figureBLine:
          'And in 1588, my nimble English warships with long-range culverin cannons outmaneuvered Philip II’s Spanish Armada in the English Channel, shifting naval warfare from boarding actions to gunnery.',
        synthesisNote:
          'Both Nagashino (1575) and the Armada (1588) represent textbook milestones of the 16th-century Military Revolution.',
      },
      {
        topicId: 'whatif',
        topicLabel: 'What-If: Direct Alliance?',
        keywords: ['what if', 'if', 'imagine', 'suppose', 'had not', 'alliance', 'survived', 'honnoji', 'もし', '仮に', '本能寺'],
        guardrail: 'speculative',
        textbookRef: 'Historiographical Guardrail: Counterfactual Scenario (Non-Historical)',
        guardrailNote: 'SPECULATIVE WHAT-IF: Nobunaga died at Honnō-ji (1582) before England reached Japan (William Adams arrived in 1600 under Tokugawa Ieyasu).',
        figureALine:
          '[Speculative] Had I survived Honnō-ji and met English envoys, I would have eagerly traded Japanese silver for Protestant English ships and artillery—bypassing Iberian Catholic missionaries entirely!',
        figureBLine:
          '[Speculative] A direct Anglo-Japanese maritime pact in the 1580s would have flanked Philip II’s Iberian Union across both oceans—though historically, my subjects only reached Japan in 1600 via the Dutch ship Liefde.',
        synthesisNote:
          'Textbook Fact Check: Formal Anglo-Japanese contact actually began under Tokugawa Ieyasu and King James I (Hirado English Factory, 1613).',
      },
    ],
  },
  {
    id: 'fukuzawa_marx',
    eraId: 'modern',
    eraLabel: 'Mid-19th Century (c. 1860–1883)',
    title: 'Fukuzawa Yukichi × Karl Marx',
    subtitle: 'Industrial Capitalism, Civilization & Nation-States',
    figureA: {
      id: 'fukuzawa',
      name: 'Fukuzawa Yukichi',
      jpName: '福沢諭吉',
      title: 'Meiji Enlightenment Thinker & Founder of Keiō',
      region: 'Japan',
      years: '1835–1901',
      sigil: '📖',
      accentColor: '#D4AF37',
      bio: 'Author of An Encouragement of Learning (学問のすゝめ) and member of the Meirokusha enlightenment society.',
    },
    figureB: {
      id: 'marx',
      name: 'Karl Marx',
      jpName: 'カール・マルクス',
      title: 'Philosopher & Critic of Political Economy',
      region: 'World',
      years: '1818–1883',
      sigil: '⚙️',
      accentColor: '#00F0FF',
      bio: 'Co-author of The Communist Manifesto (1848) and author of Das Kapital (1867), analyzing industrial capitalism from London.',
    },
    openingContext:
      'Both thinkers observed Victorian London’s industrial factories firsthand in the 1860s—yet drew starkly opposite lessons about capitalism and modernization.',
    exchanges: [
      {
        topicId: 'governance',
        topicLabel: 'Governance',
        keywords: ['govern', 'state', 'nation', 'independence', 'revolution', 'class', '政治', '国家', '独立', '革命', '階級'],
        guardrail: 'verified',
        textbookRef: 'MEXT 歴史総合 (Meirokusha, Gakumon no Susume & Scientific Socialism)',
        guardrailNote: 'Verified textbook contrast between Meiji liberal nationalism and Marxist historical materialism.',
        figureALine:
          'In Gakumon no Susume (1872), I argued that personal independence (一身独立) is the foundation of national independence (一国独立). Without rapid constitutional and educational reform, Japan risked semi-colonization by Western powers.',
        figureBLine:
          'The bourgeois nation-state is merely an executive committee managing the affairs of capital. True emancipation comes not from competing in the imperialist state system, but when the industrial proletariat abolishes private ownership of the means of production.',
        synthesisNote:
          'Japanese textbooks highlight how Meiji thinkers prioritized national survival against imperialism, whereas European socialists critiqued the internal class contradictions of industrial society.',
      },
      {
        topicId: 'trade',
        topicLabel: 'Trade',
        keywords: ['trade', 'capital', 'economy', 'factory', 'market', 'money', 'industry', '経済', '資本', '貿易', '工場'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 世界史探究 / 日本史探究 (Das Kapital 1867 & Seiyō Jijō 1866)',
        guardrailNote: 'Verified textbook coverage of 19th-century capitalist expansion.',
        figureALine:
          'In Conditions in the West (西洋事情), I introduced joint-stock companies, banks, and postal networks so Japanese citizens could build modern commerce and abolish the unequal Ansei treaties.',
        figureBLine:
          'Those very joint-stock companies and global trade networks extract surplus value from workers in Manchester and export crises worldwide—forcing every non-Western society into the capitalist world market.',
        synthesisNote:
          'Both recognized that industrial capitalism was integrating the entire globe into one interconnected market.',
      },
      {
        topicId: 'religion',
        topicLabel: 'Religion',
        keywords: ['religion', 'ideology', 'confucian', 'science', 'education', 'enlightenment', '宗教', '儒学', '実学', '啓蒙'],
        guardrail: 'verified',
        textbookRef: 'Tokyo Shoseki 日本史探究 (Jitsugaku Practical Learning & Materialism)',
        guardrailNote: 'Verified textbook comparison of Meiji practical learning and Marxist critique of ideology.',
        figureALine:
          'Traditional Confucian rote memorization could not build steamships or civic equality. I championed Jitsugaku (実学)—practical, empirical science and accounting—to free minds from feudal hierarchy.',
        figureBLine:
          'Ideologies—whether feudal dogma or bourgeois political economy—reflect underlying material relations of production. Religion and traditional morality serve as an opiate that masks structural exploitation.',
        synthesisNote:
          'Both rejected inherited feudal orthodoxy in favor of rational, material analysis of society.',
      },
      {
        topicId: 'military',
        topicLabel: 'Military/Tech',
        keywords: ['military', 'war', 'steam', 'rail', 'imperial', 'tech', '軍事', '帝国主義', '蒸気', '鉄道'],
        guardrail: 'verified',
        textbookRef: 'MEXT 歴史総合 (Fukoku Kyōhei & 19th-Century Industrial Imperialism)',
        guardrailNote: 'Verified textbook analysis of steam power, railways, and unequal treaties.',
        figureALine:
          'Steamships and telegraphs shrank the Pacific overnight. Seeing Qing China’s defeat in the Opium War convinced me Japan had to master Western technology immediately to preserve sovereignty.',
        figureBLine:
          'Steam and iron are double-edged: they multiply human productivity, yet in capitalist hands they forge artillery that blasts open Asian ports and fuels imperialist rivalries across the globe.',
        synthesisNote:
          'The Opium War (1840–42) and Perry’s expedition (1853) are key textbook inflection points linking industrial tech to East Asian upheaval.',
      },
      {
        topicId: 'whatif',
        topicLabel: 'What-If: 1862 London Meeting?',
        keywords: ['what if', 'if', 'imagine', 'meet', 'london', '1862', 'もし', 'ロンドン'],
        guardrail: 'speculative',
        textbookRef: 'Historiographical Guardrail: Counterfactual Meeting (Both were in London in 1862)',
        guardrailNote: 'SPECULATIVE WHAT-IF: Fukuzawa visited London with the Takenouchi Mission in May 1862 while Marx lived in London, but no historical meeting occurred.',
        figureALine:
          '[Speculative] Had we met at the 1862 London International Exhibition, I would have asked how a non-Western nation can skip directly to socialism before even escaping unequal treaties!',
        figureBLine:
          '[Speculative] And I would have warned you that imitating British capitalism to escape Western empires will inevitably produce Japan’s own factory proletariat and imperial ambitions.',
        synthesisNote:
          'Textbook Fact Check: Both men were indeed in London in 1862, but Marxist ideas only gained traction in Japan decades later (e.g., Kōtoku Shūsui and Taishō-era labor movements).',
      },
    ],
  },
  {
    id: 'ieyasu_ricci',
    eraId: 'early-modern',
    eraLabel: 'Turn of the 17th Century (c. 1600–1610)',
    title: 'Tokugawa Ieyasu × Matteo Ricci',
    subtitle: 'Cartography, East Asian Diplomacy & Controlled Contact',
    figureA: {
      id: 'ieyasu',
      name: 'Tokugawa Ieyasu',
      jpName: '徳川家康',
      title: 'Founder of the Edo Shogunate',
      region: 'Japan',
      years: '1543–1616',
      sigil: '🏯',
      accentColor: '#D4AF37',
      bio: 'Won Sekigahara (1600), founded the Edo Bakufu (1603), and issued Red Seal (Shuinsen) trade licenses across Southeast Asia.',
    },
    figureB: {
      id: 'ricci',
      name: 'Matteo Ricci',
      jpName: 'マテオ・リッチ',
      title: 'Jesuit Scholar in Ming Beijing',
      region: 'World',
      years: '1552–1610',
      sigil: '🌐',
      accentColor: '#00F0FF',
      bio: 'Created the Kunyu Wanguo Quantu (坤輿万国全図, 1602) world map and translated Euclid’s Elements into Chinese with Xu Guangqi.',
    },
    openingContext:
      'Around 1600, Tokugawa Ieyasu established lasting peace in Japan while Jesuit scholar Matteo Ricci mapped the world from Ming Dynasty Beijing.',
    exchanges: [
      {
        topicId: 'religion',
        topicLabel: 'Religion',
        keywords: ['religion', 'christian', 'jesuit', 'confucian', 'ban', 'kirishitan', '宗教', 'キリスト', '禁教', '儒教'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 日本史探究 / 世界史探究 (1612/1613 Christian Ban & Jesuit Accommodation Policy)',
        guardrailNote: 'Verified textbook historiography on Bakufu religious policy and Jesuit accommodation in Ming China.',
        figureALine:
          'At first I tolerated missionaries to encourage maritime trade, but I soon saw Christian allegiance to a foreign pope as a threat to Bakufu order—so I issued the 1612–1613 prohibition edicts (禁教令).',
        figureBLine:
          'In Ming China, I chose cultural accommodation: I wore Confucian scholar robes and respected ancestral rites as civil customs, arguing Christianity harmonized with classical Confucian ethics.',
        synthesisNote:
          'Contrast how Ming court intellectuals engaged Ricci’s scholarship while the Tokugawa shogunate prioritized domestic political stability by banning Christianity.',
      },
      {
        topicId: 'trade',
        topicLabel: 'Trade',
        keywords: ['trade', 'silver', 'shuinsen', 'ming', 'dutch', 'portugal', '貿易', '朱印船', '銀', 'オランダ'],
        guardrail: 'verified',
        textbookRef: 'MEXT 歴史総合 (Shuinsen Trade, Dutch VOC & East Asian Silver Circuit)',
        guardrailNote: 'Verified textbook description of early 17th-century East Asian maritime trade.',
        figureALine:
          'I issued Vermilion-Seal licenses (朱印船貿易) to Japanese merchants sailing to Siam and Luzon, and welcomed Protestant Dutch and English traders who sought commerce without missionary zeal.',
        figureBLine:
          'Through Macau and Manila, silver from both Japan and Spanish Potosí flowed into Ming China to pay the Single Whip Tax (一条鞭法)—making East Asia the engine of global trade.',
        synthesisNote:
          'Ieyasu’s early-Edo diplomacy was actively international; strict Sakoku maritime restrictions were finalized later under his grandson Tokugawa Iemitsu (1633–1639).',
      },
      {
        topicId: 'governance',
        topicLabel: 'Governance',
        keywords: ['govern', 'bakufu', 'shogun', 'law', 'ming', 'emperor', '政治', '幕府', '武家諸法度', '明'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 日本史探究 (Edo Bakufu 1603 & Buke Shohatto 1615)',
        guardrailNote: 'Verified textbook coverage of the Bakuhan system and Ming imperial bureaucracy.',
        figureALine:
          'After Sekigahara (1600), I transferred the shogunate to my son Hidetada in 1605 to prove Tokugawa succession was hereditary, and codified daimyō obligations in the Buke Shohatto (1615).',
        figureBLine:
          'In Beijing, I marveled at the Ming civil service examination system (科挙), where scholar-officials governed a vast empire through literary merit rather than hereditary military lords.',
        synthesisNote:
          'Both systems achieved long-term administrative stability through distinct mechanisms: hereditary warrior domains (Bakuhan) vs. centralized scholar-bureaucracy.',
      },
      {
        topicId: 'military',
        topicLabel: 'Military/Tech',
        keywords: ['map', 'science', 'astronomy', 'calendar', 'tech', 'military', '地図', '科学', '坤輿万国全図', '天文学'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 世界史探究 (Kunyu Wanguo Quantu 1602 & Euclid Translation)',
        guardrailNote: 'Verified textbook account of early modern scientific exchange.',
        figureALine:
          'I employed English navigator William Adams (Miura Anjin) to build Western-style ocean vessels and advise me on geography and artillery—practical knowledge was always welcome at Sunpu.',
        figureBLine:
          'My 1602 world map, Kunyu Wanguo Quantu (坤輿万国全図), placed China and Japan near the center of the globe and soon reached Edo, transforming East Asian geographic awareness.',
        synthesisNote:
          'Copies of Matteo Ricci’s world map circulated in early Edo Japan and influenced Japanese cartography even during the Sakoku era.',
      },
      {
        topicId: 'whatif',
        topicLabel: 'What-If: Ricci Visits Edo?',
        keywords: ['what if', 'if', 'imagine', 'visit', 'edo', 'sakoku', 'もし', '鎖国'],
        guardrail: 'speculative',
        textbookRef: 'Historiographical Guardrail: Counterfactual Scenario',
        guardrailNote: 'SPECULATIVE WHAT-IF: Matteo Ricci remained in China until his death in 1610 and never visited Japan.',
        figureALine:
          '[Speculative] Had you visited Edo as a mathematician and cartographer without demanding loyalty to Rome, I might have appointed you alongside Hayashi Razan as a court astronomer!',
        figureBLine:
          '[Speculative] I would have presented you a terrestrial globe and translated Euclid into Japanese—perhaps softening the shogunate’s suspicion of European learning decades before Yoshimune relaxed the book ban.',
        synthesisNote:
          'Textbook Fact Check: Western scientific books (non-Christian) were actually legalized in Japan in 1720 by the 8th shogun, Tokugawa Yoshimune, sparking Rangaku.',
      },
    ],
  },
  {
    id: 'shotoku_wen',
    eraId: 'classical',
    eraLabel: 'Turn of the 7th Century (c. 581–622 CE)',
    title: 'Prince Shōtoku × Emperor Wen of Sui',
    subtitle: 'Ritsuryō Statecraft, Buddhism & East Asian Diplomacy',
    figureA: {
      id: 'shotoku',
      name: 'Prince Shōtoku',
      jpName: '聖徳太子 (厩戸王)',
      title: 'Regent of the Asuka Yamato Court',
      region: 'Japan',
      years: '574–622',
      sigil: '☸️',
      accentColor: '#D4AF37',
      bio: 'Promoted the Twelve Level Cap & Rank System (603), Seventeen-Article Constitution (604), and Kenzuishi envoys (607).',
    },
    figureB: {
      id: 'wen_sui',
      name: 'Emperor Wen of Sui',
      jpName: '隋の文帝 (楊堅)',
      title: 'Unifier of China & Founder of Sui',
      region: 'World',
      years: '541–604',
      sigil: '🐉',
      accentColor: '#00F0FF',
      bio: 'Reunified China in 589 after centuries of division, instituted the Imperial Examination (Keju), and laid foundations for the Grand Canal.',
    },
    openingContext:
      'Sui China’s reunification in 589 sent diplomatic shockwaves across East Asia, inspiring Yamato Japan’s rapid transition toward a centralized Ritsuryō state.',
    exchanges: [
      {
        topicId: 'governance',
        topicLabel: 'Governance',
        keywords: ['govern', 'law', 'constitution', 'rank', 'exam', 'keju', 'ritsuryo', '政治', '冠位十二階', '十七条憲法', '科挙'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 日本史探究 / 世界史探究 (Cap & Rank 603, 17-Article Constitution 604 & Sui Keju)',
        guardrailNote: 'Verified textbook alignment on Asuka state-building and Sui administrative centralization. (Note: recent textbooks also list the name Umayado-ō / 厩戸王.)',
        figureALine:
          'To curb hereditary clan (uji) rivalries, I instituted the Twelve Level Cap and Rank System (冠位十二階, 603) rewarding individual talent, and the Seventeen-Article Constitution (604) stressing harmony under imperial authority.',
        figureBLine:
          'After reunifying North and South China in 589, I dismantled aristocratic monopolies by launching the Civil Service Examination (科挙) and enforcing the Equal-Field System (均田制) to bind tax revenue directly to the throne.',
        synthesisNote:
          'Both rulers sought to replace hereditary aristocratic power with centralized, merit-conscious bureaucracy.',
      },
      {
        topicId: 'trade',
        topicLabel: 'Trade',
        keywords: ['trade', 'envoy', 'kenzuishi', 'diplomacy', 'canal', 'tribute', '遣隋使', '外交', '大運河', '小野妹子'],
        guardrail: 'verified',
        textbookRef: 'MEXT 日本史探究 (607 Kenzuishi Envoy Ono no Imoko & Book of Sui)',
        guardrailNote: 'Verified primary source record from the Book of Sui (隋書倭国伝).',
        figureALine:
          'I dispatched Ono no Imoko on the Kenzuishi embassy (遣隋使, 607) to study Chinese law and institutions directly—addressing the Sui court as equals: "From the Son of Heaven in the Land of the Rising Sun..."',
        figureBLine:
          'Our court expected neighboring states to enter the Chinese tribute order (冊封体制)! Still, my son Emperor Yang’s Grand Canal (大運河) linked the Yangtze and Yellow Rivers, creating an economic core that drew envoys from across Asia.',
        synthesisNote:
          'Textbook Exam Point: The 607 letter actually reached Emperor Yang (煬帝), Wen’s successor, who was displeased by its equal phrasing yet still sent envoy Pei Shiqing to Japan due to Sui’s tensions with Goguryeo.',
      },
      {
        topicId: 'religion',
        topicLabel: 'Religion',
        keywords: ['religion', 'buddh', 'horyuji', 'temple', 'confucian', '宗教', '仏教', '法隆寺', '三宝'],
        guardrail: 'verified',
        textbookRef: 'Tokyo Shoseki 日本史探究 (Asuka Culture, Hōryū-ji & Sui Buddhist Patronage)',
        guardrailNote: 'Verified textbook coverage of state-sponsored Buddhism across 6th–7th century East Asia.',
        figureALine:
          'Article 2 of the Seventeen-Article Constitution urges reverence for the Three Treasures of Buddhism—the universal creed connecting Yamato to the continent, embodied in Hōryū-ji (法隆寺).',
        figureBLine:
          'I too patronized Buddhism as a unifying spiritual force across Northern and Southern China, building stupas and sponsoring sutra translations to heal centuries of division.',
        synthesisNote:
          'Buddhism, Kanji, and Ritsuryō law formed the core pillars of the East Asian Cultural Sphere (東アジア文化圏).',
      },
      {
        topicId: 'military',
        topicLabel: 'Military/Tech',
        keywords: ['military', 'war', 'goguryeo', 'korea', 'fortress', 'tech', '軍事', '高句麗', '朝鮮'],
        guardrail: 'verified',
        textbookRef: 'Yamakawa 世界史探究 (Sui–Goguryeo Wars & East Asian Balance of Power)',
        guardrailNote: 'Verified textbook explanation of East Asian geopolitical pressures.',
        figureALine:
          'Sui’s massive campaigns against Goguryeo showed us how urgently Yamato needed unified leadership and continental technology—including advanced architecture, calendar systems, and papermaking.',
        figureBLine:
          'Unifying China demanded immense conscription and logistics via the Fubing militia (府兵制)—and indeed, overextending into Goguryeo and the Grand Canal eventually exhausted my dynasty.',
        synthesisNote:
          'Sui fell in 618 due to overextension, giving way to the Tang Dynasty, to which Japan later sent Kentōshi envoys.',
      },
      {
        topicId: 'whatif',
        topicLabel: 'What-If: Sui Lasted 300 Years?',
        keywords: ['what if', 'if', 'imagine', 'sui', 'tang', 'survived', 'もし', '隋'],
        guardrail: 'speculative',
        textbookRef: 'Historiographical Guardrail: Counterfactual Scenario',
        guardrailNote: 'SPECULATIVE WHAT-IF: The Sui Dynasty collapsed in 618 CE after just 37 years, succeeded by the Tang Dynasty.',
        figureALine:
          '[Speculative] Had Sui endured without draining itself against Goguryeo, our envoys would have continued as Kenzuishi rather than Kentōshi—and Nara’s capital plan would have modeled itself on Sui Daxing rather than Tang Chang’an!',
        figureBLine:
          '[Speculative] A long-lived Sui might have absorbed the Korean peninsula earlier, forcing Yamato to fortify Kyushu even before the 663 Battle of Baekgang.',
        synthesisNote:
          'Textbook Fact Check: Historically, the Tang Dynasty inherited Sui’s institutions and became the direct model for Japan’s Taihō Code (701) and Heijō-kyō (710).',
      },
    ],
  },
];

// ==================== 2. ESSAY QUEST (RONJUTSU DOJO) ====================

export interface EssayKeywordSpec {
  id: string;
  label: string;
  acceptedForms: string[]; // case-insensitive substrings (EN & JP)
}

export interface EssayPrompt {
  id: string;
  eraId: string;
  theme: ThemeTag;
  examStyle: string;
  title: string;
  minChars: number;
  maxChars: number;
  promptEn: string;
  promptJp: string;
  mandatoryKeywords: EssayKeywordSpec[];
  causalitySignals: string[];
  factualConcepts: Array<{ label: string; patterns: string[] }>;
  modelAnswerEn: string;
  modelAnswerJp: string;
  textbookRef: string;
}

export const ESSAY_PROMPTS: EssayPrompt[] = [
  {
    id: 'essay_silver_price',
    eraId: 'early-modern',
    theme: 'economy',
    examStyle: 'Todai-Style World & Japan Synthesis (東大・一橋型)',
    title: '16th-Century Silver & Global Economic Integration',
    minChars: 100,
    maxChars: 400,
    promptEn:
      'Explain in 100–400 characters how 16th-century silver production in Japan and the Americas transformed both Ming China’s tax system and European prices.',
    promptJp:
      '16世紀の日本およびアメリカ大陸の銀生産が、明の税制とヨーロッパの物価に与えた影響を100〜400字で説明せよ。',
    mandatoryKeywords: [
      { id: 'kw_iwami', label: 'Iwami Ginzan (石見銀山)', acceptedForms: ['iwami', '石見銀山', '石見'] },
      { id: 'kw_potosi', label: 'Potosí (ポトシ銀山)', acceptedForms: ['potosi', 'potosí', 'ポトシ'] },
      { id: 'kw_singlewhip', label: 'Single Whip Law (一条鞭法)', acceptedForms: ['single whip', 'single-whip', '一条鞭法'] },
      { id: 'kw_pricerev', label: 'Price Revolution (価格革命)', acceptedForms: ['price revolution', '価格革命', 'inflation', '物価'] },
    ],
    causalitySignals: ['because', 'therefore', 'led to', 'caused', 'triggered', 'result', 'flowed', 'influx', 'ため', 'により', '結果', 'もたらし', '引き起こし'],
    factualConcepts: [
      { label: 'Ming silver demand', patterns: ['ming', 'china', '明', '中国', 'tax', '税'] },
      { label: 'Cupellation / refining tech', patterns: ['haifuki', '灰吹法', 'amalgam', '水銀アマルガム', 'mining', '精錬'] },
      { label: 'Maritime trade intermediaries', patterns: ['portug', 'spanish', 'galleon', 'manila', 'nanban', 'ポルトガル', 'スペイン', 'マニラ', '南蛮'] },
    ],
    modelAnswerEn:
      'Expanded silver output from Japan’s Iwami Ginzan and Spain’s Potosí mine flowed across maritime routes into Ming China, enabling the Single Whip Law (silver tax consolidation). Meanwhile, the massive bullion influx into Europe triggered the Price Revolution, weakening fixed-rent feudal lords and empowering commercial bourgeoisie.',
    modelAnswerJp:
      '日本の石見銀山や南米のポトシ銀山で増産された銀は、大航海時代の貿易網を通じて明へ大量流入し、税を銀納化する一条鞭法の定着を支えた。一方、ヨーロッパでは銀流入が急激な物価上昇である価格革命を引き起こし、封建領主層の没落と商工業者の台頭を促した。',
    textbookRef: 'MEXT 歴史総合 / Yamakawa 世界史探究 (16th-Century Silver Circuit)',
  },
  {
    id: 'essay_meiji_treaties',
    eraId: 'modern',
    theme: 'politics',
    examStyle: 'Kyodai-Style Constitutional Essay (京大・難関国立型)',
    title: 'Unequal Treaties & Meiji Modernization',
    minChars: 100,
    maxChars: 400,
    promptEn:
      'Explain in 100–400 characters why the Ansei Unequal Treaties compelled the Meiji government to enact both economic centralization and a Western-style constitution.',
    promptJp:
      '安政の不平等条約の改正を目指す中で、明治政府が経済・行政の中央集権化と立憲制の導入を急いだ理由を100〜400字で論ぜよ。',
    mandatoryKeywords: [
      { id: 'kw_extraterr', label: 'Extraterritoriality (領事裁判権)', acceptedForms: ['extraterritorial', '領事裁判権', '治外法権'] },
      { id: 'kw_tariff', label: 'Tariff Autonomy (関税自主権)', acceptedForms: ['tariff', '関税自主権', '関税'] },
      { id: 'kw_iwakura', label: 'Iwakura Mission (岩倉使節団)', acceptedForms: ['iwakura', '岩倉使節団', '岩倉'] },
      { id: 'kw_const', label: 'Meiji Constitution (大日本帝国憲法)', acceptedForms: ['meiji constitution', 'constitution', '大日本帝国憲法', '憲法'] },
    ],
    causalitySignals: ['because', 'therefore', 'in order to', 'compelled', 'led to', 'thus', 'ため', 'ので', '目的', '背景', '結果'],
    factualConcepts: [
      { label: 'Treaty revision prerequisite', patterns: ['revise', 'revision', '改正', '条約改正', 'western', '欧米'] },
      { label: 'Fukoku Kyōhei / Industrialization', patterns: ['fukoku', 'industry', '富国強兵', '殖産興業', 'central', '中央集権'] },
      { label: 'Legal modernization', patterns: ['legal', 'court', 'law', '法整備', '近代法', '法治'] },
    ],
    modelAnswerEn:
      'The Ansei treaties stripped Japan of tariff autonomy and granted Western powers extraterritoriality. After the Iwakura Mission realized Western nations demanded modern legal institutions before revision, the Meiji state centralized finance and promulgated the Meiji Constitution (1889) to prove Japan was a civilized constitutional state.',
    modelAnswerJp:
      '安政の五カ国条約は領事裁判権を認め関税自主権を欠く不平等条約であった。岩倉使節団は欧米から条約改正の条件として近代的法制度の整備を求められたため、政府は中央集権化と殖産興業を進めるとともに大日本帝国憲法を制定し、立憲法治国家としての体裁を整えた。',
    textbookRef: 'Yamakawa 日本史探究 (Treaty Revision & Constitutional State Formation)',
  },
  {
    id: 'essay_depression_manchuria',
    eraId: 'modern',
    theme: 'economy',
    examStyle: 'Hitotsubashi-Style Global Crisis Essay (一橋・共通テスト論述型)',
    title: '1929 Great Depression & The Road to War',
    minChars: 100,
    maxChars: 400,
    promptEn:
      'Explain in 100–400 characters how the 1929 Great Depression and Western bloc economies contributed to the Manchurian Incident and Japan’s exit from international cooperation.',
    promptJp:
      '1929年の世界恐慌と欧米のブロック経済が、満州事変と日本の国際協調路線からの離脱にどのように結びついたか100〜400字で述べよ。',
    mandatoryKeywords: [
      { id: 'kw_depression', label: 'Great Depression (世界恐慌)', acceptedForms: ['great depression', 'depression', 'wall street', '世界恐慌', '昭和恐慌'] },
      { id: 'kw_bloc', label: 'Bloc Economy (ブロック経済)', acceptedForms: ['bloc', 'ブロック経済', '保護貿易', 'tariff'] },
      { id: 'kw_manchuria', label: 'Manchurian Incident (満州事変)', acceptedForms: ['manchurian incident', 'manchuria', 'mukden', '満州事変', '柳条湖'] },
      { id: 'kw_league', label: 'League of Nations (国際連盟)', acceptedForms: ['league of nations', 'league', '国際連盟', 'リットン'] },
    ],
    causalitySignals: ['because', 'triggered', 'led to', 'consequently', 'drove', 'due to', 'ため', '結果', '契機', 'により', '背景'],
    factualConcepts: [
      { label: 'Raw silk / rural collapse', patterns: ['silk', 'export', '生糸', '農村', 'exports', '輸出'] },
      { label: 'Kwantung Army / Manchukuo', patterns: ['kwantung', 'manchukuo', '関東軍', '満州国', 'lifeline', '生命線'] },
      { label: 'Lytton Report / 1933 withdrawal', patterns: ['lytton', '1933', 'withdraw', 'リットン', '脱退'] },
    ],
    modelAnswerEn:
      'The 1929 Great Depression devastated Japan’s silk exports, while Britain and France sealed off markets through bloc economies. Seeking resources and markets, the Kwantung Army staged the 1931 Manchurian Incident; when the League of Nations refused to recognize Manchukuo following the Lytton Report, Japan withdrew in 1933.',
    modelAnswerJp:
      '1929年の世界恐慌は生糸輸出の激減を通じて昭和恐慌を引き起こし、英仏などがブロック経済で市場を閉ざしたことで日本経済は深刻化した。資源と市場を求めた関東軍は1931年に満州事変を起こし、満州国承認を拒む国際連盟の勧告に反発した日本は1933年に連盟を脱退した。',
    textbookRef: 'MEXT 歴史総合 (Interwar Crisis, Bloc Economies & Manchurian Incident)',
  },
  {
    id: 'essay_sakoku_four_portals',
    eraId: 'early-modern',
    theme: 'social',
    examStyle: 'Todai-Style Historiography Essay (東大・用語修正型)',
    title: 'Edo Maritime Control & The Four Portals',
    minChars: 100,
    maxChars: 400,
    promptEn:
      'Explain in 100–400 characters why modern Japanese textbooks describe Edo-period "Sakoku" not as total isolation, but as controlled diplomacy through Four Portals.',
    promptJp:
      '近年の高校教科書が江戸時代の「鎖国」を完全な孤立ではなく「四つの口」を通じた対外関係の管理と説明する理由を100〜400字で述べよ。',
    mandatoryKeywords: [
      { id: 'kw_dejima', label: 'Nagasaki / Dejima (長崎・出島)', acceptedForms: ['nagasaki', 'dejima', '長崎', '出島'] },
      { id: 'kw_tsushima', label: 'Tsushima / Korea (対馬・朝鮮)', acceptedForms: ['tsushima', '対馬', '朝鮮通信使'] },
      { id: 'kw_satsuma', label: 'Satsuma / Ryūkyū (薩摩・琉球)', acceptedForms: ['satsuma', 'ryukyu', 'ryūkyū', '薩摩', '琉球'] },
      { id: 'kw_matsumae', label: 'Matsumae / Ainu (松前・アイヌ)', acceptedForms: ['matsumae', 'ainu', '松前', 'アイヌ'] },
    ],
    causalitySignals: ['because', 'rather than', 'instead', 'allowed', 'maintained', 'while', 'ため', 'ではなく', '一方', '通じて', '維持'],
    factualConcepts: [
      { label: 'Bakufu trade monopoly & Christianity ban', patterns: ['christian', 'monopoly', 'bakufu', 'キリスト教', '禁教', '幕府', '統制'] },
      { label: 'Dutch & Chinese merchants', patterns: ['dutch', 'voc', 'qing', 'china', 'オランダ', '清', '唐船'] },
    ],
    modelAnswerEn:
      'Although the Tokugawa Bakufu banned Christianity and Portuguese ships, it maintained regulated trade and diplomacy through Four Portals: Nagasaki (Dejima) for Dutch and Qing merchants, Tsushima for Joseon Korea, Satsuma for the Ryūkyū Kingdom, and Matsumae for Ainu trade—keeping Japan linked to East Asian commerce and intelligence.',
    modelAnswerJp:
      '江戸幕府はキリスト教禁止と貿易統制のためにポルトガル船の来航を禁じたが、完全に孤立したわけではない。長崎（出島）でのオランダ・清との貿易に加え、対馬藩を通じた朝鮮、薩摩藩を通じた琉球、松前藩を通じたアイヌとの交易という「四つの口」を維持し、東アジアの国際網と結ばれていた。',
    textbookRef: 'Yamakawa / Tokyo Shoseki 日本史探究 (Four Portals / 四つの口)',
  },
  {
    id: 'essay_ritsuryo_tang',
    eraId: 'classical',
    theme: 'politics',
    examStyle: 'National University Classical Essay (国公立二次・古代史型)',
    title: 'East Asian Crisis & Japan’s Ritsuryō State',
    minChars: 100,
    maxChars: 400,
    promptEn:
      'Explain in 100–400 characters how geopolitical tension with Tang China and Silla accelerated Japan’s adoption of the Ritsuryō legal state from the Taika Reforms to the Taihō Code.',
    promptJp:
      '唐・新羅との東アジアの国際緊張が、大化の改新から大宝律令に至る日本の律令国家形成をどのように促したか100〜400字で説明せよ。',
    mandatoryKeywords: [
      { id: 'kw_taika', label: 'Taika Reforms (大化の改新)', acceptedForms: ['taika', '大化の改新', '改新'] },
      { id: 'kw_baekgang', label: 'Battle of Baekgang (白村江の戦い)', acceptedForms: ['baekgang', 'hakusukinoe', '白村江'] },
      { id: 'kw_taiho', label: 'Taihō Code (大宝律令)', acceptedForms: ['taiho', 'taihō', '大宝律令'] },
      { id: 'kw_kentoshi', label: 'Kentōshi / Tang (遣唐使・唐)', acceptedForms: ['kentoshi', 'kentōshi', 'tang', '遣唐使', '唐'] },
    ],
    causalitySignals: ['because', 'after', 'defeat', 'threat', 'accelerated', 'therefore', 'ため', '契機', '危機感', '結果', 'により'],
    factualConcepts: [
      { label: 'Public land & people / centralization', patterns: ['public', 'central', '公地公民', '中央集権', 'emperor', '天皇'] },
      { label: 'Coastal defense (Dazaifu / Sakimori)', patterns: ['dazaifu', 'sakimori', '防人', '大宰府', '水城', 'defense'] },
    ],
    modelAnswerEn:
      'Fearing invasion by the unified Tang Dynasty and Silla, Yamato leaders initiated the Taika Reforms (645) to centralize land and governance. After Japan’s defeat at the Battle of Baekgang (663), acute crisis accelerated military defense and legal codification via Kentōshi institutional borrowing, culminating in the 701 Taihō Code.',
    modelAnswerJp:
      '唐と新羅の進出による東アジアの緊迫を受け、ヤマト政権は大化の改新で公地公民による中央集権化を開始した。さらに663年の白村江の戦いの敗北で侵攻への危機感が高まると、防備強化とともに遣唐使を通じて唐の法制度を吸収し、701年の大宝律令制定によって律令国家を完成させた。',
    textbookRef: 'Yamakawa 日本史探究 (Taika Reforms, Baekgang 663 & Taihō Code 701)',
  },
];

// ==================== 6. CONNECT-ANY-TWO CHALLENGE ====================

export interface ConnectableItem {
  id: string;
  label: string;
  jpLabel: string;
  eraId: string;
  year: number;
  yearLabel: string;
  track: 'japan' | 'world';
  theme: ThemeTag;
  nodeId?: string;
}

export interface CuratedBridge {
  pairKey: string; // sorted `${idA}::${idB}`
  bridgeTitle: string;
  guardrail: GuardrailTag;
  relationType: 'Direct Contemporaneous Causality' | 'Global-Local Structural Link' | 'Long-Term Continuity Comparison';
  correctHypothesis: string;
  distractorHypotheses: [string, string];
  chainSteps: string[];
  explanation: string;
  textbookRef: string;
}

export const CONNECT_ITEMS: ConnectableItem[] = [
  { id: 'c_sengoku', label: 'Sengoku Period', jpLabel: '戦国時代', eraId: 'feudal', year: 1543, yearLabel: '1467–1603', track: 'japan', theme: 'politics', nodeId: 'jp_tanegashima' },
  { id: 'c_reformation', label: 'Protestant Reformation', jpLabel: '宗教改革', eraId: 'feudal', year: 1517, yearLabel: '1517–', track: 'world', theme: 'religion', nodeId: 'wd_exploration' },
  { id: 'c_iwami', label: 'Iwami Ginzan Silver Mine', jpLabel: '石見銀山', eraId: 'feudal', year: 1533, yearLabel: '1533–1600s', track: 'japan', theme: 'economy', nodeId: 'jp_tanegashima' },
  { id: 'c_pricerev', label: 'European Price Revolution', jpLabel: '価格革命', eraId: 'feudal', year: 1550, yearLabel: '16th C.', track: 'world', theme: 'economy', nodeId: 'wd_exploration' },
  { id: 'c_sakoku', label: 'Sakoku Maritime Edicts', jpLabel: '鎖国令', eraId: 'early-modern', year: 1639, yearLabel: '1633–1639', track: 'japan', theme: 'politics', nodeId: 'jp_sakoku' },
  { id: 'c_voc', label: 'Dutch East India Co. (VOC)', jpLabel: 'オランダ東インド会社', eraId: 'early-modern', year: 1602, yearLabel: '1602–1799', track: 'world', theme: 'economy', nodeId: 'jp_sakoku' },
  { id: 'c_opium', label: 'First Opium War', jpLabel: 'アヘン戦争', eraId: 'early-modern', year: 1840, yearLabel: '1840–1842', track: 'world', theme: 'politics', nodeId: 'wd_industrial' },
  { id: 'c_perry', label: "Perry's Black Ships", jpLabel: 'ペリー来航', eraId: 'early-modern', year: 1853, yearLabel: '1853', track: 'japan', theme: 'politics', nodeId: 'jp_perry' },
  { id: 'c_meiji', label: 'Meiji Restoration', jpLabel: '明治維新', eraId: 'modern', year: 1868, yearLabel: '1868', track: 'japan', theme: 'politics', nodeId: 'jp_meiji' },
  { id: 'c_industrial', label: 'Industrial Revolution', jpLabel: '産業革命', eraId: 'early-modern', year: 1760, yearLabel: '1760–1840', track: 'world', theme: 'science', nodeId: 'wd_industrial' },
  { id: 'c_depression', label: '1929 Great Depression', jpLabel: '世界恐慌', eraId: 'modern', year: 1929, yearLabel: '1929', track: 'world', theme: 'economy', nodeId: 'wd_interwar' },
  { id: 'c_manchuria', label: 'Manchurian Incident', jpLabel: '満州事変', eraId: 'modern', year: 1931, yearLabel: '1931', track: 'japan', theme: 'politics', nodeId: 'jp_taisho' },
  { id: 'c_taika', label: 'Taika Reforms', jpLabel: '大化の改新', eraId: 'classical', year: 645, yearLabel: '645', track: 'japan', theme: 'politics', nodeId: 'jp_taika' },
  { id: 'c_tang', label: 'Tang Dynasty', jpLabel: '唐王朝', eraId: 'classical', year: 618, yearLabel: '618–907', track: 'world', theme: 'politics', nodeId: 'wd_tang' },
  { id: 'c_kamakura', label: 'Kamakura Shogunate', jpLabel: '鎌倉幕府', eraId: 'feudal', year: 1185, yearLabel: '1185–1333', track: 'japan', theme: 'politics', nodeId: 'jp_mongol_defense' },
  { id: 'c_mongol', label: 'Mongol Empire', jpLabel: 'モンゴル帝国', eraId: 'feudal', year: 1206, yearLabel: '1206–1368', track: 'world', theme: 'politics', nodeId: 'wd_mongol' },
];

export const CURATED_BRIDGES: CuratedBridge[] = [
  {
    pairKey: ['c_sengoku', 'c_reformation'].sort().join('::'),
    bridgeTitle: 'Counter-Reformation Jesuits Meet Sengoku Warlords',
    guardrail: 'verified',
    relationType: 'Direct Contemporaneous Causality',
    correctHypothesis:
      'Europe’s Protestant Reformation sparked the Catholic Counter-Reformation and founding of the Jesuits (1534), who sailed with Portuguese traders to Sengoku Japan (Xavier 1549), linking religion with Nanban firearm trade.',
    distractorHypotheses: [
      'Martin Luther personally translated Buddhist sutras into German after meeting Oda Nobunaga in Kyoto.',
      'Sengoku daimyō adopted Lutheranism as the official religion of the Ashikaga Shogunate in 1517.',
    ],
    chainSteps: [
      '1517: Martin Luther launches Protestant Reformation in Germany',
      '1534: Society of Jesus (Jesuits) founded to expand Catholicism globally',
      '1543–1549: Portuguese firearms & Francis Xavier arrive in Sengoku Japan',
      'Sengoku daimyō trade silk & silver at Nagasaki for Nanban weaponry',
    ],
    explanation:
      'A classic Japanese university entrance exam bridge: Europe’s religious schism directly propelled Jesuit overseas missions into East Asia during Japan’s Sengoku civil wars.',
    textbookRef: 'MEXT 歴史総合 / Yamakawa 日本史・世界史探究',
  },
  {
    pairKey: ['c_iwami', 'c_pricerev'].sort().join('::'),
    bridgeTitle: 'The 16th-Century Global Silver Circuit',
    guardrail: 'verified',
    relationType: 'Global-Local Structural Link',
    correctHypothesis:
      'Both Iwami Ginzan (via Haifuki refining) and Spanish Potosí surged in silver output simultaneously, flooding Ming China and Europe—triggering Europe’s Price Revolution and East Asia’s silver-monetized trade.',
    distractorHypotheses: [
      'Iwami Ginzan silver was banned from export until 1868 and had no connection to global markets.',
      'The European Price Revolution was caused by Japan importing European rice paddies.',
    ],
    chainSteps: [
      '1533: Haifuki (cupellation) tech introduced to Iwami Ginzan, skyrocketing Japanese silver output',
      '1545: Potosí silver mine opens in Spanish Peru, flooding Seville with bullion',
      'Global bullion surge triggers Europe’s Price Revolution (16th C. inflation)',
      'Japan supplies roughly 1/3 of world silver, financing Ming China’s Single Whip tax system',
    ],
    explanation:
      'Iwami Ginzan and Potosí were twin poles of the first truly global commodity network, linking Japanese miners to European inflation and Chinese tax reform.',
    textbookRef: 'MEXT 歴史総合 (Global Silver Economy)',
  },
  {
    pairKey: ['c_sakoku', 'c_voc'].sort().join('::'),
    bridgeTitle: 'Protestant Commerce Inside Dejima',
    guardrail: 'verified',
    relationType: 'Direct Contemporaneous Causality',
    correctHypothesis:
      'Because the Dutch VOC separated trade from Catholic evangelism and aided the Bakufu during the Shimabara Rebellion, Tokugawa Iemitsu expelled Portugal (1639) while granting the VOC exclusive European access at Dejima (1641).',
    distractorHypotheses: [
      'The Sakoku edicts expelled the Dutch VOC first and left Portugal in charge of Nagasaki.',
      'The Dutch VOC conquered Edo in 1639 and forced the shogun to sign the Sakoku edicts.',
    ],
    chainSteps: [
      '1602: Dutch East India Company (VOC) chartered to challenge Iberian Catholic monopolies',
      '1637–1638: Shimabara Rebellion deepens Bakufu fear of Iberian Catholic influence',
      '1639: Portuguese expelled (completion of Sakoku edicts)',
      '1641: Dutch VOC factory moved to Dejima (Nagasaki), becoming Japan’s sole European portal & source of Oranda Fūsetsugaki intelligence',
    ],
    explanation:
      'Far from severing ties with Europe, Sakoku reshaped them around the VOC—enabling Dutch Studies (Rangaku) for over two centuries.',
    textbookRef: 'Yamakawa 日本史探究 / 世界史探究',
  },
  {
    pairKey: ['c_opium', 'c_perry'].sort().join('::'),
    bridgeTitle: 'Steam Power & The Opening of East Asia',
    guardrail: 'verified',
    relationType: 'Direct Contemporaneous Causality',
    correctHypothesis:
      'Britain’s steam-powered victory over Qing China in the Opium War (1840–42) shocked Edo officials into softening expulsion orders (1842) and opened Pacific trade routes that brought US Commodore Perry’s steam warships to Uraga in 1853.',
    distractorHypotheses: [
      'Qing China won the Opium War and sent Commodore Perry to colonize Japan.',
      'The Edo Bakufu never heard about the Opium War until after 1900.',
    ],
    chainSteps: [
      '1840–1842: Britain defeats Qing China in First Opium War; Treaty of Nanjing opens 5 ports',
      '1842: News reaches Edo via Dutch reports; Bakufu replaces Shoot-on-Sight edict with Fuel & Water Order (薪水給与令)',
      '1848–1853: US Pacific whaling & China trade need coal depots in Japan',
      '1853: Perry’s steam-powered Black Ships arrive at Uraga, ending Sakoku',
    ],
    explanation:
      'The Opium War directly reshaped Tokugawa crisis policy a decade before Perry arrived—a top-frequency Common Test causality chain.',
    textbookRef: 'MEXT 歴史総合 (East Asian Impact of the Opium War)',
  },
  {
    pairKey: ['c_industrial', 'c_meiji'].sort().join('::'),
    bridgeTitle: 'Catch-Up Industrialization & Fukoku Kyōhei',
    guardrail: 'verified',
    relationType: 'Global-Local Structural Link',
    correctHypothesis:
      'Europe’s Industrial Revolution created steamships and mechanized textiles that forced open Japan’s ports, compelling the Meiji state to launch state-led industrialization (Shokusan Kōgyō) such as the Tomioka Silk Mill (1872).',
    distractorHypotheses: [
      'The Meiji Restoration happened in 1760 before Britain built any steam engines.',
      'Meiji leaders banned all factories and steam railways to preserve samurai swords.',
    ],
    chainSteps: [
      '1760–1840: Britain’s Industrial Revolution mechanizes textiles, iron, and steam transport',
      '1850s: Western industrial navies impose unequal treaties across East Asia',
      '1868–1871: Meiji Restoration launches centralization, abolishing feudal domains (Haihan Chiken, 1871) to build a unified national market',
      '1872: Shimbashi–Yokohama railway & Tomioka Silk Mill launch Japan’s industrial revolution',
    ],
    explanation:
      'Japan’s Meiji modernization represents textbook "latecomer state-led industrialization" directly stimulated by Western industrial imperialism.',
    textbookRef: 'MEXT 歴史総合 (Industrialization & Modernization)',
  },
  {
    pairKey: ['c_depression', 'c_manchuria'].sort().join('::'),
    bridgeTitle: 'Economic Collapse Fuels Military Expansion',
    guardrail: 'verified',
    relationType: 'Direct Contemporaneous Causality',
    correctHypothesis:
      'The 1929 Wall Street Crash devastated Japan’s silk exports and triggered rising Western protectionism, strengthening military hardliners who staged the 1931 Manchurian Incident to secure an autarkic continental sphere.',
    distractorHypotheses: [
      'The Manchurian Incident caused the 1929 New York stock market crash two years earlier.',
      'The Great Depression boosted Japanese silk exports to record highs in 1930.',
    ],
    chainSteps: [
      'Oct 1929: Wall Street Crash triggers global Great Depression',
      '1930: Shōwa Depression hits Japanese farmers as US silk demand collapses amid rising Western protectionist tariffs',
      'Sep 1931: Kwantung Army stages Liutiaohu railway bombing (Manchurian Incident)',
      '1932–1933: Western tariff blocs solidify (Ottawa Conference); Manchukuo established & Japan leaves League of Nations',
    ],
    explanation:
      'One of the highest-yield topics on Japanese university entrance exams: linking global financial crisis directly to East Asian geopolitical rupture.',
    textbookRef: 'MEXT 歴史総合 (1929 Crisis & Interwar Breakdown)',
  },
  {
    pairKey: ['c_taika', 'c_tang'].sort().join('::'),
    bridgeTitle: 'Tang Institutional Model & Asuka Centralization',
    guardrail: 'verified',
    relationType: 'Direct Contemporaneous Causality',
    correctHypothesis:
      'The rise of the powerful Tang Dynasty (618) pressured Yamato Japan to centralize clan lands into a Ritsuryō state beginning with the 645 Taika Reforms, modeled directly on Tang law and equal-field land allocation.',
    distractorHypotheses: [
      'The Tang Dynasty copied Japan’s samurai shogunate system in 645.',
      'The Taika Reforms severed all diplomatic contact with Tang China.',
    ],
    chainSteps: [
      '618: Tang Dynasty unifies China with centralized Ritsuryō legal codes & Equal-Field land system',
      '630: Japan launches Kentōshi envoys to study Tang governance',
      '645: Taika Reforms proclaim public land & people (公地公民), curbing clan autonomy',
      '701: Taihō Code completes Japan’s Tang-modeled Ritsuryō state',
    ],
    explanation:
      'Tang statecraft served as both geopolitical catalyst and institutional blueprint for classical Japanese governance.',
    textbookRef: 'Yamakawa 日本史探究 (Ritsuryō State Formation)',
  },
  {
    pairKey: ['c_kamakura', 'c_mongol'].sort().join('::'),
    bridgeTitle: 'Genkō Invasions & The Financial Strain of Victory',
    guardrail: 'verified',
    relationType: 'Direct Contemporaneous Causality',
    correctHypothesis:
      'Although Kamakura samurai repelled the Mongol (Yuan) invasions of 1274 and 1281, defensive warfare yielded no new conquered lands to reward vassals (gokenin), eroding the shogunate’s Go-on and Hōkō bond and hastening its 1333 fall.',
    distractorHypotheses: [
      'The Mongol Empire conquered Kamakura in 1281 and appointed Kublai Khan as shogun.',
      'The Kamakura Shogunate expanded its territory into Mongolia after 1281.',
    ],
    chainSteps: [
      '1206–1271: Mongol Empire unifies Eurasia; Kublai Khan establishes Yuan Dynasty in China',
      '1274 & 1281: Yuan–Goryeo fleets invade Northern Kyūshū (Bun’ei & Kōan campaigns)',
      'Defensive victory yields zero new land rewards for impoverished gokenin samurai',
      '1297 Einin Tokuseirei debt-cancellation fails to stabilize vassals; Kamakura falls in 1333',
    ],
    explanation:
      'A quintessential Japanese history causality question: why winning a war fatally weakened the victorious Kamakura Shogunate.',
    textbookRef: 'Yamakawa 日本史探究 (Genkō & Kamakura Decline)',
  },
];

// ==================== 7. AUDIO STORYTELLER MODE ====================

export interface StoryBeat {
  timeLabel: string;
  durationSec: number;
  heading: string;
  text: string;
  keyTerms: string[];
}

export interface AudioStoryScript {
  eraId: string;
  eraName: string;
  jpName: string;
  totalSeconds: number;
  subtitle: string;
  textbookRef: string;
  beats: StoryBeat[];
}

export const AUDIO_STORIES: AudioStoryScript[] = [
  {
    eraId: 'prehistoric',
    eraName: 'Dawn of Civilization',
    jpName: '原始・古代',
    totalSeconds: 90,
    subtitle: 'From Jōmon Forests & Fertile Crescent Farms to Queen Himiko',
    textbookRef: 'MEXT 日本史・世界史探究 (Prehistoric & Ancient Era)',
    beats: [
      {
        timeLabel: '0:00',
        durationSec: 15,
        heading: 'Post-Ice Age Divergence',
        text: 'As the Ice Age ended around 10,000 BCE, rising seas turned Japan into an archipelago. Jōmon communities crafted cord-marked pottery to boil nuts and shellfish, while West Asia’s Fertile Crescent pioneered wheat farming.',
        keyTerms: ['Jōmon Pottery', 'Fertile Crescent', 'Neolithic Revolution'],
      },
      {
        timeLabel: '0:15',
        durationSec: 15,
        heading: 'Wet-Rice & Yayoi Society',
        text: 'Around the first millennium BCE, wet-rice paddy agriculture and bronze-iron tools arrived from the Korean Peninsula, sparking the Yayoi period. Grain surpluses created social hierarchy and moated settlements like Yoshinogari.',
        keyTerms: ['Yayoi Period', 'Wet-Rice Paddy', 'Yoshinogari'],
      },
      {
        timeLabel: '0:30',
        durationSec: 15,
        heading: 'Silk Road Empires',
        text: 'Across Eurasia, the Han Dynasty in China and the Roman Empire in the Mediterranean anchored the overland Silk Road. When Later Han fractured into the Three Kingdoms in 220 CE, regional diplomacy intensified.',
        keyTerms: ['Han Dynasty', 'Roman Empire', 'Silk Road'],
      },
      {
        timeLabel: '0:45',
        durationSec: 15,
        heading: 'Queen Himiko’s Diplomacy',
        text: 'In 239 CE, Queen Himiko of Yamatai sent envoys to the Chinese state of Wei, as recorded in the Gishi Wajinden. Wei granted her a gold seal and 100 bronze mirrors to secure an eastern ally against rival Wu.',
        keyTerms: ['Queen Himiko', 'Gishi Wajinden', 'Yamatai'],
      },
      {
        timeLabel: '1:00',
        durationSec: 15,
        heading: 'Kofun Tombs & Yamato Unity',
        text: 'From the late 3rd century, giant keyhole-shaped Kofun burial mounds rose across the Kinai plains, signaling the consolidation of the Yamato court and active continental exchange through Baekje and Gaya.',
        keyTerms: ['Kofun Mounds', 'Yamato Court', 'Toraijin'],
      },
      {
        timeLabel: '1:15',
        durationSec: 15,
        heading: 'Exam Takeaway',
        text: 'Remember the global link: Japan’s early state formation was never isolated—continental rice tech, iron, and Chinese diplomatic recognition continuously accelerated political unity on the archipelago.',
        keyTerms: ['East Asian Diplomacy', 'State Formation'],
      },
    ],
  },
  {
    eraId: 'classical',
    eraName: 'Imperial Courts & Silk Roads',
    jpName: '飛鳥・奈良・平安',
    totalSeconds: 90,
    subtitle: 'Ritsuryō Law, Kentōshi Envoys & Tang Cosmopolitanism',
    textbookRef: 'MEXT 日本史・世界史探究 (Asuka, Nara & Heian)',
    beats: [
      {
        timeLabel: '0:00',
        durationSec: 15,
        heading: 'Sui & Tang Shockwave',
        text: 'When Sui reunified China in 589 and Tang succeeded it in 618, East Asia entered an era of centralized legal empires. Prince Shōtoku responded with the Cap and Rank System, the Seventeen-Article Constitution, and Kenzuishi envoys.',
        keyTerms: ['Prince Shōtoku', 'Kenzuishi', 'Sui & Tang'],
      },
      {
        timeLabel: '0:15',
        durationSec: 15,
        heading: 'Crisis at Baekgang',
        text: 'Following the 645 Taika Reforms, Japan suffered a decisive defeat against Tang and Silla at the 663 Battle of Baekgang. Fearing invasion, the court fortified Kyushu and rushed to complete a centralized state.',
        keyTerms: ['Taika Reforms', 'Battle of Baekgang', 'Public Land'],
      },
      {
        timeLabel: '0:30',
        durationSec: 15,
        heading: 'The Taihō Code & Nara',
        text: 'In 701, the Taihō Code established Japan’s Ritsuryō system of penal and administrative law. Nine years later, Heijō-kyō in Nara was built on the grid plan of cosmopolitan Tang Chang’an, receiving Silk Road treasures stored in the Shōsōin.',
        keyTerms: ['Taihō Code', 'Heijō-kyō', 'Shōsōin'],
      },
      {
        timeLabel: '0:45',
        durationSec: 15,
        heading: 'Heian & Kokufū Culture',
        text: 'In 794, Emperor Kanmu moved the capital to Heian-kyō. As Tang China declined, Sugawara no Michizane halted official Kentōshi missions in 894—catalyzing native Kokufū culture, kana script, and The Tale of Genji.',
        keyTerms: ['Heian-kyō', '894 Kentōshi Halt', 'Kokufū Culture'],
      },
      {
        timeLabel: '1:00',
        durationSec: 15,
        heading: 'Eurasian Parallels',
        text: 'Simultaneously, the Abbasid Caliphate’s House of Wisdom in Baghdad synthesized Greek, Persian, and Indian science, while Charlemagne was crowned in 800 CE—marking a multipolar Eurasian classical age.',
        keyTerms: ['Abbasid Baghdad', 'Charlemagne', 'Silk Road'],
      },
      {
        timeLabel: '1:15',
        durationSec: 15,
        heading: 'Exam Takeaway',
        text: 'For exams, trace the two-step rhythm: external Tang pressure forged Japan’s Ritsuryō state, and the later Tang decline + private Shōen estates gave rise to Fujiwara regency and warrior bands.',
        keyTerms: ['Ritsuryō', 'Shōen Estates', 'Fujiwara Regency'],
      },
    ],
  },
  {
    eraId: 'feudal',
    eraName: 'Age of Warriors & Empires',
    jpName: '中世・安土桃山',
    totalSeconds: 90,
    subtitle: 'Samurai Shogunates, Mongol Shockwaves & Nanban Firearms',
    textbookRef: 'MEXT 日本史・世界史探究 (Kamakura, Muromachi & Sengoku)',
    beats: [
      {
        timeLabel: '0:00',
        durationSec: 15,
        heading: 'Rise of the Samurai State',
        text: 'In 1185, Minamoto no Yoritomo appointed shugo and jitō across the provinces, founding the Kamakura Shogunate. Samurai authority rested on feudal reciprocity: Go-on land protection in exchange for Hōkō military service.',
        keyTerms: ['Kamakura Shogunate', 'Go-on & Hōkō', 'Shugo & Jitō'],
      },
      {
        timeLabel: '0:15',
        durationSec: 15,
        heading: 'Pax Mongolica & Genkō',
        text: 'Across Eurasia, the Mongol Empire connected China to Europe under Pax Mongolica. Kublai Khan’s Yuan fleets invaded Japan in 1274 and 1281. Samurai held the line, but defensive victory yielded no new land rewards—weakening Kamakura.',
        keyTerms: ['Mongol Invasions', 'Pax Mongolica', 'Gokenin Crisis'],
      },
      {
        timeLabel: '0:30',
        durationSec: 15,
        heading: 'Muromachi & Ming Trade',
        text: 'Ashikaga Yoshimitsu later unified Northern and Southern Courts and launched Tally Trade (Kangō Bōeki) with Ming China, importing copper coins that monetized Japan’s rural markets and nurtured Zen-influenced Kitayama culture.',
        keyTerms: ['Kangō Trade', 'Ming China', 'Kitayama Culture'],
      },
      {
        timeLabel: '0:45',
        durationSec: 15,
        heading: 'Age of Exploration Meets Sengoku',
        text: 'After the Ōnin War (1467), Japan fractured into Sengoku daimyō domains. In 1543, Portuguese mariners brought matchlock firearms to Tanegashima, followed by Jesuit Francis Xavier in 1549 amid Europe’s Counter-Reformation.',
        keyTerms: ['Tanegashima 1543', 'Francis Xavier', 'Counter-Reformation'],
      },
      {
        timeLabel: '1:00',
        durationSec: 15,
        heading: 'Silver & Unification',
        text: 'Japanese silver from Iwami Ginzan joined Spanish Potosí silver in fueling global commerce. Oda Nobunaga and Toyotomi Hideyoshi leveraged firearms, Rakuichi-Rakuza markets, and Taikō land surveys to reunify Japan.',
        keyTerms: ['Iwami Ginzan', 'Rakuichi-Rakuza', 'Taikō Kenchi'],
      },
      {
        timeLabel: '1:15',
        durationSec: 15,
        heading: 'Exam Takeaway',
        text: 'Connect the dots: Mongol invasions undermined Kamakura, Ming coins monetized Muromachi, and 16th-century European firearms and silver accelerated Sengoku unification.',
        keyTerms: ['Feudal Transition', 'Global Silver'],
      },
    ],
  },
  {
    eraId: 'early-modern',
    eraName: 'Seclusion & Enlightenment',
    jpName: '江戸時代',
    totalSeconds: 90,
    subtitle: 'Tokugawa Peace, Four Portals & The Industrial Challenge',
    textbookRef: 'MEXT 歴史総合 / 日本史探究 (Edo Bakuhan & Global Revolutions)',
    beats: [
      {
        timeLabel: '0:00',
        durationSec: 15,
        heading: 'The Bakuhan Order',
        text: 'After Sekigahara in 1600, Tokugawa Ieyasu founded the Edo Shogunate in 1603. Alternate attendance (Sankin-kōtai) and the Buke Shohatto kept over 260 daimyō domains subordinate while sparking 260 years of urban peace.',
        keyTerms: ['Edo Bakufu 1603', 'Sankin-kōtai', 'Bakuhan System'],
      },
      {
        timeLabel: '0:15',
        durationSec: 15,
        heading: 'Sakoku & The Four Portals',
        text: 'Fearing Iberian Catholic influence, the Bakufu completed its maritime restrictions in 1639. Yet Japan stayed linked to Asia and Europe via Four Portals: Nagasaki Dejima for Dutch and Qing merchants, Tsushima, Satsuma, and Matsumae.',
        keyTerms: ['Four Portals', 'Dejima VOC', 'Sakoku'],
      },
      {
        timeLabel: '0:30',
        durationSec: 15,
        heading: 'Townsmen & Rangaku Science',
        text: 'Peace fostered Genroku and Kasei townsman culture—kabuki, ukiyo-e, and high literacy at Terakoya schools. After Shogun Yoshimune relaxed non-Christian book bans in 1720, Rangaku Dutch learning produced Kaitai Shinsho (1774).',
        keyTerms: ['Terakoya Literacy', 'Rangaku', 'Kaitai Shinsho'],
      },
      {
        timeLabel: '0:45',
        durationSec: 15,
        heading: 'Atlantic & Industrial Revolutions',
        text: 'Meanwhile, the American and French Revolutions proclaimed citizen sovereignty, and Britain’s Industrial Revolution unleashed steamships and mechanized factories—dramatically tipping the balance of power in Asia.',
        keyTerms: ['Industrial Revolution', 'French Revolution', 'Steam Power'],
      },
      {
        timeLabel: '1:00',
        durationSec: 15,
        heading: 'Opium War to Black Ships',
        text: 'Britain’s defeat of Qing China in the 1840 Opium War alarmed Edo. When US Commodore Perry arrived in 1853, Japan signed the Kanagawa Treaty and the 1858 Ansei Unequal Treaties, triggering inflation and the Sonnō Jōi upheaval.',
        keyTerms: ['Opium War 1840', 'Perry 1853', 'Ansei Treaties'],
      },
      {
        timeLabel: '1:15',
        durationSec: 15,
        heading: 'Exam Takeaway',
        text: 'Key insight: Edo’s domestic market integration, high literacy, and Rangaku scientific readiness laid the crucial social foundation that allowed Meiji Japan to industrialize so rapidly.',
        keyTerms: ['Pre-Modern Foundation', 'Bakumatsu Crisis'],
      },
    ],
  },
  {
    eraId: 'modern',
    eraName: 'Modernization & Upheaval',
    jpName: '近代',
    totalSeconds: 90,
    subtitle: 'Meiji Nation-Building, Imperialism & World Wars',
    textbookRef: 'MEXT 歴史総合 (Meiji Restoration to 1945)',
    beats: [
      {
        timeLabel: '0:00',
        durationSec: 15,
        heading: 'Meiji Restoration & Centralization',
        text: 'In 1868, the Meiji government ended Tokugawa rule and abolished feudal domains (Haihan Chiken) in 1871. Under Fukoku Kyōhei—enrich the country, strengthen the army—it launched compulsory education, conscription, and land tax reform.',
        keyTerms: ['Meiji Restoration', 'Haihan Chiken', 'Fukoku Kyōhei'],
      },
      {
        timeLabel: '0:15',
        durationSec: 15,
        heading: 'Constitutionalism & Treaty Revision',
        text: 'Inspired by the Freedom and People’s Rights Movement and the Iwakura Mission’s lessons, Japan promulgated the Meiji Constitution in 1889 and opened the Imperial Diet in 1890—paving the way for the 1894 treaty agreeing to end extraterritoriality (effective 1899).',
        keyTerms: ['Meiji Constitution 1889', 'Iwakura Mission', 'Treaty Revision'],
      },
      {
        timeLabel: '0:30',
        durationSec: 15,
        heading: 'Imperialist Rivalries',
        text: 'Amid the global scramble for colonies, Japan fought the Sino-Japanese War (1894–95) and Russo-Japanese War (1904–05), securing the Anglo-Japanese Alliance and annexing Korea in 1910 while expanding heavy industry.',
        keyTerms: ['Sino-Japanese War', 'Russo-Japanese War', 'Anglo-Japanese Alliance'],
      },
      {
        timeLabel: '0:45',
        durationSec: 15,
        heading: 'WWI & Taishō Democracy',
        text: 'World War I triggered an export boom in Japan and ushered in the 1920s Versailles-Washington system of international cooperation, party cabinets, and universal male suffrage in 1925—paired with the Peace Preservation Law.',
        keyTerms: ['Versailles-Washington', 'Taishō Democracy', '1925 Suffrage'],
      },
      {
        timeLabel: '1:00',
        durationSec: 15,
        heading: '1929 Crash & Total War',
        text: 'The 1929 Great Depression and Western bloc economies shattered internationalism. The 1931 Manchurian Incident, 1937 Sino-Japanese War, and 1941 Pacific War plunged Asia and the world into devastating total war ending in August 1945.',
        keyTerms: ['Great Depression 1929', 'Manchurian Incident', 'WWII'],
      },
      {
        timeLabel: '1:15',
        durationSec: 15,
        heading: 'Exam Takeaway',
        text: 'Focus on turning points: 1868 centralization, 1889 constitutionalism, 1919 internationalism, and 1929 economic collapse—every domestic shift mirrored global geopolitical tides.',
        keyTerms: ['Global Causality', 'Modern Japan'],
      },
    ],
  },
  {
    eraId: 'contemporary',
    eraName: 'Contemporary Nexus',
    jpName: '現代',
    totalSeconds: 90,
    subtitle: 'Postwar Democracy, Cold War Miracle & Globalization',
    textbookRef: 'MEXT 歴史総合 (Postwar 1945 – 21st Century)',
    beats: [
      {
        timeLabel: '0:00',
        durationSec: 15,
        heading: 'Postwar Democratization',
        text: 'After 1945, Allied Occupation (GHQ) carried out sweeping democratization: women’s suffrage, zaibatsu dissolution, land reform, and the 1946 Constitution of Japan enshrining popular sovereignty, human rights, and Article 9 pacifism.',
        keyTerms: ['1946 Constitution', 'Land Reform', 'Popular Sovereignty'],
      },
      {
        timeLabel: '0:15',
        durationSec: 15,
        heading: 'Cold War & Reverse Course',
        text: 'As the Cold War intensified with the 1949 PRC founding and 1950 Korean War, US policy pivoted to rebuild Japan as an industrial ally. Korean War special procurements sparked rapid recovery, followed by the 1951 San Francisco Peace Treaty.',
        keyTerms: ['Cold War', 'Korean War Procurement', 'San Francisco Treaty'],
      },
      {
        timeLabel: '0:30',
        durationSec: 15,
        heading: 'High-Speed Economic Growth',
        text: 'From 1955 to 1973, cheap imported oil, Pacific belt factories, and the 1960 Income Doubling Plan propelled Japan to the world’s second-largest economy—symbolized by the 1964 Tokyo Olympics and Shinkansen.',
        keyTerms: ['Income Doubling Plan', '1964 Olympics', 'Shinkansen'],
      },
      {
        timeLabel: '0:45',
        durationSec: 15,
        heading: 'Oil Shocks & Plaza Accord',
        text: 'The 1973 Oil Shock ended high-speed growth, pushing Japanese firms into fuel-efficient cars and electronics. Trade friction with the US led to the 1985 Plaza Accord, yen appreciation, and the late-1980s asset bubble.',
        keyTerms: ['1973 Oil Shock', '1985 Plaza Accord', 'Asset Bubble'],
      },
      {
        timeLabel: '1:00',
        durationSec: 15,
        heading: 'Post-Cold War Globalization',
        text: 'After the 1989–1991 Cold War end, European integration (EU), East Asian industrial rise, and the digital internet revolution reshaped global supply chains while Japan faced demographic aging and post-bubble reforms.',
        keyTerms: ['End of Cold War', 'Globalization', 'Digital Era'],
      },
      {
        timeLabel: '1:15',
        durationSec: 15,
        heading: 'Exam Takeaway',
        text: 'Track the postwar arc: 1945 democratization → 1951 San Francisco system → 1955–73 high growth → 1973 Oil Shock pivot → post-Cold War multipolarity.',
        keyTerms: ['San Francisco System', 'Postwar Arc'],
      },
    ],
  },
];

// ==================== 8. EXAM TREND PREDICTOR ====================

export interface ExamTrendCard {
  id: string;
  title: string;
  jpTitle: string;
  eraId: string;
  theme: ThemeTag;
  frequencyPct: number;
  stars: 4 | 5;
  recentExams: string[];
  crossCulturalAngle: string;
  keyTerms: string[];
  practiceNodeId: string;
  relatedEssayId?: string;
}

export const EXAM_TRENDS: ExamTrendCard[] = [
  {
    id: 'trend_silver',
    title: 'Silver Trade & European Price Revolution',
    jpTitle: '世界銀流通と価格革命・一条鞭法',
    eraId: 'early-modern',
    theme: 'economy',
    frequencyPct: 94,
    stars: 5,
    recentExams: ['2025 共通テスト 歴史総合', '2024 東大世界史', '2024 早稲田'],
    crossCulturalAngle:
      'Connects Iwami Ginzan (Japan), Potosí (Americas), Ming China’s Single Whip Law, and European inflation in a single multi-source question.',
    keyTerms: ['石見銀山', 'ポトシ銀山', '一条鞭法', '価格革命'],
    practiceNodeId: 'jp_tanegashima',
    relatedEssayId: 'essay_silver_price',
  },
  {
    id: 'trend_treaties',
    title: 'Unequal Treaties & Meiji Constitutional Reforms',
    jpTitle: '不平等条約改正と立憲国家の形成',
    eraId: 'modern',
    theme: 'politics',
    frequencyPct: 92,
    stars: 5,
    recentExams: ['2025 共通テスト 日本史探究', '2025 京大日本史', '2024 慶應'],
    crossCulturalAngle:
      'Compares Japan’s treaty revision (extraterritoriality & tariff autonomy) with Ottoman Capitulations and Qing China’s Treaty of Nanjing.',
    keyTerms: ['安政の五カ国条約', '岩倉使節団', '領事裁判権', '大日本帝国憲法'],
    practiceNodeId: 'jp_meiji',
    relatedEssayId: 'essay_meiji_treaties',
  },
  {
    id: 'trend_depression',
    title: '1929 Great Depression & Manchurian Incident',
    jpTitle: '世界恐慌・ブロック経済と満州事変',
    eraId: 'modern',
    theme: 'economy',
    frequencyPct: 89,
    stars: 5,
    recentExams: ['2025 共通テスト 歴史総合', '2024 一橋大学', '2023 東大日本史'],
    crossCulturalAngle:
      'Tests data graphs of raw silk export collapse alongside British/French tariff blocs and the breakdown of the Versailles-Washington order.',
    keyTerms: ['世界恐慌', 'ブロック経済', '満州事変', '国際連盟脱退'],
    practiceNodeId: 'wd_interwar',
    relatedEssayId: 'essay_depression_manchuria',
  },
  {
    id: 'trend_four_portals',
    title: 'Edo "Four Portals" & East Asian Trade',
    jpTitle: '「鎖国」再考と四つの口・オランダ風説書',
    eraId: 'early-modern',
    theme: 'social',
    frequencyPct: 86,
    stars: 5,
    recentExams: ['2025 共通テスト 歴史総合', '2024 東大日本史'],
    crossCulturalAngle:
      'Reflects recent MEXT textbook revisions emphasizing Nagasaki, Tsushima, Satsuma, and Matsumae as active maritime/diplomatic gateways.',
    keyTerms: ['四つの口', '出島', '朝鮮通信使', '琉球王国', '松前藩'],
    practiceNodeId: 'jp_sakoku',
    relatedEssayId: 'essay_sakoku_four_portals',
  },
  {
    id: 'trend_ritsuryo',
    title: 'Tang Ritsuryō & East Asian Cultural Sphere',
    jpTitle: '東アジア文化圏と律令国家の形成',
    eraId: 'classical',
    theme: 'politics',
    frequencyPct: 83,
    stars: 4,
    recentExams: ['2024 共通テスト 日本史', '2024 阪大', '2023 京大'],
    crossCulturalAngle:
      'Maps Kanji, Buddhism, Confucianism, and Ritsuryō law across Tang China, Silla, Balhae, and Nara Japan after the 663 Battle of Baekgang.',
    keyTerms: ['白村江の戦い', '遣唐使', '大宝律令', '東アジア文化圏'],
    practiceNodeId: 'jp_taika',
    relatedEssayId: 'essay_ritsuryo_tang',
  },
  {
    id: 'trend_coldwar_miracle',
    title: 'Cold War Geopolitics & Postwar Economic Miracle',
    jpTitle: '冷戦構造・朝鮮特需と高度経済成長',
    eraId: 'contemporary',
    theme: 'economy',
    frequencyPct: 80,
    stars: 4,
    recentExams: ['2025 共通テスト 歴史総合', '2024 一橋大学'],
    crossCulturalAngle:
      'Links the 1950 Korean War, 1951 San Francisco Peace Treaty, 1960 Income Doubling Plan, and 1973 Oil Shock via primary statistics.',
    keyTerms: ['朝鮮特需', 'サンフランシスコ平和条約', '所得倍増計画', '石油危機'],
    practiceNodeId: 'jp_miracle',
  },
];

// ==================== 9. TEACH-BACK MODE ====================

export interface TeachBackConcept {
  id: string;
  label: string;
  patterns: string[];
  points: number;
}

export interface TeachBackScenario {
  id: string;
  eraId: string;
  theme: ThemeTag;
  studentName: string;
  studentJp: string;
  studentAvatar: string;
  studentPersona: string;
  topicTitle: string;
  naiveQuestion: string;
  guidedChips: Array<{
    label: string;
    snippet: string;
  }>;
  keyConcepts: TeachBackConcept[];
  misconceptionChecks: Array<{
    pattern: string;
    correction: string;
  }>;
  highScoreReaction: string;
  midScoreReaction: string;
  lowScoreReaction: string;
  followUpQuestion: string;
  textbookSummary: string;
}

export const TEACHBACK_SCENARIOS: TeachBackScenario[] = [
  {
    id: 'tb_sakoku',
    eraId: 'early-modern',
    theme: 'politics',
    studentName: 'Kenta',
    studentJp: '健太 (高1)',
    studentAvatar: '🧑‍🎓',
    studentPersona: 'Curious 1st-year high school student',
    topicTitle: 'Why did Edo Japan restrict foreign contact (Sakoku)?',
    naiveQuestion:
      'Wait—I heard Edo Japan totally closed its borders and hated all foreigners! Why did the shogunate do that, and did they really cut off the whole world?',
    guidedChips: [
      {
        label: '+ Mention Christianity Ban',
        snippet: 'The Tokugawa Bakufu feared Catholic missionaries and loyalty to foreign powers, especially after the Shimabara Rebellion (1637–38).',
      },
      {
        label: '+ Mention Trade Monopoly',
        snippet: 'By restricting overseas travel and Portuguese ships, the Bakufu monopolized trade profits instead of letting western daimyō grow too rich.',
      },
      {
        label: '+ Mention Four Portals',
        snippet: 'Japan was not totally isolated: it kept Four Portals open—Nagasaki (Dutch & Qing), Tsushima (Korea), Satsuma (Ryūkyū), and Matsumae (Ainu).',
      },
    ],
    keyConcepts: [
      { id: 'c_chr', label: 'Control / Ban of Christianity (禁教)', patterns: ['christian', 'catholic', 'missionary', 'shimabara', 'キリスト', '禁教', '島原'], points: 30 },
      { id: 'c_mono', label: 'Bakufu Trade Monopoly (貿易統制)', patterns: ['monopoly', 'control trade', 'daimyo', 'profit', 'bakufu', '統制', '独占', '幕府'], points: 30 },
      { id: 'c_portals', label: 'Not total isolation / Four Portals (四つの口・出島)', patterns: ['four portal', 'dejima', 'nagasaki', 'dutch', 'korea', 'ryukyu', 'not total', '四つの口', '出島', '長崎', 'オランダ', '朝鮮', '琉球'], points: 40 },
    ],
    misconceptionChecks: [
      {
        pattern: 'no trade at all',
        correction: 'Textbook Guardrail: Edo Japan never had "zero trade"—Dutch, Qing, Korean, Ryūkyūan, and Ainu exchanges remained active through the Four Portals.',
      },
    ],
    highScoreReaction:
      'Whoa, that makes SO much more sense! So it wasn’t just "hiding from the world"—it was a smart political strategy to ban Christianity, monopolize trade, and still get goods and news through the Four Portals!',
    midScoreReaction:
      'Ooh, I see part of it now! That explains the shogunate’s motives, though I’m still wondering which specific countries or portals stayed open during the Edo period.',
    lowScoreReaction:
      'Hmm, I’m still a bit confused! Could you explain *why* the Bakufu worried about European powers and whether Japan still traded with places like the Netherlands, Qing China, or Korea?',
    followUpQuestion: 'Follow-up thought: That must be why Dutch books (Rangaku) still reached Edo scholars later!',
    textbookSummary:
      'MEXT Textbook Consensus: The 1633–1639 maritime edicts aimed to enforce the Christian ban and centralize foreign trade under Bakufu control, while preserving diplomatic/commercial links through the Four Portals (Nagasaki, Tsushima, Satsuma, Matsumae).',
  },
  {
    id: 'tb_meiji',
    eraId: 'modern',
    theme: 'politics',
    studentName: 'Aoi',
    studentJp: '葵 (高3・受験生)',
    studentAvatar: '👩‍🎓',
    studentPersona: 'University entrance exam prep senior',
    topicTitle: 'Why did Meiji Japan abolish domains (Haihan Chiken) so fast?',
    naiveQuestion:
      'Why couldn’t the Meiji government just keep the Edo daimyō domains and modernize slowly? Why abolish over 260 domains in 1871?',
    guidedChips: [
      {
        label: '+ Fiscal Centralization',
        snippet: 'Under separate domains, taxes stayed local. Abolishing domains (Haihan Chiken) let the central government collect uniform land taxes to fund modernization.',
      },
      {
        label: '+ National Military & Law',
        snippet: 'To resist Western imperialism and revise unequal treaties, Japan needed one unified national army (conscription) and uniform modern laws.',
      },
      {
        label: '+ Imperial Guard Backing',
        snippet: 'The central government backed the decree with the Imperial Guard (Goshinpei) from Satsuma, Chōshū, and Tosa, while absorbing domain debts.',
      },
    ],
    keyConcepts: [
      { id: 'c_tax', label: 'Unified Taxation / Fiscal Control (財政統一・地租改正)', patterns: ['tax', 'finance', 'fiscal', 'revenue', 'budget', '税', '財政', '地租'], points: 35 },
      { id: 'c_cent', label: 'Centralized State / Unified Army & Law (中央集権・徴兵)', patterns: ['central', 'unified', 'army', 'conscription', 'law', 'prefecture', '中央集権', '徴兵', '全国', '県'], points: 35 },
      { id: 'c_ext', label: 'Foreign Pressure / Unequal Treaties (外圧・条約改正)', patterns: ['western', 'imperial', 'treaty', 'sovereignty', 'independence', '欧米', '不平等条約', '独立', '外圧'], points: 30 },
    ],
    misconceptionChecks: [
      {
        pattern: 'daimyo were executed',
        correction: 'Textbook Guardrail: Former daimyō were not executed; they were relieved of domain debts, granted stipends/bonds, and moved to Tokyo as peers (Kazoku).',
      },
    ],
    highScoreReaction:
      'Crystal clear! Without centralizing tax revenue, law, and the military into prefectures, Japan could never have funded Fukoku Kyōhei or convinced Western powers to revise the unequal treaties!',
    midScoreReaction:
      'Got it—that explains the central control part! Could you also tie in how unified taxation or Western treaty pressure made the reform so urgent?',
    lowScoreReaction:
      'I’m still not quite seeing the link to modernization. Think about taxes, the military, and Western pressure—how did replacing domains with prefectures solve those?',
    followUpQuestion: 'Next step: Right after Haihan Chiken came the 1873 Land Tax Reform (Chiso Kaisei) to stabilize cash revenue!',
    textbookSummary:
      'MEXT Textbook Consensus: Haihan Chiken (1871) replaced hereditary domains with centrally appointed prefectures, enabling uniform taxation (Chiso Kaisei), national conscription, and legal unity required for Meiji state-building.',
  },
  {
    id: 'tb_silver',
    eraId: 'feudal',
    theme: 'economy',
    studentName: 'Kenta',
    studentJp: '健太 (高1)',
    studentAvatar: '🧑‍🎓',
    studentPersona: 'Curious 1st-year high school student',
    topicTitle: 'How did silver connect Japan, China, and Europe in the 1500s?',
    naiveQuestion:
      'Our teacher said a silver mine in Shimane (Iwami Ginzan) was connected to Europe’s inflation and China’s taxes. How can one mine affect the whole world in the 1500s?',
    guidedChips: [
      {
        label: '+ Ming Silver Demand',
        snippet: 'Ming China adopted the Single Whip Law (一条鞭法), requiring taxes in silver, creating massive global demand for silver.',
      },
      {
        label: '+ Twin Silver Poles',
        snippet: 'Japan’s Iwami Ginzan (using Haifuki refining) and Spanish Potosí in South America supplied huge amounts of silver via Portuguese and Spanish ships.',
      },
      {
        label: '+ European Price Revolution',
        snippet: 'In Europe, the influx of American silver caused the Price Revolution—rising prices that weakened feudal lords and boosted merchants.',
      },
    ],
    keyConcepts: [
      { id: 'c_ming', label: 'Ming China & Single Whip Law (明・一条鞭法)', patterns: ['ming', 'china', 'single whip', 'tax', '明', '一条鞭法', '銀納'], points: 35 },
      { id: 'c_mines', label: 'Iwami Ginzan & Potosí / Maritime Trade (石見銀山・ポトシ)', patterns: ['iwami', 'potosi', 'potosí', 'portug', 'spanish', 'trade', '石見', 'ポトシ', '南蛮', '貿易'], points: 35 },
      { id: 'c_price', label: 'European Price Revolution / Inflation (価格革命)', patterns: ['price revolution', 'inflation', 'europe', 'prices', '価格革命', '物価', 'ヨーロッパ'], points: 30 },
    ],
    misconceptionChecks: [],
    highScoreReaction:
      'Mind blown! So Ming China’s silver tax acted like a giant economic magnet, pulling silver from both Japan’s Iwami Ginzan and South America’s Potosí while reshaping European prices too!',
    midScoreReaction:
      'Nice! I understand the trade flow better now—just make sure to connect both Ming China’s silver tax AND Europe’s Price Revolution!',
    lowScoreReaction:
      'Wait, I’m still missing how Japan, China, and Europe link up! Who demanded the silver for taxes, and what happened to prices in Europe?',
    followUpQuestion: 'Exam tip: Remember Haifuki (cupellation) for Iwami Ginzan and Mercury Amalgamation for Potosí!',
    textbookSummary:
      'MEXT Textbook Consensus: 16th-century global silver production (Iwami Ginzan & Potosí) integrated East Asian and Atlantic trade, supporting Ming China’s Single Whip Law while sparking Europe’s Price Revolution.',
  },
  {
    id: 'tb_depression',
    eraId: 'modern',
    theme: 'economy',
    studentName: 'Aoi',
    studentJp: '葵 (高3・受験生)',
    studentAvatar: '👩‍🎓',
    studentPersona: 'University entrance exam prep senior',
    topicTitle: 'How did the 1929 US stock crash lead to the Manchurian Incident?',
    naiveQuestion:
      'New York is on the other side of the planet! Why did the 1929 Wall Street Crash trigger Japan’s military takeover of Manchuria in 1931?',
    guidedChips: [
      {
        label: '+ Silk Export Collapse',
        snippet: 'Japan depended heavily on exporting raw silk to the United States; when the US crashed, rural Japanese farmers fell into the Shōwa Depression.',
      },
      {
        label: '+ Western Bloc Economies',
        snippet: 'Britain and France raised tariffs and built exclusive bloc economies with their colonies, shutting out Japanese exports.',
      },
      {
        label: '+ Kwantung Army Expansion',
        snippet: 'Arguing Manchuria was Japan’s economic lifeline for resources and markets, the Kwantung Army staged the 1931 Manchurian Incident.',
      },
    ],
    keyConcepts: [
      { id: 'c_silk', label: 'US Silk Export Collapse / Shōwa Depression (生糸輸出・昭和恐慌)', patterns: ['silk', 'export', 'farmer', 'rural', 'showa', 'shōwa', '生糸', '輸出', '昭和恐慌', '農村'], points: 35 },
      { id: 'c_bloc', label: 'Bloc Economies / Tariffs (ブロック経済・保護貿易)', patterns: ['bloc', 'tariff', 'colon', 'market', 'ブロック経済', '関税', '植民地'], points: 35 },
      { id: 'c_army', label: 'Kwantung Army / Resources & Lifeline (関東軍・資源・生命線)', patterns: ['kwantung', 'resource', 'lifeline', 'army', 'manchukuo', '関東軍', '資源', '生命線', '満州'], points: 30 },
    ],
    misconceptionChecks: [],
    highScoreReaction:
      'That chain of causality is exam-ready! US crash → silk collapse → Western tariff blocs → Kwantung Army seizing Manchuria for resources. I won’t miss this on the Common Test!',
    midScoreReaction:
      'Good connection! To get full marks on a university essay, try mentioning both the raw silk export shock AND Western bloc economies.',
    lowScoreReaction:
      'Hmm, how did the US crash actually hit Japanese livelihoods and trade? Think about what Japan exported to America and how Britain/France reacted!',
    followUpQuestion: 'Remember: Following the Lytton Report, Japan withdrew from the League of Nations in 1933.',
    textbookSummary:
      'MEXT Textbook Consensus: The 1929 Great Depression triggered Japan’s Shōwa Depression via falling silk exports; combined with Western bloc economies, it fueled military expansion in the 1931 Manchurian Incident.',
  },
];

// ==================== INITIAL DIAGNOSTIC WEAKNESS SEED ====================

export const DEFAULT_WEAKNESS_PROFILE = {
  byEra: {
    prehistoric: { correct: 7, attempts: 9, totalRecallSec: 54 }, // 78% (6.0s)
    classical: { correct: 9, attempts: 11, totalRecallSec: 68 }, // 82% (6.2s)
    feudal: { correct: 6, attempts: 11, totalRecallSec: 108 }, // 55% (9.8s) - Weak!
    'early-modern': { correct: 5, attempts: 11, totalRecallSec: 124 }, // 45% (11.3s) - Critical!
    modern: { correct: 6, attempts: 12, totalRecallSec: 126 }, // 50% (10.5s) - Weak!
    contemporary: { correct: 5, attempts: 7, totalRecallSec: 52 }, // 71% (7.4s)
  },
  byTheme: {
    politics: { correct: 12, attempts: 16, totalRecallSec: 108 }, // 75%
    economy: { correct: 6, attempts: 13, totalRecallSec: 145 }, // 46% - Critical!
    social: { correct: 8, attempts: 12, totalRecallSec: 94 }, // 67%
    religion: { correct: 5, attempts: 9, totalRecallSec: 88 }, // 56% - Weak!
    science: { correct: 7, attempts: 10, totalRecallSec: 72 }, // 70%
  },
};

export const ERA_GEO_CENTERS: Record<string, { lat: number; lon: number; label: string }> = {
  prehistoric: { lat: 36.5, lon: 138.0, label: 'Prehistoric & Ancient' },
  classical: { lat: 34.7, lon: 118.0, label: 'Classical Silk Roads' },
  feudal: { lat: 37.5, lon: 126.0, label: 'Feudal & Sengoku' },
  'early-modern': { lat: 33.0, lon: 131.5, label: 'Edo & Global Silver' },
  modern: { lat: 41.5, lon: 135.0, label: 'Modern Upheaval' },
  contemporary: { lat: 35.7, lon: 140.0, label: 'Contemporary Nexus' },
};
