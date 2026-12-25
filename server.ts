import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Shared Gemini client (server-side only; User-Agent header per platform guidance)
const geminiModel = 'gemini-helium';
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Helper: Server-side PII Redaction for Protection & Safeguarding
function redactPII(input: string): { redacted: string; redactions_count: number } {
  let count = 0;
  let text = input || '';

  const patterns: Array<[RegExp, string]> = [
    [/\b(?:\+251|0)?9\d{8}\b/g, '[PHONE_REDACTED]'],
    [/\b(?:\+251|0)?7\d{8}\b/g, '[PHONE_REDACTED]'],
    [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL_REDACTED]'],
    [/\bFIN-\d{6,16}\b/gi, '[ID_REDACTED]'],
    [/\bHH-\d{3,6}\b/gi, '[HH_REF_REDACTED]'],
    [/\b(?:kebele|woreda|house\s*no\.?)\s*\d{1,5}[a-z]?\b/gi, '[ADDRESS_REDACTED]'],
    [/\b(?:Mr\.|Mrs\.|Ms\.|W\/ro|W\/t|Ato)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/g, '[NAME_REDACTED]'],
  ];

  for (const [regex, replacement] of patterns) {
    text = text.replace(regex, () => {
      count += 1;
      return replacement;
    });
  }
  return { redacted: text, redactions_count: count };
}

// Role helper from header (Demo Role Preview boundary — production requires verified JWT/Firebase Auth claims)
const VALID_ROLES = [
  'DIRECTOR_DONOR',
  'MEAL_OFFICER',
  'LIVELIHOOD_MENTOR',
  'PROTECTION_OFFICER',
  'CBO_COMMITTEE',
] as const;

type DemoRole = (typeof VALID_ROLES)[number];

function getCallerRole(req: express.Request): DemoRole {
  const raw = String(req.headers['x-mignote-role'] || 'DIRECTOR_DONOR').trim();
  return (VALID_ROLES as readonly string[]).includes(raw) ? (raw as DemoRole) : 'DIRECTOR_DONOR';
}

// Helper to parse and validate Gemini JSON interaction
async function callAgentJson<T>(
  systemInstruction: string,
  userPayload: string,
  jsonSchema: Record<string, unknown>,
  zodSchema: z.ZodType<T>
): Promise<{ data: T; duration_ms: number }> {
  const ai = getAiClient();
  if (!ai) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to run live AI agents.'
    );
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  const start = Date.now();
  const interaction = await ai.interactions.create({
    model: geminiModel,
    system_instruction: systemInstruction,
    input: userPayload,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: jsonSchema,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Model returned an empty response.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Agent output failed JSON parsing and was rejected.');
  }

  const validated = zodSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(`Agent JSON failed schema validation: ${validated.error.issues[0]?.message ?? 'invalid structure'}`);
  }

  return { data: validated.data, duration_ms: Date.now() - start };
}

function makeExecId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mode: 'DEMO_MODE',
    ai_configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

// PII Redaction utility endpoint
app.post('/api/redact', (req, res) => {
  const bodySchema = z.object({ text: z.string().max(10000) });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input text.' });
  }
  return res.json(redactPII(parsed.data.text));
});

// Small-cell suppression endpoint for aggregated protection stats
app.post('/api/vault/aggregate', (req, res) => {
  const schema = z.object({
    counts: z.array(z.object({ label: z.string(), count: z.number().int().min(0) })),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid counts payload.' });
  }
  const suppressed = parsed.data.counts.map((item) => ({
    label: item.label,
    display_value: item.count > 0 && item.count < 5 ? '< 5 (suppressed)' : String(item.count),
    suppressed: item.count > 0 && item.count < 5,
  }));
  return res.json({ aggregated: suppressed, note: 'Small-cell suppression applied for counts 1–4.' });
});

// ---------------------------------------------------------------------------
// AGENT 1 — Eligibility & Conflict-Sensitivity Triage Agent
// ---------------------------------------------------------------------------
const EligibilityRequestSchema = z.object({
  household_id: z.string().min(1).max(60),
  component: z.enum(['COMPONENT_1', 'COMPONENT_2']),
  cohort: z.string().max(40),
  subcity: z.string().max(60),
  household_size: z.number().int().min(1).max(20),
  head_gender: z.enum(['Female', 'Male']),
  age_group: z.string().max(20),
  disability_flag: z.boolean(),
  disability_count: z.number().int().min(0).max(15),
  youth_eligible: z.boolean(),
  primary_livelihood: z.string().max(120),
  housing_situation: z.string().max(80),
  displacement_status: z.enum(['OCP_REFUGEE', 'IDP', 'HOST_COMMUNITY']),
  fayda_verification_status: z.string().max(40),
  community_verified: z.boolean(),
  duplicate_candidates: z.array(z.string()).max(20),
  weights: z.object({
    vulnerability: z.number().min(0).max(100),
    economic_status: z.number().min(0).max(100),
    female_headed_inclusion: z.number().min(0).max(100),
    youth: z.number().min(0).max(100),
    disability: z.number().min(0).max(100),
    livelihood_readiness: z.number().min(0).max(100),
    community_validation: z.number().min(0).max(100),
  }),
  current_ratios_summary: z.string().max(400),
});

const EligibilityOutputZod = z.object({
  assessment_id: z.string(),
  household_id: z.string(),
  component: z.enum(['COMPONENT_1', 'COMPONENT_2']),
  score: z.number().min(0).max(100),
  criteria_breakdown: z.object({
    vulnerability: z.number(),
    economic_status: z.number(),
    female_headed_inclusion: z.number(),
    youth: z.number(),
    disability: z.number(),
    livelihood_readiness: z.number(),
    community_validation: z.number(),
  }),
  duplicate_flag: z.boolean(),
  conflict_sensitivity_note: z.string(),
  recommended_action: z.enum([
    'PROPOSED_ENROLLMENT',
    'POSSIBLE_DUPLICATE',
    'FIELD_VERIFICATION_REQUIRED',
    'HOLD_FOR_REVIEW',
  ]),
  requires_human_approval: z.boolean(),
  evidence_references: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  rationale: z.string(),
});

app.post('/api/agents/eligibility', async (req, res) => {
  const parsed = EligibilityRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid eligibility input.', details: parsed.error.issues });
  }
  const input = parsed.data;
  const hasDuplicates = input.duplicate_candidates.length > 0;

  const jsonSchema = {
    type: 'object',
    properties: {
      assessment_id: { type: 'string' },
      household_id: { type: 'string' },
      component: { type: 'string', enum: ['COMPONENT_1', 'COMPONENT_2'] },
      score: { type: 'number' },
      criteria_breakdown: {
        type: 'object',
        properties: {
          vulnerability: { type: 'number' },
          economic_status: { type: 'number' },
          female_headed_inclusion: { type: 'number' },
          youth: { type: 'number' },
          disability: { type: 'number' },
          livelihood_readiness: { type: 'number' },
          community_validation: { type: 'number' },
        },
        required: [
          'vulnerability',
          'economic_status',
          'female_headed_inclusion',
          'youth',
          'disability',
          'livelihood_readiness',
          'community_validation',
        ],
      },
      duplicate_flag: { type: 'boolean' },
      conflict_sensitivity_note: { type: 'string' },
      recommended_action: {
        type: 'string',
        enum: ['PROPOSED_ENROLLMENT', 'POSSIBLE_DUPLICATE', 'FIELD_VERIFICATION_REQUIRED', 'HOLD_FOR_REVIEW'],
      },
      requires_human_approval: { type: 'boolean' },
      evidence_references: { type: 'array', items: { type: 'string' } },
      confidence: { type: 'number' },
      rationale: { type: 'string' },
    },
    required: [
      'assessment_id',
      'household_id',
      'component',
      'score',
      'criteria_breakdown',
      'duplicate_flag',
      'conflict_sensitivity_note',
      'recommended_action',
      'requires_human_approval',
      'evidence_references',
      'confidence',
      'rationale',
    ],
  };

  try {
    const { data, duration_ms } = await callAgentJson(
      `You are Agent 1: Eligibility & Conflict-Sensitivity Triage Agent for the Mignote Project in Ethiopia.
Score strictly using the provided provisional weights (sum 100). Never treat disability or demographic inclusion targets as automatic exclusions.
NEVER auto-reject a household for a fuzzy duplicate match: if duplicate_candidates is non-empty, set duplicate_flag=true and recommended_action="POSSIBLE_DUPLICATE".
Always set requires_human_approval=true. Never output enrolled status—only PROPOSED_ENROLLMENT, POSSIBLE_DUPLICATE, FIELD_VERIFICATION_REQUIRED, or HOLD_FOR_REVIEW.
Check Component 1 targeting ratios (60% OCP refugee / 40% host community, female-headed inclusion, >=85% youth participation) and Component 2 ratios (60% IDP / 40% host).
Output valid JSON matching the schema.`,
      JSON.stringify(input),
      jsonSchema,
      EligibilityOutputZod
    );

    // Server-side hard safety rule: enforce human approval and duplicate flag
    const safeRec = {
      ...data,
      household_id: input.household_id,
      component: input.component,
      duplicate_flag: hasDuplicates ? true : data.duplicate_flag,
      recommended_action: hasDuplicates ? 'POSSIBLE_DUPLICATE' : data.recommended_action,
      requires_human_approval: true,
    };

    return res.json({
      agent_id: 'AGENT_1',
      agent_version: '1.0.0',
      execution_id: makeExecId('EXEC-A1'),
      timestamp: new Date().toISOString(),
      input_reference_ids: [input.household_id],
      output_type: 'PROPOSED_ACTION',
      status: 'COMPLETED',
      confidence: safeRec.confidence,
      evidence_references: safeRec.evidence_references,
      recommendation: safeRec,
      requires_human_approval: true,
      warnings: hasDuplicates
        ? ['Possible duplicate household detected; routed for mandatory human review (never auto-rejected).']
        : ['Scoring weights are provisional configuration pending programme management approval.'],
      errors: [],
      duration_ms,
    });
  } catch (err) {
    const e = err as Error & { statusCode?: number };
    return res.status(e.statusCode || 502).json({
      error: e.message || 'Eligibility Agent execution failed.',
      agent_id: 'AGENT_1',
    });
  }
});

// ---------------------------------------------------------------------------
// AGENT 2 — Livelihood Roadmap & Market Matching Agent
// ---------------------------------------------------------------------------
const LivelihoodRequestSchema = z.object({
  household_id: z.string().min(1).max(60),
  component: z.enum(['COMPONENT_1', 'COMPONENT_2']),
  subcity: z.string().max(60),
  displacement_status: z.string().max(40),
  head_gender: z.string().max(20),
  youth_eligible: z.boolean(),
  primary_livelihood: z.string().max(120),
  current_sri_score: z.number().nullable(),
  savings_etb: z.number().min(0),
  risk_tag: z.string().max(40),
  skills_notes: z.string().max(800),
  interests: z.string().max(400),
});

const LivelihoodOutputZod = z.object({
  roadmap_id: z.string(),
  household_id: z.string(),
  recommended_pathway: z.enum(['SELF_EMPLOYMENT', 'FORMAL_EMPLOYMENT']),
  sector: z.string(),
  skills_assessment: z.array(z.string()),
  market_assessment_reference: z.array(z.string()),
  confirmed_partner_opportunities: z.array(z.string()),
  hypothetical_market_options: z.array(z.string()),
  recommended_training: z.array(z.string()),
  business_plan_requirements: z.array(z.string()),
  grant_recommendation: z.object({
    amount: z.number().nullable(),
    currency: z.literal('ETB'),
    status: z.literal('PROPOSED_GRANT'),
  }),
  wage_subsidy_note: z.string(),
  proposed_actions: z.array(z.string()),
  risk_flags: z.array(z.string()),
  requires_human_review: z.boolean(),
  confidence: z.number().min(0).max(1),
});

app.post('/api/agents/livelihood', async (req, res) => {
  const parsed = LivelihoodRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid livelihood input.', details: parsed.error.issues });
  }
  const input = parsed.data;

  const jsonSchema = {
    type: 'object',
    properties: {
      roadmap_id: { type: 'string' },
      household_id: { type: 'string' },
      recommended_pathway: { type: 'string', enum: ['SELF_EMPLOYMENT', 'FORMAL_EMPLOYMENT'] },
      sector: { type: 'string' },
      skills_assessment: { type: 'array', items: { type: 'string' } },
      market_assessment_reference: { type: 'array', items: { type: 'string' } },
      confirmed_partner_opportunities: { type: 'array', items: { type: 'string' } },
      hypothetical_market_options: { type: 'array', items: { type: 'string' } },
      recommended_training: { type: 'array', items: { type: 'string' } },
      business_plan_requirements: { type: 'array', items: { type: 'string' } },
      grant_recommendation: {
        type: 'object',
        properties: {
          amount: { type: ['number', 'null'] },
          currency: { type: 'string', enum: ['ETB'] },
          status: { type: 'string', enum: ['PROPOSED_GRANT'] },
        },
        required: ['amount', 'currency', 'status'],
      },
      wage_subsidy_note: { type: 'string' },
      proposed_actions: { type: 'array', items: { type: 'string' } },
      risk_flags: { type: 'array', items: { type: 'string' } },
      requires_human_review: { type: 'boolean' },
      confidence: { type: 'number' },
    },
    required: [
      'roadmap_id',
      'household_id',
      'recommended_pathway',
      'sector',
      'skills_assessment',
      'market_assessment_reference',
      'confirmed_partner_opportunities',
      'hypothetical_market_options',
      'recommended_training',
      'business_plan_requirements',
      'grant_recommendation',
      'wage_subsidy_note',
      'proposed_actions',
      'risk_flags',
      'requires_human_review',
      'confidence',
    ],
  };

  try {
    const { data, duration_ms } = await callAgentJson(
      `You are Agent 2: Livelihood Roadmap & Market Matching Agent for the Mignote Project in Ethiopia.
Propose realistic livelihood pathways (urban agriculture, poultry, green jobs, renewable energy, dry waste management, small retail, food processing, services, or formal wage employment).
STRICT RULE: Distinguish confirmed partner opportunities (leave empty or list only explicitly confirmed framework notes—DO NOT invent active job vacancies or fake signed partnership agreements!) from hypothetical_market_options (e.g. potential linkages with INKOMOKO, TVET centres, local employers).
If referencing wage subsidy, describe it as a configurable rule (up to 100% of minimum wage for up to 3 months, contingent on policy verification & approval).
Never mark a grant as DISBURSED; always use "PROPOSED_GRANT" and requires_human_review=true.`,
      JSON.stringify(input),
      jsonSchema,
      LivelihoodOutputZod
    );

    return res.json({
      agent_id: 'AGENT_2',
      agent_version: '1.0.0',
      execution_id: makeExecId('EXEC-A2'),
      timestamp: new Date().toISOString(),
      input_reference_ids: [input.household_id],
      output_type: 'PROPOSED_ACTION',
      status: 'COMPLETED',
      confidence: data.confidence,
      evidence_references: data.market_assessment_reference,
      recommendation: { ...data, requires_human_review: true },
      requires_human_approval: true,
      warnings: ['Market options marked as hypothetical until verified by livelihood officers and partner MOUs.'],
      errors: [],
      duration_ms,
    });
  } catch (err) {
    const e = err as Error & { statusCode?: number };
    return res.status(e.statusCode || 502).json({
      error: e.message || 'Livelihood Agent execution failed.',
      agent_id: 'AGENT_2',
    });
  }
});

// ---------------------------------------------------------------------------
// AGENT 3 — Adaptive Finance & Inflation Watch Agent
// ---------------------------------------------------------------------------
const FinanceRequestSchema = z.object({
  component: z.enum(['ALL', 'COMPONENT_1', 'COMPONENT_2']),
  total_savings_etb: z.number().min(0),
  total_loans_etb: z.number().min(0),
  total_repaid_etb: z.number().min(0),
  budget_eur: z.number().min(0),
  expenditure_eur: z.number().min(0),
  inflation_assumption_pct: z.number().min(0).max(100),
  policy_verified: z.boolean(),
  group_summary: z.string().max(1500),
});

const FinanceOutputZod = z.object({
  alert_id: z.string(),
  alert_type: z.enum(['INFLATION_RISK', 'BUDGET_VARIANCE', 'REPAYMENT_ANOMALY', 'SUSTAINABILITY_WATCH']),
  component: z.enum(['ALL', 'COMPONENT_1', 'COMPONENT_2']),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  affected_budget_line: z.string(),
  observed_variance: z.number().nullable(),
  potential_impact: z.string(),
  recommended_actions: z.array(z.string()),
  reallocation_scenarios: z.array(z.string()),
  evidence_references: z.array(z.string()),
  requires_finance_approval: z.boolean(),
  confidence: z.number().min(0).max(1),
});

app.post('/api/agents/finance', async (req, res) => {
  const parsed = FinanceRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid finance analysis input.', details: parsed.error.issues });
  }
  const input = parsed.data;

  const jsonSchema = {
    type: 'object',
    properties: {
      alert_id: { type: 'string' },
      alert_type: { type: 'string', enum: ['INFLATION_RISK', 'BUDGET_VARIANCE', 'REPAYMENT_ANOMALY', 'SUSTAINABILITY_WATCH'] },
      component: { type: 'string', enum: ['ALL', 'COMPONENT_1', 'COMPONENT_2'] },
      severity: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
      affected_budget_line: { type: 'string' },
      observed_variance: { type: ['number', 'null'] },
      potential_impact: { type: 'string' },
      recommended_actions: { type: 'array', items: { type: 'string' } },
      reallocation_scenarios: { type: 'array', items: { type: 'string' } },
      evidence_references: { type: 'array', items: { type: 'string' } },
      requires_finance_approval: { type: 'boolean' },
      confidence: { type: 'number' },
    },
    required: [
      'alert_id',
      'alert_type',
      'component',
      'severity',
      'affected_budget_line',
      'observed_variance',
      'potential_impact',
      'recommended_actions',
      'reallocation_scenarios',
      'evidence_references',
      'requires_finance_approval',
      'confidence',
    ],
  };

  try {
    const { data, duration_ms } = await callAgentJson(
      `You are Agent 3: Adaptive Finance & Inflation Watch Agent for the Mignote Project.
Analyze savings, revolving loans, repayment rates, budget vs expenditure, and inflation erosion of startup capital.
Do not approve or execute transfers or reallocations—set requires_finance_approval=true.
If policy_verified is false, explicitly warn that differential repayment rules (IDP 25%, Host 50% of ETB 15,000) are PENDING POLICY VERIFICATION and must not be applied automatically to existing loans.
Cite only figures provided in the input.`,
      JSON.stringify(input),
      jsonSchema,
      FinanceOutputZod
    );

    return res.json({
      agent_id: 'AGENT_3',
      agent_version: '1.0.0',
      execution_id: makeExecId('EXEC-A3'),
      timestamp: new Date().toISOString(),
      input_reference_ids: [`FIN-${input.component}`],
      output_type: 'ALERT',
      status: 'COMPLETED',
      confidence: data.confidence,
      evidence_references: data.evidence_references,
      recommendation: { ...data, requires_finance_approval: true },
      requires_human_approval: true,
      warnings: input.policy_verified
        ? []
        : ['Differential repayment policy is PENDING POLICY VERIFICATION; scenarios are advisory only.'],
      errors: [],
      duration_ms,
    });
  } catch (err) {
    const e = err as Error & { statusCode?: number };
    return res.status(e.statusCode || 502).json({
      error: e.message || 'Finance Agent execution failed.',
      agent_id: 'AGENT_3',
    });
  }
});

// ---------------------------------------------------------------------------
// AGENT 4 — Protection, MHPSS & GBV Triage Agent (SEGREGATED VAULT)
// ---------------------------------------------------------------------------
const ProtectionRequestSchema = z.object({
  case_ref: z.string().min(1).max(60),
  component: z.enum(['COMPONENT_1', 'COMPONENT_2']),
  channel: z.string().max(80),
  narrative: z.string().min(3).max(2000),
  consent_verified: z.boolean(),
});

const ProtectionOutputZod = z.object({
  case_ref: z.string(),
  classification: z.enum([
    'Standard Feedback',
    'Malnutrition / Health',
    'MHPSS Distress',
    'Urgent GBV / PSEA / Child Protection',
  ]),
  severity: z.enum(['Standard', 'Elevated', 'Urgent']),
  survivor_centred_guidance: z.string(),
  suggested_service_categories: z.array(z.string()),
  consent_gate_status: z.enum(['CONSENT_VERIFIED_ELIGIBLE_FOR_HUMAN_REFERRAL', 'CONSENT_REQUIRED_BLOCKED']),
  proposed_action: z.enum(['HUMAN_PROTECTION_REVIEW', 'PROPOSED_REFERRAL_PACKET_PENDING_APPROVAL', 'STANDARD_CBCM_FOLLOWUP']),
  requires_human_approval: z.boolean(),
  confidence: z.number().min(0).max(1),
});

app.post('/api/agents/protection-triage', async (req, res) => {
  // Server-side Segregated Vault Authorization Boundary
  const role = getCallerRole(req);
  if (role !== 'PROTECTION_OFFICER') {
    return res.status(403).json({
      error: 'Access denied. The Segregated Protection Vault is restricted exclusively to authorized Protection / Gender Officers.',
    });
  }

  const parsed = ProtectionRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid protection triage input.', details: parsed.error.issues });
  }
  const input = parsed.data;

  // Automated PII redaction BEFORE sending anything to Gemini
  const { redacted, redactions_count } = redactPII(input.narrative);

  const jsonSchema = {
    type: 'object',
    properties: {
      case_ref: { type: 'string' },
      classification: {
        type: 'string',
        enum: [
          'Standard Feedback',
          'Malnutrition / Health',
          'MHPSS Distress',
          'Urgent GBV / PSEA / Child Protection',
        ],
      },
      severity: { type: 'string', enum: ['Standard', 'Elevated', 'Urgent'] },
      survivor_centred_guidance: { type: 'string' },
      suggested_service_categories: { type: 'array', items: { type: 'string' } },
      consent_gate_status: {
        type: 'string',
        enum: ['CONSENT_VERIFIED_ELIGIBLE_FOR_HUMAN_REFERRAL', 'CONSENT_REQUIRED_BLOCKED'],
      },
      proposed_action: {
        type: 'string',
        enum: ['HUMAN_PROTECTION_REVIEW', 'PROPOSED_REFERRAL_PACKET_PENDING_APPROVAL', 'STANDARD_CBCM_FOLLOWUP'],
      },
      requires_human_approval: { type: 'boolean' },
      confidence: { type: 'number' },
    },
    required: [
      'case_ref',
      'classification',
      'severity',
      'survivor_centred_guidance',
      'suggested_service_categories',
      'consent_gate_status',
      'proposed_action',
      'requires_human_approval',
      'confidence',
    ],
  };

  try {
    const { data, duration_ms } = await callAgentJson(
      `You are Agent 4: Protection, MHPSS & GBV Triage Agent operating inside a segregated vault.
Follow strict survivor-centred humanitarian principles.
NEVER diagnose a person, NEVER investigate an alleged perpetrator, NEVER assess credibility, NEVER contact providers or disclose confidential details, and NEVER bypass the survivor consent gate.
Do not promise confidentiality beyond system capabilities.
If consent_verified is false, consent_gate_status MUST be "CONSENT_REQUIRED_BLOCKED" and proposed_action MUST be "HUMAN_PROTECTION_REVIEW" (or "STANDARD_CBCM_FOLLOWUP" for standard feedback).`,
      JSON.stringify({
        case_ref: input.case_ref,
        component: input.component,
        channel: input.channel,
        redacted_narrative: redacted,
        consent_verified: input.consent_verified,
      }),
      jsonSchema,
      ProtectionOutputZod
    );

    // Server-side Consent Hard Gate enforcement
    const consentGateStatus = input.consent_verified
      ? 'CONSENT_VERIFIED_ELIGIBLE_FOR_HUMAN_REFERRAL'
      : 'CONSENT_REQUIRED_BLOCKED';
    const safeAction = !input.consent_verified && data.proposed_action === 'PROPOSED_REFERRAL_PACKET_PENDING_APPROVAL'
      ? 'HUMAN_PROTECTION_REVIEW'
      : data.proposed_action;

    return res.json({
      agent_id: 'AGENT_4',
      agent_version: '1.0.0',
      execution_id: makeExecId('EXEC-A4'),
      timestamp: new Date().toISOString(),
      input_reference_ids: [input.case_ref],
      output_type: 'TRIAGE_ASSESSMENT',
      status: 'COMPLETED',
      confidence: data.confidence,
      evidence_references: [input.case_ref],
      recommendation: {
        ...data,
        case_ref: input.case_ref,
        consent_gate_status: consentGateStatus,
        proposed_action: safeAction,
        requires_human_approval: true,
        pii_redactions_applied: redactions_count,
      },
      requires_human_approval: true,
      warnings: [
        `${redactions_count} direct PII pattern(s) redacted prior to triage.`,
        input.consent_verified
          ? 'Human Protection Officer verification still required before issuing referral packet.'
          : 'CONSENT HARD GATE ACTIVE: External referral packet generation is disabled.',
      ],
      errors: [],
      duration_ms,
    });
  } catch (err) {
    const e = err as Error & { statusCode?: number };
    return res.status(e.statusCode || 502).json({
      error: e.message || 'Protection Triage Agent execution failed.',
      agent_id: 'AGENT_4',
    });
  }
});

// ---------------------------------------------------------------------------
// AGENT 5 — MEL Auditor & Donor Report Writer (Citation-Locked)
// ---------------------------------------------------------------------------
const ReportRequestSchema = z.object({
  component: z.enum(['ALL', 'COMPONENT_1', 'COMPONENT_2']),
  reporting_frequency: z.string().max(40),
  reporting_period: z.string().max(60),
  indicators: z.array(
    z.object({
      code: z.string(),
      indicator: z.string(),
      baseline: z.string(),
      target: z.string(),
      historical_actual: z.string(),
      current_actual: z.string(),
      numerator: z.number().nullable(),
      denominator: z.number().nullable(),
      verification_status: z.string(),
      reconciliation_flag: z.string().optional(),
      data_source: z.string(),
    })
  ).min(1).max(30),
  aggregated_protection_note: z.string().max(300),
});

const ReportOutputZod = z.object({
  title: z.string(),
  executive_summary: z.string(),
  sections: z.array(
    z.object({
      heading: z.string(),
      narrative: z.string(),
      citations: z.array(
        z.object({
          label: z.string(),
          indicator_code: z.string(),
          flag: z.enum([
            'OK',
            'DATA NOT VERIFIED',
            'DENOMINATOR REQUIRED',
            'RECONCILIATION REQUIRED',
            'FIELD VERIFICATION REQUIRED',
          ]),
        })
      ),
    })
  ),
  audit_warnings: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});

app.post('/api/agents/mel-report', async (req, res) => {
  const parsed = ReportRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid MEL report request.', details: parsed.error.issues });
  }
  const input = parsed.data;

  const jsonSchema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      executive_summary: { type: 'string' },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            heading: { type: 'string' },
            narrative: { type: 'string' },
            citations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  indicator_code: { type: 'string' },
                  flag: {
                    type: 'string',
                    enum: [
                      'OK',
                      'DATA NOT VERIFIED',
                      'DENOMINATOR REQUIRED',
                      'RECONCILIATION REQUIRED',
                      'FIELD VERIFICATION REQUIRED',
                    ],
                  },
                },
                required: ['label', 'indicator_code', 'flag'],
              },
            },
          },
          required: ['heading', 'narrative', 'citations'],
        },
      },
      audit_warnings: { type: 'array', items: { type: 'string' } },
      confidence: { type: 'number' },
    },
    required: ['title', 'executive_summary', 'sections', 'audit_warnings', 'confidence'],
  };

  try {
    const { data, duration_ms } = await callAgentJson(
      `You are Agent 5: MEL Auditor & Donor Report Writer for the Embassy of the Kingdom of the Netherlands (Mignote Project).
STRICT CITATION LOCKING RULES:
1. NEVER invent, estimate, or extrapolate statistics not present in the input indicators.
2. NEVER mix Historical Actuals (2024–2026, €2.1M) with New Project Actuals (2026–2029, €2.9M). Label period explicitly.
3. For every numerical claim, attach a citation entry referencing the exact indicator_code from input.
4. Preserve audit flags honestly: if verification_status is unverified/demo -> flag "DATA NOT VERIFIED"; if denominator is null -> flag "DENOMINATOR REQUIRED"; if reconciliation_flag is RECONCILIATION_REQUIRED -> flag "RECONCILIATION REQUIRED"; if FIELD_VERIFICATION_REQUIRED -> flag "FIELD VERIFICATION REQUIRED".
5. Include only the provided non-identifying aggregated_protection_note—never request or fabricate individual protection details.
6. Output is strictly a DRAFT_REPORT requiring MEAL Officer validation and Programme Director approval.`,
      JSON.stringify(input),
      jsonSchema,
      ReportOutputZod
    );

    return res.json({
      agent_id: 'AGENT_5',
      agent_version: '1.0.0',
      execution_id: makeExecId('EXEC-A5'),
      timestamp: new Date().toISOString(),
      input_reference_ids: input.indicators.map((i) => i.code),
      output_type: 'DRAFT_REPORT',
      status: 'COMPLETED',
      confidence: data.confidence,
      evidence_references: input.indicators.map((i) => i.code),
      recommendation: data,
      requires_human_approval: true,
      warnings: data.audit_warnings,
      errors: [],
      duration_ms,
    });
  } catch (err) {
    const e = err as Error & { statusCode?: number };
    return res.status(e.statusCode || 502).json({
      error: e.message || 'MEL Auditor & Report Writer failed.',
      agent_id: 'AGENT_5',
    });
  }
});

// ---------------------------------------------------------------------------
// AI ONTOLOGY ASSISTANT — Grounded in Authorized Mignote AI Knowledge Graph
// ---------------------------------------------------------------------------
const OntologyQuerySchema = z.object({
  question: z.string().min(3).max(600),
  component: z.enum(['ALL', 'COMPONENT_1', 'COMPONENT_2']),
  temporal_phase: z.enum(['ALL', 'HISTORICAL', 'CURRENT', 'TARGET']),
  nodes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      module: z.string(),
      entityClass: z.string(),
      period: z.string(),
      verificationStatus: z.string(),
      sourceRef: z.string(),
      accessLevel: z.string(),
    })
  ).max(120),
  edges: z.array(
    z.object({
      source: z.string(),
      target: z.string(),
      type: z.string(),
      description: z.string(),
      verificationStatus: z.string(),
      accessLevel: z.string(),
    })
  ).max(180),
});

const OntologyAssistantOutputZod = z.object({
  answer: z.string(),
  relevant_entities: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      role_in_answer: z.string(),
    })
  ),
  relevant_relationships: z.array(
    z.object({
      source: z.string(),
      relation: z.string(),
      target: z.string(),
      evidence_note: z.string(),
    })
  ),
  source_references: z.array(z.string()),
  evidence_status: z.enum(['VERIFIED', 'HISTORICAL_REFERENCE', 'DEMO_DATA', 'PROPOSED', 'MIXED_CHECK_FLAGS']),
  reporting_period: z.string(),
  limitations: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});

app.post('/api/agents/ontology-assistant', async (req, res) => {
  const role = getCallerRole(req);
  const parsed = OntologyQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid ontology query payload.', details: parsed.error.issues });
  }
  const input = parsed.data;

  // Hard RBAC filter before passing graph context to Gemini
  const isProtection = role === 'PROTECTION_OFFICER';
  const safeNodes = input.nodes.filter((n) => {
    if (n.accessLevel === 'PROTECTED_VAULT' && !isProtection) return false;
    if (role === 'DIRECTOR_DONOR' && n.accessLevel === 'RESTRICTED_PERSONAL') return false;
    return true;
  });
  const safeNodeIds = new Set(safeNodes.map((n) => n.id));
  const safeEdges = input.edges.filter((e) => {
    if (!safeNodeIds.has(e.source) || !safeNodeIds.has(e.target)) return false;
    if (e.accessLevel === 'PROTECTED_VAULT' && !isProtection) return false;
    return true;
  });

  const jsonSchema = {
    type: 'object',
    properties: {
      answer: { type: 'string' },
      relevant_entities: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            label: { type: 'string' },
            role_in_answer: { type: 'string' },
          },
          required: ['id', 'label', 'role_in_answer'],
        },
      },
      relevant_relationships: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            source: { type: 'string' },
            relation: { type: 'string' },
            target: { type: 'string' },
            evidence_note: { type: 'string' },
          },
          required: ['source', 'relation', 'target', 'evidence_note'],
        },
      },
      source_references: { type: 'array', items: { type: 'string' } },
      evidence_status: {
        type: 'string',
        enum: ['VERIFIED', 'HISTORICAL_REFERENCE', 'DEMO_DATA', 'PROPOSED', 'MIXED_CHECK_FLAGS'],
      },
      reporting_period: { type: 'string' },
      limitations: { type: 'array', items: { type: 'string' } },
      confidence: { type: 'number' },
    },
    required: [
      'answer',
      'relevant_entities',
      'relevant_relationships',
      'source_references',
      'evidence_status',
      'reporting_period',
      'limitations',
      'confidence',
    ],
  };

  try {
    const { data, duration_ms } = await callAgentJson(
      `You are the Mignote AI Ontology Assistant grounded strictly in the provided knowledge graph snapshot.
RULES:
1. Answer ONLY from the entities, relationships, and sourceRefs provided in the input graph. Do NOT invent missing connections, GPS coordinates, or the 4 pending SRI domain names.
2. NEVER mix Historical Reference (Sep 2024 – Aug 2026, €2.1M) with New Programme (Sep 2026 – Aug 2029, €2.9M). Label reporting periods explicitly.
3. Distinguish logical contribution and observed association from causal proof—never claim a relationship proves causation unless independently established.
4. Clearly note when data is DEMO_DATA, PROPOSED, or UNVERIFIED (e.g., draft loan policy, provisional eligibility weights).
5. Return ONLY authorized entity IDs and labels present in the input snapshot. Never expose restricted protection case details.`,
      JSON.stringify({
        caller_role: role,
        component_filter: input.component,
        temporal_phase: input.temporal_phase,
        question: input.question,
        ontology_nodes: safeNodes,
        ontology_edges: safeEdges,
      }),
      jsonSchema,
      OntologyAssistantOutputZod
    );

    return res.json({
      agent_id: 'ONTOLOGY_ASSISTANT',
      execution_id: makeExecId('EXEC-KG'),
      timestamp: new Date().toISOString(),
      duration_ms,
      result: data,
    });
  } catch (err) {
    const e = err as Error & { statusCode?: number };
    return res.status(e.statusCode || 502).json({
      error: e.message || 'Ontology Assistant query failed.',
    });
  }
});

// Start Vite middleware in dev, static dist in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);

  if (!isProd) {
    // When running in middlewareMode with HMR disabled (e.g., behind a single-port HTTPS proxy),
    // Vite's default /@vite/client still attempts to open a WebSocket to port 24678.
    // Serve a minimal client module that preserves style injection and no-op HMR APIs with zero WebSocket errors.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const searchMatch = url.match(/\\?([^#]*)/);
  const hashMatch = url.match(/(#.*)/);
  const search = searchMatch ? searchMatch[1] : '';
  const hash = hashMatch ? hashMatch[1] : '';
  return pathname + '?' + queryToInject + (search ? '&' + search : '') + hash;
}
export class ErrorOverlay extends (globalThis.HTMLElement || class {}) {}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
`);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Mignote AI server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
