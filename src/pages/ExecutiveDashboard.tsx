import React, { useMemo, useState } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Home,
  Users,
  Coins,
  Plus,
  TrendingUp,
  AlertCircle,
  MapPin,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  CheckSquare,
  ChevronRight,
  UserPlus,
  Network,
  ShieldCheck,
  GitCompare,
  Layers,
  Wallet,
  Activity,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMignote } from '../context/MignoteContext';
import {
  ADDIS_SUBCITIES,
  DEBRE_BIRHAN_KEBELES,
  NEW_PROGRAMME_CONFIG,
} from '../data/seedData';
import { t } from '../i18n/translations';
import { ModalShell, StatusLabel } from '../components/SharedUI';
import { formatETB, smallCellSuppress } from '../utils/exportUtils';
import { ApprovalRequest, CohortId } from '../types/mignote';

const AGENT_DIRECTORY: Array<{
  id: 'AGENT_1' | 'AGENT_2' | 'AGENT_3' | 'AGENT_4' | 'AGENT_5';
  name: string;
  roleNote: string;
  route: string;
}> = [
  { id: 'AGENT_1', name: 'Eligibility Agent', roleNote: 'Intake checks', route: '/intake' },
  { id: 'AGENT_2', name: 'Livelihood Agent', roleNote: 'Business roadmaps', route: '/roadmaps' },
  { id: 'AGENT_3', name: 'Finance Agent', roleNote: 'WEEG ledger', route: '/finance' },
  { id: 'AGENT_4', name: 'Protection Agent', roleNote: 'Restricted vault', route: '/safeguarding' },
  { id: 'AGENT_5', name: 'MEL Auditor', roleNote: 'Donor reports', route: '/reports' },
];

// Coordinates on the 720x250 schematic dotted Ethiopia site intelligence canvas
const SITE_PINS_DEBRE = [
  { x: 185, y: 158 },
  { x: 315, y: 112 },
  { x: 445, y: 164 },
  { x: 565, y: 122 },
];
const SITE_PINS_ADDIS = [
  { x: 170, y: 168 },
  { x: 310, y: 108 },
  { x: 465, y: 152 },
  { x: 585, y: 118 },
];

function formatRelativeTime(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function formatCompactETB(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}K`;
  return String(amount);
}

interface ChartTipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name?: string; dataKey?: string; value?: number; color?: string }>;
}

const DarkTooltip: React.FC<ChartTipProps> = ({ active, label, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="obsidian-glass rounded-[10px] px-3 py-2 text-[11.5px] min-w-[165px]">
      <div className="font-bold text-[#F8FAFC] mb-1">{label}</div>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="text-[#94A3B8]">{entry.name || entry.dataKey}</span>
            <span className="font-mono font-bold tabular-nums text-[#F5C451]">
              {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Image 1 circular donut ring gauge
const RingGauge: React.FC<{ pct: number; color: string; label: string; sub: string }> = ({
  pct,
  color,
  label,
  sub,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const r = 46;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  return (
    <div className="flex flex-col items-center justify-center flex-1 py-2">
      <div className="relative w-32 h-32">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="#1E2534" strokeWidth="11" />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="11"
            strokeDasharray={c}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[24px] font-extrabold font-mono tabular-nums text-[#F8FAFC] leading-none">
            {clamped}%
          </span>
          <span className="text-[10px] text-[#7C8DA6] mt-1">{label}</span>
        </div>
      </div>
      <div className="text-[11px] text-[#94A3B8] mt-1 text-center">{sub}</div>
    </div>
  );
};

// Image 1 semicircular arc gauge (0 — XX% — 100)
const SemiGauge: React.FC<{ pct: number; color: string; caption: string }> = ({
  pct,
  color,
  caption,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const r = 52;
  const semi = Math.PI * r;
  const offset = semi * (1 - clamped / 100);
  return (
    <div className="flex flex-col items-center justify-center flex-1 py-2">
      <div className="relative w-40 h-24">
        <svg viewBox="0 0 140 82" className="w-full h-full">
          <path
            d="M 18 70 A 52 52 0 0 1 122 70"
            fill="none"
            stroke="#1E2534"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 18 70 A 52 52 0 0 1 122 70"
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeDasharray={semi}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-x-0 bottom-2 text-center">
          <div className="text-[22px] font-extrabold font-mono tabular-nums text-[#F5C451] leading-none">
            {clamped}%
          </div>
        </div>
      </div>
      <div className="w-36 flex items-center justify-between text-[10px] font-mono text-[#7C8DA6] -mt-1">
        <span>0</span>
        <span>100</span>
      </div>
      <div className="text-[11px] text-[#94A3B8] mt-1.5 text-center">{caption}</div>
    </div>
  );
};

// Image 3 tactile dot-matrix progress strip
const DotMatrix: React.FC<{ total?: number; activeCount: number; secondaryCount: number }> = ({
  total = 28,
  activeCount,
  secondaryCount,
}) => {
  const filled = Math.min(total, Math.max(0, activeCount));
  const amber = Math.min(total - filled, Math.max(0, secondaryCount));
  return (
    <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1" aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => {
        const cls =
          i < filled
            ? 'bg-[#3B6FD4]'
            : i < filled + amber
              ? 'bg-[#F47B20]'
              : 'bg-[#222A3B]';
        return <span key={i} className={`w-2 h-2 rounded-full ${cls}`} />;
      })}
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
    pendingApprovalCount,
  } = useMignote();

  const navigate = useNavigate();
  const isHistoricalView =
    cohortFilter === 'HIST_2024_2026' || periodFilter === 'HIST_Y2_2024_2026';

  const [mapCity, setMapCity] = useState<'DEBRE_BIRHAN' | 'ADDIS_ABABA'>(
    componentFilter === 'COMPONENT_1' ? 'ADDIS_ABABA' : 'DEBRE_BIRHAN'
  );
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedPeriodIdx, setSelectedPeriodIdx] = useState<number>(3);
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
  const siteCoords =
    effectiveMapCity === 'DEBRE_BIRHAN' ? SITE_PINS_DEBRE : SITE_PINS_ADDIS;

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
  const totalLoansDemo = scopedGroups.reduce((s, g) => s + g.loans_disbursed_etb, 0);
  const totalRepaidDemo = scopedGroups.reduce((s, g) => s + g.loans_repaid_etb, 0);
  const repaidRatePct = totalLoansDemo > 0 ? Math.round((totalRepaidDemo / totalLoansDemo) * 100) : 0;

  const totalFemaleWeegDemo = scopedGroups
    .filter((g) => g.group_type === 'WEEG')
    .reduce((s, g) => s + g.female_count, 0);

  const demoCbhiTotal = eduHealth
    .filter((e) => e.category === 'CBHI' && e.period_type === 'CURRENT_DEMO')
    .reduce((s, e) => s + e.value, 0);

  const sriValues = scopedHouseholds
    .map((h) => h.sri_score)
    .filter((v): v is number => v !== null);
  const avgSriScore = sriValues.length
    ? Math.round(sriValues.reduce((a, b) => a + b, 0) / sriValues.length)
    : 0;

  const hhValue = isHistoricalView
    ? componentFilter === 'COMPONENT_1'
      ? 621
      : componentFilter === 'COMPONENT_2'
        ? 550
        : 1171
    : scopedHouseholds.length;

  const weegValue = isHistoricalView ? 550 : totalFemaleWeegDemo;
  const cbhiValue = isHistoricalView ? 437 : demoCbhiTotal;
  const weegProgressPct = isHistoricalView
    ? 100
    : Math.min(100, Math.round((totalFemaleWeegDemo / 550) * 100));

  // Image 3 horizontal period strip + dual smooth area/line chart data
  const sriSeries = useMemo(() => {
    if (isHistoricalView) {
      return [
        { code: 'P1', label: 'Q4 2024', c1: 38, c2: 34 },
        { code: 'P2', label: 'Q1 2025', c1: 45, c2: 40 },
        { code: 'P3', label: 'Q2 2025', c1: 52, c2: 47 },
        { code: 'P4', label: 'Q3 2025', c1: 60, c2: 55 },
        { code: 'P5', label: 'Q4 2025', c1: 68, c2: 61 },
        { code: 'P6', label: 'Q1 2026', c1: 74, c2: 66 },
        { code: 'P7', label: 'Q2 2026', c1: 79, c2: 71 },
      ];
    }
    return [
      { code: 'Q1', label: 'Q1 2026', c1: 62, c2: 58 },
      { code: 'Q2', label: 'Q2 2026', c1: 66, c2: 61 },
      { code: 'Q3', label: 'Q3 2026', c1: 68, c2: 63 },
      { code: 'Q4', label: 'Q4 2026', c1: 72, c2: 67 },
      { code: 'Q5', label: 'Q1 2027', c1: 75, c2: 70 },
    ];
  }, [isHistoricalView]);

  const activePeriodPoint = sriSeries[Math.min(selectedPeriodIdx, sriSeries.length - 1)];

  // Image 1 multi-bar site breakdown & savings vs loans comparison
  const siteBarData = useMemo(() => {
    return mapSites.map((site) => {
      const hhCount = households.filter((h) => h.subcity === site).length;
      const grpCount = savingsGroups.filter((g) => g.location === site).length;
      return {
        name: site.length > 10 ? site.split(' ')[0] : site,
        Households: hhCount,
        Groups: grpCount,
      };
    });
  }, [mapSites, households, savingsGroups]);

  const savingsVsLoansData = useMemo(() => {
    return scopedGroups.slice(0, 6).map((g) => ({
      name: g.name.split(' ')[0].slice(0, 8),
      Savings: Math.round(g.total_savings_etb / 1000),
      Loans: Math.round(g.loans_disbursed_etb / 1000),
    }));
  }, [scopedGroups]);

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
  const siteSriVals = siteHouseholds
    .map((h) => h.sri_score)
    .filter((v): v is number => v !== null);
  const siteAvgSri = siteSriVals.length
    ? Math.round(siteSriVals.reduce((a, b) => a + b, 0) / siteSriVals.length)
    : 0;
  const siteSavings = siteGroups.reduce((s, g) => s + g.total_savings_etb, 0);

  const pendingApprovals = approvals
    .filter((a) => a.status === 'PENDING')
    .filter((a) => (componentFilter === 'ALL' ? true : a.component === componentFilter))
    .slice(0, 3);

  const featuredGroups = scopedGroups.slice(0, 3);

  const ledgerRows = useMemo(() => {
    if (componentFilter === 'COMPONENT_1') {
      return savingsGroups
        .filter((g) => g.component === 'COMPONENT_1')
        .slice(0, 5)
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
        if (g.maturity_stage === 'Needs Support') existing.needsReview = true;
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

  // Band 1: Image 1 dense executive KPI strip items
  const kpiStripItems = [
    {
      label: 'Households',
      value: hhValue.toLocaleString(),
      sub: isHistoricalView ? 'Hist. 2024–26' : `Target ${NEW_PROGRAMME_CONFIG.c1_target_households}`,
      trend: 'up' as const,
      icon: Home,
      to: '/beneficiaries',
    },
    {
      label: 'Women in WEEG',
      value: weegValue.toLocaleString(),
      sub: `${weegProgressPct}% of 550`,
      trend: 'up' as const,
      icon: Users,
      to: '/finance',
    },
    {
      label: 'WEEG Groups',
      value: scopedGroups.length,
      sub: 'Active units',
      trend: 'neutral' as const,
      icon: Layers,
      to: '/finance',
    },
    {
      label: 'Savings (ETB)',
      value: isHistoricalView ? '1.06M+' : formatCompactETB(totalSavingsDemo),
      sub: openReconciliationCount > 0 ? 'Disputed ref' : 'Demo ledger',
      trend: openReconciliationCount > 0 ? ('down' as const) : ('up' as const),
      icon: Coins,
      to: '/finance',
    },
    {
      label: 'Loans Repaid',
      value: `${repaidRatePct}%`,
      sub: `${formatCompactETB(totalRepaidDemo)} ETB`,
      trend: repaidRatePct >= 65 ? ('up' as const) : ('down' as const),
      icon: Wallet,
      to: '/finance',
    },
    {
      label: 'Avg SRI Score',
      value: `${avgSriScore}%`,
      sub: `${sriValues.length} scored`,
      trend: avgSriScore >= 60 ? ('up' as const) : ('neutral' as const),
      icon: TrendingUp,
      to: '/sri',
    },
    {
      label: 'CBHI Enrolled',
      value: cbhiValue.toLocaleString(),
      sub: isHistoricalView ? 'Disputed ref' : 'Demo cycle',
      trend: openReconciliationCount > 0 ? ('down' as const) : ('up' as const),
      icon: Plus,
      to: '/education-health',
    },
    {
      label: 'Approvals',
      value: pendingApprovalCount,
      sub: 'Human gate',
      trend: pendingApprovalCount > 0 ? ('down' as const) : ('up' as const),
      icon: CheckSquare,
      to: '/approvals',
    },
    {
      label: 'Open Disputes',
      value: openReconciliationCount,
      sub: 'Reconcile',
      trend: openReconciliationCount > 0 ? ('down' as const) : ('up' as const),
      icon: GitCompare,
      to: '/data-quality',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11.5px] font-medium text-[#7C8DA6]">
            Embassy of the Kingdom of the Netherlands · {isHistoricalView ? 'Historical ref (2024–2026)' : 'Illustrative demo data'} · WEEG only
          </div>
          <h1 className="text-[24px] sm:text-[26px] font-extrabold text-[#F8FAFC] tracking-[-0.025em] leading-tight mt-0.5">
            {t(language, 'overviewTitle')}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/ontology')}
            className="h-9 px-3.5 rounded-[10px] border border-[#232B3B] bg-[#131722] hover:border-[#A78BFA]/60 text-[12.5px] font-semibold text-[#E2E8F0] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Network className="w-3.5 h-3.5 text-[#A78BFA]" />
            Knowledge Graph
          </button>
          <button
            type="button"
            onClick={() => navigate('/intake')}
            className="h-9 px-3.5 rounded-[10px] bg-[#2D52A2] hover:bg-[#3B64C0] text-white text-[12.5px] font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap ring-1 ring-[#F47B20]/40"
          >
            <UserPlus className="w-3.5 h-3.5" />
            New Intake
          </button>
        </div>
      </div>

      {/* BAND 1 (Image 1 signature): Dense Executive KPI Strip with Hairline Dividers */}
      <section aria-label="Key performance strip" className="mignote-card overflow-x-auto">
        <div className="grid grid-cols-3 md:grid-cols-5 xl:grid-cols-9 divide-y md:divide-y-0 md:divide-x divide-[#232B3B] min-w-[680px]">
          {kpiStripItems.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <button
                key={kpi.label}
                type="button"
                onClick={() => navigate(kpi.to)}
                className="p-3.5 text-left hover:bg-[#161B26] transition-colors flex flex-col justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <Icon className="w-4 h-4 text-[#A5B4C9] shrink-0" />
                  <span className="text-[20px] font-extrabold font-mono tabular-nums text-[#F5C451] leading-none">
                    {kpi.value}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10.5px] font-medium truncate">
                  {kpi.trend === 'up' && <ArrowUpRight className="w-3 h-3 text-[#34D399] shrink-0" />}
                  {kpi.trend === 'down' && <ArrowDownRight className="w-3 h-3 text-[#F87171] shrink-0" />}
                  <span
                    className={
                      kpi.trend === 'up'
                        ? 'text-[#34D399]'
                        : kpi.trend === 'down'
                          ? 'text-[#F87171]'
                          : 'text-[#7C8DA6]'
                    }
                  >
                    {kpi.sub}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-[#CBD5E1] pt-1 border-t border-[#1D2433] truncate">
                  {kpi.label}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* BAND 2 (Image 3 signature): Smooth Area Statistics + Ongoing Dot-Matrix Cards | Right Rail + Gradient KPI */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left Main Analytics Column */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          {/* Smooth Curved Dual-Series Area Statistics Card */}
          <section className="mignote-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold text-[#F8FAFC] leading-tight">
                  Self-Reliance Statistics
                </h2>
                <p className="text-[11.5px] text-[#7C8DA6] mt-0.5">
                  {activePeriodPoint.label} · C1 Addis Ababa {activePeriodPoint.c1}% · C2 Debre Birhan {activePeriodPoint.c2}%
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-[10px] bg-[#0B0E15] border border-[#232B3B]">
                {(
                  [
                    ['ALL', 'All'],
                    ['COHORT_2', 'Cohort 2'],
                    ['COHORT_3', 'Cohort 3'],
                    ['HIST_2024_2026', 'Hist. 24–26'],
                  ] as Array<[CohortId, string]>
                ).map(([cid, label]) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setCohortFilter(cid)}
                    className={`px-2.5 py-1 rounded-[7px] text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      cohortFilter === cid
                        ? 'bg-[#232B3B] text-[#F8FAFC]'
                        : 'text-[#7C8DA6] hover:text-[#E2E8F0]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Horizontal Period Strip (Image 3 calendar-strip motif) */}
            <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
              {sriSeries.map((pt, idx) => {
                const isActive = idx === Math.min(selectedPeriodIdx, sriSeries.length - 1);
                return (
                  <button
                    key={pt.code}
                    type="button"
                    onClick={() => setSelectedPeriodIdx(idx)}
                    className={`py-2 px-1 rounded-[10px] text-center transition-colors border cursor-pointer ${
                      isActive
                        ? 'bg-[#2D52A2] text-white border-[#F47B20]/60 shadow-[0_6px_16px_rgba(45,82,162,0.35)]'
                        : 'bg-[#151A25] text-[#CBD5E1] border-[#232B3B] hover:border-[#3A4660]'
                    }`}
                  >
                    <div className="text-[13px] font-extrabold font-mono tabular-nums leading-none">
                      {pt.c1}%
                    </div>
                    <div className={`text-[10px] mt-1 ${isActive ? 'text-[#0B0E14]/75 font-semibold' : 'text-[#7C8DA6]'}`}>
                      {pt.label}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Smooth Lavender Area + Dashed Gold Curve */}
            <div className="h-[225px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={sriSeries} margin={{ top: 10, right: 12, left: -18, bottom: 2 }}>
                  <defs>
                    <linearGradient id="obsidianVioletWave" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B6FD4" stopOpacity={0.44} />
                      <stop offset="100%" stopColor="#2D52A2" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1E2534" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#7C8DA6' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#7C8DA6' }}
                  />
                  <Tooltip content={<DarkTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="c1"
                    name="C1 Addis Ababa (%)"
                    stroke="#5B8CF5"
                    strokeWidth={2.5}
                    fill="url(#obsidianVioletWave)"
                    activeDot={{ r: 5, fill: '#3B6FD4', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="c2"
                    name="C2 Debre Birhan (%)"
                    stroke="#F47B20"
                    strokeWidth={2.2}
                    strokeDasharray="5 4"
                    dot={false}
                    activeDot={{ r: 5, fill: '#F47B20', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Ongoing WEEG Groups — Dot-Matrix Cards Row (Image 3 signature) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#F8FAFC]">Ongoing WEEG Groups</h2>
              <button
                type="button"
                onClick={() => navigate('/finance')}
                className="text-[12px] font-semibold text-[#A78BFA] hover:underline inline-flex items-center gap-1"
              >
                Open WEEG ledger <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {featuredGroups.length === 0 ? (
              <div className="mignote-card p-6 text-center text-[13px] text-[#7C8DA6]">
                No WEEG groups match the current filter selection.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {featuredGroups.map((g, idx) => {
                  const repaidPct = g.loans_disbursed_etb
                    ? Math.round((g.loans_repaid_etb / g.loans_disbursed_etb) * 100)
                    : 0;
                  const violetDots = Math.round((repaidPct / 100) * 20);
                  const goldDots = Math.min(8, Math.round((g.female_count / Math.max(g.members_count, 1)) * 8));
                  const monogramBg =
                    idx === 0 ? 'bg-[#A78BFA]/20 text-[#E4D7FF]' : idx === 1 ? 'bg-[#34D399]/20 text-[#6EE7B7]' : 'bg-[#F5C451]/20 text-[#FDE68A]';
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => navigate('/finance')}
                      className="mignote-card mignote-card-interactive p-4 text-left flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-[13px] shrink-0 ${monogramBg}`}>
                          {g.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-bold text-[#F8FAFC] truncate">{g.name}</div>
                          <div className="text-[11px] font-mono text-[#7C8DA6] truncate">{g.location}</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[12px] font-mono tabular-nums">
                        <span className="text-[#34D399] font-bold">{g.members_count} members</span>
                        <span className="text-[#F5C451] font-bold">{formatCompactETB(g.total_savings_etb)} ETB</span>
                      </div>

                      <DotMatrix activeCount={violetDots} secondaryCount={goldDots} />

                      <div className="flex items-center justify-between pt-2 border-t border-[#1F2636] text-[11px] text-[#7C8DA6]">
                        <span className="font-mono">{g.id}</span>
                        <span className="font-semibold text-[#A5B4C9]">Repaid {repaidPct}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Rail (Image 3 signature: Approvals, Agent Status, Gradient Hero KPI Card) */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          {/* Pending Approvals */}
          <section className="mignote-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#F5C451]" />
                <h2 className="text-[15px] font-bold text-[#F8FAFC]">Pending Approvals</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/approvals')}
                className="text-[11.5px] font-semibold text-[#A78BFA] hover:underline"
              >
                View all
              </button>
            </div>
            {pendingApprovals.length === 0 ? (
              <div className="py-4 text-[12px] text-[#7C8DA6] text-center">All approvals cleared.</div>
            ) : (
              <div className="space-y-2">
                {pendingApprovals.map((apr) => {
                  const isProtected = apr.request_type === 'PROTECTION_WORKFLOW_TASK';
                  const canReview = !isProtected || permissions.canAccessVault;
                  return (
                    <div
                      key={apr.id}
                      className="rounded-[10px] bg-[#161B26] border border-[#232B3B] px-3 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-[12px] font-mono font-bold text-[#F8FAFC]">{apr.id}</div>
                        <div className="text-[11px] text-[#7C8DA6] truncate">
                          {isProtected && !canReview ? 'Protected review task' : apr.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canReview}
                        onClick={() => {
                          setReviewItem(apr);
                          setDecisionReason('');
                        }}
                        className="px-2.5 py-1 rounded-[7px] bg-[#2D52A2] hover:bg-[#3B64C0] text-white text-[11px] font-bold disabled:opacity-35 shrink-0"
                      >
                        Review
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Agent Activity */}
          <section className="mignote-card p-4 space-y-2.5 flex-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#A78BFA]" />
                <h2 className="text-[15px] font-bold text-[#F8FAFC]">Agent Activity</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/agents')}
                className="text-[11.5px] font-semibold text-[#A78BFA] hover:underline"
              >
                Logs
              </button>
            </div>
            <div className="space-y-2">
              {AGENT_DIRECTORY.map((agent) => {
                const latest = agentRuns.find((r) => r.agent_id === agent.id);
                const tag = latest
                  ? latest.status === 'COMPLETED'
                    ? formatRelativeTime(latest.timestamp)
                    : 'ERR'
                  : 'READY';
                const tagCls = latest
                  ? latest.status === 'COMPLETED'
                    ? 'bg-[#34D399]/18 text-[#34D399]'
                    : 'bg-[#F87171]/18 text-[#F87171]'
                  : 'bg-[#F5C451]/18 text-[#F5C451]';
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => navigate(agent.route)}
                    className="w-full rounded-[10px] bg-[#161B26] border border-[#232B3B] hover:border-[#36435C] px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[#F8FAFC] truncate">{agent.name}</div>
                      <div className="text-[10.5px] text-[#7C8DA6] truncate">{agent.roleNote}</div>
                    </div>
                    <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${tagCls}`}>
                      {tag}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Signature Gradient Hero KPI Card (JeCCDO Cobalt → Tangerine) */}
          <button
            type="button"
            onClick={() => navigate('/beneficiaries')}
            className="signature-gradient-card rounded-[16px] p-5 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11.5px] font-bold text-white/85">
              <span>{isHistoricalView ? 'Historical Reference' : 'Programme Reach'}</span>
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div className="text-[38px] font-extrabold font-mono tabular-nums tracking-[-0.03em] leading-none mt-3 text-white">
              +{hhValue.toLocaleString()}
            </div>
            <div className="text-[12.5px] font-bold text-white/95 mt-1.5">
              Right holders reached · {weegValue} women in WEEG
            </div>
            <div className="text-[11px] font-medium text-white/80 mt-2">
              Protection referrals (suppressed): {smallCellSuppress(aggregatedProtectionStats.referred)}
            </div>
          </button>
        </div>
      </div>

      {/* BAND 3 (Image 1 signature): Multi-Gauge & Comparison Visualization Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <section className="mignote-card p-4 flex flex-col">
          <h3 className="text-[13px] font-bold text-[#F8FAFC] mb-2">
            Sites · Households &amp; Groups
          </h3>
          <div className="h-44 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={siteBarData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="#1E2534" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#7C8DA6' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#7C8DA6' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<DarkTooltip />} />
                <Bar dataKey="Households" fill="#38BDF8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Groups" fill="#34D399" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="mignote-card p-4 flex flex-col">
          <h3 className="text-[13px] font-bold text-[#F8FAFC] mb-1">WEEG Participation Rate</h3>
          <RingGauge
            pct={weegProgressPct}
            color="#38BDF8"
            label="of 550"
            sub={`${weegValue.toLocaleString()} women enrolled`}
          />
        </section>

        <section className="mignote-card p-4 flex flex-col">
          <h3 className="text-[13px] font-bold text-[#F8FAFC] mb-1">Loan Repayment Progress</h3>
          <SemiGauge
            pct={repaidRatePct}
            color="#F5C451"
            caption={`ETB ${formatCompactETB(totalRepaidDemo)} repaid of ${formatCompactETB(totalLoansDemo)}`}
          />
        </section>

        <section className="mignote-card p-4 flex flex-col">
          <h3 className="text-[13px] font-bold text-[#F8FAFC] mb-2">
            Savings vs Loans (ETB K)
          </h3>
          <div className="h-44 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={savingsVsLoansData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="#1E2534" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#7C8DA6' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#7C8DA6' }} axisLine={false} tickLine={false} />
                <Tooltip content={<DarkTooltip />} />
                <Bar dataKey="Savings" fill="#38BDF8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Loans" fill="#F87171" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* BAND 4 (Image 2 signature): Obsidian Dotted Site Intelligence Map + Inspector */}
      <section className="mignote-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1F2636] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#38BDF8]" />
            <div>
              <h2 className="text-[15px] font-bold text-[#F8FAFC]">
                Site Intelligence · {effectiveMapCity === 'DEBRE_BIRHAN' ? 'Debre Birhan (C2)' : 'Addis Ababa (C1)'}
              </h2>
              <p className="text-[11px] text-[#7C8DA6]">
                Column height reflects site households · Click any pin to inspect live figures
              </p>
            </div>
          </div>

          {componentFilter === 'ALL' && (
            <div className="inline-flex rounded-[9px] border border-[#232B3B] bg-[#0B0E15] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setMapCity('DEBRE_BIRHAN');
                  setSelectedLocation(null);
                }}
                className={`px-3 py-1 rounded-[7px] text-[11px] font-semibold transition-colors ${
                  effectiveMapCity === 'DEBRE_BIRHAN' ? 'bg-[#2D52A2] text-white' : 'text-[#7C8DA6] hover:text-[#F8FAFC]'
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
                className={`px-3 py-1 rounded-[7px] text-[11px] font-semibold transition-colors ${
                  effectiveMapCity === 'ADDIS_ABABA' ? 'bg-[#2D52A2] text-white' : 'text-[#7C8DA6] hover:text-[#F8FAFC]'
                }`}
              >
                Addis Ababa
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Dotted canvas with vertical glowing columns */}
          <div className="lg:col-span-8 site-dot-matrix p-4 relative min-h-[250px]">
            <svg viewBox="0 0 720 250" className="w-full h-[230px]" role="img" aria-label="Site intelligence column map">
              <defs>
                <linearGradient id="colBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E0F2FE" />
                  <stop offset="35%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.1" />
                </linearGradient>
                <linearGradient id="colAmber" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FEF3C7" />
                  <stop offset="35%" stopColor="#F5C451" />
                  <stop offset="100%" stopColor="#F5C451" stopOpacity="0.1" />
                </linearGradient>
                <linearGradient id="colCoral" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FEE2E2" />
                  <stop offset="35%" stopColor="#F87171" />
                  <stop offset="100%" stopColor="#F87171" stopOpacity="0.1" />
                </linearGradient>
              </defs>

              {/* Soft connecting arcs */}
              <path
                d={`M ${siteCoords[0].x} ${siteCoords[0].y} Q ${(siteCoords[0].x + siteCoords[1].x) / 2} 65 ${siteCoords[1].x} ${siteCoords[1].y} T ${siteCoords[3].x} ${siteCoords[3].y}`}
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.22"
                strokeDasharray="4 4"
              />

              {mapSites.map((siteName, idx) => {
                const pos = siteCoords[idx] || { x: 180 + idx * 120, y: 150 };
                const hhCount = households.filter((h) => h.subcity === siteName).length;
                const grpAlert = savingsGroups.some(
                  (g) => g.location === siteName && g.maturity_stage === 'Needs Support'
                );
                const isSelected = activeSite === siteName;
                const colHeight = Math.max(44, Math.min(110, 38 + hhCount * 14));
                const grad = grpAlert ? 'url(#colCoral)' : isSelected ? 'url(#colAmber)' : 'url(#colBlue)';

                return (
                  <g
                    key={siteName}
                    onClick={() => setSelectedLocation((prev) => (prev === siteName ? null : siteName))}
                    className="cursor-pointer"
                  >
                    {/* Base halo */}
                    <ellipse
                      cx={pos.x}
                      cy={pos.y + 42}
                      rx={isSelected ? 28 : 20}
                      ry={7}
                      fill={grpAlert ? '#F87171' : isSelected ? '#F5C451' : '#38BDF8'}
                      opacity={isSelected ? 0.3 : 0.16}
                    />
                    {/* Luminous vertical column */}
                    <rect
                      x={pos.x - 6}
                      y={pos.y + 42 - colHeight}
                      width={12}
                      height={colHeight}
                      rx={3}
                      fill={grad}
                    />
                    <rect
                      x={pos.x + 9}
                      y={pos.y + 42 - colHeight * 0.65}
                      width={6}
                      height={colHeight * 0.65}
                      rx={2}
                      fill={grad}
                      opacity={0.55}
                    />
                    {/* Callout label */}
                    <line
                      x1={pos.x}
                      y1={pos.y + 42 - colHeight}
                      x2={pos.x + 22}
                      y2={pos.y + 42 - colHeight - 16}
                      stroke={isSelected ? '#F5C451' : '#64748B'}
                      strokeWidth="1"
                    />
                    <text
                      x={pos.x + 26}
                      y={pos.y + 42 - colHeight - 18}
                      fill={isSelected ? '#F5C451' : '#F1F5F9'}
                      fontSize="11.5"
                      fontWeight="700"
                    >
                      {siteName}
                    </text>
                    <text
                      x={pos.x + 26}
                      y={pos.y + 42 - colHeight - 5}
                      fill="#7C8DA6"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {hhCount} HH{grpAlert ? ' · WATCH' : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Embedded Site Intelligence Inspector Panel */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#1F2636] bg-[#0F131C] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[#7C8DA6]">
                  {activeSite ? 'SELECTED SITE' : 'CITY AGGREGATE'}
                </span>
                {activeSite && (
                  <button
                    type="button"
                    onClick={() => setSelectedLocation(null)}
                    className="text-[11px] font-semibold text-[#A78BFA] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              <h3 className="text-[18px] font-bold text-[#F8FAFC]">
                {activeSite || (effectiveMapCity === 'DEBRE_BIRHAN' ? 'Debre Birhan · All 4 Kebeles' : 'Addis Ababa · All 4 Subcities')}
              </h3>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#1F2636]">
                <div>
                  <div className="text-[11px] text-[#7C8DA6]">Households</div>
                  <div className="text-[22px] font-extrabold font-mono tabular-nums text-[#F5C451]">
                    {siteHouseholds.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#7C8DA6]">WEEG Groups</div>
                  <div className="text-[22px] font-extrabold font-mono tabular-nums text-[#34D399]">
                    {siteGroups.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#7C8DA6]">Avg SRI</div>
                  <div className="text-[20px] font-bold font-mono tabular-nums text-[#A78BFA]">
                    {siteAvgSri}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#7C8DA6]">Savings</div>
                  <div className="text-[18px] font-bold font-mono tabular-nums text-[#38BDF8]">
                    {formatCompactETB(siteSavings)}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/beneficiaries')}
                className="flex-1 h-9 rounded-[9px] bg-[#1A202E] hover:bg-[#242C3F] border border-[#2B354A] text-[12px] font-semibold text-[#F1F5F9]"
              >
                Registry
              </button>
              <button
                type="button"
                onClick={() => navigate('/finance')}
                className="flex-1 h-9 rounded-[9px] bg-[#2D52A2] hover:bg-[#3B64C0] text-white text-[12px] font-bold"
              >
                Open Ledger
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 5: Compact High-Density WEEG & Revolving Fund Ledger */}
      <section className="mignote-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1F2636] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#A78BFA]" />
            <h2 className="text-[15px] font-bold text-[#F8FAFC]">WEEG &amp; Revolving Fund Ledger</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/finance')}
            className="text-[12px] font-semibold text-[#A78BFA] hover:underline inline-flex items-center gap-1"
          >
            Full ledger <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px] border-collapse">
            <thead>
              <tr className="bg-[#151A25] text-left text-[#7C8DA6] border-b border-[#1F2636]">
                <th className="px-5 py-2.5 font-semibold whitespace-nowrap">Group / CBO Union</th>
                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Members</th>
                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Savings (ETB)</th>
                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Loans (ETB)</th>
                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Repaid</th>
                <th className="px-3 py-2.5 font-semibold text-center whitespace-nowrap">Status</th>
                <th className="w-8 pr-4" aria-hidden="true" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C2332]">
              {ledgerRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => navigate('/finance')}
                  className="group hover:bg-[#161B26] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3 font-semibold text-[#F8FAFC] whitespace-nowrap">{row.name}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#A5B4C9]">{row.members}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#F5C451] font-semibold">
                    {formatETB(row.savings).replace('ETB ', '')}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#94A3B8]">
                    {formatETB(row.loans).replace('ETB ', '')}
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2 justify-end">
                      <div className="w-12 h-1.5 rounded-full bg-[#1E2534] overflow-hidden hidden sm:block">
                        <div
                          className={`h-full rounded-full ${row.needsReview ? 'bg-[#F5C451]' : 'bg-[#34D399]'}`}
                          style={{ width: `${Math.min(100, row.repaidPct)}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-[12px] text-[#E2E8F0]">{row.repaidPct}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <StatusLabel variant={row.needsReview ? 'amber' : 'green'}>
                      {row.needsReview ? 'Review' : 'Active'}
                    </StatusLabel>
                  </td>
                  <td className="pr-4 text-right">
                    <ChevronRight className="w-4 h-4 text-[#5B6B85] group-hover:text-[#A78BFA] inline-block" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Review Decision Modal */}
      {reviewItem && (
        <ModalShell
          title={reviewItem.title}
          subtitle={`${reviewItem.id} · ${reviewItem.request_type}`}
          onClose={() => setReviewItem(null)}
        >
          <div className="p-3.5 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[12.5px] space-y-2">
            <div>
              <span className="font-semibold text-[#F8FAFC]">Requesting Officer:</span>{' '}
              <span className="text-[#A5B4C9]">{reviewItem.requesting_officer}</span>
            </div>
            <div>
              <span className="font-semibold text-[#F8FAFC]">Agent Recommendation:</span>{' '}
              <span className="text-[#A5B4C9]">{reviewItem.agent_recommendation}</span>
            </div>
            <div>
              <span className="font-semibold text-[#F8FAFC]">Evidence:</span>{' '}
              <span className="text-[#A5B4C9]">{reviewItem.supporting_evidence.join(', ')}</span>
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-[12px] font-semibold text-[#CBD5E1] mb-1.5">
              Decision Reason (mandatory for Reject, Override, or Request Info)
            </label>
            <textarea
              rows={3}
              value={decisionReason}
              onChange={(e) => setDecisionReason(e.target.value)}
              placeholder="Enter justification for audit trail..."
              className="w-full px-3 py-2 text-[13px] rounded-[10px] border border-[#283246] bg-[#141925] text-[#F1F5F9] placeholder:text-[#6B7E99] focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/25 focus:border-[#A78BFA]"
            />
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => handleDecision('INFO_REQUESTED')}
              disabled={!decisionReason.trim()}
              className="px-3.5 py-2 text-[12px] font-semibold rounded-[9px] border border-[#283246] bg-[#161B26] text-[#CBD5E1] hover:bg-[#1E2534] disabled:opacity-45"
            >
              {t(language, 'requestInfo')}
            </button>
            <button
              type="button"
              onClick={() => handleDecision('REJECTED')}
              disabled={!decisionReason.trim()}
              className="px-3.5 py-2 text-[12px] font-semibold rounded-[9px] border border-[#F87171]/35 bg-[#F87171]/15 text-[#FCA5A5] hover:bg-[#F87171]/25 disabled:opacity-45"
            >
              {t(language, 'reject')}
            </button>
            <button
              type="button"
              onClick={() => handleDecision('APPROVED')}
              className="px-4 py-2 text-[12px] font-bold rounded-[9px] bg-[#34D399] text-[#0B0E14] hover:bg-[#6EE7B7] inline-flex items-center gap-1.5"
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
