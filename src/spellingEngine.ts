import { InputStrictnessMode, RubySegment } from './types';

export interface TermCheckSpec {
  primaryKanji: string;
  jpRuby: RubySegment[];
  readings: string[]; // Acceptable hiragana / katakana / romaji readings (accepted in Balanced, shown in Strict)
  officialVariants: string[]; // Official Japanese textbook spelling variants (accepted in BOTH Balanced & Strict)
  tiles?: string[]; // Optional tile-assembly pieces for Balanced Mode
}

export interface SpellingCheckResult {
  matched: boolean;
  matchType: 'exact' | 'variant' | 'kana_reading' | 'miss';
  normalizedInput: string;
  primaryDisplay: string;
  note: string;
}

/**
 * Curated dictionary of official Japanese high school textbook spelling variants
 * (Yamakawa / Tokyo Shoseki / Jikkyo / Teikoku) used across all normalization checks.
 */
const GLOBAL_TEXTBOOK_VARIANTS: string[][] = [
  ['ハンムラビ', 'ハムラビ', 'ハンムラビ法典', 'ハムラビ法典'],
  ['ウェストファリア', 'ヴェストファーレン', 'ウェストファリア条約', 'ヴェストファーレン条約'],
  ['ヴェルサイユ', 'ベルサイユ', 'ヴェルサイユ条約', 'ベルサイユ条約'],
  ['アヘン戦争', '阿片戦争', 'あへん戦争'],
  ['ルネサンス', 'ルネッサンス'],
  ['ペリー', 'ペリイ'],
  ['イスラーム', 'イスラム'],
  ['ムハンマド', 'マホメット'],
  ['ヴィクトリア', 'ビクトリア'],
  ['ヴァイマル', 'ワイマール', 'ワイマル'],
  ['メソポタミア', 'メソポタミヤ'],
  ['ヴァスコ・ダ・ガマ', 'バスコ・ダ・ガマ', 'ヴァスコダガマ', 'バスコダガマ'],
  ['マゼラン', 'マジェラン'],
  ['シャルルマーニュ', 'カール大帝'],
  ['日米和親条約', '神奈川条約'],
  ['大日本帝国憲法', '明治憲法'],
  ['五・四運動', '五四運動', '5・4運動'],
  ['二十一カ条の要求', '二十一か条の要求', '21カ条の要求', '二十一ヶ条の要求'],
];

/**
 * Converts Katakana to Hiragana for lenient reading comparison.
 */
export function katakanaToHiragana(str: string): string {
  return str.replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

/**
 * Smart normalization:
 * 1. Unicode NFKC (converts full-width ASCII/digits/katakana to standard forms)
 * 2. Lowercase ASCII
 * 3. Strips whitespace, middle dots (・), hyphens, parentheses, and Japanese/English punctuation
 * 4. Normalizes long vowel marks and small/large katakana variants where safe
 */
export function normalizeHistoryInput(raw: string): string {
  return raw
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\s　・･·\-‐‑–—―ー=＝,，.。()（）「」『』\[\]【】]/g, '');
}

/**
 * Expands a canonical term with any matching official textbook spelling variants.
 */
function expandTextbookVariants(baseTerms: string[]): Set<string> {
  const result = new Set<string>();
  const normalizedSeeds = baseTerms.map((t) => normalizeHistoryInput(t)).filter(Boolean);
  for (const s of normalizedSeeds) result.add(s);

  for (const group of GLOBAL_TEXTBOOK_VARIANTS) {
    const normGroup = group.map((g) => normalizeHistoryInput(g));
    if (normGroup.some((ng) => result.has(ng))) {
      for (const ng of normGroup) result.add(ng);
    }
  }
  return result;
}

/**
 * Evaluates player typed/assembled input against a core exam term under the active
 * Input & Spelling Strictness mode ('tempo' | 'balanced' | 'strict').
 */
export function evaluateTermInput(
  rawInput: string,
  spec: TermCheckSpec,
  strictness: InputStrictnessMode
): SpellingCheckResult {
  const norm = normalizeHistoryInput(rawInput);
  const primaryNorm = normalizeHistoryInput(spec.primaryKanji);

  if (!norm) {
    return {
      matched: false,
      matchType: 'miss',
      normalizedInput: '',
      primaryDisplay: spec.primaryKanji,
      note: 'Please enter an answer first.',
    };
  }

  // 1. Exact primary textbook kanji/katakana match (after full/half-width normalization)
  if (norm === primaryNorm) {
    return {
      matched: true,
      matchType: 'exact',
      normalizedInput: norm,
      primaryDisplay: spec.primaryKanji,
      note: `Exact textbook form matched! Primary form: ${spec.primaryKanji}`,
    };
  }

  // 2. Official Japanese textbook spelling variant (e.g. ハンムラビ / ハムラビ, 阿片戦争 / アヘン戦争)
  const officialSet = expandTextbookVariants([spec.primaryKanji, ...spec.officialVariants]);
  if (officialSet.has(norm)) {
    return {
      matched: true,
      matchType: 'variant',
      normalizedInput: norm,
      primaryDisplay: spec.primaryKanji,
      note: `Official textbook variant accepted! Primary textbook form: ${spec.primaryKanji}`,
    };
  }

  // 3. Kana / reading match (accepted in Balanced & Tempo modes; flagged in Private-University Strict Mode)
  const normHira = katakanaToHiragana(norm);
  const readingNorms = new Set<string>();
  for (const r of spec.readings) {
    const nr = normalizeHistoryInput(r);
    if (nr) {
      readingNorms.add(nr);
      readingNorms.add(katakanaToHiragana(nr));
    }
  }
  const rubyCombined = spec.jpRuby.map((s) => s.ruby || s.text).join('');
  if (rubyCombined) {
    const nr = normalizeHistoryInput(rubyCombined);
    readingNorms.add(nr);
    readingNorms.add(katakanaToHiragana(nr));
  }

  if (readingNorms.has(norm) || readingNorms.has(normHira)) {
    if (strictness === 'strict') {
      return {
        matched: false,
        matchType: 'miss',
        normalizedInput: norm,
        primaryDisplay: spec.primaryKanji,
        note: `Reading recognized, but Private-University Strict Mode requires full Kanji/Katakana textbook spelling: ${spec.primaryKanji}`,
      };
    }
    return {
      matched: true,
      matchType: 'kana_reading',
      normalizedInput: norm,
      primaryDisplay: spec.primaryKanji,
      note: `Kana/reading accepted in Balanced Mode! Primary textbook kanji form: ${spec.primaryKanji}`,
    };
  }

  return {
    matched: false,
    matchType: 'miss',
    normalizedInput: norm,
    primaryDisplay: spec.primaryKanji,
    note: `Not a match. Primary textbook form: ${spec.primaryKanji}`,
  };
}

/**
 * Builds a TermCheckSpec dynamically from any HistoricalNode's jpTerm & title
 * so every Campaign node supports Balanced tile-assembly and Strict kanji input.
 */
export function buildTermSpecFromNode(
  title: string,
  jpTerm: RubySegment[]
): TermCheckSpec {
  const primaryKanji = jpTerm.map((s) => s.text).join('') || title;
  const readingStr = jpTerm.map((s) => s.ruby || s.text).join('');
  const englishClean = title.split('(')[0].split('&')[0].trim();

  // Build tile chunks for Balanced Mode tile-assembly
  const chars = Array.from(primaryKanji);
  const tiles: string[] = [];
  if (chars.length <= 4) {
    tiles.push(...chars);
  } else {
    for (let i = 0; i < chars.length; i += 2) {
      tiles.push(chars.slice(i, i + 2).join(''));
    }
  }
  // Add 2 plausible distractor tiles so tile assembly requires real recall
  const distractorPool = ['条約', '幕府', '改革', '帝国', '時代', '革命', '戦争', '憲法'];
  for (const d of distractorPool) {
    if (!primaryKanji.includes(d) && tiles.length < 6) {
      tiles.push(d);
    }
  }
  // Deterministic shuffle based on primaryKanji char codes
  const seed = primaryKanji.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const shuffled = [...tiles].sort((a, b) => {
    const ha = (a.charCodeAt(0) * 31 + seed) % 97;
    const hb = (b.charCodeAt(0) * 31 + seed) % 97;
    return ha - hb;
  });

  return {
    primaryKanji,
    jpRuby: jpTerm,
    readings: [readingStr, englishClean].filter(Boolean),
    officialVariants: [primaryKanji],
    tiles: shuffled,
  };
}

export const STRICTNESS_META: Record<
  InputStrictnessMode,
  {
    id: InputStrictnessMode;
    label: string;
    shortLabel: string;
    jpLabel: string;
    icon: string;
    desc: string;
  }
> = {
  tempo: {
    id: 'tempo',
    label: 'Tempo Mode',
    shortLabel: 'Tempo',
    jpLabel: 'テンポ重視（選択・並替）',
    icon: '⚡',
    desc: 'Multiple-choice & drag-and-drop ordering only for rapid study flow.',
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced Mode',
    shortLabel: 'Balanced',
    jpLabel: 'バランス（選択＋重要語入力/タイル）',
    icon: '⚖️',
    desc: 'Multiple-choice main, plus manual typing or tile-assembly for core exam terms (accepts kana & textbook variants).',
  },
  strict: {
    id: 'strict',
    label: 'Private-University Strict Mode',
    shortLabel: 'Strict Kanji',
    jpLabel: '難関私大（漢字・カタカナ完全記述）',
    icon: '✍️',
    desc: 'Full manual Kanji/Katakana input with smart full/half-width & official textbook variant normalization (e.g. ハンムラビ/ハムラビ).',
  },
};
