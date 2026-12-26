import React, { useMemo, useState } from 'react';
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts';
import {
  Home,
  Users,
  Coins,
  Plus,
  TrendingUp,
  Target,
  AlertCircle,
  Sparkles,
  MapPin,
  BookOpen,
  ArrowRight,
  Info,
  CheckSquare,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  UserPlus,
  Network,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMignote } from '../context/MignoteContext';
import {
  ADDIS_SUBCITIES,
  DEBRE_BIRHAN_KEBELES,
  HISTORICAL_REFERENCE,
  NEW_PROGRAMME_CONFIG,
} from '../data/seedData';
import { t } from '../i18n/translations';
import { ModalShell, StatusLabel } from '../components/SharedUI';
import { formatETB, smallCellSuppress } from '../utils/exportUtils';
import { ApprovalRequest, CohortId } from '../types/mignote';

const AGENT_DIRECTORY: Array<{
  id: 'AGENT_1' | 'AGENT_2' | 'AGENT_3' | 'AGENT_4' | 'AGENT_5';
  name: string;
  route: string;
}> = [
  { id: 'AGENT_1', name: 'Eligibility Agent', route: '/intake' },
  { id: 'AGENT_2', name: 'Livelihood Agent', route: '/roadmaps' },
  { id: 'AGENT_3', name: 'Finance Agent', route: '/finance' },
  { id: 'AGENT_4', name: 'Protection Agent', route: '/safeguarding' },
  { id: 'AGENT_5', name: 'MEL Auditor', route: '/reports' },
];

const REGION_PATHS = [
  {
    key: 'north',
    path: 'M 72 32 C 88 18, 128 16, 152 24 C 176 32, 198 30, 206 50 C 214 68, 200 84, 184 94 C 166 104, 134 100, 114 96 C 92 92, 68 88, 60 72 C 52 56, 56 44, 72 32 Z',
    fill: '#FBD2AC',
    activeFill: '#F5B173',
    labelX: 132,
    labelY: 64,
  },
  {
    key: 'west',
    path: 'M 54 78 C 72 86, 98 94, 118 98 C 122 118, 116 142, 112 162 C 108 182, 118 202, 104 214 C 86 226, 54 218, 38 198 C 24 180, 28 156, 22 138 C 16 118, 30 92, 54 78 Z',
    fill: '#A8CEF6',
    activeFill: '#74B0EF',
    labelX: 74,
    labelY: 148,
  },
  {
    key: 'east',
    path: 'M 192 86 C 212 80, 232 92, 246 110 C 258 126, 268 148, 256 168 C 244 188, 224 198, 202 190 C 178 182, 158 172, 146 154 C 134 136, 126 116, 124 98 C 148 100, 174 92, 192 86 Z',
    fill: '#B3E3C8',
    activeFill: '#81D1A4',
    labelX: 196,
    labelY: 138,
  },
  {
    key: 'south',
    path: 'M 118 164 C 134 156, 152 166, 168 176 C 186 186, 202 190, 208 206 C 214 222, 198 238, 178 242 C 156 246, 134 246, 116 236 C 98 226, 98 212, 106 196 C 112 182, 108 170, 118 164 Z',
    fill: '#FDE0C0',
    activeFill: '#F9C48A',
    labelX: 152,
    labelY: 206,
  },
];

function formatRelativeTime(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatCompactETB(amount: number): string {
  if (amount >= 1_000_000) {
    return `ETB ${(amount / 1_000_000).toFixed(2)}M`;
  }
  return formatETB(amount);
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ dataKey?: string; value?: number }>;
}

const SriChartTooltip: React.FC<CustomTooltipProps> = ({ active, label, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const c1 = payload.find((p) => p.dataKey === 'c1')?.value ?? 0;
  const c2 = payload.find((p) => p.dataKey === 'c2')?.value ?? 0;
  const gap = c1 - c2;

  return (
    <div className="bg-white border border-[#D4DFEC] rounded-[12px] px-3.5 py-2.5 shadow-[0_10px_28px_rgba(13,34,64,0.12)] text-[12px] min-w-[205px]">
      <div className="font-bold text-[#0D2240] mb-1.5">{label}</div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#3C516C]">
            <span className="w-2 h-2 rounded-full bg-[#0E8A44]" />
            C1 Addis Ababa
          </span>
          <span className="font-mono font-bold tabular-nums text-[#0D2240]">{c1}%</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#3C516C]">
            <span className="w-2 h-2 rounded-full bg-[#F58220]" />
            C2 Debre Birhan
          </span>
          <span className="font-mono font-bold tabular-nums text-[#0D2240]">{c2}%</span>
        </div>
      </div>
      <div className="mt-2 pt-1.5 border-t border-[#EDF2F8] flex items-center justify-between text-[11px] text-[#5B6E87]">
        <span>Spread (C1 − C2)</span>
        <span className="font-mono font-semibold tabular-nums">
          {gap >= 0 ? `+${gap}` : gap} pts
        </span>
      </div>
    </div>
  );
};

export const ExecutiveDashboard: React.FC = () => {
  const {
    language,
    componentFilter,
    cohortFilter,
    setCohortFilter,
    periodFilter,
    households,
    savingsGroups,
    eduHealth,
    approvals,
    decideApproval,
    agentRuns,
    aggregatedProtectionStats,
    permissions,
    openReconciliationCount,
    role,
  } = useMignote();

  const navigate = useNavigate();
  const isHistoricalView =
    cohortFilter === 'HIST_2024_2026' || periodFilter === 'HIST_Y2_2024_2026';

  const [mapCity, setMapCity] = useState<'DEBRE_BIRHAN' | 'ADDIS_ABABA'>(
    componentFilter === 'COMPONENT_1' ? 'ADDIS_ABABA' : 'DEBRE_BIRHAN'
  );
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [reviewItem, setReviewItem] = useState<ApprovalRequest | null>(null);
  const [decisionReason, setDecisionReason] = useState('');

  const effectiveMapCity =
    componentFilter === 'COMPONENT_1'
      ? 'ADDIS_ABABA'
      : componentFilter === 'COMPONENT_2'
        ? 'DEBRE_BIRHAN'
        : mapCity;

  const mapSites =
    effectiveMapCity === 'DEBRE_BIRHAN' ? DEBRE_BIRHAN_KEBELES : ADDIS_SUBCITIES;

  const scopedHouseholds = useMemo(
    () =>
      households.filter((h) => {
        if (componentFilter !== 'ALL' && h.component !== componentFilter) return false;
        if (cohortFilter !== 'ALL' && h.cohort !== cohortFilter) return false;
        return true;
      }),
    [households, componentFilter, cohortFilter]
  );

  const scopedGroups = useMemo(
    () =>
      savingsGroups.filter((g) => {
        if (componentFilter !== 'ALL' && g.component !== componentFilter) return false;
        if (cohortFilter !== 'ALL' && g.cohort !== cohortFilter) return false;
        return true;
      }),
    [savingsGroups, componentFilter, cohortFilter]
  );

  const totalSavingsDemo = scopedGroups.reduce((s, g) => s + g.total_savings_etb, 0);
  const totalFemaleWeegDemo = scopedGroups
    .filter((g) => g.group_type === 'WEEG')
    .reduce((s, g) => s + g.female_count, 0);
  const demoCbhiTotal = eduHealth
    .filter((e) => e.category === 'CBHI' && e.period_type === 'CURRENT_DEMO')
    .reduce((s, e) => s + e.value, 0);

  const heroSubtitle =
    componentFilter === 'COMPONENT_1'
      ? 'Mignote Project · Addis Ababa · EOTC-DICAC'
      : componentFilter === 'COMPONENT_2'
        ? 'Mignote Project · Debre Birhan · JeCCDO'
        : 'Mignote Project · Addis Ababa (EOTC-DICAC) · Debre Birhan (JeCCDO)';

  // KPI 1: Households reached
  const hhValue = isHistoricalView
    ? componentFilter === 'COMPONENT_1'
      ? 621
      : componentFilter === 'COMPONENT_2'
        ? 550
        : 1171
    : scopedHouseholds.length;
  const hhTarget = isHistoricalView
    ? hhValue
    : componentFilter === 'COMPONENT_2'
      ? null
      : NEW_PROGRAMME_CONFIG.c1_target_households;
  const hhPct = isHistoricalView
    ? 100
    : hhTarget
      ? Math.max(4, Math.min(100, Math.round((hhValue / hhTarget) * 100)))
      : 0;
  const hhSubtext = isHistoricalView
    ? `Target ${hhValue.toLocaleString()} · 100% achieved`
    : hhTarget
      ? `Demo sample · C1 target ${hhTarget.toLocaleString()}`
      : 'Demo sample · C2 target pending';

  // KPI 2: Women in WEEGs
  const weegValue = isHistoricalView ? 550 : totalFemaleWeegDemo;
  const weegPct = isHistoricalView
    ? 100
    : Math.min(100, Math.round((totalFemaleWeegDemo / 550) * 100));
  const weegSubtext = isHistoricalView
    ? 'Target 550 · 100% achieved'
    : `Demo groups · Hist. ref 550`;

  // KPI 3: Community savings
  const savValueLabel = isHistoricalView
    ? 'ETB 1,060,471+'
    : formatCompactETB(totalSavingsDemo);
  const savPct = isHistoricalView
    ? 100
    : Math.min(100, Math.round((totalSavingsDemo / 1_060_471) * 100));
  const savSubtext = isHistoricalView
    ? 'Disputed · Endline 1.58M vs AR 1.06M'
    : `Demo ledger · ${scopedGroups.length} active groups`;

  // KPI 4: CBHI households
  const cbhiValue = isHistoricalView ? 437 : demoCbhiTotal;
  const cbhiPct = isHistoricalView
    ? 100
    : Math.min(100, Math.round((demoCbhiTotal / 437) * 100));
  const cbhiSubtext = isHistoricalView
    ? 'Disputed · Endline 910 vs AR 694'
    : `Demo cycle · Hist. ref 437`;

  const sriTrajectoryData = useMemo(() => {
    if (isHistoricalView) {
      return [
        { quarter: 'Q4 2024', c1: 38, c2: 34 },
        { quarter: 'Q2 2025', c1: 52, c2: 47 },
        { quarter: 'Q4 2025', c1: 68, c2: 61 },
        { quarter: 'Q2 2026', c1: 79, c2: 71 },
      ];
    }
    return [
      { quarter: 'Q1 2026', c1: 62, c2: 58 },
      { quarter: 'Q2 2026', c1: 68, c2: 63 },
      { quarter: 'Q3 2026', c1: 72, c2: 67 },
      { quarter: 'Q4 2026', c1: 75, c2: 70 },
    ];
  }, [isHistoricalView]);

  const c1Outcomes = HISTORICAL_REFERENCE.c1.metrics.filter((m) =>
    ['productive_income', 'savings', 'food_security'].includes(m.key)
  );
  const c2Outcomes = [
    { label: 'WEEG Women', display: '550', barPct: 86 },
    { label: 'CBHI Enrollments', display: '437', barPct: 92 },
    { label: 'Health Centres', display: '2', barPct: 68 },
  ];

  const pendingApprovals = approvals
    .filter((a) => a.status === 'PENDING')
    .filter((a) => (componentFilter === 'ALL' ? true : a.component === componentFilter))
    .slice(0, 3);

  const activeSite =
    selectedLocation && mapSites.includes(selectedLocation) ? selectedLocation : null;
  const siteHouseholds = activeSite
    ? households.filter((h) => h.subcity === activeSite)
    : households.filter((h) =>
        effectiveMapCity === 'DEBRE_BIRHAN'
          ? h.component === 'COMPONENT_2'
          : h.component === 'COMPONENT_1'
      );
  const siteGroups = activeSite
    ? savingsGroups.filter((g) => g.location === activeSite)
    : savingsGroups.filter((g) =>
        effectiveMapCity === 'DEBRE_BIRHAN'
          ? g.component === 'COMPONENT_2'
          : g.component === 'COMPONENT_1'
      );
  const siteSriValues = siteHouseholds
    .map((h) => h.sri_score)
    .filter((v): v is number => v !== null);
  const siteAvgSri = siteSriValues.length
    ? Math.round(siteSriValues.reduce((a, b) => a + b, 0) / siteSriValues.length)
    : 0;
  const siteSavings = siteGroups.reduce((s, g) => s + g.total_savings_etb, 0);

  const ledgerRows = useMemo(() => {
    if (componentFilter === 'COMPONENT_1') {
      return savingsGroups
        .filter((g) => g.component === 'COMPONENT_1')
        .slice(0, 4)
        .map((g) => ({
          id: g.id,
          name: g.name,
          members: g.members_count,
          savings: g.total_savings_etb,
          loans: g.loans_disbursed_etb,
          repaidPct: g.loans_disbursed_etb
            ? Math.round((g.loans_repaid_etb / g.loans_disbursed_etb) * 100)
            : 0,
          needsReview: g.maturity_stage === 'Needs Support',
        }));
    }

    const unionMap = new Map<
      string,
      { name: string; members: number; savings: number; loans: number; repaid: number; needsReview: boolean }
    >();
    savingsGroups
      .filter((g) => g.component === 'COMPONENT_2' && g.cbo_union)
      .forEach((g) => {
        const key = g.cbo_union!;
        const existing = unionMap.get(key) ?? {
          name: key,
          members: 0,
          savings: 0,
          loans: 0,
          repaid: 0,
          needsReview: false,
        };
        existing.members += g.members_count;
        existing.savings += g.total_savings_etb;
        existing.loans += g.loans_disbursed_etb;
        existing.repaid += g.loans_repaid_etb;
        if (g.maturity_stage === 'Needs Support') {
          existing.needsReview = true;
        }
        unionMap.set(key, existing);
      });

    return Array.from(unionMap.values()).map((u, idx) => ({
      id: `CBO-${idx + 1}`,
      name: u.name,
      members: u.members,
      savings: u.savings,
      loans: u.loans,
      repaidPct: u.loans ? Math.round((u.repaid / u.loans) * 100) : 0,
      needsReview: u.needsReview,
    }));
  }, [savingsGroups, componentFilter]);

  const handleDecision = (decision: 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED') => {
    if (!reviewItem) return;
    if ((decision === 'REJECTED' || decision === 'INFO_REQUESTED') && !decisionReason.trim()) {
      return;
    }
    decideApproval(
      reviewItem.id,
      decision,
      decisionReason.trim() || 'Approved after reviewing structured evidence.'
    );
    setReviewItem(null);
    setDecisionReason('');
  };

  return (
    <div className="space-y-5">
      {/* Refined Hero Header with Subtle Ethiopian Tibeb Accent */}
      <div className="relative overflow-hidden rounded-[16px] bg-white border border-[#E1E9F2] px-5 sm:px-6 py-4 sm:py-5 shadow-[0_2px_14px_rgba(13,34,64,0.035)] flex flex-wrap items-center justify-between gap-4">
        <svg
          aria-hidden="true"
          viewBox="0 0 640 120"
          className="pointer-events-none select-none absolute right-0 top-[-12px] h-[156px] w-[500px] sm:w-[640px] opacity-80"
          preserveAspectRatio="xMaxYMid slice"
        >
          <defs>
            <linearGradient id="heroWarmWash" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE9CE" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#F8D2A1" stopOpacity="0.24" />
            </linearGradient>
            <clipPath id="heroTibebClip">
              <path d="M 415 0 L 640 0 L 640 120 L 520 120 C 468 92, 438 52, 415 0 Z" />
            </clipPath>
          </defs>
          <path
            d="M 190 0 C 245 60, 335 98, 485 114 L 640 116 L 640 0 Z"
            fill="url(#heroWarmWash)"
          />
          <g clipPath="url(#heroTibebClip)">
            <rect x="410" y="0" width="230" height="120" fill="#153B6E" opacity="0.82" />
            {[0, 1, 2, 3, 4, 5].map((col) =>
              [0, 1, 2].map((row) => {
                const cx = 440 + col * 40 + (row % 2 === 1 ? 20 : 0);
                const cy = 20 + row * 38;
                return (
                  <g key={`${col}-${row}`}>
                    <polygon
                      points={`${cx},${cy - 16} ${cx + 16},${cy} ${cx},${cy + 16} ${cx - 16},${cy}`}
                      fill="none"
                      stroke="#F5A446"
                      strokeWidth="2.8"
                      opacity="0.78"
                    />
                    <polygon
                      points={`${cx},${cy - 8} ${cx + 8},${cy} ${cx},${cy + 8} ${cx - 8},${cy}`}
                      fill="#5A8ECE"
                      opacity="0.62"
                    />
                  </g>
                );
              })
            )}
            <path d="M 420 -4 L 535 124" stroke="#E88424" strokeWidth="3.5" opacity="0.85" />
          </g>
        </svg>

        <div className="relative z-10 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] font-medium text-[#5B6E87] mb-1">
            <span>Embassy of the Kingdom of the Netherlands</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#8F4A07] font-semibold">
              <Info className="w-3.5 h-3.5 shrink-0" />
              {isHistoricalView ? 'Historical ref (2024–2026)' : 'Illustrative demo data'}
            </span>
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[#0D2240] tracking-[-0.03em] leading-tight">
            {t(language, 'overviewTitle')}
          </h1>
          <p className="text-[13px] font-medium text-[#4A5F79] mt-0.5">
            {heroSubtitle}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/ontology')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-white/95 hover:bg-white border border-[#D4DFEC] text-[#0D2240] text-[12.5px] font-semibold shadow-[0_2px_8px_rgba(13,34,64,0.08)] transition-all whitespace-nowrap"
          >
            <Network className="w-4 h-4 text-[#0057B8] shrink-0" />
            Knowledge Graph
          </button>
          <button
            type="button"
            onClick={() => navigate('/intake')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#0057B8] hover:bg-[#004494] text-white text-[12.5px] font-semibold shadow-[0_3px_12px_rgba(0,87,184,0.28)] transition-all whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            New Intake
          </button>
        </div>
      </div>

      {/* 4 Primary Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate('/beneficiaries')}
          className="mignote-card mignote-card-interactive p-4 sm:p-5 flex flex-col justify-between text-left cursor-pointer"
        >
          <div className="flex items-start gap-3.5 w-full">
            <div className="w-11 h-11 rounded-[12px] bg-[#0057B8] text-white flex items-center justify-center shrink-0 shadow-[0_3px_12px_rgba(0,87,184,0.25)]">
              <Home className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-medium text-[#5B6E87] leading-tight">
                Households reached
              </div>
              <div className="text-[24px] sm:text-[26px] font-extrabold tabular-nums text-[#0D2240] tracking-[-0.025em] leading-tight mt-0.5">
                {hhValue.toLocaleString()}
              </div>
              <div className="text-[11px] font-medium text-[#5B6E87] mt-1 tabular-nums truncate">
                {hhSubtext}
              </div>
            </div>
          </div>
          <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#E8F0F8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0E8A44] transition-all duration-300"
              style={{ width: `${hhPct}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/finance')}
          className="mignote-card mignote-card-interactive p-4 sm:p-5 flex flex-col justify-between text-left cursor-pointer"
        >
          <div className="flex items-start gap-3.5 w-full">
            <div className="w-11 h-11 rounded-[12px] bg-[#F58220] text-white flex items-center justify-center shrink-0 shadow-[0_3px_12px_rgba(245,130,32,0.26)]">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-medium text-[#5B6E87] leading-tight">
                Women in WEEGs
              </div>
              <div className="text-[24px] sm:text-[26px] font-extrabold tabular-nums text-[#0D2240] tracking-[-0.025em] leading-tight mt-0.5">
                {weegValue.toLocaleString()}
              </div>
              <div className="text-[11px] font-medium text-[#5B6E87] mt-1 tabular-nums truncate">
                {weegSubtext}
              </div>
            </div>
          </div>
          <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#E8F0F8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0E8A44] transition-all duration-300"
              style={{ width: `${weegPct}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/finance')}
          className="mignote-card mignote-card-interactive p-4 sm:p-5 flex flex-col justify-between text-left cursor-pointer"
        >
          <div className="flex items-start gap-3.5 w-full">
            <div className="w-11 h-11 rounded-[12px] bg-[#0E8A44] text-white flex items-center justify-center shrink-0 shadow-[0_3px_12px_rgba(14,138,68,0.25)]">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[12px] font-medium text-[#5B6E87] leading-tight">
                  Community savings
                </span>
                {openReconciliationCount > 0 && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate('/data-quality');
                    }}
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFF4E3] text-[#9A4E0B] border border-[#F7D49B] whitespace-nowrap"
                  >
                    Disputed
                  </span>
                )}
              </div>
              <div className="text-[20px] sm:text-[22px] font-extrabold tabular-nums text-[#0D2240] tracking-[-0.025em] leading-tight mt-1 whitespace-nowrap">
                {savValueLabel}
              </div>
              <div className="text-[11px] font-medium text-[#5B6E87] mt-1 tabular-nums truncate">
                {savSubtext}
              </div>
            </div>
          </div>
          <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#E8F0F8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0E8A44] transition-all duration-300"
              style={{ width: `${savPct}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/education-health')}
          className="mignote-card mignote-card-interactive p-4 sm:p-5 flex flex-col justify-between text-left cursor-pointer"
        >
          <div className="flex items-start gap-3.5 w-full">
            <div className="w-11 h-11 rounded-[12px] bg-[#0057B8] text-white flex items-center justify-center shrink-0 shadow-[0_3px_12px_rgba(0,87,184,0.25)]">
              <Plus className="w-6 h-6 stroke-[2.8]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[12px] font-medium text-[#5B6E87] leading-tight">
                  CBHI households
                </span>
                {openReconciliationCount > 0 && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate('/data-quality');
                    }}
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFF4E3] text-[#9A4E0B] border border-[#F7D49B] whitespace-nowrap"
                  >
                    Disputed
                  </span>
                )}
              </div>
              <div className="text-[24px] sm:text-[26px] font-extrabold tabular-nums text-[#0D2240] tracking-[-0.025em] leading-tight mt-0.5">
                {cbhiValue.toLocaleString()}
              </div>
              <div className="text-[11px] font-medium text-[#5B6E87] mt-1 tabular-nums truncate">
                {cbhiSubtext}
              </div>
            </div>
          </div>
          <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#E8F0F8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0E8A44] transition-all duration-300"
              style={{ width: `${cbhiPct}%` }}
            />
          </div>
        </button>
      </div>

      {/* Middle 3-Column Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left: Self-Reliance Progress Dual-Series Chart */}
        <section className="mignote-card p-5 xl:col-span-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <TrendingUp className="w-4.5 h-4.5 text-[#0E8A44] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-[#0D2240] tracking-[-0.015em]">
                  Self-Reliance Progress
                </h2>
                <div className="text-[10.5px] font-medium text-[#5B6E87]">
                  Historical Ref / Demo Series · Not live calculated actuals
                </div>
              </div>
            </div>
            <div className="relative">
              <select
                value={cohortFilter}
                onChange={(e) => setCohortFilter(e.target.value as CohortId)}
                aria-label="Select cohort for Self-Reliance Progress"
                className="appearance-none h-8 pl-3 pr-7 rounded-[9px] border border-[#D4DFEC] bg-[#F6F9FD] hover:bg-white text-[11.5px] font-semibold text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/20 cursor-pointer transition-colors"
              >
                <option value="ALL">All Cohorts</option>
                <option value="COHORT_2">Cohort 2 (2026–2028)</option>
                <option value="COHORT_3">Cohort 3 (2026–2029)</option>
                <option value="HIST_2024_2026">Historical (2024–2026)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#5B6E87] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11.5px] font-medium text-[#3C516C] mb-2">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E8A44]" />
              Component 1 (Addis Ababa)
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F58220]" />
              Component 2 (Debre Birhan)
            </span>
          </div>

          <div className="flex-1 min-h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={sriTrajectoryData}
                margin={{ top: 24, right: 20, left: -16, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="c2WarmFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F58220" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="#F58220" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E9F0F8" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="quarter"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#4A5F79', fontWeight: 500 }}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  unit="%"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#5B6E87' }}
                />
                <Tooltip content={<SriChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="c2"
                  stroke="#F58220"
                  strokeWidth={2.5}
                  fill="url(#c2WarmFill)"
                  dot={{ r: 4.5, fill: '#F58220', stroke: '#FFFFFF', strokeWidth: 2 }}
                  activeDot={{ r: 6.5, fill: '#F58220', stroke: '#FFFFFF', strokeWidth: 2 }}
                >
                  <LabelList
                    dataKey="c2"
                    position="bottom"
                    offset={11}
                    formatter={(val: unknown) => `${String(val)}%`}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#0D2240' }}
                  />
                </Area>
                <Line
                  type="monotone"
                  dataKey="c1"
                  stroke="#0E8A44"
                  strokeWidth={2.5}
                  dot={{ r: 4.5, fill: '#0E8A44', stroke: '#FFFFFF', strokeWidth: 2 }}
                  activeDot={{ r: 6.5, fill: '#0E8A44', stroke: '#FFFFFF', strokeWidth: 2 }}
                >
                  <LabelList
                    dataKey="c1"
                    position="top"
                    offset={11}
                    formatter={(val: unknown) => `${String(val)}%`}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#0D2240' }}
                  />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-[#5B6E87] mt-1">
            {isHistoricalView
              ? 'Illustrative historical progression · Sep 2024 – Aug 2026 reference'
              : 'Illustrative quarterly SRI trajectory · Demo dataset'}
          </p>
        </section>

        {/* Center: Programme Outcomes (Clean Typographic Groups — No thick left borders) */}
        <section className="mignote-card p-5 xl:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 min-w-0">
                <Target className="w-4.5 h-4.5 text-[#F58220] shrink-0" />
                <h2 className="text-[15px] font-bold text-[#0D2240] tracking-[-0.015em]">
                  Programme Outcomes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/mel')}
                className="text-[11.5px] font-semibold text-[#0057B8] hover:underline whitespace-nowrap shrink-0"
              >
                LogFrame
              </button>
            </div>

            {/* Component 1 group */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-bold text-[#0D2240] inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#0E8A44]" aria-hidden="true" />
                  Component 1 – Addis Ababa
                </span>
                <span className="text-[11px] text-[#5B6E87]">EOTC-DICAC</span>
              </div>
              <div className="space-y-2.5">
                {c1Outcomes.map((m) => (
                  <div key={m.key}>
                    <div className="flex items-center justify-between gap-2 text-[12px] mb-1">
                      <span className="font-medium text-[#3C516C] truncate">{m.label}</span>
                      <span className="font-mono font-bold tabular-nums text-[#0D2240] shrink-0">
                        {m.historical_actual}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E8F0F8] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0E8A44]"
                        style={{ width: `${Math.min(100, m.historical_actual)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="my-4 border-t border-[#EDF2F8]" />

            {/* Component 2 group */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-bold text-[#0D2240] inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#F58220]" aria-hidden="true" />
                  Component 2 – Debre Birhan
                </span>
                <span className="text-[11px] text-[#5B6E87]">JeCCDO</span>
              </div>
              <div className="space-y-2.5">
                {c2Outcomes.map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between gap-2 text-[12px] mb-1">
                      <span className="font-medium text-[#3C516C] truncate">{item.label}</span>
                      <span className="font-mono font-bold tabular-nums text-[#0D2240] shrink-0">
                        {item.display}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E8F0F8] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F58220]"
                        style={{ width: `${item.barPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#EDF2F8] flex items-center justify-between text-[11px] text-[#5B6E87]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0E8A44] shrink-0" />
              Protection referrals:
              <strong className="font-mono text-[#0D2240]">
                {smallCellSuppress(aggregatedProtectionStats.referred)}
              </strong>
            </span>
            <span>Hist. ref 2024–26</span>
          </div>
        </section>

        {/* Right: Stacked Human Approvals + Agent Activity */}
        <div className="xl:col-span-3 flex flex-col gap-4">
          <section className="mignote-card p-4 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5 min-w-0">
                <AlertCircle className="w-4.5 h-4.5 text-[#C26A08] shrink-0" />
                <h2 className="text-[14px] font-bold text-[#0D2240] truncate">
                  Human Approvals
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/approvals')}
                className="text-[11px] font-semibold text-[#0057B8] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
              >
                View All <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-[12px] text-[#5B6E87] py-4">
                All approvals cleared.
              </div>
            ) : (
              <div className="divide-y divide-[#EEF3F9]">
                {pendingApprovals.map((apr) => {
                  const isProtected = apr.request_type === 'PROTECTION_WORKFLOW_TASK';
                  const canReviewProtected = !isProtected || permissions.canAccessVault;
                  return (
                    <div
                      key={apr.id}
                      className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[11.5px] font-bold text-[#0D2240] font-mono leading-tight">
                          {apr.id}
                        </div>
                        <div
                          className="text-[11px] text-[#5B6E87] truncate mt-0.5"
                          title={isProtected && !canReviewProtected ? 'Restricted' : apr.title}
                        >
                          {isProtected && !canReviewProtected
                            ? 'Protected review task'
                            : apr.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canReviewProtected}
                        onClick={() => {
                          setReviewItem(apr);
                          setDecisionReason('');
                        }}
                        className="px-2.5 py-1 rounded-[7px] bg-[#EBF3FD] hover:bg-[#0057B8] text-[#0057B8] hover:text-white text-[11px] font-semibold transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
                      >
                        Review
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="mignote-card p-4 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-4 h-4 text-[#0057B8] shrink-0" />
                <h2 className="text-[14px] font-bold text-[#0D2240] truncate">
                  Agent Activity
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/agents')}
                className="text-[11px] font-semibold text-[#0057B8] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
              >
                Details <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-1">
              {AGENT_DIRECTORY.map((agent) => {
                const runs = agentRuns.filter((r) => r.agent_id === agent.id);
                const latest = runs[0];
                const stateLabel = latest
                  ? latest.status === 'COMPLETED'
                    ? `Done ${formatRelativeTime(latest.timestamp)}`
                    : 'Error'
                  : 'Standby';
                const stateClass = latest
                  ? latest.status === 'COMPLETED'
                    ? 'text-[#0A6B34]'
                    : 'text-[#C81E1E]'
                  : 'text-[#5B6E87]';
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => navigate(agent.route)}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 -mx-2 rounded-[8px] hover:bg-[#F3F7FC] transition-colors text-[12px] text-left"
                  >
                    <span className="font-medium text-[#0D2240] truncate">
                      {agent.name}
                    </span>
                    <span className={`text-[11px] font-semibold whitespace-nowrap tabular-nums shrink-0 ${stateClass}`}>
                      {stateLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom 2-Column Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left: Community Impact Interactive Pastel SVG Map */}
        <section className="mignote-card p-5 xl:col-span-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-4.5 h-4.5 text-[#0057B8] shrink-0" />
              <h2 className="text-[15px] font-bold text-[#0D2240] tracking-[-0.015em] truncate">
                Community Impact ·{' '}
                {effectiveMapCity === 'DEBRE_BIRHAN' ? 'Debre Birhan' : 'Addis Ababa'}
              </h2>
            </div>

            {componentFilter === 'ALL' && (
              <div className="inline-flex rounded-[9px] border border-[#D4DFEC] bg-[#EEF4FA] p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMapCity('DEBRE_BIRHAN');
                    setSelectedLocation(null);
                  }}
                  className={`px-2.5 py-1 rounded-[7px] text-[11px] font-semibold whitespace-nowrap transition-all ${
                    effectiveMapCity === 'DEBRE_BIRHAN'
                      ? 'bg-[#0057B8] text-white shadow-xs'
                      : 'text-[#4A5F79] hover:text-[#0D2240]'
                  }`}
                >
                  Debre Birhan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapCity('ADDIS_ABABA');
                    setSelectedLocation(null);
                  }}
                  className={`px-2.5 py-1 rounded-[7px] text-[11px] font-semibold whitespace-nowrap transition-all ${
                    effectiveMapCity === 'ADDIS_ABABA'
                      ? 'bg-[#0057B8] text-white shadow-xs'
                      : 'text-[#4A5F79] hover:text-[#0D2240]'
                  }`}
                >
                  Addis Ababa
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
            <div className="sm:col-span-6 flex flex-col items-center">
              <svg
                viewBox="0 0 280 256"
                className="w-full max-w-[235px] h-[196px]"
                role="img"
                aria-label={`Schematic community coverage map for ${
                  effectiveMapCity === 'DEBRE_BIRHAN' ? 'Debre Birhan' : 'Addis Ababa'
                }`}
              >
                <defs>
                  <filter id="activeRegionShadow" x="-15%" y="-15%" width="130%" height="130%">
                    <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0D2240" floodOpacity="0.18" />
                  </filter>
                </defs>
                {REGION_PATHS.map((region, idx) => {
                  const label = mapSites[idx];
                  const isActive = activeSite === label;
                  const shortLabel = label.length > 11 ? label.split(' ')[0] : label;
                  return (
                    <g
                      key={region.key}
                      onClick={() =>
                        setSelectedLocation((prev) => (prev === label ? null : label))
                      }
                      className="cursor-pointer transition-opacity duration-150 hover:opacity-90"
                      style={{ filter: isActive ? 'url(#activeRegionShadow)' : undefined }}
                    >
                      <path
                        d={region.path}
                        fill={isActive ? region.activeFill : region.fill}
                        stroke={isActive ? '#0057B8' : '#FFFFFF'}
                        strokeWidth={isActive ? 2.8 : 2.4}
                      />
                      <text
                        x={region.labelX}
                        y={region.labelY}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#0D2240"
                        fontSize="11.5"
                        fontWeight="700"
                        className="pointer-events-none select-none"
                      >
                        {shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="flex items-center gap-2 mt-1 text-[11px] text-[#5B6E87]">
                <span>{activeSite ? activeSite : 'Schematic map · click area'}</span>
                {activeSite && (
                  <button
                    type="button"
                    onClick={() => setSelectedLocation(null)}
                    className="font-semibold text-[#0057B8] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="sm:col-span-6 rounded-[12px] bg-[#F5F9FE] border border-[#E1E9F2] p-4 space-y-3.5">
              {effectiveMapCity === 'DEBRE_BIRHAN' && !activeSite ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-8.5 h-8.5 rounded-[9px] bg-[#EBF3FD] text-[#0057B8] flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[16px] font-extrabold tabular-nums text-[#0D2240] leading-tight">
                        550
                      </div>
                      <div className="text-[11px] font-medium text-[#4A5F79]">
                        Women in Self-Employment
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8.5 h-8.5 rounded-[9px] bg-[#FFF4E3] text-[#C26A08] flex items-center justify-center shrink-0">
                      <Coins className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[16px] font-extrabold tabular-nums text-[#0D2240] leading-tight">
                        ETB 8.25M
                      </div>
                      <div className="text-[11px] font-medium text-[#4A5F79]">
                        Startup Capital · Hist.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8.5 h-8.5 rounded-[9px] bg-[#EBF3FD] text-[#0057B8] flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[16px] font-extrabold tabular-nums text-[#0D2240] leading-tight">
                        502
                      </div>
                      <div className="text-[11px] font-medium text-[#9A4E0B]">
                        Students · Hist. {openReconciliationCount > 0 ? '(Disputed: 502 vs 254)' : ''}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-8.5 h-8.5 rounded-[9px] bg-[#EBF3FD] text-[#0057B8] flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[16px] font-extrabold tabular-nums text-[#0D2240] leading-tight">
                        {activeSite
                          ? siteHouseholds.length
                          : effectiveMapCity === 'ADDIS_ABABA'
                            ? 621
                            : 550}
                      </div>
                      <div className="text-[11px] font-medium text-[#4A5F79]">
                        {activeSite ? `Demo HH · ${activeSite}` : 'Households · Hist. ref'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8.5 h-8.5 rounded-[9px] bg-[#FFF4E3] text-[#C26A08] flex items-center justify-center shrink-0">
                      <Coins className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[16px] font-extrabold tabular-nums text-[#0D2240] leading-tight">
                        {formatCompactETB(siteSavings)}
                      </div>
                      <div className="text-[11px] font-medium text-[#4A5F79]">
                        Demo Group Savings
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8.5 h-8.5 rounded-[9px] bg-[#E6F6EC] text-[#0E8A44] flex items-center justify-center shrink-0">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[16px] font-extrabold tabular-nums text-[#0D2240] leading-tight">
                        {siteAvgSri}%
                      </div>
                      <div className="text-[11px] font-medium text-[#4A5F79]">
                        Avg. SRI Score · Demo
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Right: High-Density WEEG & Revolving Fund Ledger */}
        <section className="mignote-card p-5 xl:col-span-7 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Users className="w-4.5 h-4.5 text-[#0057B8] shrink-0" />
              <h2 className="text-[15px] font-bold text-[#0D2240] tracking-[-0.015em] truncate">
                {componentFilter === 'COMPONENT_1'
                  ? 'VSLA Savings & Revolving Ledger'
                  : 'WEEG & Revolving Fund Ledger'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/finance')}
              className="text-[11.5px] font-semibold text-[#0057B8] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
            >
              Open Ledger <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-[12px] border border-[#E1E9F2] overflow-x-auto flex-1">
            <table className="w-full text-[12.5px] border-collapse">
              <thead>
                <tr className="bg-[#F1F6FC] text-left text-[#3C516C] border-b border-[#E1E9F2]">
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Group Name</th>
                  <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Members</th>
                  <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Savings (ETB)</th>
                  <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Repaid</th>
                  <th className="px-3 py-2.5 font-semibold text-center whitespace-nowrap">Status</th>
                  <th className="w-8 pr-3" aria-hidden="true" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F8]">
                {ledgerRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => navigate('/finance')}
                    className="group hover:bg-[#F6FAFF] cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold text-[#0D2240] whitespace-nowrap">
                      {row.name}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#3C516C]">
                      {row.members}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#0D2240] font-semibold">
                      {row.savings.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="w-12 h-1.5 rounded-full bg-[#E8F0F8] overflow-hidden hidden sm:block">
                          <div
                            className={`h-full rounded-full ${row.needsReview ? 'bg-[#F58220]' : 'bg-[#0E8A44]'}`}
                            style={{ width: `${Math.min(100, row.repaidPct)}%` }}
                          />
                        </div>
                        <span className="font-mono tabular-nums text-[12px] text-[#3C516C]">
                          {row.repaidPct}%
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusLabel variant={row.needsReview ? 'amber' : 'green'}>
                        {row.needsReview ? 'Review' : 'Active'}
                      </StatusLabel>
                    </td>
                    <td className="pr-3 text-right">
                      <ChevronRight className="w-4 h-4 text-[#9FB3CA] group-hover:text-[#0057B8] transition-colors inline-block" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-[#5B6E87] mt-2">
            Demo CBO union rollups from active ledger · Repayment rules pending policy verification
          </p>
        </section>
      </div>

      {/* Review Decision Modal */}
      {reviewItem && (
        <ModalShell
          title={reviewItem.title}
          subtitle={`${reviewItem.id} · ${reviewItem.request_type}`}
          onClose={() => setReviewItem(null)}
        >
          <div className="p-3.5 rounded-[10px] bg-[#F5F9FE] border border-[#E1E9F2] text-[12.5px] space-y-2">
            <div>
              <span className="font-semibold text-[#0D2240]">Requesting Officer:</span>{' '}
              <span className="text-[#3C516C]">{reviewItem.requesting_officer}</span>
            </div>
            <div>
              <span className="font-semibold text-[#0D2240]">Agent Recommendation:</span>{' '}
              <span className="text-[#3C516C]">{reviewItem.agent_recommendation}</span>
            </div>
            <div>
              <span className="font-semibold text-[#0D2240]">Evidence:</span>{' '}
              <span className="text-[#3C516C]">{reviewItem.supporting_evidence.join(', ')}</span>
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-[12px] font-semibold text-[#0D2240] mb-1.5">
              Decision Reason (mandatory for Reject, Override, or Request Info)
            </label>
            <textarea
              rows={3}
              value={decisionReason}
              onChange={(e) => setDecisionReason(e.target.value)}
              placeholder="Enter justification for audit trail..."
              className="w-full px-3 py-2 text-[13px] border border-[#D4DFEC] rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/20 focus:border-[#0057B8]"
            />
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => handleDecision('INFO_REQUESTED')}
              disabled={!decisionReason.trim()}
              className="px-3.5 py-2 text-[12px] font-semibold rounded-[9px] border border-[#D4DFEC] text-[#3C516C] hover:bg-[#F5F9FE] disabled:opacity-45 transition-colors"
            >
              {t(language, 'requestInfo')}
            </button>
            <button
              type="button"
              onClick={() => handleDecision('REJECTED')}
              disabled={!decisionReason.trim()}
              className="px-3.5 py-2 text-[12px] font-semibold rounded-[9px] border border-[#F7D49B] bg-[#FFF4E3] text-[#9A4E0B] hover:bg-[#FDE8C6] disabled:opacity-45 transition-colors"
            >
              {t(language, 'reject')}
            </button>
            <button
              type="button"
              onClick={() => handleDecision('APPROVED')}
              className="px-4 py-2 text-[12px] font-semibold rounded-[9px] bg-[#0E8A44] text-white hover:bg-[#0A6B34] inline-flex items-center gap-1.5 transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              {t(language, 'approve')}
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
};
