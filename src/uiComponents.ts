import { contentRegistry } from './data/contentLoader';
import {
  CURRICULUM_SUBJECTS,
  PUBLISHERS,
  THEME_DEFINITIONS,
} from './data/curriculumMetadata';
import { BUILTIN_OPTIONAL_PACKS } from './data/samplePacks';
import { GameStateManager } from './gameState';
import { escapeHtml, renderRuby } from './textEngine';
import {
  CurriculumSubject,
  HistoricalNode,
  RubySegment,
  TermVariant,
  TextbookCoverageMatrix,
  ThemeTag,
} from './types';

export interface NuancePayload {
  title: string;
  jpTerm: RubySegment[];
  coverage?: TextbookCoverageMatrix;
  variants: TermVariant[];
}

export function renderPublisherMatrix(coverage?: TextbookCoverageMatrix): string {
  if (!coverage) return '';
  return `
    <div class="pub-matrix" title="5-Publisher Textbook Coverage Matrix (Core / Mention / None)">
      ${PUBLISHERS.map((pub) => {
        const lvl = coverage[pub.id] ?? 'none';
        const statusLabel = lvl === 'core' ? 'Core Coverage' : lvl === 'mention' ? 'Mentioned' : 'Not Covered';
        return `<span class="pub-chip pub-${lvl}" title="${pub.fullJp} (${pub.name}): ${statusLabel}">${pub.shortJp}</span>`;
      }).join('')}
    </div>
  `;
}

export function renderSubjectBadges(subjects?: CurriculumSubject[]): string {
  if (!subjects || subjects.length === 0) return '';
  return subjects
    .map((sid) => {
      const meta = CURRICULUM_SUBJECTS.find((s) => s.id === sid);
      if (!meta) return '';
      return `<span class="subj-badge subj-${sid}">${meta.shortLabel}</span>`;
    })
    .join('');
}

export function renderThemeBadges(themes?: ThemeTag[]): string {
  if (!themes || themes.length === 0) return '';
  return themes
    .map((tid) => {
      const meta = THEME_DEFINITIONS.find((t) => t.id === tid);
      if (!meta) return '';
      return `<span class="theme-badge theme-${tid}">${meta.icon} ${meta.shortLabel}</span>`;
    })
    .join('');
}

export function renderFrequencyBadge(weight?: number): string {
  const w = weight ?? 3;
  const label = w >= 5 ? '★5 CORE' : w === 4 ? '★4 HIGH' : `★${w} STD`;
  return `<span class="freq-badge ${w >= 5 ? 'freq-core' : ''}" title="Common Test (Kyotsu Test) Frequency Weighting">${label}</span>`;
}

export function renderNuancePopoverHtml(payload: NuancePayload): string {
  return `
    <div class="nuance-backdrop" id="nuance-backdrop">
      <div class="nuance-card" role="dialog" aria-label="Textbook Term Variants & Nuance">
        <div class="panel-header">
          <div>
            <div class="panel-kicker">TEXTBOOK COMPARISON • ${renderRuby([{ text: '教科書記述の差異・ニュアンス', ruby: 'きょうかしょきじゅつのさい・にゅあんす' }])}</div>
            <h3 class="panel-title">${escapeHtml(payload.title)}</h3>
            <div class="panel-sub-jp">${renderRuby(payload.jpTerm)}</div>
          </div>
          <button id="btn-close-nuance" class="close-btn" title="Close">✕</button>
        </div>

        <div class="nuance-coverage-row">
          <span class="box-label">5-PUBLISHER COVERAGE MATRIX</span>
          ${renderPublisherMatrix(payload.coverage)}
        </div>

        <div class="nuance-list">
          ${
            payload.variants.length > 0
              ? payload.variants
                  .map(
                    (v) => `
              <div class="nuance-item">
                <div class="nuance-item-head">
                  <span class="nuance-label">${escapeHtml(v.label)}</span>
                  <div class="nuance-pubs">
                    ${v.publishers
                      .map((pid) => {
                        const pm = PUBLISHERS.find((p) => p.id === pid);
                        return pm ? `<span class="pub-chip pub-core">${pm.shortJp}</span>` : '';
                      })
                      .join('')}
                  </div>
                </div>
                ${v.jpTerm ? `<div class="nuance-jp">${renderRuby(v.jpTerm)}</div>` : ''}
                <p class="nuance-note">${escapeHtml(v.nuanceNote)}</p>
              </div>
            `
                  )
                  .join('')
              : `<p class="narrative-p">All five major Japanese high school textbook publishers align closely on the core phrasing and interpretation of this historical entry.</p>`
          }
        </div>
      </div>
    </div>
  `;
}

import { renderAnalyticsDashboardHtml } from './onboardingMission';

export function renderSyllabusTrackerHtml(
  state: GameStateManager,
  activeTab: 'progress' | 'analytics' | 'packs',
  jsonDraft: string
): string {
  const stats = contentRegistry.computeSyllabusStats(state.save.completedNodeIds);
  const loadedPacks = contentRegistry.getLoadedPacks();

  return `
    <div class="panel-header">
      <div>
        <div class="panel-kicker">CURRICULUM ANALYTICS • ${renderRuby([{ text: '学習進捗トラッカー', ruby: 'がくしゅうしんちょくとらっかー' }])}</div>
        <h2 class="panel-title">Syllabus & Study Analytics</h2>
      </div>
      <div class="syllabus-header-actions">
        <div class="subtab-group">
          <button class="subtab-btn ${activeTab === 'progress' ? 'active' : ''}" data-syl-tab="progress">Progress & Weighting</button>
          <button class="subtab-btn ${activeTab === 'analytics' ? 'active' : ''}" data-syl-tab="analytics">📊 Analytics & Cheat Sheet</button>
          <button class="subtab-btn ${activeTab === 'packs' ? 'active' : ''}" data-syl-tab="packs">JSON Packs (${loadedPacks.length})</button>
        </div>
        <button id="btn-close-panel" class="close-btn" title="Minimize to Globe">✕</button>
      </div>
    </div>

    ${
      activeTab === 'analytics'
        ? renderAnalyticsDashboardHtml(state)
        : activeTab === 'progress'
        ? `
      <div class="syllabus-body">
        <div class="kyotsu-banner">
          <div class="kyotsu-score-col">
            <div class="box-label">COMMON TEST (KYOTSU TEST) WEIGHTED READINESS</div>
            <div class="kyotsu-big-row">
              <span class="kyotsu-pct">${stats.commonTestWeightedPct}%</span>
              <span class="kyotsu-sub">High-Yield (★5) Topics: <b>${stats.highYieldDone}/${stats.highYieldTotal}</b></span>
            </div>
            <div class="prog-track prog-lg"><div class="prog-fill fill-cyan" style="width:${stats.commonTestWeightedPct}%"></div></div>
          </div>
          ${
            stats.nextHighYieldNode
              ? `
            <div class="kyotsu-cta-col">
              <div class="box-label">NEXT HIGH-YIELD STAGE</div>
              <div class="kyotsu-next-title">${escapeHtml(stats.nextHighYieldNode.title)}</div>
              <button class="btn-primary-gold btn-sm" data-jump-node="${stats.nextHighYieldNode.id}">Launch Stage →</button>
            </div>
          `
              : ''
          }
        </div>

        <div class="syllabus-grid">
          <div class="syl-card">
            <div class="box-label">BY HIGH SCHOOL SUBJECT (3科目)</div>
            <div class="syl-rows">
              ${stats.bySubject
                .map((row) => {
                  const meta = CURRICULUM_SUBJECTS.find((s) => s.id === row.subject);
                  if (!meta) return '';
                  return `
                    <div class="syl-row">
                      <div class="syl-row-head">
                        <span><b>${meta.label}</b> (${renderRuby(meta.jpName)})</span>
                        <span class="syl-val">${row.pct}% (${row.done}/${row.total})</span>
                      </div>
                      <div class="prog-track"><div class="prog-fill" style="width:${row.pct}%;background:${meta.accent}"></div></div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>

          <div class="syl-card">
            <div class="box-label">BY REGION (地域別)</div>
            <div class="syl-rows">
              ${stats.byRegion
                .map(
                  (r) => `
                  <div class="syl-row">
                    <div class="syl-row-head">
                      <span>${r.region}</span>
                      <span class="syl-val">${r.pct}% (${r.done}/${r.total})</span>
                    </div>
                    <div class="prog-track"><div class="prog-fill fill-gold" style="width:${r.pct}%"></div></div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="syl-card">
          <div class="box-label">BY HISTORICAL ERA (時代別)</div>
          <div class="syl-era-grid">
            ${stats.byEra
              .map(
                (e) => `
                <div class="syl-era-cell">
                  <div class="syl-row-head">
                    <span class="syl-era-name">${escapeHtml(e.eraName)}</span>
                    <span class="syl-val">${e.pct}%</span>
                  </div>
                  <div class="prog-track"><div class="prog-fill fill-emerald" style="width:${e.pct}%"></div></div>
                  <div class="syl-era-sub">${e.done}/${e.total} stages mastered</div>
                </div>
              `
              )
              .join('')}
          </div>
        </div>
      </div>
    `
        : `
      <div class="syllabus-body">
        <div class="syl-card">
          <div class="box-label">ACTIVE MODULAR CONTENT REGISTRY</div>
          <div class="pack-list">
            ${loadedPacks
              .map(
                (p) => `
              <div class="pack-item pack-loaded">
                <div>
                  <div class="pack-title">${escapeHtml(p.title)} <span class="pack-ver">v${escapeHtml(p.version)}</span></div>
                  <div class="pack-desc">${escapeHtml(p.description)}</div>
                </div>
                <span class="done-badge">✓ LOADED (${p.addedNodes}N / ${p.patchedNodes}P)</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="syl-card">
          <div class="box-label">OPTIONAL MODULAR JSON PACKS (MICRO-HISTORIES & TEXTBOOK REVISIONS)</div>
          <div class="pack-list">
            ${BUILTIN_OPTIONAL_PACKS.map((pack) => {
              const installed = contentRegistry.isPackLoaded(pack.packId);
              return `
                <div class="pack-item">
                  <div>
                    <div class="pack-title">${escapeHtml(pack.title)} <span class="pack-ver">v${escapeHtml(pack.version)}</span></div>
                    <div class="pack-desc">${escapeHtml(pack.description)}</div>
                  </div>
                  ${
                    installed
                      ? `<span class="done-badge">✓ ACTIVE</span>`
                      : `<button class="mini-cyan-btn" data-install-pack="${pack.packId}">+ Inject JSON Pack</button>`
                  }
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="syl-card">
          <div class="box-label">CUSTOM JSON PACK INJECTOR (SCHEMA-VALIDATED)</div>
          <textarea id="custom-pack-json" class="json-textarea" rows="4" placeholder='{"packId":"custom_1","version":"1.0","title":"Custom Micro-History","description":"...","nodePatches":[]}'>${escapeHtml(jsonDraft)}</textarea>
          <div class="pack-actions-row">
            <button id="btn-fill-sample-json" class="hud-btn">Insert Schema Template</button>
            <button id="btn-load-custom-json" class="btn-primary-gold btn-sm">Validate & Load JSON</button>
          </div>
        </div>
      </div>
    `
    }
  `;
}

export function renderCodexHtml(
  state: GameStateManager,
  search: string,
  subjectFilter: CurriculumSubject | 'all',
  themeFilter: ThemeTag | 'all'
): string {
  const allNodes = contentRegistry.getNodes();
  const completedSet = new Set(state.save.completedNodeIds);
  const query = search.trim().toLowerCase();

  const filtered = allNodes.filter((n) => {
    if (subjectFilter !== 'all' && !(n.subjects ?? []).includes(subjectFilter)) return false;
    if (themeFilter !== 'all' && !(n.themes ?? []).includes(themeFilter)) return false;
    if (!query) return true;
    const jpPlain = n.jpTerm.map((s) => `${s.text}${s.ruby ?? ''}`).join('');
    return (
      n.title.toLowerCase().includes(query) ||
      jpPlain.toLowerCase().includes(query) ||
      (n.codexSummaryHtml ?? n.summaryHtml).toLowerCase().includes(query)
    );
  });

  // Sort unlocked entries first so players immediately see their growing encyclopedia
  filtered.sort((a, b) => {
    const aDone = completedSet.has(a.id) ? 0 : 1;
    const bDone = completedSet.has(b.id) ? 0 : 1;
    if (aDone !== bDone) return aDone - bDone;
    return a.year - b.year;
  });

  const unlockedCount = allNodes.filter((n) => completedSet.has(n.id)).length;

  return `
    <div class="panel-header">
      <div>
        <div class="panel-kicker">AUTO-POPULATING ENCYCLOPEDIA • ${renderRuby([{ text: 'クロノ・コーデックス', ruby: 'くろの・こーでっくす' }])}</div>
        <h2 class="panel-title">Chrono-Codex (${unlockedCount}/${allNodes.length} Entries Unlocked)</h2>
      </div>
      <button id="btn-close-panel" class="close-btn" title="Minimize to Globe">✕</button>
    </div>

    <div class="codex-controls">
      <input id="codex-search" type="text" placeholder="Search codex entries, kanji, or bridges..." value="${escapeHtml(search)}" />
      <select id="codex-subject-sel">
        <option value="all" ${subjectFilter === 'all' ? 'selected' : ''}>All Subjects</option>
        ${CURRICULUM_SUBJECTS.map(
          (s) => `<option value="${s.id}" ${subjectFilter === s.id ? 'selected' : ''}>${s.label} (${s.shortLabel})</option>`
        ).join('')}
      </select>
      <select id="codex-theme-sel">
        <option value="all" ${themeFilter === 'all' ? 'selected' : ''}>All Themes</option>
        ${THEME_DEFINITIONS.map(
          (t) => `<option value="${t.id}" ${themeFilter === t.id ? 'selected' : ''}>${t.icon} ${t.label}</option>`
        ).join('')}
      </select>
    </div>

    <div class="codex-grid">
      ${
        filtered.length > 0
          ? filtered.map((node) => renderCodexCard(node, completedSet.has(node.id), state)).join('')
          : `
        <div class="empty-recovery-card">
          <div class="empty-rec-title">No Codex entries match your current filters.</div>
          <p class="empty-rec-sub">Try clearing the search query or resetting Subject/Theme filters to restore all historical entries.</p>
          <button id="btn-reset-codex-filters" class="btn-secondary-cyan btn-sm">↺ Reset Codex Filters</button>
        </div>
      `
      }
    </div>
  `;
}

function renderCodexCard(node: HistoricalNode, unlocked: boolean, state: GameStateManager): string {
  const tiersDone = state.save.completedNodeTiers[node.id] ?? [];
  if (!unlocked) {
    return `
      <div class="codex-card codex-locked">
        <div class="codex-card-top">
          <div class="codex-meta-row">
            ${renderSubjectBadges(node.subjects)}
            ${renderFrequencyBadge(node.commonTestWeight)}
          </div>
          <span class="codex-lock-tag">🔒 UNDISCOVERED</span>
        </div>
        <h3 class="codex-title">${escapeHtml(node.title)}</h3>
        <div class="codex-jp">${renderRuby(node.jpTerm)} • ${node.yearLabel}</div>
        <p class="codex-locked-hint">Clear this stage in Chrono-Campaign to unlock its textbook-accurate Codex summary, publisher comparison, and Global-Local cross-links.</p>
        <div class="codex-card-foot">
          ${renderPublisherMatrix(node.textbookCoverage)}
          <div class="codex-foot-btns">
            <button class="report-mini-btn" data-report-node="${node.id}" data-report-title="${escapeHtml(node.title)}" title="Report Fact or Typo">⚑</button>
            <button class="mini-cyan-btn" data-jump-node="${node.id}">Play Stage →</button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="codex-card codex-unlocked">
      <div class="codex-card-top">
        <div class="codex-meta-row">
          ${renderSubjectBadges(node.subjects)}
          ${renderThemeBadges(node.themes)}
          ${renderFrequencyBadge(node.commonTestWeight)}
        </div>
        <span class="done-badge">✓ ARCHIVED ${tiersDone.length > 1 ? `(${tiersDone.length} Tiers)` : ''}</span>
      </div>
      <h3 class="codex-title">${escapeHtml(node.title)}</h3>
      <div class="codex-jp">${renderRuby(node.jpTerm)} • ${node.yearLabel} • ${escapeHtml(node.locationName)}</div>
      <p class="codex-summary">${node.codexSummaryHtml ?? node.summaryHtml}</p>

      ${
        node.globalLocalBridge
          ? `
        <div class="codex-bridge">
          <span class="codex-bridge-k">🌐 GLOBAL-LOCAL BRIDGE:</span>
          <b>${escapeHtml(node.globalLocalBridge.title)}</b> — ${node.globalLocalBridge.bridgeSummaryHtml}
        </div>
      `
          : ''
      }

      <div class="codex-card-foot">
        ${renderPublisherMatrix(node.textbookCoverage)}
        <div class="codex-foot-btns">
          ${
            (node.termVariants?.length ?? 0) > 0
              ? `<button class="nuance-btn" data-nuance-node="${node.id}">⚖ Nuance (${node.termVariants!.length})</button>`
              : ''
          }
          <button class="report-mini-btn" data-report-node="${node.id}" data-report-title="${escapeHtml(node.title)}" title="Report Fact or Typo">⚑ Report</button>
          <button class="mini-cyan-btn" data-jump-node="${node.id}">Inspect →</button>
        </div>
      </div>
    </div>
  `;
}
