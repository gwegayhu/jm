import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, X, ShieldCheck } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { ReconciliationItem } from '../types/mignote';
import { SectionCard, StatusLabel } from '../components/SharedUI';
import { ROLE_META } from '../i18n/translations';

export const DataQualityReconciliation: React.FC = () => {
  const {
    role,
    permissions,
    households,
    savingsGroups,
    logframeIndicators,
    reconciliationItems,
    resolveReconciliation,
  } = useMignote();

  const [selected, setSelected] = useState<ReconciliationItem | null>(null);
  const [finalValue, setFinalValue] = useState('');
  const [explanation, setExplanation] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'SEC4' | 'SEC36' | 'RESOLVED'>('ALL');
  const [saving, setSaving] = useState(false);

  const visibleItems = useMemo(() => {
    return reconciliationItems.filter((r) => {
      if (filter === 'OPEN') return r.resolution_status !== 'RESOLVED';
      if (filter === 'SEC4') return r.id.startsWith('REC-S4-');
      if (filter === 'SEC36') return r.id.startsWith('REC-S36-');
      if (filter === 'RESOLVED') return r.resolution_status === 'RESOLVED';
      return true;
    });
  }, [reconciliationItems, filter]);

  const sec4Count = reconciliationItems.filter((r) => r.id.startsWith('REC-S4-')).length;
  const sec36Count = reconciliationItems.filter((r) => r.id.startsWith('REC-S36-')).length;
  const openCount = reconciliationItems.filter((r) => r.resolution_status !== 'RESOLVED').length;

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

    return [
      { label: 'Duplicate Primary Household IDs', value: dupIds, ok: dupIds === 0 },
      { label: 'Invalid / Negative Group Balances', value: negativeBalances, ok: negativeBalances === 0 },
      { label: 'Indicators Missing Source Reference', value: missingSources, ok: missingSources === 0 },
      { label: 'Indicators Missing Denominator', value: missingDenominators, ok: missingDenominators === 0 },
      { label: 'Open Disputed Items (Blocks FINAL)', value: openCount, ok: openCount === 0 },
    ];
  }, [households, savingsGroups, logframeIndicators, openCount]);

  const handleResolve = async () => {
    if (!selected || !finalValue.trim() || explanation.trim().length < 5) return;
    setSaving(true);
    const ok = await resolveReconciliation(selected.id, finalValue.trim(), explanation.trim());
    setSaving(false);
    if (ok) {
      setSelected(null);
      setFinalValue('');
      setExplanation('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
            Data Quality &amp; Reconciliation Register
          </h1>
          <p className="text-[13px] text-[#7C8DA6] mt-1">
            All {sec4Count} Section 4 conflicts and {sec36Count} Part XXI §36 supplement conflicts are tracked as DISPUTED until an authorized owner records a justified decision.
          </p>
        </div>
        <div className="inline-flex flex-wrap bg-[#1A2130] p-1 rounded-[10px] border border-[#283144]">
          {(
            [
              ['ALL', `All (${reconciliationItems.length})`],
              ['SEC4', `§4 Conflicts (${sec4Count})`],
              ['SEC36', `§36 New (${sec36Count})`],
              ['OPEN', `Open (${openCount})`],
              ['RESOLVED', 'Resolved'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-[8px] whitespace-nowrap transition-all ${
                filter === id ? 'bg-[#6D28D9] text-white shadow-xs' : 'text-[#A5B4C9] hover:text-[#F8FAFC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {openCount > 0 && (
        <div className="p-3.5 rounded-[12px] bg-[#F5C451]/12 border border-[#F5C451]/35 flex items-start gap-2.5 text-[12.5px] text-[#FDE68A]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F5C451]" />
          <div>
            <strong>FINAL Donor Report Lock Active:</strong> {openCount} unresolved item(s) remain open. FINAL report approval in Report Studio is blocked until conflicting figures are formally reconciled or signed off by an authorized officer.
          </div>
        </div>
      )}

      {!permissions.canResolveReconciliation && (
        <div className="p-3 rounded-[10px] bg-[#1A2130] border border-[#2C364B] flex items-center gap-2 text-[12px] text-[#CBD5E1]">
          <ShieldCheck className="w-4 h-4 text-[#A78BFA] shrink-0" />
          <span>
            Viewing in read-only mode as <strong>{ROLE_META[role].short}</strong>. Resolution requires EOTC-DICAC Lead, JeCCDO Coordinator, MEAL Officer, or Finance Officer.
          </span>
        </div>
      )}

      {/* Live Integrity Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {checks.map((c) => (
          <div key={c.label} className="bg-[#11151E] border border-[#232B3B] rounded-[12px] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[22px] font-bold font-mono tabular-nums text-[#F8FAFC]">{c.value}</span>
              {c.ok ? (
                <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#FBBF24]" />
              )}
            </div>
            <div className="text-[11.5px] text-[#7C8DA6] mt-1 leading-snug">{c.label}</div>
          </div>
        ))}
      </div>

      {/* Reconciliation Table */}
      <SectionCard
        title="Source Discrepancy Queue"
        subtitle="Compare Source A vs Source B and record an authorized final value with justification. Server-verified and hash-chain audited."
        className="p-0 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead className="bg-[#161B26] border-b border-[#232B3B] text-left text-[#7C8DA6]">
              <tr>
                <th className="py-2.5 px-4 font-medium">ID / Indicator</th>
                <th className="py-2.5 px-3 font-medium">Issue Type</th>
                <th className="py-2.5 px-3 font-medium">Source A</th>
                <th className="py-2.5 px-3 font-medium">Source B</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2534]">
              {visibleItems.map((r) => (
                <tr key={r.id} className="hover:bg-[#161B26] align-top">
                  <td className="py-3 px-4 min-w-[180px]">
                    <div className="font-mono font-semibold text-[#F8FAFC]">{r.id} · {r.indicator_code}</div>
                    <div className="text-[11px] text-[#7C8DA6]">{r.responsible_officer}</div>
                    <div className="text-[10.5px] font-mono text-[#64748B] mt-0.5">{r.source_ref}</div>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#A5B4C9] whitespace-nowrap">{r.issue_type}</td>
                  <td className="py-3 px-3 max-w-[220px]">
                    <div className="font-medium text-[#F8FAFC]">{r.source_a_value}</div>
                    <div className="text-[11px] text-[#7C8DA6]">{r.source_a}</div>
                  </td>
                  <td className="py-3 px-3 max-w-[220px]">
                    <div className="font-medium text-[#F8FAFC]">{r.source_b_value}</div>
                    <div className="text-[11px] text-[#7C8DA6]">{r.source_b}</div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <StatusLabel variant={r.resolution_status === 'RESOLVED' ? 'green' : 'amber'}>
                      {r.resolution_status === 'RESOLVED' ? 'RESOLVED' : r.record_status === 'DISPUTED' ? 'DISPUTED' : r.resolution_status}
                    </StatusLabel>
                    {r.approved_final_value && (
                      <div className="text-[11px] font-mono text-[#6EE7B7] mt-1">{r.approved_final_value}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {r.resolution_status !== 'RESOLVED' ? (
                      <button
                        type="button"
                        disabled={!permissions.canResolveReconciliation}
                        onClick={() => {
                          setSelected(r);
                          setFinalValue(r.source_b_value);
                          setExplanation(r.explanation);
                        }}
                        className="px-3 py-1.5 text-[12px] font-medium rounded-[7px] border border-[#232B3B] bg-[#11151E] hover:bg-[#1B2231] disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        Resolve
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#7C8DA6]">Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-[#11151E] border border-[#232B3B] rounded-[16px] max-w-md w-full p-5 shadow-xl">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-[11px] font-mono text-[#7C8DA6]">{selected.id} · {selected.indicator_code}</div>
                <h3 className="text-[15px] font-semibold text-[#F8FAFC]">Resolve Discrepancy</h3>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-[#7C8DA6]"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-[12.5px]">
              <div>
                <label className="block font-medium mb-1">Approved Final Value</label>
                <input
                  value={finalValue}
                  onChange={(e) => setFinalValue(e.target.value)}
                  className="w-full h-9 px-3 border border-[#232B3B] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Justification / Source Decision (min 5 chars)</label>
                <textarea
                  rows={3}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  className="w-full px-3 py-2 border border-[#232B3B] rounded-[10px]"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setSelected(null)} className="px-3 py-2 text-[12px] rounded-[10px] border border-[#232B3B]">Cancel</button>
              <button
                type="button"
                disabled={saving || !finalValue.trim() || explanation.trim().length < 5}
                onClick={handleResolve}
                className="px-4 py-2 text-[12px] font-medium rounded-[10px] bg-[#059669] text-white disabled:opacity-45"
              >
                {saving ? 'Recording…' : 'Confirm Resolution'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
