import EventEmitter from 'eventemitter3';
import {
  CONTINUITY_ARCS,
  GLOSSARY_CURRICULUM_META,
  NODE_CURRICULUM_META,
  SNAPSHOT_CURRICULUM_META,
} from './curriculumMetadata';
import {
  ERAS,
  EXAM_QUESTIONS,
  FORGE_ITEMS,
  GEOPOLITICAL_REGIONS,
  GLOSSARY_ENTRIES,
  HISTORICAL_NODES,
  SNAPSHOT_CARDS,
} from './historyData';
import {
  ContentPackJSON,
  ContinuityArc,
  CurriculumSubject,
  DifficultyTier,
  EraDefinition,
  ExamQuestion,
  ForgeItem,
  GeopoliticalRegion,
  GlossaryEntry,
  HistoricalNode,
  LoadedPackInfo,
  PublisherId,
  QuizQuestion,
  RegionTag,
  SnapshotCard,
  TextbookCoverageMatrix,
  ThemeTag,
} from '../types';

const DEFAULT_COVERAGE: TextbookCoverageMatrix = {
  yamakawa: 'core',
  tokyo_shoseki: 'core',
  jikkyo: 'core',
  shimizu: 'mention',
  teikoku: 'core',
};

const VALID_PUBLISHERS: PublisherId[] = [
  'yamakawa',
  'tokyo_shoseki',
  'jikkyo',
  'shimizu',
  'teikoku',
];

const VALID_THEMES: ThemeTag[] = ['politics', 'economy', 'social', 'religion', 'science'];

function normalizeCoverage(raw?: Partial<TextbookCoverageMatrix>): TextbookCoverageMatrix {
  const out: TextbookCoverageMatrix = { ...DEFAULT_COVERAGE };
  if (!raw) return out;
  for (const p of VALID_PUBLISHERS) {
    const val = raw[p];
    if (val === 'core' || val === 'mention' || val === 'none') {
      out[p] = val;
    }
  }
  return out;
}

/**
 * Modular JSON-compatible ContentLoader & Registry for ChronoNexus.
 * Bootstraps the base Japanese High School Curriculum database and allows
 * validated runtime injection of regional micro-histories, cultural notes,
 * and textbook revision packs without breaking game logic.
 */
export class ContentRegistry extends EventEmitter {
  private eras: EraDefinition[] = [];
  private nodes: HistoricalNode[] = [];
  private glossary: GlossaryEntry[] = [];
  private snapshots: SnapshotCard[] = [];
  private forgeItems: ForgeItem[] = [];
  private examQuestions: ExamQuestion[] = [];
  private continuityArcs: ContinuityArc[] = [];
  private regions: GeopoliticalRegion[] = [];
  private loadedPacks: LoadedPackInfo[] = [];

  constructor() {
    super();
    this.bootstrapCore();
  }

  private bootstrapCore(): void {
    this.eras = structuredClone(ERAS);
    this.regions = structuredClone(GEOPOLITICAL_REGIONS);
    this.continuityArcs = structuredClone(CONTINUITY_ARCS);

    this.nodes = HISTORICAL_NODES.map((n) => {
      const meta = NODE_CURRICULUM_META[n.id];
      return {
        ...structuredClone(n),
        subjects: meta?.subjects ?? (n.track === 'japan' ? ['nihonshi_tankyu'] : ['sekaishi_tankyu']),
        themes: meta?.themes ?? ['politics'],
        region: meta?.region ?? (n.track === 'japan' ? 'Japan' : 'Global'),
        commonTestWeight: meta?.commonTestWeight ?? 3,
        textbookCoverage: meta?.textbookCoverage ?? { ...DEFAULT_COVERAGE },
        termVariants: meta?.termVariants ? structuredClone(meta.termVariants) : [],
        globalLocalBridge: meta?.globalLocalBridge ? structuredClone(meta.globalLocalBridge) : undefined,
        tieredQuestions: meta?.tieredQuestions ? structuredClone(meta.tieredQuestions) : {},
        codexSummaryHtml: meta?.codexSummaryHtml ?? n.summaryHtml,
      };
    });

    this.glossary = GLOSSARY_ENTRIES.map((g) => {
      const meta = GLOSSARY_CURRICULUM_META[g.id];
      return {
        ...structuredClone(g),
        subjects: meta?.subjects ?? (g.track === 'japan' ? ['nihonshi_tankyu'] : ['sekaishi_tankyu']),
        themes: meta?.themes ?? ['politics'],
        region: meta?.region ?? (g.track === 'japan' ? 'Japan' : 'Global'),
        commonTestWeight: meta?.commonTestWeight ?? 3,
        textbookCoverage: meta?.textbookCoverage ?? { ...DEFAULT_COVERAGE },
        termVariants: meta?.termVariants ? structuredClone(meta.termVariants) : [],
        relatedNodeId: meta?.relatedNodeId,
      };
    });

    this.snapshots = SNAPSHOT_CARDS.map((s) => {
      const meta = SNAPSHOT_CURRICULUM_META[s.id];
      return {
        ...structuredClone(s),
        subjects: meta?.subjects ?? ['nihonshi_tankyu'],
        themes: meta?.themes ?? ['social', 'science'],
        region: meta?.region ?? 'Japan',
        commonTestWeight: meta?.commonTestWeight ?? 3,
        textbookCoverage: meta?.textbookCoverage ?? { ...DEFAULT_COVERAGE },
      };
    });

    this.forgeItems = FORGE_ITEMS.map((f) => ({
      ...structuredClone(f),
      subjects: f.track === 'japan' ? ['nihonshi_tankyu'] : ['sekaishi_tankyu'],
      themes: ['politics'],
      commonTestWeight: 4,
    }));

    this.examQuestions = EXAM_QUESTIONS.map((q, idx) => ({
      ...structuredClone(q),
      subjects: idx >= 2 ? ['rekishi_sogo', 'nihonshi_tankyu', 'sekaishi_tankyu'] : ['nihonshi_tankyu', 'sekaishi_tankyu'],
      themes: idx === 1 || idx === 4 ? ['economy', 'politics'] : ['politics', 'science'],
      difficulty: q.examTag.includes('University') ? 'top_university' : 'common_test',
      commonTestWeight: 5,
    }));

    this.loadedPacks = [
      {
        packId: 'core_curriculum_2026',
        version: '2.0.0',
        title: 'MEXT High School Core Curriculum (3 Subjects)',
        description: 'Rekishi Sogo, Nihonshi Tankyu, and Sekai-shi Tankyu with 5-publisher matrix & Global-Local Bridges.',
        revisionYear: 2026,
        addedNodes: this.nodes.length,
        addedGlossary: this.glossary.length,
        patchedNodes: 0,
        builtIn: true,
      },
    ];
  }

  public getEras(): EraDefinition[] {
    return this.eras;
  }

  public getNodes(): HistoricalNode[] {
    return this.nodes;
  }

  public getGlossary(): GlossaryEntry[] {
    return this.glossary;
  }

  public getSnapshots(): SnapshotCard[] {
    return this.snapshots;
  }

  public getForgeItems(): ForgeItem[] {
    return this.forgeItems;
  }

  public getExamQuestions(): ExamQuestion[] {
    return this.examQuestions;
  }

  public getContinuityArcs(): ContinuityArc[] {
    return this.continuityArcs;
  }

  public getGeopoliticalRegions(): GeopoliticalRegion[] {
    return this.regions;
  }

  public getLoadedPacks(): LoadedPackInfo[] {
    return this.loadedPacks;
  }

  public isPackLoaded(packId: string): boolean {
    return this.loadedPacks.some((p) => p.packId === packId);
  }

  public getEraByYear(year: number): EraDefinition {
    for (const era of this.eras) {
      if (year >= era.startYear && year <= era.endYear) {
        return era;
      }
    }
    return year < this.eras[0].startYear ? this.eras[0] : this.eras[this.eras.length - 1];
  }

  public getNodeById(id: string | null | undefined): HistoricalNode | undefined {
    if (!id) return undefined;
    return this.nodes.find((n) => n.id === id);
  }

  /**
   * Returns the difficulty-adapted QuizQuestion for a given node and tier.
   */
  public getQuestionForTier(node: HistoricalNode, tier: DifficultyTier): QuizQuestion {
    if (tier !== 'standard' && node.tieredQuestions?.[tier]) {
      return node.tieredQuestions[tier]!;
    }
    return node.question;
  }

  /**
   * Validates and merges a JSON-compatible ContentPack into the live registry.
   */
  public loadPack(raw: unknown, builtIn = false): { ok: boolean; error?: string; info?: LoadedPackInfo } {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Pack must be a valid JSON object.' };
    }
    const pack = raw as Partial<ContentPackJSON>;
    if (!pack.packId || typeof pack.packId !== 'string' || !pack.title || typeof pack.title !== 'string') {
      return { ok: false, error: 'Pack requires string fields "packId" and "title".' };
    }
    if (this.isPackLoaded(pack.packId)) {
      return { ok: false, error: `Pack "${pack.packId}" is already loaded.` };
    }

    let addedNodes = 0;
    let addedGlossary = 0;
    let patchedNodes = 0;

    // 1. Optional Eras
    if (Array.isArray(pack.eras)) {
      for (const era of pack.eras) {
        if (era?.id && era.name && !this.eras.some((e) => e.id === era.id)) {
          this.eras.push(structuredClone(era));
        }
      }
    }

    // 2. Optional Nodes (validated & normalized)
    if (Array.isArray(pack.nodes)) {
      for (const rawNode of pack.nodes) {
        if (!rawNode?.id || !rawNode.title || !rawNode.eraId || !rawNode.question?.options?.length) {
          continue;
        }
        const normalized: HistoricalNode = {
          ...structuredClone(rawNode),
          subjects:
            Array.isArray(rawNode.subjects) && rawNode.subjects.length > 0
              ? rawNode.subjects
              : rawNode.track === 'japan'
                ? ['nihonshi_tankyu']
                : ['sekaishi_tankyu'],
          themes:
            Array.isArray(rawNode.themes) && rawNode.themes.length > 0
              ? rawNode.themes.filter((t): t is ThemeTag => VALID_THEMES.includes(t))
              : ['politics'],
          region: rawNode.region ?? (rawNode.track === 'japan' ? 'Japan' : 'Global'),
          commonTestWeight: rawNode.commonTestWeight ?? 3,
          textbookCoverage: normalizeCoverage(rawNode.textbookCoverage),
          termVariants: Array.isArray(rawNode.termVariants) ? structuredClone(rawNode.termVariants) : [],
          codexSummaryHtml: rawNode.codexSummaryHtml ?? rawNode.summaryHtml,
        };
        const existingIdx = this.nodes.findIndex((n) => n.id === normalized.id);
        if (existingIdx >= 0) {
          this.nodes[existingIdx] = normalized;
          patchedNodes++;
        } else {
          this.nodes.push(normalized);
          addedNodes++;
        }
      }
    }

    // 3. Optional Glossary
    if (Array.isArray(pack.glossary)) {
      for (const g of pack.glossary) {
        if (!g?.id || !g.term) continue;
        const normalizedG: GlossaryEntry = {
          ...structuredClone(g),
          textbookCoverage: normalizeCoverage(g.textbookCoverage),
          subjects: g.subjects ?? (g.track === 'japan' ? ['nihonshi_tankyu'] : ['sekaishi_tankyu']),
          themes: g.themes ?? ['politics'],
          region: g.region ?? (g.track === 'japan' ? 'Japan' : 'Global'),
          commonTestWeight: g.commonTestWeight ?? 3,
        };
        const idx = this.glossary.findIndex((x) => x.id === normalizedG.id);
        if (idx >= 0) this.glossary[idx] = normalizedG;
        else {
          this.glossary.push(normalizedG);
          addedGlossary++;
        }
      }
    }

    // 4. Optional Snapshots / Forge / Exam / Continuity Arcs
    if (Array.isArray(pack.snapshots)) {
      for (const s of pack.snapshots) {
        if (s?.id && !this.snapshots.some((x) => x.id === s.id)) {
          this.snapshots.push(structuredClone(s));
        }
      }
    }
    if (Array.isArray(pack.forgeItems)) {
      for (const f of pack.forgeItems) {
        if (f?.id && !this.forgeItems.some((x) => x.id === f.id)) {
          this.forgeItems.push(structuredClone(f));
        }
      }
    }
    if (Array.isArray(pack.examQuestions)) {
      for (const q of pack.examQuestions) {
        if (q?.id && !this.examQuestions.some((x) => x.id === q.id)) {
          this.examQuestions.push(structuredClone(q));
        }
      }
    }
    if (Array.isArray(pack.continuityArcs)) {
      for (const arc of pack.continuityArcs) {
        if (arc?.id && !this.continuityArcs.some((x) => x.id === arc.id)) {
          this.continuityArcs.push(structuredClone(arc));
        }
      }
    }

    // 5. Optional Node Revision Patches (e.g. textbook publisher updates & nuances)
    if (Array.isArray(pack.nodePatches)) {
      for (const patch of pack.nodePatches) {
        const target = this.nodes.find((n) => n.id === patch.nodeId);
        if (!target) continue;
        if (patch.textbookCoverage) {
          target.textbookCoverage = normalizeCoverage({
            ...target.textbookCoverage,
            ...patch.textbookCoverage,
          });
        }
        if (Array.isArray(patch.appendTermVariants)) {
          target.termVariants = [...(target.termVariants ?? []), ...structuredClone(patch.appendTermVariants)];
        }
        if (patch.globalLocalBridge) {
          target.globalLocalBridge = structuredClone(patch.globalLocalBridge);
        }
        if (patch.codexSummaryHtml) {
          target.codexSummaryHtml = patch.codexSummaryHtml;
        }
        patchedNodes++;
      }
    }

    const info: LoadedPackInfo = {
      packId: pack.packId,
      version: pack.version ?? '1.0.0',
      title: pack.title,
      description: pack.description ?? 'Custom modular curriculum pack.',
      revisionYear: pack.revisionYear ?? 2026,
      addedNodes,
      addedGlossary,
      patchedNodes,
      builtIn,
    };
    this.loadedPacks.push(info);
    this.emit('updated', info);
    return { ok: true, info };
  }

  /**
   * Computes Syllabus Progress stats by Subject, Era, Region, and Common Test frequency weighting.
   */
  public computeSyllabusStats(completedNodeIds: string[]): {
    bySubject: Array<{ subject: CurriculumSubject; done: number; total: number; pct: number }>;
    byEra: Array<{ eraId: string; eraName: string; done: number; total: number; pct: number }>;
    byRegion: Array<{ region: RegionTag; done: number; total: number; pct: number }>;
    commonTestWeightedPct: number;
    highYieldDone: number;
    highYieldTotal: number;
    nextHighYieldNode: HistoricalNode | undefined;
  } {
    const doneSet = new Set(completedNodeIds);

    const subjects: CurriculumSubject[] = ['rekishi_sogo', 'nihonshi_tankyu', 'sekaishi_tankyu'];
    const bySubject = subjects.map((subject) => {
      const list = this.nodes.filter((n) => n.subjects?.includes(subject));
      const done = list.filter((n) => doneSet.has(n.id)).length;
      return {
        subject,
        done,
        total: list.length,
        pct: list.length > 0 ? Math.round((done / list.length) * 100) : 0,
      };
    });

    const byEra = this.eras.map((era) => {
      const list = this.nodes.filter((n) => n.eraId === era.id);
      const done = list.filter((n) => doneSet.has(n.id)).length;
      return {
        eraId: era.id,
        eraName: era.name,
        done,
        total: list.length,
        pct: list.length > 0 ? Math.round((done / list.length) * 100) : 0,
      };
    });

    const regionOrder: RegionTag[] = ['Japan', 'East Asia', 'West Asia', 'Europe', 'Americas', 'Global'];
    const byRegion = regionOrder
      .map((region) => {
        const list = this.nodes.filter((n) => n.region === region);
        const done = list.filter((n) => doneSet.has(n.id)).length;
        return {
          region,
          done,
          total: list.length,
          pct: list.length > 0 ? Math.round((done / list.length) * 100) : 0,
        };
      })
      .filter((r) => r.total > 0);

    let weightedDone = 0;
    let weightedTotal = 0;
    let highYieldDone = 0;
    let highYieldTotal = 0;

    for (const n of this.nodes) {
      const w = n.commonTestWeight ?? 3;
      weightedTotal += w;
      if (doneSet.has(n.id)) weightedDone += w;
      if (w >= 5) {
        highYieldTotal++;
        if (doneSet.has(n.id)) highYieldDone++;
      }
    }

    const nextHighYieldNode =
      this.nodes.find((n) => (n.commonTestWeight ?? 3) >= 5 && !doneSet.has(n.id)) ??
      this.nodes.find((n) => !doneSet.has(n.id));

    return {
      bySubject,
      byEra,
      byRegion,
      commonTestWeightedPct: weightedTotal > 0 ? Math.round((weightedDone / weightedTotal) * 100) : 0,
      highYieldDone,
      highYieldTotal,
      nextHighYieldNode,
    };
  }
}

export const contentRegistry = new ContentRegistry();
