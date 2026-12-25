import React from 'react';
import { Bot, ArrowRight, ShieldCheck, Activity, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMignote } from '../context/MignoteContext';
import {
  EmptyState,
  JsonEnvelopeViewer,
  MetricTile,
  PageHeader,
  SectionCard,
  StatusLabel,
} from '../components/SharedUI';

const AGENT_REGISTRY = [
  {
    id: 'AGENT_1',
    name: 'Eligibility & Conflict-Sensitivity Triage',
    route: '/intake',
    scope: 'Weighted scoring, duplicate holds, and 60/40 host-refugee balance checks.',
    output: 'PROPOSED_ENROLLMENT',
    accent: 'bg-[#EBF3FD] text-[#0057B8]',
  },
  {
    id: 'AGENT_2',
    name: 'Livelihood Roadmap & Market Matching',
    route: '/roadmaps',
    scope: 'Skills mapping, business pathways, and confirmed vs. hypothetical partner options.',
    output: 'PROPOSED_GRANT',
    accent: 'bg-[#FFF4E3] text-[#C26A08]',
  },
  {
    id: 'AGENT_3',
    name: 'Adaptive Finance & Inflation Watch',
    route: '/finance',
    scope: 'Variance alerts, inflation exposure, and loan policy verification warnings.',
    output: 'FINANCE_ALERT',
    accent: 'bg-[#E6F6EC] text-[#0E8A44]',
  },
  {
    id: 'AGENT_4',
    name: 'Protection, MHPSS & GBV Triage',
    route: '/safeguarding',
    scope: 'Segregated vault access, PII redaction, and strict Consent Hard Gate enforcement.',
    output: 'TRIAGE_ASSESSMENT',
    accent: 'bg-[#FEECEC] text-[#C81E1E]',
  },
  {
    id: 'AGENT_5',
    name: 'MEL Auditor & Donor Report Writer',
    route: '/reports',
    scope: 'Citation locking, missing denominator detection, and reconciliation flags.',
    output: 'DRAFT_REPORT',
    accent: 'bg-[#EEF3F9] text-[#0D2240]',
  },
] as const;

export const AgentActivityCentre: React.FC = () => {
  const { agentRuns, approvals } = useMignote();
  const navigate = useNavigate();

  const totalPending = approvals.filter((a) => a.status === 'PENDING').length;
  const completedRuns = agentRuns.filter((r) => r.status === 'COMPLETED').length;

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Server-side agents · Schema validated"
        title="Agent Activity Centre"
        subtitle="Registry of Mignote AI's five specialized agents. Every execution returns a structured proposal requiring explicit human approval before changing records."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricTile
          label="Specialized Agents"
          value={AGENT_REGISTRY.length}
          subtext="All endpoints configured"
          icon={<Bot className="w-5 h-5" />}
          accent="blue"
        />
        <MetricTile
          label="Session Executions"
          value={completedRuns}
          subtext={`${agentRuns.length} total recorded`}
          icon={<Activity className="w-5 h-5" />}
          accent="green"
        />
        <MetricTile
          label="Queued for Approval"
          value={totalPending}
          subtext="Human-in-the-loop required"
          icon={<Clock className="w-5 h-5" />}
          accent="orange"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {AGENT_REGISTRY.map((ag) => {
          const runs = agentRuns.filter((r) => r.agent_id === ag.id);
          const pending = approvals.filter(
            (a) => a.agent_id === ag.id && a.status === 'PENDING'
          ).length;
          const avgMs = runs.length
            ? Math.round(runs.reduce((s, r) => s + (r.duration_ms ?? 0), 0) / runs.length)
            : null;

          return (
            <section
              key={ag.id}
              className="mignote-card mignote-card-interactive p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${ag.accent}`}>
                    <Bot className="w-4.5 h-4.5" />
                  </div>
                  <StatusLabel variant={runs.length > 0 ? 'green' : 'slate'} icon={runs.length > 0 ? 'check' : 'clock'}>
                    {runs.length > 0 ? 'Active' : 'Standby'}
                  </StatusLabel>
                </div>
                <div className="text-[11px] font-mono text-[#5B6E87] mb-0.5">
                  {ag.id} · {ag.output}
                </div>
                <h2 className="text-[15px] font-bold text-[#0D2240] leading-snug">
                  {ag.name}
                </h2>
                <p className="text-[12.5px] text-[#5B6E87] mt-1.5 leading-relaxed">
                  {ag.scope}
                </p>

                <div className="mt-4 pt-3 border-t border-[#EDF2F8] grid grid-cols-3 gap-2 text-[11.5px] tabular-nums">
                  <div>
                    <span className="text-[#5B6E87]">Runs</span>
                    <div className="font-mono font-bold text-[#0D2240] mt-0.5">{runs.length}</div>
                  </div>
                  <div>
                    <span className="text-[#5B6E87]">Pending</span>
                    <div className="font-mono font-bold text-[#C26A08] mt-0.5">{pending}</div>
                  </div>
                  <div>
                    <span className="text-[#5B6E87]">Avg time</span>
                    <div className="font-mono font-semibold text-[#0D2240] mt-0.5">
                      {avgMs ? `${avgMs}ms` : '—'}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(ag.route)}
                className="mt-4 w-full py-2 px-3.5 text-[12.5px] font-semibold rounded-[10px] border border-[#D4DFEC] bg-[#F6F9FD] hover:bg-[#0057B8] hover:text-white hover:border-[#0057B8] text-[#0D2240] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                Open Workspace <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </section>
          );
        })}
      </div>

      <SectionCard
        title="Recent Structured Executions"
        subtitle="Protection Vault narratives are strictly masked from this general activity view."
        icon={<ShieldCheck className="w-4.5 h-4.5 text-[#0E8A44]" />}
      >
        {agentRuns.length === 0 ? (
          <EmptyState
            title="No session executions yet"
            description="Run any specialized agent from Intake, Livelihood Roadmaps, Finance, Safeguarding Vault, or Report Studio to inspect its validated JSON output here."
          />
        ) : (
          <div className="space-y-4">
            {agentRuns.slice(0, 6).map((run) => (
              <div key={run.execution_id}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] mb-1">
                  <span className="font-mono font-semibold text-[#0D2240]">
                    {run.agent_id} · {run.execution_id} · {run.output_type}
                  </span>
                  <span className="text-[#5B6E87] font-mono tabular-nums">
                    {run.timestamp.slice(0, 19).replace('T', ' ')}
                  </span>
                </div>
                {run.agent_id === 'AGENT_4' ? (
                  <div className="p-3.5 rounded-[10px] bg-[#0D2240] text-[#D4E2F4] text-[12px] font-mono">
                    Restricted: Protection Vault triage envelope masked from general activity centre.
                  </div>
                ) : (
                  <JsonEnvelopeViewer envelope={run} />
                )}
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
};
