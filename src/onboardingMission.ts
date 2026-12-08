import { contentRegistry } from './data/contentLoader';
import { FORGE_FLASHCARDS } from './data/memoryForgeData';
import { GameStateManager } from './gameState';
import { computeRetentionSummary } from './memoryForgeEngine';
import { escapeHtml, renderRuby } from './textEngine';
import { DifficultyTier } from './types';

// ==================== 1. 1868 INTERACTIVE ONBOARDING MISSION ====================

export interface Mission1868Step {
  step: number;
  kicker: string;
  title: string;
  body: string;
  actionLabel: string;
  completedCheck?: (state: GameStateManager) => boolean;
}

export const MISSION_1868_STEPS: Mission1868Step[] = [
  {
    step: 0,
    kicker: 'STEP 1 / 4 • TIMELINE SCRUBBING & ERA AUDIO',
    title: 'Jump to 1868 CE — Meiji Dawn',
    body: 'In 1868, the Tokugawa Shogunate fell and Japan entered the Meiji Restoration while Europe and America surged with steam railways and telegraphs. Scrub the timeline toward <b>1868 CE</b> (or tap below) to watch the 3D globe borders shift and hear the ambient music transition into 19th-century clockwork & brass.',
    actionLabel: 'Scrub & Jump to 1868 CE →',
  },
  {
    step: 1,
    kicker: 'STEP 2 / 4 • PARALLEL SYNC-LOCK',
    title: 'Connect Japan & World History',
    body: 'Toggle <b>SYNC-LOCK</b> (<kbd class="cn-kbd">S</kbd>) to illuminate the glowing cyan arc linking <b>1868 Meiji Restoration</b> with simultaneous global events like <b>German Unification (1871)</b> and the <b>Suez Canal (1869)</b>.',
    actionLabel: 'Engage Sync-Lock & Focus Arc →',
  },
  {
    step: 2,
    kicker: 'STEP 3 / 4 • NODE & CAUSALITY INSPECTION',
    title: 'Why Did Modernization Accelerate?',
    body: 'Open the <b>Meiji Restoration & Charter Oath</b> node to see how Western gunboat diplomacy (1853 Perry, 1858 Unequal Treaties) created urgent domestic pressure for constitutional reform, railways, and conscription.',
    actionLabel: 'Inspect 1868 Node Causality →',
  },
  {
    step: 3,
    kicker: 'STEP 4 / 4 • QUICK CAUSALITY CHECK',
    title: 'Verify the 1868 Turning Point',
    body: 'Which global pressure directly accelerated Japan’s Meiji Charter Oath (1868) and Iwakura Mission (1871–73)?',
    actionLabel: 'Complete Mission',
  },
];

export const MISSION_1868_QUIZ = {
  options: [
    'Revising unequal treaties & Western industrial imperialism',
    'The collapse of the Roman Empire in 476 CE',
    'The Mongol invasions of Hakata Bay in 1274',
    'The Cold War Space Race of 1969',
  ],
  correctIndex: 0,
  explanation:
    'Unequal treaties (1858) and Western steam/rail imperialism pushed Meiji leaders to rapidly modernize law, industry, and education to secure sovereignty.',
};

// ==================== 2. DIAGNOSTIC PLACEMENT TEST ====================

export interface DiagnosticQuestion {
  id: string;
  domain: 'japan' | 'world' | 'sync' | 'source';
  eraLabel: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  {
    id: 'diag_1',
    domain: 'japan',
    eraLabel: 'Classical Japan (794 CE)',
    prompt: 'After Japan halted official Kentōshi envoys to Tang China in 894 CE, which cultural development flourished during the Heian period?',
    options: [
      'Kokufū Bunka (native kana syllabaries & The Tale of Genji)',
      'Dutch Learning (Rangaku) at Dejima',
      'Industrial steel mills at Yawata',
      'Jōmon cord-marked earthenware',
    ],
    correctIndex: 0,
    explanation: 'Ending Kentōshi missions catalyzed native Heian court culture (国風文化), kana writing, and court literature.',
  },
  {
    id: 'diag_2',
    domain: 'world',
    eraLabel: 'Early Modern World (1648)',
    prompt: 'What landmark principle was established by the 1648 Peace of Westphalia in Europe?',
    options: [
      'Sovereign territorial states with non-interference in domestic affairs',
      'The abolition of maritime trade across the Atlantic',
      'Creation of the League of Nations',
      'Unification of the Mongol Yuan Empire',
    ],
    correctIndex: 0,
    explanation: 'Westphalia ended the Thirty Years’ War and laid the foundation of modern sovereign statehood.',
  },
  {
    id: 'diag_3',
    domain: 'sync',
    eraLabel: '16th Century Synchronization (1543)',
    prompt: 'In 1543, Portuguese merchants introduced matchlock firearms to Tanegashima. Which major world-history shift was happening in the very same year?',
    options: [
      'Copernicus published Heliocentrism & silver trade expanded across global oceans',
      'The Meiji Constitution was promulgated',
      'The Berlin Wall fell',
      'The Taika Reforms began in Nara',
    ],
    correctIndex: 0,
    explanation: '1543 linked Japan directly into the Age of Discovery, Iberian maritime trade, and the Scientific Revolution.',
  },
  {
    id: 'diag_4',
    domain: 'japan',
    eraLabel: 'Modernization (1868–1889)',
    prompt: 'What was a primary goal of the 1871–1873 Iwakura Mission sent by the Meiji government?',
    options: [
      'Study Western institutions & lay groundwork to revise unequal treaties',
      'Establish a new shogunate in Kyoto',
      'Negotiate the Treaty of Versailles',
      'Close all Japanese ports under Sakoku',
    ],
    correctIndex: 0,
    explanation: 'The Iwakura Mission surveyed Western law, education, and industry to accelerate modernization and treaty revision.',
  },
  {
    id: 'diag_5',
    domain: 'source',
    eraLabel: 'Common Test Source Reasoning',
    prompt: 'When comparing a 19th-century political cartoon with a diplomatic treaty, what is the strongest historian practice?',
    options: [
      'Cross-check the cartoon’s satirical bias against the treaty’s primary text & date',
      'Assume the cartoon is a literal factual transcript of the treaty',
      'Ignore the publication year and focus only on modern commentary',
      'Discard both sources if they show different viewpoints',
    ],
    correctIndex: 0,
    explanation: 'Common Test (共通テスト) questions reward corroborating perspective/bias in visual sources against dated primary documents.',
  },
];

export function evaluateDiagnosticPlacement(correctCount: number, total: number): {
  pct: number;
  tier: DifficultyTier;
  tierLabel: string;
  unlockEras: string[];
  summary: string;
} {
  const pct = Math.round((correctCount / Math.max(1, total)) * 100);
  if (pct >= 80) {
    return {
      pct,
      tier: 'top_university',
      tierLabel: 'Top University Tier (難関大論述)',
      unlockEras: ['prehistoric', 'classical', 'feudal', 'early-modern'],
      summary: 'Exceptional synthesis! Placed in Top University tier with Feudal & Early Modern eras pre-unlocked.',
    };
  }
  if (pct >= 60) {
    return {
      pct,
      tier: 'common_test',
      tierLabel: 'Common Test Tier (共通テスト)',
      unlockEras: ['prehistoric', 'classical', 'feudal'],
      summary: 'Strong foundations! Placed in Common Test tier with the Feudal Era pre-unlocked.',
    };
  }
  return {
    pct,
    tier: 'standard',
    tierLabel: 'Standard Core Tier (教科書基礎)',
    unlockEras: ['prehistoric', 'classical'],
    summary: 'Great starting point! Placed in Standard Core tier — try the 1868 Guided Mission to build momentum fast.',
  };
}

// ==================== 3. STUDY ANALYTICS & CHEAT SHEET ====================

export function formatStudyDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${rem}s`;
  return `${rem}s`;
}

export function computeAnalyticsSummary(state: GameStateManager) {
  const eras = contentRegistry.getEras();
  const syllabus = contentRegistry.computeSyllabusStats(state.save.completedNodeIds);
  const sm2 = computeRetentionSummary(
    FORGE_FLASHCARDS.map((c) => c.id),
    state.save.sm2Records
  );

  const eraRankings = eras.map((era) => {
    const w = state.getEraWeaknessSummary(era.id);
    const mastery = state.getEraMasteryPercent(era.id);
    const blended = Math.round(w.accuracy * 0.65 + mastery * 0.35);
    return {
      eraId: era.id,
      name: era.name,
      rangeLabel: era.rangeLabel,
      accuracy: w.accuracy,
      mastery,
      blended,
      severity: w.severity,
    };
  });

  const sortedByStrength = [...eraRankings].sort((a, b) => b.blended - a.blended);
  const strongest = sortedByStrength[0];
  const weakest = sortedByStrength[sortedByStrength.length - 1];

  const caus = Math.max(
    state.save.causalityAttempts,
    state.save.clearedCausalityIds.length + state.save.completedNodeIds.length
  );
  const mem = Math.max(
    state.save.memorizationAttempts,
    state.save.forgeTotalReviews + state.save.clearedForgeIds.length
  );
  const totalActions = Math.max(1, caus + mem);
  const causalityPct = Math.round((caus / totalActions) * 100);
  const memorizationPct = 100 - causalityPct;

  const avgEraAcc =
    eraRankings.reduce((acc, e) => acc + e.accuracy, 0) / Math.max(1, eraRankings.length);
  const examReadiness = Math.min(
    100,
    Math.round(
      syllabus.commonTestWeightedPct * 0.45 +
        sm2.avgRetentionPct * 0.25 +
        avgEraAcc * 0.3
    )
  );

  return {
    studyTimeLabel: formatStudyDuration(state.save.totalStudySeconds),
    examReadiness,
    syllabusPct: syllabus.commonTestWeightedPct,
    sm2RetentionPct: sm2.avgRetentionPct,
    eraRankings,
    strongest,
    weakest,
    causalityPct,
    memorizationPct,
    causCount: caus,
    memCount: mem,
    factReportsCount: state.save.factReports.length,
  };
}

export function renderAnalyticsDashboardHtml(state: GameStateManager): string {
  const a = computeAnalyticsSummary(state);

  return `
    <div class="analytics-body">
      <div class="an-kpi-grid">
        <div class="an-kpi-card">
          <div class="an-kpi-k">TOTAL STUDY TIME</div>
          <div class="an-kpi-v txt-cyan">${a.studyTimeLabel}</div>
          <div class="an-kpi-sub">🔥 ${state.save.dailyStreak}d Streak • ${state.save.xp} XP</div>
        </div>
        <div class="an-kpi-card">
          <div class="an-kpi-k">EST. EXAM READINESS</div>
          <div class="an-kpi-v txt-gold">${a.examReadiness}%</div>
          <div class="an-kpi-sub">Syllabus ${a.syllabusPct}% • SM-2 ${a.sm2RetentionPct}%</div>
        </div>
        <div class="an-kpi-card">
          <div class="an-kpi-k">STRONGEST ERA</div>
          <div class="an-kpi-v txt-emerald">${escapeHtml(a.strongest?.name ?? '—')}</div>
          <div class="an-kpi-sub">${a.strongest?.rangeLabel ?? ''} (${a.strongest?.accuracy ?? 0}% Acc)</div>
        </div>
        <div class="an-kpi-card">
          <div class="an-kpi-k">FOCUS PRIORITY ERA</div>
          <div class="an-kpi-v txt-crimson">${escapeHtml(a.weakest?.name ?? '—')}</div>
          <div class="an-kpi-sub">${a.weakest?.rangeLabel ?? ''} (${a.weakest?.accuracy ?? 0}% Acc)</div>
        </div>
      </div>

      <div class="syl-card">
        <div class="box-label">CAUSALITY SYNTHESIS VS. MEMORIZATION RATIO</div>
        <div class="an-ratio-labels">
          <span class="txt-cyan">⛓ Causality & Synthesis: <b>${a.causalityPct}%</b> (${a.causCount})</span>
          <span class="txt-gold">⚒ Memorization & SM-2: <b>${a.memorizationPct}%</b> (${a.memCount})</span>
        </div>
        <div class="an-ratio-bar">
          <div class="an-ratio-caus" style="width:${a.causalityPct}%"></div>
          <div class="an-ratio-mem" style="width:${a.memorizationPct}%"></div>
        </div>
        <div class="an-ratio-tip">
          ${
            a.causalityPct < 35
              ? 'Tip: Balance your flashcard drilling with Causality Chain puzzles to boost Common Test essay readiness.'
              : a.memorizationPct < 35
                ? 'Tip: Lock in your conceptual gains with a quick 3-minute Memory Forge SM-2 drill.'
                : 'Balanced study profile! Your conceptual causality and recall drilling are well-proportioned.'
          }
        </div>
      </div>

      <div class="syl-card">
        <div class="box-label">CENTURY & ERA PERFORMANCE BREAKDOWN</div>
        <div class="syl-era-grid">
          ${a.eraRankings
            .map(
              (er) => `
            <div class="syl-era-cell">
              <div class="syl-row-head">
                <span class="syl-era-name">${escapeHtml(er.name)}</span>
                <span class="syl-val">${er.accuracy}% Acc • ${er.mastery}% Clear</span>
              </div>
              <div class="prog-track"><div class="prog-fill ${er.severity === 'strong' ? 'fill-emerald' : er.severity === 'warn' ? 'fill-gold' : 'fill-crimson'}" style="width:${er.blended}%"></div></div>
              <div class="syl-era-sub">${escapeHtml(er.rangeLabel)}</div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="an-action-grid">
        <div class="syl-card">
          <div class="box-label">🖨 PRINT / EXPORT STUDY CHEAT SHEET</div>
          <p class="an-card-desc">Compiles your most-missed flashcards, autopsy errors, and Japan ↔ World simultaneous timelines into a crisp printable sheet or Markdown file.</p>
          <div class="an-btn-row">
            <button id="btn-open-cheatsheet" class="btn-primary-gold btn-sm">📄 Preview & Print Cheat Sheet</button>
            <button id="btn-download-cheatsheet-md" class="btn-secondary-cyan btn-sm">⬇ Export .md</button>
          </div>
        </div>

        <div class="syl-card">
          <div class="box-label">💾 SAVE BACKUP & FACT REPORTS (${a.factReportsCount})</div>
          <p class="an-card-desc">Export or restore your full ChronoNexus save (Memory Forge SM-2, Chrono-Museum, and logs) as JSON.</p>
          <div class="an-btn-row">
            <button id="btn-an-export-save" class="btn-secondary-cyan btn-sm">⬇ Export Backup JSON</button>
            <button id="btn-an-import-save" class="hud-btn btn-sm">⬆ Import Backup</button>
            ${
              a.factReportsCount > 0
                ? `<button id="btn-an-export-reports" class="hud-btn btn-sm">⚑ Export Reports (${a.factReportsCount})</button>`
                : ''
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

export function buildCheatSheetMarkdown(state: GameStateManager): string {
  const nodes = contentRegistry.getNodes();
  const missedCards = FORGE_FLASHCARDS.filter((c) => state.save.missedCardIds.includes(c.id));
  const autopsy = state.save.examAutopsyLog.slice(0, 8);
  const syncPairs = nodes
    .filter((n) => n.track === 'japan' && n.syncPartnerId)
    .map((jp) => ({
      jp,
      wd: nodes.find((x) => x.id === jp.syncPartnerId),
    }))
    .filter((p) => Boolean(p.wd));

  const lines: string[] = [
    `# ChronoNexus Study Cheat Sheet`,
    `Generated: ${new Date().toLocaleDateString()} | Mastery: ${state.getOverallMasteryPercent()}% | Study Time: ${formatStudyDuration(state.save.totalStudySeconds)}`,
    ``,
    `## 1. Most-Missed Events & Review Priorities`,
  ];

  if (missedCards.length === 0 && autopsy.length === 0) {
    lines.push(`- No missed cards logged yet — review the high-yield ★5 timeline nodes below.`);
  } else {
    for (const c of missedCards.slice(0, 10)) {
      lines.push(`- **${c.yearLabel} — ${c.term}**: ${c.backAnswer}`);
    }
    for (const a of autopsy) {
      lines.push(`- **Exam Autopsy (${a.skill})**: ${a.promptSummary} -> Correct: **${a.correctLabel}**`);
    }
  }

  lines.push(``, `## 2. Simultaneous Parallel Timelines (Japan ↔ World)`);
  lines.push(`| Year | Japan History (日本史) | World History (世界史) | Connection |`);
  lines.push(`| :--- | :--- | :--- | :--- |`);
  for (const p of syncPairs) {
    lines.push(
      `| ${p.jp.yearLabel} | ${p.jp.title} | ${p.wd!.title} (${p.wd!.yearLabel}) | ${p.jp.syncConnectionTitle ?? 'Parallel Era'} |`
    );
  }
  return lines.join('\n');
}

export function renderCheatSheetModalHtml(state: GameStateManager): string {
  const nodes = contentRegistry.getNodes();
  const missedCards = FORGE_FLASHCARDS.filter((c) => state.save.missedCardIds.includes(c.id));
  const autopsy = state.save.examAutopsyLog.slice(0, 8);
  const syncPairs = nodes
    .filter((n) => n.track === 'japan' && n.syncPartnerId)
    .map((jp) => ({
      jp,
      wd: nodes.find((x) => x.id === jp.syncPartnerId),
    }))
    .filter((p) => Boolean(p.wd));

  return `
    <div class="nuance-backdrop" id="cheatsheet-backdrop">
      <div class="nuance-card cheatsheet-card" role="dialog" aria-label="Printable Study Cheat Sheet">
        <div class="panel-header no-print">
          <div>
            <div class="panel-kicker">PRINTABLE SUMMARY • ${renderRuby([{ text: '要点まとめシート', ruby: 'ようてんまとめしーと' }])}</div>
            <h3 class="panel-title">ChronoNexus Personal Cheat Sheet</h3>
          </div>
          <div class="an-btn-row">
            <button id="btn-print-cheatsheet" class="btn-primary-gold btn-sm">🖨 Print</button>
            <button id="btn-dl-cheatsheet" class="btn-secondary-cyan btn-sm">⬇ Markdown</button>
            <button id="btn-close-cheatsheet" class="close-btn" title="Close">✕</button>
          </div>
        </div>

        <div class="cheatsheet-printable" id="cheatsheet-printable">
          <div class="cs-print-header">
            <h2>ChronoNexus Study Cheat Sheet</h2>
            <p>Historian: ${escapeHtml(state.save.profileName)} • Mastery: ${state.getOverallMasteryPercent()}% • Study Time: ${formatStudyDuration(state.save.totalStudySeconds)}</p>
          </div>

          <div class="cs-section">
            <h4>1. Priority Missed Events & Exam Autopsy</h4>
            ${
              missedCards.length === 0 && autopsy.length === 0
                ? `<p class="cs-empty">No missed items yet! Complete drills in Memory Forge or Exam Arena to populate targeted weak points here.</p>`
                : `
              <ul class="cs-list">
                ${missedCards
                  .slice(0, 8)
                  .map(
                    (c) => `<li><b>${escapeHtml(c.yearLabel)} — ${escapeHtml(c.term)}</b>: ${escapeHtml(c.backAnswer)}</li>`
                  )
                  .join('')}
                ${autopsy
                  .map(
                    (a) => `<li><b>[${escapeHtml(a.skill)}]</b> ${escapeHtml(a.promptSummary)} → <b>${escapeHtml(a.correctLabel)}</b></li>`
                  )
                  .join('')}
              </ul>
            `
            }
          </div>

          <div class="cs-section">
            <h4>2. Simultaneous Parallel Timelines (Japan ↔ World)</h4>
            <table class="cs-table">
              <thead>
                <tr>
                  <th>Era / Year</th>
                  <th>Japan (日本史)</th>
                  <th>World (世界史)</th>
                  <th>Sync Connection</th>
                </tr>
              </thead>
              <tbody>
                ${syncPairs
                  .map(
                    (p) => `
                  <tr>
                    <td><b>${escapeHtml(p.jp.yearLabel)}</b></td>
                    <td>${escapeHtml(p.jp.title)}</td>
                    <td>${escapeHtml(p.wd!.title)} (${escapeHtml(p.wd!.yearLabel)})</td>
                    <td>${escapeHtml(p.jp.syncConnectionTitle ?? 'Simultaneous Era')}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}
