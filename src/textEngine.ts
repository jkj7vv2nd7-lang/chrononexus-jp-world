import { RubySegment } from './types';

/**
 * Dual-Language Text Engine for ChronoNexus.
 * Renders Japanese historical terminology with semantic <ruby><rt> furigana
 * that can be toggled live across the entire UI via CSS class `.furigana-off`.
 */
export function renderRuby(segments: RubySegment[]): string {
  return segments
    .map((seg) => {
      if (seg.ruby) {
        return `<ruby class="jp-ruby">${escapeHtml(seg.text)}<rp>(</rp><rt>${escapeHtml(seg.ruby)}</rt><rp>)</rp></ruby>`;
      }
      return escapeHtml(seg.text);
    })
    .join('');
}

/**
 * Convenience builder for inline ruby HTML in narrative strings.
 */
export function rb(kanji: string, reading: string): string {
  return `<ruby class="jp-ruby">${escapeHtml(kanji)}<rp>(</rp><rt>${escapeHtml(reading)}</rt><rp>)</rp></ruby>`;
}

/**
 * Formats a numeric historical year into museum-grade BCE / CE notation.
 */
export function formatYear(year: number): string {
  const rounded = Math.round(year);
  if (rounded < 0) {
    return `${Math.abs(rounded).toLocaleString('en-US')} BCE`;
  }
  if (rounded === 0) {
    return '1 CE';
  }
  return `${rounded} CE`;
}

/**
 * Compact year formatter for timeline ticks.
 */
export function formatYearShort(year: number): string {
  const rounded = Math.round(year);
  if (rounded < 0) {
    const abs = Math.abs(rounded);
    return abs >= 1000 ? `${(abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}k BCE` : `${abs} BCE`;
  }
  return `${rounded}`;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
