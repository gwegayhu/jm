import React, { useMemo, useState } from 'react';
import { Search, Download, Edit3, X } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { INITIAL_MENTOR_ASSIGNMENTS } from '../data/seedData';
import { Household } from '../types/mignote';
import { RestrictedAccessView, SectionCard, StatusLabel } from '../components/SharedUI';
import { exportToCsv, formatETB } from '../utils/exportUtils';
import { ROLE_META } from '../i18n/translations';

export const BeneficiaryRegistry: React.FC = () => {
  const {
    role,
    visibleHouseholds,
    activeMentorId,
    setActiveMentorId,
    updateHousehold,
    componentFilter,
    periodFilter,
  } = useMignote();

  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [editing, setEditing] = useState<Household | null>(null);
  const [editRisk, setEditRisk] = useState<Household['risk_tag']>('On Track');
  const [editSector, setEditSector] = useState('');
  const [editReason, setEditReason] = useState('');

  const filtered = useMemo(() => {
    return visibleHouseholds.filter((h) => {
      if (riskFilter !== 'ALL' && h.risk_tag !== riskFilter) return false;
      if (statusFilter !== 'ALL' && h.enrollment_status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          h.reference_no.toLowerCase().includes(q) ||
          h.id.toLowerCase().includes(q) ||
          h.subcity.toLowerCase().includes(q) ||
          h.business_sector.toLowerCase().includes(q) ||
          h.assigned_mentor_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [visibleHouseholds, riskFilter, statusFilter, query]);

  if (role === 'DIRECTOR_DONOR' || role === 'PROTECTION_OFFICER') {
    return (
      <RestrictedAccessView
        title="Identifiable Beneficiary Registry Restricted"
        description={
          role === 'DIRECTOR_DONOR'
            ? 'Programme Director / Donor role views aggregated statistics only and cannot access individual household records.'
            : 'Protection / Gender Officer role operates within the Segregated Protection Vault.'
        }
        currentRole={ROLE_META[role].short}
        requiredRole="MEAL Officer, Livelihood Mentor, or CBO Committee"
      />
    );
  }

  const handleExport = () => {
    exportToCsv(
      'mignote_beneficiary_registry_demo.csv',
      ['ID', 'Reference', 'Component', 'Cohort', 'Location', 'Displacement', 'Head Gender', 'Size', 'SRI Score', 'Risk Tag', 'Enrollment Status', 'Savings ETB', 'Mentor'],
      filtered.map((h) => [
        h.id,
        h.reference_no,
        h.component,
        h.cohort,
        h.subcity,
        h.displacement_status,
        h.head_gender,
        h.household_size,
        h.sri_score ?? '',
        h.risk_tag,
        h.enrollment_status,
        h.savings_etb,
        h.assigned_mentor_name,
      ]),
      {
        title: 'Beneficiary Registry Export (Synthetic Demo)',
        component: componentFilter,
        reportingPeriod: periodFilter,
        dataStatus: 'DEMO DATA — NO REAL BENEFICIARY IDENTITIES',
        responsibleOfficer: ROLE_META[role].short,
        sourceRef: 'DEMO-SEED-2026',
      }
    );
  };

  const handleSaveEdit = () => {
    if (!editing) return;
    updateHousehold(
      editing.id,
      { risk_tag: editRisk, business_sector: editSector },
      editReason.trim() || 'Registry field update by authorized officer.'
    );
    setEditing(null);
    setEditReason('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">Beneficiary Registry</h1>
          <p className="text-[13px] text-[#5B6E87] mt-1">
            {filtered.length} synthetic household records · All identities are non-real demonstration records.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-3.5 py-2 rounded-[10px] border border-[#E1E9F2] bg-white text-[12.5px] font-medium text-[#0D2240] hover:bg-[#F5F9FE] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Mentor Caseload Scoping Banner when viewing as Mentor */}
      {role === 'LIVELIHOOD_MENTOR' && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[10px] border border-[#BBE7CC] bg-[#E6F6EC] text-[12.5px]">
          <div>
            <strong className="text-[#0A6B34]">Mentor Caseload Scoping Active:</strong> Mentors see only households assigned to them (target caseload 25–35 HH/mentor).
          </div>
          <select
            value={activeMentorId}
            onChange={(e) => setActiveMentorId(e.target.value)}
            className="h-8 px-2.5 text-[12px] bg-white border border-[#BBE7CC] rounded-[8px]"
          >
            {INITIAL_MENTOR_ASSIGNMENTS.map((m) => (
              <option key={m.mentor_id} value={m.mentor_id}>
                {m.mentor_name} ({m.assigned_count} HH target caseload)
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#5B6E87] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference, sub-city, sector, or mentor..."
            className="w-full h-9 pl-9 pr-3 text-[13px] bg-white border border-[#E1E9F2] rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#0E8A44]/30"
          />
        </div>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="h-9 px-3 text-[12.5px] bg-white border border-[#E1E9F2] rounded-[10px]"
        >
          <option value="ALL">All Risk Categories</option>
          <option value="On Track">On Track</option>
          <option value="Stalled">Stalled</option>
          <option value="Inflation Risk">Inflation Risk</option>
          <option value="Relocated">Relocated</option>
          <option value="Requires Follow-up">Requires Follow-up</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 text-[12.5px] bg-white border border-[#E1E9F2] rounded-[10px]"
        >
          <option value="ALL">All Enrollment Statuses</option>
          <option value="ENROLLED">Enrolled</option>
          <option value="PROPOSED_ENROLLMENT">Proposed Enrollment</option>
          <option value="FIELD_VERIFICATION_REQUIRED">Field Verification Required</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {/* Registry Table */}
      <SectionCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead className="bg-[#F5F9FE] border-b border-[#E1E9F2] text-left text-[#5B6E87]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Reference</th>
                <th className="py-2.5 px-3 font-medium">Location</th>
                <th className="py-2.5 px-3 font-medium">Group / Cohort</th>
                <th className="py-2.5 px-3 font-medium">Profile</th>
                <th className="py-2.5 px-3 font-medium">Sector</th>
                <th className="py-2.5 px-3 font-medium text-right">SRI</th>
                <th className="py-2.5 px-3 font-medium text-right">Savings</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Risk</th>
                <th className="py-2.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9]">
              {filtered.map((h) => (
                <tr key={h.id} className="hover:bg-[#F5F9FE]">
                  <td className="py-2.5 px-4">
                    <div className="font-mono font-semibold text-[#0D2240]">{h.reference_no}</div>
                    <div className="text-[11px] text-[#5B6E87]">{h.assigned_mentor_name}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="text-[#0D2240]">{h.subcity}</div>
                    <div className="text-[11px] text-[#5B6E87]">{h.component === 'COMPONENT_1' ? 'C1 · AA' : 'C2 · DB'}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[11.5px] text-[#4A5F79]">
                    <div>{h.displacement_status.replace('_', ' ')}</div>
                    <div className="text-[#5B6E87]">{h.cohort === 'HIST_2024_2026' ? 'Historical' : h.cohort}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[11.5px] text-[#4A5F79]">
                    {h.head_gender} · {h.household_size} pax{h.disability_flag ? ' · PWD' : ''}
                  </td>
                  <td className="py-2.5 px-3 text-[#3C516C] max-w-[150px] truncate">{h.business_sector}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0D2240]">
                    {h.sri_score !== null ? `${h.sri_score}%` : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#3C516C]">
                    {formatETB(h.savings_etb)}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusLabel
                      variant={
                        h.enrollment_status === 'ENROLLED'
                          ? 'green'
                          : h.enrollment_status === 'PROPOSED_ENROLLMENT' || h.enrollment_status === 'FIELD_VERIFICATION_REQUIRED'
                            ? 'amber'
                            : 'slate'
                      }
                    >
                      {h.enrollment_status === 'FIELD_VERIFICATION_REQUIRED' ? 'Verify' : h.enrollment_status}
                    </StatusLabel>
                  </td>
                  <td className="py-2.5 px-3 text-[11.5px] font-medium">
                    <span
                      className={
                        h.risk_tag === 'On Track'
                          ? 'text-[#0E8A44]'
                          : h.risk_tag === 'Stalled' || h.risk_tag === 'Inflation Risk'
                            ? 'text-[#C26A08]'
                            : 'text-[#5B6E87]'
                      }
                    >
                      {h.risk_tag}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(h);
                        setEditRisk(h.risk_tag);
                        setEditSector(h.business_sector);
                        setEditReason('');
                      }}
                      className="p-1.5 rounded-[8px] border border-[#E1E9F2] text-[#4A5F79] hover:text-[#0D2240] hover:bg-[#EEF3F9]"
                      aria-label={`Edit ${h.reference_no}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2240]/50 p-4">
          <div className="bg-white border border-[#E1E9F2] rounded-[16px] max-w-md w-full p-5 shadow-xl">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-[11px] font-mono text-[#5B6E87]">{editing.id}</div>
                <h3 className="text-[16px] font-semibold text-[#0D2240]">Edit {editing.reference_no}</h3>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="text-[#5B6E87] hover:text-[#0D2240]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium mb-1">Risk Category</label>
                <select
                  value={editRisk}
                  onChange={(e) => setEditRisk(e.target.value as Household['risk_tag'])}
                  className="w-full h-9 px-3 text-[13px] border border-[#E1E9F2] rounded-[10px] bg-white"
                >
                  <option value="On Track">On Track</option>
                  <option value="Stalled">Stalled</option>
                  <option value="Inflation Risk">Inflation Risk</option>
                  <option value="Relocated">Relocated</option>
                  <option value="Requires Follow-up">Requires Follow-up</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1">Business Sector</label>
                <input
                  value={editSector}
                  onChange={(e) => setEditSector(e.target.value)}
                  className="w-full h-9 px-3 text-[13px] border border-[#E1E9F2] rounded-[10px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1">Update Reason (Audit Log)</label>
                <input
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="Field verification update..."
                  className="w-full h-9 px-3 text-[13px] border border-[#E1E9F2] rounded-[10px]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3.5 py-2 text-[12px] rounded-[10px] border border-[#E1E9F2] text-[#4A5F79]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-4 py-2 text-[12px] font-medium rounded-[10px] bg-[#0E8A44] text-white hover:bg-[#0A6B34]"
              >
                Save Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
