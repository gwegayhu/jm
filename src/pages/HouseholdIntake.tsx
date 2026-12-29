import React, { useMemo, useState } from 'react';
import { Bot, CheckCircle2, AlertTriangle, Loader2, ShieldAlert } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { ADDIS_SUBCITIES, DEBRE_BIRHAN_KEBELES } from '../data/seedData';
import {
  AgentEnvelope,
  ConcreteCohortId,
  ConcreteComponentId,
  DisplacementStatus,
  Household,
} from '../types/mignote';
import {
  JsonEnvelopeViewer,
  RestrictedAccessView,
  SectionCard,
  StatusLabel,
} from '../components/SharedUI';
import { ROLE_META } from '../i18n/translations';

interface EligibilityRec {
  assessment_id: string;
  household_id: string;
  component: ConcreteComponentId;
  score: number;
  criteria_breakdown: {
    vulnerability: number;
    economic_status: number;
    female_headed_inclusion: number;
    youth: number;
    disability: number;
    livelihood_readiness: number;
    community_validation: number;
  };
  duplicate_flag: boolean;
  conflict_sensitivity_note: string;
  recommended_action: string;
  requires_human_approval: boolean;
  evidence_references: string[];
  confidence: number;
  rationale: string;
}

export const HouseholdIntake: React.FC = () => {
  const {
    role,
    permissions,
    authFetch,
    households,
    eligibilityWeights,
    submitHouseholdDraft,
    recordAgentRun,
    notify,
  } = useMignote();

  const [step, setStep] = useState(1);
  const [component, setComponent] = useState<ConcreteComponentId>('COMPONENT_1');
  const [subcity, setSubcity] = useState('Nefas Silk');
  const [kebele, setKebele] = useState('Woreda 03');
  const [cohort, setCohort] = useState<ConcreteCohortId>('COHORT_2');
  const [regDate, setRegDate] = useState('2026-12-20');
  const [officer, setOfficer] = useState('Selamawit Bekele');

  const [referenceNo, setReferenceNo] = useState(`MGN-AA-${Math.floor(1100 + Math.random() * 800)}`);
  const [hhSize, setHhSize] = useState(5);
  const [headGender, setHeadGender] = useState<'Female' | 'Male'>('Female');
  const [ageGroup, setAgeGroup] = useState<Household['age_group']>('18-29');
  const [composition, setComposition] = useState('Single-parent + dependents');
  const [disabilityFlag, setDisabilityFlag] = useState(false);
  const [disabilityCount, setDisabilityCount] = useState(0);
  const [youthEligible, setYouthEligible] = useState(true);
  const [primaryLivelihood, setPrimaryLivelihood] = useState('Casual daily labor');
  const [housingSituation, setHousingSituation] =
    useState<Household['housing_situation']>('Rental - At Risk');

  const [displacement, setDisplacement] = useState<DisplacementStatus>('OCP_REFUGEE');

  const [faydaStatus, setFaydaStatus] =
    useState<Household['fayda_verification_status']>('Pending');
  const [idDoc, setIdDoc] = useState('RRS / UNHCR Card (status only — no ID number stored)');
  const [communityVerified, setCommunityVerified] = useState(true);
  const [consentCollected, setConsentCollected] = useState(true);

  const [runningAgent, setRunningAgent] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentEnvelope, setAgentEnvelope] = useState<AgentEnvelope<EligibilityRec> | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Automatic local duplicate screening (never auto-rejects!)
  const duplicateCandidates = useMemo(() => {
    return households
      .filter(
        (h) =>
          h.reference_no.toLowerCase() === referenceNo.trim().toLowerCase() ||
          (h.component === component &&
            h.subcity === subcity &&
            h.household_size === hhSize &&
            h.head_gender === headGender &&
            h.displacement_status === displacement &&
            h.cohort === cohort)
      )
      .slice(0, 3)
      .map((h) => h.reference_no);
  }, [households, referenceNo, component, subcity, hhSize, headGender, displacement, cohort]);

  if (!permissions.canSubmitHouseholds) {
    return (
      <RestrictedAccessView
        title="Household Intake Restricted"
        description="Identifiable intake forms are restricted to authorized Livelihood Officers, Mentors, and MEAL Officers."
        currentRole={ROLE_META[role].short}
        requiredRole="Livelihood Officer, Mentor, or MEAL Officer"
      />
    );
  }

  const subcityOptions = component === 'COMPONENT_1' ? ADDIS_SUBCITIES : DEBRE_BIRHAN_KEBELES;

  const handleComponentChange = (next: ConcreteComponentId) => {
    setComponent(next);
    setSubcity(next === 'COMPONENT_1' ? ADDIS_SUBCITIES[0] : DEBRE_BIRHAN_KEBELES[0]);
    setDisplacement(next === 'COMPONENT_1' ? 'OCP_REFUGEE' : 'IDP');
    setReferenceNo(`MGN-${next === 'COMPONENT_1' ? 'AA' : 'DB'}-${Math.floor(1100 + Math.random() * 800)}`);
  };

  const runEligibilityAgent = async () => {
    setRunningAgent(true);
    setAgentError(null);
    setSubmitted(false);
    try {
      const compHH = households.filter((h) => h.component === component);
      const dispCount = compHH.filter((h) =>
        component === 'COMPONENT_1' ? h.displacement_status === 'OCP_REFUGEE' : h.displacement_status === 'IDP'
      ).length;
      const hostCount = compHH.length - dispCount;
      const pctDisp = compHH.length ? Math.round((dispCount / compHH.length) * 100) : 0;

      const res = await authFetch('/api/agents/eligibility', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          household_id: referenceNo,
          component,
          cohort,
          subcity,
          household_size: Number(hhSize),
          head_gender: headGender,
          age_group: ageGroup,
          disability_flag: disabilityFlag,
          disability_count: disabilityFlag ? Math.max(1, Number(disabilityCount)) : 0,
          youth_eligible: youthEligible,
          primary_livelihood: primaryLivelihood,
          housing_situation: housingSituation,
          displacement_status: displacement,
          fayda_verification_status: faydaStatus,
          community_verified: communityVerified,
          duplicate_candidates: duplicateCandidates,
          weights: {
            vulnerability: eligibilityWeights.vulnerability,
            economic_status: eligibilityWeights.economic_status,
            female_headed_inclusion: eligibilityWeights.female_headed_inclusion,
            youth: eligibilityWeights.youth,
            disability: eligibilityWeights.disability,
            livelihood_readiness: eligibilityWeights.livelihood_readiness,
            community_validation: eligibilityWeights.community_validation,
          },
          current_ratios_summary: `Current sample: ${pctDisp}% displaced (${dispCount}) / ${100 - pctDisp}% host (${hostCount}). Target 60/40.`,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || 'Agent 1 returned an error.');
      }
      setAgentEnvelope(payload);
      recordAgentRun(payload);
      notify('Agent 1 assessment completed. Review JSON and submit for human approval.');
    } catch (err) {
      setAgentError((err as Error).message);
    } finally {
      setRunningAgent(false);
    }
  };

  const handleQueueForApproval = () => {
    if (!consentCollected) {
      notify('Consent to data collection must be checked before submitting.', 'error');
      return;
    }
    const newId = `HH-${String(households.length + 1).padStart(4, '0')}`;
    const draftHH: Household = {
      id: newId,
      reference_no: referenceNo.trim(),
      component,
      cohort,
      subcity,
      kebele,
      household_size: Number(hhSize),
      head_gender: headGender,
      age_group: ageGroup,
      composition,
      disability_flag: disabilityFlag,
      disability_count: disabilityFlag ? Math.max(1, Number(disabilityCount)) : 0,
      youth_eligible: youthEligible,
      primary_livelihood: primaryLivelihood,
      housing_situation: housingSituation,
      displacement_status: displacement,
      fayda_verification_status: faydaStatus,
      id_documentation: idDoc,
      community_verified: communityVerified,
      consent_collected: consentCollected,
      registration_date: regDate,
      assigned_officer: officer,
      assigned_mentor_id: component === 'COMPONENT_1' ? 'MNT-01' : 'MNT-05',
      assigned_mentor_name: officer,
      enrollment_status: 'PROPOSED_ENROLLMENT',
      eligibility_score: agentEnvelope?.recommendation.score ?? null,
      duplicate_flag: agentEnvelope?.recommendation.duplicate_flag ?? duplicateCandidates.length > 0,
      sri_score: null,
      risk_tag: 'Requires Follow-up',
      last_home_visit: null,
      next_home_visit: null,
      savings_etb: 0,
      pathway: 'UNASSIGNED',
      business_sector: 'Pending roadmap',
      grant_status: 'NOT_SUBMITTED',
      grant_amount_etb: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: officer,
      updated_by: officer,
      verification_status: 'PROVISIONAL',
      source_ref: agentEnvelope?.recommendation.assessment_id ?? `INTAKE-${newId}`,
      record_status: 'PENDING_APPROVAL',
    };

    submitHouseholdDraft(
      draftHH,
      agentEnvelope?.recommendation.score,
      draftHH.duplicate_flag,
      agentEnvelope?.recommendation.rationale
    );
    setSubmitted(true);
  };

  const breakdown = agentEnvelope?.recommendation.criteria_breakdown;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
            Household Intake and Eligibility Assessment
          </h1>
          <p className="text-[13px] text-[#7C8DA6] mt-1">
            Multi-step registration with transparent weighted triage (Agent 1) and mandatory human approval gate.
          </p>
        </div>
        <StatusLabel variant="amber" icon="warn">
          Weights {eligibilityWeights.version} ({eligibilityWeights.status})
        </StatusLabel>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {[
          { num: 1, label: 'Location & Cohort' },
          { num: 2, label: 'Household Profile' },
          { num: 3, label: 'Displacement Status' },
          { num: 4, label: 'Verification & Consent' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`px-4 py-2.5 rounded-[10px] border text-left transition-colors ${
              step === s.num
                ? 'bg-[#059669] text-white border-[#34D399]/60'
                : 'bg-[#11151E] text-[#A5B4C9] border-[#232B3B] hover:bg-[#161B26]'
            }`}
          >
            <div className="text-[10.5px] font-mono opacity-80">Step {s.num}</div>
            <div className="text-[13px] font-semibold truncate">{s.label}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Form Area */}
        <SectionCard
          title={`Step ${step}: ${
            step === 1
              ? 'Location & Cohort'
              : step === 2
                ? 'Household Profile'
                : step === 3
                  ? 'Displacement Status'
                  : 'Verification & Data Collection Consent'
          }`}
          subtitle="Never store a Fayda ID number in ordinary demo records — capture verification status only."
          className="xl:col-span-7"
        >
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Component</label>
                <select
                  value={component}
                  onChange={(e) => handleComponentChange(e.target.value as ConcreteComponentId)}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  <option value="COMPONENT_1">Component 1 — Addis Ababa / EOTC-DICAC</option>
                  <option value="COMPONENT_2">Component 2 — Debre Birhan / JeCCDO</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">
                  {component === 'COMPONENT_1' ? 'Sub-city' : 'Kebele / Area'}
                </label>
                <select
                  value={subcity}
                  onChange={(e) => setSubcity(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  {subcityOptions.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Kebele / Woreda</label>
                <input
                  value={kebele}
                  onChange={(e) => setKebele(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Cohort</label>
                <select
                  value={cohort}
                  onChange={(e) => setCohort(e.target.value as ConcreteCohortId)}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  <option value="COHORT_2">Cohort 2 (2026–2028)</option>
                  <option value="COHORT_3">Cohort 3 (2027–2029)</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Registration Date</label>
                <input
                  type="date"
                  value={regDate}
                  onChange={(e) => setRegDate(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Assigned Registration Officer</label>
                <input
                  value={officer}
                  onChange={(e) => setOfficer(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px]"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Household Reference No.</label>
                <input
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] font-mono border border-[#232B3B] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Household Size</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={hhSize}
                  onChange={(e) => setHhSize(Number(e.target.value))}
                  className="w-full h-9 px-3 text-[13px] font-mono border border-[#232B3B] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Household Head Gender</label>
                <select
                  value={headGender}
                  onChange={(e) => setHeadGender(e.target.value as 'Female' | 'Male')}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Age Group</label>
                <select
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value as Household['age_group'])}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  <option value="18-29">18–29 (Youth)</option>
                  <option value="30-45">30–45</option>
                  <option value="46-59">46–59</option>
                  <option value="60+">60+</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Primary Livelihood Status</label>
                <input
                  value={primaryLivelihood}
                  onChange={(e) => setPrimaryLivelihood(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Housing Situation</label>
                <select
                  value={housingSituation}
                  onChange={(e) => setHousingSituation(e.target.value as Household['housing_situation'])}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  <option value="Rental - At Risk">Rental - At Risk</option>
                  <option value="Temporary Shelter">Temporary Shelter</option>
                  <option value="Rental - Stable">Rental - Stable</option>
                  <option value="Permanent">Permanent</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Household Composition</label>
                <input
                  value={composition}
                  onChange={(e) => setComposition(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px]"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={disabilityFlag}
                    onChange={(e) => setDisabilityFlag(e.target.checked)}
                    className="rounded border-[#323E56]"
                  />
                  Disability inclusion flag
                </label>
                {disabilityFlag && (
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={disabilityCount || 1}
                    onChange={(e) => setDisabilityCount(Number(e.target.value))}
                    className="w-16 h-8 px-2 text-[12px] font-mono border border-[#232B3B] rounded-[8px]"
                  />
                )}
              </div>
              <div className="flex items-center">
                <label className="inline-flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={youthEligible}
                    onChange={(e) => setYouthEligible(e.target.checked)}
                    className="rounded border-[#323E56]"
                  />
                  Youth participation eligible (18–29)
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'OCP_REFUGEE', label: 'Out-of-Camp Refugee', note: 'C1 target: 60%' },
                  { id: 'IDP', label: 'Internally Displaced Person', note: 'C2 target: 60%' },
                  { id: 'HOST_COMMUNITY', label: 'Host Community', note: 'Target: 40% share' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDisplacement(opt.id as DisplacementStatus)}
                    className={`p-4 rounded-[10px] border text-left transition-colors ${
                      displacement === opt.id
                        ? 'border-[#34D399]/60 bg-[#34D399]/12'
                        : 'border-[#232B3B] bg-[#11151E] hover:bg-[#161B26]'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#F8FAFC]">{opt.label}</div>
                    <div className="text-[11px] text-[#7C8DA6] mt-1">{opt.note}</div>
                  </button>
                ))}
              </div>
              <div className="p-3.5 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[12px] text-[#A5B4C9] leading-relaxed">
                <strong>Inclusion safeguards:</strong> Component 1 tracks 60% OCP refugee / 40% host community, female-headed inclusion (60% host / 25% refugee references), and ≥85% youth participation. Inclusion targets are monitored for equity and are never used as automatic exclusion rules.
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">
                    Fayda Verification Status (status only)
                  </label>
                  <select
                    value={faydaStatus}
                    onChange={(e) => setFaydaStatus(e.target.value as Household['fayda_verification_status'])}
                    className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                  >
                    <option value="Verified">Verified</option>
                    <option value="Pending">Pending</option>
                    <option value="Not Available">Not Available</option>
                    <option value="Declined">Declined</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#F8FAFC] mb-1">Identity Documentation Note</label>
                  <input
                    value={idDoc}
                    onChange={(e) => setIdDoc(e.target.value)}
                    className="w-full h-9 px-3 text-[13px] border border-[#232B3B] rounded-[10px]"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-[10px] border border-[#232B3B] bg-[#161B26] space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#F8FAFC]">Automated Duplicate Screening</span>
                  {duplicateCandidates.length > 0 ? (
                    <StatusLabel variant="amber" icon="warn">
                      POSSIBLE_DUPLICATE ({duplicateCandidates.length})
                    </StatusLabel>
                  ) : (
                    <StatusLabel variant="green" icon="check">No Match Found</StatusLabel>
                  )}
                </div>
                {duplicateCandidates.length > 0 && (
                  <p className="text-[12px] text-[#F5C451]">
                    Potential similarity with: <strong className="font-mono">{duplicateCandidates.join(', ')}</strong>. Never auto-rejected — requires human review.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={communityVerified}
                    onChange={(e) => setCommunityVerified(e.target.checked)}
                    className="rounded border-[#323E56]"
                  />
                  Community / CBO validation documented
                </label>
                <label className="flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={consentCollected}
                    onChange={(e) => setConsentCollected(e.target.checked)}
                    className="rounded border-[#323E56]"
                  />
                  Informed consent for programme data collection obtained
                </label>
              </div>
            </div>
          )}

          {/* Step Footer Actions */}
          <div className="mt-6 pt-4 border-t border-[#232B3B] flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="px-3.5 py-2 text-[12.5px] font-medium rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[#F8FAFC] disabled:opacity-40"
              >
                Previous
              </button>
              {step < 4 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(4, s + 1))}
                  className="px-4 py-2 text-[12.5px] font-medium rounded-[10px] bg-[#1F2737] text-white hover:bg-[#1E293B]"
                >
                  Next Step
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={runEligibilityAgent}
              disabled={runningAgent}
              className="px-4 py-2 text-[12.5px] font-medium rounded-[10px] bg-[#059669] text-white hover:bg-[#047857] inline-flex items-center gap-2 disabled:opacity-60"
            >
              {runningAgent ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
              Run Eligibility Assessment
            </button>
          </div>
        </SectionCard>

        {/* Agent 1 Structured Assessment Panel */}
        <SectionCard
          title="Agent 1 — Eligibility & Conflict-Sensitivity Triage"
          subtitle="Structured JSON assessment via Gemini API. No agent can change enrollment status without human approval."
          className="xl:col-span-5"
        >
          {agentError && (
            <div className="p-3.5 rounded-[10px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#F5C451] text-[12.5px] flex items-start gap-2 mb-4">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Live Agent Call Failed</div>
                <div className="mt-0.5">{agentError}</div>
              </div>
            </div>
          )}

          {!agentEnvelope ? (
            <div className="py-8 px-4 text-center border border-dashed border-[#323E56] rounded-[10px] bg-[#161B26]">
              <Bot className="w-7 h-7 text-[#7C8DA6] mx-auto mb-2" />
              <p className="text-[13px] font-medium text-[#F8FAFC]">Ready for Triage Assessment</p>
              <p className="text-[12px] text-[#7C8DA6] mt-1">
                Complete household details and click <strong>Run Eligibility Assessment</strong> to invoke Agent 1 on the server.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#232B3B]">
                <div>
                  <div className="text-[11px] font-mono text-[#7C8DA6]">{agentEnvelope.recommendation.assessment_id}</div>
                  <div className="text-[28px] font-bold font-mono tabular-nums text-[#F8FAFC]">
                    {agentEnvelope.recommendation.score}<span className="text-[14px] text-[#7C8DA6]">/100</span>
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <StatusLabel
                    variant={agentEnvelope.recommendation.duplicate_flag ? 'amber' : 'green'}
                    icon={agentEnvelope.recommendation.duplicate_flag ? 'warn' : 'check'}
                  >
                    {agentEnvelope.recommendation.recommended_action}
                  </StatusLabel>
                  <div className="text-[11px] text-[#7C8DA6]">
                    Duplicate flag: {agentEnvelope.recommendation.duplicate_flag ? 'Yes (Hold for review)' : 'No'}
                  </div>
                </div>
              </div>

              {breakdown && (
                <div className="space-y-2 text-[12px]">
                  {[
                    { k: 'Vulnerability', v: breakdown.vulnerability, max: eligibilityWeights.vulnerability },
                    { k: 'Economic status', v: breakdown.economic_status, max: eligibilityWeights.economic_status },
                    { k: 'Female-headed inclusion', v: breakdown.female_headed_inclusion, max: eligibilityWeights.female_headed_inclusion },
                    { k: 'Youth potential', v: breakdown.youth, max: eligibilityWeights.youth },
                    { k: 'Disability inclusion', v: breakdown.disability, max: eligibilityWeights.disability },
                    { k: 'Livelihood readiness', v: breakdown.livelihood_readiness, max: eligibilityWeights.livelihood_readiness },
                    { k: 'Community validation', v: breakdown.community_validation, max: eligibilityWeights.community_validation },
                  ].map((row) => (
                    <div key={row.k}>
                      <div className="flex justify-between text-[#A5B4C9] mb-0.5">
                        <span>{row.k}</span>
                        <span className="font-mono tabular-nums">{row.v} / {row.max}</span>
                      </div>
                      <div className="h-1.5 bg-[#1A2130] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#059669]"
                          style={{ width: `${row.max > 0 ? Math.min(100, (row.v / row.max) * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-3 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[12px] text-[#A5B4C9]">
                <div className="font-semibold text-[#F8FAFC] mb-1">Conflict-Sensitivity Note</div>
                {agentEnvelope.recommendation.conflict_sensitivity_note}
              </div>

              <JsonEnvelopeViewer envelope={agentEnvelope} />
            </div>
          )}

          {/* Human Approval Gate */}
          <div className="mt-5 pt-4 border-t border-[#232B3B]">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#F8FAFC] mb-2">
              <ShieldAlert className="w-4 h-4 text-[#FBBF24]" />
              <span>Human Approval Gate</span>
            </div>
            <p className="text-[11.5px] text-[#7C8DA6] mb-3">
              Submitting creates a <strong>PROPOSED_ENROLLMENT</strong> (or <strong>FIELD_VERIFICATION_REQUIRED</strong> if flagged duplicate) record and routes it to the Approval Queue. It is never marked ENROLLED automatically.
            </p>
            {submitted ? (
              <div className="flex items-center gap-2 text-[12.5px] text-[#6EE7B7] bg-[#34D399]/16 border border-[#34D399]/35 px-3 py-2 rounded-[10px]">
                <CheckCircle2 className="w-4 h-4" />
                Queued in Approval Centre awaiting authorized decision.
              </div>
            ) : (
              <button
                type="button"
                onClick={handleQueueForApproval}
                className="w-full py-2.5 text-[13px] font-medium rounded-[10px] bg-[#1F2737] text-white hover:bg-[#1E293B]"
              >
                Submit Proposal to Approval Queue
              </button>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
