// ---------------------------------------------------------------------------
// Deterministic Fixed-Precision Finance, Cumulative Tranche Guard,
// Indicator Engine, and Anti-Retaliation CBCM Helpers (Parts XXI–XXVII)
// ---------------------------------------------------------------------------

/** Convert decimal ETB/EUR amount to exact integer minor units (santim/cents). */
export function toMinorUnits(amount: number): bigint {
  if (!Number.isFinite(amount)) {
    throw new Error('Amount must be a finite number.');
  }
  return BigInt(Math.round(amount * 100));
}

export function fromMinorUnits(minor: bigint): string {
  const neg = minor < 0n;
  const abs = neg ? -minor : minor;
  const whole = abs / 100n;
  const frac = abs % 100n;
  return `${neg ? '-' : ''}${whole.toString()}.${frac.toString().padStart(2, '0')}`;
}

export interface LoanTermConfig {
  version: string;
  loan_grant_etb: number;
  idp_repayment_pct: number; // 25% => ETB 3,750 on 15,000
  host_repayment_pct: number; // 50% => ETB 7,500 on 15,000
  status: 'CONFIGURED_PROVISIONAL' | 'APPROVED';
}

export const DEFAULT_LOAN_TERMS: LoanTermConfig = {
  version: 'POL-2026-C2-v1',
  loan_grant_etb: 15000,
  idp_repayment_pct: 25,
  host_repayment_pct: 50,
  status: 'CONFIGURED_PROVISIONAL',
};

/**
 * Acceptance Scenario §49.1:
 * Fixed-precision integer calculation of loan-grant repayment due.
 * IDP (25% of ETB 15,000) = ETB 3,750.00; Host (50% of ETB 15,000) = ETB 7,500.00.
 */
export function calculateLoanDue(
  displacementStatus: 'IDP' | 'HOST_COMMUNITY' | 'OCP_REFUGEE',
  config: LoanTermConfig = DEFAULT_LOAN_TERMS
): {
  loan_grant_etb: string;
  repayment_pct: number;
  amount_due_etb: string;
  amount_due_minor: string;
  policy_version: string;
} {
  const pct = displacementStatus === 'HOST_COMMUNITY' ? config.host_repayment_pct : config.idp_repayment_pct;
  const principalMinor = toMinorUnits(config.loan_grant_etb);
  const dueMinor = (principalMinor * BigInt(Math.round(pct * 100))) / 10000n;
  return {
    loan_grant_etb: fromMinorUnits(principalMinor),
    repayment_pct: pct,
    amount_due_etb: fromMinorUnits(dueMinor),
    amount_due_minor: dueMinor.toString(),
    policy_version: config.version,
  };
}

/**
 * Reconciliation §36 verification helper:
 * Compute expected cumulative loan due for Phase 1 cohort (351 IDP + 199 Host).
 */
export function calculateExpectedCohortLoanDue(idpCount: number, hostCount: number, config: LoanTermConfig = DEFAULT_LOAN_TERMS) {
  const idpDueMinor = BigInt(calculateLoanDue('IDP', config).amount_due_minor) * BigInt(idpCount);
  const hostDueMinor = BigInt(calculateLoanDue('HOST_COMMUNITY', config).amount_due_minor) * BigInt(hostCount);
  const totalMinor = idpDueMinor + hostDueMinor;
  return {
    idp_total_etb: fromMinorUnits(idpDueMinor),
    host_total_etb: fromMinorUnits(hostDueMinor),
    combined_total_etb: fromMinorUnits(totalMinor),
  };
}

export type TrancheType = 'INITIAL_15K' | 'TOPUP_20K' | 'NEW_COHORT_25K' | 'NEW_COHORT_15K_LOAN';

export interface TrancheRecord {
  id: string;
  member_ref: string;
  cohort: 'EXISTING_FIRST_200' | 'EXISTING_REMAINING_350' | 'NEW_COHORT_750';
  tranche_type: TrancheType;
  amount_etb: number;
  status: 'PAID_HISTORICAL' | 'PLANNED' | 'APPROVED' | 'CONFIRMED';
  idempotency_key: string;
  event_date: string;
  entry_date: string;
  is_back_entered: boolean;
  source_ref: string;
  created_by: string;
}

/**
 * Acceptance Scenario §49.2 & §35.1:
 * Block duplicate tranche payments for the same member + tranche_type OR duplicate idempotency key.
 */
export function evaluateTrancheEligibility(
  existing: TrancheRecord[],
  candidate: { member_ref: string; tranche_type: TrancheType; idempotency_key: string }
): { allowed: boolean; reason: string; conflicting_id?: string } {
  const dupKey = existing.find((r) => r.idempotency_key === candidate.idempotency_key);
  if (dupKey) {
    return {
      allowed: false,
      reason: `Duplicate idempotency key rejected (${dupKey.id}). Safe retry prevented double payment.`,
      conflicting_id: dupKey.id,
    };
  }
  const normalizedRef = candidate.member_ref.trim().toUpperCase();
  const prior = existing.find(
    (r) =>
      r.member_ref.trim().toUpperCase() === normalizedRef &&
      r.tranche_type === candidate.tranche_type &&
      (r.status === 'PAID_HISTORICAL' || r.status === 'APPROVED' || r.status === 'CONFIRMED')
  );
  if (prior) {
    return {
      allowed: false,
      reason: `Blocked: member ${normalizedRef} already received ${candidate.tranche_type} (ETB ${prior.amount_etb.toLocaleString()}) on ${prior.event_date} [${prior.id}].`,
      conflicting_id: prior.id,
    };
  }
  return { allowed: true, reason: 'Eligible — no prior payment recorded for this tranche.' };
}

/**
 * §42 Deterministic Indicator Engine:
 * Always computes ratio from SUMMED numerators / denominators (never averaging percentages).
 * Zero denominator or missing baseline returns status="NOT_CALCULABLE" with reason.
 */
export function calculateIndicatorRatio(input: {
  indicator_code: string;
  version: string;
  rows: Array<{ numerator: number; denominator: number }>;
  expected_records: number;
  baseline_available: boolean;
}): {
  indicator_code: string;
  version: string;
  status: 'CALCULATED' | 'NOT_CALCULABLE';
  value_pct: number | null;
  summed_numerator: number;
  summed_denominator: number;
  coverage_pct: number | null;
  reason?: string;
} {
  const sumNum = input.rows.reduce((acc, r) => acc + (Number.isFinite(r.numerator) ? r.numerator : 0), 0);
  const sumDen = input.rows.reduce((acc, r) => acc + (Number.isFinite(r.denominator) ? r.denominator : 0), 0);
  const coveragePct =
    input.expected_records > 0 ? Number(((input.rows.length / input.expected_records) * 100).toFixed(1)) : null;

  if (!input.baseline_available) {
    return {
      indicator_code: input.indicator_code,
      version: input.version,
      status: 'NOT_CALCULABLE',
      value_pct: null,
      summed_numerator: sumNum,
      summed_denominator: sumDen,
      coverage_pct: coveragePct,
      reason: 'Baseline pending — cannot calculate change until approved baseline is loaded.',
    };
  }

  if (sumDen <= 0) {
    return {
      indicator_code: input.indicator_code,
      version: input.version,
      status: 'NOT_CALCULABLE',
      value_pct: null,
      summed_numerator: sumNum,
      summed_denominator: sumDen,
      coverage_pct: coveragePct,
      reason: 'Zero denominator — ratio is not calculable.',
    };
  }

  return {
    indicator_code: input.indicator_code,
    version: input.version,
    status: 'CALCULATED',
    value_pct: Number(((sumNum / sumDen) * 100).toFixed(2)),
    summed_numerator: sumNum,
    summed_denominator: sumDen,
    coverage_pct: coveragePct,
  };
}

/**
 * §49.7 Anti-retaliation CBCM filter:
 * A complaint involving a staff member can NEVER be viewed by or routed to that staff member.
 */
export interface CBCMComplaintRecord {
  id: string;
  reference_no: string;
  component: 'COMPONENT_1' | 'COMPONENT_2';
  channel: 'Suggestion Box' | 'Hotline' | 'Email' | 'Community Focal Person' | 'Anonymous Portal';
  anonymous: boolean;
  category: 'Programme Feedback' | 'Service Delay' | 'Staff Conduct / Misconduct' | 'Financial / Distribution' | 'Safeguarding / PSEA';
  summary_redacted: string;
  about_staff_user_id: string | null;
  about_staff_label: string | null;
  assigned_officer_id: string | null;
  assigned_officer_name: string | null;
  status: 'RECEIVED' | 'ACKNOWLEDGED' | 'ASSIGNED' | 'INVESTIGATING' | 'RESPONDED' | 'CLOSED' | 'ESCALATED';
  sla_due_date: string;
  event_date: string;
  entry_date: string;
  is_back_entered: boolean;
  created_by_user_id: string | null;
  response_note: string | null;
  created_at: string;
  updated_at: string;
}

export function filterComplaintsForViewer(
  complaints: CBCMComplaintRecord[],
  viewer: { user_id: string; role: string }
): CBCMComplaintRecord[] {
  return complaints.filter((c) => {
    // Hard anti-retaliation rule: NEVER expose a complaint to the staff member named inside it
    if (c.about_staff_user_id && c.about_staff_user_id === viewer.user_id) {
      return false;
    }
    // Safeguarding / PSEA complaints restricted to PROTECTION_OFFICER or SYSTEM_ADMIN (audit-logged)
    if (
      c.category === 'Safeguarding / PSEA' &&
      viewer.role !== 'PROTECTION_OFFICER' &&
      viewer.role !== 'SYSTEM_ADMIN'
    ) {
      return false;
    }
    return true;
  });
}
