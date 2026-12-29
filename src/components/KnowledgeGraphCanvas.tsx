import React, { useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  FileImage,
  FileCode2,
  RotateCcw,
} from 'lucide-react';
import {
  MODULE_MAP,
  OntologyEdge,
  OntologyModuleId,
  OntologyNode,
} from '../data/ontologyData';
import { exportToJson } from '../utils/exportUtils';

export type GraphLayoutMode = 'clustered' | 'pathway' | 'radial';

interface KnowledgeGraphCanvasProps {
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  layout: GraphLayoutMode;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  highlightedPathNodeIds?: Set<string>;
  highlightedPathEdgeIds?: Set<string>;
  searchQuery?: string;
  edgeTypeFilter?: string;
  heightClass?: string;
  onSelectNode: (node: OntologyNode | null) => void;
  onDoubleClickNode?: (node: OntologyNode) => void;
  onSelectEdge: (edge: OntologyEdge | null) => void;
}

const WORLD_W = 1120;
const WORLD_H = 680;

// Cluster centers for the 10 modules (balanced airy composition)
const CLUSTER_CENTERS: Record<OntologyModuleId, { x: number; y: number }> = {
  MOD_A: { x: 185, y: 145 }, // Institutions
  MOD_B: { x: 185, y: 365 }, // Geography
  MOD_I: { x: 195, y: 555 }, // Budgets
  MOD_C: { x: 430, y: 245 }, // Households
  MOD_E: { x: 455, y: 495 }, // WEEG Finance
  MOD_D: { x: 645, y: 265 }, // Livelihoods
  MOD_G: { x: 640, y: 535 }, // Edu & Health
  MOD_F: { x: 560, y: 95 },  // Protection (visually separated at top!)
  MOD_H: { x: 895, y: 255 }, // MEL & Evidence
  MOD_J: { x: 885, y: 505 }, // AI Agents
};

const PATHWAY_COLUMNS: Record<OntologyModuleId, number> = {
  MOD_A: 0,
  MOD_I: 0,
  MOD_B: 1,
  MOD_C: 2,
  MOD_F: 2,
  MOD_D: 3,
  MOD_E: 3,
  MOD_G: 3,
  MOD_H: 4,
  MOD_J: 5,
};

function computeLayoutPositions(
  nodes: OntologyNode[],
  edges: OntologyEdge[],
  layout: GraphLayoutMode,
  selectedNodeId: string | null
): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number }> = {};

  if (layout === 'radial' && selectedNodeId && nodes.some((n) => n.id === selectedNodeId)) {
    const cx = WORLD_W / 2;
    const cy = WORLD_H / 2;
    pos[selectedNodeId] = { x: cx, y: cy };

    const adj = new Map<string, Set<string>>();
    edges.forEach((e) => {
      if (!adj.has(e.source)) adj.set(e.source, new Set());
      if (!adj.has(e.target)) adj.set(e.target, new Set());
      adj.get(e.source)!.add(e.target);
      adj.get(e.target)!.add(e.source);
    });

    const dist = new Map<string, number>([[selectedNodeId, 0]]);
    const queue = [selectedNodeId];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const d = dist.get(curr)!;
      for (const next of adj.get(curr) ?? []) {
        if (!dist.has(next)) {
          dist.set(next, d + 1);
          queue.push(next);
        }
      }
    }

    const rings = new Map<number, OntologyNode[]>();
    nodes.forEach((n) => {
      if (n.id === selectedNodeId) return;
      const d = Math.min(3, dist.get(n.id) ?? 3);
      if (!rings.has(d)) rings.set(d, []);
      rings.get(d)!.push(n);
    });

    rings.forEach((ringNodes, ringIdx) => {
      const rX = ringIdx === 1 ? 200 : ringIdx === 2 ? 360 : 490;
      const rY = ringIdx === 1 ? 145 : ringIdx === 2 ? 235 : 295;
      ringNodes.forEach((n, idx) => {
        const angle = (idx / ringNodes.length) * Math.PI * 2 - Math.PI / 2;
        pos[n.id] = {
          x: cx + Math.cos(angle) * rX,
          y: cy + Math.sin(angle) * rY,
        };
      });
    });
    return pos;
  }

  if (layout === 'pathway') {
    const colGroups = new Map<number, OntologyNode[]>();
    nodes.forEach((n) => {
      const col = PATHWAY_COLUMNS[n.moduleId] ?? 2;
      if (!colGroups.has(col)) colGroups.set(col, []);
      colGroups.get(col)!.push(n);
    });

    const totalCols = 6;
    colGroups.forEach((colNodes, col) => {
      const x = 95 + (col / (totalCols - 1)) * (WORLD_W - 190);
      const count = colNodes.length;
      colNodes.forEach((n, idx) => {
        const step = count <= 1 ? 0 : (WORLD_H - 130) / (count - 1);
        const y = count <= 1 ? WORLD_H / 2 : 65 + idx * step;
        pos[n.id] = { x, y };
      });
    });
    return pos;
  }

  // Clustered ecosystem layout
  const byModule = new Map<OntologyModuleId, OntologyNode[]>();
  nodes.forEach((n) => {
    if (!byModule.has(n.moduleId)) byModule.set(n.moduleId, []);
    byModule.get(n.moduleId)!.push(n);
  });

  byModule.forEach((modNodes, modId) => {
    const center = CLUSTER_CENTERS[modId];
    if (modNodes.length === 1) {
      pos[modNodes[0].id] = { x: center.x, y: center.y };
      return;
    }
    const radius = Math.min(108, 42 + modNodes.length * 10);
    modNodes.forEach((n, idx) => {
      const angle = (idx / modNodes.length) * Math.PI * 2 - Math.PI / 2;
      const rx = modNodes.length > 6 ? radius * 1.15 : radius;
      const ry = modNodes.length > 6 ? radius * 0.78 : radius * 0.82;
      pos[n.id] = {
        x: Math.max(60, Math.min(WORLD_W - 60, center.x + Math.cos(angle) * rx)),
        y: Math.max(55, Math.min(WORLD_H - 55, center.y + Math.sin(angle) * ry)),
      };
    });
  });

  return pos;
}

function renderNodeShape(
  node: OntologyNode,
  color: string,
  fill: string,
  isSelected: boolean,
  isMatch: boolean
) {
  const strokeColor = isSelected ? '#E4D7FF' : isMatch ? '#F5C451' : color;
  const strokeWidth = isSelected ? 3 : isMatch ? 2.6 : 1.7;

  switch (node.shape) {
    case 'institution':
      return <rect x={-18} y={-14} width={36} height={28} rx={6} fill={fill} stroke={strokeColor} strokeWidth={strokeWidth} />;
    case 'location':
      return <rect x={-14} y={-14} width={28} height={28} rx={3} fill={fill} stroke={strokeColor} strokeWidth={strokeWidth} transform="rotate(45)" />;
    case 'person':
      return <circle r={16} fill={fill} stroke={strokeColor} strokeWidth={strokeWidth} />;
    case 'intervention':
      return <rect x={-21} y={-13} width={42} height={26} rx={13} fill={fill} stroke={strokeColor} strokeWidth={strokeWidth} />;
    case 'finance':
      return (
        <polygon
          points="-13,-15 13,-15 19,-6 19,6 13,15 -13,15 -19,6 -19,-6"
          fill={fill}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    case 'protection':
      return (
        <path
          d="M 0 -17 L 15 -10 L 13 6 C 11 13 5 17 0 19 C -5 17 -11 13 -13 6 L -15 -10 Z"
          fill={fill}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    case 'agent':
      return (
        <polygon
          points="0,-17 16,-8 16,8 0,17 -16,8 -16,-8"
          fill={fill}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    case 'indicator':
      return (
        <polygon
          points="0,-18 19,0 0,18 -19,0"
          fill={fill}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    case 'evidence':
      return (
        <path
          d="M -14 -16 H 8 L 14 -10 V 16 H -14 Z"
          fill={fill}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
    default:
      return <circle r={15} fill={fill} stroke={strokeColor} strokeWidth={strokeWidth} />;
  }
}

export const KnowledgeGraphCanvas: React.FC<KnowledgeGraphCanvasProps> = ({
  nodes,
  edges,
  layout,
  selectedNodeId,
  selectedEdgeId,
  highlightedPathNodeIds,
  highlightedPathEdgeIds,
  searchQuery = '',
  edgeTypeFilter = 'ALL',
  heightClass = 'h-[560px]',
  onSelectNode,
  onDoubleClickNode,
  onSelectEdge,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draggedOffsets, setDraggedOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingNode, setDraggingNode] = useState<{ id: string; startX: number; startY: number } | null>(null);
  const [panning, setPanning] = useState<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [hoveredNode, setHoveredNode] = useState<OntologyNode | null>(null);

  const basePositions = useMemo(
    () => computeLayoutPositions(nodes, edges, layout, selectedNodeId),
    [nodes, edges, layout, selectedNodeId]
  );

  const getPos = (id: string) => {
    const base = basePositions[id] ?? { x: WORLD_W / 2, y: WORLD_H / 2 };
    const off = draggedOffsets[id];
    return off ? { x: base.x + off.x, y: base.y + off.y } : base;
  };

  const q = searchQuery.trim().toLowerCase();
  const hasPathHighlight = Boolean(highlightedPathNodeIds && highlightedPathNodeIds.size > 0);
  const visibleEdges = useMemo(
    () =>
      edges.filter((e) => (edgeTypeFilter === 'ALL' ? true : e.type === edgeTypeFilter)),
    [edges, edgeTypeFilter]
  );

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDraggedOffsets({});
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    setZoom((z) => Math.max(0.45, Math.min(2.6, Number((z * factor).toFixed(2)))));
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingNode) {
      const dx = (e.clientX - draggingNode.startX) / zoom;
      const dy = (e.clientY - draggingNode.startY) / zoom;
      setDraggedOffsets((prev) => ({
        ...prev,
        [draggingNode.id]: {
          x: (prev[draggingNode.id]?.x ?? 0) + dx,
          y: (prev[draggingNode.id]?.y ?? 0) + dy,
        },
      }));
      setDraggingNode({ id: draggingNode.id, startX: e.clientX, startY: e.clientY });
      return;
    }
    if (panning) {
      setPan({
        x: panning.origX + (e.clientX - panning.startX),
        y: panning.origY + (e.clientY - panning.startY),
      });
    }
  };

  const handlePointerUp = () => {
    setDraggingNode(null);
    setPanning(null);
  };

  const exportSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgRef.current);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mignote-knowledge-graph-${layout}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPng = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgRef.current);
    const img = new Image();
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = WORLD_W * 1.5;
      canvas.height = WORLD_H * 1.5;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0D1119';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `mignote-knowledge-graph-${layout}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const exportGraphJson = () => {
    exportToJson(`mignote-knowledge-graph-${layout}.json`, {
      '@context': 'https://mignote.org/ontology/context.jsonld',
      exportedAt: new Date().toISOString(),
      layout,
      nodeCount: nodes.length,
      edgeCount: visibleEdges.length,
      nodes,
      edges: visibleEdges,
    });
  };

  // Compute unique module cluster halos in clustered layout
  const clusterHalos = useMemo(() => {
    if (layout !== 'clustered') return [];
    const modsPresent = new Set(nodes.map((n) => n.moduleId));
    return Array.from(modsPresent).map((modId) => ({
      mod: MODULE_MAP[modId],
      center: CLUSTER_CENTERS[modId],
      count: nodes.filter((n) => n.moduleId === modId).length,
    }));
  }, [layout, nodes]);

  return (
    <div className="relative rounded-[14px] border border-[#232B3B] bg-[#0D1119] overflow-hidden">
      {/* Subtle Top-Right Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-[#161B26]/92 backdrop-blur-sm border border-[#2C364B] rounded-[10px] p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.6, Number((z * 1.18).toFixed(2))))}
          title="Zoom in"
          className="p-1.5 rounded-[7px] text-[#A5B4C9] hover:bg-[#1F2737] hover:text-[#F8FAFC]"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <span className="text-[10.5px] font-mono tabular-nums text-[#7C8DA6] px-1">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.45, Number((z * 0.85).toFixed(2))))}
          title="Zoom out"
          className="p-1.5 rounded-[7px] text-[#A5B4C9] hover:bg-[#1F2737] hover:text-[#F8FAFC]"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={resetView}
          title="Reset view"
          className="p-1.5 rounded-[7px] text-[#A5B4C9] hover:bg-[#1F2737] hover:text-[#F8FAFC]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <div className="w-px h-4 bg-[#232B3B] mx-0.5" />
        <button
          type="button"
          onClick={exportSvg}
          title="Export SVG"
          className="p-1.5 rounded-[7px] text-[#A5B4C9] hover:bg-[#1F2737] hover:text-[#E4D7FF]"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={exportPng}
          title="Export PNG"
          className="p-1.5 rounded-[7px] text-[#A5B4C9] hover:bg-[#1F2737] hover:text-[#E4D7FF]"
        >
          <FileImage className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={exportGraphJson}
          title="Export JSON-LD Graph Data"
          className="p-1.5 rounded-[7px] text-[#A5B4C9] hover:bg-[#1F2737] hover:text-[#E4D7FF]"
        >
          <FileCode2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Interactive Hint Pill */}
      <div className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-2 px-2.5 py-1 rounded-[8px] bg-[#161B26]/90 backdrop-blur-sm border border-[#232B3B] text-[10.5px] font-medium text-[#7C8DA6]">
        <Download className="w-3 h-3 text-[#A78BFA]" />
        <span>Drag nodes or pan · Scroll to zoom · Double-click to focus</span>
      </div>

      {/* Hover Tooltip */}
      {hoveredNode && (
        <div className="pointer-events-none absolute top-3 left-3 z-20 max-w-[260px] bg-[#161B26]/95 backdrop-blur-md border border-[#2C364B] rounded-[12px] p-3 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#7C8DA6]">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: MODULE_MAP[hoveredNode.moduleId].color }}
            />
            <span>{MODULE_MAP[hoveredNode.moduleId].shortName}</span>
            <span>·</span>
            <span className="font-mono">{hoveredNode.verificationStatus}</span>
          </div>
          <div className="text-[12.5px] font-bold text-[#F8FAFC] mt-0.5 leading-snug">
            {hoveredNode.label}
          </div>
          <p className="text-[11px] text-[#A5B4C9] mt-1 leading-snug line-clamp-3">
            {hoveredNode.description}
          </p>
        </div>
      )}

      {/* Main SVG Graph */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
        className={`w-full ${heightClass} select-none ${panning ? 'cursor-grabbing' : 'cursor-grab'}`}
        onWheel={handleWheel}
        onPointerDown={(e) => {
          if (e.target === svgRef.current || (e.target as Element).getAttribute('data-bg') === 'true') {
            onSelectNode(null);
            onSelectEdge(null);
            setPanning({ startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y });
          }
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <defs>
          <pattern id="kgDotGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#1F2838" />
          </pattern>
          <marker
            id="arrowDefault"
            viewBox="0 0 10 10"
            refX="24"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#475569" />
          </marker>
          <marker
            id="arrowHighlight"
            viewBox="0 0 10 10"
            refX="23"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#A78BFA" />
          </marker>
        </defs>

        <rect width={WORLD_W} height={WORLD_H} fill="url(#kgDotGrid)" data-bg="true" />

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Pathway Column Headers */}
          {layout === 'pathway' && (
            <g className="pointer-events-none">
              {[
                { col: 0, label: 'Institutions & Budgets' },
                { col: 1, label: 'Geography' },
                { col: 2, label: 'Households & Vault' },
                { col: 3, label: 'Interventions' },
                { col: 4, label: 'MEL & Evidence' },
                { col: 5, label: 'AI & Approvals' },
              ].map((item) => {
                const x = 95 + (item.col / 5) * (WORLD_W - 190);
                return (
                  <g key={item.col}>
                    <line x1={x} y1={32} x2={x} y2={WORLD_H - 22} stroke="#1E2534" strokeDasharray="4 4" />
                    <text
                      x={x}
                      y={22}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Clustered Domain Halos */}
          {clusterHalos.map(({ mod, center, count }) => (
            <g key={mod.id} className="pointer-events-none">
              <ellipse
                cx={center.x}
                cy={center.y}
                rx={count > 6 ? 132 : count > 2 ? 105 : 80}
                ry={count > 6 ? 96 : count > 2 ? 82 : 62}
                fill={mod.bgTint}
                fillOpacity={0.55}
                stroke={mod.borderTint}
                strokeWidth="1.2"
                strokeDasharray={mod.restricted ? '5 4' : undefined}
              />
              <text
                x={center.x}
                y={center.y - (count > 6 ? 104 : count > 2 ? 88 : 68)}
                textAnchor="middle"
                fill={mod.color}
                fontSize="10"
                fontWeight="700"
              >
                {mod.code}. {mod.shortName}
              </text>
            </g>
          ))}

          {/* Edges */}
          <g>
            {visibleEdges.map((edge) => {
              const p1 = getPos(edge.source);
              const p2 = getPos(edge.target);
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const mx = (p1.x + p2.x) / 2 - dy * 0.08;
              const my = (p1.y + p2.y) / 2 + dx * 0.08;
              const isEdgeSelected = selectedEdgeId === edge.id;
              const isConnectedToSelected =
                selectedNodeId === edge.source || selectedNodeId === edge.target;
              const isOnPath = Boolean(highlightedPathEdgeIds?.has(edge.id));
              const dim = hasPathHighlight
                ? !isOnPath
                : selectedNodeId
                  ? !isConnectedToSelected && !isEdgeSelected
                  : false;

              const stroke = isOnPath || isEdgeSelected
                ? '#A78BFA'
                : isConnectedToSelected
                  ? '#F5C451'
                  : edge.verificationStatus === 'UNVERIFIED' || edge.verificationStatus === 'PROPOSED'
                    ? '#F59E0B'
                    : '#334155';

              return (
                <g
                  key={edge.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEdge(edge);
                  }}
                  className="cursor-pointer"
                  opacity={dim ? 0.16 : 1}
                >
                  <path
                    d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={12}
                  />
                  <path
                    d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isOnPath || isEdgeSelected ? 2.8 : isConnectedToSelected ? 2.2 : 1.3}
                    strokeDasharray={
                      edge.verificationStatus === 'PROPOSED' || edge.verificationStatus === 'UNVERIFIED'
                        ? '5 4'
                        : undefined
                    }
                    markerEnd={isOnPath || isEdgeSelected ? 'url(#arrowHighlight)' : 'url(#arrowDefault)'}
                  />
                  {(isOnPath || isEdgeSelected || (isConnectedToSelected && zoom >= 0.85)) && (
                    <g transform={`translate(${mx}, ${my})`}>
                      <rect
                        x={-edge.type.length * 2.5 - 5}
                        y={-8}
                        width={edge.type.length * 5 + 10}
                        height={15}
                        rx={5}
                        fill="#161B26"
                        stroke={stroke}
                        strokeWidth={0.8}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#E2E8F0"
                        fontSize="7.2"
                        fontWeight="700"
                      >
                        {edge.type}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {/* Nodes */}
          <g>
            {nodes.map((node) => {
              const p = getPos(node.id);
              const mod = MODULE_MAP[node.moduleId];
              const isSelected = selectedNodeId === node.id;
              const isOnPath = Boolean(highlightedPathNodeIds?.has(node.id));
              const isMatch =
                q.length >= 2 &&
                (node.label.toLowerCase().includes(q) ||
                  node.id.toLowerCase().includes(q) ||
                  node.entityClass.toLowerCase().includes(q));
              const isNeighbor =
                selectedNodeId !== null &&
                visibleEdges.some(
                  (e) =>
                    (e.source === selectedNodeId && e.target === node.id) ||
                    (e.target === selectedNodeId && e.source === node.id)
                );

              const dim = hasPathHighlight
                ? !isOnPath
                : q.length >= 2
                  ? !isMatch
                  : selectedNodeId
                    ? !isSelected && !isNeighbor
                    : false;

              const shortLabel =
                node.label.length > 22 ? node.label.slice(0, 21) + '…' : node.label;

              return (
                <g
                  key={node.id}
                  transform={`translate(${p.x}, ${p.y})`}
                  opacity={dim ? 0.24 : 1}
                  className="cursor-pointer transition-opacity duration-150"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingNode({ id: node.id, startX: e.clientX, startY: e.clientY });
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectNode(node);
                    onSelectEdge(null);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onDoubleClickNode?.(node);
                  }}
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  {(isSelected || isOnPath) && (
                    <circle
                      r={24}
                      fill="none"
                      stroke={isOnPath ? '#A78BFA' : '#F5C451'}
                      strokeWidth={2}
                      opacity={0.55}
                    />
                  )}
                  {renderNodeShape(node, mod.color, mod.bgTint, isSelected || isOnPath, isMatch)}
                  <text
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={mod.color}
                    fontSize="8.5"
                    fontWeight="800"
                    className="pointer-events-none"
                  >
                    {mod.code}
                  </text>
                  <g transform="translate(0, 27)">
                    <rect
                      x={-shortLabel.length * 2.8 - 5}
                      y={-7}
                      width={shortLabel.length * 5.6 + 10}
                      height={14}
                      rx={4}
                      fill="#0D1119"
                      fillOpacity={0.92}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#F1F5F9"
                      fontSize="9"
                      fontWeight={isSelected || isOnPath ? '800' : '600'}
                      className="pointer-events-none"
                    >
                      {shortLabel}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </g>
      </svg>
    </div>
  );
};
