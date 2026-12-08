import { rb } from '../textEngine';
import { RubySegment, TargetExamPresetId, TrackType } from '../types';

// ============================================================================
// FEATURE 1: MULTI-PERSPECTIVE LENS (多角歴史視点レンズ)
// ============================================================================

export interface PerspectiveMapLabel {
  region: string;
  label: string;
  jpLabel: RubySegment[];
  lat: number;
  lon: number;
  colorHex: number;
}

export interface PerspectiveViewpoint {
  id: string;
  name: string;
  jpName: RubySegment[];
  icon: string;
  roleBadge: string;
  factionColor: string;
  colorHex: number;
  quoteHtml: string;
  quoteSource: string;
  strategicObjectives: string[];
  blindSpotHtml: string;
  mapFocus: { lat: number; lon: number; dist: number };
  mapLabels: PerspectiveMapLabel[];
  arcs: Array<{ latA: number; lonA: number; latB: number; lonB: number; colorHex: number }>;
}

export interface PerspectiveEventCase {
  id: string;
  year: number;
  yearLabel: string;
  title: string;
  jpTitle: RubySegment[];
  eraTag: string;
  summaryHtml: string;
  viewpoints: PerspectiveViewpoint[];
  comprehension: {
    promptHtml: string;
    options: string[];
    correctIndex: number;
    explanationHtml: string;
    shardsReward: number;
  };
}

export const PERSPECTIVE_EVENTS: PerspectiveEventCase[] = [
  {
    id: 'ev_opium_war',
    year: 1840,
    yearLabel: '1840–1842 CE',
    title: 'The First Opium War & East Asian Shockwave',
    jpTitle: [
      { text: 'アヘン' },
      { text: '戦争', ruby: 'せんそう' },
      { text: 'と' },
      { text: '東アジア', ruby: 'ひがしアジア' },
    ],
    eraTag: '19th c. Cross-Border Pivot',
    summaryHtml: `Britain’s steam-powered clash with the ${rb('清', 'しん')} Dynasty shattered the Sino-centric tribute order and alarmed ${rb('江戸幕府', 'えどばくふ')} strategists watching from Nagasaki.`,
    viewpoints: [
      {
        id: 'vp_qing',
        name: 'Qing Dynasty Court (Lin Zexu)',
        jpName: [{ text: '清朝', ruby: 'しんちょう' }, { text: '・' }, { text: '林則徐', ruby: 'りんそくじょ' }],
        icon: '🐉',
        roleBadge: 'IMPERIAL COMMISSIONER',
        factionColor: '#F3E5AB',
        colorHex: 0xf3e5ab,
        quoteHtml: `“How can we allow this poison to drain our empire’s ${rb('銀', 'ぎん')} (silver) and weaken our subjects? If your queen forbids it at home, why ship it to Canton?”`,
        quoteSource: 'Adapted from Lin Zexu’s 1839 Letter to Queen Victoria',
        strategicObjectives: [
          `Halt silver outflow (${rb('銀流出', 'ぎんりゅうしゅつ')}) inflating peasant copper-to-silver tax burdens`,
          `Enforce Canton System (${rb('広東貿易体制', 'かんとんぼうえきたいせい')}) sovereignty at Humen`,
          'Defend tributary hierarchy against barbarian gunboats',
        ],
        blindSpotHtml: 'Underestimated industrial steamships (like the ironclad <i>Nemesis</i>) and British parliamentary willingness to wage war over free-trade indemnities.',
        mapFocus: { lat: 24.5, lon: 114.0, dist: 4.8 },
        mapLabels: [
          { region: 'Canton (Guangzhou)', label: 'Confiscation & Humen Burn (1839)', jpLabel: [{ text: '虎門', ruby: 'こもん' }], lat: 23.1, lon: 113.3, colorHex: 0xf3e5ab },
          { region: 'Beijing', label: 'Daoguang Imperial Court', jpLabel: [{ text: '北京朝廷', ruby: 'ペキンちょうてい' }], lat: 39.9, lon: 116.4, colorHex: 0xd4af37 },
          { region: 'Nanjing', label: 'Forced Treaty Port Cession (1842)', jpLabel: [{ text: '南京条約', ruby: 'なんきんじょうやく' }], lat: 32.1, lon: 118.8, colorHex: 0xff5f7e },
        ],
        arcs: [
          { latA: 39.9, lonA: 116.4, latB: 23.1, lonB: 113.3, colorHex: 0xf3e5ab },
          { latA: 23.1, lonA: 113.3, latB: 32.1, lonB: 118.8, colorHex: 0xff5f7e },
        ],
      },
      {
        id: 'vp_british_merchant',
        name: 'British Canton Merchant',
        jpName: [{ text: 'イギリス', ruby: '' }, { text: '商人', ruby: 'しょうにん' }],
        icon: '⚓',
        roleBadge: 'FREE-TRADE SYNDICATE',
        factionColor: '#00F0FF',
        colorHex: 0x00f0ff,
        quoteHtml: `“Tea flows from Canton to London, yet the Cohong refuse our Lancashire textiles. Only Bengal opium balances the ${rb('三角貿易', 'さんかくぼうえき')} ledger—and we demand open treaty ports!”`,
        quoteSource: 'Canton Chamber of Commerce Petition to Parliament (1839)',
        strategicObjectives: [
          'Reverse Britain’s massive silver deficit caused by Chinese tea & silk imports',
          `Abolish the Cohong (${rb('公行', 'こうこう')}) monopoly and secure Hong Kong as a deep-water entrepôt`,
          `Obtain low fixed tariffs and extraterritoriality (${rb('領事裁判権', 'りょうじさいばんけん')})`,
        ],
        blindSpotHtml: 'Framed illicit narcotics smuggling as "free trade," dismissing the devastating social and fiscal toll inside Qing provinces.',
        mapFocus: { lat: 22.3, lon: 88.0, dist: 5.8 },
        mapLabels: [
          { region: 'Bengal (Calcutta)', label: 'East India Co. Opium Auctions', jpLabel: [{ text: 'ベンガル', ruby: '' }], lat: 22.6, lon: 88.4, colorHex: 0x00f0ff },
          { region: 'Hong Kong', label: 'Ceded Deep-Water Crown Port', jpLabel: [{ text: '香港割譲', ruby: 'ホンコンかつじょう' }], lat: 22.3, lon: 114.2, colorHex: 0x2ce69b },
          { region: 'London', label: 'Lancashire Textile & Tea Hub', jpLabel: [{ text: 'ロンドン', ruby: '' }], lat: 51.5, lon: -0.1, colorHex: 0x00f0ff },
        ],
        arcs: [
          { latA: 51.5, lonA: -0.1, latB: 22.6, lonB: 88.4, colorHex: 0x00f0ff },
          { latA: 22.6, lonA: 88.4, latB: 22.3, lonB: 114.2, colorHex: 0x2ce69b },
        ],
      },
      {
        id: 'vp_tokugawa',
        name: 'Tokugawa Shogunate Observer',
        jpName: [{ text: '江戸幕府', ruby: 'えどばくふ' }, { text: '・' }, { text: '海防掛', ruby: 'かいぼうがかり' }],
        icon: '🏯',
        roleBadge: 'SAKOKU INTELLIGENCE',
        factionColor: '#C084FC',
        colorHex: 0xc084fc,
        quoteHtml: `“News arrives via ${rb('オランダ風説書', 'オランダふうせつがき')} at Dejima: mighty Qing fell in two years! We must immediately relax the ${rb('異国船打払令', 'いこくせんうちはらいれい')} lest British warships turn toward Edo.”`,
        quoteSource: 'Bakufu Council Minutes leading to the 1842 Fuel & Water Supply Edict (薪水給与令)',
        strategicObjectives: [
          `Pivot from 1825 Shell-and-Repel Edict to 1842 ${rb('薪水給与令', 'しんすいきゅうよれい')} to avoid provoking Britain`,
          'Study Western gunnery (Takashima Shūhan) and coastal fortifications around Edo Bay',
          'Preserve domestic stability amid Tenpō Reforms without exposing shogunal weakness',
        ],
        blindSpotHtml: 'Assumed diplomatic delay and coastal batteries could indefinitely hold off steam-age Western navies without systemic political reform.',
        mapFocus: { lat: 33.0, lon: 132.0, dist: 4.8 },
        mapLabels: [
          { region: 'Nagasaki (Dejima)', label: 'Dutch Intelligence Reports Arrive', jpLabel: [{ text: '長崎出島', ruby: 'ながさきでじま' }], lat: 32.7, lon: 129.9, colorHex: 0xc084fc },
          { region: 'Edo', label: '1842 Shinsui Kyūyorei Issued', jpLabel: [{ text: '江戸幕府', ruby: 'えどばくふ' }], lat: 35.7, lon: 139.7, colorHex: 0xf3e5ab },
          { region: 'Shanghai / Canton', label: 'Warning Mirror: Qing Defeat', jpLabel: [{ text: '清の敗戦', ruby: 'しんのはいせん' }], lat: 31.2, lon: 121.5, colorHex: 0xff5f7e },
        ],
        arcs: [
          { latA: 31.2, lonA: 121.5, latB: 32.7, lonB: 129.9, colorHex: 0xc084fc },
          { latA: 32.7, lonA: 129.9, latB: 35.7, lonB: 139.7, colorHex: 0xf3e5ab },
        ],
      },
      {
        id: 'vp_townsfolk',
        name: 'Pearl River Local Townsfolk',
        jpName: [{ text: '広東', ruby: 'カントン' }, { text: 'の' }, { text: '民衆', ruby: 'みんしゅう' }],
        icon: '🏮',
        roleBadge: 'LOCAL COMMUNITIES',
        factionColor: '#2CE69B',
        colorHex: 0x2ce69b,
        quoteHtml: `“Silver prices double in the market while foreign soldiers march past Sanyuanli. Neither the mandarin’s tax collector nor the foreign merchant asks how our rice fields survive.”`,
        quoteSource: 'Canton Village Militia Proclamation (Sanyuanli, 1841)',
        strategicObjectives: [
          'Survive copper-to-silver exchange shock doubling effective land taxes',
          'Defend local villages (e.g., Sanyuanli militia) when imperial garrisons collapse',
          'Adapt livelihoods as trade shifts northward from Canton to Shanghai',
        ],
        blindSpotHtml: 'Local resistance could not overturn the structural treaty system, fueling long-term unrest that soon erupted in the Taiping Rebellion (1851).',
        mapFocus: { lat: 24.5, lon: 115.0, dist: 4.6 },
        mapLabels: [
          { region: 'Sanyuanli (Canton)', label: 'Local Village Self-Defense', jpLabel: [{ text: '三元里', ruby: 'さんげんり' }], lat: 23.2, lon: 113.2, colorHex: 0x2ce69b },
          { region: 'Guangxi', label: 'Postwar Unemployment → Taiping Seeds', jpLabel: [{ text: '太平天国前夜', ruby: 'たいへいてんごくぜんや' }], lat: 23.8, lon: 108.3, colorHex: 0xffb000 },
        ],
        arcs: [
          { latA: 23.2, lonA: 113.2, latB: 23.8, lonB: 108.3, colorHex: 0x2ce69b },
        ],
      },
    ],
    comprehension: {
      promptHtml: `Synthesizing all 4 perspectives: Why did the 1840–1842 Opium War directly trigger the Tokugawa Shogunate’s 1842 ${rb('薪水給与令', 'しんすいきゅうよれい')} (Fuel & Water Supply Edict)?`,
      options: [
        'Dutch intelligence reports from Dejima showed Qing China’s rapid naval defeat, convincing Edo that firing on foreign ships risked a similar war',
        'Britain signed a formal military alliance with the Tokugawa Shogunate against Canton merchants',
        'Pearl River townsfolk emigrated to Nagasaki and demanded open treaty ports',
        'The Qing court ordered Japan to abolish Sakoku immediately',
      ],
      correctIndex: 0,
      explanationHtml: `Through ${rb('オランダ風説書', 'オランダふうせつがき')}, Tokugawa officials realized Britain’s steam navy had overwhelmed Qing defenses—prompting Edo to soften the 1825 Shell-and-Repel Edict into the 1842 ${rb('薪水給与令', 'しんすいきゅうよれい')}.`,
      shardsReward: 95,
    },
  },
  {
    id: 'ev_perry_arrival',
    year: 1853,
    yearLabel: '1853–1854 CE',
    title: 'Commodore Perry’s Black Ships & Uraga',
    jpTitle: [
      { text: 'ペリー' },
      { text: '来航', ruby: 'らいこう' },
      { text: 'と' },
      { text: '開国', ruby: 'かいこく' },
    ],
    eraTag: 'Bakumatsu Global Collision',
    summaryHtml: `Four U.S. steam warships steamed into ${rb('浦賀', 'うらが')} in July 1853, transforming Edo’s domestic politics while connecting Japan to Pacific whaling and trans-oceanic steam routes.`,
    viewpoints: [
      {
        id: 'vp_perry_bakufu',
        name: 'Tokugawa Shogunate (Abe Masahiro)',
        jpName: [{ text: '幕府老中', ruby: 'ばくふろうじゅう' }, { text: '・' }, { text: '阿部正弘', ruby: 'あべまさひろ' }],
        icon: '🏯',
        roleBadge: 'SHOGUNAL CABINET',
        factionColor: '#F3E5AB',
        colorHex: 0xf3e5ab,
        quoteHtml: `“If we refuse and war breaks out, Edo’s coastal rice supply will be cut off overnight. Yet if we sign alone, tozama daimyo will accuse us of betraying ancestral law—we must consult all lords.”`,
        quoteSource: 'Senior Councilor Abe Masahiro’s 1853 Circular to Daimyo',
        strategicObjectives: [
          `Avoid a Qing-style war by granting limited provisioning ports (${rb('下田', 'しもだ')}・${rb('箱館', 'はこだて')})`,
          'Build Odaiba sea forts and buy time to modernize coastal artillery',
          'Solicit daimyo & Imperial Court advice—unintentionally breaking Bakufu monopoly on foreign policy',
        ],
        blindSpotHtml: 'Consulting outside daimyo and the Kyoto Imperial Court shattered the Bakufu’s exclusive authority, catalyzing the Sonnō-Jōi movement.',
        mapFocus: { lat: 35.3, lon: 139.5, dist: 4.5 },
        mapLabels: [
          { region: 'Uraga / Edo Bay', label: 'Black Ships Anchor (1853)', jpLabel: [{ text: '浦賀沖', ruby: 'うらがおき' }], lat: 35.2, lon: 139.7, colorHex: 0xf3e5ab },
          { region: 'Kyoto', label: 'Imperial Court Consulted', jpLabel: [{ text: '京都朝廷', ruby: 'きょうとちょうてい' }], lat: 35.0, lon: 135.8, colorHex: 0xc084fc },
          { region: 'Shimoda & Hakodate', label: '1854 Treaty of Kanagawa Ports', jpLabel: [{ text: '下田・箱館', ruby: 'しもだ・はこだて' }], lat: 41.8, lon: 140.7, colorHex: 0x00f0ff },
        ],
        arcs: [
          { latA: 35.2, lonA: 139.7, latB: 35.0, lonB: 135.8, colorHex: 0xf3e5ab },
          { latA: 35.2, lonA: 139.7, latB: 41.8, lonB: 140.7, colorHex: 0x00f0ff },
        ],
      },
      {
        id: 'vp_perry_us',
        name: 'U.S. East India Squadron (Perry)',
        jpName: [{ text: 'アメリカ', ruby: '' }, { text: '東インド艦隊', ruby: 'ひがしインドかんたい' }],
        icon: '🚢',
        roleBadge: 'PACIFIC STEAM STRATEGY',
        factionColor: '#00F0FF',
        colorHex: 0x00f0ff,
        quoteHtml: `“With California annexed in 1848, steamships crossing from San Francisco to Shanghai need coal depots and safe harbors for shipwrecked whalers right on Japan’s doorstep.”`,
        quoteSource: 'President Fillmore’s Diplomatic Instructions to Commodore Perry (1852)',
        strategicObjectives: [
          'Secure Pacific coaling stations between San Francisco and newly opened Chinese treaty ports',
          'Guarantee humane treatment for American whalers wrecked in the North Pacific',
          'Demonstrate industrial prestige via miniature telegraph & steam locomotive gifts',
        ],
        blindSpotHtml: 'Overlooked deep internal Japanese debates over sovereignty, setting the stage for unequal treaty grievances (1858) that took decades to revise.',
        mapFocus: { lat: 32.0, lon: 165.0, dist: 6.2 },
        mapLabels: [
          { region: 'San Francisco', label: 'California Gold & Steam Hub', jpLabel: [{ text: 'サンフランシスコ', ruby: '' }], lat: 37.8, lon: -122.4, colorHex: 0x00f0ff },
          { region: 'Okinawa (Ryukyu)', label: 'Perry’s Coaling Staging Base', jpLabel: [{ text: '琉球那覇', ruby: 'りゅうきゅうなは' }], lat: 26.2, lon: 127.7, colorHex: 0x2ce69b },
          { region: 'Uraga', label: 'Kanagawa Treaty Signed (1854)', jpLabel: [{ text: '横浜・神奈川', ruby: 'よこはま・かながわ' }], lat: 35.4, lon: 139.6, colorHex: 0xf3e5ab },
        ],
        arcs: [
          { latA: 37.8, lonA: -122.4, latB: 35.4, lonB: 139.6, colorHex: 0x00f0ff },
          { latA: 26.2, lonA: 127.7, latB: 35.4, lonB: 139.6, colorHex: 0x2ce69b },
        ],
      },
      {
        id: 'vp_perry_townsfolk',
        name: 'Edo & Uraga Townsfolk (Chōnin)',
        jpName: [{ text: '江戸', ruby: 'えど' }, { text: '・' }, { text: '浦賀', ruby: 'うらが' }, { text: 'の' }, { text: '町人', ruby: 'ちょうにん' }],
        icon: '🗞️',
        roleBadge: 'URBAN PUBLIC & KAWARABAN',
        factionColor: '#2CE69B',
        colorHex: 0x2ce69b,
        quoteHtml: `“${rb('泰平', 'たいへい')}の眠りを覚ます上喜撰（蒸気船）、たった四杯で夜も寝られず！” — Just four cups of ‘Jōkisen’ tea (steamships) broke our peaceful sleep!`,
        quoteSource: 'Famous 1853 Edo Satirical Kyōka Poem & Kawaraban Broadsheet',
        strategicObjectives: [
          'Follow breaking news via woodblock broadsheets (瓦版) despite Bakufu censorship',
          'Cope with sudden inflation as silk & gold flowed out after 1859 open-port trade',
          'Watch samurai armor-makers boom while everyday rice prices spiked',
        ],
        blindSpotHtml: 'Satirical humor masked real economic anxiety that soon triggered urban rice riots (打ちこわし) across Edo and Osaka.',
        mapFocus: { lat: 35.6, lon: 139.7, dist: 4.3 },
        mapLabels: [
          { region: 'Edo (Nihonbashi)', label: 'Kawaraban Broadsheets & Price Surge', jpLabel: [{ text: '瓦版流行', ruby: 'かわらばんりゅうこう' }], lat: 35.68, lon: 139.77, colorHex: 0x2ce69b },
          { region: 'Yokohama', label: 'Silk Export Boom (Post-1859)', jpLabel: [{ text: '横浜生糸貿易', ruby: 'よこはまきいとぼうえき' }], lat: 35.44, lon: 139.64, colorHex: 0xf3e5ab },
        ],
        arcs: [
          { latA: 35.44, lonA: 139.64, latB: 35.68, lonB: 139.77, colorHex: 0x2ce69b },
        ],
      },
    ],
    comprehension: {
      promptHtml: `How did the U.S. strategic motive in 1853 differ from the earlier European spice-trade era—and how did Edo’s domestic response reshape Japanese politics?`,
      options: [
        'The U.S. prioritized Pacific steam coaling stations & whaler shelter after acquiring California; Abe Masahiro’s consultation of daimyo weakened the Bakufu’s exclusive rule',
        'The U.S. sought only to conquer Kyoto militarily; the Bakufu abolished the shogunate in 1853',
        'Edo townsfolk demanded immediate military alliance with Russia',
        'Perry arrived to sign a treaty with the Qing Emperor in Osaka',
      ],
      correctIndex: 0,
      explanationHtml: `California’s 1848 acquisition made Japan a vital coaling stepping-stone to China, while Abe Masahiro’s unprecedented consultation of daimyo opened national politics to outside domains like Satsuma and Chōshū.`,
      shardsReward: 95,
    },
  },
  {
    id: 'ev_wwi_1914',
    year: 1914,
    yearLabel: '1914–1919 CE',
    title: 'World War I & The East Asian Power Shift',
    jpTitle: [
      { text: '第一次世界大戦', ruby: 'だいいちじせかいたいせん' },
      { text: 'と' },
      { text: '東アジア', ruby: 'ひがしアジア' },
    ],
    eraTag: 'Global Total War',
    summaryHtml: `While Europe bled in trench warfare, ${rb('第一次世界大戦', 'だいいちじせかいたいせん')} triggered Japan’s export boom, the Twenty-One Demands, and anti-imperial movements across Asia.`,
    viewpoints: [
      {
        id: 'vp_wwi_jp',
        name: 'Imperial Japanese Cabinet (Ōkuma)',
        jpName: [{ text: '大隈重信内閣', ruby: 'おおくましげのぶないかく' }],
        icon: '🏛️',
        roleBadge: 'ALLIED PACIFIC POWER',
        factionColor: '#F3E5AB',
        colorHex: 0xf3e5ab,
        quoteHtml: `“Invoking the ${rb('日英同盟', 'にちえいどうめい')}, we will seize German Qingdao and Pacific islands—this European war is a ‘once-in-a-lifetime opportunity’ to expand our economic footing in Asia.”`,
        quoteSource: 'Genrō Inoue Kaoru & Cabinet Deliberations (August 1914)',
        strategicObjectives: [
          'Capture German concessions in Shandong (Qingdao) and Micronesia',
          `Present the ${rb('二十一カ条の要求', 'にじゅういっかじょうのようきゅう')} (1915) while European rivals are tied down`,
          'Transform Japan from a debtor nation into a major industrial creditor via wartime export boom (大戦景気)',
        ],
        blindSpotHtml: 'Aggressive diplomacy alienated Chinese nationalists and worried the United States, setting up postwar friction at Versailles and Washington.',
        mapFocus: { lat: 35.5, lon: 130.0, dist: 5.0 },
        mapLabels: [
          { region: 'Tokyo', label: 'Wartime Industrial Export Boom', jpLabel: [{ text: '大戦景気', ruby: 'たいせんけいき' }], lat: 35.7, lon: 139.7, colorHex: 0xf3e5ab },
          { region: 'Qingdao (Shandong)', label: 'German Base Captured (1914)', jpLabel: [{ text: '青島攻略', ruby: 'チンタオこうりゃく' }], lat: 36.1, lon: 120.4, colorHex: 0xff5f7e },
          { region: 'South Seas Mandate', label: 'Former German Micronesia', jpLabel: [{ text: '南洋群島', ruby: 'なんようぐんとう' }], lat: 15.2, lon: 145.7, colorHex: 0x00f0ff },
        ],
        arcs: [
          { latA: 35.7, lonA: 139.7, latB: 36.1, lonB: 120.4, colorHex: 0xf3e5ab },
          { latA: 35.7, lonA: 139.7, latB: 15.2, lonB: 145.7, colorHex: 0x00f0ff },
        ],
      },
      {
        id: 'vp_wwi_china',
        name: 'Chinese Republic Students & Citizens',
        jpName: [{ text: '中華民国', ruby: 'ちゅうかみんこく' }, { text: 'の' }, { text: '学生', ruby: 'がくせい' }],
        icon: '📣',
        roleBadge: 'NATIONAL SOVEREIGNTY',
        factionColor: '#2CE69B',
        colorHex: 0x2ce69b,
        quoteHtml: `“We sent 140,000 laborers to aid the Allies in Europe, trusting Wilson’s ${rb('民族自決', 'みんぞくじけつ')}. Yet Versailles hands Shandong to Japan instead of returning it to China!”`,
        quoteSource: 'May Fourth Movement Student Manifesto (Beijing, 1919)',
        strategicObjectives: [
          'Reject the Twenty-One Demands and reclaim sovereign control of Shandong',
          'Mobilize students, merchants, and workers in the 1919 May Fourth Movement (五・四運動)',
          'Modernize society through the New Culture Movement',
        ],
        blindSpotHtml: 'Internal warlord fragmentation limited the Beijing government’s diplomatic leverage at Paris despite overwhelming public mobilization.',
        mapFocus: { lat: 36.0, lon: 116.5, dist: 4.8 },
        mapLabels: [
          { region: 'Beijing', label: 'May Fourth Protests (1919)', jpLabel: [{ text: '五・四運動', ruby: 'ごしうんどう' }], lat: 39.9, lon: 116.4, colorHex: 0x2ce69b },
          { region: 'Shandong', label: 'Sovereignty Dispute at Versailles', jpLabel: [{ text: '山東省権益', ruby: 'さんとうしょうけんえき' }], lat: 36.1, lon: 120.4, colorHex: 0xff5f7e },
        ],
        arcs: [
          { latA: 39.9, lonA: 116.4, latB: 36.1, lonB: 120.4, colorHex: 0x2ce69b },
        ],
      },
      {
        id: 'vp_wwi_europe',
        name: 'European Front & Allied Diplomats',
        jpName: [{ text: 'ヨーロッパ', ruby: '' }, { text: '戦線', ruby: 'せんせん' }, { text: '・' }, { text: '連合国', ruby: 'れんごうこく' }],
        icon: '⚔️',
        roleBadge: 'WESTERN FRONT & VERSAILLES',
        factionColor: '#00F0FF',
        colorHex: 0x00f0ff,
        quoteHtml: `“Industrialized ${rb('総力戦', 'そうりょくせん')} (total war) exhausts Britain and France. We need Japanese destroyers escorting Mediterranean convoys—even as our empires strain to survive.”`,
        quoteSource: 'Allied Naval & Paris Peace Conference Memoranda (1917–1919)',
        strategicObjectives: [
          'Break trench stalemate on the Western Front using tanks, aircraft, and home-front mobilization',
          'Secure global sea lanes with Allied & Japanese naval escorts',
          'Redraw Europe via the Treaty of Versailles and League of Nations (1919–1920)',
        ],
        blindSpotHtml: 'Applying self-determination selectively to Europe while keeping colonies in Asia and Africa sparked worldwide anti-colonial backlash.',
        mapFocus: { lat: 48.5, lon: 4.5, dist: 5.0 },
        mapLabels: [
          { region: 'Western Front', label: 'Industrial Trench Warfare', jpLabel: [{ text: '西部戦線', ruby: 'せいぶせんせん' }], lat: 49.5, lon: 3.5, colorHex: 0xff5f7e },
          { region: 'Paris / Versailles', label: '1919 Peace Treaty & League', jpLabel: [{ text: 'ヴェルサイユ条約', ruby: 'ヴェルサイユじょうやく' }], lat: 48.8, lon: 2.3, colorHex: 0x00f0ff },
        ],
        arcs: [
          { latA: 48.8, lonA: 2.3, latB: 36.1, lonB: 120.4, colorHex: 0x00f0ff },
        ],
      },
      {
        id: 'vp_wwi_jp_townsfolk',
        name: 'Japanese Urban Workers & Housewives',
        jpName: [{ text: '日本', ruby: 'にほん' }, { text: 'の' }, { text: '市民', ruby: 'しみん' }, { text: '・' }, { text: '米騒動', ruby: 'こめそうどう' }],
        icon: '🍚',
        roleBadge: 'HOME-FRONT INFLATION',
        factionColor: '#C084FC',
        colorHex: 0xc084fc,
        quoteHtml: `“Shipping magnates (${rb('成金', 'なりきん')}) burn 100-yen bills for light, while rice prices triple ahead of the Siberian Intervention! In Toyama, we women refuse to let rice leave the port.”`,
        quoteSource: '1918 Toyama Fishing-Village Petition (Kome Sōdō / Rice Riots)',
        strategicObjectives: [
          'Demand affordable rice prices amid wartime inflation and speculative hoarding',
          'Push for party cabinets (Hara Takashi) and universal suffrage (Taishō Democracy)',
          'Organize labor and tenant unions to share industrial growth',
        ],
        blindSpotHtml: 'While the Rice Riots toppled the Terauchi cabinet and ushered in Japan’s first full party cabinet, postwar deflation in 1920 hit workers even harder.',
        mapFocus: { lat: 36.7, lon: 137.4, dist: 4.6 },
        mapLabels: [
          { region: 'Toyama', label: '1918 Rice Riots Begin', jpLabel: [{ text: '富山・米騒動', ruby: 'とやま・こめそうどう' }], lat: 36.7, lon: 137.2, colorHex: 0xc084fc },
          { region: 'Tokyo', label: 'Hara Takashi Party Cabinet', jpLabel: [{ text: '原敬内閣', ruby: 'はらたかしないかく' }], lat: 35.7, lon: 139.7, colorHex: 0xf3e5ab },
        ],
        arcs: [
          { latA: 36.7, lonA: 137.2, latB: 35.7, lonB: 139.7, colorHex: 0xc084fc },
        ],
      },
    ],
    comprehension: {
      promptHtml: `Viewing WWI simultaneously from Tokyo, Beijing, Toyama, and Versailles: Which dual consequence best captures Japan’s wartime experience (1914–1919)?`,
      options: [
        'Export-driven industrial boom & Shandong gains abroad, paired with severe domestic rice inflation (1918 Rice Riots) and Chinese anti-imperial backlash (1919 May Fourth)',
        'Complete isolation from global trade and the immediate collapse of the Meiji Constitution',
        'Military defeat in Europe and loss of all Pacific shipping lanes',
        'Peaceful return of all foreign concessions in China by 1915',
      ],
      correctIndex: 0,
      explanationHtml: `WWI turned Japan into a major industrial exporter, yet rapid inflation triggered the 1918 ${rb('米騒動', 'こめそうどう')} at home while Shandong demands provoked China’s 1919 ${rb('五・四運動', 'ごしうんどう')}.`,
      shardsReward: 100,
    },
  },
];

// ============================================================================
// FEATURE 2: TARGET EXAM PRESETS (志望校別入試プリセット)
// ============================================================================

export interface TargetExamPresetDef {
  id: TargetExamPresetId;
  name: string;
  shortName: string;
  jpLabel: RubySegment[];
  badgeColor: string;
  tagline: string;
  weightingSummary: string;
  distractorProfile: string;
  bossMechanicName: string;
  bossMechanicDesc: string;
  mockTimeSec: number;
  shardMultiplier: number;
  preferredTabs: Array<{ sub: string; weightLabel: string }>;
  bossChallenge: {
    bossTitle: string;
    bossJp: RubySegment[];
    bossIcon: string;
    mechanicTag: string;
    promptHtml: string;
    evidenceHintHtml: string;
    options?: string[];
    correctIndex?: number;
    essayKeywordPool?: string[];
    requiredKeywords?: string[];
    explanationHtml: string;
    shardsReward: number;
  };
}

export const TARGET_EXAM_PRESETS: Record<TargetExamPresetId, TargetExamPresetDef> = {
  common_test: {
    id: 'common_test',
    name: 'Common Test (Data & Source Synthesis)',
    shortName: 'Common Test',
    jpLabel: [{ text: '共通テスト', ruby: 'きょうつうテスト' }, { text: '：資料統合', ruby: 'しりょうとうごう' }],
    badgeColor: '#00F0FF',
    tagline: 'Multi-source cross-referencing, seminar dialogues, statistical graphs, and historical maps.',
    weightingSummary: 'Source & Graph 50% • Dialogue & Map 35% • Chronology 15%',
    distractorProfile: 'Standard 4-choice distractors testing evidence vs. unstated assumptions.',
    bossMechanicName: 'Source Evidence Shield',
    bossMechanicDesc: 'Boss shield deflects guesses until you inspect the primary data clue and match evidence to claim.',
    mockTimeSec: 360,
    shardMultiplier: 1.0,
    preferredTabs: [
      { sub: 'source', weightLabel: 'HIGH ★★★' },
      { sub: 'dialogue', weightLabel: 'HIGH ★★★' },
      { sub: 'graph', weightLabel: 'HIGH ★★★' },
      { sub: 'map', weightLabel: 'MED ★★' },
    ],
    bossChallenge: {
      bossTitle: 'The Synthesis Archivist',
      bossJp: [{ text: '資料統合', ruby: 'しりょうとうごう' }, { text: 'の' }, { text: '審問官', ruby: 'しんもんかん' }],
      bossIcon: '📊',
      mechanicTag: 'SOURCE EVIDENCE SHIELD • INSPECT DATA FIRST',
      promptHtml: `<b>[Source A: 1872–1910 Raw Silk Export Graph]</b> Japanese raw silk exports surged 8× after Yokohama opened, funding imported British spinning machines.<br/><b>[Source B: 1897 Gold Standard Law]</b> Japan adopted the Gold Standard using Qing war indemnities.<br/>Which synthesis statement is <b>strictly supported</b> by combining Sources A & B?`,
      evidenceHintHtml: `Check both sources: Source A links raw silk (${rb('生糸', 'きいと')}) to machinery imports; Source B links 1897 Gold Standard (${rb('金本位制', 'きんほんいせい')}) to Shimonoseki indemnities.`,
      options: [
        'Meiji industrialization relied on combining export earnings (raw silk) with foreign-exchange reserves (1897 Gold Standard) to import capital goods from Western markets',
        'Japan banned all raw silk exports in 1897 to preserve domestic silver coins',
        'British spinning machines were gifted free of charge under the 1854 Treaty of Kanagawa',
        'The 1897 Gold Standard eliminated all Japanese trade with Europe and the United States',
      ],
      correctIndex: 0,
      explanationHtml: `Common Test synthesis questions reward exact logical bridges between two sources: raw silk funded early imports while the 1897 Gold Standard stabilized exchange rates with gold-standard Western economies.`,
      shardsReward: 120,
    },
  },
  top_private: {
    id: 'top_private',
    name: 'Top Private Universities (Deep Detail & Cultural Terms)',
    shortName: 'Top Private',
    jpLabel: [{ text: '難関私大', ruby: 'なんかんしだい' }, { text: '：精密・文化史', ruby: 'せいみつ・ぶんかし' }],
    badgeColor: '#F3E5AB',
    tagline: 'Razor-sharp cultural terminology, treaty clauses, and high-precision confusable traps (Waseda / Keio tier).',
    weightingSummary: 'Trap Breaker & Cultural Detail 55% • Treaty Clauses 30% • Chronology 15%',
    distractorProfile: 'High-precision distractors with 1-word era, author, or treaty-clause swaps.',
    bossMechanicName: 'Confusable Term Counter (25% Tighter Clock)',
    bossMechanicDesc: 'Boss unleashes subtle 1-character/1-term swaps; precision answers earn +35% bonus Shards.',
    mockTimeSec: 270,
    shardMultiplier: 1.35,
    preferredTabs: [
      { sub: 'trap', weightLabel: 'HIGH ★★★' },
      { sub: 'treaty', weightLabel: 'HIGH ★★★' },
      { sub: 'blank_slate', weightLabel: 'HIGH ★★★' },
      { sub: 'source', weightLabel: 'MED ★★' },
    ],
    bossChallenge: {
      bossTitle: 'The Precision Inquisitor',
      bossJp: [{ text: '難関私大', ruby: 'なんかんしだい' }, { text: '・' }, { text: '文化史', ruby: 'ぶんかし' }, { text: 'の' }, { text: '番人', ruby: 'ばんにん' }],
      bossIcon: '⚔️',
      mechanicTag: 'CONFUSABLE TERM COUNTER • SPOT THE EXACT MATCH',
      promptHtml: `Which pairing of <b>Cultural Era → Representative Work/Institution → Patron/Author</b> contains <b>ZERO</b> chronological or attribution traps?`,
      evidenceHintHtml: `Watch out for classic private-university swaps: ${rb('国風文化', 'こくふうぶんか')} vs. ${rb('東山文化', 'ひがしやまぶんか')}, and ${rb('元禄文化', 'げんろくぶんか')} vs. ${rb('化政文化', 'かせいぶんか')}!`,
      options: [
        'Higashiyama Culture (東山文化) → Jishō-ji Silver Pavilion (銀閣) → Ashikaga Yoshimasa',
        'Kitayama Culture (北山文化) → Jishō-ji Silver Pavilion (銀閣) → Ashikaga Yoshimitsu',
        'Genroku Culture (元禄文化) → Tōkaidōchū Hizakurige (東海道中膝栗毛) → Ihara Saikaku',
        'Tenpyō Culture (天平文化) → Byōdō-in Phoenix Hall (平等院鳳凰堂) → Fujiwara no Yorimichi',
      ],
      correctIndex: 0,
      explanationHtml: `Ashikaga Yoshimasa built the Silver Pavilion (${rb('銀閣', 'ぎんかく')}) in Higashiyama Culture. (Traps eliminated: Yoshimitsu built the Golden Pavilion in Kitayama; Jippensha Ikku wrote Hizakurige in Kasei; Byōdō-in is Kokufū/Fujiwara, not Tenpyō!)`,
      shardsReward: 155,
    },
  },
  national_top: {
    id: 'national_top',
    name: 'National Top-Tier (Macro-Causality & Essay)',
    shortName: 'National Top-Tier',
    jpLabel: [{ text: '難関国公立', ruby: 'なんかんこっこうりつ' }, { text: '：論述・大局因果', ruby: 'ろんじゅつ・たいきょくいんが' }],
    badgeColor: '#C084FC',
    tagline: 'Long-arc structural causality, cross-regional comparison, and Tokyo/Kyoto-style essay keyword rubrics.',
    weightingSummary: 'Macro-Causality & Essay Rubric 55% • Primary Source 25% • Global Maps 20%',
    distractorProfile: 'Conceptual causality distractors + mandatory multi-keyword essay rubric defense.',
    bossMechanicName: 'Essay Thesis Armor (3-Keyword Rubric)',
    bossMechanicDesc: 'Shatter the boss’s thesis armor by selecting the exact 3 causal keywords required for a full-credit university essay.',
    mockTimeSec: 330,
    shardMultiplier: 1.5,
    preferredTabs: [
      { sub: 'source', weightLabel: 'HIGH ★★★' },
      { sub: 'fact', weightLabel: 'HIGH ★★★' },
      { sub: 'treaty', weightLabel: 'HIGH ★★★' },
      { sub: 'blank_slate', weightLabel: 'HIGH ★★★' },
    ],
    bossChallenge: {
      bossTitle: 'The Grand Essay Examiner',
      bossJp: [{ text: '国公立論述', ruby: 'こっこうりつろんじゅつ' }, { text: 'の' }, { text: '大審問官', ruby: 'だいしんもんかん' }],
      bossIcon: '👑',
      mechanicTag: 'ESSAY THESIS ARMOR • SELECT 3 REQUIRED RUBRIC KEYWORDS',
      promptHtml: `<b>[200-Character Essay Prompt]</b> Explain why Meiji Japan’s rapid industrialization and diplomatic strategy (1868–1894) were structurally tied to both the <b>Unequal Treaties</b> and <b>global industrial capitalism</b>.<br/>Select the <b>3 essential rubric keywords</b> that must anchor your thesis:`,
      evidenceHintHtml: `National university rubrics require connecting (1) domestic state-led industry, (2) diplomatic goal of treaty parity, and (3) fiscal/military mobilization.`,
      essayKeywordPool: [
        '殖産興業 (State-Led Industry)',
        '条約改正 (Treaty Revision / Tariff Autonomy)',
        '富国強兵 (Rich Nation, Strong Military)',
        '鎖国令 (Sakoku Seclusion Edict)',
        '墾田永年私財法 (743 Land Privatization)',
        'モンロー宣言 (Monroe Doctrine)',
      ],
      requiredKeywords: [
        '殖産興業 (State-Led Industry)',
        '条約改正 (Treaty Revision / Tariff Autonomy)',
        '富国強兵 (Rich Nation, Strong Military)',
      ],
      explanationHtml: `A top-tier national university essay connects ${rb('殖産興業', 'しょくさんこうぎょう')} (industrial capacity), ${rb('富国強兵', 'ふこくきょうへい')} (sovereign defense), and ${rb('条約改正', 'じょうやくかいせい')} (abolishing extraterritoriality & restoring tariff autonomy).`,
      shardsReward: 175,
    },
  },
};

export const TARGET_EXAM_PRESET_LIST: TargetExamPresetDef[] = [
  TARGET_EXAM_PRESETS.common_test,
  TARGET_EXAM_PRESETS.top_private,
  TARGET_EXAM_PRESETS.national_top,
];

// ============================================================================
// FEATURE 3: PRESENT-TO-PAST BRIDGE (現代から過去への逆行ブリッジ)
// ============================================================================

export interface BridgeStep {
  id: string;
  year: number;
  yearLabel: string;
  track: 'modern' | TrackType;
  title: string;
  jpTerm: RubySegment[];
  location: string;
  lat: number;
  lon: number;
  linkedNodeId?: string;
  mechanismHtml: string;
  takeawayTag: string;
}

export interface PresentBridgeTopic {
  id: string;
  icon: string;
  title: string;
  jpTitle: RubySegment[];
  modernHookHtml: string;
  accentColor: string;
  steps: BridgeStep[]; // Ordered Present -> Past (reverse chronological)
  synthesisQuestion: {
    promptHtml: string;
    options: string[];
    correctIndex: number;
    explanationHtml: string;
    shardsReward: number;
  };
}

export const PRESENT_BRIDGES: PresentBridgeTopic[] = [
  {
    id: 'bridge_supply_chains',
    icon: '🚢',
    title: 'Global Supply Chains & Maritime Trade',
    jpTitle: [{ text: '国際', ruby: 'こくさい' }, { text: 'サプライチェーンと' }, { text: '海洋貿易', ruby: 'かいようぼうえき' }],
    modernHookHtml: 'Why can a single canal blockage or semiconductor tariff ripple from Tokyo to Rotterdam in hours? Trace today’s maritime trade web backward across 500 years of treaties and ports.',
    accentColor: '#00F0FF',
    steps: [
      {
        id: 'sc_2026',
        year: 2026,
        yearLabel: '2020s (Present)',
        track: 'modern',
        title: 'Semiconductor & Container Chokepoints',
        jpTerm: [{ text: '現代', ruby: 'げんだい' }, { text: 'の' }, { text: '供給網', ruby: 'きょうきゅうもう' }],
        location: 'Pacific & Suez Sea Lanes',
        lat: 30.0,
        lon: 135.0,
        linkedNodeId: 'wd_digital',
        mechanismHtml: 'Just-in-time electronics and LNG tankers depend on open-sea freedom of navigation and tariff frameworks negotiated across centuries.',
        takeawayTag: 'PRESENT ANCHOR',
      },
      {
        id: 'sc_1964',
        year: 1964,
        yearLabel: '1955–1973 CE',
        track: 'japan',
        title: 'Japan’s Postwar Export Miracle & Pacific Belt',
        jpTerm: [{ text: '高度経済成長', ruby: 'こうどけいざいせいちょう' }],
        location: 'Tokyo–Osaka Pacific Belt',
        lat: 35.1,
        lon: 136.9,
        linkedNodeId: 'jp_miracle',
        mechanismHtml: `Under GATT free trade and fixed ¥360/$ rates, Japan built coastal steel, shipbuilding, and auto plants along the ${rb('太平洋ベルト', 'たいへいようベルト')}, pioneering global just-in-time exports.`,
        takeawayTag: 'JAPAN TRACK',
      },
      {
        id: 'sc_1858',
        year: 1858,
        yearLabel: '1858 CE',
        track: 'japan',
        title: 'Ansei Five-Power Commercial Treaties',
        jpTerm: [{ text: '日米修好通商条約', ruby: 'にちべいしゅうこうつうしょうじょうやく' }],
        location: 'Yokohama & Nagasaki',
        lat: 35.4,
        lon: 139.6,
        linkedNodeId: 'jp_perry',
        mechanismHtml: `Opened Yokohama, Nagasaki, and Hakodate to global capitalism—plugging Japanese raw silk (${rb('生糸', 'きいと')}) directly into European textile factories while stripping tariff autonomy until 1911.`,
        takeawayTag: 'TREATY PIVOT',
      },
      {
        id: 'sc_1780',
        year: 1780,
        yearLabel: '1760s–1830s CE',
        track: 'world',
        title: 'British Industrial Revolution & Steam Logistics',
        jpTerm: [{ text: '産業革命', ruby: 'さんぎょうかくめい' }],
        location: 'Manchester & Liverpool',
        lat: 53.4,
        lon: -2.9,
        linkedNodeId: 'wd_industrial',
        mechanismHtml: 'Mechanized cotton mills, railways, and steamships slashed freight costs, turning regional markets into a single global raw-materials-to-factory supply chain.',
        takeawayTag: 'WORLD TRACK',
      },
      {
        id: 'sc_1543',
        year: 1543,
        yearLabel: '1543–1639 CE',
        track: 'japan',
        title: 'Nanban Trade, Tanegashima & Dejima Gateway',
        jpTerm: [{ text: '南蛮貿易', ruby: 'なんばんぼうえき' }, { text: '・' }, { text: '出島', ruby: 'でじま' }],
        location: 'Tanegashima & Nagasaki',
        lat: 30.7,
        lon: 131.0,
        linkedNodeId: 'jp_tanegashima',
        mechanismHtml: `Portuguese galleons linked Japanese silver, Chinese silk, and European firearms—before the Tokugawa ${rb('鎖国', 'さこく')} system funneled global commerce through Nagasaki’s Dejima.`,
        takeawayTag: 'DEEP ORIGIN',
      },
    ],
    synthesisQuestion: {
      promptHtml: 'Tracing supply chains backward from today: Which 19th-century treaty directly connected Japan’s domestic silk industry to Western industrial markets?',
      options: [
        'The 1858 Treaty of Amity and Commerce (日米修好通商条約)',
        'The 1648 Peace of Westphalia',
        'The 645 Taika Reform Edict',
        'The 1232 Goseibai Shikimoku',
      ],
      correctIndex: 0,
      explanationHtml: `The 1858 ${rb('日米修好通商条約', 'にちべいしゅうこうつうしょうじょうやく')} opened commercial treaty ports like Yokohama, integrating Japan into the steam-age global supply chain.`,
      shardsReward: 85,
    },
  },
  {
    id: 'bridge_currency_shifts',
    icon: '💱',
    title: 'Currency Shifts & Sovereign Finance',
    jpTitle: [{ text: '通貨体制', ruby: 'つうかたいせい' }, { text: 'と' }, { text: '国際金融', ruby: 'こくさいきんゆう' }],
    modernHookHtml: 'Why does the Yen–Dollar exchange rate move global markets daily? Follow currency power backward from floating FX to the Nixon Shock, Great Depression, and Meiji Yen.',
    accentColor: '#F3E5AB',
    steps: [
      {
        id: 'fx_2026',
        year: 2026,
        yearLabel: '2020s (Present)',
        track: 'modern',
        title: 'Floating Exchange Rates & Central Bank Signals',
        jpTerm: [{ text: '変動相場制', ruby: 'へんどうそうばせい' }],
        location: 'Tokyo & New York Markets',
        lat: 35.7,
        lon: 139.7,
        linkedNodeId: 'jp_reiwa',
        mechanismHtml: 'Modern central banks manage interest differentials and digital liquidity without gold backing—a system born only after 1971.',
        takeawayTag: 'PRESENT ANCHOR',
      },
      {
        id: 'fx_1971',
        year: 1971,
        yearLabel: '1971–1973 CE',
        track: 'world',
        title: 'Nixon Shock & End of Bretton Woods Gold Peg',
        jpTerm: [{ text: 'ニクソン＝ショック', ruby: '' }],
        location: 'Washington, D.C.',
        lat: 38.9,
        lon: -77.0,
        linkedNodeId: 'wd_space_race',
        mechanismHtml: 'The U.S. ended dollar-to-gold convertibility in 1971, ending the postwar ¥360/$ fixed rate and launching the modern floating currency era (1973).',
        takeawayTag: 'WORLD TRACK',
      },
      {
        id: 'fx_1929',
        year: 1929,
        yearLabel: '1929–1931 CE',
        track: 'world',
        title: 'Great Depression & Shōwa Gold Embargo Crisis',
        jpTerm: [{ text: '世界恐慌', ruby: 'せかいきょうこう' }, { text: '・' }, { text: '金解禁', ruby: 'きんかいきん' }],
        location: 'Wall Street → Tokyo',
        lat: 40.7,
        lon: -74.0,
        linkedNodeId: 'wd_interwar',
        mechanismHtml: `Japan’s ill-timed return to the gold standard (${rb('金解禁', 'きんかいきん')}, 1930) collided with Wall Street’s crash, forcing Takahashi Korekiyo to re-impose the gold embargo and pioneer fiscal stimulus.`,
        takeawayTag: 'SYNC CRISIS',
      },
      {
        id: 'fx_1871',
        year: 1871,
        yearLabel: '1871–1897 CE',
        track: 'japan',
        title: 'New Currency Act (Yen) & Bank of Japan',
        jpTerm: [{ text: '新貨条例', ruby: 'しんかじょうれい' }, { text: '・' }, { text: '円', ruby: 'えん' }],
        location: 'Osaka Mint & Tokyo',
        lat: 34.7,
        lon: 135.5,
        linkedNodeId: 'jp_meiji',
        mechanismHtml: `Replaced chaotic feudal clan notes (藩札) with a unified decimal currency—the ${rb('円', 'えん')} (1871)—followed by the Bank of Japan (1882) and 1897 Gold Standard.`,
        takeawayTag: 'JAPAN TRACK',
      },
      {
        id: 'fx_1600',
        year: 1600,
        yearLabel: '16th–17th c. CE',
        track: 'japan',
        title: 'Iwami Ginzan Silver & Global Bullion Flows',
        jpTerm: [{ text: '石見銀山', ruby: 'いわみぎんざん' }],
        location: 'Shimane → Ming China',
        lat: 35.1,
        lon: 132.4,
        linkedNodeId: 'jp_sakoku',
        mechanismHtml: 'Alongside Potosí (Andes), Japan’s Iwami Ginzan supplied up to a third of world silver, monetizing Ming China’s Single-Whip tax system and early global trade.',
        takeawayTag: 'DEEP ORIGIN',
      },
    ],
    synthesisQuestion: {
      promptHtml: 'Which 1971 global shift ended the postwar ¥360/$ fixed exchange rate and directly ushered in today’s floating currency system?',
      options: [
        'The Nixon Shock (ending U.S. dollar–gold convertibility)',
        'The 1871 New Currency Act establishing the Yen',
        'The 1639 Sakoku Edict',
        'The 1895 Treaty of Shimonoseki',
      ],
      correctIndex: 0,
      explanationHtml: `President Nixon’s 1971 suspension of dollar-to-gold convertibility dismantled Bretton Woods fixed rates, moving the Yen and global currencies to floating exchange rates by 1973.`,
      shardsReward: 85,
    },
  },
  {
    id: 'bridge_constitutional',
    icon: '⚖️',
    title: 'Constitutional Debates & Popular Sovereignty',
    jpTitle: [{ text: '憲法', ruby: 'けんぽう' }, { text: 'と' }, { text: '国民主権', ruby: 'こくみんしゅけん' }],
    modernHookHtml: 'How did ideas of constitutional rights, parliamentary cabinets, and sovereign nation-states evolve into today’s constitutional debates? Trace the legal lineage backward.',
    accentColor: '#2CE69B',
    steps: [
      {
        id: 'cn_2026',
        year: 2026,
        yearLabel: '1947–Present',
        track: 'modern',
        title: 'Constitutionalism, Rights & Pacifism Debates',
        jpTerm: [{ text: '日本国憲法', ruby: 'にほんこくけんぽう' }],
        location: 'National Diet, Tokyo',
        lat: 35.67,
        lon: 139.74,
        linkedNodeId: 'jp_reiwa',
        mechanismHtml: `Built on three pillars—popular sovereignty (${rb('国民主権', 'こくみんしゅけん')}), fundamental human rights, and pacifism—today’s debates weigh security, digital privacy, and amendment thresholds.`,
        takeawayTag: 'PRESENT ANCHOR',
      },
      {
        id: 'cn_1925',
        year: 1925,
        yearLabel: '1912–1925 CE',
        track: 'japan',
        title: 'Taishō Democracy & Universal Manhood Suffrage',
        jpTerm: [{ text: '大正デモクラシー', ruby: 'たいしょうデモクラシー' }, { text: '・' }, { text: '普通選挙法', ruby: 'ふつうせんきょほう' }],
        location: 'Tokyo',
        lat: 35.7,
        lon: 139.7,
        linkedNodeId: 'jp_taisho',
        mechanismHtml: `Mass civic movements expanded voting rights in 1925—even as the simultaneous ${rb('治安維持法', 'ちあんいじほう')} (Peace Preservation Law) revealed the fragile balance between rights and state security.`,
        takeawayTag: 'JAPAN TRACK',
      },
      {
        id: 'cn_1889',
        year: 1889,
        yearLabel: '1889 CE',
        track: 'japan',
        title: 'Meiji Constitution & Prussian Constitutional Model',
        jpTerm: [{ text: '大日本帝国憲法', ruby: 'だいにっぽんていこくけんぽう' }],
        location: 'Tokyo ↔ Berlin',
        lat: 52.5,
        lon: 13.4,
        linkedNodeId: 'wd_unification',
        mechanismHtml: `Itō Hirobumi studied German/Prussian constitutional law to craft East Asia’s first modern constitution—balancing imperial sovereignty with an elected ${rb('帝国議会', 'ていこくぎかい')}.`,
        takeawayTag: 'SYNC LEGAL BRIDGE',
      },
      {
        id: 'cn_1648',
        year: 1648,
        yearLabel: '1648 CE',
        track: 'world',
        title: 'Peace of Westphalia & Sovereign Statehood',
        jpTerm: [{ text: 'ウェストファリア条約', ruby: 'ウェストファリアじょうやく' }],
        location: 'Münster & Osnabrück',
        lat: 51.9,
        lon: 7.6,
        linkedNodeId: 'wd_westphalia',
        mechanismHtml: 'Codified territorial sovereignty and non-interference among states—the international legal framework that modern constitutional nations still inhabit.',
        takeawayTag: 'WORLD TRACK',
      },
      {
        id: 'cn_645',
        year: 645,
        yearLabel: '645–701 CE',
        track: 'japan',
        title: 'Taika Reform & Taihō Ritsuryō Legal Code',
        jpTerm: [{ text: '大化の改新', ruby: 'たいかのかいしん' }, { text: '・' }, { text: '律令国家', ruby: 'りつりょうこっか' }],
        location: 'Asuka & Fujiwara-kyō',
        lat: 34.47,
        lon: 135.82,
        linkedNodeId: 'jp_taika',
        mechanismHtml: `Adapted Tang China’s written ${rb('律令', 'りつりょう')} statutes to establish Japan’s earliest centralized rule-by-law state.`,
        takeawayTag: 'DEEP ORIGIN',
      },
    ],
    synthesisQuestion: {
      promptHtml: 'Which European constitutional model did Itō Hirobumi study in the 1880s when drafting the 1889 Meiji Constitution?',
      options: [
        'Prussian / German Imperial constitutional law (strong executive & monarch alongside a parliament)',
        'The 1648 Dutch Republic confederation',
        'Ancient Athenian direct sortition',
        'The 1919 Weimar Republic constitution',
      ],
      correctIndex: 0,
      explanationHtml: `Itō Hirobumi studied under Rudolf von Gneist and Lorenz von Stein in Germany/Austria, adapting the Prussian constitutional framework for the 1889 ${rb('大日本帝国憲法', 'だいにっぽんていこくけんぽう')}.`,
      shardsReward: 85,
    },
  },
];

// ============================================================================
// FEATURE 4: CHRONO-RADIO COMMUTE (2-HOST MINI-PODCAST + 3Q AUDIO QUIZ)
// ============================================================================

export interface RadioTurn {
  speaker: 'ren' | 'mika';
  speakerName: string;
  durationSec: number; // Nominal playback duration at 1.0x
  text: string;
  jpHighlight?: RubySegment[];
  factTag?: string;
}

export interface RadioQuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface RadioEpisode {
  id: string;
  year: number;
  yearLabel: string;
  title: string;
  jpTitle: RubySegment[];
  subtitle: string;
  totalDurationSec: number;
  jpEventLabel: string;
  worldEventLabel: string;
  turns: RadioTurn[];
  quiz: RadioQuizQuestion[];
  shardsReward: number;
}

export const RADIO_EPISODES: RadioEpisode[] = [
  {
    id: 'rad_1853',
    year: 1853,
    yearLabel: '1853–1854 CE',
    title: 'Ep. 01 — 1853: Black Ships & Crimean Steam',
    jpTitle: [{ text: '1853年：黒船来航', ruby: 'くろふねらいこう' }, { text: 'と' }, { text: 'クリミア戦争', ruby: 'クリミアせんそう' }],
    subtitle: 'Why Russia couldn’t beat Perry to Edo Bay—and how steam engines shrank the globe.',
    totalDurationSec: 76,
    jpEventLabel: 'Perry at Uraga & Treaty of Kanagawa',
    worldEventLabel: 'Outbreak of Crimean War (1853)',
    turns: [
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 12,
        text: 'Welcome to Chrono-Radio Commute! Picture July 1853: Commodore Perry’s four Black Ships anchor off Uraga, jolting Edo awake.',
        jpHighlight: [{ text: '黒船来航', ruby: 'くろふねらいこう' }],
        factTag: '1853 • URAGA',
      },
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 13,
        text: 'Right! And just one month later, Russian Admiral Putyatin sails into Nagasaki asking for trade and northern borders. Why did the U.S. win the first treaty in 1854?',
        jpHighlight: [{ text: 'プチャーチン', ruby: '' }],
        factTag: 'NAGASAKI RACE',
      },
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 14,
        text: 'Look west to the Black Sea! In October 1853, the Crimean War erupted between Russia, the Ottoman Empire, Britain, and France—forcing Putyatin to dodge British warships in the Pacific!',
        jpHighlight: [{ text: 'クリミア戦争', ruby: 'クリミアせんそう' }],
        factTag: 'GLOBAL LINK',
      },
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 13,
        text: 'Whoa—so a European war on the Black Sea slowed Russia down in Nagasaki, giving Perry breathing room to sign the Treaty of Kanagawa opening Shimoda and Hakodate!',
        jpHighlight: [{ text: '日米和親条約', ruby: 'にちべいわしんじょうやく' }],
        factTag: '1854 TREATY',
      },
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 12,
        text: 'Exactly! Plus, Perry’s steamships needed Pacific coal depots after the U.S. annexed California in 1848. Steam power linked California, Japan, and Shanghai into one corridor.',
        factTag: 'STEAM CORRIDOR',
      },
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 12,
        text: 'And for exam prep, remember: 1854 was peace and provisioning—Shimoda and Hakodate—while full commercial trade came four years later in 1858! Ready for the 3-question audio quiz?',
        jpHighlight: [{ text: '下田・箱館', ruby: 'しもだ・はこだて' }],
        factTag: 'EXAM KEY',
      },
    ],
    quiz: [
      {
        prompt: 'Which simultaneous 1853 global conflict distracted Russian Admiral Putyatin while Perry negotiated with Japan?',
        options: ['The Crimean War', 'The Seven Years’ War', 'The Franco-Prussian War'],
        correctIndex: 0,
        explanation: 'The Crimean War (1853–1856) pitted Russia against Britain and France, forcing Russian fleets in East Asia to evade Allied patrols.',
      },
      {
        prompt: 'Which two Japanese ports were opened first under the 1854 Treaty of Kanagawa?',
        options: ['Shimoda and Hakodate', 'Yokohama and Kobe', 'Osaka and Niigata'],
        correctIndex: 0,
        explanation: 'The 1854 Treaty of Kanagawa opened Shimoda (Izu) and Hakodate (Ezo) for provisioning and shipwreck relief.',
      },
      {
        prompt: 'What 1848 U.S. territorial gain made Japanese coaling stations vital for trans-Pacific steamships?',
        options: ['Acquisition of California', 'Purchase of Alaska', 'Annexation of Hawaii'],
        correctIndex: 0,
        explanation: 'Acquiring California in 1848 turned San Francisco into a Pacific steam hub needing coal stops en route to Shanghai.',
      },
    ],
    shardsReward: 90,
  },
  {
    id: 'rad_794',
    year: 794,
    yearLabel: '794–800 CE',
    title: 'Ep. 02 — 794 CE: Cities of Light (Heian-kyō & Baghdad)',
    jpTitle: [{ text: '794年：平安京', ruby: 'へいあんきょう' }, { text: 'と' }, { text: 'バグダード' }],
    subtitle: 'Three Eurasian capitals—Kyoto, Chang’an, and Baghdad—shining at the same historical moment.',
    totalDurationSec: 72,
    jpEventLabel: 'Emperor Kanmu builds Heian-kyō',
    worldEventLabel: 'Abbasid Baghdad & Charlemagne (800)',
    turns: [
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 12,
        text: 'Hop on the 794 CE express! Emperor Kanmu moves Japan’s capital to Heian-kyō—modern Kyoto—modeled on the grand grid avenues of Tang China’s Chang’an.',
        jpHighlight: [{ text: '桓武天皇', ruby: 'かんむてんのう' }],
        factTag: '794 • HEIAN-KYŌ',
      },
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 12,
        text: 'At the exact same moment across the Silk Road, Caliph Harun al-Rashid rules Abbasid Baghdad—a circular metropolis of scholars, papermakers, and algebra!',
        jpHighlight: [{ text: 'アッバース朝', ruby: 'アッバースちょう' }],
        factTag: 'BAGHDAD GOLDEN AGE',
      },
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 12,
        text: 'Wait—did papermaking actually travel from East Asia to Baghdad around then?',
        factTag: 'TECH TRANSFER',
      },
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 12,
        text: 'Yes! After the 751 Battle of Talas between Tang China and the Abbasids, paper mills spread to Samarkand and Baghdad, fueling the House of Wisdom translation boom.',
        jpHighlight: [{ text: 'タラス河畔の戦い', ruby: 'タラスかはんのたたかい' }],
        factTag: '751 TALAS',
      },
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 12,
        text: 'And just six years after Heian-kyō, in 800 CE, Pope Leo III crowns Charlemagne in Rome! Meanwhile Japan’s Kentōshi envoys still sail to Tang China until 894.',
        jpHighlight: [{ text: '遣唐使', ruby: 'けんとうし' }],
        factTag: '800 CHARLEMAGNE',
      },
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 12,
        text: 'Three golden courts in one decade: Heian-kyō, Baghdad, and Aachen. Lock those dates in and let’s test your ears with our 3-question quiz!',
        factTag: 'QUIZ READY',
      },
    ],
    quiz: [
      {
        prompt: 'Which emperor founded Heian-kyō in 794 CE?',
        options: ['Emperor Kanmu', 'Emperor Shōmu', 'Emperor Meiji'],
        correctIndex: 0,
        explanation: 'Emperor Kanmu moved the capital to Heian-kyō (Kyoto) in 794 CE to escape Nara temple political influence.',
      },
      {
        prompt: 'Which 751 CE battle helped spread Chinese papermaking technology westward into the Abbasid Caliphate?',
        options: ['Battle of Talas', 'Battle of Sekigahara', 'Battle of Tours'],
        correctIndex: 0,
        explanation: 'The 751 Battle of Talas between Tang China and the Abbasids accelerated papermaking’s spread to Samarkand and Baghdad.',
      },
      {
        prompt: 'Which Western European ruler was crowned emperor in Rome in 800 CE, just six years after Heian-kyō was founded?',
        options: ['Charlemagne (Karl the Great)', 'Julius Caesar', 'Napoleon Bonaparte'],
        correctIndex: 0,
        explanation: 'Charlemagne was crowned Emperor of the Romans on Christmas Day 800 CE.',
      },
    ],
    shardsReward: 90,
  },
  {
    id: 'rad_1919',
    year: 1919,
    yearLabel: '1918–1920 CE',
    title: 'Ep. 03 — 1919: Versailles, Rice Riots & Taishō',
    jpTitle: [{ text: '1919年：ヴェルサイユ', ruby: '' }, { text: 'と' }, { text: '大正デモクラシー', ruby: 'たいしょうデモクラシー' }],
    subtitle: 'How postwar treaties in Paris collided with mass civic movements from Toyama to Beijing.',
    totalDurationSec: 74,
    jpEventLabel: 'Rice Riots & Hara Party Cabinet',
    worldEventLabel: 'Versailles Treaty & League of Nations',
    turns: [
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 12,
        text: 'Tuning into 1919! World War I has just ended, and diplomats gather at Versailles to redraw borders and launch the League of Nations.',
        jpHighlight: [{ text: '国際連盟', ruby: 'こくさいれんめい' }],
        factTag: '1919 • PARIS',
      },
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 13,
        text: 'Japan arrives at Paris as one of the Big Five victors—and even proposes a Racial Equality Clause—yet back home, people just lived through the 1918 Rice Riots!',
        jpHighlight: [{ text: '米騒動', ruby: 'こめそうどう' }],
        factTag: '1918 TOYAMA',
      },
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 12,
        text: 'And across the sea in Beijing, news that Versailles transferred German Shandong rights to Japan sparks the massive May Fourth Movement on May 4, 1919.',
        jpHighlight: [{ text: '五・四運動', ruby: 'ごしうんどう' }],
        factTag: 'MAY FOURTH',
      },
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 13,
        text: 'Meanwhile in Tokyo, the Rice Riots bring down the military cabinet and usher in Hara Takashi—Japan’s first commoner party prime minister!',
        jpHighlight: [{ text: '原敬内閣', ruby: 'はらたかしないかく' }],
        factTag: 'PARTY CABINET',
      },
      {
        speaker: 'ren',
        speakerName: 'Prof. Ren (World)',
        durationSec: 12,
        text: 'One catch for exams: even though U.S. President Wilson proposed the League of Nations, the U.S. Senate rejected it—so America never joined!',
        factTag: 'EXAM TRAP',
      },
      {
        speaker: 'mika',
        speakerName: 'Mika (Japan)',
        durationSec: 12,
        text: 'That U.S. non-membership is a classic Common Test trap! Let’s lock in all three takeaways with our 3-question audio quiz.',
        factTag: 'QUIZ READY',
      },
    ],
    quiz: [
      {
        prompt: 'Which domestic 1918 movement toppled Japan’s Terauchi cabinet and paved the way for Hara Takashi’s party cabinet?',
        options: ['The Rice Riots (米騒動)', 'The Freedom and People’s Rights Movement', 'The Shimabara Rebellion'],
        correctIndex: 0,
        explanation: 'Wartime inflation and Siberian Intervention rice hoarding sparked the 1918 Rice Riots, leading to Hara Takashi’s party cabinet.',
      },
      {
        prompt: 'Why did the May Fourth Movement erupt in Beijing in 1919?',
        options: [
          'Versailles transferred former German rights in Shandong to Japan',
          'Britain invaded Shanghai in 1919',
          'The Qing Emperor returned to the throne',
        ],
        correctIndex: 0,
        explanation: 'Chinese students and citizens protested the Versailles decision granting German Shandong concessions to Japan.',
      },
      {
        prompt: 'Which major power proposed the League of Nations in 1919 yet never actually joined it?',
        options: ['The United States', 'Japan', 'Great Britain'],
        correctIndex: 0,
        explanation: 'Although President Woodrow Wilson championed the League of Nations, the U.S. Senate refused to ratify the Treaty of Versailles.',
      },
    ],
    shardsReward: 95,
  },
];

// ============================================================================
// FEATURE 5: DUAL-HISTORIAN CO-OP (日本史×世界史 協力危機解決)
// ============================================================================

export interface CoopTrackSide {
  situationHtml: string;
  incomingClueFromPartner: {
    cardTitle: string;
    jpLabel: RubySegment[];
    clueText: string;
  };
  outgoingCluesToSend: Array<{
    id: string;
    title: string;
    detail: string;
    isOptimalForPartner: boolean;
  }>;
  resolutionChoices: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
    feedbackHtml: string;
  }>;
  lat: number;
  lon: number;
  linkedNodeId: string;
}

export interface CoopCrisisRound {
  roundNum: number;
  yearLabel: string;
  crisisTitle: string;
  jpSide: CoopTrackSide;
  worldSide: CoopTrackSide;
}

export interface CoopScenario {
  id: string;
  seedPrefix: string;
  title: string;
  jpTitle: RubySegment[];
  eraLabel: string;
  briefingHtml: string;
  rounds: CoopCrisisRound[];
  shardsReward: number;
}

export const COOP_SCENARIOS: CoopScenario[] = [
  {
    id: 'coop_pacific_1858',
    seedPrefix: 'PAC1858',
    title: '1858–1868: The Pacific Opening Crisis',
    jpTitle: [{ text: '幕末開港', ruby: 'ばくまつかいこう' }, { text: 'と' }, { text: '世界帝国網', ruby: 'せかいていこくもう' }],
    eraLabel: '1858–1868 CE',
    briefingHtml: 'Synchronize Japan’s Bakumatsu diplomacy with shifting global power in China, Europe, and the Americas. Exchange clue cards each round to avert colonization and stabilize modernization!',
    rounds: [
      {
        roundNum: 1,
        yearLabel: '1858 CE',
        crisisTitle: 'Commercial Treaty Shock & Gold Drain',
        jpSide: {
          situationHtml: `Townsend Harris presses ${rb('井伊直弼', 'いいなおすけ')} to sign the 1858 commercial treaty immediately. Why is the U.S. envoy warning that British & French fleets will arrive next if Edo refuses?`,
          incomingClueFromPartner: {
            cardTitle: 'WORLD CLUE: Second Opium War (Arrow War)',
            jpLabel: [{ text: 'アロー戦争', ruby: 'アローせんそう' }],
            clueText: 'Britain & France just forced the 1858 Treaty of Tianjin on Qing China—their victorious fleets are only days away from Japan!',
          },
          outgoingCluesToSend: [
            { id: 'c_jp1_a', title: 'Gold-Silver Ratio 1:5 Alert', detail: 'Warn World Historian: Japan’s domestic gold-to-silver ratio is 1:5 vs. 1:15 globally, risking massive gold outflow!', isOptimalForPartner: true },
            { id: 'c_jp1_b', title: 'Sankin-kōtai Road Map', detail: 'Share Edo feudal highway schedules (less relevant to international bullion arbitrage).', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_jp1_a', label: 'Sign the 1858 Treaty of Amity & Commerce to preempt a British-French gunboat invasion', isCorrect: true, feedbackHtml: 'Synced! Using the World Clue about the Arrow War explains why Ii Naosuke signed without Imperial Court consent.' },
            { id: 'r_jp1_b', label: 'Invoke a military alliance with Qing China to blockade Singapore', isCorrect: false, feedbackHtml: 'Qing China was simultaneously defeated in the 1858 Treaty of Tianjin and could not project naval power.' },
            { id: 'r_jp1_c', label: 'Abolish silver coinage and switch to rice-only international payments', isCorrect: false, feedbackHtml: 'Western treaty-port merchants traded strictly in Mexican silver dollars and bullion.' },
          ],
          lat: 35.4,
          lon: 139.6,
          linkedNodeId: 'jp_perry',
        },
        worldSide: {
          situationHtml: `In 1858–1860, Western treaty-port merchants in Shanghai and Yokohama spot a sudden arbitrage opportunity in East Asian bullion. What causes the massive gold rush out of Yokohama?`,
          incomingClueFromPartner: {
            cardTitle: 'JAPAN CLUE: Bakufu 1:5 Gold-Silver Ratio',
            jpLabel: [{ text: '金銀比価', ruby: 'きんぎんひか' }],
            clueText: 'Inside Edo Japan, gold trades at 1:5 to silver—triple its global purchasing power in silver!',
          },
          outgoingCluesToSend: [
            { id: 'c_wd1_a', title: 'Arrow War Fleet Dispatch', detail: 'Alert Japan Historian: Anglo-French fleets finished the 1858 Treaty of Tianjin and are poised to sail toward Edo.', isOptimalForPartner: true },
            { id: 'c_wd1_b', title: 'Crimean Armistice Memo', detail: 'Note that the 1856 Treaty of Paris ended the Crimean War two years earlier.', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_wd1_a', label: 'Arbitrage Mexican silver dollars into Japanese Ichibu-gin and buy cheap Japanese gold Koban (causing Edo inflation)', isCorrect: true, feedbackHtml: 'Synced! The Japan Clue reveals why 1:5 vs. 1:15 gold-silver disparity drained Tokugawa gold reserves and triggered Man’en currency debasement.' },
            { id: 'r_wd1_b', label: 'Export Japanese coal to fund the 1648 Peace of Westphalia', isCorrect: false, feedbackHtml: 'Westphalia occurred two centuries earlier in 1648.' },
            { id: 'r_wd1_c', label: 'Impose a 90% Japanese protective tariff on British cotton', isCorrect: false, feedbackHtml: 'The 1858 Unequal Treaties stripped Japan of tariff autonomy.' },
          ],
          lat: 31.2,
          lon: 121.5,
          linkedNodeId: 'wd_industrial',
        },
      },
      {
        roundNum: 2,
        yearLabel: '1866–1868 CE',
        crisisTitle: 'Satchō Alliance & Global Arms Pivot',
        jpSide: {
          situationHtml: `Satsuma and Chōshū need modern breech-loading rifles to challenge the Shogunate, while France backs the Bakufu. Where do surplus modern rifles suddenly flood Nagasaki from?`,
          incomingClueFromPartner: {
            cardTitle: 'WORLD CLUE: U.S. Civil War Ends (1865)',
            jpLabel: [{ text: '南北戦争終結', ruby: 'なんぼくせんそうしゅうけつ' }],
            clueText: 'The American Civil War ended in 1865—leaving hundreds of thousands of surplus Minié and Spencer rifles sold via British merchant Thomas Glover!',
          },
          outgoingCluesToSend: [
            { id: 'c_jp2_a', title: 'British Shift to Satchō', detail: 'Share with World Historian: British Minister Harry Parkes is pivoting diplomatic support from the Bakufu to Satsuma-Chōshū.', isOptimalForPartner: true },
            { id: 'c_jp2_b', title: 'Edo Kabuki Playbill', detail: 'Send theater schedules from Asakusa (no diplomatic impact).', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_jp2_a', label: 'Broker the 1866 Satchō Alliance via Sakamoto Ryōma & purchase surplus Civil War rifles through Nagasaki', isCorrect: true, feedbackHtml: 'Synced! Global surplus weapons from 1865 tipped the military balance toward Satsuma and Chōshū in the 1868 Boshin War.' },
            { id: 'r_jp2_b', label: 'Rely exclusively on 1543 Tanegashima matchlocks', isCorrect: false, feedbackHtml: 'Matchlocks were outclassed by 1860s rifled muskets and Armstrong artillery.' },
            { id: 'r_jp2_c', label: 'Ask Napoleon III to arm Chōshū against the Shogunate', isCorrect: false, feedbackHtml: 'France backed the Tokugawa Shogunate (Léon Roches), whereas Britain leaned toward Satchō.' },
          ],
          lat: 32.7,
          lon: 129.9,
          linkedNodeId: 'jp_meiji',
        },
        worldSide: {
          situationHtml: `In 1867–1868, European diplomats in East Asia watch Japan’s civil war unfold. Which European rivalry splits foreign backing between the Tokugawa Shogunate and the Meiji reformers?`,
          incomingClueFromPartner: {
            cardTitle: 'JAPAN CLUE: Parkes vs. Roches Split',
            jpLabel: [{ text: 'パークスとロッシュ', ruby: '' }],
            clueText: 'Britain’s Harry Parkes backs Satsuma-Chōshū reformers while France’s Léon Roches trains Bakufu troops!',
          },
          outgoingCluesToSend: [
            { id: 'c_wd2_a', title: '1865 Surplus Arms Pipeline', detail: 'Notify Japan Historian: Post-U.S. Civil War rifles are pouring into East Asian ports via British trading houses.', isOptimalForPartner: true },
            { id: 'c_wd2_b', title: '1815 Congress of Vienna Map', detail: 'Share 50-year-old Napoleonic borders (outdated for 1868).', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_wd2_a', label: 'Anglo-French diplomatic rivalry: Britain backs Satchō commercial reformers while France aids the Bakufu', isCorrect: true, feedbackHtml: 'Synced! Unlike China’s joint partition, Japan’s rapid 1868 Meiji unification prevented prolonged foreign military intervention.' },
            { id: 'r_wd2_b', label: 'Spain and Portugal divide Honshu under the Treaty of Tordesillas', isCorrect: false, feedbackHtml: 'Tordesillas was signed in 1494 and had no role in 1868.' },
            { id: 'r_wd2_c', label: 'Germany and Italy invade Hokkaido in 1868', isCorrect: false, feedbackHtml: 'German unification was not even completed until 1871.' },
          ],
          lat: 51.5,
          lon: -0.1,
          linkedNodeId: 'wd_unification',
        },
      },
      {
        roundNum: 3,
        yearLabel: '1869–1871 CE',
        crisisTitle: 'Suez Canal & Iwakura Mission Sync',
        jpSide: {
          situationHtml: `In 1871, the new Meiji government launches the ${rb('岩倉使節団', 'いわくらしせつだん')} to renegotiate the Unequal Treaties. What global transport breakthrough lets them study both the U.S. and Europe in under two years?`,
          incomingClueFromPartner: {
            cardTitle: 'WORLD CLUE: 1869 Transcontinental Rail & Suez Canal',
            jpLabel: [{ text: 'スエズ運河開通', ruby: 'スエズうんがかいつう' }],
            clueText: 'Both the U.S. Transcontinental Railroad and the Suez Canal opened in 1869—halving round-the-world travel time!',
          },
          outgoingCluesToSend: [
            { id: 'c_jp3_a', title: 'Meiji Legal Reform Pledge', detail: 'Inform World Historian: Japan realizes treaty revision requires modern Western-style legal codes and a constitution first.', isOptimalForPartner: true },
            { id: 'c_jp3_b', title: 'Edo Castle Blueprint', detail: 'Send Tokugawa moat schematics.', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_jp3_a', label: 'Use the 1869 U.S. railroad & Suez Canal loop to study industrial states, pivoting to domestic modernization first', isCorrect: true, feedbackHtml: 'Synced! The Iwakura Mission rode the brand-new 1869 transcontinental railway and returned via the Suez Canal with blueprints for Meiji institutions.' },
            { id: 'r_jp3_b', label: 'Cancel diplomatic travel until 1945', isCorrect: false, feedbackHtml: 'The Iwakura Mission departed in 1871 and returned in 1873.' },
            { id: 'r_jp3_c', label: 'Immediately restore the Tokugawa Shogunate', isCorrect: false, feedbackHtml: 'The mission consolidated Meiji centralization (廃藩置県).' },
          ],
          lat: 35.7,
          lon: 139.7,
          linkedNodeId: 'jp_meiji',
        },
        worldSide: {
          situationHtml: `When Japan’s 1871–1873 Iwakura Mission arrives in Washington and Berlin, why do Western powers refuse immediate abolition of extraterritoriality?`,
          incomingClueFromPartner: {
            cardTitle: 'JAPAN CLUE: Legal Modernization Gap',
            jpLabel: [{ text: '法典整備', ruby: 'ほうてんせいび' }],
            clueText: 'Meiji Japan just abolished feudal domains (廃藩置県) in 1871 and has not yet promulgated a modern constitution or civil code.',
          },
          outgoingCluesToSend: [
            { id: 'c_wd3_a', title: '1869 Global Transit Routes', detail: 'Send Japan Historian: The 1869 Suez Canal and U.S. Transcontinental Railroad connect Yokohama, San Francisco, London, and Berlin.', isOptimalForPartner: true },
            { id: 'c_wd3_b', title: '1789 French Estates-General', detail: 'Share 18th-century French tax data.', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_wd3_a', label: 'Western powers insist Japan first enact modern constitutional and judicial codes—spurring Meiji institutional reform', isCorrect: true, feedbackHtml: 'Synced! Bismarck’s candid Realpolitik advice in Berlin convinced Iwakura and Ōkubo that domestic strength must precede treaty revision.' },
            { id: 'r_wd3_b', label: 'Europe had abolished all international treaties by 1871', isCorrect: false, feedbackHtml: 'International treaty law was expanding, not abolished.' },
            { id: 'r_wd3_c', label: 'Japan refused to use steamships', isCorrect: false, feedbackHtml: 'The mission crossed the Pacific by steamship.' },
          ],
          lat: 30.6,
          lon: 32.3,
          linkedNodeId: 'wd_unification',
        },
      },
    ],
    shardsReward: 130,
  },
  {
    id: 'coop_depression_1929',
    seedPrefix: 'DEP1929',
    title: '1929–1933: The Great Depression Shockwave',
    jpTitle: [{ text: '世界恐慌', ruby: 'せかいきょうこう' }, { text: 'と' }, { text: '昭和恐慌', ruby: 'しょうわきょうこう' }],
    eraLabel: '1929–1933 CE',
    briefingHtml: 'Coordinate Japanese fiscal policy and World macroeconomic responses as the 1929 Wall Street Crash triggers silk collapse, bloc economies, and global political upheaval.',
    rounds: [
      {
        roundNum: 1,
        yearLabel: '1929–1930 CE',
        crisisTitle: 'Black Thursday & Silk Export Collapse',
        jpSide: {
          situationHtml: `In January 1930, Japan lifts its gold embargo (${rb('金解禁', 'きんかいきん')}) at the old parity just as rural silk farmers face catastrophic price collapse. What external shock hit them simultaneously?`,
          incomingClueFromPartner: {
            cardTitle: 'WORLD CLUE: Wall Street Crash (Oct 1929)',
            jpLabel: [{ text: '暗黒の木曜日', ruby: 'あんこくのもくようび' }],
            clueText: 'U.S. luxury demand collapsed after October 1929—America bought over 90% of Japan’s raw silk exports!',
          },
          outgoingCluesToSend: [
            { id: 'c_jp29_a', title: 'Rural Silk & Deflation Shock', detail: 'Alert World Historian: Deflationary gold-standard policy + silk collapse is devastating Japanese farm villages (Shōwa Depression).', isOptimalForPartner: true },
            { id: 'c_jp29_b', title: '1872 Railway Opening', detail: 'Share Meiji railway opening date (unrelated to 1929).', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_jp29_a', label: 'Recognize the double hit: Wall Street silk collapse + domestic gold-standard deflation (昭和恐慌)', isCorrect: true, feedbackHtml: 'Synced! Combining the 1929 U.S. crash with Japan’s 1930 gold-standard return explains the extreme severity of the Shōwa Depression.' },
            { id: 'r_jp29_b', label: 'Attribute the crash to the 1973 Oil Shock', isCorrect: false, feedbackHtml: 'The First Oil Shock occurred in 1973, 44 years later.' },
            { id: 'r_jp29_c', label: 'Blame the 1854 Treaty of Kanagawa', isCorrect: false, feedbackHtml: 'Japan regained full tariff autonomy in 1911.' },
          ],
          lat: 35.7,
          lon: 139.7,
          linkedNodeId: 'jp_taisho',
        },
        worldSide: {
          situationHtml: `After the 1929 Wall Street Crash, how do Britain, France, and the U.S. attempt to protect their domestic industries—and how does that squeeze resource-poor industrial nations?`,
          incomingClueFromPartner: {
            cardTitle: 'JAPAN CLUE: Shōwa Export Squeeze',
            jpLabel: [{ text: '昭和恐慌', ruby: 'しょうわきょうこう' }],
            clueText: 'Japan’s silk exports to the U.S. plunged, making open global markets essential for paying for raw material imports.',
          },
          outgoingCluesToSend: [
            { id: 'c_wd29_a', title: 'U.S. Silk Demand Collapse', detail: 'Warn Japan Historian: October 1929 Wall Street crash wiped out U.S. silk imports.', isOptimalForPartner: true },
            { id: 'c_wd29_b', title: '1957 EEC Treaty of Rome', detail: 'Send postwar European integration note (too late for 1930).', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_wd29_a', label: 'Form closed tariff "Bloc Economies" (Sterling/Franc Blocs) & U.S. New Deal, shrinking free trade for non-bloc states', isCorrect: true, feedbackHtml: 'Synced! Closed imperial tariff blocs fueled radical nationalism in "have-not" nations like Germany, Italy, and Japan.' },
            { id: 'r_wd29_b', label: 'Abolish all tariffs worldwide via WTO in 1930', isCorrect: false, feedbackHtml: 'The 1930 Smoot-Hawley Tariff sharply raised tariffs; WTO was founded in 1995.' },
            { id: 'r_wd29_c', label: 'Adopt the Euro single currency in 1931', isCorrect: false, feedbackHtml: 'The Euro launched in 1999.' },
          ],
          lat: 40.7,
          lon: -74.0,
          linkedNodeId: 'wd_interwar',
        },
      },
      {
        roundNum: 2,
        yearLabel: '1931–1933 CE',
        crisisTitle: 'Gold Embargo Exit vs. New Deal',
        jpSide: {
          situationHtml: `In December 1931, Finance Minister ${rb('高橋是清', 'たかはしこれきよ')} takes office to rescue Japan from deflation. What bold monetary pivot mirrors Britain’s September 1931 move?`,
          incomingClueFromPartner: {
            cardTitle: 'WORLD CLUE: Britain Exits Gold Standard (Sept 1931)',
            jpLabel: [{ text: '金本位制離脱', ruby: 'きんほんいせいりだつ' }],
            clueText: 'Britain abandoned the Gold Standard in Sept 1931, letting the Pound depreciate to revive exports!',
          },
          outgoingCluesToSend: [
            { id: 'c_jp31_a', title: 'Takahashi Fiscal Stimulus', detail: 'Share with World Historian: Japan re-imposed the gold embargo (金輸出再禁止) and used Bank of Japan deficit bonds to recover by 1933.', isOptimalForPartner: true },
            { id: 'c_jp31_b', title: '1603 Edo Shogunate Start', detail: 'Send Tokugawa founding year.', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_jp31_a', label: 'Re-impose the Gold Embargo (金輸出再禁止), let the Yen float lower, and launch fiscal stimulus', isCorrect: true, feedbackHtml: 'Synced! Takahashi’s early Keynesian policy made Japan one of the fastest major economies to recover from the Great Depression.' },
            { id: 'r_jp31_b', label: 'Double land taxes on rice farmers to stay on gold', isCorrect: false, feedbackHtml: 'Further austerity would have deepened the deflationary spiral.' },
            { id: 'r_jp31_c', label: 'Close Yokohama port to all shipping', isCorrect: false, feedbackHtml: 'Japan’s recovery depended on competitive textile exports.' },
          ],
          lat: 35.7,
          lon: 139.7,
          linkedNodeId: 'jp_taisho',
        },
        worldSide: {
          situationHtml: `By 1933, how did Franklin D. Roosevelt’s U.S. administration and Takahashi’s Japan share a common break from classical laissez-faire economics?`,
          incomingClueFromPartner: {
            cardTitle: 'JAPAN CLUE: Managed Currency & Fiscal Spending',
            jpLabel: [{ text: '管理通貨制度', ruby: 'かんりつうかせいど' }],
            clueText: 'Japan left gold in Dec 1931 and used active government deficit spending to jump-start industrial demand.',
          },
          outgoingCluesToSend: [
            { id: 'c_wd31_a', title: 'Britain Exits Gold (1931)', detail: 'Send Japan Historian: London left the Gold Standard in September 1931, triggering global currency exits.', isOptimalForPartner: true },
            { id: 'c_wd31_b', title: '1969 Moon Landing', detail: 'Send Space Race note.', isOptimalForPartner: false },
          ],
          resolutionChoices: [
            { id: 'r_wd31_a', label: 'Both exited gold rigidity and used active state fiscal intervention (New Deal / TVA & Takahashi Finance) to revive demand', isCorrect: true, feedbackHtml: 'Synced! This 1930s shift laid the intellectual groundwork for modern macroeconomic stabilization.' },
            { id: 'r_wd31_b', label: 'Both abolished central banks permanently', isCorrect: false, feedbackHtml: 'Central banks gained greater policy tools under managed currencies.' },
            { id: 'r_wd31_c', label: 'Both returned to feudal bartering', isCorrect: false, feedbackHtml: 'Modern monetary policy expanded rather than reverted to barter.' },
          ],
          lat: 38.9,
          lon: -77.0,
          linkedNodeId: 'wd_interwar',
        },
      },
    ],
    shardsReward: 120,
  },
];
