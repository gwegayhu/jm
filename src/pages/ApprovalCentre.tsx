import React, { useMemo, useState } from 'react';
import { CheckSquare, Clock, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { ApprovalRequest } from '../types/mignote';
import { MetricTile, ModalShell, PageHeader, StatusLabel } from '../components/SharedUI';

export const ApprovalCentre: React.FC = () => {
  const { approvals, decideApproval, permissions, currentUser, componentFilter } = useMignote();
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED'
  >('PENDING');
  const [selected, setSelected] = useState<ApprovalRequest | null>(null);
  const [reason, setReason] = useState('');

  const scoped = useMemo(
    () =>
      approvals.filter((a) =>
        componentFilter === 'ALL' ? true : a.component === componentFilter
      ),
    [approvals, componentFilter]
  );

  const filtered = useMemo(
    () =>
      scoped.filter((a) =>
        statusFilter === 'ALL' ? true : a.status === statusFilter
      ),
    [scoped, statusFilter]
  );

  const pendingCount = scoped.filter((a) => a.status === 'PENDING').length;
  const highRiskPending = scoped.filter(
    (a) => a.status === 'PENDING' && (a.risk_level === 'Critical' || a.risk_level === 'High')
  ).length;
  const approvedCount = scoped.filter((a) => a.status === 'APPROVED').length;
  const infoCount = scoped.filter((a) => a.status === 'INFO_REQUESTED').length;

  const handleDecision = (decision: 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED') => {
    if (!selected) return;
    if ((decision === 'REJECTED' || decision === 'INFO_REQUESTED') && !reason.trim()) return;
    decideApproval(
      selected.id,
      decision,
      reason.trim() || 'Authorized approval executed via Approval Centre.'
    );
    setSelected(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Governance · No silent mutations"
        title="Human Approval Centre"
        subtitle="Enrollments, grants, eligibility overrides, and reallocations update authoritative records only after an explicit human decision is logged here."
        actions={
          <div className="inline-flex bg-[#1A2130] p-1 rounded-[10px] border border-[#283144]">
            {(['PENDING', 'APPROVED', 'REJECTED', 'INFO_REQUESTED', 'ALL'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-[11.5px] font-semibold rounded-[8px] whitespace-nowrap transition-all ${
                  statusFilter === st
                    ? 'bg-[#6D28D9] text-white shadow-xs'
                    : 'text-[#A5B4C9] hover:text-[#F8FAFC]'
                }`}
              >
                {st === 'INFO_REQUESTED' ? 'Info Req.' : st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        }
      />

      {/* Executive Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Pending Review"
          value={pendingCount}
          subtext={`Of ${scoped.length} total requests`}
          icon={<Clock className="w-5 h-5" />}
          accent="orange"
        />
        <MetricTile
          label="High / Critical Risk"
          value={highRiskPending}
          subtext="Prioritize officer verification"
          icon={<AlertTriangle className="w-5 h-5" />}
          accent="crimson"
        />
        <MetricTile
          label="Approved"
          value={approvedCount}
          subtext="Logged with audit trail"
          icon={<CheckCircle2 className="w-5 h-5" />}
          accent="green"
        />
        <MetricTile
          label="Info Requested"
          value={infoCount}
          subtext="Awaiting field evidence"
          icon={<Info className="w-5 h-5" />}
          accent="blue"
        />
      </div>

      <section className="mignote-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px] border-collapse">
            <thead>
              <tr className="bg-[#171D29] border-b border-[#232B3B] text-left text-[#A5B4C9]">
                <th className="py-3 px-4 font-semibold whitespace-nowrap">Request</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Type / Agent</th>
                <th className="py-3 px-3 font-semibold">Recommendation</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Risk</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Status</th>
                <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F8]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[13px] text-[#7C8DA6]">
                    No approval requests match the selected filter.
                  </td>
                </tr>
              ) : (
                filtered.map((apr) => {
                  const isVault = apr.request_type === 'PROTECTION_WORKFLOW_TASK';
                  const isFinance =
                    apr.request_type === 'GRANT_DISBURSEMENT' ||
                    apr.request_type === 'FINANCIAL_REALLOCATION';
                  const isEnrollment =
                    apr.request_type === 'ENROLLMENT_RECOMMENDATION' ||
                    apr.request_type === 'ELIGIBILITY_OVERRIDE';
                  const isSelf =
                    currentUser?.full_name?.trim().toLowerCase() ===
                    apr.requesting_officer.trim().toLowerCase();
                  const allowed = isVault
                    ? permissions.canAccessVault
                    : isFinance
                      ? permissions.canApproveGrants
                      : isEnrollment
                        ? permissions.canApproveEnrollments
                        : true;
                  return (
                    <tr
                      key={apr.id}
                      className="hover:bg-[#181E2B] transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 min-w-[215px]">
                        <div className="font-mono text-[11px] font-semibold text-[#7C8DA6] tabular-nums">
                          {apr.id} · {apr.date_submitted}
                        </div>
                        <div className="font-semibold text-[#F8FAFC] mt-0.5 leading-snug">
                          {isVault && !allowed
                            ? 'Authorized protection review task (restricted)'
                            : apr.title}
                        </div>
                        <div className="text-[11.5px] text-[#7C8DA6] mt-0.5">
                          {apr.requesting_officer} · {apr.component === 'COMPONENT_1' ? 'C1 Addis' : 'C2 Debre Birhan'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[11.5px] font-mono text-[#A5B4C9] whitespace-nowrap">
                        <div className="font-medium">{apr.request_type.replace(/_/g, ' ')}</div>
                        <div className="text-[#7C8DA6] mt-0.5">{apr.agent_id}</div>
                      </td>
                      <td className="py-3.5 px-3 max-w-[290px] text-[12px] text-[#A5B4C9] leading-relaxed">
                        {apr.agent_recommendation}
                        {apr.decision_reason && (
                          <div className="text-[11.5px] text-[#7C8DA6] mt-1.5 pt-1.5 border-t border-[#1E2534]">
                            <strong className="text-[#F8FAFC]">Decision:</strong> {apr.decision_reason} ({apr.decided_by})
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusLabel
                          variant={
                            apr.risk_level === 'Critical'
                              ? 'crimson'
                              : apr.risk_level === 'High' || apr.risk_level === 'Medium'
                                ? 'amber'
                                : 'slate'
                          }
                        >
                          {apr.risk_level}
                        </StatusLabel>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusLabel
                          variant={
                            apr.status === 'APPROVED'
                              ? 'green'
                              : apr.status === 'PENDING'
                                ? 'amber'
                                : apr.status === 'REJECTED'
                                  ? 'crimson'
                                  : 'blue'
                          }
                        >
                          {apr.status.replace('_', ' ')}
                        </StatusLabel>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {apr.status === 'PENDING' ? (
                          <button
                            type="button"
                            disabled={!allowed || isSelf}
                            title={
                              isSelf
                                ? 'Separation of duties: you cannot approve a request you submitted.'
                                : !allowed
                                  ? 'Your role does not have permission to decide this request.'
                                  : 'Review and log decision'
                            }
                            onClick={() => {
                              setSelected(apr);
                              setReason('');
                            }}
                            className="px-3 py-1.5 text-[12px] font-semibold rounded-[8px] bg-[#6D28D9] hover:bg-[#5B21B6] text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            {isSelf ? 'Creator' : 'Review'}
                          </button>
                        ) : (
                          <span className="text-[11.5px] font-medium text-[#7C8DA6]">Logged</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <ModalShell
          title={selected.title}
          subtitle={`${selected.id} · ${selected.request_type}`}
          onClose={() => setSelected(null)}
        >
          <div className="p-3.5 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[12.5px] space-y-2">
            <div>
              <span className="font-semibold text-[#F8FAFC]">Target Record:</span>{' '}
              <span className="font-mono text-[#A5B4C9]">{selected.target_record_id}</span>
            </div>
            <div>
              <span className="font-semibold text-[#F8FAFC]">Recommendation:</span>{' '}
              <span className="text-[#A5B4C9]">{selected.agent_recommendation}</span>
            </div>
            <div>
              <span className="font-semibold text-[#F8FAFC]">Evidence:</span>{' '}
              <span className="text-[#A5B4C9]">{selected.supporting_evidence.join(', ')}</span>
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-[12px] font-semibold text-[#F8FAFC] mb-1.5">
              Justification (mandatory for Reject or Request Info)
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter justification for the immutable audit trail..."
              className="w-full px-3 py-2 text-[13px] border border-[#2C364B] rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/20 focus:border-[#A78BFA]"
            />
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={!reason.trim()}
              onClick={() => handleDecision('INFO_REQUESTED')}
              className="px-3.5 py-2 text-[12px] font-semibold rounded-[9px] border border-[#2C364B] text-[#A5B4C9] hover:bg-[#161B26] disabled:opacity-45 transition-colors"
            >
              Request Info
            </button>
            <button
              type="button"
              disabled={!reason.trim()}
              onClick={() => handleDecision('REJECTED')}
              className="px-3.5 py-2 text-[12px] font-semibold rounded-[9px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#F5C451] hover:bg-[#F5C451]/22 disabled:opacity-45 transition-colors"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={() => handleDecision('APPROVED')}
              className="px-4 py-2 text-[12px] font-semibold rounded-[9px] bg-[#059669] hover:bg-[#047857] text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5" /> Approve
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
};
