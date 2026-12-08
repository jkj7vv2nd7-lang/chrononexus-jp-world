import { escapeHtml, rb, renderRuby } from './textEngine';
import { RubySegment, TrackType } from './types';

export interface HistoricalFigure {
  id: string;
  name: string;
  jpName: RubySegment[];
  track: TrackType;
  birth: number;
  death: number;
  approx?: boolean;
  role: string;
  eraTag: string;
  accent?: string;
  bio: string;
}

export interface NotableOverlap {
  id: string;
  jpId: string;
  worldId: string;
  badge: string;
  headline: string;
  insight: string;
}

export interface MeetQuizQuestion {
  id: string;
  kind: 'pair_yesno' | 'pick_pair';
  prompt: string;
  // For pair_yesno:
  pair?: [string, string];
  canMeet?: boolean;
  // For pick_pair:
  candidatePairs?: Array<[string, string]>;
  correctPairIndex?: number;
  explanation: string;
  shardsReward: number;
}

export const LIFESPAN_MIN_YEAR = 550;
export const LIFESPAN_MAX_YEAR = 1965;

export const LIFESPAN_FIGURES: HistoricalFigure[] = [
  // ==================== JAPAN TRACK (TOP) ====================
  {
    id: 'shotoku',
    name: 'Shōtoku Taishi',
    jpName: [{ text: '聖徳太子', ruby: 'しょうとくたいし' }],
    track: 'japan',
    birth: 574,
    death: 622,
    role: 'Asuka Regent & Buddhist Statesman',
    eraTag: 'Asuka',
    bio: 'Authored the Seventeen-Article Constitution (604) and dispatched Kenzuishi envoys (遣隋使) to Sui China.',
  },
  {
    id: 'michizane',
    name: 'Sugawara no Michizane',
    jpName: [{ text: '菅原道真', ruby: 'すがわらのみちざね' }],
    track: 'japan',
    birth: 845,
    death: 903,
    role: 'Heian Scholar & Statesman',
    eraTag: 'Heian',
    bio: 'Recommended halting Kentōshi missions to declining Tang China in 894, catalyzing Kokufū Bunka (national culture).',
  },
  {
    id: 'murasaki',
    name: 'Murasaki Shikibu',
    jpName: [{ text: '紫式部', ruby: 'むらさきしきぶ' }],
    track: 'japan',
    birth: 973,
    death: 1014,
    approx: true,
    role: 'Heian Court Novelist',
    eraTag: 'Heian',
    bio: 'Composed The Tale of Genji (c. 1008) in kana script at Empress Shōshi’s court—widely hailed as the world’s first psychological novel.',
  },
  {
    id: 'yoritomo',
    name: 'Minamoto no Yoritomo',
    jpName: [{ text: '源頼朝', ruby: 'みなもとのよりとも' }],
    track: 'japan',
    birth: 1147,
    death: 1199,
    role: 'Founder of Kamakura Shogunate',
    eraTag: 'Kamakura',
    bio: 'Appointed Seii Taishōgun in 1192, inaugurating nearly 700 years of samurai military governance in Japan.',
  },
  {
    id: 'yoshimitsu',
    name: 'Ashikaga Yoshimitsu',
    jpName: [{ text: '足利義満', ruby: 'あしかがよしみつ' }],
    track: 'japan',
    birth: 1358,
    death: 1408,
    role: '3rd Muromachi Shogun',
    eraTag: 'Muromachi',
    bio: 'Unified the Northern & Southern Courts (1392), built Kinkaku-ji, and launched tally trade (Kangō Bōeki) with Ming China.',
  },
  {
    id: 'nobunaga',
    name: 'Oda Nobunaga',
    jpName: [{ text: '織田信長', ruby: 'おだのぶなが' }],
    track: 'japan',
    birth: 1534,
    death: 1582,
    role: 'Sengoku Unifier',
    eraTag: 'Azuchi-Momoyama',
    bio: 'Revolutionized warfare with matchlock firearms at Nagashino (1575) and opened free markets (Rakuichi-Rakuza).',
  },
  {
    id: 'hideyoshi',
    name: 'Toyotomi Hideyoshi',
    jpName: [{ text: '豊臣秀吉', ruby: 'とよとみひでよし' }],
    track: 'japan',
    birth: 1537,
    death: 1598,
    role: 'Grand Unifier (Taikō)',
    eraTag: 'Azuchi-Momoyama',
    bio: 'Completed Japan’s unification (1590) via nationwide land surveys (Taikō Kenchi) and the Sword Hunt (Katanagari).',
  },
  {
    id: 'ieyasu',
    name: 'Tokugawa Ieyasu',
    jpName: [{ text: '徳川家康', ruby: 'とくがわいえやす' }],
    track: 'japan',
    birth: 1543,
    death: 1616,
    role: 'Founder of Edo Shogunate',
    eraTag: 'Edo',
    bio: 'Won at Sekigahara (1600) and established the Tokugawa Shogunate (1603), ushering in over 260 years of domestic peace.',
  },
  {
    id: 'basho',
    name: 'Matsuo Bashō',
    jpName: [{ text: '松尾芭蕉', ruby: 'まつおばしょう' }],
    track: 'japan',
    birth: 1644,
    death: 1694,
    role: 'Genroku Haikai Master',
    eraTag: 'Edo',
    bio: 'Elevated haiku to high art in Oku no Hosomichi during the vibrant urban Genroku cultural boom.',
  },
  {
    id: 'genpaku',
    name: 'Sugita Genpaku',
    jpName: [{ text: '杉田玄白', ruby: 'すぎたげんぱく' }],
    track: 'japan',
    birth: 1733,
    death: 1817,
    role: 'Rangaku Physician',
    eraTag: 'Edo',
    bio: 'Co-translated Kaitai Shinsho (1774) from Dutch anatomy texts, pioneering empirical Western science during Sakoku.',
  },
  {
    id: 'fukuzawa',
    name: 'Fukuzawa Yukichi',
    jpName: [{ text: '福沢諭吉', ruby: 'ふくざわゆきち' }],
    track: 'japan',
    birth: 1835,
    death: 1901,
    role: 'Meiji Enlightenment Thinker',
    eraTag: 'Meiji',
    bio: 'Founded Keiō University and authored An Encouragement of Learning (Gakumon no Susume), championing modern education.',
  },
  {
    id: 'ryoma',
    name: 'Sakamoto Ryōma',
    jpName: [{ text: '坂本龍馬', ruby: 'さかもとりょうま' }],
    track: 'japan',
    birth: 1836,
    death: 1867,
    role: 'Bakumatsu Visionary',
    eraTag: 'Bakumatsu',
    bio: 'Brokered the Satsuma-Chōshū Alliance (1866) and drafted the Eight-Point Plan paving the way for the Meiji Restoration.',
  },
  {
    id: 'ito',
    name: 'Itō Hirobumi',
    jpName: [{ text: '伊藤博文', ruby: 'いとうひろぶみ' }],
    track: 'japan',
    birth: 1841,
    death: 1909,
    role: 'First Prime Minister of Japan',
    eraTag: 'Meiji',
    bio: 'Architected the Meiji Constitution (1889) after studying Prussian constitutional law in Europe.',
  },

  // ==================== WORLD TRACK (BOTTOM) ====================
  {
    id: 'muhammad',
    name: 'Muhammad',
    jpName: [{ text: 'ムハンマド' }],
    track: 'world',
    birth: 570,
    death: 632,
    role: 'Founder of Islam',
    eraTag: 'Early Islamic',
    bio: 'United the Arabian Peninsula following the Hijra (622), launching a civilization that linked Eurasia via science and trade.',
  },
  {
    id: 'charlemagne',
    name: 'Charlemagne',
    jpName: [{ text: 'カール大帝', ruby: 'かーるたいてい' }],
    track: 'world',
    birth: 748,
    death: 814,
    role: 'King of the Franks & Emperor',
    eraTag: 'Carolingian',
    bio: 'Crowned Emperor in Rome (800 CE) just six years after Emperor Kanmu founded Heian-kyō (794).',
  },
  {
    id: 'avicenna',
    name: 'Avicenna (Ibn Sīnā)',
    jpName: [{ text: 'イブン＝シーナー' }],
    track: 'world',
    birth: 980,
    death: 1037,
    role: 'Islamic Golden Age Polymath',
    eraTag: 'Islamic Golden Age',
    bio: 'Wrote The Canon of Medicine, the foundational medical encyclopedia in both the Islamic world and medieval Europe for centuries.',
  },
  {
    id: 'genghis',
    name: 'Genghis Khan',
    jpName: [{ text: 'チンギス＝ハン' }],
    track: 'world',
    birth: 1162,
    death: 1227,
    role: 'Founder of Mongol Empire',
    eraTag: 'Mongol Era',
    bio: 'Unified the Eurasian steppe tribes in 1206; his grandson Kublai Khan later launched the Mongol invasions of Kamakura Japan.',
  },
  {
    id: 'marcopolo',
    name: 'Marco Polo',
    jpName: [{ text: 'マルコ＝ポーロ' }],
    track: 'world',
    birth: 1254,
    death: 1324,
    role: 'Venetian Traveler',
    eraTag: 'Late Medieval',
    bio: 'Introduced Europe to "Zipangu" (Japan) through Il Milione after serving at Kublai Khan’s Yuan court.',
  },
  {
    id: 'zhenghe',
    name: 'Zheng He',
    jpName: [{ text: '鄭和', ruby: 'ていわ' }],
    track: 'world',
    birth: 1371,
    death: 1433,
    role: 'Ming Treasure Fleet Admiral',
    eraTag: 'Ming Dynasty',
    bio: 'Led seven colossal Indian Ocean voyages reaching East Africa while Ashikaga Yoshimitsu traded with Ming China.',
  },
  {
    id: 'davinci',
    name: 'Leonardo da Vinci',
    jpName: [{ text: 'レオナルド＝ダ＝ヴィンチ' }],
    track: 'world',
    birth: 1452,
    death: 1519,
    role: 'High Renaissance Polymath',
    eraTag: 'Renaissance',
    bio: 'Master painter, anatomist, and engineer who lived through Japan’s Ōnin War and early Sengoku fragmentation.',
  },
  {
    id: 'elizabeth1',
    name: 'Queen Elizabeth I',
    jpName: [{ text: 'エリザベス1世', ruby: 'えりざべすいっせい' }],
    track: 'world',
    birth: 1533,
    death: 1603,
    role: 'Tudor Monarch of England',
    eraTag: 'Tudor / Early Modern',
    bio: 'Defeated the Spanish Armada (1588) and chartered the English East India Company (1600), the same year as Sekigahara.',
  },
  {
    id: 'shakespeare',
    name: 'William Shakespeare',
    jpName: [{ text: 'シェイクスピア' }],
    track: 'world',
    birth: 1564,
    death: 1616,
    role: 'English Playwright & Poet',
    eraTag: 'Elizabethan / Jacobean',
    bio: 'Authored Hamlet and Macbeth in London during the exact decades Tokugawa Ieyasu forged the Edo Shogunate—both died in 1616!',
  },
  {
    id: 'galileo',
    name: 'Galileo Galilei',
    jpName: [{ text: 'ガリレオ＝ガリレイ' }],
    track: 'world',
    birth: 1564,
    death: 1642,
    role: 'Father of Observational Astronomy',
    eraTag: 'Scientific Revolution',
    bio: 'Turned the telescope skyward in 1609 while Tokugawa Japan consolidated control over Nagasaki and foreign trade.',
  },
  {
    id: 'newton',
    name: 'Isaac Newton',
    jpName: [{ text: 'ニュートン' }],
    track: 'world',
    birth: 1643,
    death: 1727,
    role: 'Physicist & Mathematician',
    eraTag: 'Enlightenment',
    bio: 'Published Principia Mathematica (1687) just two years before Matsuo Bashō set off on his Narrow Road to the Deep North.',
  },
  {
    id: 'napoleon',
    name: 'Napoleon Bonaparte',
    jpName: [{ text: 'ナポレオン' }],
    track: 'world',
    birth: 1769,
    death: 1821,
    role: 'Emperor of the French',
    eraTag: 'Age of Revolutions',
    bio: 'His conquest of the Netherlands left Dejima in Nagasaki as one of the only places on Earth still flying the Dutch flag!',
  },
  {
    id: 'lincoln',
    name: 'Abraham Lincoln',
    jpName: [{ text: 'リンカン' }],
    track: 'world',
    birth: 1809,
    death: 1865,
    role: '16th US President',
    eraTag: '19th Century',
    bio: 'Issued the Emancipation Proclamation (1863) while Sakamoto Ryōma was negotiating the end of Japan’s feudal shogunate.',
  },
  {
    id: 'marx',
    name: 'Karl Marx',
    jpName: [{ text: 'マルクス' }],
    track: 'world',
    birth: 1818,
    death: 1883,
    role: 'Political Economist & Philosopher',
    eraTag: 'Industrial Era',
    bio: 'Published Das Kapital Vol. 1 in 1867—the exact year of Taisei Hōkan (return of imperial rule) in Japan.',
  },
  {
    id: 'einstein',
    name: 'Albert Einstein',
    jpName: [{ text: 'アインシュタイン' }],
    track: 'world',
    birth: 1879,
    death: 1955,
    role: 'Theoretical Physicist',
    eraTag: 'Modern',
    bio: 'Visited Taishō Japan in 1922 to huge public acclaim shortly after winning the Nobel Prize in Physics.',
  },
];

export const NOTABLE_OVERLAPS: NotableOverlap[] = [
  {
    id: 'ov_shotoku_muhammad',
    jpId: 'shotoku',
    worldId: 'muhammad',
    badge: '48-yr Overlap • 622 CE!',
    headline: 'Shōtoku Taishi & Muhammad (574–622)',
    insight:
      'Shōtoku Taishi died in 622 CE—the exact year of the Hijra, Year 1 of the Islamic calendar! Buddhism in Asuka Japan and Islam in Arabia crystallized simultaneously.',
  },
  {
    id: 'ov_murasaki_avicenna',
    jpId: 'murasaki',
    worldId: 'avicenna',
    badge: '34-yr Overlap',
    headline: 'Murasaki Shikibu & Avicenna (980–1014)',
    insight:
      'While Murasaki Shikibu penned The Tale of Genji at the Heian court, Avicenna (Ibn Sīnā) was compiling The Canon of Medicine in Persia—two pinnacles of 11th-century scholarship.',
  },
  {
    id: 'ov_nobunaga_elizabeth',
    jpId: 'nobunaga',
    worldId: 'elizabeth1',
    badge: '48-yr Overlap!',
    headline: 'Oda Nobunaga & Queen Elizabeth I (1534–1582)',
    insight:
      'Born just one year apart (1534 vs. 1533), both centralized state power against rival feudal/religious factions—and Elizabeth outlived Nobunaga until 1603, the year the Edo Shogunate began.',
  },
  {
    id: 'ov_hideyoshi_galileo',
    jpId: 'hideyoshi',
    worldId: 'galileo',
    badge: '34-yr Overlap',
    headline: 'Toyotomi Hideyoshi & Galileo Galilei (1564–1598)',
    insight:
      'When Hideyoshi unified Japan in 1590, Galileo was already a 26-year-old mathematics professor in Pisa experimenting with falling bodies.',
  },
  {
    id: 'ov_ieyasu_shakespeare',
    jpId: 'ieyasu',
    worldId: 'shakespeare',
    badge: 'Both Died in 1616!',
    headline: 'Tokugawa Ieyasu & William Shakespeare (1564–1616)',
    insight:
      'Overlapped for 52 years and both died in 1616 (within weeks of each other, alongside Cervantes!). English navigator William Adams even served as Ieyasu’s advisor in Edo while Shakespeare wrote in London.',
  },
  {
    id: 'ov_basho_newton',
    jpId: 'basho',
    worldId: 'newton',
    badge: '50-yr Overlap',
    headline: 'Matsuo Bashō & Isaac Newton (1644–1694)',
    insight:
      'Born just one year apart! Newton published Principia Mathematica (1687) two years before Bashō’s famous Oku no Hosomichi journey (1689).',
  },
  {
    id: 'ov_ryoma_lincoln',
    jpId: 'ryoma',
    worldId: 'lincoln',
    badge: '29-yr Overlap',
    headline: 'Sakamoto Ryōma & Abraham Lincoln (1836–1865)',
    insight:
      'Both sought national unity during civil turmoil and were assassinated just two years apart (Lincoln in 1865, Ryōma in 1867). US Civil War surplus rifles even flowed into Bakumatsu Japan!',
  },
  {
    id: 'ov_fukuzawa_marx',
    jpId: 'fukuzawa',
    worldId: 'marx',
    badge: '48-yr Overlap',
    headline: 'Fukuzawa Yukichi & Karl Marx (1835–1883)',
    insight:
      'Fukuzawa visited London in 1862 with the Takenouchi Mission while Karl Marx was actively researching Das Kapital inside the British Museum Reading Room!',
  },
];

export const MEET_QUIZ_QUESTIONS: MeetQuizQuestion[] = [
  {
    id: 'mq_1',
    kind: 'pair_yesno',
    prompt: 'Could Tokugawa Ieyasu and William Shakespeare have realistically met as contemporaries?',
    pair: ['ieyasu', 'shakespeare'],
    canMeet: true,
    explanation:
      'YES! They overlapped for 52 years (1564–1616) and famously both died in 1616. Englishman William Adams (Miura Anjin) actually became Ieyasu’s trusted diplomatic advisor in Edo!',
    shardsReward: 65,
  },
  {
    id: 'mq_2',
    kind: 'pick_pair',
    prompt: 'Which two historical figures overlapped as adults and could have realistically met?',
    candidatePairs: [
      ['nobunaga', 'napoleon'],
      ['murasaki', 'avicenna'],
      ['ryoma', 'davinci'],
      ['shotoku', 'genghis'],
    ],
    correctPairIndex: 1,
    explanation:
      'Murasaki Shikibu (c.973–1014) and Avicenna / Ibn Sīnā (980–1037) overlapped for 34 years at the turn of the 11th century—the other three pairs are separated by centuries!',
    shardsReward: 75,
  },
  {
    id: 'mq_3',
    kind: 'pair_yesno',
    prompt: 'Could Oda Nobunaga and Queen Elizabeth I have realistically met as contemporaneous rulers?',
    pair: ['nobunaga', 'elizabeth1'],
    canMeet: true,
    explanation:
      'YES! Born one year apart (1534 vs. 1533), they overlapped for all 48 years of Nobunaga’s life (1534–1582).',
    shardsReward: 65,
  },
  {
    id: 'mq_4',
    kind: 'pair_yesno',
    prompt: 'Could Sakamoto Ryōma and Napoleon Bonaparte have realistically met?',
    pair: ['ryoma', 'napoleon'],
    canMeet: false,
    explanation:
      'NO! Napoleon died in 1821—15 years before Sakamoto Ryōma was born in 1836. Ryōma’s true American contemporary was Abraham Lincoln (1809–1865)!',
    shardsReward: 65,
  },
  {
    id: 'mq_5',
    kind: 'pick_pair',
    prompt: 'During his 1862 mission to London, which famous thinker was living in the same city at the exact same time as Fukuzawa Yukichi?',
    candidatePairs: [
      ['fukuzawa', 'newton'],
      ['fukuzawa', 'shakespeare'],
      ['fukuzawa', 'marx'],
      ['fukuzawa', 'galileo'],
    ],
    correctPairIndex: 2,
    explanation:
      'Fukuzawa Yukichi (1835–1901) and Karl Marx (1818–1883) overlapped for 48 years! In 1862, Fukuzawa toured London while Marx was writing Das Kapital at the British Museum.',
    shardsReward: 75,
  },
  {
    id: 'mq_6',
    kind: 'pair_yesno',
    prompt: 'Could Shōtoku Taishi and Muhammad have lived during the exact same decades?',
    pair: ['shotoku', 'muhammad'],
    canMeet: true,
    explanation:
      'YES! Shōtoku Taishi (574–622) and Muhammad (570–632) overlapped for 48 years. Shōtoku Taishi died in 622 CE, the very year of the Hijra.',
    shardsReward: 70,
  },
  {
    id: 'mq_7',
    kind: 'pick_pair',
    prompt: 'Which Japanese and World pair overlapped for 29 years during the turbulent 1860s?',
    candidatePairs: [
      ['ieyasu', 'lincoln'],
      ['ryoma', 'lincoln'],
      ['basho', 'marx'],
      ['hideyoshi', 'napoleon'],
    ],
    correctPairIndex: 1,
    explanation:
      'Sakamoto Ryōma (1836–1867) and Abraham Lincoln (1809–1865) overlapped for 29 years across the Bakumatsu era and the American Civil War.',
    shardsReward: 75,
  },
];

export function getFigureById(id: string): HistoricalFigure | undefined {
  return LIFESPAN_FIGURES.find((f) => f.id === id);
}

export function computeOverlap(
  a: HistoricalFigure,
  b: HistoricalFigure
): { start: number; end: number; years: number; gapYears: number } {
  const start = Math.max(a.birth, b.birth);
  const end = Math.min(a.death, b.death);
  if (end >= start) {
    return { start, end, years: end - start, gapYears: 0 };
  }
  return { start: 0, end: 0, years: 0, gapYears: start - end };
}

export function getContemporaries(figure: HistoricalFigure): Array<{
  partner: HistoricalFigure;
  overlapYears: number;
  start: number;
  end: number;
  notable?: NotableOverlap;
}> {
  const results: Array<{
    partner: HistoricalFigure;
    overlapYears: number;
    start: number;
    end: number;
    notable?: NotableOverlap;
  }> = [];

  for (const other of LIFESPAN_FIGURES) {
    if (other.track === figure.track) continue;
    const ov = computeOverlap(figure, other);
    if (ov.years > 0) {
      const notable = NOTABLE_OVERLAPS.find(
        (n) =>
          (n.jpId === figure.id && n.worldId === other.id) ||
          (n.worldId === figure.id && n.jpId === other.id)
      );
      results.push({
        partner: other,
        overlapYears: ov.years,
        start: ov.start,
        end: ov.end,
        notable,
      });
    }
  }
  return results.sort((x, y) => y.overlapYears - x.overlapYears);
}

function yearToPct(year: number): number {
  const clamped = Math.max(LIFESPAN_MIN_YEAR, Math.min(LIFESPAN_MAX_YEAR, year));
  return ((clamped - LIFESPAN_MIN_YEAR) / (LIFESPAN_MAX_YEAR - LIFESPAN_MIN_YEAR)) * 100;
}

/**
 * Greedy lane packing so horizontal life-bars never collide on the same row.
 */
function packLanes(figures: HistoricalFigure[], minGapYears = 55): Array<{ figure: HistoricalFigure; lane: number }> {
  const sorted = [...figures].sort((a, b) => a.birth - b.birth);
  const laneEnds: number[] = [];
  const packed: Array<{ figure: HistoricalFigure; lane: number }> = [];

  for (const fig of sorted) {
    let assigned = -1;
    // Account for minimum visual bar width (~80 years visually for label legibility)
    const visualEnd = Math.max(fig.death, fig.birth + 95);
    for (let i = 0; i < laneEnds.length; i++) {
      if (fig.birth >= laneEnds[i] + minGapYears) {
        assigned = i;
        laneEnds[i] = visualEnd;
        break;
      }
    }
    if (assigned === -1) {
      assigned = laneEnds.length;
      laneEnds.push(visualEnd);
    }
    packed.push({ figure: fig, lane: assigned });
  }
  return packed;
}

export function renderLifespanRibbonHtml(
  selectedFigureId: string | null,
  selectedOverlapId: string | null,
  quizScoreCount: number
): string {
  const fig = selectedFigureId ? getFigureById(selectedFigureId) : null;
  const ov = selectedOverlapId ? NOTABLE_OVERLAPS.find((o) => o.id === selectedOverlapId) : null;

  return `
    <div class="lifespan-ribbon">
      <div class="ls-ribbon-left">
        <span class="ls-ribbon-badge">⏳ LIFESPAN OVERLAP • ${rb('同時代人物ライフスパン', 'どうじだいじんぶつらいふすぱん')}</span>
        <div class="ls-era-jumps">
          <button class="ls-jump-btn" data-ls-jump="600">Asuka–Heian</button>
          <button class="ls-jump-btn" data-ls-jump="1570">Sengoku & Tudor (1616!)</button>
          <button class="ls-jump-btn" data-ls-jump="1845">Bakumatsu & Meiji</button>
        </div>
      </div>
      <div class="ls-ribbon-right">
        ${
          ov
            ? `<span class="ls-active-callout">✦ <b>${escapeHtml(ov.badge)}</b> ${escapeHtml(ov.headline)}</span>`
            : fig
              ? `<span class="ls-active-callout">✦ Inspecting <b>${escapeHtml(fig.name)}</b> (${fig.approx ? 'c.' : ''}${fig.birth}–${fig.death})</span>`
              : `<span class="ls-active-callout">Click any life-bar or glowing cyan overlap band to compare contemporaries</span>`
        }
        <button id="btn-ls-quiz-open" class="btn-primary-gold btn-sm">
          🤝 Could They Have Met? Quiz${quizScoreCount > 0 ? ` (${quizScoreCount}/${MEET_QUIZ_QUESTIONS.length})` : ''}
        </button>
      </div>
    </div>
  `;
}

export function renderLifespanTimelineHtml(
  zoom: number,
  selectedFigureId: string | null,
  selectedOverlapId: string | null
): string {
  const jpFigs = LIFESPAN_FIGURES.filter((f) => f.track === 'japan');
  const wdFigs = LIFESPAN_FIGURES.filter((f) => f.track === 'world');
  const jpPacked = packLanes(jpFigs, 48);
  const wdPacked = packLanes(wdFigs, 48);

  const jpLanes = Math.max(2, ...jpPacked.map((p) => p.lane + 1));
  const wdLanes = Math.max(2, ...wdPacked.map((p) => p.lane + 1));
  const laneH = 22;

  const selectedFig = selectedFigureId ? getFigureById(selectedFigureId) : null;
  const activeOverlap = selectedOverlapId
    ? NOTABLE_OVERLAPS.find((o) => o.id === selectedOverlapId) ?? null
    : null;

  const partnerIds = new Set<string>();
  if (selectedFig) {
    for (const c of getContemporaries(selectedFig)) {
      partnerIds.add(c.partner.id);
    }
  } else if (activeOverlap) {
    partnerIds.add(activeOverlap.jpId);
    partnerIds.add(activeOverlap.worldId);
  }

  const canvasWidth = Math.round(1880 * Math.max(0.85, zoom));
  const ticks: number[] = [];
  for (let y = 600; y <= 1950; y += 100) {
    ticks.push(y);
  }

  const renderBar = (item: { figure: HistoricalFigure; lane: number }) => {
    const f = item.figure;
    const leftPct = yearToPct(f.birth);
    const rightPct = yearToPct(f.death);
    const widthPct = Math.max(3.6, rightPct - leftPct);
    const isSel = selectedFigureId === f.id;
    const isPartner = partnerIds.has(f.id);
    const dimmed = Boolean((selectedFig || activeOverlap) && !isSel && !isPartner);
    const spanYears = f.death - f.birth;
    const rangeTxt = `${f.approx ? 'c.' : ''}${f.birth}–${f.death}`;

    return `
      <button
        class="ls-bar ls-bar-${f.track} ${isSel ? 'is-selected' : ''} ${isPartner ? 'is-partner' : ''} ${dimmed ? 'is-dimmed' : ''}"
        data-ls-fig="${f.id}"
        style="left:${leftPct.toFixed(2)}%; width:${widthPct.toFixed(2)}%; top:${item.lane * laneH + 4}px;"
        title="${escapeHtml(f.name)} (${rangeTxt}, ${spanYears} yrs) — ${escapeHtml(f.role)}"
      >
        <span class="ls-bar-name">${escapeHtml(f.name)}</span>
        <span class="ls-bar-yrs">${rangeTxt}</span>
      </button>
    `;
  };

  return `
    <div class="ls-canvas" style="min-width:${canvasWidth}px;">
      <!-- Year Ruler -->
      <div class="ls-ruler">
        ${ticks
          .map(
            (y) => `
          <div class="ls-tick" style="left:${yearToPct(y).toFixed(2)}%;">
            <span>${y} CE</span>
          </div>
        `
          )
          .join('')}
      </div>

      <!-- Vertical Gridlines -->
      <div class="ls-gridlines" aria-hidden="true">
        ${ticks
          .map((y) => `<div class="ls-gridline" style="left:${yearToPct(y).toFixed(2)}%;"></div>`)
          .join('')}
      </div>

      <!-- Highlighted Vertical Overlap Bands -->
      <div class="ls-overlap-bands" aria-hidden="true">
        ${NOTABLE_OVERLAPS.map((ov) => {
          const jf = getFigureById(ov.jpId);
          const wf = getFigureById(ov.worldId);
          if (!jf || !wf) return '';
          const comp = computeOverlap(jf, wf);
          const lPct = yearToPct(comp.start);
          const wPct = Math.max(1.2, yearToPct(comp.end) - lPct);
          const isHot =
            selectedOverlapId === ov.id ||
            selectedFigureId === ov.jpId ||
            selectedFigureId === ov.worldId;
          return `
            <div class="ls-vband ${isHot ? 'is-hot' : ''}" style="left:${lPct.toFixed(2)}%; width:${wPct.toFixed(2)}%;"></div>
          `;
        }).join('')}
      </div>

      <!-- Japan Track (Top) -->
      <div class="ls-track ls-track-japan" style="height:${jpLanes * laneH + 10}px;">
        <div class="ls-track-tag tag-jp">${renderRuby([{ text: '日本史', ruby: 'にほんし' }])}</div>
        <div class="ls-bars-layer">
          ${jpPacked.map(renderBar).join('')}
        </div>
      </div>

      <!-- Glowing Contemporaneous Bridge Badges -->
      <div class="ls-bridge-row">
        ${NOTABLE_OVERLAPS.map((ov) => {
          const jf = getFigureById(ov.jpId);
          const wf = getFigureById(ov.worldId);
          if (!jf || !wf) return '';
          const comp = computeOverlap(jf, wf);
          const midPct = yearToPct((comp.start + comp.end) / 2);
          const isHot =
            selectedOverlapId === ov.id ||
            selectedFigureId === ov.jpId ||
            selectedFigureId === ov.worldId;
          return `
            <button
              class="ls-ov-badge ${isHot ? 'is-hot' : ''}"
              data-ls-ov="${ov.id}"
              style="left:${midPct.toFixed(2)}%;"
              title="${escapeHtml(ov.headline)}: ${escapeHtml(ov.insight)}"
            >
              ⚡ ${escapeHtml(ov.badge)}
            </button>
          `;
        }).join('')}
      </div>

      <!-- World Track (Bottom) -->
      <div class="ls-track ls-track-world" style="height:${wdLanes * laneH + 10}px;">
        <div class="ls-track-tag tag-wd">${renderRuby([{ text: '世界史', ruby: 'せかいし' }])}</div>
        <div class="ls-bars-layer">
          ${wdPacked.map(renderBar).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderLifespanInspectorCardHtml(
  selectedFigureId: string | null,
  selectedOverlapId: string | null
): string {
  if (selectedOverlapId) {
    const ov = NOTABLE_OVERLAPS.find((o) => o.id === selectedOverlapId);
    if (!ov) return '';
    const jf = getFigureById(ov.jpId);
    const wf = getFigureById(ov.worldId);
    if (!jf || !wf) return '';
    const comp = computeOverlap(jf, wf);
    return `
      <div class="ls-inspector-card" role="region" aria-label="Overlap Details">
        <div class="ls-insp-head">
          <div>
            <span class="ls-insp-kicker">⚡ CONTEMPORANEOUS OVERLAP • ${escapeHtml(ov.badge)}</span>
            <h4>${escapeHtml(ov.headline)}</h4>
          </div>
          <button id="btn-ls-close-insp" class="close-btn" title="Close">✕</button>
        </div>
        ${renderMiniPairBarsHtml(jf, wf)}
        <p class="ls-insp-bio">${escapeHtml(ov.insight)}</p>
        <div class="ls-insp-meta">
          <span>Shared Years: <b>${comp.start}–${comp.end} CE (${comp.years} yrs)</b></span>
          <button class="mini-cyan-btn" data-ls-fig="${jf.id}">Inspect ${escapeHtml(jf.name)}</button>
          <button class="mini-gold-btn" data-ls-fig="${wf.id}">Inspect ${escapeHtml(wf.name)}</button>
        </div>
      </div>
    `;
  }

  if (!selectedFigureId) return '';
  const fig = getFigureById(selectedFigureId);
  if (!fig) return '';
  const contemporaries = getContemporaries(fig);

  return `
    <div class="ls-inspector-card" role="region" aria-label="Historical Figure Lifespan">
      <div class="ls-insp-head">
        <div>
          <span class="ls-insp-kicker">${fig.track === 'japan' ? '🇯🇵 JAPAN TRACK' : '🌍 WORLD TRACK'} • ${escapeHtml(fig.eraTag.toUpperCase())} • ${fig.approx ? 'c.' : ''}${fig.birth}–${fig.death} (${fig.death - fig.birth} yrs)</span>
          <h4>${escapeHtml(fig.name)} <span class="ls-insp-jp">${renderRuby(fig.jpName)}</span></h4>
        </div>
        <button id="btn-ls-close-insp" class="close-btn" title="Close">✕</button>
      </div>
      <div class="ls-insp-role">${escapeHtml(fig.role)}</div>
      <p class="ls-insp-bio">${escapeHtml(fig.bio)}</p>
      <div class="ls-insp-contemp">
        <span class="box-label">CONTEMPORANEOUS COUNTERPARTS (${contemporaries.length})</span>
        <div class="ls-contemp-pills">
          ${
            contemporaries.length > 0
              ? contemporaries
                  .map(
                    (c) => `
                  <button class="ls-contemp-pill ${c.notable ? 'is-notable' : ''}" data-ls-fig="${c.partner.id}">
                    <b>${escapeHtml(c.partner.name)}</b>
                    <span>${c.start}–${c.end} (${c.overlapYears}y)</span>
                    ${c.notable ? `<em>⚡ ${escapeHtml(c.notable.badge)}</em>` : ''}
                  </button>
                `
                  )
                  .join('')
              : `<span class="ls-empty-note">No direct overlap in this curated view.</span>`
          }
        </div>
      </div>
    </div>
  `;
}

export function renderMiniPairBarsHtml(a: HistoricalFigure, b: HistoricalFigure): string {
  const minY = Math.min(a.birth, b.birth) - 10;
  const maxY = Math.max(a.death, b.death) + 10;
  const span = Math.max(1, maxY - minY);
  const toP = (y: number) => ((y - minY) / span) * 100;
  const ov = computeOverlap(a, b);

  return `
    <div class="ls-mini-compare">
      <div class="ls-mc-row">
        <div class="ls-mc-lbl"><b>${escapeHtml(a.name)}</b> <span>(${a.approx ? 'c.' : ''}${a.birth}–${a.death})</span></div>
        <div class="ls-mc-track">
          ${
            ov.years > 0
              ? `<div class="ls-mc-ov-band" style="left:${toP(ov.start).toFixed(1)}%; width:${(toP(ov.end) - toP(ov.start)).toFixed(1)}%;"></div>`
              : ''
          }
          <div class="ls-mc-bar bar-${a.track}" style="left:${toP(a.birth).toFixed(1)}%; width:${Math.max(4, toP(a.death) - toP(a.birth)).toFixed(1)}%;"></div>
        </div>
      </div>
      <div class="ls-mc-row">
        <div class="ls-mc-lbl"><b>${escapeHtml(b.name)}</b> <span>(${b.approx ? 'c.' : ''}${b.birth}–${b.death})</span></div>
        <div class="ls-mc-track">
          ${
            ov.years > 0
              ? `<div class="ls-mc-ov-band" style="left:${toP(ov.start).toFixed(1)}%; width:${(toP(ov.end) - toP(ov.start)).toFixed(1)}%;"></div>`
              : ''
          }
          <div class="ls-mc-bar bar-${b.track}" style="left:${toP(b.birth).toFixed(1)}%; width:${Math.max(4, toP(b.death) - toP(b.birth)).toFixed(1)}%;"></div>
        </div>
      </div>
      <div class="ls-mc-footer">
        <span>${minY + 10} CE</span>
        <span class="ls-mc-verdict ${ov.years > 0 ? 'verdict-yes' : 'verdict-no'}">
          ${
            ov.years > 0
              ? `⚡ Overlapped ${ov.years} years (${ov.start}–${ov.end} CE)`
              : `✕ Separated by ${ov.gapYears} years (No overlap)`
          }
        </span>
        <span>${maxY - 10} CE</span>
      </div>
    </div>
  `;
}

export function renderMeetQuizModalHtml(
  qIdx: number,
  chosen: number | null,
  correctIds: Set<string>
): string {
  const q = MEET_QUIZ_QUESTIONS[qIdx % MEET_QUIZ_QUESTIONS.length];
  const answered = chosen !== null;
  let isCorrect = false;
  let comparePair: [HistoricalFigure, HistoricalFigure] | null = null;

  if (q.kind === 'pair_yesno' && q.pair) {
    isCorrect = answered && ((chosen === 0 && Boolean(q.canMeet)) || (chosen === 1 && !q.canMeet));
    const a = getFigureById(q.pair[0]);
    const b = getFigureById(q.pair[1]);
    if (a && b) comparePair = [a, b];
  } else if (q.kind === 'pick_pair' && q.candidatePairs) {
    isCorrect = answered && chosen === q.correctPairIndex;
    const targetPair = q.candidatePairs[q.correctPairIndex ?? 0];
    const a = getFigureById(targetPair[0]);
    const b = getFigureById(targetPair[1]);
    if (a && b) comparePair = [a, b];
  }

  return `
    <div class="nuance-backdrop" id="modal-backdrop">
      <div class="nuance-card ls-quiz-modal" role="dialog" aria-label="Could They Have Met Quick Quiz">
        <div class="panel-header">
          <div>
            <div class="panel-kicker">🤝 LIFESPAN OVERLAP CHALLENGE • ${rb('同時代クイズ', 'どうじだいくいず')} (${qIdx + 1}/${MEET_QUIZ_QUESTIONS.length})</div>
            <h3 class="panel-title">Could They Have Realistically Met?</h3>
          </div>
          <button id="btn-close-modal" class="close-btn" title="Close Quiz">✕</button>
        </div>

        <div class="ls-quiz-progress">
          ${MEET_QUIZ_QUESTIONS.map(
            (item, idx) =>
              `<button class="ls-qdot ${idx === qIdx ? 'active' : ''} ${correctIds.has(item.id) ? 'done' : ''}" data-lsq-jump="${idx}">${idx + 1}</button>`
          ).join('')}
        </div>

        <div class="ls-quiz-prompt">${escapeHtml(q.prompt)}</div>

        ${
          q.kind === 'pair_yesno' && comparePair
            ? `
          <div class="ls-pair-showcase">
            <div class="ls-fig-card card-jp">
              <span class="ls-fc-tag">🇯🇵 JAPAN • ${escapeHtml(comparePair[0].eraTag)}</span>
              <h4>${escapeHtml(comparePair[0].name)}</h4>
              <div class="ls-fc-jp">${renderRuby(comparePair[0].jpName)}</div>
              <div class="ls-fc-role">${escapeHtml(comparePair[0].role)}</div>
              ${answered ? `<div class="ls-fc-dates">${comparePair[0].approx ? 'c.' : ''}${comparePair[0].birth}–${comparePair[0].death}</div>` : '<div class="ls-fc-dates">???? – ????</div>'}
            </div>
            <div class="ls-vs-badge">VS</div>
            <div class="ls-fig-card card-wd">
              <span class="ls-fc-tag">🌍 WORLD • ${escapeHtml(comparePair[1].eraTag)}</span>
              <h4>${escapeHtml(comparePair[1].name)}</h4>
              <div class="ls-fc-jp">${renderRuby(comparePair[1].jpName)}</div>
              <div class="ls-fc-role">${escapeHtml(comparePair[1].role)}</div>
              ${answered ? `<div class="ls-fc-dates">${comparePair[1].approx ? 'c.' : ''}${comparePair[1].birth}–${comparePair[1].death}</div>` : '<div class="ls-fc-dates">???? – ????</div>'}
            </div>
          </div>
          <div class="ls-yesno-row">
            <button class="quiz-opt ${answered ? (q.canMeet ? 'opt-correct' : chosen === 0 ? 'opt-wrong' : '') : ''}" data-lsq-opt="0">
              ✓ YES — They Overlapped in Lifetime!
            </button>
            <button class="quiz-opt ${answered ? (!q.canMeet ? 'opt-correct' : chosen === 1 ? 'opt-wrong' : '') : ''}" data-lsq-opt="1">
              ✕ NO — Different Centuries / No Overlap
            </button>
          </div>
        `
            : q.candidatePairs
              ? `
          <div class="quiz-options">
            ${q.candidatePairs
              .map((pair, idx) => {
                const a = getFigureById(pair[0]);
                const b = getFigureById(pair[1]);
                if (!a || !b) return '';
                let cls = 'quiz-opt';
                if (answered) {
                  if (idx === q.correctPairIndex) cls += ' opt-correct';
                  else if (idx === chosen) cls += ' opt-wrong';
                }
                return `
                  <button class="${cls}" data-lsq-opt="${idx}">
                    <b>${escapeHtml(a.name)}</b> (${renderRuby(a.jpName)}) &nbsp;🤝&nbsp; <b>${escapeHtml(b.name)}</b> (${renderRuby(b.jpName)})
                  </button>
                `;
              })
              .join('')}
          </div>
        `
              : ''
        }

        ${
          answered && comparePair
            ? `
          <div class="ls-quiz-reveal">
            ${renderMiniPairBarsHtml(comparePair[0], comparePair[1])}
            <div class="quiz-explain ${isCorrect ? 'exp-ok' : 'exp-err'}">
              <b>${isCorrect ? `✓ Chronometric Match! (+${q.shardsReward} Shards & +45 XP)` : '✕ Temporal Distortion Detected:'}</b>
              ${escapeHtml(q.explanation)}
            </div>
            <div class="ls-quiz-actions">
              <button id="btn-lsq-next" class="btn-primary-gold btn-sm">
                ${qIdx + 1 < MEET_QUIZ_QUESTIONS.length ? 'Next Pair →' : 'Play Again (Q1) ↺'}
              </button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    </div>
  `;
}
