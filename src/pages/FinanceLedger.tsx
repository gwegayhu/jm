import React, { useMemo, useState } from 'react';
import { Bot, Download, Loader2, AlertTriangle, Plus } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { AgentEnvelope, FinancialTransaction } from '../types/mignote';
import {
  JsonEnvelopeViewer,
  RestrictedAccessView,
  SectionCard,
  StatusLabel,
} from '../components/SharedUI';
import { exportToCsv, formatETB } from '../utils/exportUtils';
import { ROLE_META } from '../i18n/translations';
import { NEW_PROGRAMME_CONFIG } from '../data/seedData';

interface FinanceAlert {
  alert_id: string;
  alert_type: string;
  component: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  affected_budget_line: string;
  observed_variance: number | null;
  potential_impact: string;
  recommended_actions: string[];
  reallocation_scenarios: string[];
  evidence_references: string[];
  requires_finance_approval: boolean;
  confidence: number;
}

export const FinanceLedger: React.FC = () => {
  const {
    role,
    permissions,
    authFetch,
    visibleSavingsGroups: savingsGroups,
    transactions,
    loanPolicy,
    addTransaction,
    recordAgentRun,
    notify,
    componentFilter,
    periodFilter,
  } = useMignote();

  const [tab, setTab] = useState<'VSLA' | 'WEEG'>('VSLA');
  const [calcGroup, setCalcGroup] = useState<'IDP' | 'HOST_COMMUNITY'>('IDP');
  const [calcLoanAmount, setCalcLoanAmount] = useState(loanPolicy.standard_loan_amount_etb);
  const [calcRepaid, setCalcRepaid] = useState(0);

  // Transaction entry
  const [txGroupId, setTxGroupId] = useState(savingsGroups[0]?.id ?? 'VSLA-001');
  const [txType, setTxType] = useState<FinancialTransaction['tx_type']>('SAVINGS_DEPOSIT');
  const [txAmount, setTxAmount] = useState(5000);
  const [txNotes, setTxNotes] = useState('');

  // Agent 3 state
  const [inflationPct, setInflationPct] = useState(18);
  const [running, setRunning] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<AgentEnvelope<FinanceAlert> | null>(null);

  const visibleGroups = useMemo(
    () => savingsGroups.filter((g) => g.group_type === tab),
    [savingsGroups, tab]
  );

  if (!permissions.canAccessFinance) {
    return (
      <RestrictedAccessView
        title="Financial Ledger Restricted"
        description="VSLA/WEEG financial ledgers and budget analysis are restricted to Finance, Livelihood, CBO, MEAL, Programme Lead, and Donor/Steering roles."
        currentRole={ROLE_META[role].short}
        requiredRole="Finance Officer, Programme Lead, MEAL, Livelihood, CBO, or Donor"
      />
    );
  }

  const totalSavings = visibleGroups.reduce((s, g) => s + g.total_savings_etb, 0);
  const totalLoans = visibleGroups.reduce((s, g) => s + g.loans_disbursed_etb, 0);
  const totalRepaid = visibleGroups.reduce((s, g) => s + g.loans_repaid_etb, 0);
  const repaymentRate = totalLoans > 0 ? ((totalRepaid / totalLoans) * 100).toFixed(1) : '0.0';
  const cooperativeReady = visibleGroups.filter((g) => g.maturity_stage === 'Cooperative Ready').length;
  const needsSupport = visibleGroups.filter((g) => g.maturity_stage === 'Needs Support').length;

  const pct = calcGroup === 'IDP' ? loanPolicy.idp_repayment_pct : loanPolicy.host_repayment_pct;
  const expectedRepayment = Math.round((calcLoanAmount * pct) / 100);
  const outstandingCalc = Math.max(0, expectedRepayment - calcRepaid);

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    const grp = savingsGroups.find((g) => g.id === txGroupId) ?? visibleGroups[0];
    if (!grp) return;
    const tx: FinancialTransaction = {
      id: `TX-${Date.now().toString().slice(-4)}`,
      group_id: grp.id,
      group_name: grp.name,
      component: grp.component,
      cohort: grp.cohort,
      tx_type: txType,
      beneficiary_group: grp.component === 'COMPONENT_2' ? calcGroup : 'GROUP',
      amount_etb: Number(txAmount),
      policy_version: loanPolicy.version,
      policy_status:
        txType === 'LOAN_DISBURSEMENT' || txType === 'LOAN_REPAYMENT'
          ? loanPolicy.status
          : 'APPROVED',
      tx_date: new Date().toISOString().slice(0, 10),
      notes: txNotes.trim() || `Manual ledger entry (${txType})`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: ROLE_META[role].short,
      updated_by: ROLE_META[role].short,
      verification_status: 'DEMO_DATA',
      source_ref: 'DEMO-LEDGER-2026',
      record_status: 'RECORDED',
    };
    addTransaction(tx);
    setTxNotes('');
  };

  const runFinanceAgent = async () => {
    setRunning(true);
    setAgentError(null);
    try {
      const comp = tab === 'VSLA' ? 'COMPONENT_1' : 'COMPONENT_2';
      const budgetEur =
        comp === 'COMPONENT_1'
          ? NEW_PROGRAMME_CONFIG.c1_budget_eur
          : NEW_PROGRAMME_CONFIG.c2_budget_eur;
      const expEur =
        comp === 'COMPONENT_1'
          ? NEW_PROGRAMME_CONFIG.demo_expenditure_c1_eur
          : NEW_PROGRAMME_CONFIG.demo_expenditure_c2_eur;

      const res = await authFetch('/api/agents/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          component: comp,
          total_savings_etb: totalSavings,
          total_loans_etb: totalLoans,
          total_repaid_etb: totalRepaid,
          budget_eur: budgetEur,
          expenditure_eur: expEur,
          inflation_assumption_pct: inflationPct,
          policy_verified: loanPolicy.status === 'APPROVED',
          group_summary: `${visibleGroups.length} ${tab} groups; ${cooperativeReady} cooperative ready; ${needsSupport} below threshold; repayment ${repaymentRate}%.`,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Agent 3 execution failed.');
      setEnvelope(payload);
      recordAgentRun(payload);
      notify('Agent 3 financial risk analysis completed.');
    } catch (err) {
      setAgentError((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      `mignote_${tab.toLowerCase()}_ledger_demo.csv`,
      ['Code', 'Name', 'CBO Union', 'Location', 'Members', 'Avg Meetings', 'Savings ETB', 'Loans ETB', 'Repaid ETB', 'Outstanding ETB', 'Maturity'],
      visibleGroups.map((g) => [
        g.code,
        g.name,
        g.cbo_union ?? '—',
        g.location,
        g.members_count,
        g.avg_meeting_attendance,
        g.total_savings_etb,
        g.loans_disbursed_etb,
        g.loans_repaid_etb,
        g.outstanding_balance_etb,
        g.maturity_stage,
      ]),
      {
        title: `${tab} Group Ledger Export`,
        component: componentFilter,
        reportingPeriod: periodFilter,
        dataStatus: 'DEMO DATA — NOT VERIFIED PROGRAMME ACTUALS',
        responsibleOfficer: ROLE_META[role].short,
        sourceRef: 'DEMO-LEDGER-2026',
      }
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">
            Community Savings and Financial Inclusion
          </h1>
          <p className="text-[13px] text-[#5B6E87] mt-1">
            VSLA & WEEG ledgers, configurable revolving loan rules, and Agent 3 Adaptive Finance & Inflation Watch.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-[#EEF3F9] p-1 rounded-[10px] border border-[#E1E9F2]">
            <button
              type="button"
              onClick={() => setTab('VSLA')}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-[8px] whitespace-nowrap ${
                tab === 'VSLA' ? 'bg-white text-[#0D2240] shadow-xs' : 'text-[#5B6E87]'
              }`}
            >
              Component 1 — VSLAs
            </button>
            <button
              type="button"
              onClick={() => setTab('WEEG')}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-[8px] whitespace-nowrap ${
                tab === 'WEEG' ? 'bg-white text-[#0D2240] shadow-xs' : 'text-[#5B6E87]'
              }`}
            >
              Component 2 — WEEGs & CBOs
            </button>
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E1E9F2] rounded-[12px] p-4">
          <div className="text-[11.5px] text-[#5B6E87]">Total Savings ({tab} Demo)</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#0D2240] mt-1">
            {formatETB(totalSavings)}
          </div>
          {tab === 'WEEG' && (
            <div className="text-[11px] text-[#5B6E87] mt-1">Historical ref: ETB 1,060,471+</div>
          )}
        </div>
        <div className="bg-white border border-[#E1E9F2] rounded-[12px] p-4">
          <div className="text-[11.5px] text-[#5B6E87]">Loans Disbursed</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#0D2240] mt-1">
            {formatETB(totalLoans)}
          </div>
          {tab === 'WEEG' && (
            <div className="text-[11px] text-[#5B6E87] mt-1">Historical ref: ETB 620,500</div>
          )}
        </div>
        <div className="bg-white border border-[#E1E9F2] rounded-[12px] p-4">
          <div className="text-[11.5px] text-[#5B6E87]">Live Repayment Rate</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#0E8A44] mt-1">
            {repaymentRate}%
          </div>
          <div className="text-[11px] text-[#5B6E87] mt-1">
            Repaid: {formatETB(totalRepaid)}
          </div>
        </div>
        <div className="bg-white border border-[#E1E9F2] rounded-[12px] p-4">
          <div className="text-[11.5px] text-[#5B6E87]">Group Readiness</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#0D2240] mt-1">
            {cooperativeReady} <span className="text-[12px] font-normal text-[#5B6E87]">Co-op ready</span>
          </div>
          <div className="text-[11px] text-[#C26A08] mt-1">
            {needsSupport} group(s) below ≥{loanPolicy.vsla_min_meetings_threshold} meeting threshold
          </div>
        </div>
      </div>

      {/* Group Ledger Table */}
      <SectionCard
        title={`${tab} Group Ledger`}
        subtitle={
          tab === 'WEEG'
            ? 'Includes configured CBO entities: 03 Kebele Iddiroch Union, Bekure 05 Iddirs Union, Tebase Iddroch Union, and Kebele 08 Volunteers.'
            : `Original LogFrame threshold: ≥${loanPolicy.logframe_original_min_meetings} savings meetings per cycle.`
        }
        className="p-0 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead className="bg-[#F5F9FE] border-b border-[#E1E9F2] text-left text-[#5B6E87]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Group</th>
                <th className="py-2.5 px-3 font-medium">Location</th>
                <th className="py-2.5 px-3 font-medium text-right">Members</th>
                <th className="py-2.5 px-3 font-medium text-right">Avg Mtgs</th>
                <th className="py-2.5 px-3 font-medium text-right">Savings</th>
                <th className="py-2.5 px-3 font-medium text-right">Loans</th>
                <th className="py-2.5 px-3 font-medium text-right">Outstanding</th>
                <th className="py-2.5 px-4 font-medium text-right">Maturity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9]">
              {visibleGroups.map((g) => (
                <tr key={g.id} className="hover:bg-[#F5F9FE]">
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-[#0D2240]">{g.name}</div>
                    <div className="text-[11px] font-mono text-[#5B6E87]">
                      {g.code}{g.cbo_union ? ` · ${g.cbo_union}` : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-[#4A5F79]">{g.location}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.members_count}</td>
                  <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${g.avg_meeting_attendance < loanPolicy.vsla_min_meetings_threshold ? 'text-[#C26A08] font-semibold' : ''}`}>
                    {g.avg_meeting_attendance.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatETB(g.total_savings_etb)}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatETB(g.loans_disbursed_etb)}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium">{formatETB(g.outstanding_balance_etb)}</td>
                  <td className="py-2.5 px-4 text-right">
                    <StatusLabel
                      variant={
                        g.maturity_stage === 'Cooperative Ready'
                          ? 'green'
                          : g.maturity_stage === 'Needs Support'
                            ? 'amber'
                            : 'slate'
                      }
                    >
                      {g.maturity_stage}
                    </StatusLabel>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Differential Repayment Engine + New Transaction + Agent 3 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Differential Repayment Policy Calculator */}
        <SectionCard
          title="Differential Repayment Policy Engine"
          subtitle={`Policy ${loanPolicy.version}`}
          action={
            <StatusLabel variant={loanPolicy.status === 'APPROVED' ? 'green' : 'amber'} icon="warn">
              {loanPolicy.status === 'APPROVED' ? 'APPROVED' : 'PENDING POLICY VERIFICATION'}
            </StatusLabel>
          }
          className="xl:col-span-5"
        >
          <p className="text-[12px] text-[#5B6E87] mb-3 leading-relaxed">
            Proposed rule: IDP beneficiaries repay <strong>{loanPolicy.idp_repayment_pct}%</strong> of ETB {loanPolicy.standard_loan_amount_etb.toLocaleString()} (= ETB 3,750); Host community repay <strong>{loanPolicy.host_repayment_pct}%</strong> (= ETB 7,500). Not automatically applied to existing loans until verified by Finance.
          </p>
          <div className="grid grid-cols-3 gap-2.5 text-[12px]">
            <div>
              <label className="block font-medium mb-1">Group</label>
              <select
                value={calcGroup}
                onChange={(e) => setCalcGroup(e.target.value as 'IDP' | 'HOST_COMMUNITY')}
                className="w-full h-9 px-2 border border-[#E1E9F2] rounded-[10px] bg-white"
              >
                <option value="IDP">IDP ({loanPolicy.idp_repayment_pct}%)</option>
                <option value="HOST_COMMUNITY">Host ({loanPolicy.host_repayment_pct}%)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Loan (ETB)</label>
              <input
                type="number"
                value={calcLoanAmount}
                onChange={(e) => setCalcLoanAmount(Number(e.target.value))}
                className="w-full h-9 px-2 font-mono border border-[#E1E9F2] rounded-[10px]"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Repaid (ETB)</label>
              <input
                type="number"
                value={calcRepaid}
                onChange={(e) => setCalcRepaid(Number(e.target.value))}
                className="w-full h-9 px-2 font-mono border border-[#E1E9F2] rounded-[10px]"
              />
            </div>
          </div>
          <div className="mt-3 p-3 rounded-[10px] bg-[#F5F9FE] border border-[#E1E9F2] text-[12.5px] space-y-1 tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#5B6E87]">Repayment %</span>
              <span className="font-mono font-semibold">{pct}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5B6E87]">Expected Repayment</span>
              <span className="font-mono font-semibold">{formatETB(expectedRepayment)}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[#E1E9F2]">
              <span className="font-medium text-[#0D2240]">Remaining Balance</span>
              <span className="font-mono font-bold text-[#0E8A44]">{formatETB(outstandingCalc)}</span>
            </div>
          </div>

          {/* Record Ledger Entry */}
          <form onSubmit={handleAddTx} className="mt-5 pt-4 border-t border-[#E1E9F2] space-y-2.5 text-[12px]">
            <div className="font-semibold text-[#0D2240]">Record Ledger Transaction</div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={txGroupId}
                onChange={(e) => setTxGroupId(e.target.value)}
                className="h-9 px-2 border border-[#E1E9F2] rounded-[10px] bg-white"
              >
                {savingsGroups.map((g) => (
                  <option key={g.id} value={g.id}>{g.code} — {g.group_type}</option>
                ))}
              </select>
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as FinancialTransaction['tx_type'])}
                className="h-9 px-2 border border-[#E1E9F2] rounded-[10px] bg-white"
              >
                <option value="SAVINGS_DEPOSIT">Savings Deposit</option>
                <option value="LOAN_DISBURSEMENT">Loan Disbursement</option>
                <option value="LOAN_REPAYMENT">Loan Repayment</option>
                <option value="GRANT_DISBURSEMENT">Grant Disbursement</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={txAmount}
                onChange={(e) => setTxAmount(Number(e.target.value))}
                className="w-32 h-9 px-2 font-mono border border-[#E1E9F2] rounded-[10px]"
              />
              <input
                value={txNotes}
                onChange={(e) => setTxNotes(e.target.value)}
                placeholder="Transaction note..."
                className="flex-1 h-9 px-2.5 border border-[#E1E9F2] rounded-[10px]"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-[10px] bg-[#0D2240] text-white inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </form>
        </SectionCard>

        {/* Agent 3 — Adaptive Finance & Inflation Watch */}
        <SectionCard
          title="Agent 3 — Adaptive Finance & Inflation Watch"
          subtitle="Detects variance, inflation exposure, and repayment anomalies. Never executes transfers automatically."
          className="xl:col-span-7"
        >
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <label className="text-[12.5px] text-[#4A5F79] flex items-center gap-2">
              Inflation Assumption (%):
              <input
                type="number"
                min={0}
                max={80}
                value={inflationPct}
                onChange={(e) => setInflationPct(Number(e.target.value))}
                className="w-20 h-9 px-2.5 font-mono border border-[#E1E9F2] rounded-[10px]"
              />
            </label>
            <button
              type="button"
              onClick={runFinanceAgent}
              disabled={running}
              className="h-9 px-4 rounded-[10px] bg-[#0E8A44] text-white text-[12.5px] font-medium hover:bg-[#0A6B34] inline-flex items-center gap-2 disabled:opacity-60"
            >
              {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
              Run Inflation & Variance Audit
            </button>
          </div>

          {agentError && (
            <div className="p-3 rounded-[10px] border border-[#F7D49B] bg-[#FFFBEB] text-[#9A4E0B] text-[12px] flex items-start gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{agentError}</span>
            </div>
          )}

          {envelope && (
            <div className="mb-4">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <StatusLabel variant={envelope.recommendation.severity === 'HIGH' ? 'amber' : 'blue'}>
                  {envelope.recommendation.alert_type} · {envelope.recommendation.severity}
                </StatusLabel>
                <span className="text-[11.5px] text-[#5B6E87]">
                  Affected: {envelope.recommendation.affected_budget_line}
                </span>
              </div>
              <p className="text-[12.5px] text-[#3C516C]">{envelope.recommendation.potential_impact}</p>
              <JsonEnvelopeViewer envelope={envelope} />
            </div>
          )}

          {/* Recent Transactions */}
          <div className="mt-4 pt-4 border-t border-[#E1E9F2]">
            <div className="text-[12px] font-semibold text-[#0D2240] mb-2">Recent Ledger Transactions</div>
            <div className="max-h-[220px] overflow-y-auto divide-y divide-[#EEF3F9] text-[12px]">
              {transactions.slice(0, 10).map((tx) => (
                <div key={tx.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-[#0D2240] truncate">{tx.group_name}</div>
                    <div className="text-[11px] font-mono text-[#5B6E87]">
                      {tx.id} · {tx.tx_date} · {tx.tx_type}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums font-semibold text-[#0D2240]">{formatETB(tx.amount_etb)}</div>
                    <div className="text-[10px] text-[#5B6E87]">{tx.policy_status === 'APPROVED' ? 'Approved rule' : 'Pending policy'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
