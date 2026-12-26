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

export interface VaultSummary {
  total_cases: { display_value: string; suppressed: boolean };
  urgent_count: { display_value: string; suppressed: boolean };
  referred_count: { display_value: string; suppressed: boolean };
  consent_verified_count: { display_value: string; suppressed: boolean };
  by_category: Array<{ category: string; display_value: string; suppressed: boolean }>;
  note: string;
}

export type ComponentId = 'ALL' | 'COMPONENT_1' | 'COMPONENT_2';
export type ConcreteComponentId = 'COMPONENT_1' | 'COMPONENT_2';

export type CohortId = 'ALL' | 'HIST_2024_2026' | 'COHORT_2' | 'COHORT_3';
export type ConcreteCohortId = 'HIST_2024_2026' | 'COHORT_2' | 'COHORT_3';

export type ReportingPeriodId =
  | 'HIST_Y2_2024_2026'
  | 'Q1_2026_2027'
  | 'Q2_2026_2027'
  | 'ANNUAL_2026_2027';

export type Language = 'en' | 'am';

export type VerificationStatus =
  | 'VERIFIED'
  | 'PROVISIONAL'
  | 'PENDING_VERIFICATION'
  | 'DEMO_DATA'
  | 'UNVERIFIED';

export type DisplacementStatus = 'OCP_REFUGEE' | 'IDP' | 'HOST_COMMUNITY';

export type EnrollmentStatus =
  | 'DRAFT'
  | 'PROPOSED_ENROLLMENT'
  | 'FIELD_VERIFICATION_REQUIRED'
  | 'HOLD'
  | 'ENROLLED'
  | 'REJECTED';

export type HouseholdRiskTag =
  | 'On Track'
  | 'Stalled'
  | 'Inflation Risk'
  | 'Relocated'
  | 'Requires Follow-up';

export interface BaseRecord {
  id: string;
  component: ConcreteComponentId;
  cohort?: CohortId;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
  verification_status: VerificationStatus;
  source_ref: string;
  record_status: string;
}

export interface Household extends BaseRecord {
  reference_no: string;
  subcity: string;
  kebele: string;
  household_size: number;
  head_gender: 'Female' | 'Male';
  age_group: '18-29' | '30-45' | '46-59' | '60+';
  composition: string;
  disability_flag: boolean;
  disability_count: number;
  youth_eligible: boolean;
  primary_livelihood: string;
  housing_situation: 'Permanent' | 'Rental - Stable' | 'Rental - At Risk' | 'Temporary Shelter';
  displacement_status: DisplacementStatus;
  fayda_verification_status: 'Verified' | 'Pending' | 'Not Available' | 'Declined';
  id_documentation: string;
  community_verified: boolean;
  consent_collected: boolean;
  registration_date: string;
  assigned_officer: string;
  assigned_mentor_id: string;
  assigned_mentor_name: string;
  enrollment_status: EnrollmentStatus;
  eligibility_score: number | null;
  duplicate_flag: boolean;
  sri_score: number | null;
  risk_tag: HouseholdRiskTag;
  last_home_visit: string | null;
  next_home_visit: string | null;
  savings_etb: number;
  pathway: 'SELF_EMPLOYMENT' | 'FORMAL_EMPLOYMENT' | 'UNASSIGNED';
  business_sector: string;
  grant_status: 'NOT_SUBMITTED' | 'PROPOSED_GRANT' | 'APPROVED' | 'DISBURSED' | 'REJECTED';
  grant_amount_etb: number | null;
}

export interface SRIDomainConfig {
  code: string;
  label: string;
  configured: boolean;
  source_note: string;
}

export interface SRIDomainScore {
  code: string;
  current_score: number | null;
  previous_score: number | null;
  assessment_date: string | null;
  evidence: string;
  assessor: string;
  risk_flag: 'None' | 'Watch' | 'Priority Support' | 'Not Configured';
}

export interface SRIAssessment extends BaseRecord {
  household_id: string;
  household_ref: string;
  assessment_date: string;
  overall_score: number | null;
  domains: Record<string, SRIDomainScore>;
}

export interface HomeVisit extends BaseRecord {
  household_id: string;
  household_ref: string;
  mentor_name: string;
  visit_date: string;
  visit_type: 'Fortnightly Check-in' | 'Business Follow-up' | 'SRI Review' | 'Emergency Check-in';
  members_present: number;
  nutrition_status: 'Normal' | 'Moderate Concern' | 'Urgent Screening';
  food_security: 'Adequate' | 'Borderline' | 'Poor';
  business_progress: 'Growing' | 'Stable' | 'Stalled' | 'Not Started';
  savings_participating: boolean;
  group_attendance_count: number;
  school_attendance: 'All Attending' | 'Partial' | 'Out of School' | 'N/A';
  health_concerns: boolean;
  protection_concern_flag: boolean;
  follow_up_action: string;
  next_visit_date: string;
  notes_en: string;
  notes_am: string;
  draft_state: 'DRAFT' | 'SUBMITTED' | 'VERIFIED';
}

export interface LivelihoodRoadmap extends BaseRecord {
  household_id: string;
  household_ref: string;
  recommended_pathway: 'SELF_EMPLOYMENT' | 'FORMAL_EMPLOYMENT';
  sector: string;
  skills_assessment: string[];
  market_assessment_reference: string[];
  confirmed_partner_opportunities: string[];
  hypothetical_market_options: string[];
  recommended_training: string[];
  business_plan_status: 'Not Started' | 'Drafting' | 'Submitted' | 'Approved';
  grant_recommendation: {
    amount: number | null;
    currency: 'ETB';
    status: 'NOT_SUBMITTED' | 'PROPOSED_GRANT' | 'APPROVED' | 'DISBURSED';
  };
  wage_subsidy_eligible: boolean;
  proposed_actions: string[];
  risk_flags: string[];
  next_action: string;
}

export interface SavingsGroup extends BaseRecord {
  group_type: 'VSLA' | 'WEEG';
  code: string;
  name: string;
  cbo_union?: string;
  location: string;
  members_count: number;
  female_count: number;
  refugee_or_idp_count: number;
  host_count: number;
  avg_meeting_attendance: number;
  startup_capital_etb: number;
  total_savings_etb: number;
  loans_disbursed_etb: number;
  loans_repaid_etb: number;
  outstanding_balance_etb: number;
  maturity_stage: 'Forming' | 'Mature' | 'Cooperative Ready' | 'Needs Support';
  sustainability_score: number;
}

export interface FinancialTransaction extends BaseRecord {
  group_id: string;
  group_name: string;
  tx_type: 'SAVINGS_DEPOSIT' | 'LOAN_DISBURSEMENT' | 'LOAN_REPAYMENT' | 'GRANT_DISBURSEMENT' | 'EXPENDITURE';
  beneficiary_group: 'IDP' | 'HOST_COMMUNITY' | 'OCP_REFUGEE' | 'GROUP';
  amount_etb: number;
  policy_version: string;
  policy_status: 'APPROVED' | 'PENDING_POLICY_VERIFICATION';
  tx_date: string;
  notes: string;
}

export interface RevolvingLoanPolicy {
  version: string;
  status: 'PENDING_POLICY_VERIFICATION' | 'APPROVED';
  standard_loan_amount_etb: number;
  idp_repayment_pct: number;
  host_repayment_pct: number;
  vsla_min_meetings_threshold: number;
  logframe_original_min_meetings: number;
  wage_subsidy_max_months: number;
  wage_subsidy_max_pct_min_wage: number;
  notes: string;
  last_updated: string;
}

export interface EducationHealthRecord extends BaseRecord {
  category: 'CBHI' | 'SCHOOL_SUPPORT' | 'HEALTH_CENTRE' | 'SANITARY_PADS';
  facility_name: string;
  location: string;
  period_label: string;
  metric_label: string;
  value: number;
  unit: string;
  period_type: 'HISTORICAL' | 'CURRENT_DEMO';
}

export type ProtectionCategory =
  | 'Standard Feedback'
  | 'Malnutrition / Health'
  | 'MHPSS Distress'
  | 'Urgent GBV / PSEA / Child Protection';

export type CBCMChannel =
  | 'Free Hotline'
  | 'Anonymous Suggestion Box'
  | 'Complaints Email'
  | 'Mentor Home Visit'
  | 'Community Outreach Volunteer'
  | 'Community Outreach Activity';

export interface ProtectionCase {
  id: string;
  case_ref: string;
  component: ConcreteComponentId;
  date_received: string;
  channel: CBCMChannel;
  anonymous: boolean;
  category: ProtectionCategory;
  severity: 'Standard' | 'Elevated' | 'Urgent';
  consent_verified: boolean;
  consent_documented_at: string | null;
  assigned_officer: string;
  follow_up_status: 'Open - Triage' | 'Active Case Management' | 'Proposed Referral' | 'Referred' | 'Closed';
  restricted_summary_redacted: string;
  referral_facility: string | null;
  agent_triage_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceDirectoryEntry {
  id: string;
  facility_name: string;
  city: 'Addis Ababa' | 'Debre Birhan';
  services: string[];
  eligibility: string;
  contact_ref: string;
  operating_hours: string;
  last_verified: string;
  verification_status: 'PENDING_FIELD_VERIFICATION' | 'VERIFIED';
  authorized_referral_required: boolean;
}

export interface LogFrameIndicator extends BaseRecord {
  code: string;
  objective: string;
  outcome: string;
  output: string;
  indicator: string;
  definition: string;
  baseline: string;
  baseline_num: number | null;
  year1_target: string;
  year2_target: string;
  year3_target: string;
  historical_actual: string;
  historical_actual_num: number | null;
  current_actual: string;
  current_actual_num: number | null;
  numerator: number | null;
  denominator: number | null;
  unit: string;
  data_source: string;
  collection_frequency: string;
  responsible_officer: string;
  reconciliation_flag?: 'NONE' | 'MISSING_DENOMINATOR' | 'RECONCILIATION_REQUIRED' | 'FIELD_VERIFICATION_REQUIRED' | 'DATA_NOT_VERIFIED';
}

export interface ReconciliationItem extends BaseRecord {
  indicator_code: string;
  issue_type:
    | 'MISSING_DENOMINATOR'
    | 'CONFLICTING_VALUES'
    | 'PERIOD_MISMATCH'
    | 'UNVERIFIED_ACTUAL'
    | 'INCONSISTENT_TOTAL'
    | 'UNSUPPORTED_CLAIM';
  source_a: string;
  source_a_value: string;
  source_b: string;
  source_b_value: string;
  difference: string;
  responsible_officer: string;
  resolution_status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  approved_final_value: string | null;
  explanation: string;
}

export interface ApprovalRequest extends BaseRecord {
  request_type:
    | 'ENROLLMENT_RECOMMENDATION'
    | 'GRANT_DISBURSEMENT'
    | 'BUSINESS_PLAN'
    | 'ELIGIBILITY_OVERRIDE'
    | 'FINANCIAL_REALLOCATION'
    | 'PROTECTION_WORKFLOW_TASK';
  target_record_id: string;
  title: string;
  requesting_officer: string;
  agent_id: 'AGENT_1' | 'AGENT_2' | 'AGENT_3' | 'AGENT_4' | 'AGENT_5' | 'HUMAN';
  agent_recommendation: string;
  supporting_evidence: string[];
  risk_level: 'Low' | 'Medium' | 'High' | 'Critical';
  date_submitted: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED';
  decision_reason?: string;
  decided_by?: string;
  decided_at?: string;
  payload_summary: Record<string, string | number | boolean | null>;
}

export interface SourceDocument extends BaseRecord {
  title: string;
  source_org: string;
  doc_type:
    | 'Annual Report'
    | 'Project Proposal'
    | 'LogFrame Matrix'
    | 'Monitoring Dataset'
    | 'Survey File'
    | 'Financial Statement'
    | 'Beneficiary List'
    | 'Training Report';
  reporting_period: string;
  version: string;
  upload_date: string;
  uploaded_by: string;
  approval_status: 'APPROVED' | 'PROVISIONAL' | 'PENDING_REVIEW';
  extracted_items_count: number;
  notes: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user_name: string;
  user_role: UserRole;
  action: string;
  record_id: string;
  record_type: string;
  previous_value: string;
  new_value: string;
  reason: string;
  restricted_masked?: boolean;
}

export interface EligibilityWeights {
  version: string;
  status: 'PROVISIONAL' | 'APPROVED';
  vulnerability: number;
  economic_status: number;
  female_headed_inclusion: number;
  youth: number;
  disability: number;
  livelihood_readiness: number;
  community_validation: number;
}

export interface AgentEnvelope<T = Record<string, unknown>> {
  agent_id: 'AGENT_1' | 'AGENT_2' | 'AGENT_3' | 'AGENT_4' | 'AGENT_5';
  agent_version: string;
  execution_id: string;
  timestamp: string;
  input_reference_ids: string[];
  output_type: 'PROPOSED_ACTION' | 'DRAFT_REPORT' | 'ALERT' | 'TRIAGE_ASSESSMENT';
  status: 'COMPLETED' | 'FAILED';
  confidence: number;
  evidence_references: string[];
  recommendation: T;
  requires_human_approval: boolean;
  warnings: string[];
  errors: string[];
  duration_ms?: number;
}

export interface ReportVersion extends BaseRecord {
  title: string;
  reporting_frequency: 'Monthly' | 'Quarterly' | 'Biannual' | 'Annual' | 'Final' | 'Outcome Summary' | 'Donor Briefing';
  reporting_period: string;
  status: 'DRAFT_REPORT' | 'MEAL_VALIDATED' | 'FINAL_REPORT';
  sections: Array<{
    heading: string;
    narrative: string;
    citations: Array<{
      label: string;
      indicator_code: string;
      flag?: 'OK' | 'DATA NOT VERIFIED' | 'DENOMINATOR REQUIRED' | 'RECONCILIATION REQUIRED' | 'FIELD VERIFICATION REQUIRED';
    }>;
  }>;
  audit_warnings: string[];
  created_by_agent: boolean;
  validated_by?: string;
  approved_by?: string;
}

export interface NotificationItem {
  id: string;
  category:
    | 'Pending approvals'
    | 'Household follow-up'
    | 'Missed home visits'
    | 'Low SRI progress'
    | 'Loan repayment reminders'
    | 'Data quality alerts'
    | 'Financial variance alerts'
    | 'Protection escalations'
    | 'Reporting deadlines';
  message: string;
  timestamp: string;
  read: boolean;
  route: string;
  allowed_roles: UserRole[];
  severity: 'Info' | 'Warning' | 'Urgent';
}
