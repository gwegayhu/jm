import React, { useEffect, useMemo, useState } from 'react';
import { Download, Calculator, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { SectionCard, StatusLabel } from '../components/SharedUI';
import { exportToCsv } from '../utils/exportUtils';
import { ROLE_META } from '../i18n/translations';

interface C1SeedIndicator {
  id: string;
  indicator: string;
  year_1_pct: number;
  year_2_pct: number;
  year_3_status: string;
  baseline_status: string;
  sri_domain: string | null;
  flag?: string;
  source_ref: string;
  status: string;
}

interface C2SeedTarget {
  id: string;
  item: string;
  target: string;
  flag?: string;
  source_ref: string;
  status: 'PROPOSED_PENDING_APPROVAL' | 'DISPUTED';
}

interface Phase1HistoricalRow {
  measure: string;
  value: string;
  scope: string;
  status: string;
}

interface IndicatorApiPayload {
  component_1: C1SeedIndicator[];
  component_2: C2SeedTarget[];
  phase_1_historical: Phase1HistoricalRow[];
  partner_cbos: string[];
  institution_aliases: {
    schools_phase_1: Array<{ official_pending: string; aliases: string[] }>;
    health_centres_phase_1: Array<{ official_pending: string; aliases: string[] }>;
  };
  note: string;
}

interface RatioCalcResult {
  indicator_code: string;
  version: string;
  status: 'CALCULATED' | 'NOT_CALCULABLE';
  value_pct: number | null;
  summed_numerator: number;
  summed_denominator: number;
  coverage_pct: number | null;
  reason?: string;
}

export const MELLogFrame: React.FC = () => {
  const { logframeIndicators, componentFilter, periodFilter, role, authFetch } = useMignote();
  const [localComp, setLocalComp] = useState<'ALL' | 'COMPONENT_1' | 'COMPONENT_2'>(componentFilter);
  const [activeTab, setActiveTab] = useState<'LOGFRAME' | 'C1_SEED' | 'C2_SEED' | 'PHASE1' | 'CALC'>('LOGFRAME');
  const [seedData, setSeedData] = useState<IndicatorApiPayload | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);

  // Deterministic ratio-of-totals calculator state (§42)
  const [calcCode, setCalcCode] = useState('C1-IND-02');
  const [expectedRecords, setExpectedRecords] = useState(2);
  const [baselineAvailable, setBaselineAvailable] = useState(true);
  const [rows, setRows] = useState<Array<{ numerator: number; denominator: number }>>([
    { numerator: 15, denominator: 20 },
    { numerator: 40, denominator: 100 },
  ]);
  const [calcResult, setCalcResult] = useState<RatioCalcResult | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  useEffect(() => {
    let active = true;
    authFetch('/api/indicators')
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load Part XXII seeded indicators.');
        return (await res.json()) as IndicatorApiPayload;
      })
      .then((data) => {
        if (active) setSeedData(data);
      })
      .catch((err) => {
        if (active) setSeedError((err as Error).message);
      });
    return () => {
      active = false;
    };
  }, [authFetch]);

  const filtered = useMemo(
    () => logframeIndicators.filter((i) => localComp === 'ALL' || i.component === localComp),
    [logframeIndicators, localComp]
  );

  const runRatioCalc = async (override?: {
    rows?: Array<{ numerator: number; denominator: number }>;
    baseline_available?: boolean;
    expected_records?: number;
  }) => {
    const nextRows = override?.rows ?? rows;
    const nextBaseline = override?.baseline_available ?? baselineAvailable;
    const nextExpected = override?.expected_records ?? expectedRecords;
    if (override?.rows) setRows(nextRows);
    if (override?.baseline_available !== undefined) setBaselineAvailable(nextBaseline);
    if (override?.expected_records !== undefined) setExpectedRecords(nextExpected);

    setCalcLoading(true);
    try {
      const res = await authFetch('/api/indicators/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          indicator_code: calcCode.trim() || 'CUSTOM-IND',
          version: 'v1.0',
          rows: nextRows,
          expected_records: nextExpected,
          baseline_available: nextBaseline,
        }),
      });
      if (!res.ok) throw new Error('Calculation failed.');
      setCalcResult((await res.json()) as RatioCalcResult);
    } catch (err) {
      setSeedError((err as Error).message);
    } finally {
      setCalcLoading(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'mignote_annex_v_logframe.csv',
      ['Code', 'Component', 'Outcome', 'Indicator', 'Baseline', 'Year I', 'Year II', 'Year III', 'Historical Actual', 'Current Actual', 'Numerator', 'Denominator', 'Source', 'Status'],
      filtered.map((i) => [
        i.code,
        i.component,
        i.outcome,
        i.indicator,
        i.baseline,
        i.year1_target,
        i.year2_target,
        i.year3_target,
        i.historical_actual,
        i.current_actual,
        i.numerator ?? '',
        i.denominator ?? '',
        i.data_source,
        i.verification_status,
      ]),
      {
        title: 'Annex V LogFrame Export',
        component: localComp,
        reportingPeriod: periodFilter,
        dataStatus: 'MIXED HISTORICAL & DEMO — CHECK ROW STATUS',
        responsibleOfficer: ROLE_META[role].short,
        sourceRef: 'DOC-002 / ANNEX-V',
      }
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
            MEL &amp; Annex V Results LogFrame
          </h1>
          <p className="text-[13px] text-[#7C8DA6] mt-1">
            Original definitions preserved alongside Part XXII seeded indicators (§37–39) and the deterministic ratio-of-totals engine (§42).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'LOGFRAME' && (
            <>
              <div className="flex bg-[#1A2130] p-1 rounded-[10px] border border-[#232B3B]">
                {(['ALL', 'COMPONENT_1', 'COMPONENT_2'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setLocalComp(c)}
                    className={`px-3 py-1 text-[12px] font-medium rounded-[8px] whitespace-nowrap ${
                      localComp === c ? 'bg-[#11151E] text-[#F8FAFC] shadow-xs' : 'text-[#7C8DA6]'
                    }`}
                  >
                    {c === 'ALL' ? 'All' : c === 'COMPONENT_1' ? 'C1 Addis Ababa' : 'C2 Debre Birhan'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleExport}
                className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[12px] font-medium inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tab Bar */}
      <div className="inline-flex flex-wrap bg-[#1A2130] p-1 rounded-[10px] border border-[#283144] gap-0.5">
        {(
          [
            ['LOGFRAME', 'Annex V LogFrame'],
            ['C1_SEED', `C1 Indicators §37 (${seedData?.component_1.length ?? 22})`],
            ['C2_SEED', `C2 Targets §38 (${seedData?.component_2.length ?? 14})`],
            ['PHASE1', 'Phase 1 Historical & Entities (§39)'],
            ['CALC', 'Ratio Engine (§42)'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-[8px] whitespace-nowrap transition-all ${
              activeTab === id ? 'bg-[#6D28D9] text-white shadow-xs' : 'text-[#A5B4C9] hover:text-[#F8FAFC]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {seedError && (
        <div className="p-3 rounded-[10px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#F5C451] text-[12.5px] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{seedError}</span>
        </div>
      )}

      {activeTab === 'LOGFRAME' && (
        <SectionCard className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead className="bg-[#161B26] border-b border-[#232B3B] text-left text-[#7C8DA6]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Code / Hierarchy</th>
                  <th className="py-2.5 px-3 font-medium">Indicator &amp; Source Definition</th>
                  <th className="py-2.5 px-3 font-medium text-right">Baseline</th>
                  <th className="py-2.5 px-3 font-medium text-right">Y1 / Y2 / Y3 Targets</th>
                  <th className="py-2.5 px-3 font-medium text-right">Hist. Actual</th>
                  <th className="py-2.5 px-3 font-medium text-right">Current</th>
                  <th className="py-2.5 px-4 font-medium text-right">Audit Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2534]">
                {filtered.map((ind) => (
                  <tr key={ind.id} className="hover:bg-[#161B26] align-top">
                    <td className="py-3 px-4 min-w-[140px]">
                      <div className="font-mono font-semibold text-[#F8FAFC]">{ind.code}</div>
                      <div className="text-[11px] text-[#7C8DA6] mt-0.5">
                        {ind.component === 'COMPONENT_1' ? 'C1 · EOTC-DICAC' : 'C2 · JeCCDO'}
                      </div>
                      <div className="text-[10.5px] text-[#94A3B8] mt-1">{ind.collection_frequency}</div>
                    </td>
                    <td className="py-3 px-3 max-w-[360px]">
                      <div className="font-medium text-[#F8FAFC]">{ind.indicator}</div>
                      <div className="text-[11px] text-[#7C8DA6] mt-1">{ind.definition}</div>
                      <div className="text-[10.5px] font-mono text-[#7C8DA6] mt-1">
                        {ind.source_ref} · {ind.responsible_officer}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#A5B4C9]">
                      {ind.baseline}
                    </td>
                    <td className="py-3 px-3 text-right text-[11px] font-mono text-[#A5B4C9] space-y-0.5">
                      <div>Y1: {ind.year1_target}</div>
                      <div>Y2: {ind.year2_target}</div>
                      <div>Y3: {ind.year3_target}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#34D399]">
                      {ind.historical_actual}
                      {ind.numerator !== null && ind.denominator !== null && (
                        <div className="text-[10px] text-[#7C8DA6] font-normal">
                          {ind.numerator}/{ind.denominator}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[11.5px] text-[#A5B4C9]">
                      {ind.current_actual}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {ind.reconciliation_flag === 'MISSING_DENOMINATOR' ? (
                        <StatusLabel variant="amber" icon="warn">Denominator Req.</StatusLabel>
                      ) : ind.reconciliation_flag === 'RECONCILIATION_REQUIRED' ? (
                        <StatusLabel variant="amber" icon="warn">Reconcile</StatusLabel>
                      ) : ind.reconciliation_flag === 'FIELD_VERIFICATION_REQUIRED' ? (
                        <StatusLabel variant="blue" icon="info">Verify Field</StatusLabel>
                      ) : (
                        <StatusLabel variant="green" icon="check">{ind.verification_status}</StatusLabel>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {activeTab === 'C1_SEED' && (
        <SectionCard
          title="Component 1 Seeded Indicators (Part XXII §37)"
          subtitle="All 22 indicators carry baseline pending and Year III pending until signed agreement verification."
          className="p-0 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead className="bg-[#161B26] border-b border-[#232B3B] text-left text-[#7C8DA6]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">ID</th>
                  <th className="py-2.5 px-3 font-medium">Indicator</th>
                  <th className="py-2.5 px-3 font-medium text-right">Year I</th>
                  <th className="py-2.5 px-3 font-medium text-right">Year II</th>
                  <th className="py-2.5 px-3 font-medium">Year III / Baseline</th>
                  <th className="py-2.5 px-3 font-medium">SRI Domain</th>
                  <th className="py-2.5 px-4 font-medium">Status / Review Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2534]">
                {(seedData?.component_1 ?? []).map((row) => (
                  <tr key={row.id} className="hover:bg-[#161B26] align-top">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#F8FAFC] whitespace-nowrap">{row.id}</td>
                    <td className="py-2.5 px-3 font-medium text-[#F8FAFC] max-w-[300px]">
                      {row.indicator}
                      {row.flag && (
                        <div className="mt-1 text-[11px] text-[#F5C451] bg-[#F5C451]/12 border border-[#F5C451]/35 rounded-[6px] px-2 py-1">
                          {row.flag}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.year_1_pct}%</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.year_2_pct}%</td>
                    <td className="py-2.5 px-3 text-[11px] text-[#7C8DA6] whitespace-nowrap">
                      <div>Year III pending</div>
                      <div>baseline pending</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#A5B4C9] whitespace-nowrap">{row.sri_domain ?? '—'}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <StatusLabel variant={row.flag ? 'amber' : 'slate'}>
                        {row.flag ? 'Review Flag' : 'Provisional'}
                      </StatusLabel>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {activeTab === 'C2_SEED' && (
        <SectionCard
          title="Component 2 Seeded Targets (Part XXII §38)"
          subtitle="Includes discrepancy flags linking directly to the Reconciliation Register."
          className="p-0 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead className="bg-[#161B26] border-b border-[#232B3B] text-left text-[#7C8DA6]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">ID</th>
                  <th className="py-2.5 px-3 font-medium">Target Item</th>
                  <th className="py-2.5 px-3 font-medium">Proposed Target</th>
                  <th className="py-2.5 px-4 font-medium">Status / Discrepancy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2534]">
                {(seedData?.component_2 ?? []).map((row) => (
                  <tr key={row.id} className="hover:bg-[#161B26] align-top">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#F8FAFC] whitespace-nowrap">{row.id}</td>
                    <td className="py-2.5 px-3 font-medium text-[#F8FAFC]">{row.item}</td>
                    <td className="py-2.5 px-3 text-[#CBD5E1]">{row.target}</td>
                    <td className="py-2.5 px-4 max-w-[300px]">
                      <StatusLabel variant={row.status === 'DISPUTED' ? 'amber' : 'slate'}>
                        {row.status === 'DISPUTED' ? 'DISPUTED' : 'PROPOSED'}
                      </StatusLabel>
                      {row.flag && (
                        <div className="mt-1 text-[11px] text-[#F5C451]">{row.flag}</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {activeTab === 'PHASE1' && (
        <div className="space-y-5">
          <div className="p-3.5 rounded-[10px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#FDE68A] text-[12.5px] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F5C451]" />
            <span>
              <strong>Scope Rule (§35.6):</strong> Endline rows tagged <strong>COMPONENT_2_ONLY</strong> cover Debre Birhan / JeCCDO only. Never present Component 2 endline results as whole-programme figures.
            </span>
          </div>

          <SectionCard title="Phase 1 Historical Reference (Part XXII §39)" className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead className="bg-[#161B26] border-b border-[#232B3B] text-left text-[#7C8DA6]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Measure</th>
                    <th className="py-2.5 px-3 font-medium">Reported Value</th>
                    <th className="py-2.5 px-3 font-medium">Scope Tag</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2534]">
                  {(seedData?.phase_1_historical ?? []).map((row) => (
                    <tr key={row.measure} className="hover:bg-[#161B26]">
                      <td className="py-2.5 px-4 font-medium text-[#F8FAFC]">{row.measure}</td>
                      <td className="py-2.5 px-3 font-mono text-[#CBD5E1]">{row.value}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusLabel variant={row.scope === 'COMPONENT_2_ONLY' ? 'amber' : 'blue'}>
                          {row.scope}
                        </StatusLabel>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <StatusLabel variant={row.status === 'DISPUTED' ? 'amber' : 'slate'}>
                          {row.status}
                        </StatusLabel>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectionCard title="Phase 2 Partner CBOs (§35.4)" subtitle="Confirm official legal spellings before contract signing.">
              <ul className="space-y-2 text-[12.5px] text-[#CBD5E1]">
                {(seedData?.partner_cbos ?? []).map((cbo) => (
                  <li key={cbo} className="p-2.5 rounded-[8px] border border-[#232B3B] bg-[#161B26]">
                    {cbo}
                  </li>
                ))}
              </ul>
            </SectionCard>

            <SectionCard title="School &amp; Health Centre Alias Registry (§35.5)" subtitle="Preserves alternate spellings across historical reports for accurate matching.">
              <div className="space-y-3 text-[12.5px]">
                <div>
                  <div className="font-semibold text-[#F8FAFC] mb-1.5">Phase 1 Schools</div>
                  {(seedData?.institution_aliases.schools_phase_1 ?? []).map((s) => (
                    <div key={s.official_pending} className="p-2.5 rounded-[8px] border border-[#232B3B] bg-[#11151E] mb-1.5">
                      <div className="font-medium text-[#F8FAFC]">{s.official_pending}</div>
                      <div className="text-[11px] text-[#7C8DA6]">Aliases: {s.aliases.join(', ')}</div>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="font-semibold text-[#F8FAFC] mb-1.5">Phase 1 Health Centres</div>
                  {(seedData?.institution_aliases.health_centres_phase_1 ?? []).map((h) => (
                    <div key={h.official_pending} className="p-2.5 rounded-[8px] border border-[#232B3B] bg-[#11151E] mb-1.5">
                      <div className="font-medium text-[#F8FAFC]">{h.official_pending}</div>
                      <div className="text-[11px] text-[#7C8DA6]">Aliases: {h.aliases.join(', ')}</div>
                    </div>
                  ))}
                </div>
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      {activeTab === 'CALC' && (
        <SectionCard
          title="Deterministic Ratio-of-Totals Engine (§42)"
          subtitle="Computes summed numerator ÷ summed denominator — never averages percentages. Zero denominator or missing baseline returns NOT_CALCULABLE."
        >
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              type="button"
              onClick={() =>
                void runRatioCalc({
                  rows: [
                    { numerator: 15, denominator: 20 },
                    { numerator: 40, denominator: 100 },
                  ],
                  expected_records: 2,
                  baseline_available: true,
                })
              }
              className="px-3 py-1.5 rounded-[8px] border border-[#283144] bg-[#1A2130] text-[11.5px] font-semibold text-[#F8FAFC] hover:bg-[#222A3C]"
            >
              Preset: Summed Ratio (55/120 = 45.83%, not 57.5%)
            </button>
            <button
              type="button"
              onClick={() =>
                void runRatioCalc({
                  rows: [{ numerator: 0, denominator: 0 }],
                  expected_records: 1,
                  baseline_available: true,
                })
              }
              className="px-3 py-1.5 rounded-[8px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[11.5px] font-semibold text-[#FDE68A]"
            >
              Preset: Zero Denominator → NOT_CALCULABLE
            </button>
            <button
              type="button"
              onClick={() =>
                void runRatioCalc({
                  rows: [{ numerator: 12, denominator: 40 }],
                  expected_records: 2,
                  baseline_available: false,
                })
              }
              className="px-3 py-1.5 rounded-[8px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[11.5px] font-semibold text-[#FDE68A]"
            >
              Preset: Missing Baseline → NOT_CALCULABLE
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-3 text-[12.5px]">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium mb-1">Indicator Code</label>
                  <input
                    value={calcCode}
                    onChange={(e) => setCalcCode(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Expected Records</label>
                  <input
                    type="number"
                    min={0}
                    value={expectedRecords}
                    onChange={(e) => setExpectedRecords(Number(e.target.value))}
                    className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] font-mono"
                  />
                </div>
                <label className="flex items-center gap-2 pt-6 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={baselineAvailable}
                    onChange={(e) => setBaselineAvailable(e.target.checked)}
                  />
                  <span>Baseline Available</span>
                </label>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-[11px] font-medium text-[#7C8DA6]">
                  <span className="col-span-5">Numerator</span>
                  <span className="col-span-5">Denominator</span>
                  <span className="col-span-2" />
                </div>
                {rows.map((r, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="number"
                      value={r.numerator}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, numerator: Number(e.target.value) } : item))
                        )
                      }
                      className="col-span-5 h-9 px-2.5 border border-[#232B3B] rounded-[10px] font-mono"
                    />
                    <input
                      type="number"
                      value={r.denominator}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, denominator: Number(e.target.value) } : item))
                        )
                      }
                      className="col-span-5 h-9 px-2.5 border border-[#232B3B] rounded-[10px] font-mono"
                    />
                    <button
                      type="button"
                      disabled={rows.length <= 1}
                      onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-2 h-9 rounded-[10px] border border-[#232B3B] inline-flex items-center justify-center text-[#7C8DA6] disabled:opacity-35"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRows((prev) => [...prev, { numerator: 0, denominator: 0 }])}
                  className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[12px] font-medium inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Cohort Row
                </button>
                <button
                  type="button"
                  disabled={calcLoading}
                  onClick={() => void runRatioCalc()}
                  className="h-9 px-4 rounded-[10px] bg-[#6D28D9] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Calculator className="w-4 h-4" />
                  {calcLoading ? 'Calculating…' : 'Calculate on Server'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 p-4 rounded-[12px] border border-[#232B3B] bg-[#161B26]">
              <div className="text-[12px] font-semibold text-[#F8FAFC] mb-3">Server Output</div>
              {!calcResult ? (
                <div className="text-[12.5px] text-[#7C8DA6]">
                  Click <strong>Calculate on Server</strong> or pick a preset to verify deterministic ratio-of-totals math.
                </div>
              ) : (
                <div className="space-y-2.5 text-[12.5px]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[#7C8DA6]">{calcResult.indicator_code} ({calcResult.version})</span>
                    <StatusLabel variant={calcResult.status === 'CALCULATED' ? 'green' : 'amber'}>
                      {calcResult.status}
                    </StatusLabel>
                  </div>
                  <div className="text-[28px] font-bold font-mono tabular-nums text-[#F8FAFC]">
                    {calcResult.value_pct !== null ? `${calcResult.value_pct}%` : 'NOT_CALCULABLE'}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#232B3B] font-mono text-[11.5px]">
                    <div>Sum Num: {calcResult.summed_numerator}</div>
                    <div>Sum Den: {calcResult.summed_denominator}</div>
                    <div className="col-span-2">
                      Coverage: {calcResult.coverage_pct !== null ? `${calcResult.coverage_pct}%` : 'N/A'}
                    </div>
                  </div>
                  {calcResult.reason && (
                    <div className="p-2.5 rounded-[8px] bg-[#F5C451]/12 border border-[#F5C451]/35 text-[11.5px] text-[#FDE68A]">
                      {calcResult.reason}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </SectionCard>
      )}
    </div>
  );
};
