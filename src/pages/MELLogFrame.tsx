import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { SectionCard, StatusLabel } from '../components/SharedUI';
import { exportToCsv } from '../utils/exportUtils';
import { ROLE_META } from '../i18n/translations';

export const MELLogFrame: React.FC = () => {
  const { logframeIndicators, componentFilter, periodFilter, role } = useMignote();
  const [localComp, setLocalComp] = useState<'ALL' | 'COMPONENT_1' | 'COMPONENT_2'>(componentFilter);

  const filtered = useMemo(
    () => logframeIndicators.filter((i) => localComp === 'ALL' || i.component === localComp),
    [logframeIndicators, localComp]
  );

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
          <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">
            MEL & Annex V Results LogFrame
          </h1>
          <p className="text-[13px] text-[#5B6E87] mt-1">
            Original indicator definitions preserved. Historical 2024–2026 actuals remain separated from 2026–2029 targets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-[#EEF3F9] p-1 rounded-[10px] border border-[#E1E9F2]">
            {(['ALL', 'COMPONENT_1', 'COMPONENT_2'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setLocalComp(c)}
                className={`px-3 py-1 text-[12px] font-medium rounded-[8px] whitespace-nowrap ${
                  localComp === c ? 'bg-white text-[#0D2240] shadow-xs' : 'text-[#5B6E87]'
                }`}
              >
                {c === 'ALL' ? 'All' : c === 'COMPONENT_1' ? 'C1 Addis Ababa' : 'C2 Debre Birhan'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="h-9 px-3 rounded-[10px] border border-[#E1E9F2] bg-white text-[12px] font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      <SectionCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead className="bg-[#F5F9FE] border-b border-[#E1E9F2] text-left text-[#5B6E87]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Code / Hierarchy</th>
                <th className="py-2.5 px-3 font-medium">Indicator & Source Definition</th>
                <th className="py-2.5 px-3 font-medium text-right">Baseline</th>
                <th className="py-2.5 px-3 font-medium text-right">Y1 / Y2 / Y3 Targets</th>
                <th className="py-2.5 px-3 font-medium text-right">Hist. Actual</th>
                <th className="py-2.5 px-3 font-medium text-right">Current</th>
                <th className="py-2.5 px-4 font-medium text-right">Audit Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9]">
              {filtered.map((ind) => (
                <tr key={ind.id} className="hover:bg-[#F5F9FE] align-top">
                  <td className="py-3 px-4 min-w-[140px]">
                    <div className="font-mono font-semibold text-[#0D2240]">{ind.code}</div>
                    <div className="text-[11px] text-[#5B6E87] mt-0.5">
                      {ind.component === 'COMPONENT_1' ? 'C1 · EOTC-DICAC' : 'C2 · JeCCDO'}
                    </div>
                    <div className="text-[10.5px] text-[#94A3B8] mt-1">{ind.collection_frequency}</div>
                  </td>
                  <td className="py-3 px-3 max-w-[360px]">
                    <div className="font-medium text-[#0D2240]">{ind.indicator}</div>
                    <div className="text-[11px] text-[#5B6E87] mt-1">{ind.definition}</div>
                    <div className="text-[10.5px] font-mono text-[#5B6E87] mt-1">
                      {ind.source_ref} · {ind.responsible_officer}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4A5F79]">
                    {ind.baseline}
                  </td>
                  <td className="py-3 px-3 text-right text-[11px] font-mono text-[#4A5F79] space-y-0.5">
                    <div>Y1: {ind.year1_target}</div>
                    <div>Y2: {ind.year2_target}</div>
                    <div>Y3: {ind.year3_target}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#0E8A44]">
                    {ind.historical_actual}
                    {ind.numerator !== null && ind.denominator !== null && (
                      <div className="text-[10px] text-[#5B6E87] font-normal">
                        {ind.numerator}/{ind.denominator}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[11.5px] text-[#4A5F79]">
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
    </div>
  );
};
