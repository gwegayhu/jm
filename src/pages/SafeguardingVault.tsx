import React, { useState } from 'react';
import { Lock, ShieldAlert, Bot, Loader2, AlertTriangle, CheckCircle2, FileWarning } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { SERVICE_DIRECTORY } from '../data/seedData';
import {
  AgentEnvelope,
  CBCMChannel,
  ConcreteComponentId,
  ProtectionCase,
  ProtectionCategory,
} from '../types/mignote';
import {
  JsonEnvelopeViewer,
  RestrictedAccessView,
  SectionCard,
  StatusLabel,
} from '../components/SharedUI';
import { ROLE_META, t } from '../i18n/translations';

interface ProtectionTriageRec {
  case_ref: string;
  classification: ProtectionCategory;
  severity: 'Standard' | 'Elevated' | 'Urgent';
  survivor_centred_guidance: string;
  suggested_service_categories: string[];
  consent_gate_status: string;
  proposed_action: string;
  requires_human_approval: boolean;
  confidence: number;
  pii_redactions_applied?: number;
}

export const SafeguardingVault: React.FC = () => {
  const {
    role,
    permissions,
    authFetch,
    language,
    protectionCases,
    vaultLoading,
    addProtectionCase,
    updateProtectionCase,
    recordAgentRun,
    notify,
  } = useMignote();

  const [component, setComponent] = useState<ConcreteComponentId>('COMPONENT_1');
  const [channel, setChannel] = useState<CBCMChannel>('Free Hotline');
  const [anonymous, setAnonymous] = useState(true);
  const [category, setCategory] = useState<ProtectionCategory>('MHPSS Distress');
  const [severity, setSeverity] = useState<ProtectionCase['severity']>('Standard');
  const [narrative, setNarrative] = useState('');
  const [consentVerified, setConsentVerified] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState(SERVICE_DIRECTORY[0].facility_name);
  const [referralPacket, setReferralPacket] = useState<string | null>(null);

  const [running, setRunning] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<AgentEnvelope<ProtectionTriageRec> | null>(null);

  const [redactPreview, setRedactPreview] = useState<string | null>(null);

  // Strict authorization boundary
  if (!permissions.canAccessVault) {
    return (
      <RestrictedAccessView
        title="Segregated Protection Vault — Access Denied"
        description="This module enforces a strict server-verified authorization boundary. Only authorized Protection / Gender Officers may access protection cases, CBCM narratives, consent records, or referral packets. General MEL, livelihood, CBO, admin, and donor roles receive only non-identifying aggregated statistics."
        currentRole={ROLE_META[role].short}
        requiredRole="Protection / Gender Officer"
      />
    );
  }

  const runPiiRedactionTest = async () => {
    if (!narrative.trim()) return;
    const res = await authFetch('/api/redact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: narrative }),
    });
    const data = await res.json();
    if (res.ok) {
      setRedactPreview(`${data.redacted} (${data.redactions_count} direct PII token(s) stripped)`);
    }
  };

  const runAgent4 = async () => {
    if (!narrative.trim()) {
      notify('Enter a synthetic intake description to run triage.', 'warning');
      return;
    }
    setRunning(true);
    setAgentError(null);
    setReferralPacket(null);
    try {
      const caseRef = `VAULT-2026-${String(protectionCases.length + 1).padStart(3, '0')}`;
      const res = await authFetch('/api/agents/protection-triage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          case_ref: caseRef,
          component,
          channel,
          narrative,
          consent_verified: consentVerified,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Protection Triage Agent failed.');
      setEnvelope(payload);
      recordAgentRun(payload);
      notify('Agent 4 triage complete (PII redacted before call).');
    } catch (err) {
      setAgentError((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const handleSaveCase = async () => {
    const saved = await addProtectionCase({
      component,
      channel,
      anonymous,
      category: envelope?.recommendation.classification ?? category,
      severity: envelope?.recommendation.severity ?? severity,
      consent_verified: consentVerified,
      restricted_summary_redacted: narrative.trim() || 'Anonymous intake logged without narrative.',
      referral_facility: consentVerified ? selectedFacility : null,
      agent_triage_notes: envelope?.recommendation.survivor_centred_guidance ?? null,
    });
    if (saved) {
      setNarrative('');
      setConsentVerified(false);
      setReferralPacket(null);
      setEnvelope(null);
      setRedactPreview(null);
    }
  };

  const handleGenerateReferralPacket = () => {
    if (!consentVerified) {
      notify('CONSENT HARD GATE: Survivor consent must be documented first.', 'error');
      return;
    }
    const packet = [
      'DRAFT EXTERNAL REFERRAL PACKET (REQUIRES PROTECTION OFFICER SIGN-OFF)',
      `Generated: ${new Date().toISOString()}`,
      `Target Facility: ${selectedFacility} (verify current service availability before dispatch)`,
      `Category: ${envelope?.recommendation.classification ?? category}`,
      'Consent Status: DOCUMENTED & VERIFIED',
      'Confidentiality Notice: Share strictly on a need-to-know basis via approved safeguarding channels.',
    ].join('\n');
    setReferralPacket(packet);
    notify('Draft referral packet prepared. Authorized human review required prior to transmission.', 'warning');
  };

  return (
    <div className="space-y-5">
      {/* Prominent Segregated Vault Banner */}
      <div className="p-4 rounded-[12px] bg-[#1F2737] text-white border border-[#F87171]/60/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[10px] bg-[#C81E1E] flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-[12px] font-mono tracking-wide text-[#FCA5A5] font-semibold">
              {t(language, 'vaultBanner')}
            </div>
            <div className="text-[12px] text-[#CBD8E6] mt-0.5">
              Exclusive authorization boundary — synthetic demonstration cases only. Never enter real survivor identities.
            </div>
          </div>
        </div>
        <StatusLabel variant="crimson" icon="alert">Confidential Vault</StatusLabel>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* CBCM Confidential Intake + Consent Hard Gate */}
        <SectionCard
          title="Confidential CBCM Intake & Agent 4 Triage"
          subtitle="Anonymous intake permitted. Automated PII redaction runs server-side before triage."
          className="xl:col-span-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
            <div>
              <label className="block font-medium mb-1">Component</label>
              <select
                value={component}
                onChange={(e) => setComponent(e.target.value as ConcreteComponentId)}
                className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
              >
                <option value="COMPONENT_1">Component 1 — Addis Ababa</option>
                <option value="COMPONENT_2">Component 2 — Debre Birhan</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Intake Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as CBCMChannel)}
                className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
              >
                <option>Free Hotline</option>
                <option>Anonymous Suggestion Box</option>
                <option>Complaints Email</option>
                <option>Mentor Home Visit</option>
                <option>Community Outreach Volunteer</option>
                <option>Community Outreach Activity</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Broad Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProtectionCategory)}
                className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
              >
                <option>Standard Feedback</option>
                <option>Malnutrition / Health</option>
                <option>MHPSS Distress</option>
                <option>Urgent GBV / PSEA / Child Protection</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as ProtectionCase['severity'])}
                className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
              >
                <option>Standard</option>
                <option>Elevated</option>
                <option>Urgent</option>
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-[12.5px] mt-3">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
            Anonymous complainant (identity not required)
          </label>

          <div className="mt-3">
            <label className="block text-[12px] font-medium mb-1">
              Synthetic Intake Summary (auto-redacted prior to Agent 4 call)
            </label>
            <textarea
              rows={3}
              value={narrative}
              onChange={(e) => setNarrative(e.target.value)}
              placeholder="Example: Anonymous caller reported sustained distress. (Do not enter real names, phones, or IDs.)"
              className="w-full px-3 py-2 text-[12.5px] border border-[#232B3B] rounded-[10px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              <button
                type="button"
                onClick={runPiiRedactionTest}
                className="px-3 py-1.5 text-[12px] font-medium rounded-[7px] border border-[#232B3B] bg-[#11151E] hover:bg-[#161B26]"
              >
                Preview PII Redaction
              </button>
              <button
                type="button"
                onClick={runAgent4}
                disabled={running}
                className="px-3.5 py-1.5 text-[12px] font-medium rounded-[7px] bg-[#059669] text-white hover:bg-[#047857] inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                Run Agent 4 Triage
              </button>
            </div>
            {redactPreview && (
              <div className="mt-2 p-2.5 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[11.5px] font-mono text-[#A5B4C9]">
                {redactPreview}
              </div>
            )}
          </div>

          {agentError && (
            <div className="mt-3 p-3 rounded-[10px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#F5C451] text-[12px] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{agentError}</span>
            </div>
          )}

          {envelope && <JsonEnvelopeViewer envelope={envelope} />}

          {/* Consent Hard Gate */}
          <div className={`mt-5 p-4 rounded-[10px] border ${consentVerified ? 'bg-[#34D399]/12 border-[#34D399]/35' : 'bg-[#F87171]/12 border-[#F87171]/35'}`}>
            <div className="flex items-center gap-2 text-[12px] font-bold tracking-wide text-[#F8FAFC]">
              <ShieldAlert className={`w-4 h-4 ${consentVerified ? 'text-[#34D399]' : 'text-[#F87171]'}`} />
              <span>SURVIVOR CONSENT VERIFIED</span>
            </div>
            <label className="mt-2 flex items-start gap-2 text-[12.5px] text-[#A5B4C9] cursor-pointer">
              <input
                type="checkbox"
                checked={consentVerified}
                onChange={(e) => {
                  setConsentVerified(e.target.checked);
                  if (!e.target.checked) setReferralPacket(null);
                }}
                className="mt-0.5"
              />
              <span>Consent has been obtained and documented according to the approved protocol.</span>
            </label>

            <div className="mt-3 flex flex-wrap gap-2 items-center">
              <select
                value={selectedFacility}
                onChange={(e) => setSelectedFacility(e.target.value)}
                disabled={!consentVerified}
                className="h-9 px-2.5 text-[12px] border border-[#232B3B] rounded-[10px] bg-[#11151E] disabled:opacity-50 flex-1 min-w-[200px]"
              >
                {SERVICE_DIRECTORY.map((s) => (
                  <option key={s.id} value={s.facility_name}>
                    {s.facility_name} ({s.city})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!consentVerified}
                onClick={handleGenerateReferralPacket}
                className="h-9 px-3.5 text-[12px] font-medium rounded-[10px] bg-[#1F2737] text-white disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {consentVerified ? 'Generate Referral Packet' : 'Referral Disabled — Consent Required'}
              </button>
            </div>

            {referralPacket && (
              <pre className="mt-3 p-3 rounded-[10px] bg-[#11151E] border border-[#34D399]/35 text-[11px] font-mono whitespace-pre-wrap text-[#6EE7B7]">
                {referralPacket}
              </pre>
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveCase}
            className="mt-4 w-full py-2.5 rounded-[10px] bg-[#059669] text-white text-[13px] font-medium hover:bg-[#047857]"
          >
            Save Case inside Segregated Vault
          </button>
        </SectionCard>

        {/* Active Vault Case Register + Service Directory */}
        <div className="xl:col-span-6 space-y-5">
          <SectionCard title="Restricted Vault Case Register" subtitle={vaultLoading ? 'Decrypting authorized vault…' : `${protectionCases.length} pseudonymous synthetic cases (AES-256-GCM server vault)`}>
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {vaultLoading && (
                <div className="p-4 text-[12px] text-[#7C8DA6] text-center">Loading encrypted records…</div>
              )}
              {!vaultLoading && protectionCases.length === 0 && (
                <div className="p-4 text-[12px] text-[#7C8DA6] text-center">No records loaded from the encrypted vault.</div>
              )}
              {protectionCases.map((c) => (
                <div key={c.id} className="p-3.5 rounded-[10px] border border-[#232B3B] bg-[#161B26] text-[12px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#F8FAFC]">{c.case_ref}</span>
                    <StatusLabel
                      variant={
                        c.category === 'Urgent GBV / PSEA / Child Protection'
                          ? 'crimson'
                          : c.severity === 'Elevated'
                            ? 'amber'
                            : 'slate'
                      }
                      icon={c.severity === 'Urgent' ? 'alert' : 'none'}
                    >
                      {c.category}
                    </StatusLabel>
                  </div>
                  <div className="text-[11px] text-[#7C8DA6] mt-1">
                    {c.date_received} · {c.channel} · {c.anonymous ? 'Anonymous' : 'Pseudonymous'} · Status: <strong>{c.follow_up_status}</strong>
                  </div>
                  <p className="text-[#A5B4C9] mt-1.5">{c.restricted_summary_redacted}</p>
                  <div className="mt-2 pt-2 border-t border-[#232B3B] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px]">
                      Consent: {c.consent_verified ? (
                        <span className="text-[#34D399] font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                        <span className="text-[#F87171] font-semibold">Required (Blocked)</span>
                      )}
                    </span>
                    {!c.consent_verified && c.follow_up_status !== 'Closed' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateProtectionCase(
                            c.id,
                            { consent_verified: true, consent_documented_at: new Date().toISOString() },
                            'Consent documentation verified by Protection Officer.'
                          )
                        }
                        className="px-2.5 py-1 text-[11px] font-medium rounded border border-[#232B3B] bg-[#11151E] hover:bg-[#1B2231]"
                      >
                        Document Consent
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Referral Service Directory (Verification Required)"
            subtitle="Facilities must be verified against an active, current directory before dispatching any referral."
          >
            <div className="space-y-2.5 text-[12px]">
              {SERVICE_DIRECTORY.map((srv) => (
                <div key={srv.id} className="p-3 rounded-[10px] border border-[#232B3B] bg-[#161B26]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-[#F8FAFC]">{srv.facility_name} — {srv.city}</div>
                    <StatusLabel variant="amber" icon="warn">Verify Availability</StatusLabel>
                  </div>
                  <div className="text-[11px] text-[#A5B4C9] mt-1">{srv.services.join(' · ')}</div>
                  <div className="text-[11px] text-[#7C8DA6] mt-0.5 flex items-center gap-1">
                    <FileWarning className="w-3 h-3" />
                    Last check: {srv.last_verified} · {srv.contact_ref}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
};
