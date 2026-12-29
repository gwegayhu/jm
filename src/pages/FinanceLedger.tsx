import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bot, Download, Loader2, AlertTriangle, Plus, ShieldAlert, CheckCircle2, Calculator } from 'lucide-react';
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

interface TrancheRecord {
  id: string;
  member_ref: string;
  cohort: 'EXISTING_FIRST_200' | 'EXISTING_REMAINING_350' | 'NEW_COHORT_750';
  tranche_type: 'INITIAL_15K' | 'TOPUP_20K' | 'NEW_COHORT_25K' | 'NEW_COHORT_15K_LOAN';
  amount_etb: number;
  status: 'PAID_HISTORICAL' | 'PLANNED' | 'APPROVED' | 'CONFIRMED';
  idempotency_key: string;
  event_date: string;
  entry_date: string;
  is_back_entered: boolean;
  source_ref: string;
  created_by: string;
}

interface TrancheApiPayload {
  tranches: TrancheRecord[];
  cohort_reconciliation: {
    expected_351_idp_199_host: {
      idp_total_etb: string;
      host_total_etb: string;
      combined_total_etb: string;
    };
    endline_reported_etb: string;
    disputed_ref: string;
  };
  cumulative_summary_note: string;
}

interface LoanCalcResult {
  loan_grant_etb: string;
  repayment_pct: number;
  amount_due_etb: string;
  amount_due_minor: string;
  policy_version: string;
}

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

  const [tab, setTab] = useState<'COMPONENT_1' | 'COMPONENT_2'>('COMPONENT_2');
  const [calcGroup, setCalcGroup] = useState<'IDP' | 'HOST_COMMUNITY'>('IDP');
  const [calcLoanAmount, setCalcLoanAmount] = useState(loanPolicy.standard_loan_amount_etb);
  const [calcRepaid, setCalcRepaid] = useState(0);

  // Transaction entry
  const [txGroupId, setTxGroupId] = useState(savingsGroups[0]?.id ?? 'WEEG-AA-001');
  const [txType, setTxType] = useState<FinancialTransaction['tx_type']>('SAVINGS_DEPOSIT');
  const [txAmount, setTxAmount] = useState(5000);
  const [txNotes, setTxNotes] = useState('');

  // Agent 3 state
  const [inflationPct, setInflationPct] = useState(18);
  const [running, setRunning] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<AgentEnvelope<FinanceAlert> | null>(null);

  // Release 1.1: Cumulative Tranche Guard & Server Fixed-Precision Loan Calculator (§35.1, §49.1–2)
  const [trancheData, setTrancheData] = useState<TrancheApiPayload | null>(null);
  const [trancheMember, setTrancheMember] = useState('WEEG-DB-001');
  const [trancheCohort, setTrancheCohort] = useState<TrancheRecord['cohort']>('EXISTING_FIRST_200');
  const [trancheType, setTrancheType] = useState<TrancheRecord['tranche_type']>('TOPUP_20K');
  const [trancheAmount, setTrancheAmount] = useState(20000);
  const [trancheKey, setTrancheKey] = useState(`CHK-${Date.now().toString().slice(-6)}`);
  const [trancheResult, setTrancheResult] = useState<{ allowed: boolean; reason: string; statusCode?: number } | null>(null);
  const [trancheLoading, setTrancheLoading] = useState(false);
  const [serverLoanResult, setServerLoanResult] = useState<LoanCalcResult | null>(null);
  const [loanCalcLoading, setLoanCalcLoading] = useState(false);

  const loadTranches = useCallback(async () => {
    if (!permissions.canAccessFinance) return;
    try {
      const res = await authFetch('/api/finance/tranches');
      if (res.ok) {
        setTrancheData((await res.json()) as TrancheApiPayload);
      }
    } catch {
      // handled silently if offline
    }
  }, [authFetch, permissions.canAccessFinance]);

  useEffect(() => {
    void loadTranches();
  }, [loadTranches]);

  const runServerLoanCalc = async (status: 'IDP' | 'HOST_COMMUNITY') => {
    setLoanCalcLoading(true);
    try {
      const res = await authFetch('/api/finance/loan-calc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displacement_status: status }),
      });
      if (res.ok) {
        setServerLoanResult((await res.json()) as LoanCalcResult);
      }
    } finally {
      setLoanCalcLoading(false);
    }
  };

  const runTrancheCheck = async (
    commit: boolean,
    override?: { member_ref: string; cohort: TrancheRecord['cohort']; tranche_type: TrancheRecord['tranche_type']; amount_etb: number }
  ) => {
    const member = override?.member_ref ?? trancheMember;
    const cohort = override?.cohort ?? trancheCohort;
    const tType = override?.tranche_type ?? trancheType;
    const amt = override?.amount_etb ?? trancheAmount;
    const key = override ? `CHK-${member}-${tType}-${Date.now().toString().slice(-5)}` : trancheKey.trim() || `CHK-${Date.now().toString().slice(-6)}`;
    if (override) {
      setTrancheMember(member);
      setTrancheCohort(cohort);
      setTrancheType(tType);
      setTrancheAmount(amt);
      setTrancheKey(key);
    }
    setTrancheLoading(true);
    setTrancheResult(null);
    try {
      const res = await authFetch('/api/finance/tranche-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          member_ref: member.trim(),
          cohort,
          tranche_type: tType,
          amount_etb: Number(amt),
          idempotency_key: key,
          commit,
        }),
      });
      const data = (await res.json()) as { allowed?: boolean; reason?: string; error?: string };
      setTrancheResult({
        allowed: Boolean(data.allowed),
        reason: data.reason || data.error || 'Unknown response',
        statusCode: res.status,
      });
      if (res.status === 409) {
        notify('Duplicate tranche blocked and audit-logged.');
      } else if (res.ok && commit) {
        notify(`Tranche recorded for ${member}.`);
        setTrancheKey(`CHK-${Date.now().toString().slice(-6)}`);
        await loadTranches();
      }
    } finally {
      setTrancheLoading(false);
    }
  };

  const visibleGroups = useMemo(
    () => savingsGroups.filter((g) => g.component === tab),
    [savingsGroups, tab]
  );

  if (!permissions.canAccessFinance) {
    return (
      <RestrictedAccessView
        title="Financial Ledger Restricted"
        description="WEEG financial ledgers and budget analysis are restricted to Finance, Livelihood, CBO, MEAL, Programme Lead, and Donor/Steering roles."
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
      const comp = tab;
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
          <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
            Community Savings and Financial Inclusion
          </h1>
          <p className="text-[13px] text-[#7C8DA6] mt-1">
            WEEG ledgers, configurable revolving loan rules, and Agent 3 Adaptive Finance &amp; Inflation Watch.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-[#1A2130] p-1 rounded-[10px] border border-[#232B3B]">
            <button
              type="button"
              onClick={() => setTab('COMPONENT_1')}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-[8px] whitespace-nowrap ${
                tab === 'COMPONENT_1' ? 'bg-[#11151E] text-[#F8FAFC] shadow-xs' : 'text-[#7C8DA6]'
              }`}
            >
              Component 1 — Addis WEEGs
            </button>
            <button
              type="button"
              onClick={() => setTab('COMPONENT_2')}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-[8px] whitespace-nowrap ${
                tab === 'COMPONENT_2' ? 'bg-[#11151E] text-[#F8FAFC] shadow-xs' : 'text-[#7C8DA6]'
              }`}
            >
              Component 2 — Debre Birhan WEEGs &amp; CBOs
            </button>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[12px] font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#11151E] border border-[#232B3B] rounded-[12px] p-4">
          <div className="text-[11.5px] text-[#7C8DA6]">Total Savings (WEEG Demo)</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#F8FAFC] mt-1">
            {formatETB(totalSavings)}
          </div>
          {tab === 'COMPONENT_2' && (
            <div className="text-[11px] text-[#7C8DA6] mt-1">Historical ref: ETB 1,060,471+</div>
          )}
        </div>
        <div className="bg-[#11151E] border border-[#232B3B] rounded-[12px] p-4">
          <div className="text-[11.5px] text-[#7C8DA6]">Loans Disbursed</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#F8FAFC] mt-1">
            {formatETB(totalLoans)}
          </div>
          {tab === 'COMPONENT_2' && (
            <div className="text-[11px] text-[#7C8DA6] mt-1">Historical ref: ETB 620,500</div>
          )}
        </div>
        <div className="bg-[#11151E] border border-[#232B3B] rounded-[12px] p-4">
          <div className="text-[11.5px] text-[#7C8DA6]">Live Repayment Rate</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#34D399] mt-1">
            {repaymentRate}%
          </div>
          <div className="text-[11px] text-[#7C8DA6] mt-1">
            Repaid: {formatETB(totalRepaid)}
          </div>
        </div>
        <div className="bg-[#11151E] border border-[#232B3B] rounded-[12px] p-4">
          <div className="text-[11.5px] text-[#7C8DA6]">Group Readiness</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#F8FAFC] mt-1">
            {cooperativeReady} <span className="text-[12px] font-normal text-[#7C8DA6]">Co-op ready</span>
          </div>
          <div className="text-[11px] text-[#FBBF24] mt-1">
            {needsSupport} group(s) below ≥{loanPolicy.weeg_min_meetings_threshold} meeting threshold
          </div>
        </div>
      </div>

      {/* Group Ledger Table */}
      <SectionCard
        title={tab === 'COMPONENT_1' ? 'Component 1 — WEEG Group Ledger (Addis Ababa)' : 'Component 2 — WEEG Group Ledger (Debre Birhan)'}
        subtitle={
          tab === 'COMPONENT_2'
            ? 'Includes configured CBO entities: 03 Kebele Iddiroch Union, Bekure 05 Iddirs Union, Tebase Iddroch Union, and Kebele 08 Volunteers.'
            : `Configured WEEG savings meeting threshold: ≥${loanPolicy.logframe_original_min_meetings} meetings per cycle.`
        }
        className="p-0 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead className="bg-[#161B26] border-b border-[#232B3B] text-left text-[#7C8DA6]">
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
            <tbody className="divide-y divide-[#1E2534]">
              {visibleGroups.map((g) => (
                <tr key={g.id} className="hover:bg-[#161B26]">
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-[#F8FAFC]">{g.name}</div>
                    <div className="text-[11px] font-mono text-[#7C8DA6]">
                      {g.code}{g.cbo_union ? ` · ${g.cbo_union}` : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-[#A5B4C9]">{g.location}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{g.members_count}</td>
                  <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${g.avg_meeting_attendance < loanPolicy.weeg_min_meetings_threshold ? 'text-[#FBBF24] font-semibold' : ''}`}>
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
          <p className="text-[12px] text-[#7C8DA6] mb-3 leading-relaxed">
            Proposed rule: IDP right holders repay <strong>{loanPolicy.idp_repayment_pct}%</strong> of ETB {loanPolicy.standard_loan_amount_etb.toLocaleString()} (= ETB 3,750); Host community repay <strong>{loanPolicy.host_repayment_pct}%</strong> (= ETB 7,500). Not automatically applied to existing loans until verified by Finance.
          </p>
          <div className="grid grid-cols-3 gap-2.5 text-[12px]">
            <div>
              <label className="block font-medium mb-1">Group</label>
              <select
                value={calcGroup}
                onChange={(e) => setCalcGroup(e.target.value as 'IDP' | 'HOST_COMMUNITY')}
                className="w-full h-9 px-2 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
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
                className="w-full h-9 px-2 font-mono border border-[#232B3B] rounded-[10px]"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Repaid (ETB)</label>
              <input
                type="number"
                value={calcRepaid}
                onChange={(e) => setCalcRepaid(Number(e.target.value))}
                className="w-full h-9 px-2 font-mono border border-[#232B3B] rounded-[10px]"
              />
            </div>
          </div>
          <div className="mt-3 p-3 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[12.5px] space-y-1 tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#7C8DA6]">Repayment %</span>
              <span className="font-mono font-semibold">{pct}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7C8DA6]">Expected Repayment</span>
              <span className="font-mono font-semibold">{formatETB(expectedRepayment)}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[#232B3B]">
              <span className="font-medium text-[#F8FAFC]">Remaining Balance</span>
              <span className="font-mono font-bold text-[#34D399]">{formatETB(outstandingCalc)}</span>
            </div>
          </div>

          <div className="mt-3 p-3 rounded-[10px] border border-[#283144] bg-[#11151E] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11.5px] font-semibold text-[#F8FAFC] inline-flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#A78BFA]" />
                Server Fixed-Precision Verify (§49.1)
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={loanCalcLoading}
                  onClick={() => void runServerLoanCalc('IDP')}
                  className="px-2.5 py-1 rounded-[6px] bg-[#1A2130] text-[#F8FAFC] text-[11px] font-semibold hover:bg-[#222A3C]"
                >
                  IDP (25%)
                </button>
                <button
                  type="button"
                  disabled={loanCalcLoading}
                  onClick={() => void runServerLoanCalc('HOST_COMMUNITY')}
                  className="px-2.5 py-1 rounded-[6px] bg-[#1A2130] text-[#F8FAFC] text-[11px] font-semibold hover:bg-[#222A3C]"
                >
                  Host (50%)
                </button>
              </div>
            </div>
            {serverLoanResult && (
              <div className="text-[11.5px] font-mono text-[#6EE7B7] bg-[#34D399]/12 border border-[#34D399]/35 rounded-[7px] px-2.5 py-1.5">
                Due: ETB {Number(serverLoanResult.amount_due_etb).toLocaleString('en-US', { minimumFractionDigits: 2 })} ({serverLoanResult.repayment_pct}% of ETB {serverLoanResult.loan_grant_etb}) · {serverLoanResult.amount_due_minor} santim
              </div>
            )}
          </div>

          {/* Record Ledger Entry */}
          <form onSubmit={handleAddTx} className="mt-5 pt-4 border-t border-[#232B3B] space-y-2.5 text-[12px]">
            <div className="font-semibold text-[#F8FAFC]">Record Ledger Transaction</div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={txGroupId}
                onChange={(e) => setTxGroupId(e.target.value)}
                className="h-9 px-2 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
              >
                {savingsGroups.map((g) => (
                  <option key={g.id} value={g.id}>{g.code} — {g.group_type}</option>
                ))}
              </select>
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as FinancialTransaction['tx_type'])}
                className="h-9 px-2 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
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
                className="w-32 h-9 px-2 font-mono border border-[#232B3B] rounded-[10px]"
              />
              <input
                value={txNotes}
                onChange={(e) => setTxNotes(e.target.value)}
                placeholder="Transaction note..."
                className="flex-1 h-9 px-2.5 border border-[#232B3B] rounded-[10px]"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-[10px] bg-[#1F2737] text-white inline-flex items-center gap-1 whitespace-nowrap"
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
            <label className="text-[12.5px] text-[#A5B4C9] flex items-center gap-2">
              Inflation Assumption (%):
              <input
                type="number"
                min={0}
                max={80}
                value={inflationPct}
                onChange={(e) => setInflationPct(Number(e.target.value))}
                className="w-20 h-9 px-2.5 font-mono border border-[#232B3B] rounded-[10px]"
              />
            </label>
            <button
              type="button"
              onClick={runFinanceAgent}
              disabled={running}
              className="h-9 px-4 rounded-[10px] bg-[#059669] text-white text-[12.5px] font-medium hover:bg-[#047857] inline-flex items-center gap-2 disabled:opacity-60"
            >
              {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
              Run Inflation & Variance Audit
            </button>
          </div>

          {agentError && (
            <div className="p-3 rounded-[10px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#F5C451] text-[12px] flex items-start gap-2 mb-3">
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
                <span className="text-[11.5px] text-[#7C8DA6]">
                  Affected: {envelope.recommendation.affected_budget_line}
                </span>
              </div>
              <p className="text-[12.5px] text-[#A5B4C9]">{envelope.recommendation.potential_impact}</p>
              <JsonEnvelopeViewer envelope={envelope} />
            </div>
          )}

          {/* Recent Transactions */}
          <div className="mt-4 pt-4 border-t border-[#232B3B]">
            <div className="text-[12px] font-semibold text-[#F8FAFC] mb-2">Recent Ledger Transactions</div>
            <div className="max-h-[220px] overflow-y-auto divide-y divide-[#1E2534] text-[12px]">
              {transactions.slice(0, 10).map((tx) => (
                <div key={tx.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-[#F8FAFC] truncate">{tx.group_name}</div>
                    <div className="text-[11px] font-mono text-[#7C8DA6]">
                      {tx.id} · {tx.tx_date} · {tx.tx_type}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums font-semibold text-[#F8FAFC]">{formatETB(tx.amount_etb)}</div>
                    <div className="text-[10px] text-[#7C8DA6]">{tx.policy_status === 'APPROVED' ? 'Approved rule' : 'Pending policy'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Cumulative Tranche Guard & §36 Cohort Reconciliation (§35.1, §49.2) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard
          title="Cumulative Tranche &amp; Duplicate-Payment Guard (§35.1, §49.2)"
          subtitle={trancheData?.cumulative_summary_note ?? 'Blocks second payment of any tranche per member or duplicate idempotency key.'}
          className="xl:col-span-8"
        >
          <div className="flex flex-wrap gap-2 mb-3">
            <button
              type="button"
              disabled={trancheLoading}
              onClick={() =>
                void runTrancheCheck(false, {
                  member_ref: 'WEEG-DB-001',
                  cohort: 'EXISTING_FIRST_200',
                  tranche_type: 'TOPUP_20K',
                  amount_etb: 20000,
                })
              }
              className="px-3 py-1.5 rounded-[8px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#FDE68A] text-[11.5px] font-semibold"
            >
              Test Duplicate Block: WEEG-DB-001 TOPUP_20K (409)
            </button>
            <button
              type="button"
              disabled={trancheLoading}
              onClick={() =>
                void runTrancheCheck(false, {
                  member_ref: 'WEEG-DB-002',
                  cohort: 'EXISTING_REMAINING_350',
                  tranche_type: 'TOPUP_20K',
                  amount_etb: 20000,
                })
              }
              className="px-3 py-1.5 rounded-[8px] border border-[#34D399]/35 bg-[#34D399]/12 text-[#6EE7B7] text-[11.5px] font-semibold"
            >
              Check Planned Top-Up: WEEG-DB-002 TOPUP_20K
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px] mb-3">
            <input
              value={trancheMember}
              onChange={(e) => setTrancheMember(e.target.value)}
              placeholder="Member ref"
              className="h-9 px-2.5 border border-[#232B3B] rounded-[10px] font-mono"
            />
            <select
              value={trancheType}
              onChange={(e) => setTrancheType(e.target.value as TrancheRecord['tranche_type'])}
              className="h-9 px-2 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
            >
              <option value="INITIAL_15K">INITIAL_15K</option>
              <option value="TOPUP_20K">TOPUP_20K</option>
              <option value="NEW_COHORT_25K">NEW_COHORT_25K</option>
              <option value="NEW_COHORT_15K_LOAN">NEW_COHORT_15K_LOAN</option>
            </select>
            <input
              value={trancheKey}
              onChange={(e) => setTrancheKey(e.target.value)}
              placeholder="Idempotency key"
              className="h-9 px-2.5 border border-[#232B3B] rounded-[10px] font-mono text-[11px]"
            />
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={trancheLoading}
                onClick={() => void runTrancheCheck(false)}
                className="flex-1 h-9 px-2.5 rounded-[10px] bg-[#6D28D9] text-white font-semibold text-[11.5px]"
              >
                Check
              </button>
              <button
                type="button"
                disabled={trancheLoading}
                onClick={() => void runTrancheCheck(true)}
                className="h-9 px-2.5 rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[#F8FAFC] font-semibold text-[11.5px]"
              >
                Record
              </button>
            </div>
          </div>

          {trancheResult && (
            <div
              className={`mb-3 p-3 rounded-[10px] border text-[12px] flex items-start gap-2 ${
                trancheResult.allowed
                  ? 'bg-[#34D399]/12 border-[#34D399]/35 text-[#6EE7B7]'
                  : 'bg-[#F87171]/12 border-[#F87171]/40 text-[#FCA5A5]'
              }`}
            >
              {trancheResult.allowed ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <strong>{trancheResult.allowed ? 'ELIGIBLE' : `BLOCKED (HTTP ${trancheResult.statusCode ?? 409})`}</strong> — {trancheResult.reason}
              </div>
            </div>
          )}

          <div className="overflow-x-auto border border-[#232B3B] rounded-[10px]">
            <table className="w-full text-[11.5px]">
              <thead className="bg-[#161B26] border-b border-[#232B3B] text-left text-[#7C8DA6]">
                <tr>
                  <th className="py-2 px-3 font-medium">Member</th>
                  <th className="py-2 px-3 font-medium">Tranche</th>
                  <th className="py-2 px-3 font-medium text-right">Amount</th>
                  <th className="py-2 px-3 font-medium">Event Date</th>
                  <th className="py-2 px-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2534]">
                {(trancheData?.tranches ?? []).map((t) => (
                  <tr key={t.id} className="hover:bg-[#161B26]">
                    <td className="py-2 px-3 font-mono font-semibold text-[#F8FAFC]">
                      {t.member_ref}
                      <div className="text-[10px] font-normal text-[#64748B]">{t.id}</div>
                    </td>
                    <td className="py-2 px-3 font-mono text-[#CBD5E1]">{t.tranche_type}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{formatETB(t.amount_etb)}</td>
                    <td className="py-2 px-3 font-mono text-[#7C8DA6]">
                      {t.event_date}
                      {t.is_back_entered && <span className="ml-1 text-[#F5C451]">(back)</span>}
                    </td>
                    <td className="py-2 px-3">
                      <StatusLabel variant={t.status === 'PLANNED' ? 'blue' : 'green'}>
                        {t.status}
                      </StatusLabel>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Cohort Loan Reconciliation (§36)"
          subtitle="Deterministic BigInt santim check vs endline report."
          className="xl:col-span-4"
        >
          <div className="space-y-3 text-[12.5px]">
            <div className="p-3 rounded-[10px] bg-[#161B26] border border-[#232B3B] space-y-1.5 font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#7C8DA6] font-sans">351 IDP × ETB 3,750</span>
                <span>ETB {Number(trancheData?.cohort_reconciliation.expected_351_idp_199_host.idp_total_etb ?? 1316250).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7C8DA6] font-sans">199 Host × ETB 7,500</span>
                <span>ETB {Number(trancheData?.cohort_reconciliation.expected_351_idp_199_host.host_total_etb ?? 1492500).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#283144] font-bold text-[#F8FAFC]">
                <span className="font-sans">Expected Total</span>
                <span>ETB {Number(trancheData?.cohort_reconciliation.expected_351_idp_199_host.combined_total_etb ?? 2808750).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
            <div className="p-3 rounded-[10px] bg-[#F5C451]/12 border border-[#F5C451]/35 text-[#FDE68A] text-[12px]">
              <div className="font-semibold mb-1">Endline Report Discrepancy ({trancheData?.cohort_reconciliation.disputed_ref ?? 'REC-S36-06'})</div>
              <div>
                Endline reports <strong className="font-mono">ETB {Number(trancheData?.cohort_reconciliation.endline_reported_etb ?? 2782500).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong> (difference of <strong className="font-mono">ETB 26,250.00</strong>). Tracked in Data Quality &amp; Reconciliation Register; verify member status with JeCCDO.
              </div>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
