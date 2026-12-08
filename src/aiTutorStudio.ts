import { ChronoAudio } from './audio';
import {
  AUDIO_STORIES,
  CONNECT_ITEMS,
  ConnectableItem,
  CURATED_BRIDGES,
  CuratedBridge,
  ESSAY_PROMPTS,
  EssayPrompt,
  EXAM_TRENDS,
  GuardrailTag,
  ROUNDTABLE_PAIRS,
  RoundtableExchange,
  RoundtablePair,
  TEACHBACK_SCENARIOS,
  TeachBackScenario,
} from './data/aiTutorData';
import { contentRegistry } from './data/contentLoader';
import { THEME_DEFINITIONS } from './data/curriculumMetadata';
import { GameStateManager } from './gameState';
import { ChronoGlobe } from './globe';
import { renderSocraticTutorHtml } from './socraticTutor';
import { escapeHtml } from './textEngine';
import { AiSubMode, ThemeTag } from './types';

interface AiTabDef {
  id: AiSubMode;
  icon: string;
  label: string;
}

const AI_TABS: AiTabDef[] = [
  { id: 'roundtable', icon: '🗣️', label: 'Roundtable' },
  { id: 'essay', icon: '✍️', label: 'Essay Dojo' },
  { id: 'quest', icon: '🎯', label: 'Study Quest' },
  { id: 'connect', icon: '🔗', label: 'Connect-Two' },
  { id: 'storyteller', icon: '🎧', label: 'Audio Story' },
  { id: 'trends', icon: '📈', label: 'Exam Trends' },
  { id: 'teachback', icon: '🧑‍🏫', label: 'Teach-Back' },
];

interface RoundtableTurn {
  question: string;
  guardrail: GuardrailTag;
  textbookRef: string;
  guardrailNote: string;
  figureALine: string;
  figureBLine: string;
  synthesisNote: string;
}

interface EssayGradeResult {
  total: number;
  structure: number;
  causality: number;
  accuracy: number;
  keywords: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedbackNotes: string[];
  charCount: number;
}

interface StudyQuestItem {
  id: string;
  eraId: string;
  themes: ThemeTag[];
  badge: string;
  promptHtml: string;
  options: string[];
  correctIndex: number;
  explanationHtml: string;
}

interface TeachBackEval {
  score: number;
  clarityScore: number;
  accuracyScore: number;
  conceptScore: number;
  coveredLabels: string[];
  missedLabels: string[];
  misconceptionNotes: string[];
  studentReaction: string;
}

const SPECULATIVE_TRIGGERS = [
  'what if',
  'what-if',
  'imagine',
  'suppose',
  'hypothetically',
  'alternative',
  'had not',
  'if they met',
  'survived',
  'never happened',
  'もし',
  '仮に',
  'もしも',
  'たら',
];

export class AiTutorStudioController {
  private state: GameStateManager;
  private globe: ChronoGlobe;
  private audio: ChronoAudio;
  private onRenderRequest: () => void;

  // 1. Historical Roundtable state
  private pairIdx = 0;
  private roundtableLogs: Record<string, RoundtableTurn[]> = {};
  private roundtableDraft = '';

  // 2. Essay Quest (Ronjutsu Dojo) state
  private essayIdx = 0;
  private essayDrafts: Record<string, string> = {};
  private essayGrades: Record<string, EssayGradeResult | null> = {};

  // 5. Personalized Study Quest state
  private questTargetEraId: string | null = null;
  private questItems: StudyQuestItem[] = [];
  private questActive = false;
  private questFinished = false;
  private questStepIdx = 0;
  private questCorrectCount = 0;
  private questTimeLeft = 300; // 5 minutes
  private questSelectedOpt: number | null = null;
  private questSocraticStep = 0;
  private questDiagnosticLabel = '';

  // 6. Connect-Any-Two state
  private connectItemAId: string = CONNECT_ITEMS[0].id;
  private connectItemBId: string = CONNECT_ITEMS[1].id;
  private connectHypothesisDraft = '';
  private connectChosenOption: number | null = null;
  private connectRevealed = false;

  // 7. Audio Storyteller state
  private storyEraId = 'early-modern';
  private storyPlaying = false;
  private storyBeatIdx = 0;
  private storyElapsedSec = 0;
  private storySpeed: 1 | 1.25 | 1.5 = 1;
  private storySpokenBeatIdx = -1;

  // 9. Teach-Back Mode state
  private teachIdx = 0;
  private teachDrafts: Record<string, string> = {};
  private teachEvals: Record<string, TeachBackEval | null> = {};

  constructor(
    state: GameStateManager,
    globe: ChronoGlobe,
    audio: ChronoAudio,
    onRenderRequest: () => void
  ) {
    this.state = state;
    this.globe = globe;
    this.audio = audio;
    this.onRenderRequest = onRenderRequest;

    this.state.on('launchStudyQuest', (eraId: string | null) => {
      this.startPersonalizedStudyQuest(eraId);
    });

    this.state.on('mode', (mode: string) => {
      if (mode !== 'ai' && this.storyPlaying) {
        this.stopStorySpeech();
      }
    });
  }

  public step(dt: number): void {
    // 5-min Study Quest countdown
    if (
      this.state.mode === 'ai' &&
      this.state.aiSubMode === 'quest' &&
      this.questActive &&
      !this.questFinished
    ) {
      const prev = Math.ceil(this.questTimeLeft);
      this.questTimeLeft = Math.max(0, this.questTimeLeft - dt);
      const next = Math.ceil(this.questTimeLeft);
      if (this.questTimeLeft <= 0) {
        const el = document.getElementById('ai-quest-timer');
        if (el) el.textContent = '00:00';
        this.finishStudyQuest();
      } else if (next !== prev) {
        const el = document.getElementById('ai-quest-timer');
        if (el) el.textContent = this.formatClock(next);
      }
    }

    // Audio Storyteller synchronized timer & transcript highlight
    if (this.storyPlaying) {
      const script = this.getActiveStoryScript();
      this.storyElapsedSec += dt * this.storySpeed;
      if (this.storyElapsedSec >= script.totalSeconds) {
        this.storyElapsedSec = script.totalSeconds;
        this.storyPlaying = false;
        this.storyBeatIdx = script.beats.length - 1;
        this.cancelWebSpeech();
        if (this.state.mode === 'ai' && this.state.aiSubMode === 'storyteller') {
          this.onRenderRequest();
        }
        return;
      }

      let acc = 0;
      let nextBeat = script.beats.length - 1;
      for (let i = 0; i < script.beats.length; i++) {
        acc += script.beats[i].durationSec;
        if (this.storyElapsedSec < acc) {
          nextBeat = i;
          break;
        }
      }

      if (nextBeat !== this.storyBeatIdx) {
        this.storyBeatIdx = nextBeat;
        this.speakBeatIfSupported(script, nextBeat);
        if (this.state.mode === 'ai' && this.state.aiSubMode === 'storyteller') {
          this.onRenderRequest();
        }
      } else if (this.state.mode === 'ai' && this.state.aiSubMode === 'storyteller') {
        const fill = document.getElementById('ai-story-progress-fill');
        const clock = document.getElementById('ai-story-clock');
        const pct = Math.min(100, (this.storyElapsedSec / script.totalSeconds) * 100);
        if (fill) fill.style.width = `${pct.toFixed(1)}%`;
        if (clock) {
          clock.textContent = `${this.formatClock(Math.floor(this.storyElapsedSec))} / ${this.formatClock(script.totalSeconds)}`;
        }
      }
    }
  }

  private formatClock(sec: number): string {
    const safe = Math.max(0, Math.floor(sec));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  public render(container: HTMLElement): void {
    const sub = this.state.aiSubMode;
    const heatmapOn = this.state.save.weaknessHeatmapEnabled;

    if (sub === 'quest' && this.state.pendingTargetedQuestEraId !== null) {
      this.state.pendingTargetedQuestEraId = null;
    }

    container.innerHTML = `
      <div class="panel-header ai-header">
        <div>
          <div class="panel-kicker">AI TUTOR & ADAPTIVE PREP SUITE • TEXTBOOK-VERIFIED GUARDRAILS</div>
          <h2 class="panel-title">🤖 ${this.getSubModeTitle(sub)}</h2>
        </div>
        <div class="ai-header-meta">
          <button id="btn-ai-heatmap-toggle" class="hud-btn ${heatmapOn ? 'active-crimson' : ''}" title="Toggle AI Weakness Heatmap on 3D Globe & Timeline">
            🔥 Heatmap: ${heatmapOn ? 'ON' : 'OFF'}
          </button>
          <span class="ai-seal-pill" title="All facts grounded in MEXT Japanese high school curriculum">📘 MEXT Verified</span>
          <button id="btn-close-ai" class="close-btn" title="Return to Globe">✕</button>
        </div>
      </div>

      <div class="ai-subnav">
        ${AI_TABS.map(
          (t) => `
          <button class="ai-tab ${sub === t.id ? 'active' : ''}" data-ai-tab="${t.id}">
            <span>${t.icon}</span>
            <span>${t.label}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="panel-scroll ai-body" id="ai-body">
        ${this.renderSubModeBody(sub)}
      </div>
    `;

    container.querySelector('#btn-close-ai')?.addEventListener('click', () => {
      this.audio.playClick();
      this.stopStorySpeech();
      this.state.setMode('explore');
    });

    container.querySelector('#btn-ai-heatmap-toggle')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.state.toggleWeaknessHeatmap();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-ai-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const nextSub = btn.dataset.aiTab as AiSubMode;
        if (nextSub !== 'storyteller' && this.storyPlaying) {
          this.stopStorySpeech();
        }
        this.state.setAiSubMode(nextSub);
      });
    });

    this.bindSubModeEvents(container, sub);
  }

  private getSubModeTitle(sub: AiSubMode): string {
    switch (sub) {
      case 'roundtable':
        return 'Historical Roundtable (同時代対談)';
      case 'essay':
        return 'Essay Quest — Ronjutsu Dojo (論述道場)';
      case 'quest':
        return 'Personalized Study Quest Generator';
      case 'connect':
        return 'Connect-Any-Two Challenge';
      case 'storyteller':
        return 'Audio Storyteller Mode (90s Commute)';
      case 'trends':
        return 'Exam Trend Predictor (入試頻出予測)';
      case 'teachback':
        return 'Teach-Back Mode (生徒へ解説)';
    }
  }

  private renderSubModeBody(sub: AiSubMode): string {
    switch (sub) {
      case 'roundtable':
        return this.renderRoundtableHtml();
      case 'essay':
        return this.renderEssayDojoHtml();
      case 'quest':
        return this.renderStudyQuestHtml();
      case 'connect':
        return this.renderConnectTwoHtml();
      case 'storyteller':
        return this.renderStorytellerHtml();
      case 'trends':
        return this.renderExamTrendsHtml();
      case 'teachback':
        return this.renderTeachBackHtml();
    }
  }

  private bindSubModeEvents(container: HTMLElement, sub: AiSubMode): void {
    switch (sub) {
      case 'roundtable':
        this.bindRoundtableEvents(container);
        break;
      case 'essay':
        this.bindEssayDojoEvents(container);
        break;
      case 'quest':
        this.bindStudyQuestEvents(container);
        break;
      case 'connect':
        this.bindConnectTwoEvents(container);
        break;
      case 'storyteller':
        this.bindStorytellerEvents(container);
        break;
      case 'trends':
        this.bindExamTrendsEvents(container);
        break;
      case 'teachback':
        this.bindTeachBackEvents(container);
        break;
    }
  }

  // =========================================================================
  // 1. HISTORICAL ROUNDTABLE
  // =========================================================================

  private renderRoundtableHtml(): string {
    const pair = ROUNDTABLE_PAIRS[this.pairIdx] ?? ROUNDTABLE_PAIRS[0];
    const log = this.roundtableLogs[pair.id] ?? [];

    return `
      <div class="ai-selector-row">
        ${ROUNDTABLE_PAIRS.map(
          (p, i) => `
          <button class="ai-choice-pill ${i === this.pairIdx ? 'active' : ''}" data-rt-pair="${i}">
            ${p.figureA.sigil} ${p.title}
          </button>
        `
        ).join('')}
      </div>

      <div class="rt-stage-card">
        <div class="rt-era-banner">
          <span>⏳ ${pair.eraLabel}</span>
          <span class="ai-badge-verified">[Verified Textbook Fact] Contemporaneous Figures</span>
        </div>

        <div class="rt-portraits-grid">
          <div class="rt-portrait-card" style="--fig-col:${pair.figureA.accentColor}">
            <div class="rt-avatar">${pair.figureA.sigil}</div>
            <div>
              <div class="rt-fig-name">${pair.figureA.name} <span class="rt-fig-jp">${pair.figureA.jpName}</span></div>
              <div class="rt-fig-sub">${pair.figureA.title} • ${pair.figureA.years}</div>
              <p class="rt-fig-bio">${pair.figureA.bio}</p>
            </div>
          </div>
          <div class="rt-vs-badge">VS</div>
          <div class="rt-portrait-card" style="--fig-col:${pair.figureB.accentColor}">
            <div class="rt-avatar">${pair.figureB.sigil}</div>
            <div>
              <div class="rt-fig-name">${pair.figureB.name} <span class="rt-fig-jp">${pair.figureB.jpName}</span></div>
              <div class="rt-fig-sub">${pair.figureB.title} • ${pair.figureB.years}</div>
              <p class="rt-fig-bio">${pair.figureB.bio}</p>
            </div>
          </div>
        </div>

        <p class="rt-context-note">${pair.openingContext}</p>

        <div class="rt-chips-row">
          <span class="rt-chips-label">Quick-Ask Topics:</span>
          ${pair.exchanges
            .map(
              (ex) => `
            <button class="rt-topic-chip ${ex.guardrail === 'speculative' ? 'chip-whatif' : ''}" data-rt-topic="${ex.topicId}">
              ${ex.guardrail === 'speculative' ? '🦋 ' : '💬 '}${ex.topicLabel}
            </button>
          `
            )
            .join('')}
        </div>

        <form id="rt-ask-form" class="rt-input-row">
          <input
            id="rt-question-input"
            type="text"
            class="ai-text-input"
            placeholder="Ask a question (EN/JP), e.g. 'How did you handle trade?' or 'What if you formed an alliance?'"
            value="${escapeHtml(this.roundtableDraft)}"
          />
          <button type="submit" class="btn-primary-gold btn-sm">Ask Panel →</button>
        </form>
      </div>

      <div class="rt-transcript">
        ${
          log.length === 0
            ? `<div class="ai-empty-hint">Select a quick-ask topic chip above or type your own question to watch <b>${pair.figureA.name}</b> and <b>${pair.figureB.name}</b> debate their era.</div>`
            : log
                .map(
                  (turn) => `
              <div class="rt-turn-card ${turn.guardrail === 'speculative' ? 'turn-speculative' : ''}">
                <div class="rt-turn-head">
                  <span class="rt-q-label">Q: ${escapeHtml(turn.question)}</span>
                  <span class="${turn.guardrail === 'speculative' ? 'ai-badge-speculative' : 'ai-badge-verified'}">
                    ${turn.guardrail === 'speculative' ? '[Speculative What-If]' : '[Verified Textbook Fact]'}
                  </span>
                </div>
                <div class="rt-bubble bubble-a">
                  <div class="rt-speaker">${pair.figureA.sigil} ${pair.figureA.name} (${pair.figureA.jpName})</div>
                  <p>${escapeHtml(turn.figureALine)}</p>
                </div>
                <div class="rt-bubble bubble-b">
                  <div class="rt-speaker">${pair.figureB.sigil} ${pair.figureB.name} (${pair.figureB.jpName})</div>
                  <p>${escapeHtml(turn.figureBLine)}</p>
                </div>
                <div class="rt-synthesis">
                  <div><b>Curator Synthesis:</b> ${escapeHtml(turn.synthesisNote)}</div>
                  <div class="rt-guardrail-foot">📘 ${escapeHtml(turn.textbookRef)} — ${escapeHtml(turn.guardrailNote)}</div>
                </div>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
  }

  private resolveRoundtableExchange(pair: RoundtablePair, rawQuestion: string): RoundtableTurn {
    const qLower = rawQuestion.toLowerCase();
    const isSpeculative = SPECULATIVE_TRIGGERS.some((t) => qLower.includes(t));

    if (isSpeculative) {
      const whatIfEx = pair.exchanges.find((e) => e.topicId === 'whatif') ?? pair.exchanges[0];
      return {
        question: rawQuestion,
        guardrail: 'speculative',
        textbookRef: whatIfEx.textbookRef,
        guardrailNote: whatIfEx.guardrailNote,
        figureALine: whatIfEx.figureALine,
        figureBLine: whatIfEx.figureBLine,
        synthesisNote: whatIfEx.synthesisNote,
      };
    }

    let best: RoundtableExchange | null = null;
    let bestHits = 0;
    for (const ex of pair.exchanges) {
      if (ex.topicId === 'whatif') continue;
      let hits = 0;
      for (const kw of ex.keywords) {
        if (qLower.includes(kw)) hits += 1;
      }
      if (hits > bestHits) {
        bestHits = hits;
        best = ex;
      }
    }

    const chosen = best ?? pair.exchanges[0];
    return {
      question: rawQuestion,
      guardrail: chosen.guardrail,
      textbookRef: chosen.textbookRef,
      guardrailNote: chosen.guardrailNote,
      figureALine: chosen.figureALine,
      figureBLine: chosen.figureBLine,
      synthesisNote: chosen.synthesisNote,
    };
  }

  private bindRoundtableEvents(container: HTMLElement): void {
    const pair = ROUNDTABLE_PAIRS[this.pairIdx] ?? ROUNDTABLE_PAIRS[0];

    container.querySelectorAll<HTMLButtonElement>('[data-rt-pair]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.pairIdx = Number(btn.dataset.rtPair);
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-rt-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const topicId = btn.dataset.rtTopic;
        const ex = pair.exchanges.find((e) => e.topicId === topicId);
        if (!ex) return;
        const turn: RoundtableTurn = {
          question: ex.guardrail === 'speculative' ? ex.topicLabel : `How did you approach ${ex.topicLabel} in your era?`,
          guardrail: ex.guardrail,
          textbookRef: ex.textbookRef,
          guardrailNote: ex.guardrailNote,
          figureALine: ex.figureALine,
          figureBLine: ex.figureBLine,
          synthesisNote: ex.synthesisNote,
        };
        this.roundtableLogs[pair.id] = [turn, ...(this.roundtableLogs[pair.id] ?? [])].slice(0, 6);
        this.state.awardAiReward(`rt_${pair.id}_${ex.topicId}`, 25, `Roundtable Debate: ${ex.topicLabel}`);
        this.onRenderRequest();
      });
    });

    const input = container.querySelector<HTMLInputElement>('#rt-question-input');
    input?.addEventListener('input', () => {
      this.roundtableDraft = input.value;
    });

    container.querySelector('#rt-ask-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = this.roundtableDraft.trim();
      if (!q) return;
      this.audio.unlock();
      this.audio.playClick();
      const turn = this.resolveRoundtableExchange(pair, q);
      this.roundtableLogs[pair.id] = [turn, ...(this.roundtableLogs[pair.id] ?? [])].slice(0, 6);
      this.roundtableDraft = '';
      this.state.awardAiReward(`rt_custom_${pair.id}`, 30, 'Roundtable Custom Inquiry');
      this.onRenderRequest();
    });
  }

  // =========================================================================
  // 2. ESSAY QUEST (RONJUTSU DOJO)
  // =========================================================================

  private renderEssayDojoHtml(): string {
    const prompt = ESSAY_PROMPTS[this.essayIdx] ?? ESSAY_PROMPTS[0];
    const draft = this.essayDrafts[prompt.id] ?? '';
    const charCount = draft.trim().length;
    const inRange = charCount >= prompt.minChars && charCount <= prompt.maxChars;
    const grade = this.essayGrades[prompt.id] ?? null;

    const draftLower = draft.toLowerCase();

    return `
      <div class="ai-selector-row">
        ${ESSAY_PROMPTS.map(
          (ep, i) => `
          <button class="ai-choice-pill ${i === this.essayIdx ? 'active' : ''}" data-es-idx="${i}">
            ${i + 1}. ${ep.title}
          </button>
        `
        ).join('')}
      </div>

      <div class="essay-prompt-card">
        <div class="essay-meta-row">
          <span class="ai-exam-style-badge">${prompt.examStyle}</span>
          <span class="ai-badge-verified">[Verified Textbook Fact] ${prompt.minChars}–${prompt.maxChars} Chars</span>
          <span class="essay-best-pill">★ Best: ${this.state.save.essayBestScore}/100</span>
        </div>
        <h3 class="essay-title">${prompt.title}</h3>
        <p class="essay-prompt-en">${prompt.promptEn}</p>
        <p class="essay-prompt-jp">${prompt.promptJp}</p>

        <div class="essay-kw-checklist">
          <span class="essay-kw-head">Mandatory Keywords:</span>
          ${prompt.mandatoryKeywords
            .map((kw) => {
              const hit = kw.acceptedForms.some((f) => draftLower.includes(f.toLowerCase()));
              return `<span class="essay-kw-chip ${hit ? 'kw-hit' : ''}" data-kw-id="${kw.id}">${hit ? '✓ ' : '○ '}${kw.label}</span>`;
            })
            .join('')}
        </div>

        <textarea
          id="essay-textarea"
          class="essay-textarea"
          rows="5"
          placeholder="Write your 100–400 character response in English or Japanese here..."
        >${escapeHtml(draft)}</textarea>

        <div class="essay-toolbar">
          <span id="essay-char-counter" class="essay-char-counter ${inRange ? 'cnt-ok' : charCount > prompt.maxChars ? 'cnt-over' : 'cnt-short'}">
            ${charCount} / ${prompt.maxChars} chars (Target: ${prompt.minChars}–${prompt.maxChars})
          </span>
          <div class="essay-btn-group">
            <button id="btn-essay-starter" type="button" class="mini-cyan-btn">✨ Insert Outline</button>
            <button id="btn-essay-grade" type="button" class="btn-primary-gold btn-sm">Grade Essay (Rubric) →</button>
          </div>
        </div>
      </div>

      ${
        grade
          ? `
        <div class="essay-rubric-card">
          <div class="rubric-head">
            <div>
              <div class="panel-kicker">AI RUBRIC EVALUATION • RONJUTSU DOJO</div>
              <h3 class="rubric-total">Total Score: <span>${grade.total}/100</span></h3>
            </div>
            <span class="ai-badge-verified">[Verified Textbook Fact]</span>
          </div>

          <div class="rubric-bars-grid">
            ${this.renderRubricBar('Structure & Length', grade.structure, 25)}
            ${this.renderRubricBar('Historical Causality', grade.causality, 25)}
            ${this.renderRubricBar('Factual Accuracy', grade.accuracy, 25)}
            ${this.renderRubricBar('Mandatory Keywords', grade.keywords, 25)}
          </div>

          <ul class="rubric-feedback-list">
            ${grade.feedbackNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}
          </ul>

          <div class="essay-model-box">
            <div class="box-label">📘 VERIFIED TEXTBOOK MODEL ANSWER (${prompt.textbookRef})</div>
            <p class="model-en"><b>EN:</b> ${prompt.modelAnswerEn}</p>
            <p class="model-jp"><b>JP:</b> ${prompt.modelAnswerJp}</p>
          </div>
        </div>
      `
          : ''
      }
    `;
  }

  private renderRubricBar(label: string, score: number, max: number): string {
    const pct = Math.round((score / max) * 100);
    const cls = pct >= 80 ? 'bar-emerald' : pct >= 55 ? 'bar-gold' : 'bar-crimson';
    return `
      <div class="rubric-bar-item">
        <div class="rubric-bar-head"><span>${label}</span><b>${score}/${max}</b></div>
        <div class="rubric-track"><div class="rubric-fill ${cls}" style="width:${pct}%"></div></div>
      </div>
    `;
  }

  private evaluateEssay(prompt: EssayPrompt, text: string): EssayGradeResult {
    const trimmed = text.trim();
    const charCount = trimmed.length;
    const lower = trimmed.toLowerCase();

    // 1. Mandatory Keywords (0-25)
    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];
    for (const kw of prompt.mandatoryKeywords) {
      if (kw.acceptedForms.some((f) => lower.includes(f.toLowerCase()))) {
        matchedKeywords.push(kw.label);
      } else {
        missingKeywords.push(kw.label);
      }
    }
    const keywords = Math.round((matchedKeywords.length / Math.max(1, prompt.mandatoryKeywords.length)) * 25);

    // 2. Structure & Length (0-25)
    let structure = 0;
    if (charCount >= prompt.minChars && charCount <= prompt.maxChars) {
      structure += 18;
    } else if (charCount >= 60 && charCount <= prompt.maxChars + 60) {
      structure += 11;
    } else if (charCount > 20) {
      structure += 5;
    }
    const sentences = trimmed.split(/[.!?。]+/).filter((s) => s.trim().length > 8).length;
    structure += sentences >= 2 ? 7 : sentences === 1 ? 4 : 0;
    structure = Math.min(25, structure);

    // 3. Causality (0-25)
    const causalHits = prompt.causalitySignals.filter((sig) => lower.includes(sig)).length;
    const causality = Math.min(25, causalHits >= 3 ? 25 : causalHits === 2 ? 20 : causalHits === 1 ? 14 : 6);

    // 4. Factual Accuracy (0-25)
    let conceptHits = 0;
    for (const fc of prompt.factualConcepts) {
      if (fc.patterns.some((p) => lower.includes(p.toLowerCase()))) {
        conceptHits += 1;
      }
    }
    const accuracy = Math.min(
      25,
      Math.round((conceptHits / Math.max(1, prompt.factualConcepts.length)) * 15) +
        Math.round((matchedKeywords.length / Math.max(1, prompt.mandatoryKeywords.length)) * 10)
    );

    const total = structure + causality + accuracy + keywords;
    const feedbackNotes: string[] = [];

    if (charCount < prompt.minChars) {
      feedbackNotes.push(`Length (${charCount} chars) is below the ${prompt.minChars}-char exam minimum; expand your causal explanation.`);
    } else if (charCount > prompt.maxChars) {
      feedbackNotes.push(`Length (${charCount} chars) exceeds the ${prompt.maxChars}-char ceiling; tighten phrasing to fit university answer boxes.`);
    } else {
      feedbackNotes.push(`Length (${charCount} chars) fits cleanly within the ${prompt.minChars}–${prompt.maxChars} character exam range.`);
    }

    if (missingKeywords.length > 0) {
      feedbackNotes.push(`Missing mandatory keywords: ${missingKeywords.join(', ')}.`);
    } else {
      feedbackNotes.push('All mandatory textbook keywords were accurately integrated!');
    }

    if (causalHits < 2) {
      feedbackNotes.push('Strengthen causality by using explicit connectors (e.g., "because", "therefore", "led to", "ため", "結果").');
    } else {
      feedbackNotes.push('Strong causal linkage connecting structural causes to historical outcomes.');
    }

    return {
      total,
      structure,
      causality,
      accuracy,
      keywords,
      matchedKeywords,
      missingKeywords,
      feedbackNotes,
      charCount,
    };
  }

  private bindEssayDojoEvents(container: HTMLElement): void {
    const prompt = ESSAY_PROMPTS[this.essayIdx] ?? ESSAY_PROMPTS[0];

    container.querySelectorAll<HTMLButtonElement>('[data-es-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.essayIdx = Number(btn.dataset.esIdx);
        this.onRenderRequest();
      });
    });

    const ta = container.querySelector<HTMLTextAreaElement>('#essay-textarea');
    ta?.addEventListener('input', () => {
      this.essayDrafts[prompt.id] = ta.value;
      const count = ta.value.trim().length;
      const counter = container.querySelector('#essay-char-counter');
      if (counter) {
        counter.textContent = `${count} / ${prompt.maxChars} chars (Target: ${prompt.minChars}–${prompt.maxChars})`;
        counter.className = `essay-char-counter ${
          count >= prompt.minChars && count <= prompt.maxChars
            ? 'cnt-ok'
            : count > prompt.maxChars
              ? 'cnt-over'
              : 'cnt-short'
        }`;
      }
      const lower = ta.value.toLowerCase();
      prompt.mandatoryKeywords.forEach((kw) => {
        const chip = container.querySelector(`[data-kw-id="${kw.id}"]`);
        if (chip) {
          const hit = kw.acceptedForms.some((f) => lower.includes(f.toLowerCase()));
          chip.classList.toggle('kw-hit', hit);
          chip.textContent = `${hit ? '✓ ' : '○ '}${kw.label}`;
        }
      });
    });

    container.querySelector('#btn-essay-starter')?.addEventListener('click', () => {
      this.audio.playClick();
      const kwList = prompt.mandatoryKeywords.map((k) => k.label.split(' (')[0]).join(', ');
      this.essayDrafts[prompt.id] = `Because of ${kwList}, historical actors responded rapidly. Consequently, this led to structural transformation across both Japan and the wider world.`;
      this.onRenderRequest();
    });

    container.querySelector('#btn-essay-grade')?.addEventListener('click', () => {
      this.audio.unlock();
      const text = (this.essayDrafts[prompt.id] ?? '').trim();
      if (text.length < 15) {
        this.audio.playWrong();
        this.state.emit('toast', { text: 'Write at least a few sentences before grading!', kind: 'crimson' });
        return;
      }
      const res = this.evaluateEssay(prompt, text);
      this.essayGrades[prompt.id] = res;
      this.state.recordEssayBestScore(res.total);
      this.state.recordWeaknessSample(prompt.eraId, [prompt.theme], res.total >= 70, 10);
      if (res.total >= 65) {
        this.state.awardAiReward(`essay_${prompt.id}`, Math.round(res.total * 0.8), `Essay Graded: ${res.total}/100`);
      } else {
        this.audio.playClick();
      }
      this.onRenderRequest();
    });
  }

  // =========================================================================
  // 5. PERSONALIZED STUDY QUEST GENERATOR
  // =========================================================================

  private startPersonalizedStudyQuest(targetEraId?: string | null): void {
    this.questTargetEraId = targetEraId ?? null;
    const eras = contentRegistry.getEras();
    const eraMetrics = this.state.getAllEraHeatmapMetrics();

    // Rank eras from weakest to strongest
    const rankedEras = [...eras].sort((a, b) => {
      if (targetEraId && a.id === targetEraId) return -1;
      if (targetEraId && b.id === targetEraId) return 1;
      return (eraMetrics[a.id]?.accuracy ?? 70) - (eraMetrics[b.id]?.accuracy ?? 70);
    });

    const weakestEra = rankedEras[0];
    const secondEra = rankedEras[1] ?? weakestEra;

    const weakestTheme = [...THEME_DEFINITIONS].sort(
      (a, b) => this.state.getThemeWeaknessSummary(a.id).accuracy - this.state.getThemeWeaknessSummary(b.id).accuracy
    )[0];

    this.questDiagnosticLabel = targetEraId
      ? `Targeted Era Drill: ${weakestEra.name} (${eraMetrics[weakestEra.id]?.accuracy ?? 50}% accuracy)`
      : `Blind-Spot Campaign: ${weakestEra.name} (${eraMetrics[weakestEra.id]?.accuracy ?? 50}%) & ${weakestTheme.shortLabel} (${this.state.getThemeWeaknessSummary(weakestTheme.id).accuracy}%)`;

    // Build 5 targeted questions from Curriculum Nodes & Exam Questions
    const allNodes = contentRegistry.getNodes();
    const allExamQs = contentRegistry.getExamQuestions();

    const pool: StudyQuestItem[] = [];
    const pushNode = (n: (typeof allNodes)[number], badge: string) => {
      if (pool.some((x) => x.id === n.question.id)) return;
      pool.push({
        id: n.question.id,
        eraId: n.eraId,
        themes: n.themes ?? ['politics'],
        badge,
        promptHtml: n.question.promptHtml,
        options: n.question.options,
        correctIndex: n.question.correctIndex,
        explanationHtml: n.question.explanationHtml,
      });
    };

    // Priority 1: Weakest era nodes
    allNodes
      .filter((n) => n.eraId === weakestEra.id)
      .forEach((n) => pushNode(n, `Weak Era • ${weakestEra.name}`));

    // Priority 2: Weakest theme nodes
    allNodes
      .filter((n) => (n.themes ?? []).includes(weakestTheme.id))
      .forEach((n) => pushNode(n, `Weak Theme • ${weakestTheme.shortLabel}`));

    // Priority 3: Exam questions from weak eras
    allExamQs
      .filter((q) => q.eraId === weakestEra.id || q.eraId === secondEra.id)
      .forEach((q) => {
        if (pool.some((x) => x.id === q.id)) return;
        pool.push({
          id: q.id,
          eraId: q.eraId,
          themes: q.themes ?? ['politics'],
          badge: `Exam Drill • ${q.examTag}`,
          promptHtml: q.promptHtml,
          options: q.options,
          correctIndex: q.correctIndex,
          explanationHtml: q.explanationHtml,
        });
      });

    // Fallback fill up to 5
    for (const n of allNodes) {
      if (pool.length >= 5) break;
      pushNode(n, 'Curriculum Reinforcement');
    }

    this.questItems = pool.slice(0, 5);
    this.questActive = true;
    this.questFinished = false;
    this.questStepIdx = 0;
    this.questCorrectCount = 0;
    this.questTimeLeft = 300;
    this.questSelectedOpt = null;
    this.questSocraticStep = 0;
    this.onRenderRequest();
  }

  private finishStudyQuest(): void {
    if (this.questFinished) return;
    this.questFinished = true;
    this.questActive = false;
    this.state.recordStudyQuestComplete();
    const bonus = 40 + this.questCorrectCount * 16;
    this.state.awardAiReward(
      `study_quest_${Date.now()}`,
      bonus,
      `5-Min Study Quest Complete (${this.questCorrectCount}/${this.questItems.length})`
    );
    this.onRenderRequest();
  }

  private renderStudyQuestHtml(): string {
    const eras = contentRegistry.getEras();
    const eraMetrics = this.state.getAllEraHeatmapMetrics();
    const sortedWeak = [...eras].sort(
      (a, b) => (eraMetrics[a.id]?.accuracy ?? 70) - (eraMetrics[b.id]?.accuracy ?? 70)
    );

    if (!this.questActive && !this.questFinished) {
      return `
        <div class="quest-intro-card">
          <div class="panel-kicker">ADAPTIVE DIAGNOSTIC ENGINE • 5-MINUTE MINI-CAMPAIGN</div>
          <h3>🎯 Personalized Study Quest Generator</h3>
          <p class="narrative-p">
            ChronoNexus analyzes your accuracy, recall speed, and exam autopsy mistakes to forge a custom 5-challenge mini-campaign targeting your exact blind spots.
          </p>

          <div class="quest-diag-grid">
            ${sortedWeak
              .slice(0, 4)
              .map((era) => {
                const m = eraMetrics[era.id];
                return `
                  <div class="quest-diag-tile sev-${m.severity}">
                    <div class="qdt-head">
                      <span>${era.name}</span>
                      <b>${m.accuracy}%</b>
                    </div>
                    <div class="qdt-sub">Avg recall: ${m.avgSec}s • ${m.severity === 'critical' ? 'Critical Blind Spot' : m.severity === 'warn' ? 'Needs Polish' : 'Exam Ready'}</div>
                    <button class="mini-gold-btn" data-quest-era="${era.id}">Drill This Era →</button>
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="quest-cta-row">
            <button id="btn-start-auto-quest" class="btn-primary-gold">
              ⚡ Generate Auto 5-Min Study Quest (+120 Shards)
            </button>
            <span class="quest-completed-badge">Completed Quests: ${this.state.save.studyQuestsCompleted}</span>
          </div>
        </div>
      `;
    }

    if (this.questFinished) {
      const pct = Math.round((this.questCorrectCount / Math.max(1, this.questItems.length)) * 100);
      return `
        <div class="quest-intro-card">
          <div class="panel-kicker">STUDY QUEST COMPLETE</div>
          <h3>🏆 Blind-Spot Campaign Cleared: ${pct}% (${this.questCorrectCount}/${this.questItems.length})</h3>
          <p class="narrative-p">
            Your AI Weakness Heatmap has been updated live with these results. Toggle Heatmap ON in the Timeline Dock to inspect your improved accuracy zones!
          </p>
          <div class="quest-cta-row">
            <button id="btn-start-auto-quest" class="btn-primary-gold">Generate Fresh 5-Min Quest →</button>
            <button id="btn-quest-heatmap" class="hud-btn">🔥 View Weakness Heatmap</button>
          </div>
        </div>
      `;
    }

    const q = this.questItems[this.questStepIdx];
    const answered = this.questSelectedOpt !== null;
    const isCorrect = answered && this.questSelectedOpt === q.correctIndex;
    const pct = Math.round((this.questStepIdx / Math.max(1, this.questItems.length)) * 100);

    return `
      <div class="quest-run-card">
        <div class="quest-run-head">
          <div>
            <div class="panel-kicker">${this.questDiagnosticLabel}</div>
            <div class="quest-step-meta">Challenge ${this.questStepIdx + 1} of ${this.questItems.length} • <span class="ai-badge-verified">${q.badge}</span></div>
          </div>
          <div class="exam-timer">⏱ <span id="ai-quest-timer">${this.formatClock(Math.ceil(this.questTimeLeft))}</span></div>
        </div>

        <div class="quest-progress-bar"><div class="quest-progress-fill" style="width:${pct}%"></div></div>

        <div class="quiz-prompt">${q.promptHtml}</div>
        <div class="quiz-options">
          ${q.options
            .map((opt, idx) => {
              let cls = 'quiz-opt';
              if (answered) {
                if (idx === q.correctIndex && (isCorrect || this.questSocraticStep >= 3)) cls += ' opt-correct';
                else if (idx === this.questSelectedOpt && !isCorrect) cls += ' opt-wrong';
              }
              return `<button class="${cls}" data-quest-opt="${idx}">${opt}</button>`;
            })
            .join('')}
        </div>

        ${
          answered && !isCorrect
            ? renderSocraticTutorHtml(`quest_${q.id}`, this.questSocraticStep, {
                questionId: q.id,
                eraId: q.eraId,
                promptText: q.promptHtml,
                correctAnswerText: q.options[q.correctIndex] ?? '',
                explanationText: q.explanationHtml,
              })
            : ''
        }

        ${
          answered && (isCorrect || this.questSocraticStep >= 3)
            ? `
          <div class="quiz-explain ${isCorrect ? 'exp-ok' : 'exp-err'}">
            <b>${isCorrect ? 'Verified!' : 'Textbook Explanation:'}</b> ${q.explanationHtml}
          </div>
        `
            : ''
        }

        ${
          answered
            ? `
          <div class="forge-next-row">
            <span>Score: ${this.questCorrectCount}/${this.questStepIdx + 1}</span>
            <button id="btn-quest-next" class="btn-primary-gold btn-sm">
              ${this.questStepIdx + 1 >= this.questItems.length ? 'Finish Study Quest →' : 'Next Challenge →'}
            </button>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  private bindStudyQuestEvents(container: HTMLElement): void {
    container.querySelector('#btn-start-auto-quest')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.startPersonalizedStudyQuest(null);
    });

    container.querySelectorAll<HTMLButtonElement>('[data-quest-era]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.startPersonalizedStudyQuest(btn.dataset.questEra ?? null);
      });
    });

    container.querySelector('#btn-quest-heatmap')?.addEventListener('click', () => {
      this.audio.playClick();
      this.state.toggleWeaknessHeatmap(true);
      this.state.setMode('explore');
    });

    container.querySelectorAll<HTMLButtonElement>('[data-quest-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.questSelectedOpt !== null) return;
        this.audio.unlock();
        const idx = Number(btn.dataset.questOpt);
        const q = this.questItems[this.questStepIdx];
        if (!q) return;
        this.questSelectedOpt = idx;
        const ok = idx === q.correctIndex;
        if (ok) {
          this.questCorrectCount += 1;
          this.audio.playCorrect(this.questCorrectCount);
        } else {
          this.audio.playWrong();
        }
        this.state.recordWeaknessSample(q.eraId, q.themes, ok, ok ? 5.5 : 11.5);
        this.onRenderRequest();
      });
    });

    container.querySelector('[data-socratic-next]')?.addEventListener('click', () => {
      this.audio.playClick();
      this.questSocraticStep = Math.min(3, this.questSocraticStep + 1);
      this.onRenderRequest();
    });

    container.querySelector('[data-socratic-retry]')?.addEventListener('click', () => {
      this.audio.playClick();
      this.questSelectedOpt = null;
      this.onRenderRequest();
    });

    container.querySelector('#btn-quest-next')?.addEventListener('click', () => {
      this.audio.playClick();
      if (this.questStepIdx + 1 >= this.questItems.length) {
        this.finishStudyQuest();
      } else {
        this.questStepIdx += 1;
        this.questSelectedOpt = null;
        this.questSocraticStep = 0;
        this.onRenderRequest();
      }
    });
  }

  // =========================================================================
  // 6. CONNECT-ANY-TWO CHALLENGE
  // =========================================================================

  private resolveConnectBridge(itemA: ConnectableItem, itemB: ConnectableItem): CuratedBridge {
    const key = [itemA.id, itemB.id].sort().join('::');
    const curated = CURATED_BRIDGES.find((b) => b.pairKey === key);
    if (curated) return curated;

    const yearGap = Math.abs(itemA.year - itemB.year);
    const contemporaneous = yearGap <= 60;
    const sameTheme = itemA.theme === itemB.theme;
    const [earlier, later] = itemA.year <= itemB.year ? [itemA, itemB] : [itemB, itemA];

    if (contemporaneous) {
      return {
        pairKey: key,
        bridgeTitle: `Contemporaneous Link: ${earlier.label} ↔ ${later.label}`,
        guardrail: 'verified',
        relationType: 'Global-Local Structural Link',
        correctHypothesis: `Both ${earlier.label} (${earlier.yearLabel}) and ${later.label} (${later.yearLabel}) unfolded within the same Eurasian historical epoch (${yearGap} years apart), linked by shared maritime/overland trade, diplomatic shocks, or parallel state-building pressures.`,
        distractorHypotheses: [
          `${earlier.label} and ${later.label} occurred over 1,000 years apart with zero contemporaneous overlap.`,
          `Both events happened exclusively inside Antarctica and never affected East Asia or Europe.`,
        ],
        chainSteps: [
          `${earlier.yearLabel}: ${earlier.label} (${earlier.jpLabel}) shapes ${earlier.track === 'japan' ? 'Japanese' : 'global'} ${earlier.theme}`,
          `Simultaneous Eurasian networks transmit goods, ideas, or geopolitical pressure across borders`,
          `${later.yearLabel}: ${later.label} (${later.jpLabel}) unfolds within ${yearGap} years in the same century`,
        ],
        explanation: `Chronological overlap (${yearGap} years apart) places both items in the same era—use Sync-Lock on the 3D Globe to compare their contemporaneous geopolitical contexts.`,
        textbookRef: 'MEXT 歴史総合 (Contemporaneous Comparison)',
      };
    }

    return {
      pairKey: key,
      bridgeTitle: `Cross-Era Thematic Bridge: ${earlier.label} → ${later.label}`,
      guardrail: sameTheme ? 'verified' : 'speculative',
      relationType: 'Long-Term Continuity Comparison',
      correctHypothesis: sameTheme
        ? `Separated by ${yearGap} years, ${earlier.label} and ${later.label} represent distinct historical stages in long-term ${earlier.theme} transformation—not direct contemporaneous cause and effect.`
        : `Separated by ${yearGap} years, ${earlier.label} and ${later.label} have no direct contemporaneous causal link; historians only compare them structurally across different eras.`,
      distractorHypotheses: [
        `${earlier.label} and ${later.label} happened in the exact same year and signed a joint treaty.`,
        `There is no chronological difference between ${earlier.yearLabel} and ${later.yearLabel}.`,
      ],
      chainSteps: [
        `Earlier Anchor (${earlier.yearLabel}): ${earlier.label} (${earlier.jpLabel})`,
        `Chronological Gap: ${yearGap} years of institutional evolution across eras`,
        `Later Anchor (${later.yearLabel}): ${later.label} (${later.jpLabel})`,
      ],
      explanation: `Textbook Guardrail: Always verify chronological distance (${yearGap} yrs) before claiming direct causality—comparing across eras highlights structural continuity rather than direct synchronous influence.`,
      textbookRef: 'MEXT Historiographical Chronology Guardrail',
    };
  }

  private getShuffledConnectOptions(itemAId: string, itemBId: string, bridge: CuratedBridge): { options: string[]; correctIdx: number } {
    const raw = [bridge.correctHypothesis, ...bridge.distractorHypotheses];
    const key = [itemAId, itemBId].sort().join('::');
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    }
    const order = [0, 1, 2];
    for (let i = order.length - 1; i > 0; i--) {
      const j = (hash + i * 7) % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const options = order.map((idx) => raw[idx]);
    const correctIdx = order.indexOf(0);
    return { options, correctIdx };
  }

  private renderConnectTwoHtml(): string {
    const itemA = CONNECT_ITEMS.find((i) => i.id === this.connectItemAId) ?? CONNECT_ITEMS[0];
    const itemB = CONNECT_ITEMS.find((i) => i.id === this.connectItemBId) ?? CONNECT_ITEMS[1];
    const bridge = this.resolveConnectBridge(itemA, itemB);
    const { options, correctIdx } = this.getShuffledConnectOptions(itemA.id, itemB.id, bridge);

    return `
      <div class="connect-stage-card">
        <div class="connect-head">
          <div>
            <div class="panel-kicker">GLOBAL-LOCAL BRIDGE GENERATOR • ANY TWO HISTORICAL ITEMS</div>
            <h3>🔗 Find the Historical Bridge</h3>
          </div>
          <button id="btn-connect-random" class="btn-primary-gold btn-sm">🎲 Randomize Pair</button>
        </div>

        <div class="connect-pickers">
          <div class="connect-picker-box">
            <label for="connect-sel-a">Item A</label>
            <select id="connect-sel-a" class="ai-select">
              ${CONNECT_ITEMS.map(
                (it) => `<option value="${it.id}" ${it.id === itemA.id ? 'selected' : ''}>${it.label} (${it.jpLabel} • ${it.yearLabel})</option>`
              ).join('')}
            </select>
          </div>
          <div class="connect-link-glyph">⟷</div>
          <div class="connect-picker-box">
            <label for="connect-sel-b">Item B</label>
            <select id="connect-sel-b" class="ai-select">
              ${CONNECT_ITEMS.map(
                (it) => `<option value="${it.id}" ${it.id === itemB.id ? 'selected' : ''}>${it.label} (${it.jpLabel} • ${it.yearLabel})</option>`
              ).join('')}
            </select>
          </div>
        </div>

        <div class="connect-challenge-box">
          <div class="box-label">STEP 1: HYPOTHESIZE THE LINK BEFORE REVEAL</div>
          <input
            id="connect-hyp-input"
            type="text"
            class="ai-text-input"
            placeholder="Optional: Type your own bridge hypothesis (e.g. 'Jesuits came via Portuguese trade')..."
            value="${escapeHtml(this.connectHypothesisDraft)}"
          />
          <div class="connect-opts-list">
            ${options
              .map((opt, idx) => {
                let cls = 'quiz-opt';
                if (this.connectRevealed) {
                  if (idx === correctIdx) cls += ' opt-correct';
                  else if (idx === this.connectChosenOption) cls += ' opt-wrong';
                } else if (idx === this.connectChosenOption) {
                  cls += ' opt-selected';
                }
                return `<button class="${cls}" data-connect-opt="${idx}">${opt}</button>`;
              })
              .join('')}
          </div>
          ${
            !this.connectRevealed
              ? `<button id="btn-connect-reveal" class="btn-primary-gold btn-sm">Reveal Verified Bridge →</button>`
              : ''
          }
        </div>

        ${
          this.connectRevealed
            ? `
          <div class="connect-reveal-card">
            <div class="rt-turn-head">
              <h4>${bridge.bridgeTitle}</h4>
              <span class="${bridge.guardrail === 'speculative' ? 'ai-badge-speculative' : 'ai-badge-verified'}">
                ${bridge.guardrail === 'speculative' ? '[Speculative What-If]' : '[Verified Textbook Fact]'} • ${bridge.relationType}
              </span>
            </div>
            <ol class="connect-chain-steps">
              ${bridge.chainSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
            </ol>
            <p class="narrative-p">${escapeHtml(bridge.explanation)}</p>
            <div class="rt-guardrail-foot">📘 ${bridge.textbookRef}</div>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  private bindConnectTwoEvents(container: HTMLElement): void {
    const selA = container.querySelector<HTMLSelectElement>('#connect-sel-a');
    const selB = container.querySelector<HTMLSelectElement>('#connect-sel-b');

    selA?.addEventListener('change', () => {
      this.audio.playClick();
      this.connectItemAId = selA.value;
      if (this.connectItemAId === this.connectItemBId) {
        const alt = CONNECT_ITEMS.find((i) => i.id !== this.connectItemAId);
        if (alt) this.connectItemBId = alt.id;
      }
      this.connectRevealed = false;
      this.connectChosenOption = null;
      this.onRenderRequest();
    });

    selB?.addEventListener('change', () => {
      this.audio.playClick();
      this.connectItemBId = selB.value;
      if (this.connectItemBId === this.connectItemAId) {
        const alt = CONNECT_ITEMS.find((i) => i.id !== this.connectItemBId);
        if (alt) this.connectItemAId = alt.id;
      }
      this.connectRevealed = false;
      this.connectChosenOption = null;
      this.onRenderRequest();
    });

    container.querySelector('#btn-connect-random')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      // Pick one of the curated high-yield pairs 75% of the time for crisp educational payoffs
      const curated = CURATED_BRIDGES[Math.floor(Math.random() * CURATED_BRIDGES.length)];
      const [idA, idB] = curated.pairKey.split('::');
      this.connectItemAId = idA;
      this.connectItemBId = idB;
      this.connectRevealed = false;
      this.connectChosenOption = null;
      this.connectHypothesisDraft = '';
      this.onRenderRequest();
    });

    const hyp = container.querySelector<HTMLInputElement>('#connect-hyp-input');
    hyp?.addEventListener('input', () => {
      this.connectHypothesisDraft = hyp.value;
    });

    container.querySelectorAll<HTMLButtonElement>('[data-connect-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.connectRevealed) return;
        this.audio.playClick();
        this.connectChosenOption = Number(btn.dataset.connectOpt);
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-connect-reveal')?.addEventListener('click', () => {
      if (this.connectRevealed) return;
      this.audio.unlock();
      this.connectRevealed = true;
      const itemA = CONNECT_ITEMS.find((i) => i.id === this.connectItemAId) ?? CONNECT_ITEMS[0];
      const itemB = CONNECT_ITEMS.find((i) => i.id === this.connectItemBId) ?? CONNECT_ITEMS[1];
      const bridge = this.resolveConnectBridge(itemA, itemB);
      const { correctIdx } = this.getShuffledConnectOptions(itemA.id, itemB.id, bridge);
      const ok = this.connectChosenOption === correctIdx || this.connectHypothesisDraft.trim().length >= 16;
      this.state.recordWeaknessSample(itemA.eraId, [itemA.theme], ok, 7.0);
      if (ok) {
        this.state.awardAiReward(`connect_${[itemA.id, itemB.id].sort().join('_')}`, 40, 'Historical Bridge Connected!');
      } else {
        this.audio.playWrong();
      }
      this.onRenderRequest();
    });
  }

  // =========================================================================
  // 7. AUDIO STORYTELLER MODE
  // =========================================================================

  private getActiveStoryScript() {
    return AUDIO_STORIES.find((s) => s.eraId === this.storyEraId) ?? AUDIO_STORIES[0];
  }

  private cancelWebSpeech(): void {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Safe fallback in restricted browsers
    }
    this.storySpokenBeatIdx = -1;
  }

  private stopStorySpeech(): void {
    this.storyPlaying = false;
    this.cancelWebSpeech();
  }

  private speakBeatIfSupported(script: (typeof AUDIO_STORIES)[number], beatIdx: number): void {
    if (this.audio.isMuted() || this.audio.isCommuteMode()) return;
    if (this.storySpokenBeatIdx === beatIdx) return;
    this.storySpokenBeatIdx = beatIdx;
    const beat = script.beats[beatIdx];
    if (!beat) return;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(`${beat.heading}. ${beat.text}`);
        utter.lang = 'en-US';
        utter.rate = this.storySpeed;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Timer-driven synchronized transcript still works cleanly
    }
  }

  private renderStorytellerHtml(): string {
    const script = this.getActiveStoryScript();
    const pct = Math.min(100, (this.storyElapsedSec / script.totalSeconds) * 100);

    return `
      <div class="ai-selector-row">
        ${AUDIO_STORIES.map(
          (st) => `
          <button class="ai-choice-pill ${st.eraId === this.storyEraId ? 'active' : ''}" data-st-era="${st.eraId}">
            🎧 ${st.eraName}
          </button>
        `
        ).join('')}
      </div>

      <div class="story-player-card">
        <div class="story-head">
          <div>
            <div class="panel-kicker">90-SECOND COMMUTE AUDIO SUMMARY • ${script.jpName}</div>
            <h3>${script.eraName} — ${script.subtitle}</h3>
          </div>
          <span class="ai-badge-verified">[Verified Textbook Fact]</span>
        </div>

        <div class="story-controls-row">
          <button id="btn-story-play" class="btn-primary-gold btn-sm">
            ${this.storyPlaying ? '⏸ Pause Narration' : '▶ Play 90s Summary'}
          </button>
          <button id="btn-story-restart" class="mini-cyan-btn">↺ Restart</button>
          <div class="story-speed-group">
            ${([1, 1.25, 1.5] as const)
              .map(
                (sp) => `
              <button class="story-speed-btn ${this.storySpeed === sp ? 'active' : ''}" data-st-speed="${sp}">${sp}x</button>
            `
              )
              .join('')}
          </div>
          <span id="ai-story-clock" class="story-clock">${this.formatClock(Math.floor(this.storyElapsedSec))} / ${this.formatClock(script.totalSeconds)}</span>
        </div>

        <div class="story-progress-bar">
          <div id="ai-story-progress-fill" class="story-progress-fill" style="width:${pct.toFixed(1)}%"></div>
        </div>

        <div class="story-transcript">
          ${script.beats
            .map(
              (b, idx) => `
            <div class="story-beat ${idx === this.storyBeatIdx ? 'is-active' : idx < this.storyBeatIdx ? 'is-past' : ''}" data-st-beat="${idx}">
              <div class="story-beat-head">
                <span class="story-beat-time">${b.timeLabel}</span>
                <span class="story-beat-title">${b.heading}</span>
                <div class="story-beat-terms">
                  ${b.keyTerms.map((t) => `<span>${t}</span>`).join('')}
                </div>
              </div>
              <p>${b.text}</p>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="rt-guardrail-foot">📘 ${script.textbookRef} • Uses browser Web Speech API with synchronized transcript</div>
      </div>
    `;
  }

  private bindStorytellerEvents(container: HTMLElement): void {
    const script = this.getActiveStoryScript();

    container.querySelectorAll<HTMLButtonElement>('[data-st-era]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.stopStorySpeech();
        this.storyEraId = btn.dataset.stEra ?? 'early-modern';
        this.storyBeatIdx = 0;
        this.storyElapsedSec = 0;
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-story-play')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      if (this.storyPlaying) {
        this.stopStorySpeech();
      } else {
        if (this.storyElapsedSec >= script.totalSeconds) {
          this.storyElapsedSec = 0;
          this.storyBeatIdx = 0;
        }
        this.storyPlaying = true;
        this.speakBeatIfSupported(script, this.storyBeatIdx);
      }
      this.onRenderRequest();
    });

    container.querySelector('#btn-story-restart')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.cancelWebSpeech();
      this.storyElapsedSec = 0;
      this.storyBeatIdx = 0;
      this.storyPlaying = true;
      this.speakBeatIfSupported(script, 0);
      this.onRenderRequest();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-st-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.storySpeed = Number(btn.dataset.stSpeed) as 1 | 1.25 | 1.5;
        if (this.storyPlaying) {
          this.storySpokenBeatIdx = -1;
          this.speakBeatIfSupported(script, this.storyBeatIdx);
        }
        this.onRenderRequest();
      });
    });

    container.querySelectorAll<HTMLElement>('[data-st-beat]').forEach((el) => {
      el.addEventListener('click', () => {
        this.audio.playClick();
        const idx = Number(el.dataset.stBeat);
        let acc = 0;
        for (let i = 0; i < idx; i++) acc += script.beats[i].durationSec;
        this.storyBeatIdx = idx;
        this.storyElapsedSec = acc;
        if (this.storyPlaying) {
          this.storySpokenBeatIdx = -1;
          this.speakBeatIfSupported(script, idx);
        }
        this.onRenderRequest();
      });
    });
  }

  // =========================================================================
  // 8. EXAM TREND PREDICTOR
  // =========================================================================

  private renderExamTrendsHtml(): string {
    return `
      <div class="trends-banner">
        <div>
          <div class="panel-kicker">JAPANESE UNIVERSITY ENTRANCE EXAM ANALYTICS • 共通テスト & 国公立二次</div>
          <h3>📈 High-Yield Cross-Cultural Exam Trends</h3>
        </div>
        <span class="ai-badge-verified">[Verified Textbook Fact] MEXT 2023–2026 Focus</span>
      </div>

      <div class="trends-grid">
        ${EXAM_TRENDS.map(
          (tr) => `
          <div class="trend-card">
            <div class="trend-card-head">
              <span class="trend-stars">${'★'.repeat(tr.stars)}${'☆'.repeat(5 - tr.stars)}</span>
              <span class="trend-freq-pill">${tr.frequencyPct}% Exam Yield</span>
            </div>
            <h4 class="trend-title">${tr.title}</h4>
            <div class="trend-jp">${tr.jpTitle}</div>
            <p class="trend-desc">${tr.crossCulturalAngle}</p>
            <div class="trend-exams-row">
              ${tr.recentExams.map((ex) => `<span class="trend-exam-tag">${ex}</span>`).join('')}
            </div>
            <div class="trend-terms-row">
              ${tr.keyTerms.map((k) => `<span>${k}</span>`).join('')}
            </div>
            <div class="trend-actions">
              <button class="btn-primary-gold btn-sm" data-trend-practice="${tr.eraId}">⚡ Practice This Topic</button>
              <button class="mini-cyan-btn" data-trend-node="${tr.practiceNodeId}">🌐 View on Globe</button>
              ${
                tr.relatedEssayId
                  ? `<button class="mini-gold-btn" data-trend-essay="${tr.relatedEssayId}">✍ Essay Dojo</button>`
                  : ''
              }
            </div>
          </div>
        `
        ).join('')}
      </div>
    `;
  }

  private bindExamTrendsEvents(container: HTMLElement): void {
    container.querySelectorAll<HTMLButtonElement>('[data-trend-practice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const eraId = btn.dataset.trendPractice ?? null;
        this.state.launchTargetedStudyQuest(eraId);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-trend-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const nodeId = btn.dataset.trendNode;
        if (nodeId && this.state.selectNode(nodeId, true)) {
          this.audio.playTimeJump();
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-trend-essay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        const eid = btn.dataset.trendEssay;
        const idx = ESSAY_PROMPTS.findIndex((p) => p.id === eid);
        if (idx >= 0) this.essayIdx = idx;
        this.state.setAiSubMode('essay');
      });
    });
  }

  // =========================================================================
  // 9. TEACH-BACK MODE
  // =========================================================================

  private evaluateTeachBack(scenario: TeachBackScenario, explanation: string): TeachBackEval {
    const trimmed = explanation.trim();
    const lower = trimmed.toLowerCase();

    let conceptScore = 0;
    const coveredLabels: string[] = [];
    const missedLabels: string[] = [];

    for (const c of scenario.keyConcepts) {
      if (c.patterns.some((p) => lower.includes(p.toLowerCase()))) {
        conceptScore += c.points;
        coveredLabels.push(c.label);
      } else {
        missedLabels.push(c.label);
      }
    }
    conceptScore = Math.min(100, conceptScore);

    const misconceptionNotes: string[] = [];
    for (const mc of scenario.misconceptionChecks) {
      if (lower.includes(mc.pattern.toLowerCase())) {
        misconceptionNotes.push(mc.correction);
      }
    }

    const clarityScore =
      trimmed.length >= 90 ? 100 : trimmed.length >= 45 ? 78 : trimmed.length >= 20 ? 55 : 25;
    const accuracyScore = Math.max(0, conceptScore - misconceptionNotes.length * 20);
    const score = Math.round(conceptScore * 0.65 + clarityScore * 0.2 + accuracyScore * 0.15);

    const studentReaction =
      score >= 80
        ? scenario.highScoreReaction
        : score >= 50
          ? scenario.midScoreReaction
          : scenario.lowScoreReaction;

    return {
      score,
      clarityScore,
      accuracyScore,
      conceptScore,
      coveredLabels,
      missedLabels,
      misconceptionNotes,
      studentReaction,
    };
  }

  private renderTeachBackHtml(): string {
    const sc = TEACHBACK_SCENARIOS[this.teachIdx] ?? TEACHBACK_SCENARIOS[0];
    const draft = this.teachDrafts[sc.id] ?? '';
    const evaluation = this.teachEvals[sc.id] ?? null;

    return `
      <div class="ai-selector-row">
        ${TEACHBACK_SCENARIOS.map(
          (s, i) => `
          <button class="ai-choice-pill ${i === this.teachIdx ? 'active' : ''}" data-tb-idx="${i}">
            ${s.studentAvatar} ${s.studentName}: ${s.topicTitle.slice(0, 32)}…
          </button>
        `
        ).join('')}
      </div>

      <div class="tb-stage-card">
        <div class="tb-student-bubble">
          <div class="tb-avatar">${sc.studentAvatar}</div>
          <div>
            <div class="tb-student-head">
              <b>${sc.studentName}</b> <span class="rt-fig-jp">${sc.studentJp}</span> • <span class="tb-persona">${sc.studentPersona}</span>
            </div>
            <p class="tb-question">"${sc.naiveQuestion}"</p>
          </div>
        </div>

        <div class="tb-chips-row">
          <span class="rt-chips-label">Build Explanation (or type your own EN/JP):</span>
          ${sc.guidedChips
            .map(
              (ch, i) => `
            <button type="button" class="rt-topic-chip" data-tb-chip="${i}">${ch.label}</button>
          `
            )
            .join('')}
        </div>

        <textarea
          id="tb-textarea"
          class="essay-textarea"
          rows="4"
          placeholder="Explain this clearly to ${sc.studentName} in English or Japanese..."
        >${escapeHtml(draft)}</textarea>

        <div class="essay-toolbar">
          <span class="essay-best-pill">★ Teach-Back Best: ${this.state.save.teachBackBestScore}/100</span>
          <button id="btn-tb-submit" type="button" class="btn-primary-gold btn-sm">Teach ${sc.studentName} →</button>
        </div>
      </div>

      ${
        evaluation
          ? `
        <div class="tb-eval-card">
          <div class="rubric-head">
            <div>
              <div class="panel-kicker">TEACH-BACK EVALUATION • CLARITY & ACCURACY</div>
              <h3 class="rubric-total">Teaching Score: <span>${evaluation.score}/100</span></h3>
            </div>
            <span class="ai-badge-verified">[Verified Textbook Fact]</span>
          </div>

          <div class="tb-student-reply">
            <div class="tb-student-head">${sc.studentAvatar} ${sc.studentName} replies:</div>
            <p>"${escapeHtml(evaluation.studentReaction)}"</p>
            <div class="tb-followup">💡 ${escapeHtml(sc.followUpQuestion)}</div>
          </div>

          <div class="tb-concept-list">
            ${evaluation.coveredLabels.map((c) => `<span class="tb-concept-ok">✓ ${c}</span>`).join('')}
            ${evaluation.missedLabels.map((c) => `<span class="tb-concept-miss">○ Missing: ${c}</span>`).join('')}
          </div>

          ${
            evaluation.misconceptionNotes.length > 0
              ? `<div class="tb-misconception">${evaluation.misconceptionNotes.map((m) => `<div>⚠ ${escapeHtml(m)}</div>`).join('')}</div>`
              : ''
          }

          <div class="rt-guardrail-foot">📘 ${sc.textbookSummary}</div>
        </div>
      `
          : ''
      }
    `;
  }

  private bindTeachBackEvents(container: HTMLElement): void {
    const sc = TEACHBACK_SCENARIOS[this.teachIdx] ?? TEACHBACK_SCENARIOS[0];

    container.querySelectorAll<HTMLButtonElement>('[data-tb-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.teachIdx = Number(btn.dataset.tbIdx);
        this.onRenderRequest();
      });
    });

    const ta = container.querySelector<HTMLTextAreaElement>('#tb-textarea');
    ta?.addEventListener('input', () => {
      this.teachDrafts[sc.id] = ta.value;
    });

    container.querySelectorAll<HTMLButtonElement>('[data-tb-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const chip = sc.guidedChips[Number(btn.dataset.tbChip)];
        if (!chip) return;
        const curr = (this.teachDrafts[sc.id] ?? '').trim();
        this.teachDrafts[sc.id] = curr ? `${curr} ${chip.snippet}` : chip.snippet;
        this.onRenderRequest();
      });
    });

    container.querySelector('#btn-tb-submit')?.addEventListener('click', () => {
      this.audio.unlock();
      const text = (this.teachDrafts[sc.id] ?? '').trim();
      if (text.length < 12) {
        this.audio.playWrong();
        this.state.emit('toast', { text: `Write a short explanation for ${sc.studentName} first!`, kind: 'crimson' });
        return;
      }
      const ev = this.evaluateTeachBack(sc, text);
      this.teachEvals[sc.id] = ev;
      this.state.recordTeachBackBestScore(ev.score);
      this.state.recordWeaknessSample(sc.eraId, [sc.theme], ev.score >= 70, 8.0);
      if (ev.score >= 60) {
        this.state.awardAiReward(`tb_${sc.id}`, Math.round(ev.score * 0.75), `Taught ${sc.studentName}: ${ev.score}/100`);
      } else {
        this.audio.playClick();
      }
      this.onRenderRequest();
    });
  }
}
