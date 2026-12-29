import React, { useState } from 'react';
import { Mic, ShieldAlert, Save, Send } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { HomeVisit } from '../types/mignote';
import { RestrictedAccessView, SectionCard, StatusLabel } from '../components/SharedUI';
import { ROLE_META } from '../i18n/translations';

export const HomeVisits: React.FC = () => {
  const { role, permissions, visibleHouseholds, homeVisits, addHomeVisit, notify } = useMignote();

  const defaultHH = visibleHouseholds[0];
  const [householdId, setHouseholdId] = useState(defaultHH?.id ?? 'HH-0001');
  const [visitDate, setVisitDate] = useState('2026-12-20');
  const [nextDate, setNextDate] = useState('2027-01-03');
  const [visitType, setVisitType] = useState<HomeVisit['visit_type']>('Fortnightly Check-in');
  const [membersPresent, setMembersPresent] = useState(3);
  const [nutrition, setNutrition] = useState<HomeVisit['nutrition_status']>('Normal');
  const [foodSec, setFoodSec] = useState<HomeVisit['food_security']>('Adequate');
  const [bizProgress, setBizProgress] = useState<HomeVisit['business_progress']>('Stable');
  const [savingsPart, setSavingsPart] = useState(true);
  const [attendance, setAttendance] = useState(4);
  const [school, setSchool] = useState<HomeVisit['school_attendance']>('All Attending');
  const [healthConcerns, setHealthConcerns] = useState(false);
  const [protectionFlag, setProtectionFlag] = useState(false);
  const [followUp, setFollowUp] = useState('Confirm next savings deposit and business receipts.');
  const [notesEn, setNotesEn] = useState('');
  const [notesAm, setNotesAm] = useState('');

  if (!permissions.canAccessPersonalRecords) {
    return (
      <RestrictedAccessView
        title="Home Visit Logger Restricted"
        description="Fortnightly home visit logs contain household mentoring details and are accessible only to Livelihood Officers, Mentors, MEAL Officers, and Programme Leads."
        currentRole={ROLE_META[role].short}
        requiredRole="Mentor, Livelihood Officer, or MEAL Officer"
      />
    );
  }

  const submitVisit = (draftState: 'DRAFT' | 'SUBMITTED') => {
    const hh = visibleHouseholds.find((h) => h.id === householdId) ?? defaultHH;
    if (!hh) return;
    const visit: HomeVisit = {
      id: `HV-${Date.now().toString().slice(-4)}`,
      household_id: hh.id,
      household_ref: hh.reference_no,
      component: hh.component,
      cohort: hh.cohort,
      mentor_name: hh.assigned_mentor_name,
      visit_date: visitDate,
      visit_type: visitType,
      members_present: membersPresent,
      nutrition_status: nutrition,
      food_security: foodSec,
      business_progress: bizProgress,
      savings_participating: savingsPart,
      group_attendance_count: attendance,
      school_attendance: school,
      health_concerns: healthConcerns,
      protection_concern_flag: protectionFlag,
      follow_up_action: followUp,
      next_visit_date: nextDate,
      // Safety rule: never store sensitive protection narratives in ordinary home visit notes
      notes_en: protectionFlag
        ? '[Protection concern flagged — narrative intentionally excluded from MEL database. Follow restricted protocol.]'
        : notesEn || 'Fortnightly check-in recorded.',
      notes_am: protectionFlag ? '' : notesAm,
      draft_state: draftState,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: ROLE_META[role].short,
      updated_by: ROLE_META[role].short,
      verification_status: 'DEMO_DATA',
      source_ref: 'FIELD-LOG-2026',
      record_status: draftState,
    };
    addHomeVisit(visit);
    setNotesEn('');
    setNotesAm('');
    setProtectionFlag(false);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
          Fortnightly Home Visit Monitoring
        </h1>
        <p className="text-[13px] text-[#7C8DA6] mt-1">
          Quick-entry bilingual logger (English / አማርኛ) with segregated protection concern flagging. Drafts save in browser memory for preview (encrypted multi-day offline sync arrives in Release 2).
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Quick Entry Form */}
        <SectionCard title="Log New Home Visit" className="xl:col-span-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px]">
            <div>
              <label className="block text-[12px] font-medium mb-1">Household</label>
              <select
                value={householdId}
                onChange={(e) => setHouseholdId(e.target.value)}
                className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E] font-mono text-[12px]"
              >
                {visibleHouseholds.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.reference_no} — {h.subcity}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Visit Type</label>
              <select
                value={visitType}
                onChange={(e) => setVisitType(e.target.value as HomeVisit['visit_type'])}
                className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
              >
                <option>Fortnightly Check-in</option>
                <option>Business Follow-up</option>
                <option>SRI Review</option>
                <option>Emergency Check-in</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Visit Date</label>
              <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px]" />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Next Visit Date</label>
              <input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px]" />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Nutrition Screening</label>
              <select value={nutrition} onChange={(e) => setNutrition(e.target.value as HomeVisit['nutrition_status'])} className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]">
                <option>Normal</option>
                <option>Moderate Concern</option>
                <option>Urgent Screening</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Food Security</label>
              <select value={foodSec} onChange={(e) => setFoodSec(e.target.value as HomeVisit['food_security'])} className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]">
                <option>Adequate</option>
                <option>Borderline</option>
                <option>Poor</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Business Progress</label>
              <select value={bizProgress} onChange={(e) => setBizProgress(e.target.value as HomeVisit['business_progress'])} className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]">
                <option>Growing</option>
                <option>Stable</option>
                <option>Stalled</option>
                <option>Not Started</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">WEEG Meetings Attended</label>
              <input type="number" min={0} max={20} value={attendance} onChange={(e) => setAttendance(Number(e.target.value))} className="w-full h-9 px-2.5 font-mono border border-[#232B3B] rounded-[10px]" />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Members Present</label>
              <input type="number" min={1} max={15} value={membersPresent} onChange={(e) => setMembersPresent(Number(e.target.value))} className="w-full h-9 px-2.5 font-mono border border-[#232B3B] rounded-[10px]" />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">School Attendance</label>
              <select value={school} onChange={(e) => setSchool(e.target.value as HomeVisit['school_attendance'])} className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]">
                <option>All Attending</option>
                <option>Partial</option>
                <option>Out of School</option>
                <option>N/A</option>
              </select>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-4 text-[12.5px]">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={savingsPart} onChange={(e) => setSavingsPart(e.target.checked)} />
              Active savings participation
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={healthConcerns} onChange={(e) => setHealthConcerns(e.target.checked)} />
              Health concerns noted
            </label>
          </div>

          {/* Protection Concern Flag */}
          <div className={`mt-4 p-3.5 rounded-[10px] border text-[12px] ${protectionFlag ? 'bg-[#F87171]/12 border-[#F87171]/35' : 'bg-[#161B26] border-[#232B3B]'}`}>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={protectionFlag}
                onChange={(e) => setProtectionFlag(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <div className="font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <ShieldAlert className={`w-4 h-4 ${protectionFlag ? 'text-[#F87171]' : 'text-[#7C8DA6]'}`} />
                  Trigger Restricted Protection Concern Flag
                </div>
                <p className="text-[#7C8DA6] mt-0.5">
                  Do NOT enter confidential protection narratives below. Checking this box routes an alert to the Segregated Protection Vault without storing sensitive text in MEL notes.
                </p>
              </div>
            </label>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[12px] font-medium">Notes (English)</label>
                <button
                  type="button"
                  onClick={() => notify('Voice dictation hook ready for mobile device Speech API integration.', 'warning')}
                  className="text-[11px] text-[#A78BFA] inline-flex items-center gap-1 hover:underline"
                >
                  <Mic className="w-3 h-3" /> Voice-ready
                </button>
              </div>
              <textarea
                rows={2}
                disabled={protectionFlag}
                value={notesEn}
                onChange={(e) => setNotesEn(e.target.value)}
                placeholder="Summary of business progress, nutrition, and follow-up..."
                className="w-full px-3 py-2 text-[12.5px] border border-[#232B3B] rounded-[10px] disabled:bg-[#1A2130]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">ማስታወሻዎች (Amharic / አማርኛ)</label>
              <textarea
                rows={2}
                disabled={protectionFlag}
                value={notesAm}
                onChange={(e) => setNotesAm(e.target.value)}
                placeholder="በአማርኛ ማስታወሻ ያስገቡ..."
                className="w-full px-3 py-2 text-[12.5px] border border-[#232B3B] rounded-[10px] lang-am disabled:bg-[#1A2130]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">Follow-up Action</label>
              <input value={followUp} onChange={(e) => setFollowUp(e.target.value)} className="w-full h-9 px-3 text-[12.5px] border border-[#232B3B] rounded-[10px]" />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => submitVisit('DRAFT')}
              className="px-4 py-2 text-[12.5px] font-medium rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[#F8FAFC] hover:bg-[#161B26] inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Offline Draft
            </button>
            <button
              type="button"
              onClick={() => submitVisit('SUBMITTED')}
              className="px-4 py-2 text-[12.5px] font-medium rounded-[10px] bg-[#059669] text-white hover:bg-[#047857] inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Submit for Verification
            </button>
          </div>
        </SectionCard>

        {/* Recent Visits Feed */}
        <SectionCard title="Recent Home Visit Logs" subtitle={`${homeVisits.length} demonstration records`} className="xl:col-span-6">
          <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
            {homeVisits.map((v) => (
              <div key={v.id} className="p-3.5 rounded-[10px] border border-[#232B3B] bg-[#161B26]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold text-[#F8FAFC]">{v.household_ref}</span>
                    <span className="text-[11px] text-[#7C8DA6]">· {v.visit_date} · {v.visit_type}</span>
                  </div>
                  <StatusLabel
                    variant={v.draft_state === 'VERIFIED' ? 'green' : v.draft_state === 'DRAFT' ? 'slate' : 'amber'}
                  >
                    {v.draft_state}
                  </StatusLabel>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#A5B4C9]">
                  <span>Nutrition: <strong>{v.nutrition_status}</strong></span>
                  <span>Business: <strong>{v.business_progress}</strong></span>
                  <span>Meetings: <strong className="font-mono">{v.group_attendance_count}</strong></span>
                  {v.protection_concern_flag && (
                    <span className="text-[#F87171] font-semibold">Restricted Protection Flag</span>
                  )}
                </div>
                <p className="text-[12px] text-[#A5B4C9] mt-2">{v.notes_en}</p>
                {v.notes_am && <p className="text-[12px] text-[#A5B4C9] mt-1 lang-am">{v.notes_am}</p>}
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
