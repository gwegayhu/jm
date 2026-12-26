export const ALL_ROLES = [
  'SYSTEM_ADMIN',
  'EOTC_DICAC_LEAD',
  'JECCDO_COORDINATOR',
  'MEAL_OFFICER',
  'LIVELIHOOD_OFFICER',
  'MENTOR',
  'PROTECTION_OFFICER',
  'FINANCE_OFFICER',
  'CBO_OFFICER',
  'DONOR_STEERING',
] as const;

export type UserRole = (typeof ALL_ROLES)[number];

export type OrganisationId = 'EOTC_DICAC' | 'JECCDO' | 'DONOR_STEERING' | 'CBO';
export type ComponentScope = 'ALL' | 'COMPONENT_1' | 'COMPONENT_2';

export interface UserScope {
  organisation: OrganisationId;
  component: ComponentScope;
  locations: string[];
  cbo_id?: string | null;
  mentor_id?: string | null;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  phone: string;
  full_name: string;
  role: UserRole;
  scope: UserScope;
  active: boolean;
  mfa_enabled: boolean;
  must_change_password: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface RolePermissions {
  canAccessVault: boolean;
  canManageUsers: boolean;
  canViewAuditLogs: boolean;
  canDownloadBackups: boolean;
  canAccessPersonalRecords: boolean;
  canAccessFinance: boolean;
  canAccessHealthEdu: boolean;
  canRunEligibilityAgent: boolean;
  canRunLivelihoodAgent: boolean;
  canRunFinanceAgent: boolean;
  canRunProtectionAgent: boolean;
  canRunReportAgent: boolean;
  canRunOntologyAgent: boolean;
  canApproveWeights: boolean;
  canApproveLoanPolicy: boolean;
  canResolveReconciliation: boolean;
  canValidateReport: boolean;
  canApproveFinalReport: boolean;
  canSubmitHouseholds: boolean;
  canApproveEnrollments: boolean;
  canApproveGrants: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  SYSTEM_ADMIN: {
    canAccessVault: true,
    canManageUsers: true,
    canViewAuditLogs: true,
    canDownloadBackups: true,
    canAccessPersonalRecords: true,
    canAccessFinance: true,
    canAccessHealthEdu: true,
    canRunEligibilityAgent: true,
    canRunLivelihoodAgent: true,
    canRunFinanceAgent: true,
    canRunProtectionAgent: true,
    canRunReportAgent: true,
    canRunOntologyAgent: true,
    canApproveWeights: true,
    canApproveLoanPolicy: true,
    canResolveReconciliation: true,
    canValidateReport: true,
    canApproveFinalReport: true,
    canSubmitHouseholds: true,
    canApproveEnrollments: true,
    canApproveGrants: true,
  },
  EOTC_DICAC_LEAD: {
    canAccessVault: false,
    canManageUsers: true,
    canViewAuditLogs: true,
    canDownloadBackups: true,
    canAccessPersonalRecords: true,
    canAccessFinance: true,
    canAccessHealthEdu: true,
    canRunEligibilityAgent: true,
    canRunLivelihoodAgent: true,
    canRunFinanceAgent: true,
    canRunProtectionAgent: false,
    canRunReportAgent: true,
    canRunOntologyAgent: true,
    canApproveWeights: true,
    canApproveLoanPolicy: true,
    canResolveReconciliation: true,
    canValidateReport: false,
    canApproveFinalReport: true,
    canSubmitHouseholds: false,
    canApproveEnrollments: true,
    canApproveGrants: true,
  },
  JECCDO_COORDINATOR: {
    canAccessVault: false,
    canManageUsers: false,
    canViewAuditLogs: true,
    canDownloadBackups: false,
    canAccessPersonalRecords: true,
    canAccessFinance: true,
    canAccessHealthEdu: true,
    canRunEligibilityAgent: true,
    canRunLivelihoodAgent: true,
    canRunFinanceAgent: true,
    canRunProtectionAgent: false,
    canRunReportAgent: true,
    canRunOntologyAgent: true,
    canApproveWeights: true,
    canApproveLoanPolicy: true,
    canResolveReconciliation: true,
    canValidateReport: false,
    canApproveFinalReport: true,
    canSubmitHouseholds: false,
    canApproveEnrollments: true,
    canApproveGrants: true,
  },
  MEAL_OFFICER: {
    canAccessVault: false,
    canManageUsers: false,
    canViewAuditLogs: true,
    canDownloadBackups: false,
    canAccessPersonalRecords: true,
    canAccessFinance: true,
    canAccessHealthEdu: true,
    canRunEligibilityAgent: true,
    canRunLivelihoodAgent: true,
    canRunFinanceAgent: false,
    canRunProtectionAgent: false,
    canRunReportAgent: true,
    canRunOntologyAgent: true,
    canApproveWeights: false,
    canApproveLoanPolicy: false,
    canResolveReconciliation: true,
    canValidateReport: true,
    canApproveFinalReport: false,
    canSubmitHouseholds: true,
    canApproveEnrollments: false,
    canApproveGrants: false,
  },
  LIVELIHOOD_OFFICER: {
    canAccessVault: false,
    canManageUsers: false,
    canViewAuditLogs: false,
    canDownloadBackups: false,
    canAccessPersonalRecords: true,
    canAccessFinance: true,
    canAccessHealthEdu: false,
    canRunEligibilityAgent: true,
    canRunLivelihoodAgent: true,
    canRunFinanceAgent: false,
    canRunProtectionAgent: false,
    canRunReportAgent: false,
    canRunOntologyAgent: true,
    canApproveWeights: false,
    canApproveLoanPolicy: false,
    canResolveReconciliation: false,
    canValidateReport: false,
    canApproveFinalReport: false,
    canSubmitHouseholds: true,
    canApproveEnrollments: false,
    canApproveGrants: false,
  },
  MENTOR: {
    canAccessVault: false,
    canManageUsers: false,
    canViewAuditLogs: false,
    canDownloadBackups: false,
    canAccessPersonalRecords: true,
    canAccessFinance: false,
    canAccessHealthEdu: false,
    canRunEligibilityAgent: true,
    canRunLivelihoodAgent: true,
    canRunFinanceAgent: false,
    canRunProtectionAgent: false,
    canRunReportAgent: false,
    canRunOntologyAgent: true,
    canApproveWeights: false,
    canApproveLoanPolicy: false,
    canResolveReconciliation: false,
    canValidateReport: false,
    canApproveFinalReport: false,
    canSubmitHouseholds: true,
    canApproveEnrollments: false,
    canApproveGrants: false,
  },
  PROTECTION_OFFICER: {
    canAccessVault: true,
    canManageUsers: false,
    canViewAuditLogs: false,
    canDownloadBackups: false,
    canAccessPersonalRecords: false,
    canAccessFinance: false,
    canAccessHealthEdu: false,
    canRunEligibilityAgent: false,
    canRunLivelihoodAgent: false,
    canRunFinanceAgent: false,
    canRunProtectionAgent: true,
    canRunReportAgent: false,
    canRunOntologyAgent: true,
    canApproveWeights: false,
    canApproveLoanPolicy: false,
    canResolveReconciliation: false,
    canValidateReport: false,
    canApproveFinalReport: false,
    canSubmitHouseholds: false,
    canApproveEnrollments: false,
    canApproveGrants: false,
  },
  FINANCE_OFFICER: {
    canAccessVault: false,
    canManageUsers: false,
    canViewAuditLogs: true,
    canDownloadBackups: false,
    canAccessPersonalRecords: false,
    canAccessFinance: true,
    canAccessHealthEdu: false,
    canRunEligibilityAgent: false,
    canRunLivelihoodAgent: false,
    canRunFinanceAgent: true,
    canRunProtectionAgent: false,
    canRunReportAgent: false,
    canRunOntologyAgent: true,
    canApproveWeights: false,
    canApproveLoanPolicy: true,
    canResolveReconciliation: true,
    canValidateReport: false,
    canApproveFinalReport: false,
    canSubmitHouseholds: false,
    canApproveEnrollments: false,
    canApproveGrants: true,
  },
  CBO_OFFICER: {
    canAccessVault: false,
    canManageUsers: false,
    canViewAuditLogs: false,
    canDownloadBackups: false,
    canAccessPersonalRecords: false,
    canAccessFinance: true,
    canAccessHealthEdu: true,
    canRunEligibilityAgent: false,
    canRunLivelihoodAgent: false,
    canRunFinanceAgent: false,
    canRunProtectionAgent: false,
    canRunReportAgent: false,
    canRunOntologyAgent: true,
    canApproveWeights: false,
    canApproveLoanPolicy: false,
    canResolveReconciliation: false,
    canValidateReport: false,
    canApproveFinalReport: false,
    canSubmitHouseholds: false,
    canApproveEnrollments: false,
    canApproveGrants: false,
  },
  DONOR_STEERING: {
    canAccessVault: false,
    canManageUsers: false,
    canViewAuditLogs: false,
    canDownloadBackups: false,
    canAccessPersonalRecords: false,
    canAccessFinance: true,
    canAccessHealthEdu: true,
    canRunEligibilityAgent: false,
    canRunLivelihoodAgent: false,
    canRunFinanceAgent: false,
    canRunProtectionAgent: false,
    canRunReportAgent: false,
    canRunOntologyAgent: true,
    canApproveWeights: false,
    canApproveLoanPolicy: false,
    canResolveReconciliation: false,
    canValidateReport: false,
    canApproveFinalReport: false,
    canSubmitHouseholds: false,
    canApproveEnrollments: false,
    canApproveGrants: false,
  },
};

export function hasPermission(role: UserRole, key: keyof RolePermissions): boolean {
  return Boolean(ROLE_PERMISSIONS[role]?.[key]);
}

export function canAccessComponent(user: Pick<AuthUser, 'role' | 'scope'>, component: 'COMPONENT_1' | 'COMPONENT_2'): boolean {
  if (user.role === 'JECCDO_COORDINATOR' && component !== 'COMPONENT_2') return false;
  if (user.scope.component !== 'ALL' && user.scope.component !== component) return false;
  return true;
}

export function canAccessHousehold(
  user: Pick<AuthUser, 'role' | 'scope'>,
  hh: { component: 'COMPONENT_1' | 'COMPONENT_2'; assigned_mentor_id?: string; subcity?: string }
): boolean {
  if (!hasPermission(user.role, 'canAccessPersonalRecords')) return false;
  if (!canAccessComponent(user, hh.component)) return false;
  if (user.role === 'MENTOR' && user.scope.mentor_id && hh.assigned_mentor_id !== user.scope.mentor_id) {
    return false;
  }
  if (user.scope.locations.length > 0 && hh.subcity && !user.scope.locations.includes(hh.subcity)) {
    return false;
  }
  return true;
}

export function canAccessCboGroup(
  user: Pick<AuthUser, 'role' | 'scope'>,
  grp: { component: 'COMPONENT_1' | 'COMPONENT_2'; cbo_union?: string }
): boolean {
  if (!hasPermission(user.role, 'canAccessFinance')) return false;
  if (!canAccessComponent(user, grp.component)) return false;
  if (user.role === 'CBO_OFFICER' && user.scope.cbo_id && grp.cbo_union !== user.scope.cbo_id) {
    return false;
  }
  return true;
}

export function isValidRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (ALL_ROLES as readonly string[]).includes(value);
}

export function defaultScopeForRole(role: UserRole): UserScope {
  switch (role) {
    case 'JECCDO_COORDINATOR':
      return { organisation: 'JECCDO', component: 'COMPONENT_2', locations: [] };
    case 'CBO_OFFICER':
      return { organisation: 'CBO', component: 'COMPONENT_2', locations: [], cbo_id: '03 Kebele Iddiroch Union' };
    case 'DONOR_STEERING':
      return { organisation: 'DONOR_STEERING', component: 'ALL', locations: [] };
    case 'MENTOR':
      return { organisation: 'EOTC_DICAC', component: 'COMPONENT_1', locations: [], mentor_id: 'MNT-01' };
    default:
      return { organisation: 'EOTC_DICAC', component: 'ALL', locations: [] };
  }
}
