import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  AgentEnvelope,
  ApprovalRequest,
  AuditLogEntry,
  CohortId,
  ComponentId,
  EducationHealthRecord,
  EligibilityWeights,
  FinancialTransaction,
  HomeVisit,
  Household,
  Language,
  LivelihoodRoadmap,
  LogFrameIndicator,
  NotificationItem,
  ProtectionCase,
  ReconciliationItem,
  ReportingPeriodId,
  ReportVersion,
  RevolvingLoanPolicy,
  SavingsGroup,
  SourceDocument,
  SRIAssessment,
  UserRole,
} from '../types/mignote';
import {
  buildSRIAssessment,
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_EDU_HEALTH,
  INITIAL_ELIGIBILITY_WEIGHTS,
  INITIAL_HOME_VISITS,
  INITIAL_HOUSEHOLDS,
  INITIAL_LOAN_POLICY,
  INITIAL_LOGFRAME_INDICATORS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROTECTION_CASES,
  INITIAL_RECONCILIATION_ITEMS,
  INITIAL_REPORTS,
  INITIAL_ROADMAPS,
  INITIAL_SAVINGS_GROUPS,
  INITIAL_SOURCE_DOCUMENTS,
  INITIAL_SRI_ASSESSMENTS,
} from '../data/seedData';
import { INITIAL_TRANSACTIONS } from '../data/seedData';
import { ROLE_META } from '../i18n/translations';

const STORAGE_KEY = 'mignote_ai_demo_state_v1';

interface PersistedState {
  households: Household[];
  roadmaps: LivelihoodRoadmap[];
  sriAssessments: SRIAssessment[];
  homeVisits: HomeVisit[];
  savingsGroups: SavingsGroup[];
  transactions: FinancialTransaction[];
  eduHealth: EducationHealthRecord[];
  protectionCases: ProtectionCase[];
  logframeIndicators: LogFrameIndicator[];
  reconciliationItems: ReconciliationItem[];
  approvals: ApprovalRequest[];
  sourceDocuments: SourceDocument[];
  auditLogs: AuditLogEntry[];
  reports: ReportVersion[];
  agentRuns: AgentEnvelope[];
  notifications: NotificationItem[];
  eligibilityWeights: EligibilityWeights;
  loanPolicy: RevolvingLoanPolicy;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.households && parsed.approvals && parsed.logframeIndicators) {
        return {
          households: parsed.households,
          roadmaps: parsed.roadmaps ?? INITIAL_ROADMAPS,
          sriAssessments: parsed.sriAssessments ?? INITIAL_SRI_ASSESSMENTS,
          homeVisits: parsed.homeVisits ?? INITIAL_HOME_VISITS,
          savingsGroups: parsed.savingsGroups ?? INITIAL_SAVINGS_GROUPS,
          transactions: parsed.transactions ?? INITIAL_TRANSACTIONS,
          eduHealth: parsed.eduHealth ?? INITIAL_EDU_HEALTH,
          protectionCases: parsed.protectionCases ?? INITIAL_PROTECTION_CASES,
          logframeIndicators: parsed.logframeIndicators,
          reconciliationItems: parsed.reconciliationItems ?? INITIAL_RECONCILIATION_ITEMS,
          approvals: parsed.approvals,
          sourceDocuments: parsed.sourceDocuments ?? INITIAL_SOURCE_DOCUMENTS,
          auditLogs: parsed.auditLogs ?? INITIAL_AUDIT_LOGS,
          reports: parsed.reports ?? INITIAL_REPORTS,
          agentRuns: parsed.agentRuns ?? [],
          notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
          eligibilityWeights: parsed.eligibilityWeights ?? INITIAL_ELIGIBILITY_WEIGHTS,
          loanPolicy: parsed.loanPolicy ?? INITIAL_LOAN_POLICY,
        };
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is unavailable or malformed
  }
  return {
    households: INITIAL_HOUSEHOLDS,
    roadmaps: INITIAL_ROADMAPS,
    sriAssessments: INITIAL_SRI_ASSESSMENTS,
    homeVisits: INITIAL_HOME_VISITS,
    savingsGroups: INITIAL_SAVINGS_GROUPS,
    transactions: INITIAL_TRANSACTIONS,
    eduHealth: INITIAL_EDU_HEALTH,
    protectionCases: INITIAL_PROTECTION_CASES,
    logframeIndicators: INITIAL_LOGFRAME_INDICATORS,
    reconciliationItems: INITIAL_RECONCILIATION_ITEMS,
    approvals: INITIAL_APPROVALS,
    sourceDocuments: INITIAL_SOURCE_DOCUMENTS,
    auditLogs: INITIAL_AUDIT_LOGS,
    reports: INITIAL_REPORTS,
    agentRuns: [],
    notifications: INITIAL_NOTIFICATIONS,
    eligibilityWeights: INITIAL_ELIGIBILITY_WEIGHTS,
    loanPolicy: INITIAL_LOAN_POLICY,
  };
}

interface MignoteContextValue extends PersistedState {
  role: UserRole;
  setRole: (role: UserRole) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  componentFilter: ComponentId;
  setComponentFilter: (c: ComponentId) => void;
  cohortFilter: CohortId;
  setCohortFilter: (c: CohortId) => void;
  periodFilter: ReportingPeriodId;
  setPeriodFilter: (p: ReportingPeriodId) => void;
  activeMentorId: string;
  setActiveMentorId: (id: string) => void;
  toast: { message: string; type: 'success' | 'warning' | 'error' } | null;
  notify: (message: string, type?: 'success' | 'warning' | 'error') => void;
  clearToast: () => void;
  resetDemoData: () => void;
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'user_name' | 'user_role'>) => void;
  recordAgentRun: (run: AgentEnvelope) => void;
  submitHouseholdDraft: (hh: Household, agentScore?: number, duplicateFlag?: boolean, rationale?: string) => void;
  updateHousehold: (id: string, patch: Partial<Household>, reason: string) => void;
  decideApproval: (approvalId: string, decision: 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED', reason: string) => void;
  addHomeVisit: (visit: HomeVisit) => void;
  saveRoadmap: (roadmap: LivelihoodRoadmap) => void;
  updateSRIAssessment: (householdId: string, domainCode: string, score: number, evidence: string) => void;
  addTransaction: (tx: FinancialTransaction) => void;
  updateLoanPolicy: (policy: RevolvingLoanPolicy, reason: string) => void;
  addProtectionCase: (c: ProtectionCase) => void;
  updateProtectionCase: (id: string, patch: Partial<ProtectionCase>, reason: string) => void;
  resolveReconciliation: (id: string, finalValue: string, explanation: string) => void;
  addReport: (report: ReportVersion) => void;
  updateReportStatus: (id: string, status: ReportVersion['status'], reason: string) => void;
  addSourceDocument: (doc: SourceDocument) => void;
  updateEligibilityWeights: (weights: EligibilityWeights) => void;
  markNotificationRead: (id: string) => void;
  pendingApprovalCount: number;
  unreadNotificationCount: number;
  visibleHouseholds: Household[];
  aggregatedProtectionStats: { total: number; urgent: number; mhpss: number; referred: number; standard: number; health: number };
}

const MignoteContext = createContext<MignoteContextValue | null>(null);

export const MignoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [role, setRoleState] = useState<UserRole>('MEAL_OFFICER');
  const [language, setLanguage] = useState<Language>('en');
  const [componentFilter, setComponentFilter] = useState<ComponentId>('ALL');
  const [cohortFilter, setCohortFilter] = useState<CohortId>('ALL');
  const [periodFilter, setPeriodFilter] = useState<ReportingPeriodId>('Q2_2026_2027');
  const [activeMentorId, setActiveMentorId] = useState<string>('MNT-01');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' | 'error' } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const notify = useCallback((message: string, type: 'success' | 'warning' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  const makeAuditEntry = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'user_name' | 'user_role'>): AuditLogEntry => ({
      ...entry,
      id: `AUD-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user_name: `${ROLE_META[role].short} (Demo)`,
      user_role: role,
    }),
    [role]
  );

  const addAuditLog = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'user_name' | 'user_role'>) => {
      setState((prev) => ({
        ...prev,
        auditLogs: [makeAuditEntry(entry), ...prev.auditLogs],
      }));
    },
    [makeAuditEntry]
  );

  const setRole = useCallback(
    (nextRole: UserRole) => {
      setRoleState(nextRole);
      setState((prev) => ({
        ...prev,
        auditLogs: [
          {
            id: `AUD-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
            user_name: 'Role Preview Switcher',
            user_role: nextRole,
            action: 'ROLE_PREVIEW_CHANGED',
            record_id: 'SESSION',
            record_type: 'RBAC',
            previous_value: role,
            new_value: nextRole,
            reason: 'Demonstration role preview switched (non-production).',
          },
          ...prev.auditLogs,
        ],
      }));
      notify(`Viewing as ${ROLE_META[nextRole].short} (Demo Role Preview)`, 'warning');
    },
    [role, notify]
  );

  const recordAgentRun = useCallback(
    (run: AgentEnvelope) => {
      setState((prev) => ({
        ...prev,
        agentRuns: [run, ...prev.agentRuns],
        auditLogs: [
          makeAuditEntry({
            action: 'AGENT_RUN',
            record_id: run.execution_id,
            record_type: run.agent_id,
            previous_value: 'N/A',
            new_value: run.output_type,
            reason: `Confidence ${(run.confidence * 100).toFixed(0)}%. Human approval required: ${run.requires_human_approval}.`,
          }),
          ...prev.auditLogs,
        ],
      }));
    },
    [makeAuditEntry]
  );

  // Submit household draft + automatically route to Approval Queue (NO silent enrollment!)
  const submitHouseholdDraft = useCallback(
    (hh: Household, agentScore?: number, duplicateFlag?: boolean, rationale?: string) => {
      const approvalId = `APR-2026-${String(Date.now()).slice(-4)}`;
      const safeStatus: Household['enrollment_status'] = duplicateFlag
        ? 'FIELD_VERIFICATION_REQUIRED'
        : 'PROPOSED_ENROLLMENT';
      const newHH: Household = {
        ...hh,
        enrollment_status: safeStatus,
        eligibility_score: agentScore ?? hh.eligibility_score,
        duplicate_flag: Boolean(duplicateFlag),
      };
      const newApproval: ApprovalRequest = {
        id: approvalId,
        request_type: 'ENROLLMENT_RECOMMENDATION',
        target_record_id: newHH.id,
        title: `${duplicateFlag ? 'Possible Duplicate Hold' : 'Eligibility Review'} — ${newHH.reference_no} (${newHH.subcity})`,
        component: newHH.component,
        cohort: newHH.cohort,
        requesting_officer: newHH.assigned_officer,
        agent_id: agentScore !== undefined ? 'AGENT_1' : 'HUMAN',
        agent_recommendation: duplicateFlag
          ? `POSSIBLE_DUPLICATE — Human field verification required (never auto-rejected). ${rationale ?? ''}`
          : `PROPOSED_ENROLLMENT${agentScore !== undefined ? ` (Score ${agentScore}/100)` : ''}. ${rationale ?? ''}`,
        supporting_evidence: [newHH.source_ref, newHH.fayda_verification_status],
        risk_level: duplicateFlag ? 'High' : 'Low',
        date_submitted: new Date().toISOString().slice(0, 10),
        status: 'PENDING',
        payload_summary: {
          household_id: newHH.id,
          score: agentScore ?? null,
          duplicate_flag: Boolean(duplicateFlag),
          displacement: newHH.displacement_status,
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: newHH.assigned_officer,
        updated_by: newHH.assigned_officer,
        verification_status: 'PROVISIONAL',
        source_ref: newHH.source_ref,
        record_status: 'PENDING',
      };

      setState((prev) => ({
        ...prev,
        households: [newHH, ...prev.households],
        approvals: [newApproval, ...prev.approvals],
        auditLogs: [
          makeAuditEntry({
            action: 'HOUSEHOLD_DRAFT_SUBMITTED',
            record_id: newHH.id,
            record_type: 'HOUSEHOLD',
            previous_value: 'NONE',
            new_value: safeStatus,
            reason: `Routed to Approval Queue (${approvalId}). Enrollment requires human approval.`,
          }),
          ...prev.auditLogs,
        ],
      }));
      notify(`Household ${newHH.reference_no} saved as ${safeStatus} and queued for human approval (${approvalId}).`);
    },
    [makeAuditEntry, notify]
  );

  const updateHousehold = useCallback(
    (id: string, patch: Partial<Household>, reason: string) => {
      setState((prev) => {
        const target = prev.households.find((h) => h.id === id);
        if (!target) return prev;
        return {
          ...prev,
          households: prev.households.map((h) =>
            h.id === id ? { ...h, ...patch, updated_at: new Date().toISOString() } : h
          ),
          auditLogs: [
            makeAuditEntry({
              action: 'HOUSEHOLD_UPDATED',
              record_id: id,
              record_type: 'HOUSEHOLD',
              previous_value: target.risk_tag,
              new_value: patch.risk_tag ?? target.risk_tag,
              reason,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      notify(`Record ${id} updated.`);
    },
    [makeAuditEntry, notify]
  );

  // Explicit human approval gate mutates authoritative records ONLY when approved here
  const decideApproval = useCallback(
    (approvalId: string, decision: 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED', reason: string) => {
      setState((prev) => {
        const req = prev.approvals.find((a) => a.id === approvalId);
        if (!req) return prev;

        const nowIso = new Date().toISOString();
        const updatedApprovals = prev.approvals.map((a) =>
          a.id === approvalId
            ? {
                ...a,
                status: decision,
                decision_reason: reason,
                decided_by: `${ROLE_META[role].short} (Demo)`,
                decided_at: nowIso,
                record_status: decision,
                updated_at: nowIso,
              }
            : a
        );

        let updatedHouseholds = prev.households;
        let updatedRoadmaps = prev.roadmaps;
        if (req.request_type === 'ENROLLMENT_RECOMMENDATION' || req.request_type === 'ELIGIBILITY_OVERRIDE') {
          const nextEnrollStatus =
            decision === 'APPROVED'
              ? 'ENROLLED'
              : decision === 'REJECTED'
                ? 'REJECTED'
                : 'FIELD_VERIFICATION_REQUIRED';
          updatedHouseholds = prev.households.map((h) =>
            h.id === req.target_record_id
              ? { ...h, enrollment_status: nextEnrollStatus, updated_at: nowIso }
              : h
          );
        }

        if (req.request_type === 'GRANT_DISBURSEMENT' && decision === 'APPROVED') {
          updatedHouseholds = prev.households.map((h) =>
            h.id === req.target_record_id
              ? { ...h, grant_status: 'DISBURSED', updated_at: nowIso }
              : h
          );
          updatedRoadmaps = prev.roadmaps.map((rm) =>
            rm.household_id === req.target_record_id
              ? {
                  ...rm,
                  grant_recommendation: { ...rm.grant_recommendation, status: 'DISBURSED' },
                  updated_at: nowIso,
                }
              : rm
          );
        }

        if (req.request_type === 'BUSINESS_PLAN' && decision === 'APPROVED') {
          updatedRoadmaps = prev.roadmaps.map((rm) =>
            rm.id === req.target_record_id ? { ...rm, business_plan_status: 'Approved', updated_at: nowIso } : rm
          );
        }

        return {
          ...prev,
          approvals: updatedApprovals,
          households: updatedHouseholds,
          roadmaps: updatedRoadmaps,
          auditLogs: [
            makeAuditEntry({
              action: `APPROVAL_${decision}`,
              record_id: req.request_type === 'PROTECTION_WORKFLOW_TASK' ? '[REDACTED]' : req.target_record_id,
              record_type: req.request_type,
              previous_value: 'PENDING',
              new_value: decision,
              reason,
              restricted_masked: req.request_type === 'PROTECTION_WORKFLOW_TASK',
            }),
            ...prev.auditLogs,
          ],
        };
      });
      notify(`Request ${approvalId} marked as ${decision}. Audit trail recorded.`);
    },
    [makeAuditEntry, notify, role]
  );

  const addHomeVisit = useCallback(
    (visit: HomeVisit) => {
      setState((prev) => ({
        ...prev,
        homeVisits: [visit, ...prev.homeVisits],
        households: prev.households.map((h) =>
          h.id === visit.household_id
            ? { ...h, last_home_visit: visit.visit_date, next_home_visit: visit.next_visit_date }
            : h
        ),
        auditLogs: [
          makeAuditEntry({
            action: visit.protection_concern_flag ? 'HOME_VISIT_WITH_RESTRICTED_FLAG' : 'HOME_VISIT_LOGGED',
            record_id: visit.id,
            record_type: 'HOME_VISIT',
            previous_value: 'NONE',
            new_value: visit.draft_state,
            reason: visit.protection_concern_flag
              ? 'Protection concern flag triggered restricted workflow without copying narrative.'
              : `Logged for ${visit.household_ref}`,
          }),
          ...prev.auditLogs,
        ],
      }));
      notify(
        visit.protection_concern_flag
          ? 'Home visit saved. Protection flag routed via restricted workflow without storing sensitive narrative.'
          : `Home visit ${visit.id} saved (${visit.draft_state}).`,
        visit.protection_concern_flag ? 'warning' : 'success'
      );
    },
    [makeAuditEntry, notify]
  );

  const saveRoadmap = useCallback(
    (roadmap: LivelihoodRoadmap) => {
      setState((prev) => {
        const exists = prev.roadmaps.some((r) => r.household_id === roadmap.household_id);
        const roadmaps = exists
          ? prev.roadmaps.map((r) => (r.household_id === roadmap.household_id ? roadmap : r))
          : [roadmap, ...prev.roadmaps];

        const approvals = [...prev.approvals];
        if (roadmap.grant_recommendation.status === 'PROPOSED_GRANT' && roadmap.grant_recommendation.amount) {
          const aprId = `APR-2026-${String(Date.now()).slice(-4)}`;
          approvals.unshift({
            id: aprId,
            request_type: 'GRANT_DISBURSEMENT',
            target_record_id: roadmap.household_id,
            title: `Grant Proposal — ${roadmap.sector} (ETB ${roadmap.grant_recommendation.amount.toLocaleString()})`,
            component: roadmap.component,
            cohort: roadmap.cohort,
            requesting_officer: `${ROLE_META[role].short} (Demo)`,
            agent_id: 'AGENT_2',
            agent_recommendation: `PROPOSED_GRANT: ETB ${roadmap.grant_recommendation.amount.toLocaleString()} pending Finance & Director approval.`,
            supporting_evidence: [roadmap.id],
            risk_level: 'Medium',
            date_submitted: new Date().toISOString().slice(0, 10),
            status: 'PENDING',
            payload_summary: { amount_etb: roadmap.grant_recommendation.amount, household_id: roadmap.household_id },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            created_by: roadmap.created_by,
            updated_by: roadmap.updated_by,
            verification_status: 'PROVISIONAL',
            source_ref: roadmap.id,
            record_status: 'PENDING',
          });
        }

        return {
          ...prev,
          roadmaps,
          approvals,
          households: prev.households.map((h) =>
            h.id === roadmap.household_id
              ? {
                  ...h,
                  pathway: roadmap.recommended_pathway,
                  business_sector: roadmap.sector,
                  grant_status: roadmap.grant_recommendation.status,
                  grant_amount_etb: roadmap.grant_recommendation.amount,
                }
              : h
          ),
          auditLogs: [
            makeAuditEntry({
              action: 'ROADMAP_SAVED',
              record_id: roadmap.id,
              record_type: 'LIVELIHOOD_ROADMAP',
              previous_value: 'Prior roadmap',
              new_value: roadmap.grant_recommendation.status,
              reason: `Saved pathway ${roadmap.recommended_pathway} for ${roadmap.household_ref}.`,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      notify(`Livelihood roadmap saved for ${roadmap.household_ref}.`);
    },
    [makeAuditEntry, notify, role]
  );

  const updateSRIAssessment = useCallback(
    (householdId: string, domainCode: string, score: number, evidence: string) => {
      setState((prev) => {
        const hh = prev.households.find((h) => h.id === householdId);
        if (!hh) return prev;
        const existing = prev.sriAssessments.find((s) => s.household_id === householdId) ?? buildSRIAssessment(hh);
        const prevDomain = existing.domains[domainCode];
        const nextDomains = {
          ...existing.domains,
          [domainCode]: {
            ...prevDomain,
            previous_score: prevDomain?.current_score ?? null,
            current_score: score,
            assessment_date: new Date().toISOString().slice(0, 10),
            evidence,
            risk_flag: (score < 45 ? 'Priority Support' : score < 60 ? 'Watch' : 'None') as 'Priority Support' | 'Watch' | 'None',
          },
        };
        const configuredScores = Object.values(nextDomains)
          .map((d) => d.current_score)
          .filter((v): v is number => v !== null);
        const avg = configuredScores.length
          ? Number((configuredScores.reduce((a, b) => a + b, 0) / configuredScores.length).toFixed(1))
          : null;
        const updatedAssessment: SRIAssessment = {
          ...existing,
          domains: nextDomains,
          overall_score: avg,
          assessment_date: new Date().toISOString().slice(0, 10),
          updated_at: new Date().toISOString(),
        };
        const has = prev.sriAssessments.some((s) => s.household_id === householdId);
        return {
          ...prev,
          sriAssessments: has
            ? prev.sriAssessments.map((s) => (s.household_id === householdId ? updatedAssessment : s))
            : [updatedAssessment, ...prev.sriAssessments],
          households: prev.households.map((h) => (h.id === householdId ? { ...h, sri_score: avg } : h)),
          auditLogs: [
            makeAuditEntry({
              action: 'SRI_DOMAIN_UPDATED',
              record_id: householdId,
              record_type: 'SRI_ASSESSMENT',
              previous_value: String(prevDomain?.current_score ?? 'null'),
              new_value: String(score),
              reason: `Domain ${domainCode} updated: ${evidence}`,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      notify(`SRI domain ${domainCode} updated.`);
    },
    [makeAuditEntry, notify]
  );

  const addTransaction = useCallback(
    (tx: FinancialTransaction) => {
      setState((prev) => {
        const groups = prev.savingsGroups.map((g) => {
          if (g.id !== tx.group_id) return g;
          if (tx.tx_type === 'SAVINGS_DEPOSIT') {
            return { ...g, total_savings_etb: g.total_savings_etb + tx.amount_etb };
          }
          if (tx.tx_type === 'LOAN_DISBURSEMENT') {
            return {
              ...g,
              loans_disbursed_etb: g.loans_disbursed_etb + tx.amount_etb,
              outstanding_balance_etb: g.outstanding_balance_etb + tx.amount_etb,
            };
          }
          if (tx.tx_type === 'LOAN_REPAYMENT') {
            return {
              ...g,
              loans_repaid_etb: g.loans_repaid_etb + tx.amount_etb,
              outstanding_balance_etb: Math.max(0, g.outstanding_balance_etb - tx.amount_etb),
            };
          }
          return g;
        });

        return {
          ...prev,
          savingsGroups: groups,
          transactions: [tx, ...prev.transactions],
          auditLogs: [
            makeAuditEntry({
              action: 'FINANCIAL_TX_RECORDED',
              record_id: tx.id,
              record_type: tx.tx_type,
              previous_value: 'Ledger state',
              new_value: `ETB ${tx.amount_etb.toLocaleString()} (${tx.policy_status})`,
              reason: tx.notes,
            }),
            ...prev.auditLogs,
          ],
        };
      });
      notify(`Transaction ${tx.id} recorded (${tx.tx_type}).`);
    },
    [makeAuditEntry, notify]
  );

  const updateLoanPolicy = useCallback(
    (policy: RevolvingLoanPolicy, reason: string) => {
      setState((prev) => ({
        ...prev,
        loanPolicy: policy,
        auditLogs: [
          makeAuditEntry({
            action: 'LOAN_POLICY_UPDATED',
            record_id: policy.version,
            record_type: 'LOAN_POLICY',
            previous_value: prev.loanPolicy.status,
            new_value: policy.status,
            reason,
          }),
          ...prev.auditLogs,
        ],
      }));
      notify(`Loan policy updated (${policy.status}).`);
    },
    [makeAuditEntry, notify]
  );

  const addProtectionCase = useCallback(
    (c: ProtectionCase) => {
      setState((prev) => ({
        ...prev,
        protectionCases: [c, ...prev.protectionCases],
        auditLogs: [
          makeAuditEntry({
            action: 'VAULT_CASE_CREATED',
            record_id: '[REDACTED]',
            record_type: 'PROTECTION_VAULT',
            previous_value: 'NONE',
            new_value: '[RESTRICTED]',
            reason: 'New confidential intake created inside segregated vault.',
            restricted_masked: true,
          }),
          ...prev.auditLogs,
        ],
      }));
      notify(`Case ${c.case_ref} saved securely in Segregated Vault.`);
    },
    [makeAuditEntry, notify]
  );

  const updateProtectionCase = useCallback(
    (id: string, patch: Partial<ProtectionCase>, reason: string) => {
      setState((prev) => ({
        ...prev,
        protectionCases: prev.protectionCases.map((c) =>
          c.id === id ? { ...c, ...patch, updated_at: new Date().toISOString() } : c
        ),
        auditLogs: [
          makeAuditEntry({
            action: 'VAULT_CASE_UPDATED',
            record_id: '[REDACTED]',
            record_type: 'PROTECTION_VAULT',
            previous_value: '[RESTRICTED]',
            new_value: '[RESTRICTED]',
            reason,
            restricted_masked: true,
          }),
          ...prev.auditLogs,
        ],
      }));
      notify('Vault record updated. Non-identifying audit entry logged.');
    },
    [makeAuditEntry, notify]
  );

  const resolveReconciliation = useCallback(
    (id: string, finalValue: string, explanation: string) => {
      setState((prev) => ({
        ...prev,
        reconciliationItems: prev.reconciliationItems.map((r) =>
          r.id === id
            ? {
                ...r,
                resolution_status: 'RESOLVED',
                approved_final_value: finalValue,
                explanation,
                updated_at: new Date().toISOString(),
              }
            : r
        ),
        auditLogs: [
          makeAuditEntry({
            action: 'RECONCILIATION_RESOLVED',
            record_id: id,
            record_type: 'RECONCILIATION',
            previous_value: 'OPEN',
            new_value: finalValue,
            reason: explanation,
          }),
          ...prev.auditLogs,
        ],
      }));
      notify(`Reconciliation ${id} resolved.`);
    },
    [makeAuditEntry, notify]
  );

  const addReport = useCallback(
    (report: ReportVersion) => {
      setState((prev) => ({
        ...prev,
        reports: [report, ...prev.reports],
        auditLogs: [
          makeAuditEntry({
            action: 'DRAFT_REPORT_CREATED',
            record_id: report.id,
            record_type: 'REPORT_VERSION',
            previous_value: 'NONE',
            new_value: report.status,
            reason: `Generated draft: ${report.title}`,
          }),
          ...prev.auditLogs,
        ],
      }));
      notify(`Draft report ${report.id} saved.`);
    },
    [makeAuditEntry, notify]
  );

  const updateReportStatus = useCallback(
    (id: string, status: ReportVersion['status'], reason: string) => {
      setState((prev) => {
        const target = prev.reports.find((r) => r.id === id);
        if (!target) return prev;
        if (status === 'FINAL_REPORT' && target.status !== 'MEAL_VALIDATED') {
          notify('Reports must be MEAL-validated before Director approval to FINAL.', 'error');
          return prev;
        }
        return {
          ...prev,
          reports: prev.reports.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status,
                  record_status: status,
                  validated_by: status === 'MEAL_VALIDATED' ? `${ROLE_META[role].short} (Demo)` : r.validated_by,
                  approved_by: status === 'FINAL_REPORT' ? `${ROLE_META[role].short} (Demo)` : r.approved_by,
                  updated_at: new Date().toISOString(),
                }
              : r
          ),
          auditLogs: [
            makeAuditEntry({
              action: `REPORT_${status}`,
              record_id: id,
              record_type: 'REPORT_VERSION',
              previous_value: target.status,
              new_value: status,
              reason,
            }),
            ...prev.auditLogs,
          ],
        };
      });
    },
    [makeAuditEntry, notify, role]
  );

  const addSourceDocument = useCallback(
    (doc: SourceDocument) => {
      setState((prev) => ({
        ...prev,
        sourceDocuments: [doc, ...prev.sourceDocuments],
        auditLogs: [
          makeAuditEntry({
            action: 'SOURCE_DOCUMENT_UPLOADED',
            record_id: doc.id,
            record_type: 'SOURCE_DOCUMENT',
            previous_value: 'NONE',
            new_value: doc.approval_status,
            reason: `Uploaded ${doc.title} (${doc.version})`,
          }),
          ...prev.auditLogs,
        ],
      }));
      notify(`Document ${doc.title} registered as ${doc.approval_status}.`);
    },
    [makeAuditEntry, notify]
  );

  const updateEligibilityWeights = useCallback(
    (weights: EligibilityWeights) => {
      setState((prev) => ({
        ...prev,
        eligibilityWeights: weights,
        auditLogs: [
          makeAuditEntry({
            action: 'ELIGIBILITY_WEIGHTS_UPDATED',
            record_id: weights.version,
            record_type: 'CONFIGURATION',
            previous_value: prev.eligibilityWeights.version,
            new_value: `${weights.version} (${weights.status})`,
            reason: 'Updated configurable eligibility scoring weights.',
          }),
          ...prev.auditLogs,
        ],
      }));
      notify(`Scoring framework ${weights.version} saved.`);
    },
    [makeAuditEntry, notify]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      households: INITIAL_HOUSEHOLDS,
      roadmaps: INITIAL_ROADMAPS,
      sriAssessments: INITIAL_SRI_ASSESSMENTS,
      homeVisits: INITIAL_HOME_VISITS,
      savingsGroups: INITIAL_SAVINGS_GROUPS,
      transactions: INITIAL_TRANSACTIONS,
      eduHealth: INITIAL_EDU_HEALTH,
      protectionCases: INITIAL_PROTECTION_CASES,
      logframeIndicators: INITIAL_LOGFRAME_INDICATORS,
      reconciliationItems: INITIAL_RECONCILIATION_ITEMS,
      approvals: INITIAL_APPROVALS,
      sourceDocuments: INITIAL_SOURCE_DOCUMENTS,
      auditLogs: INITIAL_AUDIT_LOGS,
      reports: INITIAL_REPORTS,
      agentRuns: [],
      notifications: INITIAL_NOTIFICATIONS,
      eligibilityWeights: INITIAL_ELIGIBILITY_WEIGHTS,
      loanPolicy: INITIAL_LOAN_POLICY,
    });
    notify('Demonstration environment reset to initial seed records.');
  }, [notify]);

  // Global component/cohort + mentor RBAC filtering
  const visibleHouseholds = useMemo(() => {
    return state.households.filter((h) => {
      if (componentFilter !== 'ALL' && h.component !== componentFilter) return false;
      if (cohortFilter !== 'ALL' && h.cohort !== cohortFilter) return false;
      if (role === 'LIVELIHOOD_MENTOR' && h.assigned_mentor_id !== activeMentorId) return false;
      return true;
    });
  }, [state.households, componentFilter, cohortFilter, role, activeMentorId]);

  const pendingApprovalCount = useMemo(
    () => state.approvals.filter((a) => a.status === 'PENDING').length,
    [state.approvals]
  );

  const unreadNotificationCount = useMemo(
    () => state.notifications.filter((n) => !n.read && n.allowed_roles.includes(role)).length,
    [state.notifications, role]
  );

  // Strictly non-identifying aggregated protection statistics
  const aggregatedProtectionStats = useMemo(() => {
    const cases = componentFilter === 'ALL'
      ? state.protectionCases
      : state.protectionCases.filter((c) => c.component === componentFilter);
    return {
      total: cases.length,
      urgent: cases.filter((c) => c.category === 'Urgent GBV / PSEA / Child Protection').length,
      mhpss: cases.filter((c) => c.category === 'MHPSS Distress').length,
      health: cases.filter((c) => c.category === 'Malnutrition / Health').length,
      standard: cases.filter((c) => c.category === 'Standard Feedback').length,
      referred: cases.filter((c) => c.follow_up_status === 'Referred').length,
    };
  }, [state.protectionCases, componentFilter]);

  const value: MignoteContextValue = {
    ...state,
    role,
    setRole,
    language,
    setLanguage,
    componentFilter,
    setComponentFilter,
    cohortFilter,
    setCohortFilter,
    periodFilter,
    setPeriodFilter,
    activeMentorId,
    setActiveMentorId,
    toast,
    notify,
    clearToast,
    resetDemoData,
    addAuditLog,
    recordAgentRun,
    submitHouseholdDraft,
    updateHousehold,
    decideApproval,
    addHomeVisit,
    saveRoadmap,
    updateSRIAssessment,
    addTransaction,
    updateLoanPolicy,
    addProtectionCase,
    updateProtectionCase,
    resolveReconciliation,
    addReport,
    updateReportStatus,
    addSourceDocument,
    updateEligibilityWeights,
    markNotificationRead,
    pendingApprovalCount,
    unreadNotificationCount,
    visibleHouseholds,
    aggregatedProtectionStats,
  };

  return <MignoteContext.Provider value={value}>{children}</MignoteContext.Provider>;
};

export function useMignote(): MignoteContextValue {
  const ctx = useContext(MignoteContext);
  if (!ctx) throw new Error('useMignote must be used within MignoteProvider');
  return ctx;
}
