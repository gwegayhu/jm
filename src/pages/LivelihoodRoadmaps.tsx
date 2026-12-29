import React, { useMemo, useState } from 'react';
import { Bot, Loader2, Search, AlertTriangle } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { AgentEnvelope, LivelihoodRoadmap } from '../types/mignote';
import {
  JsonEnvelopeViewer,
  RestrictedAccessView,
  SectionCard,
  StatusLabel,
} from '../components/SharedUI';
import { formatETB, formatShortDate } from '../utils/exportUtils';
import { ROLE_META } from '../i18n/translations';
import { SRI_DOMAINS } from '../data/seedData';

type WorkspaceTab =
  | 'overview'
  | 'sri'
  | 'roadmap'
  | 'business'
  | 'training'
  | 'savings'
  | 'visits'
  | 'referrals';

interface Agent2Recommendation {
  roadmap_id: string;
  household_id: string;
  recommended_pathway: 'SELF_EMPLOYMENT' | 'FORMAL_EMPLOYMENT';
  sector: string;
  skills_assessment: string[];
  market_assessment_reference: string[];
  confirmed_partner_opportunities: string[];
  hypothetical_market_options: string[];
  recommended_training: string[];
  business_plan_requirements: string[];
  grant_recommendation: { amount: number | null; currency: 'ETB'; status: 'PROPOSED_GRANT' };
  wage_subsidy_note: string;
  proposed_actions: string[];
  risk_flags: string[];
  requires_human_review: boolean;
  confidence: number;
}

export const LivelihoodRoadmaps: React.FC = () => {
  const {
    role,
    permissions,
    authFetch,
    visibleHouseholds,
    roadmaps,
    sriAssessments,
    homeVisits,
    saveRoadmap,
    recordAgentRun,
    notify,
  } = useMignote();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(visibleHouseholds[0]?.id ?? 'HH-0001');
  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [skillsNotes, setSkillsNotes] = useState('Basic literacy and numeracy; active interest in urban micro-enterprise or cooperative retail.');
  const [interests, setInterests] = useState('Urban agriculture, poultry, or small retail.');
  const [running, setRunning] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<AgentEnvelope<Agent2Recommendation> | null>(null);

  const list = useMemo(() => {
    const q = search.toLowerCase();
    return visibleHouseholds.filter(
      (h) =>
        !q ||
        h.reference_no.toLowerCase().includes(q) ||
        h.subcity.toLowerCase().includes(q) ||
        h.business_sector.toLowerCase().includes(q)
    );
  }, [visibleHouseholds, search]);

  if (!permissions.canAccessPersonalRecords) {
    return (
      <RestrictedAccessView
        title="Household Livelihood Workspace Restricted"
        description="Individual household livelihood roadmaps are restricted to Livelihood Officers, Mentors, MEAL Officers, and Programme Leads."
        currentRole={ROLE_META[role].short}
        requiredRole="Livelihood Officer, Mentor, or MEAL Officer"
      />
    );
  }

  const hh = list.find((h) => h.id === selectedId) ?? list[0];
  const roadmap = hh ? roadmaps.find((r) => r.household_id === hh.id) : undefined;
  const sri = hh ? sriAssessments.find((s) => s.household_id === hh.id) : undefined;
  const visits = hh ? homeVisits.filter((v) => v.household_id === hh.id) : [];

  const runAgent2 = async () => {
    if (!hh) return;
    setRunning(true);
    setAgentError(null);
    try {
      const res = await authFetch('/api/agents/livelihood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          household_id: hh.id,
          component: hh.component,
          subcity: hh.subcity,
          displacement_status: hh.displacement_status,
          head_gender: hh.head_gender,
          youth_eligible: hh.youth_eligible,
          primary_livelihood: hh.primary_livelihood,
          current_sri_score: hh.sri_score,
          savings_etb: hh.savings_etb,
          risk_tag: hh.risk_tag,
          skills_notes: skillsNotes,
          interests,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Agent 2 execution failed.');
      setEnvelope(payload);
      recordAgentRun(payload);
      notify('Agent 2 pathway recommendation ready for human review.');
    } catch (err) {
      setAgentError((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const applyRecommendationAsDraft = () => {
    if (!hh || !envelope) return;
    const rec = envelope.recommendation;
    const nextRoadmap: LivelihoodRoadmap = {
      id: rec.roadmap_id || `LR-${hh.id}`,
      household_id: hh.id,
      household_ref: hh.reference_no,
      component: hh.component,
      cohort: hh.cohort,
      recommended_pathway: rec.recommended_pathway,
      sector: rec.sector,
      skills_assessment: rec.skills_assessment,
      market_assessment_reference: rec.market_assessment_reference,
      confirmed_partner_opportunities: rec.confirmed_partner_opportunities,
      hypothetical_market_options: rec.hypothetical_market_options,
      recommended_training: rec.recommended_training,
      business_plan_status: 'Drafting',
      grant_recommendation: {
        amount: rec.grant_recommendation.amount ?? (hh.component === 'COMPONENT_1' ? 18000 : 15000),
        currency: 'ETB',
        status: 'PROPOSED_GRANT',
      },
      wage_subsidy_eligible: rec.recommended_pathway === 'FORMAL_EMPLOYMENT',
      proposed_actions: rec.proposed_actions,
      risk_flags: rec.risk_flags,
      next_action: rec.proposed_actions[0] ?? 'Business plan review',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: 'Agent 2 (Proposal)',
      updated_by: ROLE_META[role].short,
      verification_status: 'PROVISIONAL',
      source_ref: envelope.execution_id,
      record_status: 'PROPOSED',
    };
    saveRoadmap(nextRoadmap);
  };

  const tabs: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'sri', label: 'SRI Assessment' },
    { id: 'roadmap', label: 'Livelihood Roadmap' },
    { id: 'business', label: 'Business Plan' },
    { id: 'training', label: 'Training & Employment' },
    { id: 'savings', label: 'Savings' },
    { id: 'visits', label: 'Home Visits' },
    { id: 'referrals', label: 'Support & Referrals' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
          Household Livelihood and Graduation Management
        </h1>
        <p className="text-[13px] text-[#7C8DA6] mt-1">
          Split-screen caseload workspace powered by Agent 2 (Livelihood Roadmap & Market Matching).
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Searchable Household List */}
        <SectionCard className="xl:col-span-4 p-0 overflow-hidden">
          <div className="p-3 border-b border-[#232B3B]">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7C8DA6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search households..."
                className="w-full h-9 pl-9 pr-3 text-[12.5px] bg-[#161B26] border border-[#232B3B] rounded-[10px]"
              />
            </div>
            <div className="text-[11px] text-[#7C8DA6] mt-2">
              {list.length} households · Target mentor caseload: 25–35 HH
            </div>
          </div>
          <div className="max-h-[600px] overflow-y-auto divide-y divide-[#1E2534]">
            {list.map((row) => {
              const active = hh?.id === row.id;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(row.id);
                    setEnvelope(null);
                    setAgentError(null);
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    active ? 'bg-[#34D399]/12' : 'hover:bg-[#161B26]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12.5px] font-semibold text-[#F8FAFC]">
                      {row.reference_no}
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        row.risk_tag === 'On Track'
                          ? 'text-[#34D399]'
                          : row.risk_tag === 'Stalled' || row.risk_tag === 'Inflation Risk'
                            ? 'text-[#FBBF24]'
                            : 'text-[#7C8DA6]'
                      }`}
                    >
                      {row.risk_tag}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#7C8DA6] mt-1">
                    <span>{row.subcity} · {row.assigned_mentor_name.split(' ')[0]}</span>
                    <span className="font-mono tabular-nums">SRI {row.sri_score ?? '—'}%</span>
                  </div>
                  <div className="text-[10.5px] text-[#94A3B8] mt-0.5">
                    Last visit: {formatShortDate(row.last_home_visit)}
                  </div>
                </button>
              );
            })}
          </div>
        </SectionCard>

        {/* RIGHT PANEL: Household Workspace */}
        <div className="xl:col-span-8 space-y-4">
          {!hh ? (
            <SectionCard>
              <div className="text-center py-10 text-[#7C8DA6] text-[13px]">Select a household to inspect its roadmap.</div>
            </SectionCard>
          ) : (
            <SectionCard>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#232B3B]">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#7C8DA6]">
                    <span>{hh.id}</span>
                    <span>·</span>
                    <span>{hh.component === 'COMPONENT_1' ? 'Addis Ababa (EOTC-DICAC)' : 'Debre Birhan (JeCCDO)'}</span>
                  </div>
                  <h2 className="text-[18px] font-bold text-[#F8FAFC] mt-0.5">{hh.reference_no}</h2>
                  <p className="text-[12px] text-[#7C8DA6] mt-0.5">
                    {hh.subcity} · {hh.displacement_status.replace('_', ' ')} · Mentor: {hh.assigned_mentor_name}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusLabel variant={hh.enrollment_status === 'ENROLLED' ? 'green' : 'amber'}>
                    {hh.enrollment_status}
                  </StatusLabel>
                  <StatusLabel variant="slate">SRI {hh.sri_score ?? '—'}%</StatusLabel>
                </div>
              </div>

              {/* 8-Tab Bar */}
              <div className="flex items-center gap-1 overflow-x-auto py-3 border-b border-[#232B3B]">
                {tabs.map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setTab(tb.id)}
                    className={`px-3 py-1.5 rounded-[7px] text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      tab === tb.id
                        ? 'bg-[#1F2737] text-white'
                        : 'text-[#7C8DA6] hover:text-[#F8FAFC] hover:bg-[#1B2231]'
                    }`}
                  >
                    {tb.label}
                  </button>
                ))}
              </div>

              <div className="pt-4">
                {tab === 'overview' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-3.5 rounded-[10px] border border-[#232B3B] bg-[#161B26]">
                      <div className="text-[11px] text-[#7C8DA6]">Recommended Pathway</div>
                      <div className="text-[14px] font-semibold text-[#F8FAFC] mt-1">
                        {roadmap?.recommended_pathway.replace('_', ' ') ?? hh.pathway.replace('_', ' ')}
                      </div>
                      <div className="text-[11.5px] text-[#7C8DA6] mt-0.5">{roadmap?.sector ?? hh.business_sector}</div>
                    </div>
                    <div className="p-3.5 rounded-[10px] border border-[#232B3B] bg-[#161B26]">
                      <div className="text-[11px] text-[#7C8DA6]">Group Savings Balance</div>
                      <div className="text-[16px] font-bold font-mono tabular-nums text-[#F8FAFC] mt-1">
                        {formatETB(hh.savings_etb)}
                      </div>
                      <div className="text-[11.5px] text-[#7C8DA6] mt-0.5">Demo record</div>
                    </div>
                    <div className="p-3.5 rounded-[10px] border border-[#232B3B] bg-[#161B26]">
                      <div className="text-[11px] text-[#7C8DA6]">Grant Status</div>
                      <div className="text-[14px] font-semibold text-[#F8FAFC] mt-1">{hh.grant_status}</div>
                      <div className="text-[11.5px] text-[#7C8DA6] mt-0.5">
                        {hh.grant_amount_etb ? formatETB(hh.grant_amount_etb) : 'No grant submitted'}
                      </div>
                    </div>
                    <div className="sm:col-span-3 text-[12.5px] text-[#A5B4C9] space-y-1.5 pt-2">
                      <div><strong>Next scheduled action:</strong> {roadmap?.next_action ?? 'Complete baseline skills assessment'}</div>
                      <div><strong>Last home visit:</strong> {formatShortDate(hh.last_home_visit)} · <strong>Next:</strong> {formatShortDate(hh.next_home_visit)}</div>
                    </div>
                  </div>
                )}

                {tab === 'sri' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-[12px]">
                      <thead className="text-left text-[#7C8DA6] border-b border-[#232B3B]">
                        <tr>
                          <th className="py-2 font-medium">Domain</th>
                          <th className="py-2 font-medium text-right">Previous</th>
                          <th className="py-2 font-medium text-right">Current</th>
                          <th className="py-2 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E2534]">
                        {SRI_DOMAINS.map((d) => {
                          const score = sri?.domains[d.code];
                          return (
                            <tr key={d.code}>
                              <td className="py-2">
                                <span className="font-mono text-[#7C8DA6] mr-1.5">{d.code}</span>
                                <span className="text-[#F8FAFC]">{d.label}</span>
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums text-[#7C8DA6]">
                                {d.configured ? (score?.previous_score ?? '—') : 'Not configured'}
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums font-semibold">
                                {d.configured ? (score?.current_score ?? '—') : 'Not configured'}
                              </td>
                              <td className="py-2 text-[11px] text-[#7C8DA6]">
                                {d.configured ? (score?.risk_flag ?? 'Pending') : 'Awaiting instrument'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {tab === 'roadmap' && (
                  <div className="space-y-4">
                    {roadmap && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12.5px]">
                        <div className="p-3.5 rounded-[10px] border border-[#232B3B]">
                          <div className="font-semibold text-[#F8FAFC] mb-1.5">Recommended Training</div>
                          <ul className="list-disc pl-4 space-y-1 text-[#A5B4C9]">
                            {roadmap.recommended_training.map((t) => <li key={t}>{t}</li>)}
                          </ul>
                        </div>
                        <div className="p-3.5 rounded-[10px] border border-[#232B3B]">
                          <div className="font-semibold text-[#F8FAFC] mb-1.5">Hypothetical Market Options</div>
                          <ul className="list-disc pl-4 space-y-1 text-[#A5B4C9]">
                            {roadmap.hypothetical_market_options.map((t) => <li key={t}>{t}</li>)}
                          </ul>
                          <div className="text-[11px] text-[#7C8DA6] mt-2">
                            Confirmed partner vacancies: {roadmap.confirmed_partner_opportunities.length === 0 ? 'None registered (do not invent vacancies)' : roadmap.confirmed_partner_opportunities.join(', ')}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Agent 2 Runner */}
                    <div className="p-4 rounded-[10px] border border-[#232B3B] bg-[#161B26] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[13px] font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                          <Bot className="w-4 h-4 text-[#34D399]" />
                          Agent 2 — Generate Livelihood & Market Recommendation
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-[#A5B4C9] mb-1">Skills & Literacy Notes</label>
                          <textarea
                            rows={2}
                            value={skillsNotes}
                            onChange={(e) => setSkillsNotes(e.target.value)}
                            className="w-full px-3 py-2 text-[12px] bg-[#11151E] border border-[#232B3B] rounded-[10px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#A5B4C9] mb-1">Livelihood Interests</label>
                          <textarea
                            rows={2}
                            value={interests}
                            onChange={(e) => setInterests(e.target.value)}
                            className="w-full px-3 py-2 text-[12px] bg-[#11151E] border border-[#232B3B] rounded-[10px]"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={runAgent2}
                        disabled={running}
                        className="px-4 py-2 text-[12.5px] font-medium rounded-[10px] bg-[#059669] text-white hover:bg-[#047857] inline-flex items-center gap-2 disabled:opacity-60"
                      >
                        {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
                        Run Agent 2 Market Matching
                      </button>

                      {agentError && (
                        <div className="p-3 rounded-[10px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#F5C451] text-[12px] flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{agentError}</span>
                        </div>
                      )}

                      {envelope && (
                        <div>
                          <JsonEnvelopeViewer envelope={envelope} />
                          <button
                            type="button"
                            onClick={applyRecommendationAsDraft}
                            className="mt-3 px-4 py-2 text-[12.5px] font-medium rounded-[10px] bg-[#1F2737] text-white hover:bg-[#1E293B]"
                          >
                            Save as Proposed Roadmap & Queue Grant for Approval
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {tab === 'business' && (
                  <div className="space-y-3 text-[13px] text-[#A5B4C9]">
                    <div><strong>Business Plan Status:</strong> {roadmap?.business_plan_status ?? 'Not Started'}</div>
                    <div><strong>Sector:</strong> {roadmap?.sector ?? hh.business_sector}</div>
                    <div><strong>Proposed Grant:</strong> {hh.grant_amount_etb ? formatETB(hh.grant_amount_etb) : 'Not submitted'} ({hh.grant_status})</div>
                    <div className="p-3 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[12px]">
                      Viability checklist: unit cost estimate, market access point, savings track record, inflation exposure check, and Finance Officer approval before disbursement.
                    </div>
                  </div>
                )}

                {tab === 'training' && (
                  <div className="space-y-3 text-[13px] text-[#A5B4C9]">
                    <div><strong>Pathway:</strong> {hh.pathway.replace('_', ' ')}</div>
                    <div><strong>TVET / Skills Tracking:</strong> Financial literacy, business governance, and technical sector training modules.</div>
                    <div className="p-3 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[12px]">
                      <strong>Configurable Wage Subsidy Rule:</strong> Up to 100% of minimum wage for up to 3 months for formal wage employment placements — conditional on work-permit / RRS checklist and explicit approval. Never an unconditional payment.
                    </div>
                  </div>
                )}

                {tab === 'savings' && (
                  <div className="text-[13px] text-[#A5B4C9] space-y-2">
                    <div>Current household savings balance (demo): <strong className="font-mono">{formatETB(hh.savings_etb)}</strong></div>
                    <div className="text-[12px] text-[#7C8DA6]">LogFrame attendance threshold: ≥4 savings group meetings per cycle.</div>
                  </div>
                )}

                {tab === 'visits' && (
                  <div className="space-y-2">
                    {visits.length === 0 ? (
                      <p className="text-[12.5px] text-[#7C8DA6]">No fortnightly home visits recorded for this household yet.</p>
                    ) : (
                      visits.map((v) => (
                        <div key={v.id} className="p-3 rounded-[10px] border border-[#232B3B] bg-[#161B26] text-[12px]">
                          <div className="flex justify-between font-medium text-[#F8FAFC]">
                            <span>{v.visit_date} · {v.visit_type}</span>
                            <span className="font-mono">{v.draft_state}</span>
                          </div>
                          <p className="text-[#A5B4C9] mt-1">{v.notes_en}</p>
                          {v.notes_am && <p className="text-[#A5B4C9] mt-1 lang-am">{v.notes_am}</p>}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {tab === 'referrals' && (
                  <div className="p-4 rounded-[10px] border border-[#232B3B] bg-[#161B26] text-[12.5px] text-[#A5B4C9]">
                    <strong>Protection Boundary Notice:</strong> Ordinary livelihood workspaces never display confidential protection narratives or survivor details. If a protection concern is observed during mentoring, flag it using the Home Visit logger to trigger the restricted workflow inside the Segregated Protection Vault.
                  </div>
                )}
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
};
