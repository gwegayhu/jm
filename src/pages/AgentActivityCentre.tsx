import React, { useMemo, useState } from 'react';
import {
  Bot,
  ArrowRight,
  ShieldCheck,
  Activity,
  Clock,
  Database,
  Cpu,
  Sparkles,
  Lock,
  UserCheck,
  FileCheck2,
  AlertTriangle,
  LayoutList,
  GitBranch,
  ChevronRight,
} from 'lucide-react';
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

type StepActor = 'SYSTEM' | 'CODE_RULE' | 'AI_DRAFT' | 'GUARDRAIL' | 'HUMAN_ROLE' | 'AUDIT_LEDGER';

interface WorkflowStep {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  actor: StepActor;
  actorLabel: string;
  inputs: string[];
  outputs: string[];
  guardrail: string;
  escalation: string;
  sla: string;
}

interface AgentWorkflowDef {
  id: 'AGENT_1' | 'AGENT_2' | 'AGENT_3' | 'AGENT_4' | 'AGENT_5';
  name: string;
  shortName: string;
  route: string;
  scope: string;
  output: string;
  approverRole: string;
  boundary: 'GENERAL' | 'RESTRICTED_PERSONAL' | 'PROTECTED_VAULT';
  accentClass: string;
  badgeColor: string;
  steps: WorkflowStep[];
}

const ACTOR_META: Record<
  StepActor,
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: string; border: string }
> = {
  SYSTEM: {
    label: 'Trigger',
    icon: Database,
    tone: 'text-[#38BDF8] bg-[#38BDF8]/12',
    border: 'border-[#38BDF8]/35',
  },
  CODE_RULE: {
    label: 'Code Rules',
    icon: Cpu,
    tone: 'text-[#34D399] bg-[#34D399]/12',
    border: 'border-[#34D399]/35',
  },
  AI_DRAFT: {
    label: 'AI Proposal',
    icon: Sparkles,
    tone: 'text-[#F47B20] bg-[#F47B20]/14',
    border: 'border-[#F47B20]/45',
  },
  GUARDRAIL: {
    label: 'Safety Gate',
    icon: Lock,
    tone: 'text-[#F5C451] bg-[#F5C451]/12',
    border: 'border-[#F5C451]/35',
  },
  HUMAN_ROLE: {
    label: 'Human Gate',
    icon: UserCheck,
    tone: 'text-white bg-[#2D52A2]',
    border: 'border-[#2D52A2]',
  },
  AUDIT_LEDGER: {
    label: 'Applied & Logged',
    icon: FileCheck2,
    tone: 'text-[#34D399] bg-[#34D399]/12',
    border: 'border-[#34D399]/35',
  },
};

const AGENT_WORKFLOWS: AgentWorkflowDef[] = [
  {
    id: 'AGENT_1',
    name: 'Eligibility & Conflict-Sensitivity Triage',
    shortName: 'Eligibility Triage',
    route: '/intake',
    scope: 'Weighted scoring, duplicate holds, and 60/40 host–refugee balance checks for right holder intake.',
    output: 'PROPOSED_ENROLLMENT',
    approverRole: 'MEAL Officer / Programme Lead',
    boundary: 'RESTRICTED_PERSONAL',
    accentClass: 'bg-[#2D52A2]/18 text-[#5B8CF5]',
    badgeColor: '#2D52A2',
    steps: [
      {
        id: 'A1-S1',
        order: 1,
        title: 'Right Holder Intake',
        subtitle: 'Household registration & consent captured',
        actor: 'SYSTEM',
        actorLabel: 'Intake Form / Enumerator',
        inputs: ['Household profile (pseudonymous)', 'Displacement status', 'Consent flag', 'Sub-city / Kebele'],
        outputs: ['DRAFT_INTAKE record', 'Event date & back-entry tag'],
        guardrail: 'Consent flag must be confirmed before triage proceeds.',
        escalation: 'Hold record in Draft if identity documents or consent are missing.',
        sla: 'Immediate',
      },
      {
        id: 'A1-S2',
        order: 2,
        title: 'Deterministic Scoring & Dedup',
        subtitle: 'Weighted eligibility math & duplicate scan',
        actor: 'CODE_RULE',
        actorLabel: 'Server Rules Engine',
        inputs: ['Approved vulnerability weights', 'Existing Right Holder Registry', 'Active cohort quotas'],
        outputs: ['Numeric eligibility score', 'Fuzzy duplicate matches', '60/40 host–refugee balance delta'],
        guardrail: 'No LLM performs arithmetic, weighting, or duplicate matching.',
        escalation: 'Auto-flag possible duplicates for manual identity verification.',
        sla: '< 2 sec',
      },
      {
        id: 'A1-S3',
        order: 3,
        title: 'AI Triage Summary Draft',
        subtitle: 'Structured rationale citing verified IDs',
        actor: 'AI_DRAFT',
        actorLabel: 'AGENT_1 (Proposal Only)',
        inputs: ['Rule engine score', 'Conflict-sensitivity flags', 'Quota delta snapshot'],
        outputs: ['PROPOSED_ENROLLMENT JSON', 'Rationale citing field IDs'],
        guardrail: 'Schema validated; rejects ungrounded claims or altered scores.',
        escalation: 'Fallback to raw rule-engine summary if AI envelope fails validation.',
        sla: '< 5 sec',
      },
      {
        id: 'A1-S4',
        order: 4,
        title: 'Conflict & SoD Check',
        subtitle: 'Balance & preparer ≠ approver guard',
        actor: 'GUARDRAIL',
        actorLabel: 'Governance Policy Gate',
        inputs: ['Preparer user_id', 'Component quota status', 'Duplicate hold status'],
        outputs: ['Approval routing ticket', 'Conflict-sensitivity warning if skewed'],
        guardrail: 'Preparer can never approve their own submitted right holder.',
        escalation: 'Route to Programme Director if host/refugee balance exceeds tolerance.',
        sla: 'Immediate',
      },
      {
        id: 'A1-S5',
        order: 5,
        title: 'Human Enrollment Decision',
        subtitle: 'Approve, reject, or request verification',
        actor: 'HUMAN_ROLE',
        actorLabel: 'MEAL Officer / Programme Lead',
        inputs: ['Triage proposal', 'Supporting evidence refs', 'Duplicate resolution note'],
        outputs: ['Signed decision', 'Mandatory reason on reject/override'],
        guardrail: 'No agent can select, enroll, or reject a right holder.',
        escalation: 'Return to enumerator for field follow-up when info is incomplete.',
        sla: '48 hrs',
      },
      {
        id: 'A1-S6',
        order: 6,
        title: 'Registry Commit & Hash Log',
        subtitle: 'Activate right holder & assign mentor',
        actor: 'AUDIT_LEDGER',
        actorLabel: 'Registry + SHA-256 Audit Chain',
        inputs: ['Signed approval decision', 'Mentor caseload capacity'],
        outputs: ['Active Right Holder record', 'Tamper-evident audit entry'],
        guardrail: 'Immutable hash-chained entry records actor, timestamp, and reason.',
        escalation: 'Alert Admin if audit chain write fails — rollback state mutation.',
        sla: 'Immediate',
      },
    ],
  },
  {
    id: 'AGENT_2',
    name: 'Livelihood Roadmap & Market Matching',
    shortName: 'Livelihood Roadmaps',
    route: '/roadmaps',
    scope: 'Skills mapping, enterprise pathways, WEEG linkage, and confirmed vs. hypothetical partner options.',
    output: 'PROPOSED_GRANT',
    approverRole: 'Livelihood Officer / Finance Lead',
    boundary: 'RESTRICTED_PERSONAL',
    accentClass: 'bg-[#F47B20]/16 text-[#F47B20]',
    badgeColor: '#F47B20',
    steps: [
      {
        id: 'A2-S1',
        order: 1,
        title: 'Skills & Asset Profile',
        subtitle: 'Active right holder readiness snapshot',
        actor: 'SYSTEM',
        actorLabel: 'Mentor / Livelihood Officer',
        inputs: ['Household skills', 'SRI baseline scores', 'WEEG group membership', 'Local market site'],
        outputs: ['Roadmap intake request'],
        guardrail: 'Only active, consented right holders can initiate grant roadmaps.',
        escalation: 'Route back to Intake if enrollment status is still Pending.',
        sla: 'Immediate',
      },
      {
        id: 'A2-S2',
        order: 2,
        title: 'Tranche & Package Rules',
        subtitle: 'Cumulative grant history & cap check',
        actor: 'CODE_RULE',
        actorLabel: 'Finance Rules Engine',
        inputs: ['Prior disbursements (ETB 15k/20k)', 'Cohort cap (ETB 35k cumulative)', 'Verified partner list'],
        outputs: ['Eligible tranche amount', 'Duplicate tranche block flag'],
        guardrail: 'Hard-blocks any second payment of an already received tranche.',
        escalation: 'Lock disbursement & notify Finance if cumulative history is unconfirmed.',
        sla: '< 2 sec',
      },
      {
        id: 'A2-S3',
        order: 3,
        title: 'AI Pathway & Market Draft',
        subtitle: 'Proposes enterprise options & WEEG plan',
        actor: 'AI_DRAFT',
        actorLabel: 'AGENT_2 (Proposal Only)',
        inputs: ['Skills profile', 'Eligible tranche ceiling', 'Confirmed vs. hypothetical market partners'],
        outputs: ['PROPOSED_GRANT JSON', 'Clearly labelled draft business pathway'],
        guardrail: 'Distinguishes confirmed market partners from hypothetical options.',
        escalation: 'Label evidence gaps explicitly — never fabricate buyer agreements.',
        sla: '< 6 sec',
      },
      {
        id: 'A2-S4',
        order: 4,
        title: 'Readiness & Policy Gate',
        subtitle: 'Business training & WEEG savings check',
        actor: 'GUARDRAIL',
        actorLabel: 'Livelihood Policy Gate',
        inputs: ['Training completion flag', 'WEEG attendance', 'Reconciliation conflicts'],
        outputs: ['Checklist pass/hold status'],
        guardrail: 'Flags unverified partner assumptions before reaching approvers.',
        escalation: 'Place on Mentoring Hold if financial literacy training is incomplete.',
        sla: 'Immediate',
      },
      {
        id: 'A2-S5',
        order: 5,
        title: 'Human Grant Approval',
        subtitle: 'Dual review for business plan & amount',
        actor: 'HUMAN_ROLE',
        actorLabel: 'Livelihood Officer & Finance Officer',
        inputs: ['Proposed roadmap', 'Prior tranche proof', 'Market feasibility note'],
        outputs: ['Approved grant authorization', 'Amended amount or rejection note'],
        guardrail: 'Human authority required for every asset transfer or grant release.',
        escalation: 'Escalate overrides above cohort ceiling to Programme Director.',
        sla: '72 hrs',
      },
      {
        id: 'A2-S6',
        order: 6,
        title: 'Roadmap & Milestone Tracking',
        subtitle: 'Push approved plan to WEEG & Mentor view',
        actor: 'AUDIT_LEDGER',
        actorLabel: 'Roadmap Store + Audit Chain',
        inputs: ['Approved grant decision', 'Idempotency key'],
        outputs: ['Active livelihood roadmap', 'Fortnightly mentor check-in tasks'],
        guardrail: 'Idempotency key prevents duplicate tranche creation on retries.',
        escalation: 'Flag overdue milestones automatically during next home visit.',
        sla: 'Immediate',
      },
    ],
  },
  {
    id: 'AGENT_3',
    name: 'Adaptive Finance & Inflation Watch',
    shortName: 'Finance & Inflation',
    route: '/finance',
    scope: 'Budget variance alerts, inflation exposure, WEEG repayment monitoring, and loan policy verification.',
    output: 'FINANCE_ALERT',
    approverRole: 'Finance Manager / Programme Director',
    boundary: 'GENERAL',
    accentClass: 'bg-[#34D399]/14 text-[#34D399]',
    badgeColor: '#059669',
    steps: [
      {
        id: 'A3-S1',
        order: 1,
        title: 'Ledger & WEEG Event Sync',
        subtitle: 'Disbursements, savings & loan repayments',
        actor: 'SYSTEM',
        actorLabel: 'Finance Ledger & WEEG Groups',
        inputs: ['Historical €2.1M vs New €2.9M lines', 'WEEG savings/loan entries', 'FX & CPI reference'],
        outputs: ['Scoped financial snapshot'],
        guardrail: 'Strictly separates Phase 1 historical actuals from Phase 2 budgets.',
        escalation: 'Flag missing source documents before running variance analysis.',
        sla: 'Scheduled / On-demand',
      },
      {
        id: 'A3-S2',
        order: 2,
        title: 'Fixed-Precision Calculation',
        subtitle: 'Burn rates, variances & repayment splits',
        actor: 'CODE_RULE',
        actorLabel: 'Finance Calculator (No LLM)',
        inputs: ['Budget allocations', 'Actual disbursements', 'IDP/Host repayment rules'],
        outputs: ['Exact variance %', 'Purchasing power erosion', 'Repayment totals in ETB'],
        guardrail: 'All ETB/EUR arithmetic uses fixed-precision code — never an LLM.',
        escalation: 'Return NOT_CALCULABLE when denominator or FX baseline is missing.',
        sla: '< 2 sec',
      },
      {
        id: 'A3-S3',
        order: 3,
        title: 'AI Risk & Alert Narrative',
        subtitle: 'Explains cost drivers & budget options',
        actor: 'AI_DRAFT',
        actorLabel: 'AGENT_3 (Proposal Only)',
        inputs: ['Variance calculations', 'CPI pressure', 'Loan policy status'],
        outputs: ['FINANCE_ALERT JSON', 'Reallocation options citing line IDs'],
        guardrail: 'Rejects output containing any number not present in calculator input.',
        escalation: 'Keep raw variance table visible if AI narrative cannot be verified.',
        sla: '< 5 sec',
      },
      {
        id: 'A3-S4',
        order: 4,
        title: 'Policy & Duplicate Guard',
        subtitle: 'Verifies differential loan policy status',
        actor: 'GUARDRAIL',
        actorLabel: 'Finance Compliance Gate',
        inputs: ['Loan policy approval status', 'Tranche duplicate guard'],
        outputs: ['Unapproved-policy warning badge'],
        guardrail: 'Proposed IDP/Host repayment ratios are never auto-applied.',
        escalation: 'Block bulk loan adjustments until Finance signs off the policy.',
        sla: 'Immediate',
      },
      {
        id: 'A3-S5',
        order: 5,
        title: 'Finance Sign-Off',
        subtitle: 'Approve alert action or budget revision',
        actor: 'HUMAN_ROLE',
        actorLabel: 'Finance Manager / Director',
        inputs: ['Finance alert', 'Donor line flexibility rules', 'Supporting vouchers'],
        outputs: ['Approved adjustment / monitoring task', 'Donor waiver request if needed'],
        guardrail: 'No agent executes payments, transfers, or policy changes.',
        escalation: 'Trigger donor steering review if variance exceeds threshold.',
        sla: '5 days',
      },
      {
        id: 'A3-S6',
        order: 6,
        title: 'Alert Closure & Audit Trail',
        subtitle: 'Update reconciliation & ledger history',
        actor: 'AUDIT_LEDGER',
        actorLabel: 'Finance Log + SHA-256 Chain',
        inputs: ['Signed finance action'],
        outputs: ['Updated alert status', 'Donor-ready variance evidence'],
        guardrail: 'Every revision preserves original value, reason, and approver.',
        escalation: 'Carry open conflicts into Data Quality & Reconciliation register.',
        sla: 'Immediate',
      },
    ],
  },
  {
    id: 'AGENT_4',
    name: 'Protection, MHPSS & GBV Triage',
    shortName: 'Protection Vault',
    route: '/safeguarding',
    scope: 'Segregated encrypted vault, PII redaction, strict Consent Hard Gate, and confidential referral routing.',
    output: 'TRIAGE_ASSESSMENT',
    approverRole: 'Protection / Safeguarding Officer ONLY',
    boundary: 'PROTECTED_VAULT',
    accentClass: 'bg-[#F87171]/14 text-[#F87171]',
    badgeColor: '#DC2626',
    steps: [
      {
        id: 'A4-S1',
        order: 1,
        title: 'Confidential Vault Intake',
        subtitle: 'AES-256-GCM encrypted case capture',
        actor: 'SYSTEM',
        actorLabel: 'Segregated Vault / CBCM Route',
        inputs: ['Encrypted case payload', 'Category (GBV/PSEA/MHPSS)', 'Informed consent status'],
        outputs: ['Vault case ID (isolated store)'],
        guardrail: 'Never enters general logs, search index, knowledge graph, or dashboards.',
        escalation: 'Hide CBCM complaints naming staff from the named staff member.',
        sla: 'Immediate',
      },
      {
        id: 'A4-S2',
        order: 2,
        title: 'Consent Hard Gate & Redaction',
        subtitle: 'Mandatory consent check + PII masking',
        actor: 'CODE_RULE',
        actorLabel: 'Protection Filter Engine',
        inputs: ['Consent verified boolean', 'Amharic & Latin case narrative'],
        outputs: ['Redacted text tokens', 'Consent gate pass / block flag'],
        guardrail: 'Masks names, phones, addresses, IDs, and bank accounts before triage.',
        escalation: 'Halt non-emergency external referral if survivor consent is absent.',
        sla: '< 1 sec',
      },
      {
        id: 'A4-S3',
        order: 3,
        title: 'AI Urgency Triage Proposal',
        subtitle: 'Suggests referral pathway on redacted text',
        actor: 'AI_DRAFT',
        actorLabel: 'AGENT_4 (Vault-Isolated)',
        inputs: ['Redacted tokens ONLY', 'Authorized local referral directory'],
        outputs: ['TRIAGE_ASSESSMENT JSON', 'Draft referral pathway checklist'],
        guardrail: 'Raw identifiable narrative never leaves the encrypted vault boundary.',
        escalation: 'Fail closed — display manual Protection checklist if unavailable.',
        sla: '< 4 sec',
      },
      {
        id: 'A4-S4',
        order: 4,
        title: 'Small-Cell Suppression Gate',
        subtitle: 'Prevents re-identification in aggregates',
        actor: 'GUARDRAIL',
        actorLabel: 'Privacy Suppression Engine',
        inputs: ['Category counts per site/component'],
        outputs: ['Suppressed buckets (< 5 masked)', 'General dashboard aggregate'],
        guardrail: 'Counts 1–4 are always returned as "< 5 (suppressed)" to non-vault roles.',
        escalation: 'Zero case IDs, narratives, or timelines exposed outside Vault.',
        sla: 'Real-time',
      },
      {
        id: 'A4-S5',
        order: 5,
        title: 'Protection Officer Action',
        subtitle: 'Confirm safety plan, referral & closure',
        actor: 'HUMAN_ROLE',
        actorLabel: 'Protection / Safeguarding Officer',
        inputs: ['Full encrypted case (role-gated)', 'Triage recommendation', 'Survivor preferences'],
        outputs: ['Authorized referral record', 'Follow-up schedule'],
        guardrail: 'No agent can assign priority, contact services, or close a case.',
        escalation: 'Immediate escalation for Urgent GBV / PSEA / Child Protection.',
        sla: '24 hrs (Urgent)',
      },
      {
        id: 'A4-S6',
        order: 6,
        title: 'Isolated Vault Audit',
        subtitle: 'Masked envelope logged outside vault',
        actor: 'AUDIT_LEDGER',
        actorLabel: 'Vault Store + Masked Audit Log',
        inputs: ['Access event & action code'],
        outputs: ['Restricted access trail', 'Updated suppressed summary'],
        guardrail: 'General Activity Centre displays only "Masked from general view".',
        escalation: 'Alert Safeguarding Lead on any repeated unauthorized vault probe.',
        sla: 'Immediate',
      },
    ],
  },
  {
    id: 'AGENT_5',
    name: 'MEL Auditor & Donor Report Writer',
    shortName: 'MEL & Reports',
    route: '/reports',
    scope: 'Citation locking, missing denominator detection, reconciliation flags, and donor-ready narrative drafts.',
    output: 'DRAFT_REPORT',
    approverRole: 'MEAL Lead & Programme Director',
    boundary: 'GENERAL',
    accentClass: 'bg-[#38BDF8]/14 text-[#38BDF8]',
    badgeColor: '#0284C7',
    steps: [
      {
        id: 'A5-S1',
        order: 1,
        title: 'Indicator & Evidence Gather',
        subtitle: 'Pulls scoped LogFrame & suppressed metrics',
        actor: 'SYSTEM',
        actorLabel: 'Report Studio Trigger',
        inputs: ['Reporting period', 'Component scope', 'LogFrame matrix', 'Open reconciliation items'],
        outputs: ['Evidence bundle snapshot'],
        guardrail: 'Includes only approved/labelled data; flags DEMO DATA explicitly.',
        escalation: 'Warn user if period spans both Historical €2.1M and New €2.9M phases.',
        sla: 'Immediate',
      },
      {
        id: 'A5-S2',
        order: 2,
        title: 'Indicator & Conflict Audit',
        subtitle: 'Sum numerators/denominators & verify citations',
        actor: 'CODE_RULE',
        actorLabel: 'Indicator Engine (No LLM)',
        inputs: ['Raw numerators & denominators', 'Baseline refs', 'Data Quality Register'],
        outputs: ['Exact % values', 'NOT_CALCULABLE flags', 'Open conflict citations'],
        guardrail: 'Never averages percentages or invents missing baselines/denominators.',
        escalation: 'Surface unresolved conflicts alongside indicator tables — never hide.',
        sla: '< 2 sec',
      },
      {
        id: 'A5-S3',
        order: 3,
        title: 'AI Draft Report Section',
        subtitle: 'Writes donor prose bound to evidence IDs',
        actor: 'AI_DRAFT',
        actorLabel: 'AGENT_5 (Draft Writer)',
        inputs: ['Verified indicator JSON', 'Evidence citations', 'Suppressed vault stats'],
        outputs: ['DRAFT_REPORT JSON', 'Citation-locked narrative'],
        guardrail: 'Every claim must link to a real record/metric ID; labelled "AI Draft".',
        escalation: 'Auto-flag "Evidence missing" instead of fabricating stories or quotes.',
        sla: '< 8 sec',
      },
      {
        id: 'A5-S4',
        order: 4,
        title: 'Citation & Data-Honesty Gate',
        subtitle: 'Blocks ungrounded figures & stale links',
        actor: 'GUARDRAIL',
        actorLabel: 'Report Validation Gate',
        inputs: ['Draft narrative', 'Source metric dictionary'],
        outputs: ['Validation pass / flagged sentences'],
        guardrail: 'Rejects any output citing unknown IDs or altered numerical figures.',
        escalation: 'Prevent "Ready for Donor" status while Critical conflicts remain open.',
        sla: '< 1 sec',
      },
      {
        id: 'A5-S5',
        order: 5,
        title: 'Human Validation & Sign-Off',
        subtitle: 'MEAL verification then Director approval',
        actor: 'HUMAN_ROLE',
        actorLabel: 'MEAL Officer → Programme Director',
        inputs: ['Validated AI draft', 'Evidence annex', 'Conflict footnotes'],
        outputs: ['Approved final donor report', 'Revision feedback if rejected'],
        guardrail: 'No agent submits a report to the Embassy or external stakeholders.',
        escalation: 'Return to draft queue with mandatory edit notes on validation failure.',
        sla: '3 days',
      },
      {
        id: 'A5-S6',
        order: 6,
        title: 'Export Package & Archive',
        subtitle: 'Printable PDF / JSON evidence snapshot',
        actor: 'AUDIT_LEDGER',
        actorLabel: 'Report Archive + Hash Chain',
        inputs: ['Approved report version'],
        outputs: ['Versioned donor report', 'Provenance & audit receipt'],
        guardrail: 'Preserves full snapshot of metrics & data-as-of date at approval time.',
        escalation: 'Require new versioned draft for any post-approval correction.',
        sla: 'Immediate',
      },
    ],
  },
];

export const AgentActivityCentre: React.FC = () => {
  const { agentRuns, approvals } = useMignote();
  const navigate = useNavigate();

  const [selectedAgentId, setSelectedAgentId] = useState<AgentWorkflowDef['id']>('AGENT_1');
  const [selectedStepId, setSelectedStepId] = useState<string>('A1-S3');
  const [viewMode, setViewMode] = useState<'focused' | 'matrix'>('focused');

  const activeAgent = useMemo(
    () => AGENT_WORKFLOWS.find((a) => a.id === selectedAgentId) ?? AGENT_WORKFLOWS[0],
    [selectedAgentId]
  );

  const activeStep = useMemo(
    () => activeAgent.steps.find((s) => s.id === selectedStepId) ?? activeAgent.steps[0],
    [activeAgent, selectedStepId]
  );

  const selectAgent = (agent: AgentWorkflowDef) => {
    setSelectedAgentId(agent.id);
    setSelectedStepId(agent.steps[2]?.id ?? agent.steps[0].id);
  };

  const totalPending = approvals.filter((a) => a.status === 'PENDING').length;
  const completedRuns = agentRuns.filter((r) => r.status === 'COMPLETED').length;

  return (
    <div className="space-y-5">
      <PageHeader
        meta="JeCCDO · Mignote AI · Human-in-the-loop governance"
        title="AI Agent Workflows & Activity Centre"
        subtitle="End-to-end decision workflow for each of Mignote AI's five specialized agents. Every workflow enforces deterministic code rules before AI drafting and explicit human approval before applying changes."
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricTile
          label="Specialized Agents"
          value={AGENT_WORKFLOWS.length}
          subtext="All 5 workflows mapped"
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

      {/* Agent Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {AGENT_WORKFLOWS.map((ag) => {
          const runs = agentRuns.filter((r) => r.agent_id === ag.id);
          const pending = approvals.filter(
            (a) => a.agent_id === ag.id && a.status === 'PENDING'
          ).length;
          const isSelected = ag.id === selectedAgentId && viewMode === 'focused';

          return (
            <button
              key={ag.id}
              type="button"
              onClick={() => {
                selectAgent(ag);
                setViewMode('focused');
              }}
              className={`mignote-card p-4 text-left flex flex-col justify-between transition-all cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-[#2D52A2] border-[#2D52A2]'
                  : 'hover:border-[#36435C]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className={`w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 ${ag.accentClass}`}>
                    <Bot className="w-4 h-4" />
                  </div>
                  <StatusLabel variant={runs.length > 0 ? 'green' : 'slate'} icon={runs.length > 0 ? 'check' : 'clock'}>
                    {runs.length > 0 ? 'Active' : 'Standby'}
                  </StatusLabel>
                </div>
                <div className="text-[10px] font-mono text-[#7C8DA6]">
                  {ag.id} · {ag.steps.length} steps
                </div>
                <div className="text-[13.5px] font-bold text-[#F8FAFC] leading-snug mt-0.5">
                  {ag.shortName}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#1E2534] flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-[#7C8DA6]">
                  Runs: <strong className="text-[#F8FAFC]">{runs.length}</strong>
                </span>
                <span className={pending > 0 ? 'text-[#F47B20] font-bold' : 'text-[#7C8DA6]'}>
                  {pending} pending
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Workflow Viewer */}
      <SectionCard
        title={
          viewMode === 'focused'
            ? `${activeAgent.id} Workflow — ${activeAgent.name}`
            : 'All 5 Agent Governance Workflows (End-to-End Matrix)'
        }
        subtitle={
          viewMode === 'focused'
            ? `Output: ${activeAgent.output} · Approver: ${activeAgent.approverRole} · Click any step to inspect rules, guardrails, and escalation.`
            : 'Side-by-side overview showing triggers, deterministic rules, AI drafts, safety gates, human approvers, and audit outputs.'
        }
        icon={<GitBranch className="w-4.5 h-4.5 text-[#F47B20]" />}
        action={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-[9px] border border-[#232B3B] bg-[#161B26] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('focused')}
                className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                  viewMode === 'focused' ? 'bg-[#2D52A2] text-white' : 'text-[#7C8DA6] hover:text-[#F8FAFC]'
                }`}
              >
                <GitBranch className="w-3 h-3" /> Interactive
              </button>
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                  viewMode === 'matrix' ? 'bg-[#2D52A2] text-white' : 'text-[#7C8DA6] hover:text-[#F8FAFC]'
                }`}
              >
                <LayoutList className="w-3 h-3" /> All 5
              </button>
            </div>
            {viewMode === 'focused' && (
              <button
                type="button"
                onClick={() => navigate(activeAgent.route)}
                className="h-8 px-3 rounded-[9px] bg-[#2D52A2] hover:bg-[#3B64C0] text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                Open Workspace <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        }
      >
        {viewMode === 'focused' ? (
          <div className="space-y-5">
            {/* Scope + Boundary strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-[11px] border border-[#232B3B] bg-[#161B26]">
              <p className="text-[12.5px] text-[#A5B4C9] leading-relaxed flex-1 min-w-[240px]">
                {activeAgent.scope}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-[7px] text-[10.5px] font-mono font-bold border ${
                    activeAgent.boundary === 'PROTECTED_VAULT'
                      ? 'bg-[#F87171]/12 text-[#FCA5A5] border-[#F87171]/35'
                      : activeAgent.boundary === 'RESTRICTED_PERSONAL'
                        ? 'bg-[#F47B20]/12 text-[#F47B20] border-[#F47B20]/35'
                        : 'bg-[#34D399]/12 text-[#6EE7B7] border-[#34D399]/35'
                  }`}
                >
                  {activeAgent.boundary.replace('_', ' ')}
                </span>
                <span className="px-2.5 py-1 rounded-[7px] text-[10.5px] font-mono font-bold bg-[#2D52A2]/18 text-[#93C5FD] border border-[#2D52A2]/40">
                  {activeAgent.output}
                </span>
              </div>
            </div>

            {/* Interactive Horizontal 6-Step Pipeline */}
            <div className="overflow-x-auto pb-2">
              <div className="flex items-stretch gap-2 min-w-[860px]">
                {activeAgent.steps.map((step, idx) => {
                  const meta = ACTOR_META[step.actor];
                  const StepIcon = meta.icon;
                  const isStepActive = step.id === activeStep.id;
                  return (
                    <React.Fragment key={step.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedStepId(step.id)}
                        className={`flex-1 min-w-[132px] p-3.5 rounded-[12px] border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isStepActive
                            ? 'bg-[#2D52A2]/18 border-[#2D52A2] ring-2 ring-[#F47B20]/60 shadow-[0_8px_24px_rgba(45,82,162,0.22)]'
                            : 'bg-[#161B26] border-[#232B3B] hover:border-[#3A4763]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1.5 mb-2.5">
                            <span
                              className={`w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 ${meta.tone}`}
                            >
                              <StepIcon className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-[10px] font-mono font-bold text-[#7C8DA6]">
                              0{step.order}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono font-semibold uppercase tracking-wide text-[#F47B20]">
                            {meta.label}
                          </div>
                          <div className="text-[12.5px] font-bold text-[#F8FAFC] leading-snug mt-0.5">
                            {step.title}
                          </div>
                          <div className="text-[11px] text-[#7C8DA6] leading-snug mt-1">
                            {step.subtitle}
                          </div>
                        </div>
                        <div className="mt-3 pt-2 border-t border-[#1E2534] flex items-center justify-between text-[10px] font-mono text-[#7C8DA6]">
                          <span>SLA</span>
                          <span className="text-[#E2E8F0] font-semibold">{step.sla}</span>
                        </div>
                      </button>
                      {idx < activeAgent.steps.length - 1 && (
                        <div className="flex items-center justify-center shrink-0 text-[#F47B20]">
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Selected Step Inspector */}
            <div className="rounded-[13px] border border-[#232B3B] bg-[#161B26] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#232B3B]">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#F47B20] font-bold">
                    <span>
                      STEP 0{activeStep.order} OF 0{activeAgent.steps.length}
                    </span>
                    <span>·</span>
                    <span>{ACTOR_META[activeStep.actor].label.toUpperCase()}</span>
                  </div>
                  <h3 className="text-[16px] font-bold text-[#F8FAFC] mt-0.5">
                    {activeStep.title}
                  </h3>
                  <p className="text-[12.5px] text-[#A5B4C9] mt-0.5">
                    Owner: <strong className="text-[#F8FAFC]">{activeStep.actorLabel}</strong> · Target SLA: <span className="font-mono">{activeStep.sla}</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeStep.order === 1}
                    onClick={() => {
                      const prev = activeAgent.steps[activeStep.order - 2];
                      if (prev) setSelectedStepId(prev.id);
                    }}
                    className="h-8 px-2.5 rounded-[8px] border border-[#2C364B] bg-[#11151E] text-[11.5px] font-semibold text-[#E2E8F0] disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={activeStep.order === activeAgent.steps.length}
                    onClick={() => {
                      const next = activeAgent.steps[activeStep.order];
                      if (next) setSelectedStepId(next.id);
                    }}
                    className="h-8 px-2.5 rounded-[8px] bg-[#2D52A2] text-white text-[11.5px] font-semibold disabled:opacity-40"
                  >
                    Next Step
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 text-[12px]">
                <div className="p-3.5 rounded-[10px] bg-[#11151E] border border-[#232B3B]">
                  <div className="text-[10.5px] font-mono font-bold uppercase text-[#7C8DA6] mb-2">
                    Inputs
                  </div>
                  <ul className="space-y-1.5 text-[#E2E8F0]">
                    {activeStep.inputs.map((item) => (
                      <li key={item} className="flex items-start gap-1.5 leading-snug">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] mt-1.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-[10px] bg-[#11151E] border border-[#232B3B]">
                  <div className="text-[10.5px] font-mono font-bold uppercase text-[#7C8DA6] mb-2">
                    Outputs
                  </div>
                  <ul className="space-y-1.5 text-[#E2E8F0]">
                    {activeStep.outputs.map((item) => (
                      <li key={item} className="flex items-start gap-1.5 leading-snug">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] mt-1.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-[10px] bg-[#2D52A2]/12 border border-[#2D52A2]/35">
                  <div className="text-[10.5px] font-mono font-bold uppercase text-[#93C5FD] mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Guardrail
                  </div>
                  <p className="text-[#E2E8F0] leading-relaxed">{activeStep.guardrail}</p>
                </div>

                <div className="p-3.5 rounded-[10px] bg-[#F47B20]/10 border border-[#F47B20]/35">
                  <div className="text-[10.5px] font-mono font-bold uppercase text-[#F47B20] mb-2 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Hold / Escalation
                  </div>
                  <p className="text-[#E2E8F0] leading-relaxed">{activeStep.escalation}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {AGENT_WORKFLOWS.map((ag) => (
              <div
                key={ag.id}
                className="rounded-[12px] border border-[#232B3B] bg-[#161B26] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 ${ag.accentClass}`}>
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[13.5px] font-bold text-[#F8FAFC]">
                        {ag.id} · {ag.name}
                      </div>
                      <div className="text-[11px] text-[#7C8DA6]">
                        Approver: {ag.approverRole} · Output: <span className="font-mono">{ag.output}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        selectAgent(ag);
                        setViewMode('focused');
                      }}
                      className="px-2.5 py-1.5 rounded-[8px] border border-[#2C364B] bg-[#11151E] hover:border-[#2D52A2] text-[11.5px] font-semibold text-[#F8FAFC]"
                    >
                      Inspect Steps
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(ag.route)}
                      className="px-2.5 py-1.5 rounded-[8px] bg-[#2D52A2] hover:bg-[#3B64C0] text-white text-[11.5px] font-semibold inline-flex items-center gap-1"
                    >
                      Open <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
                  {ag.steps.map((step) => {
                    const meta = ACTOR_META[step.actor];
                    const StepIcon = meta.icon;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => {
                          setSelectedAgentId(ag.id);
                          setSelectedStepId(step.id);
                          setViewMode('focused');
                        }}
                        className="p-2.5 rounded-[9px] bg-[#11151E] border border-[#232B3B] hover:border-[#F47B20]/50 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className={`w-5 h-5 rounded-[6px] flex items-center justify-center ${meta.tone}`}>
                            <StepIcon className="w-3 h-3" />
                          </span>
                          <span className="text-[9.5px] font-mono text-[#7C8DA6]">0{step.order}</span>
                        </div>
                        <div className="text-[11.5px] font-bold text-[#F8FAFC] leading-tight">
                          {step.title}
                        </div>
                        <div className="text-[10px] text-[#7C8DA6] truncate mt-0.5">
                          {step.actorLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Recent Structured Executions */}
      <SectionCard
        title="Recent Structured Executions"
        subtitle="Protection Vault narratives are strictly masked from this general activity view."
        icon={<ShieldCheck className="w-4.5 h-4.5 text-[#34D399]" />}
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
                  <span className="font-mono font-semibold text-[#F8FAFC]">
                    {run.agent_id} · {run.execution_id} · {run.output_type}
                  </span>
                  <span className="text-[#7C8DA6] font-mono tabular-nums">
                    {run.timestamp.slice(0, 19).replace('T', ' ')}
                  </span>
                </div>
                {run.agent_id === 'AGENT_4' ? (
                  <div className="p-3.5 rounded-[10px] bg-[#1F2737] text-[#D4E2F4] text-[12px] font-mono">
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
