import React, { useMemo, useState } from 'react';
import {
  Network,
  Compass,
  Route as RouteIcon,
  BarChart3,
  FileCheck2,
  Code2,
  Sparkles,
  Search,
  ShieldAlert,
  ArrowRight,
  Copy,
  Check,
  Plus,
  Loader2,
  AlertTriangle,
  Download,
  Database,
  Layers,
  GitBranch,
  Bot,
  FileText,
  Target,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import {
  buildLiveOntologyGraph,
  findShortestPath,
  getNeighborhoodIds,
  INITIAL_SCHEMA_CLASSES,
  INITIAL_SCHEMA_RELATIONS,
  MODULE_MAP,
  ONTOLOGY_MODULES,
  OntologyEdge,
  OntologyModuleId,
  OntologyNode,
  SchemaClassEntry,
  SchemaRelationEntry,
  STANDARDS_ARTIFACTS,
  TemporalPhase,
} from '../data/ontologyData';
import {
  GraphLayoutMode,
  KnowledgeGraphCanvas,
} from '../components/KnowledgeGraphCanvas';
import {
  EmptyState,
  MetricTile,
  ModalShell,
  PageHeader,
  SectionCard,
  StatusLabel,
} from '../components/SharedUI';
import { exportToCsv } from '../utils/exportUtils';
import { ROLE_META } from '../i18n/translations';

type OntologyTab =
  | 'overview'
  | 'explorer'
  | 'paths'
  | 'analytics'
  | 'provenance'
  | 'schema'
  | 'assistant';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  structured?: {
    answer: string;
    relevant_entities: Array<{ id: string; label: string; role_in_answer: string }>;
    relevant_relationships: Array<{
      source: string;
      relation: string;
      target: string;
      evidence_note: string;
    }>;
    source_references: string[];
    evidence_status: string;
    reporting_period: string;
    limitations: string[];
    confidence: number;
  };
  error?: boolean;
}

const PRESET_PATHS = [
  { label: 'WEEG → Self-Reliance → Impact', start: 'FIN-WEEG-DB', end: 'MEL-IMPACT' },
  { label: 'New Budget €2.9M → Donor Report', start: 'BUD-NEW', end: 'MEL-REPORT' },
  { label: 'Cohort 2 → Household Graduation', start: 'COH-2', end: 'LIV-GRAD' },
  { label: 'Eligibility Agent → Human Approval → PCU', start: 'AGT-1', end: 'ORG-PCU' },
  { label: 'CBHI Health → Sustainable Self-Reliance', start: 'SOC-CBHI', end: 'MEL-IMPACT' },
];

const PRESET_AI_QUESTIONS = [
  'How are the two Mignote project components interconnected?',
  'How does a WEEG contribute to household self-reliance and graduation?',
  'How does project funding connect to programme outcomes and donor reports?',
  'Which indicators or policies currently lack verified evidence?',
  'How do the five AI agents stay accountable to human approval?',
];

export const OntologyExplorer: React.FC = () => {
  const {
    role,
    authFetch,
    language,
    componentFilter,
    households,
    savingsGroups,
    eduHealth,
    logframeIndicators,
    sourceDocuments,
    approvals,
    protectionCases,
    reconciliationItems,
    notify,
  } = useMignote();

  const [tab, setTab] = useState<OntologyTab>('overview');
  const [layout, setLayout] = useState<GraphLayoutMode>('clustered');
  const [activeModules, setActiveModules] = useState<Set<OntologyModuleId>>(
    () => new Set(ONTOLOGY_MODULES.map((m) => m.id))
  );
  const [temporalPhase, setTemporalPhase] = useState<TemporalPhase>('ALL');
  const [edgeTypeFilter, setEdgeTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [hopDepth, setHopDepth] = useState<'ALL' | 1 | 2 | 3>('ALL');
  const [selectedNode, setSelectedNode] = useState<OntologyNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<OntologyEdge | null>(null);

  // Path finder state
  const [pathStart, setPathStart] = useState('FIN-WEEG-DB');
  const [pathEnd, setPathEnd] = useState('MEL-IMPACT');
  const [maxHops, setMaxHops] = useState(5);

  // Provenance filters
  const [provStatusFilter, setProvStatusFilter] = useState('ALL');
  const [provSearch, setProvSearch] = useState('');

  // Schema Manager state
  const [schemaView, setSchemaView] = useState<'classes' | 'relations' | 'rdf' | 'shacl' | 'cypher' | 'sparql' | 'roadmap'>('classes');
  const [schemaClasses, setSchemaClasses] = useState<SchemaClassEntry[]>(INITIAL_SCHEMA_CLASSES);
  const [schemaRelations, setSchemaRelations] = useState<SchemaRelationEntry[]>(INITIAL_SCHEMA_RELATIONS);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showProposeClass, setShowProposeClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassMod, setNewClassMod] = useState<OntologyModuleId>('MOD_D');
  const [newClassDef, setNewClassDef] = useState('');

  // AI Ontology Assistant state
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  // Build authorized live knowledge graph
  const fullGraph = useMemo(
    () =>
      buildLiveOntologyGraph({
        role,
        households,
        savingsGroups,
        eduHealth,
        indicators: logframeIndicators,
        sourceDocuments,
        approvals,
        protectionCases,
        reconciliationItems,
      }),
    [role, households, savingsGroups, eduHealth, logframeIndicators, sourceDocuments, approvals, protectionCases, reconciliationItems]
  );

  // Filtered graph by module, component, temporal phase, and hop depth
  const filteredGraph = useMemo(() => {
    let nodes = fullGraph.nodes.filter((n) => {
      if (!activeModules.has(n.moduleId)) return false;
      if (componentFilter !== 'ALL' && n.component !== 'ALL' && n.component !== componentFilter) return false;
      if (temporalPhase !== 'ALL' && n.period !== 'ALL' && n.period !== temporalPhase) return false;
      return true;
    });

    const nodeIds = new Set(nodes.map((n) => n.id));
    let edges = fullGraph.edges.filter((e) => {
      if (!nodeIds.has(e.source) || !nodeIds.has(e.target)) return false;
      if (temporalPhase !== 'ALL' && e.period !== 'ALL' && e.period !== temporalPhase) return false;
      return true;
    });

    if (selectedNode && hopDepth !== 'ALL' && nodeIds.has(selectedNode.id)) {
      const keep = getNeighborhoodIds(selectedNode.id, edges, hopDepth);
      nodes = nodes.filter((n) => keep.has(n.id));
      edges = edges.filter((e) => keep.has(e.source) && keep.has(e.target));
    }

    return { nodes, edges };
  }, [fullGraph, activeModules, componentFilter, temporalPhase, selectedNode, hopDepth]);

  const edgeTypes = useMemo(
    () => Array.from(new Set(fullGraph.edges.map((e) => e.type))).sort(),
    [fullGraph.edges]
  );

  // Shortest Path Computation
  const pathResult = useMemo(
    () => findShortestPath(fullGraph.nodes, fullGraph.edges, pathStart, pathEnd, maxHops),
    [fullGraph.nodes, fullGraph.edges, pathStart, pathEnd, maxHops]
  );
  const pathNodeSet = useMemo(
    () => new Set(pathResult?.nodeIds ?? []),
    [pathResult]
  );
  const pathEdgeSet = useMemo(
    () => new Set(pathResult?.edges.map((e) => e.id) ?? []),
    [pathResult]
  );

  // Graph Analytics
  const analytics = useMemo(() => {
    const degreeMap = new Map<string, number>();
    fullGraph.nodes.forEach((n) => degreeMap.set(n.id, 0));
    fullGraph.edges.forEach((e) => {
      degreeMap.set(e.source, (degreeMap.get(e.source) ?? 0) + 1);
      degreeMap.set(e.target, (degreeMap.get(e.target) ?? 0) + 1);
    });

    const hubs = [...fullGraph.nodes]
      .map((n) => ({ node: n, degree: degreeMap.get(n.id) ?? 0 }))
      .sort((a, b) => b.degree - a.degree)
      .slice(0, 8);

    const isolated = fullGraph.nodes.filter((n) => (degreeMap.get(n.id) ?? 0) === 0);
    const verifiedEdges = fullGraph.edges.filter((e) => e.verificationStatus === 'VERIFIED').length;
    const proposedOrUnverified = fullGraph.edges.filter(
      (e) => e.verificationStatus === 'PROPOSED' || e.verificationStatus === 'UNVERIFIED'
    ).length;

    // 10x10 Cross-Domain Relationship Matrix
    const modIndex = Object.fromEntries(ONTOLOGY_MODULES.map((m, idx) => [m.id, idx])) as Record<OntologyModuleId, number>;
    const matrix: number[][] = Array.from({ length: ONTOLOGY_MODULES.length }, () =>
      Array(ONTOLOGY_MODULES.length).fill(0)
    );
    const nodeModMap = new Map(fullGraph.nodes.map((n) => [n.id, n.moduleId]));
    fullGraph.edges.forEach((e) => {
      const m1 = nodeModMap.get(e.source);
      const m2 = nodeModMap.get(e.target);
      if (m1 && m2) {
        const i = modIndex[m1];
        const j = modIndex[m2];
        matrix[i][j] += 1;
        if (i !== j) matrix[j][i] += 1;
      }
    });

    const missingDenomCount = logframeIndicators.filter((i) => i.denominator === null).length;
    const openReconCount = reconciliationItems.filter((r) => r.resolution_status !== 'RESOLVED').length;

    return {
      hubs,
      isolated,
      verifiedEdges,
      proposedOrUnverified,
      matrix,
      missingDenomCount,
      openReconCount,
    };
  }, [fullGraph, logframeIndicators, reconciliationItems]);

  const toggleModule = (modId: OntologyModuleId) => {
    setActiveModules((prev) => {
      const next = new Set(prev);
      if (next.has(modId) && next.size > 1) {
        next.delete(modId);
      } else {
        next.add(modId);
      }
      return next;
    });
  };

  const isolateModule = (modId: OntologyModuleId) => {
    setActiveModules(new Set([modId]));
    setTab('explorer');
  };

  const showAllModules = () => {
    setActiveModules(new Set(ONTOLOGY_MODULES.map((m) => m.id)));
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      notify('Copied to clipboard.', 'success');
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      notify('Clipboard copy blocked in this browser context.', 'warning');
    }
  };

  const handleProposeClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim() || !newClassDef.trim()) return;
    const entry: SchemaClassEntry = {
      id: `CLS-${String(schemaClasses.length + 1).padStart(2, '0')}`,
      name: newClassName.trim().replace(/\s+/g, ''),
      parentClass: 'owl:Thing',
      moduleId: newClassMod,
      cardinalityHint: 'TBD',
      accessLevel: 'INTERNAL',
      standardMapping: `mignote:${newClassName.trim().replace(/\s+/g, '')}`,
      attributes: ['id', 'validFrom', 'validTo', 'sourceRef'],
      definition: newClassDef.trim(),
      status: 'PROPOSED',
    };
    setSchemaClasses((prev) => [entry, ...prev]);
    setNewClassName('');
    setNewClassDef('');
    setShowProposeClass(false);
    notify('Proposed ontology class recorded for admin approval.', 'success');
  };

  const askOntologyAssistant = async (queryText: string) => {
    const q = queryText.trim();
    if (!q || assistantLoading) return;
    setAssistantLoading(true);
    setAssistantInput('');
    const userMsg: AssistantMessage = { id: `U-${Date.now()}`, role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await authFetch('/api/agents/ontology-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: q,
          component: componentFilter,
          temporal_phase: temporalPhase,
          nodes: fullGraph.nodes.map((n) => ({
            id: n.id,
            label: n.label,
            module: MODULE_MAP[n.moduleId].name,
            entityClass: n.entityClass,
            period: n.period,
            verificationStatus: n.verificationStatus,
            sourceRef: n.sourceRef,
            accessLevel: n.accessLevel,
          })),
          edges: fullGraph.edges.map((e) => ({
            source: e.source,
            target: e.target,
            type: e.type,
            description: e.description,
            verificationStatus: e.verificationStatus,
            accessLevel: e.accessLevel,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to query Ontology Assistant.');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `A-${Date.now()}`,
          role: 'assistant',
          text: json.result.answer,
          structured: json.result,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `ERR-${Date.now()}`,
          role: 'assistant',
          text: (err as Error).message || 'Unable to reach AI Ontology Assistant.',
          error: true,
        },
      ]);
    } finally {
      setAssistantLoading(false);
    }
  };

  // Connected incoming & outgoing edges for selected node
  const selectedIncoming = selectedNode
    ? fullGraph.edges.filter((e) => e.target === selectedNode.id)
    : [];
  const selectedOutgoing = selectedNode
    ? fullGraph.edges.filter((e) => e.source === selectedNode.id)
    : [];

  const getNodeLabel = (id: string) =>
    fullGraph.nodes.find((n) => n.id === id)?.label ?? id;

  const jumpToNode = (id: string) => {
    const target = fullGraph.nodes.find((n) => n.id === id);
    if (!target) return;
    setSelectedNode(target);
    setSelectedEdge(null);
    setActiveModules(new Set(ONTOLOGY_MODULES.map((m) => m.id)));
    setTab('explorer');
  };

  // Provenance rows
  const provenanceRows = useMemo(() => {
    const q = provSearch.trim().toLowerCase();
    return fullGraph.edges
      .filter((e) => {
        if (provStatusFilter !== 'ALL' && e.verificationStatus !== provStatusFilter) return false;
        if (!q) return true;
        return (
          e.type.toLowerCase().includes(q) ||
          e.sourceRef.toLowerCase().includes(q) ||
          getNodeLabel(e.source).toLowerCase().includes(q) ||
          getNodeLabel(e.target).toLowerCase().includes(q)
        );
      });
  }, [fullGraph.edges, provStatusFilter, provSearch]);

  const TABS: Array<{ id: OntologyTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: Network },
    { id: 'explorer', label: 'Graph Explorer', icon: Compass },
    { id: 'paths', label: 'Path Finder', icon: RouteIcon },
    { id: 'analytics', label: 'Analytics & Gaps', icon: BarChart3 },
    { id: 'provenance', label: 'Provenance', icon: FileCheck2 },
    { id: 'schema', label: 'Schema & RDF', icon: Code2 },
    { id: 'assistant', label: 'AI Assistant', icon: Sparkles },
  ];

  const verificationVariant = (status: string) =>
    status === 'VERIFIED'
      ? 'green'
      : status === 'HISTORICAL'
        ? 'blue'
        : status === 'UNVERIFIED'
          ? 'crimson'
          : 'amber';

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Enterprise Ontology · 10 Modules · RDF / OWL 2 / SHACL / PROV-O"
        title={language === 'am' ? 'የእውቀት ግራፍ እና ኦንቶሎጂ' : 'Knowledge Graph & Ontology'}
        subtitle="Explore how institutions, locations, households, livelihoods, savings groups, services, indicators, budgets, evidence, and AI agents interconnect toward sustainable self-reliance."
        actions={
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] border border-[#283144] bg-[#11151E] text-[11.5px] font-semibold text-[#A5B4C9]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
            <span>
              {role === 'PROTECTION_OFFICER' || role === 'SYSTEM_ADMIN'
                ? 'Protection Vault Graph Enabled'
                : 'General View · Vault Segregated'}
            </span>
          </div>
        }
      />

      {/* Primary Segmented Tab Bar */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-[#1C2434] border border-[#2C364B] min-w-max">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] text-[12.5px] font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#6D28D9] text-white shadow-xs'
                    : 'text-[#A5B4C9] hover:text-[#F8FAFC] hover:bg-[#1C2333]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= TAB 1: OVERVIEW ================= */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {/* 8 Overview KPI Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              label="Total Entities"
              value={fullGraph.nodes.length}
              subtext="Authorized for current role"
              icon={<Database className="w-5 h-5" />}
              accent="blue"
            />
            <MetricTile
              label="Relationships"
              value={fullGraph.edges.length}
              subtext={`${analytics.verifiedEdges} verified structural links`}
              icon={<GitBranch className="w-5 h-5" />}
              accent="green"
            />
            <MetricTile
              label="Ontology Modules"
              value={ONTOLOGY_MODULES.length}
              subtext="Modules A through J"
              icon={<Layers className="w-5 h-5" />}
              accent="navy"
            />
            <MetricTile
              label="Connected Indicators"
              value={logframeIndicators.length}
              subtext={`${analytics.missingDenomCount} missing denominator`}
              icon={<Target className="w-5 h-5" />}
              accent="orange"
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="mignote-card px-4 py-3.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#7C8DA6]">Data Sources</span>
              <span className="font-mono font-bold text-[16px] tabular-nums text-[#F8FAFC]">{sourceDocuments.length}</span>
            </div>
            <div className="mignote-card px-4 py-3.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#7C8DA6]">Active Components</span>
              <span className="font-mono font-bold text-[16px] tabular-nums text-[#F8FAFC]">2</span>
            </div>
            <div className="mignote-card px-4 py-3.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#7C8DA6]">Active AI Workflows</span>
              <span className="font-mono font-bold text-[16px] tabular-nums text-[#A78BFA]">5</span>
            </div>
            <div className="mignote-card px-4 py-3.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#7C8DA6]">Unverified Links</span>
              <span className="font-mono font-bold text-[16px] tabular-nums text-[#FBBF24]">{analytics.proposedOrUnverified}</span>
            </div>
          </div>

          {/* Central Interconnected Graph Preview */}
          <SectionCard
            title="Unified Mignote AI Knowledge Graph"
            subtitle="Hover or click any node to inspect semantic attributes, provenance, and connections. Historical (2024–2026) and New Programme (2026–2029) entities remain strictly separated."
            icon={<Network className="w-4.5 h-4.5 text-[#A78BFA]" />}
            action={
              <button
                type="button"
                onClick={() => setTab('explorer')}
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#A78BFA] hover:underline whitespace-nowrap"
              >
                Open Full Explorer <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          >
            <KnowledgeGraphCanvas
              nodes={fullGraph.nodes}
              edges={fullGraph.edges}
              layout="clustered"
              selectedNodeId={selectedNode?.id ?? null}
              selectedEdgeId={selectedEdge?.id ?? null}
              heightClass="h-[520px]"
              onSelectNode={(n) => {
                setSelectedNode(n);
                if (n) setTab('explorer');
              }}
              onSelectEdge={(e) => {
                setSelectedEdge(e);
                if (e) setTab('explorer');
              }}
            />
          </SectionCard>

          {/* 10 Modular Ontology Domain Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
            {ONTOLOGY_MODULES.map((mod) => {
              const count = fullGraph.nodes.filter((n) => n.moduleId === mod.id).length;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => isolateModule(mod.id)}
                  className="mignote-card mignote-card-interactive p-4 text-left flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className="w-7 h-7 rounded-[8px] text-white text-[12px] font-extrabold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: mod.color }}
                      >
                        {mod.code}
                      </span>
                      <span className="text-[11px] font-mono text-[#7C8DA6] tabular-nums">
                        {count} nodes
                      </span>
                    </div>
                    <h3 className="text-[13px] font-bold text-[#F8FAFC] leading-snug">
                      {language === 'am' ? mod.nameAm : mod.name}
                    </h3>
                    <p className="text-[11.5px] text-[#7C8DA6] mt-1 line-clamp-3 leading-relaxed">
                      {mod.summary}
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-[#1E2534] flex items-center justify-between text-[11px] font-semibold text-[#A78BFA]">
                    <span>{mod.restricted ? 'Segregated' : 'Explore module'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 2: FULL GRAPH EXPLORER ================= */}
      {tab === 'explorer' && (
        <div className="space-y-4">
          {/* Control Toolbar */}
          <div className="mignote-card p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-[#7C8DA6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Highlight entity by name, ID, or class..."
                  className="w-full h-9 pl-9 pr-3 rounded-[10px] border border-[#2C364B] bg-[#151A25] focus:bg-[#1B2231] text-[12.5px] text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-[9px] border border-[#2C364B] bg-[#1A2130] p-0.5">
                  {(['clustered', 'pathway', 'radial'] as GraphLayoutMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setLayout(mode)}
                      className={`px-2.5 py-1 rounded-[7px] text-[11.5px] font-semibold capitalize transition-all ${
                        layout === mode ? 'bg-[#6D28D9] text-white shadow-xs' : 'text-[#A5B4C9] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <select
                  value={temporalPhase}
                  onChange={(e) => setTemporalPhase(e.target.value as TemporalPhase)}
                  aria-label="Temporal phase filter"
                  className="h-9 px-2.5 rounded-[9px] border border-[#2C364B] bg-[#11151E] text-[12px] font-semibold text-[#F8FAFC]"
                >
                  <option value="ALL">All Periods</option>
                  <option value="HISTORICAL">Historical (2024–26)</option>
                  <option value="CURRENT">Current (2026–29)</option>
                  <option value="TARGET">Targets (2026–29)</option>
                </select>

                <select
                  value={edgeTypeFilter}
                  onChange={(e) => setEdgeTypeFilter(e.target.value)}
                  aria-label="Relationship type filter"
                  className="h-9 px-2.5 rounded-[9px] border border-[#2C364B] bg-[#11151E] text-[12px] font-semibold text-[#F8FAFC] max-w-[180px]"
                >
                  <option value="ALL">All Relations</option>
                  {edgeTypes.map((et) => (
                    <option key={et} value={et}>
                      {et}
                    </option>
                  ))}
                </select>

                <select
                  value={String(hopDepth)}
                  onChange={(e) =>
                    setHopDepth(e.target.value === 'ALL' ? 'ALL' : (Number(e.target.value) as 1 | 2 | 3))
                  }
                  aria-label="Neighborhood hop depth"
                  className="h-9 px-2.5 rounded-[9px] border border-[#2C364B] bg-[#11151E] text-[12px] font-semibold text-[#F8FAFC]"
                >
                  <option value="ALL">All Hops</option>
                  <option value="1">1-Hop Focus</option>
                  <option value="2">2-Hop Focus</option>
                  <option value="3">3-Hop Focus</option>
                </select>
              </div>
            </div>

            {/* Domain Cluster Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#1E2534]">
              <button
                type="button"
                onClick={showAllModules}
                className="px-2.5 py-1 rounded-[7px] text-[11px] font-semibold border border-[#2C364B] text-[#A5B4C9] hover:bg-[#1B2231]"
              >
                All ({ONTOLOGY_MODULES.length})
              </button>
              {ONTOLOGY_MODULES.map((mod) => {
                const active = activeModules.has(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => toggleModule(mod.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] text-[11px] font-semibold border transition-all ${
                      active
                        ? 'bg-[#11151E] border-[#323E56] text-[#F8FAFC] shadow-xs'
                        : 'bg-[#161B26] border-transparent text-[#64748B]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: mod.color, opacity: active ? 1 : 0.35 }}
                    />
                    <span>{mod.code}. {mod.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Graph + Entity 360° Inspector Split */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <div className="xl:col-span-8">
              <KnowledgeGraphCanvas
                nodes={filteredGraph.nodes}
                edges={filteredGraph.edges}
                layout={layout}
                selectedNodeId={selectedNode?.id ?? null}
                selectedEdgeId={selectedEdge?.id ?? null}
                searchQuery={searchQuery}
                edgeTypeFilter={edgeTypeFilter}
                heightClass="h-[580px]"
                onSelectNode={(n) => {
                  setSelectedNode(n);
                  setSelectedEdge(null);
                }}
                onDoubleClickNode={(n) => {
                  setSelectedNode(n);
                  setHopDepth(2);
                  setLayout('radial');
                }}
                onSelectEdge={(e) => {
                  setSelectedEdge(e);
                  setSelectedNode(null);
                }}
              />
            </div>

            <aside className="mignote-card p-5 xl:col-span-4 flex flex-col max-h-[580px] overflow-y-auto">
              {selectedNode ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <StatusLabel variant={verificationVariant(selectedNode.verificationStatus)}>
                        {selectedNode.verificationStatus}
                      </StatusLabel>
                      <span className="text-[11px] font-mono text-[#7C8DA6]">
                        {selectedNode.entityClass}
                      </span>
                    </div>
                    <h2 className="text-[17px] font-extrabold text-[#F8FAFC] leading-snug">
                      {selectedNode.label}
                    </h2>
                    <p className="text-[11px] font-mono text-[#7C8DA6] mt-0.5 break-all">
                      {selectedNode.uri}
                    </p>
                    <p className="text-[12.5px] text-[#A5B4C9] mt-2 leading-relaxed">
                      {selectedNode.description}
                    </p>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setHopDepth(1);
                        setLayout('radial');
                      }}
                      className="px-3 py-1.5 rounded-[8px] bg-[#38BDF8]/12 text-[#A78BFA] text-[11.5px] font-semibold hover:bg-[#6D28D9] hover:text-white transition-colors"
                    >
                      Focus 1-Hop
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPathStart(selectedNode.id);
                        setTab('paths');
                      }}
                      className="px-3 py-1.5 rounded-[8px] border border-[#2C364B] text-[#F8FAFC] text-[11.5px] font-semibold hover:bg-[#161B26]"
                    >
                      Trace Path From Here
                    </button>
                  </div>

                  {/* Temporal & Provenance */}
                  <div className="p-3 rounded-[10px] bg-[#161B26] border border-[#232B3B] space-y-1.5 text-[12px]">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7C8DA6]">Module</span>
                      <span className="font-semibold text-[#F8FAFC]">{MODULE_MAP[selectedNode.moduleId].name}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7C8DA6]">Validity</span>
                      <span className="font-mono tabular-nums text-[#F8FAFC]">{selectedNode.validFrom} → {selectedNode.validTo}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7C8DA6]">Source Ref</span>
                      <span className="font-mono text-[#A78BFA]">{selectedNode.sourceRef}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7C8DA6]">Access Class</span>
                      <span className="font-mono text-[#F8FAFC]">{selectedNode.accessLevel}</span>
                    </div>
                  </div>

                  {/* Attributes */}
                  <div>
                    <h3 className="text-[12px] font-bold text-[#F8FAFC] mb-1.5">Entity Attributes</h3>
                    <div className="divide-y divide-[#EDF2F8] text-[12px]">
                      {Object.entries(selectedNode.attributes).map(([k, v]) => (
                        <div key={k} className="py-1.5 flex justify-between gap-3">
                          <span className="text-[#7C8DA6] font-mono text-[11px]">{k}</span>
                          <span className="font-semibold text-[#F8FAFC] text-right tabular-nums">
                            {v === null ? '—' : String(v)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Outgoing */}
                  <div>
                    <h3 className="text-[12px] font-bold text-[#F8FAFC] mb-1.5">
                      Outgoing Relationships ({selectedOutgoing.length})
                    </h3>
                    {selectedOutgoing.length === 0 ? (
                      <p className="text-[11.5px] text-[#7C8DA6]">None in current view.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {selectedOutgoing.map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            onClick={() => jumpToNode(e.target)}
                            className="w-full text-left p-2 rounded-[8px] border border-[#1E2534] hover:border-[#A78BFA]/50 hover:bg-[#161B26] transition-colors text-[11.5px]"
                          >
                            <span className="font-mono font-bold text-[#A78BFA]">{e.type}</span>
                            <span className="text-[#7C8DA6] mx-1">→</span>
                            <span className="font-semibold text-[#F8FAFC]">{getNodeLabel(e.target)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Incoming */}
                  <div>
                    <h3 className="text-[12px] font-bold text-[#F8FAFC] mb-1.5">
                      Incoming Relationships ({selectedIncoming.length})
                    </h3>
                    {selectedIncoming.length === 0 ? (
                      <p className="text-[11.5px] text-[#7C8DA6]">None in current view.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {selectedIncoming.map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            onClick={() => jumpToNode(e.source)}
                            className="w-full text-left p-2 rounded-[8px] border border-[#1E2534] hover:border-[#A78BFA]/50 hover:bg-[#161B26] transition-colors text-[11.5px]"
                          >
                            <span className="font-semibold text-[#F8FAFC]">{getNodeLabel(e.source)}</span>
                            <span className="text-[#7C8DA6] mx-1">→</span>
                            <span className="font-mono font-bold text-[#34D399]">{e.type}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : selectedEdge ? (
                <div className="space-y-4">
                  <div>
                    <StatusLabel variant={verificationVariant(selectedEdge.verificationStatus)}>
                      {selectedEdge.verificationStatus}
                    </StatusLabel>
                    <h2 className="text-[16px] font-extrabold font-mono text-[#F8FAFC] mt-2">
                      {selectedEdge.type}
                    </h2>
                    <p className="text-[12.5px] text-[#A5B4C9] mt-1.5 leading-relaxed">
                      {selectedEdge.description}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-[10px] bg-[#161B26] border border-[#232B3B] space-y-2 text-[12px]">
                    <div>
                      <span className="text-[#7C8DA6] block text-[11px]">From</span>
                      <button
                        type="button"
                        onClick={() => jumpToNode(selectedEdge.source)}
                        className="font-bold text-[#A78BFA] hover:underline"
                      >
                        {getNodeLabel(selectedEdge.source)}
                      </button>
                    </div>
                    <div>
                      <span className="text-[#7C8DA6] block text-[11px]">To</span>
                      <button
                        type="button"
                        onClick={() => jumpToNode(selectedEdge.target)}
                        className="font-bold text-[#A78BFA] hover:underline"
                      >
                        {getNodeLabel(selectedEdge.target)}
                      </button>
                    </div>
                    <div className="pt-2 border-t border-[#232B3B] flex justify-between">
                      <span className="text-[#7C8DA6]">Source Ref</span>
                      <span className="font-mono text-[#F8FAFC]">{selectedEdge.sourceRef}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7C8DA6]">Validity</span>
                      <span className="font-mono tabular-nums">{selectedEdge.validFrom} → {selectedEdge.validTo}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7C8DA6]">Causal Tier</span>
                      <span className="font-semibold text-[#F8FAFC]">{selectedEdge.causalTier ?? 'STRUCTURAL'}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
                  <div className="w-11 h-11 rounded-[12px] bg-[#38BDF8]/12 text-[#A78BFA] flex items-center justify-center mb-3">
                    <Compass className="w-5 h-5" />
                  </div>
                  <h3 className="text-[14px] font-bold text-[#F8FAFC]">Entity 360° Inspector</h3>
                  <p className="text-[12.5px] text-[#7C8DA6] mt-1 leading-relaxed">
                    Click any node to inspect its full semantic profile, provenance, and relationships, or click an edge arrow to inspect evidence lineage.
                  </p>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* ================= TAB 3: CROSS-DOMAIN PATH FINDER ================= */}
      {tab === 'paths' && (
        <div className="space-y-4">
          <SectionCard
            title="Cross-Domain Relationship Path Finder"
            subtitle="Trace the shortest semantic chain between any two entities across institutions, locations, households, finance, interventions, indicators, evidence, and AI agents."
            icon={<RouteIcon className="w-4.5 h-4.5 text-[#A78BFA]" />}
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5">
                <label className="block text-[11.5px] font-semibold text-[#A5B4C9] mb-1">
                  Starting Entity
                </label>
                <select
                  value={pathStart}
                  onChange={(e) => setPathStart(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#2C364B] bg-[#11151E] text-[13px] font-medium text-[#F8FAFC]"
                >
                  {fullGraph.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      [{MODULE_MAP[n.moduleId].code}] {n.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-5">
                <label className="block text-[11.5px] font-semibold text-[#A5B4C9] mb-1">
                  Destination Entity
                </label>
                <select
                  value={pathEnd}
                  onChange={(e) => setPathEnd(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#2C364B] bg-[#11151E] text-[13px] font-medium text-[#F8FAFC]"
                >
                  {fullGraph.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      [{MODULE_MAP[n.moduleId].code}] {n.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11.5px] font-semibold text-[#A5B4C9] mb-1">
                  Max Hops
                </label>
                <select
                  value={maxHops}
                  onChange={(e) => setMaxHops(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#2C364B] bg-[#11151E] text-[13px] font-semibold text-[#F8FAFC]"
                >
                  {[2, 3, 4, 5, 6].map((h) => (
                    <option key={h} value={h}>{h} steps</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3.5">
              <span className="text-[11.5px] font-medium text-[#7C8DA6]">Presets:</span>
              {PRESET_PATHS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPathStart(p.start);
                    setPathEnd(p.end);
                  }}
                  className="px-2.5 py-1 rounded-[8px] border border-[#2C364B] bg-[#151A25] hover:bg-[#38BDF8]/18 hover:border-[#A78BFA]/50 text-[11.5px] font-semibold text-[#A78BFA] transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </SectionCard>

          {/* Visual Chain Output */}
          <SectionCard
            title={
              pathResult
                ? `Shortest Path Found (${pathResult.edges.length} step${pathResult.edges.length === 1 ? '' : 's'})`
                : 'No Path Within Hop Limit'
            }
            subtitle="Remember: logical contribution and observed association do NOT automatically prove causal attribution without independent evaluation evidence."
          >
            {pathResult ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 p-4 rounded-[12px] bg-[#161B26] border border-[#232B3B]">
                  {pathResult.nodeIds.map((nid, idx) => {
                    const node = fullGraph.nodes.find((n) => n.id === nid);
                    const edge = pathResult.edges[idx];
                    if (!node) return null;
                    const mod = MODULE_MAP[node.moduleId];
                    return (
                      <React.Fragment key={nid}>
                        <button
                          type="button"
                          onClick={() => jumpToNode(nid)}
                          className="inline-flex flex-col items-start px-3.5 py-2.5 rounded-[10px] bg-[#11151E] border border-[#323E56] hover:border-[#A78BFA] shadow-xs transition-colors"
                        >
                          <span className="text-[10px] font-bold" style={{ color: mod.color }}>
                            {mod.code}. {mod.shortName}
                          </span>
                          <span className="text-[12.5px] font-bold text-[#F8FAFC]">
                            {node.label}
                          </span>
                        </button>
                        {edge && (
                          <div className="inline-flex flex-col items-center px-1">
                            <span className="text-[9.5px] font-mono font-bold text-[#A78BFA]">
                              {edge.type}
                            </span>
                            <ArrowRight className="w-4 h-4 text-[#A78BFA]" />
                            <span className="text-[9px] text-[#7C8DA6]">
                              {edge.causalTier?.replace(/_/g, ' ') ?? 'STRUCTURAL'}
                            </span>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                <KnowledgeGraphCanvas
                  nodes={fullGraph.nodes}
                  edges={fullGraph.edges}
                  layout="pathway"
                  selectedNodeId={null}
                  selectedEdgeId={null}
                  highlightedPathNodeIds={pathNodeSet}
                  highlightedPathEdgeIds={pathEdgeSet}
                  heightClass="h-[440px]"
                  onSelectNode={(n) => n && jumpToNode(n.id)}
                  onSelectEdge={() => {}}
                />
              </div>
            ) : (
              <EmptyState
                title="No connected path found"
                description="Try increasing the maximum hops or checking whether the entities belong to an authorized partition for your current role."
              />
            )}
          </SectionCard>
        </div>
      )}

      {/* ================= TAB 4: ANALYTICS & KNOWLEDGE GAPS ================= */}
      {tab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Most Connected Hubs */}
            <SectionCard
              title="Most Connected Entities (Degree Centrality)"
              subtitle="Structural hubs anchoring cross-domain knowledge flow."
              className="xl:col-span-5"
            >
              <div className="space-y-2.5">
                {analytics.hubs.map(({ node, degree }) => {
                  const maxDeg = analytics.hubs[0]?.degree || 1;
                  const mod = MODULE_MAP[node.moduleId];
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => jumpToNode(node.id)}
                      className="w-full text-left group"
                    >
                      <div className="flex items-center justify-between text-[12px] mb-1">
                        <span className="font-semibold text-[#F8FAFC] group-hover:text-[#A78BFA] truncate">
                          {node.label}
                        </span>
                        <span className="font-mono font-bold tabular-nums text-[#A5B4C9] shrink-0">
                          {degree} links
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#1C2434] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(degree / maxDeg) * 100}%`,
                            backgroundColor: mod.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionCard>

            {/* Knowledge Gap Detection */}
            <SectionCard
              title="Knowledge Gap Detection"
              subtitle="Honest structural gaps identified across ontology, evidence, and policies."
              icon={<AlertTriangle className="w-4.5 h-4.5 text-[#FBBF24]" />}
              className="xl:col-span-7"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-[12px] bg-[#F5C451]/10 border border-[#F5C451]/35">
                  <div className="text-[12px] font-bold text-[#F5C451]">4 SRI Domains Unconfigured</div>
                  <p className="text-[11.5px] text-[#FCD34D] mt-1">
                    Domains 4, 5, 9, and 10 remain intentionally blank until the official Graduation Criteria instrument is imported.
                  </p>
                </div>
                <div className="p-3.5 rounded-[12px] bg-[#F5C451]/10 border border-[#F5C451]/35">
                  <div className="text-[12px] font-bold text-[#F5C451]">Revolving Loan Policy Unverified</div>
                  <p className="text-[11.5px] text-[#FCD34D] mt-1">
                    Differential repayment rule (IDP 25% / Host 50% of ETB 15,000) is flagged PENDING_POLICY_VERIFICATION.
                  </p>
                </div>
                <div className="p-3.5 rounded-[12px] bg-[#38BDF8]/12 border border-[#38BDF8]/35">
                  <div className="text-[12px] font-bold text-[#BAE6FD]">
                    {analytics.missingDenomCount} Indicators Missing Denominators
                  </div>
                  <p className="text-[11.5px] text-[#93C5FD] mt-1">
                    SHACL validation warns when percentage indicators lack explicit denominators in Annex V LogFrame.
                  </p>
                </div>
                <div className="p-3.5 rounded-[12px] bg-[#F87171]/12 border border-[#F87171]/35">
                  <div className="text-[12px] font-bold text-[#FCA5A5]">
                    {analytics.openReconCount} Open Reconciliation Items
                  </div>
                  <p className="text-[11.5px] text-[#FCA5A5] mt-1">
                    Cross-source discrepancies require human MEAL reconciliation before promoting values to VERIFIED.
                  </p>
                </div>
              </div>
              <div className="mt-3 p-3 rounded-[10px] bg-[#161B26] border border-[#232B3B] flex items-center justify-between text-[12px]">
                <span className="text-[#A5B4C9]">
                  Isolated entities in authorized graph:
                  <strong className="ml-1 font-mono text-[#F8FAFC]">{analytics.isolated.length}</strong>
                </span>
                <span className="text-[#A5B4C9]">
                  Component 2 3-year target:
                  <strong className="ml-1 text-[#F5C451]">Awaiting confirmation</strong>
                </span>
              </div>
            </SectionCard>
          </div>

          {/* 10x10 Cross-Domain Relationship Matrix */}
          <SectionCard
            title="Cross-Domain Relationship Matrix (Modules A–J)"
            subtitle="Symmetric edge counts connecting ontology domains. Click a module code to focus it."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-[11.5px] border-collapse">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-[#7C8DA6] font-semibold">Module</th>
                    {ONTOLOGY_MODULES.map((m) => (
                      <th key={m.id} className="p-2 text-center font-bold" style={{ color: m.color }}>
                        {m.code}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ONTOLOGY_MODULES.map((rowMod, i) => (
                    <tr key={rowMod.id} className="border-t border-[#1E2534]">
                      <td className="p-2 font-semibold text-[#F8FAFC] whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => isolateModule(rowMod.id)}
                          className="hover:text-[#A78BFA] hover:underline"
                        >
                          {rowMod.code}. {rowMod.shortName}
                        </button>
                      </td>
                      {analytics.matrix[i].map((count, j) => {
                        const alpha = count === 0 ? 0 : Math.min(0.85, 0.14 + count * 0.12);
                        return (
                          <td
                            key={j}
                            className="p-2 text-center font-mono tabular-nums"
                            style={{
                              backgroundColor: count > 0 ? `rgba(0, 87, 184, ${alpha})` : undefined,
                              color: alpha > 0.45 ? '#FFFFFF' : count > 0 ? '#0D2240' : '#B5C5D6',
                            }}
                          >
                            {count || '·'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* ================= TAB 5: EVIDENCE & PROVENANCE ================= */}
      {tab === 'provenance' && (
        <SectionCard
          title="Relationship Evidence & Data Provenance"
          subtitle="Every edge traces back to a source reference, validity period, verification tier, and access classification."
          action={
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  'mignote-ontology-provenance.csv',
                  ['Edge ID', 'Source', 'Relationship', 'Target', 'Status', 'Causal Tier', 'Valid From', 'Valid To', 'Source Ref', 'Access'],
                  provenanceRows.map((e) => [
                    e.id,
                    getNodeLabel(e.source),
                    e.type,
                    getNodeLabel(e.target),
                    e.verificationStatus,
                    e.causalTier ?? 'STRUCTURAL',
                    e.validFrom,
                    e.validTo,
                    e.sourceRef,
                    e.accessLevel,
                  ]),
                  {
                    title: 'Mignote AI Ontology Provenance Export',
                    component: componentFilter,
                    reportingPeriod: temporalPhase,
                    dataStatus: 'MIXED — CHECK VERIFICATION COLUMN',
                    responsibleOfficer: ROLE_META[role].short,
                    sourceRef: 'ONTOLOGY-v1.0',
                  }
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#2C364B] bg-[#11151E] hover:bg-[#161B26] text-[12px] font-semibold text-[#F8FAFC]"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          }
        >
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#7C8DA6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={provSearch}
                onChange={(e) => setProvSearch(e.target.value)}
                placeholder="Search source ref, entity, or relation..."
                className="w-full h-9 pl-8.5 pr-3 rounded-[9px] border border-[#2C364B] text-[12.5px]"
              />
            </div>
            <select
              value={provStatusFilter}
              onChange={(e) => setProvStatusFilter(e.target.value)}
              className="h-9 px-3 rounded-[9px] border border-[#2C364B] bg-[#11151E] text-[12px] font-semibold text-[#F8FAFC]"
            >
              <option value="ALL">All Verification Tiers</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="HISTORICAL">HISTORICAL</option>
              <option value="DEMO_DATA">DEMO_DATA</option>
              <option value="PROPOSED">PROPOSED</option>
              <option value="UNVERIFIED">UNVERIFIED</option>
            </select>
          </div>

          <div className="rounded-[12px] border border-[#232B3B] overflow-x-auto">
            <table className="w-full text-[12px] border-collapse">
              <thead className="bg-[#171D29] border-b border-[#232B3B] text-left text-[#A5B4C9]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Source → Relation → Target</th>
                  <th className="py-2.5 px-3 font-semibold">Verification</th>
                  <th className="py-2.5 px-3 font-semibold">Validity</th>
                  <th className="py-2.5 px-3 font-semibold">Source Ref</th>
                  <th className="py-2.5 px-3 font-semibold">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F8]">
                {provenanceRows.map((e) => (
                  <tr key={e.id} className="hover:bg-[#181E2B]">
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-[#F8FAFC]">{getNodeLabel(e.source)}</span>
                      <span className="mx-1.5 font-mono text-[10.5px] font-bold text-[#A78BFA]">
                        {e.type}
                      </span>
                      <span className="font-semibold text-[#F8FAFC]">{getNodeLabel(e.target)}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusLabel variant={verificationVariant(e.verificationStatus)}>
                        {e.verificationStatus}
                      </StatusLabel>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] tabular-nums text-[#7C8DA6] whitespace-nowrap">
                      {e.validFrom} → {e.validTo}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#A78BFA] whitespace-nowrap">
                      {e.sourceRef}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[10.5px] text-[#7C8DA6] whitespace-nowrap">
                      {e.accessLevel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {/* ================= TAB 6: SCHEMA MANAGER & STANDARDS ================= */}
      {tab === 'schema' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap gap-1 p-1 rounded-[10px] bg-[#1C2434] border border-[#2C364B]">
              {([
                { id: 'classes', label: 'Class Hierarchy' },
                { id: 'relations', label: 'Relationships' },
                { id: 'rdf', label: 'RDF / OWL 2' },
                { id: 'shacl', label: 'SHACL Rules' },
                { id: 'cypher', label: 'Neo4j Cypher' },
                { id: 'sparql', label: 'SPARQL' },
                { id: 'roadmap', label: 'Architecture Roadmap' },
              ] as const).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSchemaView(s.id)}
                  className={`px-3 py-1.5 rounded-[7px] text-[11.5px] font-semibold whitespace-nowrap ${
                    schemaView === s.id
                      ? 'bg-[#6D28D9] text-white shadow-xs'
                      : 'text-[#A5B4C9] hover:text-[#F8FAFC]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {schemaView === 'classes' && (
              <button
                type="button"
                onClick={() => setShowProposeClass(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[12px] font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Propose Class
              </button>
            )}
          </div>

          {schemaView === 'classes' && (
            <SectionCard
              title="Controlled Entity Class Hierarchy"
              subtitle="Schema changes are strictly versioned and enter as PROPOSED until approved by ontology governance."
            >
              <div className="overflow-x-auto rounded-[12px] border border-[#232B3B]">
                <table className="w-full text-[12px] border-collapse">
                  <thead className="bg-[#171D29] border-b border-[#232B3B] text-left text-[#A5B4C9]">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Class</th>
                      <th className="py-2.5 px-3 font-semibold">Parent / Standard</th>
                      <th className="py-2.5 px-3 font-semibold">Module</th>
                      <th className="py-2.5 px-3 font-semibold">Key Attributes</th>
                      <th className="py-2.5 px-3 font-semibold">Access</th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F8]">
                    {schemaClasses.map((cls) => (
                      <tr key={cls.id} className="hover:bg-[#181E2B] align-top">
                        <td className="py-3 px-3">
                          <div className="font-bold text-[#F8FAFC]">{cls.name}</div>
                          <div className="text-[11px] text-[#7C8DA6] mt-0.5 max-w-[240px]">{cls.definition}</div>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-[#A5B4C9]">
                          <div>{cls.parentClass}</div>
                          <div className="text-[#A78BFA]">{cls.standardMapping}</div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[#A5B4C9]">
                          {MODULE_MAP[cls.moduleId].code}. {MODULE_MAP[cls.moduleId].shortName}
                        </td>
                        <td className="py-3 px-3 font-mono text-[10.5px] text-[#A5B4C9]">
                          {cls.attributes.join(', ')}
                        </td>
                        <td className="py-3 px-3 font-mono text-[10.5px] text-[#7C8DA6]">
                          {cls.accessLevel}
                        </td>
                        <td className="py-3 px-3">
                          <StatusLabel variant={cls.status === 'APPROVED' ? 'green' : 'amber'}>
                            {cls.status}
                          </StatusLabel>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          )}

          {schemaView === 'relations' && (
            <SectionCard title="Controlled Relationship Catalogue" subtitle="Directional semantic predicates with cardinality and access classifications.">
              <div className="overflow-x-auto rounded-[12px] border border-[#232B3B]">
                <table className="w-full text-[12px] border-collapse">
                  <thead className="bg-[#171D29] border-b border-[#232B3B] text-left text-[#A5B4C9]">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Relationship</th>
                      <th className="py-2.5 px-3 font-semibold">Domain → Range</th>
                      <th className="py-2.5 px-3 font-semibold">Cardinality</th>
                      <th className="py-2.5 px-3 font-semibold">Meaning</th>
                      <th className="py-2.5 px-3 font-semibold">Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F8]">
                    {schemaRelations.map((r) => (
                      <tr key={r.id} className="hover:bg-[#181E2B]">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#A78BFA]">{r.type}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#F8FAFC]">
                          {r.domain} → {r.range}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#7C8DA6]">{r.cardinality}</td>
                        <td className="py-2.5 px-3 text-[#A5B4C9]">{r.description}</td>
                        <td className="py-2.5 px-3 font-mono text-[10.5px] text-[#7C8DA6]">{r.accessLevel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          )}

          {(schemaView === 'rdf' || schemaView === 'shacl' || schemaView === 'cypher' || schemaView === 'sparql') && (
            <SectionCard
              title={
                schemaView === 'rdf'
                  ? 'OWL 2 / RDF Turtle Ontology Definitions'
                  : schemaView === 'shacl'
                    ? 'SHACL Data Validation Shapes'
                    : schemaView === 'cypher'
                      ? 'Neo4j 5 Property Graph Schema & Cypher Queries (Recommended Primary Store)'
                      : 'SPARQL Semantic Queries (via n10s / RDF Export)'
              }
              subtitle="Primary architecture recommendation: Neo4j 5 for operational GraphRAG & traversal, paired with RDF/SHACL/PROV-O export for semantic interoperability."
              action={
                <button
                  type="button"
                  onClick={() => {
                    const text =
                      schemaView === 'rdf'
                        ? STANDARDS_ARTIFACTS.rdfTurtle
                        : schemaView === 'shacl'
                          ? STANDARDS_ARTIFACTS.shaclShapes
                          : schemaView === 'cypher'
                            ? STANDARDS_ARTIFACTS.neo4jCypher
                            : STANDARDS_ARTIFACTS.sparqlQueries;
                    handleCopy(schemaView, text);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#2C364B] bg-[#11151E] hover:bg-[#161B26] text-[12px] font-semibold text-[#F8FAFC]"
                >
                  {copiedKey === schemaView ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === schemaView ? 'Copied' : 'Copy'}
                </button>
              }
            >
              <pre className="p-4 rounded-[12px] bg-[#1F2737] text-[#E2EBF6] text-[12px] leading-relaxed font-mono overflow-x-auto max-h-[500px]">
                {schemaView === 'rdf'
                  ? STANDARDS_ARTIFACTS.rdfTurtle
                  : schemaView === 'shacl'
                    ? STANDARDS_ARTIFACTS.shaclShapes
                    : schemaView === 'cypher'
                      ? STANDARDS_ARTIFACTS.neo4jCypher
                      : STANDARDS_ARTIFACTS.sparqlQueries}
              </pre>
            </SectionCard>
          )}

          {schemaView === 'roadmap' && (
            <SectionCard
              title="16-Week Integration & Governance Roadmap"
              subtitle="Recommended single primary operational graph (Neo4j 5) with W3C RDF/SHACL/PROV-O interoperability."
              icon={<FileText className="w-4.5 h-4.5 text-[#A78BFA]" />}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {STANDARDS_ARTIFACTS.implementationRoadmap.map((step) => (
                  <div key={step.phase} className="p-4 rounded-[12px] bg-[#161B26] border border-[#232B3B]">
                    <div className="text-[11px] font-mono font-bold text-[#A78BFA] mb-1">
                      {step.phase}
                    </div>
                    <h3 className="text-[14px] font-bold text-[#F8FAFC]">{step.title}</h3>
                    <p className="text-[12.5px] text-[#A5B4C9] mt-1.5 leading-relaxed">{step.scope}</p>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>
      )}

      {/* ================= TAB 7: AI ONTOLOGY ASSISTANT ================= */}
      {tab === 'assistant' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <SectionCard
            title="AI Ontology Assistant"
            subtitle="Grounded strictly in the authorized Mignote AI knowledge graph. Every response lists entities, relationships, source refs, period, and limitations."
            icon={<Bot className="w-4.5 h-4.5 text-[#A78BFA]" />}
            className="xl:col-span-8 flex flex-col min-h-[540px]"
          >
            <div className="flex-1 space-y-4 overflow-y-auto max-h-[460px] pr-1 mb-4">
              {messages.length === 0 && (
                <div className="p-6 rounded-[12px] bg-[#161B26] border border-dashed border-[#323E56] text-center">
                  <Sparkles className="w-6 h-6 text-[#A78BFA] mx-auto mb-2" />
                  <h3 className="text-[14px] font-bold text-[#F8FAFC]">
                    Ask anything about how Mignote AI is connected
                  </h3>
                  <p className="text-[12.5px] text-[#7C8DA6] mt-1 max-w-md mx-auto">
                    Responses strictly separate Historical (2024–2026) and New Programme (2026–2029) facts and never reveal restricted Protection Vault records.
                  </p>
                </div>
              )}

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-[14px] px-4 py-3 text-[13px] ${
                      m.role === 'user'
                        ? 'bg-[#6D28D9] text-white'
                        : m.error
                          ? 'bg-[#F87171]/12 border border-[#F87171]/35 text-[#FCA5A5]'
                          : 'bg-[#151A25] border border-[#232B3B] text-[#F8FAFC]'
                    }`}
                  >
                    <p className="leading-relaxed">{m.text}</p>
                    {m.structured && (
                      <div className="mt-3 pt-3 border-t border-[#232B3B] space-y-2.5 text-[11.5px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusLabel variant={verificationVariant(m.structured.evidence_status)}>
                            {m.structured.evidence_status}
                          </StatusLabel>
                          <span className="font-mono text-[#7C8DA6]">
                            {m.structured.reporting_period}
                          </span>
                          <span className="text-[#7C8DA6]">
                            · Confidence {Math.round(m.structured.confidence * 100)}%
                          </span>
                        </div>

                        {m.structured.relevant_entities.length > 0 && (
                          <div>
                            <div className="font-bold text-[#F8FAFC] mb-1">Relevant Entities (click to inspect)</div>
                            <div className="flex flex-wrap gap-1.5">
                              {m.structured.relevant_entities.map((ent) => (
                                <button
                                  key={ent.id}
                                  type="button"
                                  onClick={() => jumpToNode(ent.id)}
                                  className="px-2 py-0.5 rounded-[7px] bg-[#11151E] border border-[#38BDF8]/35 text-[#A78BFA] font-semibold hover:bg-[#38BDF8]/18"
                                >
                                  {ent.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {m.structured.relevant_relationships.length > 0 && (
                          <div>
                            <div className="font-bold text-[#F8FAFC] mb-1">Relationships Traced</div>
                            <ul className="space-y-1 text-[#A5B4C9]">
                              {m.structured.relevant_relationships.map((rel, i) => (
                                <li key={i} className="font-mono text-[11px]">
                                  {rel.source} <strong>{rel.relation}</strong> → {rel.target}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {m.structured.source_references.length > 0 && (
                          <div className="text-[#7C8DA6]">
                            <strong className="text-[#F8FAFC]">Sources:</strong>{' '}
                            <span className="font-mono">{m.structured.source_references.join(', ')}</span>
                          </div>
                        )}

                        {m.structured.limitations.length > 0 && (
                          <div className="p-2.5 rounded-[8px] bg-[#F5C451]/10 border border-[#F5C451]/35 text-[#FDE68A] flex items-start gap-1.5">
                            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{m.structured.limitations.join(' · ')}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {assistantLoading && (
                <div className="flex items-center gap-2 text-[12.5px] text-[#7C8DA6] px-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#A78BFA]" />
                  <span>Querying authorized knowledge graph...</span>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askOntologyAssistant(assistantInput);
              }}
              className="flex items-center gap-2 pt-3 border-t border-[#232B3B]"
            >
              <input
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                placeholder="Ask about entities, relationships, evidence gaps, or AI approvals..."
                className="flex-1 h-10 px-3.5 rounded-[10px] border border-[#2C364B] text-[13px] text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/20"
              />
              <button
                type="submit"
                disabled={assistantLoading || !assistantInput.trim()}
                className="h-10 px-4 rounded-[10px] bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[13px] font-semibold disabled:opacity-45 whitespace-nowrap"
              >
                Ask
              </button>
            </form>
          </SectionCard>

          <SectionCard
            title="Suggested Questions"
            subtitle="One-click prompts grounded in your current role scope."
            className="xl:col-span-4"
          >
            <div className="space-y-2">
              {PRESET_AI_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={assistantLoading}
                  onClick={() => askOntologyAssistant(q)}
                  className="w-full text-left p-3 rounded-[10px] border border-[#232B3B] bg-[#151A25] hover:bg-[#38BDF8]/18 hover:border-[#A78BFA]/50 text-[12.5px] font-medium text-[#F8FAFC] transition-colors disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-[#1E2534] flex items-center gap-2 text-[11.5px] text-[#7C8DA6]">
              <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
              <span>Caller role: <strong className="text-[#F8FAFC]">{ROLE_META[role].short}</strong></span>
            </div>
          </SectionCard>
        </div>
      )}

      {/* Propose New Schema Class Modal */}
      {showProposeClass && (
        <ModalShell
          title="Propose New Ontology Class"
          subtitle="Controlled Schema Governance · Saved as PROPOSED"
          onClose={() => setShowProposeClass(false)}
        >
          <form onSubmit={handleProposeClass} className="space-y-3.5">
            <div>
              <label className="block text-[12px] font-semibold text-[#F8FAFC] mb-1">
                Class Name (PascalCase)
              </label>
              <input
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="e.g., MarketLinkageAgreement"
                className="w-full h-10 px-3 rounded-[10px] border border-[#2C364B] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#F8FAFC] mb-1">
                Ontology Module
              </label>
              <select
                value={newClassMod}
                onChange={(e) => setNewClassMod(e.target.value as OntologyModuleId)}
                className="w-full h-10 px-3 rounded-[10px] border border-[#2C364B] bg-[#11151E] text-[13px]"
              >
                {ONTOLOGY_MODULES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code}. {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#F8FAFC] mb-1">
                Formal Definition
              </label>
              <textarea
                required
                rows={3}
                value={newClassDef}
                onChange={(e) => setNewClassDef(e.target.value)}
                placeholder="Define the semantic meaning, constraints, and intended evidence..."
                className="w-full px-3 py-2 rounded-[10px] border border-[#2C364B] text-[13px]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowProposeClass(false)}
                className="px-3.5 py-2 rounded-[9px] border border-[#2C364B] text-[12px] font-semibold text-[#A5B4C9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[9px] bg-[#6D28D9] text-white text-[12px] font-semibold"
              >
                Submit Proposal
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
