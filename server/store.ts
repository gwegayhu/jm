import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { UserRole, UserScope } from './rbac.ts';
import { decryptVaultPayload, encryptVaultPayload, hashPassword } from './security.ts';
import type { CBCMComplaintRecord, TrancheRecord } from './domain.ts';

export interface StoredUser {
  id: string;
  username: string;
  email: string;
  phone: string;
  full_name: string;
  password_hash: string;
  role: UserRole;
  scope: UserScope;
  active: boolean;
  mfa_enabled: boolean;
  must_change_password: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface AuditChainEntry {
  id: string;
  timestamp: string;
  user_id: string;
  user_name: string;
  user_role: string;
  action: string;
  record_id: string;
  record_type: string;
  previous_value: string;
  new_value: string;
  reason: string;
  restricted_masked?: boolean;
  prev_hash: string;
  entry_hash: string;
}

export interface VaultCaseRecord {
  id: string;
  case_ref: string;
  component: 'COMPONENT_1' | 'COMPONENT_2';
  date_received: string;
  channel: string;
  anonymous: boolean;
  category: 'Standard Feedback' | 'Malnutrition / Health' | 'MHPSS Distress' | 'Urgent GBV / PSEA / Child Protection';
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

export interface CoreStoreData {
  schema_version: number;
  users: StoredUser[];
  admin_claimed: boolean;
  policy_state: {
    eligibility_weights_status: 'PROVISIONAL' | 'APPROVED';
    eligibility_weights_version: string;
    loan_policy_status: 'PENDING_POLICY_VERIFICATION' | 'APPROVED';
    loan_policy_version: string;
    updated_by: string;
    updated_at: string;
  };
  reconciliation_resolutions: Record<string, {
    status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
    approved_final_value: string | null;
    explanation: string;
    resolved_by: string;
    resolved_at: string;
  }>;
  agent_runs: Array<{
    execution_id: string;
    agent_id: string;
    agent_version: string;
    prompt_version: string;
    model: string;
    user_id: string;
    user_role: string;
    timestamp: string;
    status: 'COMPLETED' | 'FAILED';
    duration_ms?: number;
    requires_human_approval: boolean;
    restricted_masked?: boolean;
  }>;
  cbcm_complaints: CBCMComplaintRecord[];
  tranche_ledger: TrancheRecord[];
}

const SYNTHETIC_TRANCHE_SEED: TrancheRecord[] = [
  {
    id: 'TRN-HIST-001',
    member_ref: 'WEEG-DB-001',
    cohort: 'EXISTING_FIRST_200',
    tranche_type: 'INITIAL_15K',
    amount_etb: 15000,
    status: 'PAID_HISTORICAL',
    idempotency_key: 'SEED-TRN-001-15K',
    event_date: '2025-03-14',
    entry_date: '2026-12-26',
    is_back_entered: true,
    source_ref: 'Phase 1 JeCCDO Historical Register (§35.1)',
    created_by: 'System Seed (Synthetic)',
  },
  {
    id: 'TRN-HIST-002',
    member_ref: 'WEEG-DB-001',
    cohort: 'EXISTING_FIRST_200',
    tranche_type: 'TOPUP_20K',
    amount_etb: 20000,
    status: 'PAID_HISTORICAL',
    idempotency_key: 'SEED-TRN-001-20K',
    event_date: '2025-11-20',
    entry_date: '2026-12-26',
    is_back_entered: true,
    source_ref: 'Phase 1 JeCCDO Historical Register (§35.1)',
    created_by: 'System Seed (Synthetic)',
  },
  {
    id: 'TRN-HIST-003',
    member_ref: 'WEEG-DB-002',
    cohort: 'EXISTING_REMAINING_350',
    tranche_type: 'INITIAL_15K',
    amount_etb: 15000,
    status: 'PAID_HISTORICAL',
    idempotency_key: 'SEED-TRN-002-15K',
    event_date: '2025-04-02',
    entry_date: '2026-12-26',
    is_back_entered: true,
    source_ref: 'Phase 1 JeCCDO Historical Register (§35.1)',
    created_by: 'System Seed (Synthetic)',
  },
  {
    id: 'TRN-PLAN-004',
    member_ref: 'WEEG-DB-002',
    cohort: 'EXISTING_REMAINING_350',
    tranche_type: 'TOPUP_20K',
    amount_etb: 20000,
    status: 'PLANNED',
    idempotency_key: 'SEED-TRN-002-20K-PLANNED',
    event_date: '2026-10-01',
    entry_date: '2026-12-26',
    is_back_entered: false,
    source_ref: 'Phase 2 Plan — Confirm w/ JeCCDO before disbursement',
    created_by: 'System Seed (Synthetic)',
  },
];

export const DATA_DIR = path.resolve(process.cwd(), 'data');
const CORE_FILE = path.join(DATA_DIR, 'core_store.json');
const VAULT_FILE = path.join(DATA_DIR, 'vault_store.enc');
const AUDIT_FILE = path.join(DATA_DIR, 'audit_log.jsonl');

const SYNTHETIC_VAULT_SEED: VaultCaseRecord[] = [
  {
    id: 'PROT-0001',
    case_ref: 'VAULT-2026-001',
    component: 'COMPONENT_1',
    date_received: '2026-11-28',
    channel: 'Free Hotline',
    anonymous: true,
    category: 'MHPSS Distress',
    severity: 'Elevated',
    consent_verified: true,
    consent_documented_at: '2026-11-29T10:15:00Z',
    assigned_officer: 'Meron Assefa (Protection Officer)',
    follow_up_status: 'Proposed Referral',
    restricted_summary_redacted: 'Anonymous caller reported sustained stress symptoms affecting household care. [SYNTHETIC VAULT DEMO RECORD]',
    referral_facility: 'Menelik II Hospital',
    agent_triage_notes: 'Routed for MHPSS assessment review with human Protection Officer.',
    created_at: '2026-11-28T09:00:00Z',
    updated_at: '2026-11-29T10:15:00Z',
  },
  {
    id: 'PROT-0002',
    case_ref: 'VAULT-2026-002',
    component: 'COMPONENT_2',
    date_received: '2026-12-04',
    channel: 'Anonymous Suggestion Box',
    anonymous: true,
    category: 'Standard Feedback',
    severity: 'Standard',
    consent_verified: false,
    consent_documented_at: null,
    assigned_officer: 'Hanna Solomon (Gender Officer)',
    follow_up_status: 'Open - Triage',
    restricted_summary_redacted: 'Request for improved lighting and scheduling transparency at community distribution point. [SYNTHETIC VAULT DEMO]',
    referral_facility: null,
    agent_triage_notes: 'Standard feedback; no external clinical referral required.',
    created_at: '2026-12-04T13:00:00Z',
    updated_at: '2026-12-04T13:00:00Z',
  },
  {
    id: 'PROT-0003',
    case_ref: 'VAULT-2026-003',
    component: 'COMPONENT_2',
    date_received: '2026-12-09',
    channel: 'Mentor Home Visit',
    anonymous: false,
    category: 'Urgent GBV / PSEA / Child Protection',
    severity: 'Urgent',
    consent_verified: false,
    consent_documented_at: null,
    assigned_officer: 'Hanna Solomon (Gender Officer)',
    follow_up_status: 'Active Case Management',
    restricted_summary_redacted: 'Flagged via restricted protocol without narrative in MEL database. Consent gate currently pending documentation. [SYNTHETIC DEMO]',
    referral_facility: null,
    agent_triage_notes: 'CONSENT HARD GATE ACTIVE — referral packet generation disabled until verified.',
    created_at: '2026-12-09T15:30:00Z',
    updated_at: '2026-12-09T15:30:00Z',
  },
  {
    id: 'PROT-0004',
    case_ref: 'VAULT-2026-004',
    component: 'COMPONENT_1',
    date_received: '2026-12-11',
    channel: 'Community Outreach Volunteer',
    anonymous: true,
    category: 'Malnutrition / Health',
    severity: 'Elevated',
    consent_verified: true,
    consent_documented_at: '2026-12-12T08:40:00Z',
    assigned_officer: 'Meron Assefa (Protection Officer)',
    follow_up_status: 'Referred',
    restricted_summary_redacted: 'Health screening request for young child nutrition follow-up. [SYNTHETIC VAULT DEMO]',
    referral_facility: 'Tirunesh Beijing Hospital',
    agent_triage_notes: 'Referred following documented consent and facility check.',
    created_at: '2026-12-11T11:00:00Z',
    updated_at: '2026-12-12T09:10:00Z',
  },
  {
    id: 'PROT-0005',
    case_ref: 'VAULT-2026-005',
    component: 'COMPONENT_1',
    date_received: '2026-12-14',
    channel: 'Complaints Email',
    anonymous: true,
    category: 'Standard Feedback',
    severity: 'Standard',
    consent_verified: false,
    consent_documented_at: null,
    assigned_officer: 'Meron Assefa (Protection Officer)',
    follow_up_status: 'Open - Triage',
    restricted_summary_redacted: 'Inquiry about training stipend disbursement timeline. [SYNTHETIC VAULT DEMO]',
    referral_facility: null,
    agent_triage_notes: 'Standard feedback awaiting programme response.',
    created_at: '2026-12-14T16:00:00Z',
    updated_at: '2026-12-14T16:00:00Z',
  },
  {
    id: 'PROT-0006',
    case_ref: 'VAULT-2026-006',
    component: 'COMPONENT_2',
    date_received: '2026-12-16',
    channel: 'Community Outreach Activity',
    anonymous: true,
    category: 'MHPSS Distress',
    severity: 'Elevated',
    consent_verified: false,
    consent_documented_at: null,
    assigned_officer: 'Hanna Solomon (Gender Officer)',
    follow_up_status: 'Open - Triage',
    restricted_summary_redacted: 'Request for psychosocial support group information. Consent not yet obtained for external referral. [SYNTHETIC DEMO]',
    referral_facility: null,
    agent_triage_notes: 'Awaiting survivor consent before any referral action.',
    created_at: '2026-12-16T10:00:00Z',
    updated_at: '2026-12-16T10:00:00Z',
  },
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function atomicWrite(filePath: string, content: string) {
  ensureDataDir();
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, content, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function createDefaultCoreState(): CoreStoreData {
  return {
    schema_version: 1,
    users: [],
    admin_claimed: false,
    policy_state: {
      eligibility_weights_status: 'PROVISIONAL',
      eligibility_weights_version: 'v0.9-PROVISIONAL',
      loan_policy_status: 'PENDING_POLICY_VERIFICATION',
      loan_policy_version: 'POL-2026-DRAFT-01',
      updated_by: 'System Seed',
      updated_at: '2026-09-15T00:00:00Z',
    },
    reconciliation_resolutions: {},
    agent_runs: [],
    cbcm_complaints: [],
    tranche_ledger: [...SYNTHETIC_TRANCHE_SEED],
  };
}

let cachedCore: CoreStoreData | null = null;
let cachedVault: VaultCaseRecord[] | null = null;

function deriveUsernameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'user';
  return local.toLowerCase().replace(/[^a-z0-9._-]/g, '.').slice(0, 40) || 'user';
}

export function normalizeStoredUser(u: StoredUser): StoredUser {
  return {
    ...u,
    username: (u.username || deriveUsernameFromEmail(u.email)).toLowerCase(),
    phone: u.phone || '',
    must_change_password: Boolean(u.must_change_password),
  };
}

export function readCoreStore(): CoreStoreData {
  if (cachedCore) return cachedCore;
  ensureDataDir();
  if (!fs.existsSync(CORE_FILE)) {
    cachedCore = createDefaultCoreState();
    atomicWrite(CORE_FILE, JSON.stringify(cachedCore, null, 2));
    return cachedCore;
  }
  try {
    const raw = fs.readFileSync(CORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as CoreStoreData;
    parsed.users = (parsed.users ?? []).map(normalizeStoredUser);
    parsed.cbcm_complaints = parsed.cbcm_complaints ?? [];
    parsed.tranche_ledger = parsed.tranche_ledger?.length ? parsed.tranche_ledger : [...SYNTHETIC_TRANCHE_SEED];
    cachedCore = parsed;
    return cachedCore;
  } catch {
    cachedCore = createDefaultCoreState();
    return cachedCore;
  }
}

export function writeCoreStore(next: CoreStoreData): void {
  cachedCore = next;
  atomicWrite(CORE_FILE, JSON.stringify(next, null, 2));
}

export function claimInitialAdmin(input: {
  email: string;
  username?: string;
  phone?: string;
  full_name: string;
  password: string;
}): StoredUser {
  const core = readCoreStore();
  if (core.admin_claimed || core.users.length > 0) {
    throw new Error('Initial administrator account has already been claimed.');
  }
  const email = input.email.trim().toLowerCase();
  const username = (input.username?.trim() || deriveUsernameFromEmail(email)).toLowerCase();
  const user: StoredUser = {
    id: `USR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    username,
    email,
    phone: (input.phone ?? '').trim(),
    full_name: input.full_name.trim(),
    password_hash: hashPassword(input.password),
    role: 'SYSTEM_ADMIN',
    scope: { organisation: 'EOTC_DICAC', component: 'ALL', locations: [] },
    active: true,
    mfa_enabled: false,
    must_change_password: false,
    created_at: new Date().toISOString(),
    last_login_at: null,
  };
  core.users.push(user);
  core.admin_claimed = true;
  writeCoreStore(core);
  appendAuditEntry({
    user_id: user.id,
    user_name: user.full_name,
    user_role: user.role,
    action: 'ADMIN_BOOTSTRAP_CLAIMED',
    record_id: user.id,
    record_type: 'AUTH_USER',
    previous_value: 'UNCLAIMED',
    new_value: 'CLAIMED',
    reason: 'One-time first-run administrator account setup.',
  });
  return user;
}

export function resetCoreStoreCache(): void {
  cachedCore = null;
}

// ---------------------------------------------------------------------------
// Segregated Encrypted Protection Vault Store (AES-256-GCM)
// ---------------------------------------------------------------------------
export function readVaultCases(): VaultCaseRecord[] {
  if (cachedVault) return cachedVault;
  ensureDataDir();
  if (!fs.existsSync(VAULT_FILE)) {
    cachedVault = [...SYNTHETIC_VAULT_SEED];
    atomicWrite(VAULT_FILE, encryptVaultPayload(JSON.stringify(cachedVault)));
    return cachedVault;
  }
  try {
    const raw = fs.readFileSync(VAULT_FILE, 'utf8');
    const decrypted = decryptVaultPayload(raw);
    cachedVault = JSON.parse(decrypted) as VaultCaseRecord[];
    return cachedVault;
  } catch {
    // If ephemeral key rotated across dev restarts, re-initialize synthetic demo seed cleanly
    cachedVault = [...SYNTHETIC_VAULT_SEED];
    atomicWrite(VAULT_FILE, encryptVaultPayload(JSON.stringify(cachedVault)));
    return cachedVault;
  }
}

export function writeVaultCases(cases: VaultCaseRecord[]): void {
  cachedVault = cases;
  atomicWrite(VAULT_FILE, encryptVaultPayload(JSON.stringify(cases)));
}

export function getSmallCellVaultSummary(component: 'ALL' | 'COMPONENT_1' | 'COMPONENT_2' = 'ALL') {
  const all = readVaultCases();
  const scoped = component === 'ALL' ? all : all.filter((c) => c.component === component);
  const mask = (count: number) => ({
    display_value: count > 0 && count < 5 ? '< 5 (suppressed)' : String(count),
    suppressed: count > 0 && count < 5,
    bucket: count === 0 ? '0' : count < 5 ? '1-4' : '5+',
  });
  const categories = [
    'Urgent GBV / PSEA / Child Protection',
    'MHPSS Distress',
    'Malnutrition / Health',
    'Standard Feedback',
  ] as const;
  return {
    total_cases: mask(scoped.length),
    urgent_count: mask(scoped.filter((c) => c.category === 'Urgent GBV / PSEA / Child Protection').length),
    referred_count: mask(scoped.filter((c) => c.follow_up_status === 'Referred').length),
    consent_verified_count: mask(scoped.filter((c) => Boolean(c.consent_verified)).length),
    by_category: categories.map((category) => ({
      category,
      ...mask(scoped.filter((c) => c.category === category).length),
    })),
    note: 'Small-cell suppression (< 5) applied server-side. No case IDs or narratives exposed.',
  };
}

// ---------------------------------------------------------------------------
// Append-Only Tamper-Evident Audit Log (SHA-256 Hash Chain)
// ---------------------------------------------------------------------------
function hashEntry(entry: Omit<AuditChainEntry, 'entry_hash'>): string {
  return crypto.createHash('sha256').update(JSON.stringify(entry)).digest('hex');
}

export function readAuditLog(limit = 200): AuditChainEntry[] {
  ensureDataDir();
  if (!fs.existsSync(AUDIT_FILE)) return [];
  const raw = fs.readFileSync(AUDIT_FILE, 'utf8').trim();
  if (!raw) return [];
  const lines = raw.split('\n').filter(Boolean);
  const entries: AuditChainEntry[] = [];
  for (const line of lines) {
    try {
      entries.push(JSON.parse(line) as AuditChainEntry);
    } catch {
      // skip malformed line
    }
  }
  return entries.slice(-limit).reverse();
}

export function appendAuditEntry(
  input: Omit<AuditChainEntry, 'id' | 'timestamp' | 'prev_hash' | 'entry_hash'>
): AuditChainEntry {
  ensureDataDir();
  const existing = readAuditLog(1);
  const prevHash = existing[0]?.entry_hash ?? 'GENESIS';
  const base: Omit<AuditChainEntry, 'entry_hash'> = {
    ...input,
    id: `AUD-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    timestamp: new Date().toISOString(),
    prev_hash: prevHash,
  };
  const entry: AuditChainEntry = {
    ...base,
    entry_hash: hashEntry(base),
  };
  fs.appendFileSync(AUDIT_FILE, `${JSON.stringify(entry)}\n`, { encoding: 'utf8', mode: 0o600 });
  return entry;
}

export function verifyAuditChain(): { valid: boolean; count: number; broken_at?: string } {
  ensureDataDir();
  if (!fs.existsSync(AUDIT_FILE)) return { valid: true, count: 0 };
  const lines = fs.readFileSync(AUDIT_FILE, 'utf8').trim().split('\n').filter(Boolean);
  let prevHash = 'GENESIS';
  for (const line of lines) {
    const parsed = JSON.parse(line) as AuditChainEntry;
    const { entry_hash, ...rest } = parsed;
    if (rest.prev_hash !== prevHash || hashEntry(rest) !== entry_hash) {
      return { valid: false, count: lines.length, broken_at: parsed.id };
    }
    prevHash = entry_hash;
  }
  return { valid: true, count: lines.length };
}

export function buildCoreBackupExport() {
  const core = readCoreStore();
  // Explicitly strip password hashes AND exclude Vault plaintext from core backup
  const sanitized = {
    exported_at: new Date().toISOString(),
    schema_version: core.schema_version,
    data_residency_notice: 'Core snapshot only. Protection Vault encrypted separately. Do not store personal data outside approved Ethiopian hosting.',
    admin_claimed: core.admin_claimed,
    users: core.users.map(({ password_hash: _pw, ...u }) => u),
    policy_state: core.policy_state,
    reconciliation_resolutions: core.reconciliation_resolutions,
    agent_runs: core.agent_runs,
    audit_chain_verification: verifyAuditChain(),
  };
  const serialized = JSON.stringify(sanitized);
  const sha256 = crypto.createHash('sha256').update(serialized).digest('hex');
  return { sha256, snapshot: sanitized };
}

export function sanitizeUser(u: StoredUser) {
  const { password_hash: _pw, ...safe } = u;
  return safe;
}
