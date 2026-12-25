import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { ReconciliationItem } from '../types/mignote';
import { SectionCard, StatusLabel } from '../components/SharedUI';

export const DataQualityReconciliation: React.FC = () => {
  const {
    households,
    savingsGroups,
    logframeIndicators,
    reconciliationItems,
    resolveReconciliation,
  } = useMignote();

  const [selected, setSelected] = useState<ReconciliationItem | null>(null);
  const [finalValue, setFinalValue] = useState('');
  const [explanation, setExplanation] = useState('');

  // Live automated integrity checks
  const checks = useMemo(() => {
    const idSet = new Set<string>();
    let dupIds = 0;
    for (const h of households) {
      if (idSet.has(h.id)) dupIds += 1;
      idSet.add(h.id);
    }
    const negativeBalances = savingsGroups.filter((g) => g.outstanding_balance_etb < 0 || g.total_savings_etb < 0).length;
    const missingSources = logframeIndicators.filter((i) => !i.source_ref?.trim()).length;
    const missingDenominators = logframeIndicators.filter((i) => i.denominator === null).length;
    const openDiscrepancies = reconciliationItems.filter((r) => r.resolution_status !== 'RESOLVED').length;

    return [
      { label: 'Duplicate Primary Household IDs', value: dupIds, ok: dupIds === 0 },
      { label: 'Invalid / Negative Group Balances', value: negativeBalances, ok: negativeBalances === 0 },
      { label: 'Indicators Missing Source Reference', value: missingSources, ok: missingSources === 0 },
      { label: 'Indicators Missing Denominator', value: missingDenominators, ok: missingDenominators === 0 },
      { label: 'Open Source Discrepancies', value: openDiscrepancies, ok: openDiscrepancies === 0 },
    ];
  }, [households, savingsGroups, logframeIndicators, reconciliationItems]);

  const handleResolve = () => {
    if (!selected || !finalValue.trim() || !explanation.trim()) return;
    resolveReconciliation(selected.id, finalValue.trim(), explanation.trim());
    setSelected(null);
    setFinalValue('');
    setExplanation('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">
          Data Quality & Indicator Reconciliation
        </h1>
        <p className="text-[13px] text-[#5B6E87] mt-1">
          Automated integrity checks and manual side-by-side discrepancy resolution. Discrepancies are never auto-resolved.
        </p>
      </div>

      {/* Live Integrity Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {checks.map((c) => (
          <div key={c.label} className="bg-white border border-[#E1E9F2] rounded-[12px] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[22px] font-bold font-mono tabular-nums text-[#0D2240]">{c.value}</span>
              {c.ok ? (
                <CheckCircle2 className="w-4 h-4 text-[#0E8A44]" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#C26A08]" />
              )}
            </div>
            <div className="text-[11.5px] text-[#5B6E87] mt-1 leading-snug">{c.label}</div>
          </div>
        ))}
      </div>

      {/* Reconciliation Table */}
      <SectionCard
        title="Source Discrepancy Queue"
        subtitle="Compare Source A vs Source B and record an authorized final value with explanation."
        className="p-0 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead className="bg-[#F5F9FE] border-b border-[#E1E9F2] text-left text-[#5B6E87]">
              <tr>
                <th className="py-2.5 px-4 font-medium">ID / Indicator</th>
                <th className="py-2.5 px-3 font-medium">Issue Type</th>
                <th className="py-2.5 px-3 font-medium">Source A</th>
                <th className="py-2.5 px-3 font-medium">Source B</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9]">
              {reconciliationItems.map((r) => (
                <tr key={r.id} className="hover:bg-[#F5F9FE] align-top">
                  <td className="py-3 px-4">
                    <div className="font-mono font-semibold text-[#0D2240]">{r.id} · {r.indicator_code}</div>
                    <div className="text-[11px] text-[#5B6E87]">{r.responsible_officer}</div>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#4A5F79]">{r.issue_type}</td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-[#0D2240]">{r.source_a_value}</div>
                    <div className="text-[11px] text-[#5B6E87]">{r.source_a}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-[#0D2240]">{r.source_b_value}</div>
                    <div className="text-[11px] text-[#5B6E87]">{r.source_b}</div>
                  </td>
                  <td className="py-3 px-3">
                    <StatusLabel variant={r.resolution_status === 'RESOLVED' ? 'green' : 'amber'}>
                      {r.resolution_status}
                    </StatusLabel>
                    {r.approved_final_value && (
                      <div className="text-[11px] font-mono text-[#0A6B34] mt-1">{r.approved_final_value}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {r.resolution_status !== 'RESOLVED' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(r);
                          setFinalValue(r.source_b_value);
                          setExplanation(r.explanation);
                        }}
                        className="px-3 py-1.5 text-[12px] font-medium rounded-[7px] border border-[#E1E9F2] bg-white hover:bg-[#EEF3F9]"
                      >
                        Resolve
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#5B6E87]">Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2240]/50 p-4">
          <div className="bg-white border border-[#E1E9F2] rounded-[16px] max-w-md w-full p-5 shadow-xl">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-[11px] font-mono text-[#5B6E87]">{selected.id} · {selected.indicator_code}</div>
                <h3 className="text-[15px] font-semibold text-[#0D2240]">Resolve Discrepancy</h3>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-[#5B6E87]"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-[12.5px]">
              <div>
                <label className="block font-medium mb-1">Approved Final Value</label>
                <input
                  value={finalValue}
                  onChange={(e) => setFinalValue(e.target.value)}
                  className="w-full h-9 px-3 border border-[#E1E9F2] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Explanation (Audit Trail)</label>
                <textarea
                  rows={3}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E1E9F2] rounded-[10px]"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setSelected(null)} className="px-3 py-2 text-[12px] rounded-[10px] border border-[#E1E9F2]">Cancel</button>
              <button
                type="button"
                disabled={!finalValue.trim() || !explanation.trim()}
                onClick={handleResolve}
                className="px-4 py-2 text-[12px] font-medium rounded-[10px] bg-[#0E8A44] text-white disabled:opacity-45"
              >
                Confirm Resolution
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
