import React, { useState } from 'react';
import { RotateCcw, Plus, FileText } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { SourceDocument } from '../types/mignote';
import { SectionCard, StatusLabel } from '../components/SharedUI';
import { ROLE_META } from '../i18n/translations';

export const AdminSettings: React.FC = () => {
  const {
    role,
    sourceDocuments,
    addSourceDocument,
    eligibilityWeights,
    updateEligibilityWeights,
    loanPolicy,
    updateLoanPolicy,
    auditLogs,
    resetDemoData,
  } = useMignote();

  // Source doc form
  const [docTitle, setDocTitle] = useState('');
  const [docOrg, setDocOrg] = useState('EOTC-DICAC');
  const [docType, setDocType] = useState<SourceDocument['doc_type']>('Monitoring Dataset');
  const [docPeriod, setDocPeriod] = useState('Q2 2026–2027');

  // Local weights editor
  const [weights, setWeights] = useState(eligibilityWeights);
  const weightSum =
    weights.vulnerability +
    weights.economic_status +
    weights.female_headed_inclusion +
    weights.youth +
    weights.disability +
    weights.livelihood_readiness +
    weights.community_validation;

  const handleUploadDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    addSourceDocument({
      id: `DOC-${String(sourceDocuments.length + 1).padStart(3, '0')}`,
      title: docTitle.trim(),
      source_org: docOrg,
      doc_type: docType,
      reporting_period: docPeriod,
      version: 'v1.0-PROV',
      upload_date: new Date().toISOString().slice(0, 10),
      uploaded_by: ROLE_META[role].short,
      approval_status: 'PROVISIONAL',
      extracted_items_count: 0,
      notes: 'Registered via Source Document Management. AI-extracted data remains PROVISIONAL until reviewed.',
      component: docOrg.includes('JeCCDO') ? 'COMPONENT_2' : 'COMPONENT_1',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: ROLE_META[role].short,
      updated_by: ROLE_META[role].short,
      verification_status: 'PROVISIONAL',
      source_ref: `DOC-${sourceDocuments.length + 1}`,
      record_status: 'PROVISIONAL',
    });
    setDocTitle('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">
            Administration, Source Documents & Audit Trail
          </h1>
          <p className="text-[13px] text-[#5B6E87] mt-1">
            Manage provisional configurations, source evidence registry, policy verification, and immutable audit logs.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="h-9 px-3.5 rounded-[10px] border border-[#E1E9F2] bg-white text-[12px] font-medium text-[#4A5F79] hover:bg-[#F5F9FE] inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Seed Data
        </button>
      </div>

      {/* Source Document Management */}
      <SectionCard
        title="Source Document Management"
        subtitle="AI-extracted figures remain PROVISIONAL until reviewed by an authorized officer."
      >
        <form onSubmit={handleUploadDoc} className="grid grid-cols-1 md:grid-cols-5 gap-2.5 mb-4 text-[12.5px]">
          <input
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="Document title..."
            className="md:col-span-2 h-9 px-3 border border-[#E1E9F2] rounded-[10px]"
          />
          <input
            value={docOrg}
            onChange={(e) => setDocOrg(e.target.value)}
            placeholder="Source org"
            className="h-9 px-3 border border-[#E1E9F2] rounded-[10px]"
          />
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as SourceDocument['doc_type'])}
            className="h-9 px-2.5 border border-[#E1E9F2] rounded-[10px] bg-white"
          >
            <option>Annual Report</option>
            <option>Project Proposal</option>
            <option>LogFrame Matrix</option>
            <option>Monitoring Dataset</option>
            <option>Survey File</option>
            <option>Financial Statement</option>
            <option>Beneficiary List</option>
            <option>Training Report</option>
          </select>
          <button
            type="submit"
            className="h-9 px-3 rounded-[10px] bg-[#0E8A44] text-white font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Register
          </button>
        </form>
        <div className="divide-y divide-[#EEF3F9] text-[12px]">
          {sourceDocuments.map((doc) => (
            <div key={doc.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#5B6E87] shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-[#0D2240]">{doc.title}</div>
                  <div className="text-[11px] text-[#5B6E87]">
                    {doc.id} · {doc.source_org} · {doc.doc_type} · {doc.reporting_period} · {doc.version}
                  </div>
                </div>
              </div>
              <StatusLabel variant={doc.approval_status === 'APPROVED' ? 'green' : 'amber'}>
                {doc.approval_status}
              </StatusLabel>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Policy & Weights Configuration */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SectionCard
          title="Eligibility Scoring Weights (Agent 1)"
          subtitle={`Version ${weights.version} · Must sum to 100% (currently ${weightSum}%)`}
          action={<StatusLabel variant={weights.status === 'APPROVED' ? 'green' : 'amber'}>{weights.status}</StatusLabel>}
        >
          <div className="grid grid-cols-2 gap-3 text-[12px]">
            {(
              [
                ['vulnerability', 'Displacement & Vulnerability'],
                ['economic_status', 'Economic Vulnerability'],
                ['female_headed_inclusion', 'Female-Headed Inclusion'],
                ['youth', 'Youth Participation'],
                ['disability', 'Disability Inclusion'],
                ['livelihood_readiness', 'Livelihood Readiness'],
                ['community_validation', 'Community Validation'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2">
                <span className="text-[#4A5F79] truncate">{label}</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={weights[key]}
                  onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
                  className="w-16 h-8 px-2 font-mono text-right border border-[#E1E9F2] rounded-[8px]"
                />
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={weightSum !== 100}
              onClick={() => updateEligibilityWeights({ ...weights, version: 'v1.0-CUSTOM', status: 'PROVISIONAL' })}
              className="px-3.5 py-2 text-[12px] font-medium rounded-[10px] border border-[#E1E9F2] bg-white disabled:opacity-40"
            >
              Save Provisional Weights
            </button>
            <button
              type="button"
              disabled={weightSum !== 100}
              onClick={() => updateEligibilityWeights({ ...weights, version: 'v1.0-APPROVED', status: 'APPROVED' })}
              className="px-3.5 py-2 text-[12px] font-medium rounded-[10px] bg-[#0E8A44] text-white disabled:opacity-40"
            >
              Approve Framework
            </button>
          </div>
        </SectionCard>

        <SectionCard
          title="Differential Revolving Loan Policy Verification"
          subtitle={`Current Policy: ${loanPolicy.version}`}
          action={
            <StatusLabel variant={loanPolicy.status === 'APPROVED' ? 'green' : 'amber'}>
              {loanPolicy.status}
            </StatusLabel>
          }
        >
          <p className="text-[12.5px] text-[#4A5F79] leading-relaxed">{loanPolicy.notes}</p>
          <div className="mt-3 p-3 rounded-[10px] bg-[#F5F9FE] border border-[#E1E9F2] text-[12px] font-mono space-y-1">
            <div>Standard Loan: ETB {loanPolicy.standard_loan_amount_etb.toLocaleString()}</div>
            <div>IDP Proposed: {loanPolicy.idp_repayment_pct}% = ETB {Math.round(loanPolicy.standard_loan_amount_etb * loanPolicy.idp_repayment_pct / 100).toLocaleString()}</div>
            <div>Host Proposed: {loanPolicy.host_repayment_pct}% = ETB {Math.round(loanPolicy.standard_loan_amount_etb * loanPolicy.host_repayment_pct / 100).toLocaleString()}</div>
            <div>Wage Subsidy Rule: up to {loanPolicy.wage_subsidy_max_pct_min_wage}% min wage for {loanPolicy.wage_subsidy_max_months} months</div>
          </div>
          <div className="mt-4 flex gap-2">
            {loanPolicy.status !== 'APPROVED' ? (
              <button
                type="button"
                onClick={() =>
                  updateLoanPolicy(
                    { ...loanPolicy, status: 'APPROVED', last_updated: new Date().toISOString().slice(0, 10) },
                    'Finance & leadership verified differential repayment policy (demo).'
                  )
                }
                className="px-4 py-2 text-[12px] font-medium rounded-[10px] bg-[#0E8A44] text-white"
              >
                Mark Policy Verified & Approved
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  updateLoanPolicy(
                    { ...loanPolicy, status: 'PENDING_POLICY_VERIFICATION', last_updated: new Date().toISOString().slice(0, 10) },
                    'Reverted policy status for re-verification.'
                  )
                }
                className="px-4 py-2 text-[12px] font-medium rounded-[10px] border border-[#F7D49B] bg-[#FFF4E3] text-[#9A4E0B]"
              >
                Revert to Pending Verification
              </button>
            )}
          </div>
        </SectionCard>
      </div>

      {/* Immutable Audit Trail */}
      <SectionCard
        title="Immutable Audit Log"
        subtitle="Tracks record creation, edits, approvals, agent runs, role switches, and masked vault events."
        className="p-0 overflow-hidden"
      >
        <div className="overflow-x-auto max-h-[340px]">
          <table className="w-full text-[11.5px]">
            <thead className="bg-[#F5F9FE] border-b border-[#E1E9F2] text-left text-[#5B6E87] sticky top-0">
              <tr>
                <th className="py-2 px-4 font-medium">Timestamp</th>
                <th className="py-2 px-3 font-medium">User / Role</th>
                <th className="py-2 px-3 font-medium">Action</th>
                <th className="py-2 px-3 font-medium">Record</th>
                <th className="py-2 px-3 font-medium">Change</th>
                <th className="py-2 px-4 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#F5F9FE]">
                  <td className="py-2 px-4 font-mono text-[#5B6E87] whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-2 px-3">
                    <div className="font-medium text-[#0D2240]">{log.user_name}</div>
                    <div className="text-[10.5px] font-mono text-[#5B6E87]">{log.user_role}</div>
                  </td>
                  <td className="py-2 px-3 font-mono text-[#0D2240]">{log.action}</td>
                  <td className="py-2 px-3 font-mono text-[#4A5F79]">{log.record_id}</td>
                  <td className="py-2 px-3 font-mono text-[11px] text-[#4A5F79]">
                    {log.previous_value} → {log.new_value}
                  </td>
                  <td className="py-2 px-4 text-[#4A5F79] max-w-[280px]">{log.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};
