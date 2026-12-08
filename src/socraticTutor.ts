import { contentRegistry } from './data/contentLoader';

export interface SocraticHintSet {
  contextHint: string;
  mechanismHint: string;
  narrowingHint: string;
  textbookRef: string;
}

export interface SocraticQuestionContext {
  questionId: string;
  eraId?: string;
  promptText: string;
  correctAnswerText: string;
  explanationText?: string;
}

const CURATED_SOCRATIC_HINTS: Record<string, SocraticHintSet> = {
  q_jomon: {
    contextHint: 'Think about post-Ice Age Japan (c. 10,000 BCE) before wet-rice agriculture arrived from the Korean Peninsula.',
    mechanismHint: 'Communities relied on abundant deciduous forests and coastal fisheries, needing sturdy clay vessels to boil nuts and shellfish.',
    narrowingHint: 'Eliminate Yayoi wet-rice farming, Kofun tombs, and Asuka Ritsuryō codes—focus on cord-marked pottery and foraging.',
    textbookRef: 'Yamakawa 日本史探究 (Jōmon Period)',
  },
  q_himiko: {
    contextHint: 'We are looking for a 3rd-century CE Chinese dynastic chronicle, not Japan’s 8th-century Kojiki or Nihon Shoki.',
    mechanismHint: 'During China’s Three Kingdoms period, the northern state of Wei documented diplomatic tribute from Queen Himiko in 239 CE.',
    narrowingHint: 'Look for the "Account of the Wa" inside the Records of Wei (魏志倭人伝).',
    textbookRef: 'MEXT 日本史探究 (Yamatai & Wei Diplomacy)',
  },
  q_edo_sakoku: {
    contextHint: 'Consider Tokugawa Iemitsu’s 1630s maritime control policies culminating after the 1637–1638 Shimabara-Amakusa Rebellion.',
    mechanismHint: 'The Bakufu expelled Iberian Catholic powers but kept regulated trade open through four gateways—especially Nagasaki’s Dejima.',
    narrowingHint: 'Which European Protestant trading company separated commerce from missionary work?',
    textbookRef: 'Yamakawa 日本史探究 (Sakoku & Four Portals)',
  },
  q_meiji: {
    contextHint: 'Focus on the 1868–1890 Meiji state-building drive under Fukoku Kyōhei (富国強兵).',
    mechanismHint: 'Revising the Ansei Unequal Treaties required proving Japan had centralized taxation, modern law, and a constitutional system.',
    narrowingHint: 'Connect the abolition of feudal domains (1871) and Western institutional borrowing directly to national sovereignty.',
    textbookRef: 'MEXT 歴史総合 (Meiji Restoration)',
  },
};

function stripHtml(html: string): string {
  return html.replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Generates 3 progressive, textbook-grounded Socratic hints without spoiling the answer immediately.
 */
export function buildSocraticHints(ctx: SocraticQuestionContext): SocraticHintSet {
  const curated = CURATED_SOCRATIC_HINTS[ctx.questionId];
  if (curated) return curated;

  const era = ctx.eraId ? contentRegistry.getEras().find((e) => e.id === ctx.eraId) : undefined;
  const cleanExp = stripHtml(ctx.explanationText ?? '');
  const cleanCorrect = stripHtml(ctx.correctAnswerText);

  const contextHint = era
    ? `Anchor this in the ${era.name} (${era.rangeLabel}): ${era.summary}`
    : 'Locate the exact century and geopolitical setting first—ask whether this event belongs to classical centralization, feudal transition, or modern imperialism.';

  // Extract a causal middle sentence or mechanism clue without printing the exact answer verbatim
  let mechanismHint =
    'Trace the cause-and-effect chain: which political, economic, or international pressure forced actors in this era to respond?';
  if (cleanExp.length > 24) {
    const masked = cleanCorrect.length >= 4
      ? cleanExp.replace(new RegExp(cleanCorrect.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[target concept]')
      : cleanExp;
    const firstSentence = masked.split(/(?<=[.!?。])\s+/)[0] ?? masked;
    mechanismHint = firstSentence.length > 160 ? `${firstSentence.slice(0, 157)}…` : firstSentence;
  }

  // Narrowing clue: structural hint (initial letter / keyword length / domain) without giving away the full answer
  const words = cleanCorrect.split(/\s+/).filter((w) => w.length > 2);
  const firstChar = cleanCorrect.slice(0, 2);
  const narrowingHint =
    words.length >= 2
      ? `Narrowing Clue: Look closely at the option referring to "${firstChar}…" (${words.length} key words) that directly resolves the causal tension above.`
      : `Narrowing Clue: Eliminate anachronistic options from other eras and check the option starting with "${firstChar}…" that matches verified textbook terminology.`;

  return {
    contextHint,
    mechanismHint,
    narrowingHint,
    textbookRef: era ? `MEXT Curriculum • ${era.name}` : 'MEXT Verified Textbook Consensus',
  };
}

/**
 * Renders the inline Adaptive Socratic Tutor widget HTML for any failed question.
 * `step` = 0 (collapsed button only), 1 (Hint 1), 2 (Hints 1-2), 3 (Hints 1-3 + Retry).
 */
export function renderSocraticTutorHtml(
  key: string,
  step: number,
  ctx: SocraticQuestionContext,
  allowRetry = true
): string {
  const hints = buildSocraticHints(ctx);
  if (step <= 0) {
    return `
      <div class="socratic-bar">
        <button class="btn-socratic-open" data-socratic-next="${key}" type="button">
          🦉 Adaptive Socratic Tutor — Guide Me (Hint 1/3)
        </button>
      </div>
    `;
  }

  return `
    <div class="socratic-panel">
      <div class="socratic-head">
        <span class="socratic-title">🦉 ADAPTIVE SOCRATIC TUTOR</span>
        <span class="ai-badge-verified">[Verified Textbook Fact]</span>
      </div>
      <div class="socratic-steps">
        <div class="socratic-step">
          <span class="socratic-step-num">Hint 1 • Era & Context</span>
          <p>${hints.contextHint}</p>
        </div>
        ${
          step >= 2
            ? `
          <div class="socratic-step">
            <span class="socratic-step-num">Hint 2 • Mechanism & Causality</span>
            <p>${hints.mechanismHint}</p>
          </div>
        `
            : ''
        }
        ${
          step >= 3
            ? `
          <div class="socratic-step socratic-step-final">
            <span class="socratic-step-num">Hint 3 • Narrowing Clue</span>
            <p>${hints.narrowingHint}</p>
          </div>
        `
            : ''
        }
      </div>
      <div class="socratic-foot">
        <span class="socratic-ref">📘 ${hints.textbookRef}</span>
        <div class="socratic-actions">
          ${
            step < 3
              ? `<button class="btn-socratic-more" data-socratic-next="${key}" type="button">Next Hint (${step + 1}/3) →</button>`
              : ''
          }
          ${
            allowRetry
              ? `<button class="btn-socratic-retry" data-socratic-retry="${key}" type="button">↺ Retry Question</button>`
              : ''
          }
        </div>
      </div>
    </div>
  `;
}
