import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  AgentEnvelope,
  ApprovalRequest,
  AuditLogEntry,
  AuthUser,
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
  RolePermissions,
  SavingsGroup,
  SourceDocument,
  SRIAssessment,
  UserRole,
  VaultSummary,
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
  INITIAL_RECONCILIATION_ITEMS,
  INITIAL_REPORTS,
  INITIAL_ROADMAPS,
  INITIAL_SAVINGS_GROUPS,
  INITIAL_SOURCE_DOCUMENTS,
  INITIAL_SRI_ASSESSMENTS,
  INITIAL_TRANSACTIONS,
} from '../data/seedData';
import { ROLE_META } from '../i18n/translations';

const STORAGE_KEY = 'mignote_ai_demo_state_v2';
const LEGACY_STORAGE_KEY = 'mignote_ai_demo_state_v1';

const EMPTY_PERMISSIONS: RolePermissions = {
  canAccessVault: false,
  canManageUsers: false,
  canViewAuditLogs: false,
  canDownloadBackups: false,
  canAccessPersonalRecords: false,
  canAccessFinance: false,
  canAccessHealthEdu: false,
  canRunEligibilityAgent: false,
  canRunLivelihoodAgent: false,
  canRunFinanceAgent: false,
  canRunProtectionAgent: false,
  canRunReportAgent: false,
  canRunOntologyAgent: false,
  canApproveWeights: false,
  canApproveLoanPolicy: false,
  canResolveReconciliation: false,
  canValidateReport: false,
  canApproveFinalReport: false,
  canSubmitHouseholds: false,
  canApproveEnrollments: false,
  canApproveGrants: false,
};

// Note: protectionCases are NEVER persisted in browser localStorage.
// They live exclusively on the encrypted server vault store (/api/vault/cases).
interface PersistedState {
  households: Household[];
  roadmaps: LivelihoodRoadmap[];
  sriAssessments: SRIAssessment[];
  homeVisits: HomeVisit[];
  savingsGroups: SavingsGroup[];
  transactions: FinancialTransaction[];
  eduHealth: EducationHealthRecord[];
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

function mergeSection4Conflicts(items: ReconciliationItem[]): ReconciliationItem[] {
  const existingIds = new Set(items.map((r) => r.id));
  const missing = INITIAL_RECONCILIATION_ITEMS.filter((seed) => !existingIds.has(seed.id));
  return missing.length > 0 ? [...items, ...missing] : items;
}

function scrubLegacyVaultLeak(approvals: ApprovalRequest[]): ApprovalRequest[] {
  return approvals.map((a) => {
    const masked =
      a.request_type === 'PROTECTION_WORKFLOW_TASK' && a.target_record_id.startsWith('VAULT-')
        ? { ...a, target_record_id: '[REDACTED_VAULT]' }
        : a;
    if (
      masked.target_record_id.startsWith('VSLA-') ||
      masked.title.includes('VSLA') ||
      masked.source_ref?.startsWith('VSLA-')
    ) {
      return {
        ...masked,
        target_record_id: masked.target_record_id.replace(/^VSLA-/, 'WEEG-AA-'),
        title: masked.title.replace(/VSLA-/g, 'WEEG-AA-').replace(/\bVSLA\b/g, 'WEEG'),
        source_ref: masked.source_ref?.replace(/^VSLA-/, 'WEEG-AA-'),
        supporting_evidence: masked.supporting_evidence.map((e) =>
          e.replace(/VSLA-/g, 'WEEG-AA-').replace(/\bVSLA\b/g, 'WEEG')
        ),
      };
    }
    return masked;
  });
}

function normalizeWeegGroups(groups: SavingsGroup[]): SavingsGroup[] {
  return groups.map((g) => ({
    ...g,
    id: g.id.replace(/^VSLA-/, 'WEEG-AA-'),
    code: g.code.replace(/^VSLA-/, 'WEEG-AA-'),
    group_type: 'WEEG',
    name: g.name.replace(/\bVSLA\b/g, 'WEEG'),
    source_ref: g.source_ref?.replace('DEMO-VSLA-2026', 'DEMO-WEEG-C1-2026'),
  }));
}

function normalizeWeegLoanPolicy(
  policy: Partial<RevolvingLoanPolicy> & { vsla_min_meetings_threshold?: number } | undefined
): RevolvingLoanPolicy {
  if (!policy) return INITIAL_LOAN_POLICY;
  const { vsla_min_meetings_threshold, ...rest } = policy;
  return {
    ...INITIAL_LOAN_POLICY,
    ...rest,
    weeg_min_meetings_threshold:
      rest.weeg_min_meetings_threshold ??
      vsla_min_meetings_threshold ??
      INITIAL_LOAN_POLICY.weeg_min_meetings_threshold,
  };
}

function loadInitialState(): PersistedState {
  try {
    // Strip legacy v1 key containing plaintext protectionCases immediately
    if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState & { protectionCases?: unknown }>;
      if (parsed.households && parsed.approvals && parsed.logframeIndicators) {
        return {
          households: parsed.households,
          roadmaps: (parsed.roadmaps ?? INITIAL_ROADMAPS).map((r) => ({
            ...r,
            recommended_training: r.recommended_training.map((t) => t.replace(/\bVSLA\b/g, 'WEEG')),
          })),
          sriAssessments: parsed.sriAssessments ?? INITIAL_SRI_ASSESSMENTS,
          homeVisits: parsed.homeVisits ?? INITIAL_HOME_VISITS,
          savingsGroups: normalizeWeegGroups(parsed.savingsGroups ?? INITIAL_SAVINGS_GROUPS),
          transactions: (parsed.transactions ?? INITIAL_TRANSACTIONS).map((tx) => ({
            ...tx,
            group_id: tx.group_id.replace(/^VSLA-/, 'WEEG-AA-'),
            group_name: tx.group_name.replace(/\bVSLA\b/g, 'WEEG'),
          })),
          eduHealth: parsed.eduHealth ?? INITIAL_EDU_HEALTH,
          logframeIndicators: parsed.logframeIndicators.map((ind) => ({
            ...ind,
            output: ind.output.replace(/\bVSLA\b/g, 'WEEG'),
            data_source: ind.data_source.replace(/\bVSLA\b/g, 'WEEG'),
          })),
          reconciliationItems: mergeSection4Conflicts(
            parsed.reconciliationItems ?? INITIAL_RECONCILIATION_ITEMS
          ),
          approvals: scrubLegacyVaultLeak(parsed.approvals),
          sourceDocuments: parsed.sourceDocuments ?? INITIAL_SOURCE_DOCUMENTS,
          auditLogs: (parsed.auditLogs ?? INITIAL_AUDIT_LOGS).map((log) => ({
            ...log,
            record_id: log.record_id.replace(/^VSLA-/, 'WEEG-AA-'),
          })),
          reports: parsed.reports ?? INITIAL_REPORTS,
          agentRuns: parsed.agentRuns ?? [],
          notifications: INITIAL_NOTIFICATIONS,
          eligibilityWeights: parsed.eligibilityWeights ?? INITIAL_ELIGIBILITY_WEIGHTS,
          loanPolicy: normalizeWeegLoanPolicy(
            parsed.loanPolicy as (Partial<RevolvingLoanPolicy> & { vsla_min_meetings_threshold?: number }) | undefined
          ),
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
  // Real server-verified auth state (held strictly in React memory)
  authToken: string | null;
  currentUser: AuthUser | null;
  permissions: RolePermissions;
  establishSession: (token: string, user: AuthUser, perms: RolePermissions) => void;
  signOut: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

  // Segregated Protection Vault (memory-only, server-fetched for PROTECTION_OFFICER)
  protectionCases: ProtectionCase[];
  vaultSummary: VaultSummary | null;
  vaultLoading: boolean;
  refreshVault: () => Promise<void>;
  refreshVaultSummary: () => Promise<void>;

  role: UserRole;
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
  updateLoanPolicy: (policy: RevolvingLoanPolicy, reason: string) => Promise<boolean>;
  addProtectionCase: (
    payload: Omit<ProtectionCase, 'id' | 'case_ref' | 'date_received' | 'consent_documented_at' | 'assigned_officer' | 'follow_up_status' | 'created_at' | 'updated_at'>
  ) => Promise<ProtectionCase | null>;
  updateProtectionCase: (id: string, patch: Partial<ProtectionCase>, reason: string) => Promise<boolean>;
  resolveReconciliation: (id: string, finalValue: string, explanation: string) => Promise<boolean>;
  addReport: (report: ReportVersion) => void;
  updateReportStatus: (id: string, status: ReportVersion['status'], reason: string) => void;
  addSourceDocument: (doc: SourceDocument) => void;
  updateEligibilityWeights: (weights: EligibilityWeights) => Promise<boolean>;
  markNotificationRead: (id: string) => void;
  pendingApprovalCount: number;
  openReconciliationCount: number;
  unreadNotificationCount: number;
  visibleHouseholds: Household[];
  visibleSavingsGroups: SavingsGroup[];
  aggregatedProtectionStats: { total: number; urgent: number; mhpss: number; referred: number; standard: number; health: number };
}

const MignoteContext = createContext<MignoteContextValue | null>(null);

export const MignoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());

  // Memory-only auth session (NEVER written to localStorage or sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<RolePermissions>(EMPTY_PERMISSIONS);

  // Memory-only segregated Protection Vault state
  const [protectionCases, setProtectionCases] = useState<ProtectionCase[]>([]);
  const [vaultSummary, setVaultSummary] = useState<VaultSummary | null>(null);
  const [vaultLoading, setVaultLoading] = useState(false);

  const [language, setLanguage] = useState<Language>('en');
  const [componentFilter, setComponentFilter] = useState<ComponentId>('ALL');
  const [cohortFilter, setCohortFilter] = useState<CohortId>('ALL');
  const [periodFilter, setPeriodFilter] = useState<ReportingPeriodId>('Q2_2026_2027');
  const [activeMentorId, setActiveMentorId] = useState<string>('MNT-01');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' | 'error' } | null>(null);

  const role: UserRole = currentUser?.role ?? 'DONOR_STEERING';

  // Persist non-sensitive demo operational data only (protectionCases are excluded)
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

  const clearSessionState = useCallback(() => {
    setAuthToken(null);
    setCurrentUser(null);
    setPermissions(EMPTY_PERMISSIONS);
    setProtectionCases([]);
    setVaultSummary(null);
  }, []);

  const establishSession = useCallback((token: string, user: AuthUser, perms: RolePermissions) => {
    setAuthToken(token);
    setCurrentUser(user);
    setPermissions(perms);
    if (user.scope.component === 'COMPONENT_2') {
      setComponentFilter('COMPONENT_2');
    } else if (user.scope.component === 'COMPONENT_1') {
      setComponentFilter('COMPONENT_1');
    } else {
      setComponentFilter('ALL');
    }
    if (user.scope.mentor_id) {
      setActiveMentorId(user.scope.mentor_id);
    }
  }, []);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      const res = await fetch(input, { ...init, headers });
      if (res.status === 401 && authToken) {
        clearSessionState();
        notify('Session expired or revoked. Please sign in again.', 'warning');
      }
      return res;
    },
    [authToken, clearSessionState, notify]
  );

  const signOut = useCallback(async () => {
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // still clear client memory
      }
    }
    clearSessionState();
  }, [authToken, clearSessionState]);

  const refreshVaultSummary = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await authFetch(`/api/vault/summary?component=${encodeURIComponent(componentFilter)}`);
      if (res.ok) {
        const data = (await res.json()) as VaultSummary;
        setVaultSummary(data);
      }
    } catch {
      // ignore transient errors
    }
  }, [authToken, authFetch, componentFilter]);

  const refreshVault = useCallback(async () => {
    if (!authToken || !permissions.canAccessVault) {
      setProtectionCases([]);
      return;
    }
    setVaultLoading(true);
    try {
      const res = await authFetch('/api/vault/cases');
      if (res.ok) {
        const data = (await res.json()) as { cases: ProtectionCase[] };
        setProtectionCases(data.cases ?? []);
      } else {
        setProtectionCases([]);
      }
    } catch {
      setProtectionCases([]);
    } finally {
      setVaultLoading(false);
    }
  }, [authToken, permissions.canAccessVault, authFetch]);

  // Hydrate governance state, non-identifying vault summary, and authorized vault cases upon login
  useEffect(() => {
    if (!authToken || !currentUser) return;
    void refreshVaultSummary();
    if (permissions.canAccessVault) {
      void refreshVault();
    } else {
      setProtectionCases([]);
    }
    void authFetch('/api/governance/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setState((prev) => {
          const resolutions = (data.reconciliation_resolutions ?? {}) as Record<
            string,
            { status: 'RESOLVED'; approved_final_value: string; explanation: string; resolved_at: string }
          >;
          const policy = data.policy_state as
            | {
                eligibility_weights_status: EligibilityWeights['status'];
                eligibility_weights_version: string;
                loan_policy_status: RevolvingLoanPolicy['status'];
                loan_policy_version: string;
              }
            | undefined;
          return {
            ...prev,
            reconciliationItems: prev.reconciliationItems.map((r) =>
              resolutions[r.id]
                ? {
                    ...r,
                    resolution_status: 'RESOLVED',
                    approved_final_value: resolutions[r.id].approved_final_value,
                    explanation: resolutions[r.id].explanation,
                    updated_at: resolutions[r.id].resolved_at,
                  }
                : r
            ),
            eligibilityWeights: policy
              ? {
                  ...prev.eligibilityWeights,
                  status: policy.eligibility_weights_status,
                  version: policy.eligibility_weights_version,
                }
              : prev.eligibilityWeights,
            loanPolicy: policy
              ? {
                  ...prev.loanPolicy,
                  status: policy.loan_policy_status,
                  version: policy.loan_policy_version,
                }
              : prev.loanPolicy,
          };
        });
      })
      .catch(() => {
        // leave local state untouched on network issue
      });
  }, [authToken, currentUser, permissions.canAccessVault, authFetch, refreshVault, refreshVaultSummary]);

  const actorName = currentUser?.full_name ?? `${ROLE_META[role].short}`;

  const makeAuditEntry = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'user_name' | 'user_role'>): AuditLogEntry => ({
      ...entry,
      id: `AUD-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user_name: actorName,
      user_role: role,
    }),
    [actorName, role]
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

  const submitHouseholdDraft = useCallback(
    (hh: Household, agentScore?: number, duplicateFlag?: boolean, rationale?: string) => {
      if (!permissions.canSubmitHouseholds) {
        notify('Your role does not have permission to submit household drafts.', 'error');
        return;
      }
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
        requesting_officer: actorName,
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
        created_by: actorName,
        updated_by: actorName,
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
    [permissions.canSubmitHouseholds, actorName, makeAuditEntry, notify]
  );

  const updateHousehold = useCallback(
    (id: string, patch: Partial<Household>, reason: string) => {
      if (!permissions.canAccessPersonalRecords) {
        notify('Your role cannot modify household records.', 'error');
        return;
      }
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
    [permissions.canAccessPersonalRecords, makeAuditEntry, notify]
  );

  // Explicit human approval gate with maker-checker & permission checks
  const decideApproval = useCallback(
    (approvalId: string, decision: 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED', reason: string) => {
      const req = state.approvals.find((a) => a.id === approvalId);
      if (!req) return;

      // Maker-checker: requesting officer cannot approve own submission
      if (
        decision === 'APPROVED' &&
        req.requesting_officer.trim().toLowerCase() === actorName.trim().toLowerCase()
      ) {
        notify('Separation of duties: you cannot approve a request you submitted yourself.', 'error');
        return;
      }

      if (req.request_type === 'PROTECTION_WORKFLOW_TASK' && !permissions.canAccessVault) {
        notify('Only an authorized Protection Officer can decide protection workflow tasks.', 'error');
        return;
      }
      if (
        (req.request_type === 'GRANT_DISBURSEMENT' || req.request_type === 'FINANCIAL_REALLOCATION') &&
        !permissions.canApproveGrants
      ) {
        notify('Your role cannot approve financial disbursements or reallocations.', 'error');
        return;
      }
      if (
        (req.request_type === 'ENROLLMENT_RECOMMENDATION' || req.request_type === 'ELIGIBILITY_OVERRIDE') &&
        !permissions.canApproveEnrollments
      ) {
        notify('Your role cannot approve household enrollments or eligibility overrides.', 'error');
        return;
      }

      setState((prev) => {
        const nowIso = new Date().toISOString();
        const updatedApprovals = prev.approvals.map((a) =>
          a.id === approvalId
            ? {
                ...a,
                status: decision,
                decision_reason: reason,
                decided_by: `${actorName} (${ROLE_META[role].short})`,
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
    [state.approvals, actorName, permissions, role, makeAuditEntry, notify]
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
            requesting_officer: actorName,
            agent_id: 'AGENT_2',
            agent_recommendation: `PROPOSED_GRANT: ETB ${roadmap.grant_recommendation.amount.toLocaleString()} pending Finance & Leadership approval.`,
            supporting_evidence: [roadmap.id],
            risk_level: 'Medium',
            date_submitted: new Date().toISOString().slice(0, 10),
            status: 'PENDING',
            payload_summary: { amount_etb: roadmap.grant_recommendation.amount, household_id: roadmap.household_id },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            created_by: actorName,
            updated_by: actorName,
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
    [actorName, makeAuditEntry, notify]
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
      if (!permissions.canAccessFinance) {
        notify('Your role cannot record financial transactions.', 'error');
        return;
      }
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
    [permissions.canAccessFinance, makeAuditEntry, notify]
  );

  const updateLoanPolicy = useCallback(
    async (policy: RevolvingLoanPolicy, reason: string): Promise<boolean> => {
      if (!permissions.canApproveLoanPolicy) {
        notify('Only Finance Officer, EOTC-DICAC Lead, or JeCCDO Coordinator can update loan policy.', 'error');
        return false;
      }
      try {
        const res = await authFetch('/api/governance/policy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'LOAN_POLICY',
            status: policy.status,
            version: policy.version,
            reason: reason || 'Loan policy updated via Admin Settings.',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data?.error || 'Server denied loan policy update.', 'error');
          return false;
        }
      } catch {
        notify('Network error while saving loan policy to server.', 'error');
        return false;
      }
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
      return true;
    },
    [permissions.canApproveLoanPolicy, authFetch, makeAuditEntry, notify]
  );

  const addProtectionCase = useCallback(
    async (
      payload: Omit<ProtectionCase, 'id' | 'case_ref' | 'date_received' | 'consent_documented_at' | 'assigned_officer' | 'follow_up_status' | 'created_at' | 'updated_at'>
    ): Promise<ProtectionCase | null> => {
      if (!permissions.canAccessVault) {
        notify('Access denied: Protection Vault is restricted to Protection Officers.', 'error');
        return null;
      }
      try {
        const res = await authFetch('/api/vault/cases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data?.error || 'Failed to save encrypted vault case.', 'error');
          return null;
        }
        const record = data.record as ProtectionCase;
        setProtectionCases((prev) => [record, ...prev]);
        void refreshVaultSummary();
        notify(`Case ${record.case_ref} encrypted inside the Segregated Protection Vault.`);
        return record;
      } catch {
        notify('Network error while contacting the Protection Vault.', 'error');
        return null;
      }
    },
    [permissions.canAccessVault, authFetch, refreshVaultSummary, notify]
  );

  const updateProtectionCase = useCallback(
    async (id: string, patch: Partial<ProtectionCase>, reason: string): Promise<boolean> => {
      if (!permissions.canAccessVault) {
        notify('Access denied: Protection Vault is restricted to Protection Officers.', 'error');
        return false;
      }
      try {
        const res = await authFetch(`/api/vault/cases/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            consent_verified: patch.consent_verified,
            follow_up_status: patch.follow_up_status,
            referral_facility: patch.referral_facility,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data?.error || 'Failed to update encrypted vault record.', 'error');
          return false;
        }
        const updated = data.record as ProtectionCase;
        setProtectionCases((prev) => prev.map((c) => (c.id === id ? updated : c)));
        void refreshVaultSummary();
        notify(`Vault record updated. ${reason}`);
        return true;
      } catch {
        notify('Network error while updating vault record.', 'error');
        return false;
      }
    },
    [permissions.canAccessVault, authFetch, refreshVaultSummary, notify]
  );

  const resolveReconciliation = useCallback(
    async (id: string, finalValue: string, explanation: string): Promise<boolean> => {
      if (!permissions.canResolveReconciliation) {
        notify('Your role cannot resolve Data Reconciliation Register disputes.', 'error');
        return false;
      }
      try {
        const res = await authFetch(`/api/governance/reconcile/${encodeURIComponent(id)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approved_final_value: finalValue, explanation }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data?.error || 'Server denied reconciliation resolution.', 'error');
          return false;
        }
      } catch {
        notify('Network error while recording reconciliation decision.', 'error');
        return false;
      }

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
      notify(`Reconciliation ${id} resolved and recorded on server audit chain.`);
      return true;
    },
    [permissions.canResolveReconciliation, authFetch, makeAuditEntry, notify]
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

  const openReconciliationCount = useMemo(
    () => state.reconciliationItems.filter((r) => r.resolution_status !== 'RESOLVED').length,
    [state.reconciliationItems]
  );

  const updateReportStatus = useCallback(
    (id: string, status: ReportVersion['status'], reason: string) => {
      if (status === 'MEAL_VALIDATED' && !permissions.canValidateReport) {
        notify('Only MEAL Officer can validate a draft report.', 'error');
        return;
      }
      if (status === 'FINAL_REPORT') {
        if (!permissions.canApproveFinalReport) {
          notify('Only EOTC-DICAC Lead or JeCCDO Coordinator can approve a FINAL donor report.', 'error');
          return;
        }
        if (openReconciliationCount > 0) {
          notify(
            `FINAL approval blocked: ${openReconciliationCount} unresolved dispute(s) remain open in the Data Reconciliation Register.`,
            'error'
          );
          return;
        }
      }
      setState((prev) => {
        const target = prev.reports.find((r) => r.id === id);
        if (!target) return prev;
        if (status === 'FINAL_REPORT' && target.status !== 'MEAL_VALIDATED') {
          notify('Reports must be MEAL-validated before leadership approval to FINAL.', 'error');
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
                  validated_by: status === 'MEAL_VALIDATED' ? `${actorName} (${ROLE_META[role].short})` : r.validated_by,
                  approved_by: status === 'FINAL_REPORT' ? `${actorName} (${ROLE_META[role].short})` : r.approved_by,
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
    [permissions, openReconciliationCount, actorName, role, makeAuditEntry, notify]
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
    async (weights: EligibilityWeights): Promise<boolean> => {
      if (!permissions.canApproveWeights) {
        notify('Only EOTC-DICAC Lead or JeCCDO Coordinator can update or approve eligibility weights.', 'error');
        return false;
      }
      try {
        const res = await authFetch('/api/governance/policy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'WEIGHTS',
            status: weights.status,
            version: weights.version,
            reason: 'Updated configurable eligibility scoring weights.',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data?.error || 'Server denied eligibility weights update.', 'error');
          return false;
        }
      } catch {
        notify('Network error while saving eligibility weights.', 'error');
        return false;
      }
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
      return true;
    },
    [permissions.canApproveWeights, authFetch, makeAuditEntry, notify]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    if (!permissions.canManageUsers) {
      notify('Only System Administrator or EOTC-DICAC Lead can reset demo seed data.', 'error');
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    setState({
      households: INITIAL_HOUSEHOLDS,
      roadmaps: INITIAL_ROADMAPS,
      sriAssessments: INITIAL_SRI_ASSESSMENTS,
      homeVisits: INITIAL_HOME_VISITS,
      savingsGroups: INITIAL_SAVINGS_GROUPS,
      transactions: INITIAL_TRANSACTIONS,
      eduHealth: INITIAL_EDU_HEALTH,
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
    notify('Local demo workspace reset. Server audit chain and encrypted vault were NOT wiped.');
  }, [permissions.canManageUsers, notify]);

  // Global component/cohort + server-aligned org/location/caseload scoping
  const visibleHouseholds = useMemo(() => {
    if (!permissions.canAccessPersonalRecords) return [];
    return state.households.filter((h) => {
      if (componentFilter !== 'ALL' && h.component !== componentFilter) return false;
      if (cohortFilter !== 'ALL' && h.cohort !== cohortFilter) return false;
      if (role === 'JECCDO_COORDINATOR' && h.component !== 'COMPONENT_2') return false;
      if (currentUser?.scope.component && currentUser.scope.component !== 'ALL' && h.component !== currentUser.scope.component) {
        return false;
      }
      if (role === 'MENTOR') {
        const mentorTarget = currentUser?.scope.mentor_id || activeMentorId;
        if (h.assigned_mentor_id !== mentorTarget) return false;
      }
      if (currentUser?.scope.locations?.length && !currentUser.scope.locations.includes(h.subcity)) {
        return false;
      }
      return true;
    });
  }, [state.households, componentFilter, cohortFilter, role, currentUser, activeMentorId, permissions.canAccessPersonalRecords]);

  const visibleSavingsGroups = useMemo(() => {
    return state.savingsGroups.filter((g) => {
      if (componentFilter !== 'ALL' && g.component !== componentFilter) return false;
      if (role === 'JECCDO_COORDINATOR' && g.component !== 'COMPONENT_2') return false;
      if (currentUser?.scope.component && currentUser.scope.component !== 'ALL' && g.component !== currentUser.scope.component) {
        return false;
      }
      if (role === 'CBO_OFFICER' && currentUser?.scope.cbo_id && g.cbo_union !== currentUser.scope.cbo_id) {
        return false;
      }
      return true;
    });
  }, [state.savingsGroups, componentFilter, role, currentUser]);

  const pendingApprovalCount = useMemo(
    () => state.approvals.filter((a) => a.status === 'PENDING').length,
    [state.approvals]
  );

  const unreadNotificationCount = useMemo(
    () => state.notifications.filter((n) => !n.read && n.allowed_roles.includes(role)).length,
    [state.notifications, role]
  );

  // Strictly non-identifying aggregated protection statistics
  // For non-Protection Officers, counts are derived from server-suppressed vaultSummary only (never raw cases!)
  const aggregatedProtectionStats = useMemo(() => {
    if (permissions.canAccessVault) {
      const cases =
        componentFilter === 'ALL'
          ? protectionCases
          : protectionCases.filter((c) => c.component === componentFilter);
      return {
        total: cases.length,
        urgent: cases.filter((c) => c.category === 'Urgent GBV / PSEA / Child Protection').length,
        mhpss: cases.filter((c) => c.category === 'MHPSS Distress').length,
        health: cases.filter((c) => c.category === 'Malnutrition / Health').length,
        standard: cases.filter((c) => c.category === 'Standard Feedback').length,
        referred: cases.filter((c) => c.follow_up_status === 'Referred').length,
      };
    }
    const parseVal = (d?: { display_value: string; suppressed: boolean }) =>
      d && !d.suppressed ? Number(d.display_value) || 0 : 0;
    const byCat = (category: string) =>
      parseVal(vaultSummary?.by_category?.find((item) => item.category === category));
    return {
      total: parseVal(vaultSummary?.total_cases),
      urgent: parseVal(vaultSummary?.urgent_count),
      mhpss: byCat('MHPSS Distress'),
      health: byCat('Malnutrition / Health'),
      standard: byCat('Standard Feedback'),
      referred: parseVal(vaultSummary?.referred_count),
    };
  }, [permissions.canAccessVault, protectionCases, componentFilter, vaultSummary]);

  const value: MignoteContextValue = {
    ...state,
    authToken,
    currentUser,
    permissions,
    establishSession,
    signOut,
    authFetch,
    protectionCases,
    vaultSummary,
    vaultLoading,
    refreshVault,
    refreshVaultSummary,
    role,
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
    openReconciliationCount,
    unreadNotificationCount,
    visibleHouseholds,
    visibleSavingsGroups,
    aggregatedProtectionStats,
  };

  return <MignoteContext.Provider value={value}>{children}</MignoteContext.Provider>;
};

export function useMignote(): MignoteContextValue {
  const ctx = useContext(MignoteContext);
  if (!ctx) throw new Error('useMignote must be used within MignoteProvider');
  return ctx;
}
