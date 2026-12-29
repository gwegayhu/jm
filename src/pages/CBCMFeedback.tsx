import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Send, RefreshCw, AlertTriangle, CheckCircle2, Lock, X } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { SectionCard, StatusLabel } from '../components/SharedUI';
import { useNavigate } from 'react-router-dom';

interface StaffOption {
  id: string;
  full_name: string;
  role: string;
}

interface CBCMComplaint {
  id: string;
  reference_no: string;
  component: 'COMPONENT_1' | 'COMPONENT_2';
  channel: 'Suggestion Box' | 'Hotline' | 'Email' | 'Community Focal Person' | 'Anonymous Portal';
  anonymous: boolean;
  category:
    | 'Programme Feedback'
    | 'Service Delay'
    | 'Staff Conduct / Misconduct'
    | 'Financial / Distribution'
    | 'Safeguarding / PSEA';
  summary_redacted: string;
  about_staff_user_id: string | null;
  about_staff_label: string | null;
  assigned_officer_name: string | null;
  status: 'RECEIVED' | 'ACKNOWLEDGED' | 'ASSIGNED' | 'INVESTIGATING' | 'RESPONDED' | 'CLOSED' | 'ESCALATED';
  sla_due_date: string;
  event_date: string;
  entry_date: string;
  is_back_entered: boolean;
  response_note: string | null;
  created_at: string;
}

const CHANNELS: CBCMComplaint['channel'][] = [
  'Anonymous Portal',
  'Hotline',
  'Suggestion Box',
  'Email',
  'Community Focal Person',
];

const CATEGORIES: CBCMComplaint['category'][] = [
  'Programme Feedback',
  'Service Delay',
  'Staff Conduct / Misconduct',
  'Financial / Distribution',
  'Safeguarding / PSEA',
];

const STATUSES: CBCMComplaint['status'][] = [
  'RECEIVED',
  'ACKNOWLEDGED',
  'ASSIGNED',
  'INVESTIGATING',
  'RESPONDED',
  'CLOSED',
  'ESCALATED',
];

export const CBCMFeedback: React.FC = () => {
  const { vaultSummary, permissions, authFetch, notify } = useMignote();
  const navigate = useNavigate();

  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
  const [complaints, setComplaints] = useState<CBCMComplaint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Intake form state
  const [component, setComponent] = useState<'COMPONENT_1' | 'COMPONENT_2'>('COMPONENT_2');
  const [channel, setChannel] = useState<CBCMComplaint['channel']>('Anonymous Portal');
  const [category, setCategory] = useState<CBCMComplaint['category']>('Programme Feedback');
  const [anonymous, setAnonymous] = useState(true);
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [aboutStaffId, setAboutStaffId] = useState('');
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastRef, setLastRef] = useState<{ reference_no: string; sla_due_date: string; excluded: boolean } | null>(null);

  // Update modal state
  const [editing, setEditing] = useState<CBCMComplaint | null>(null);
  const [editStatus, setEditStatus] = useState<CBCMComplaint['status']>('ACKNOWLEDGED');
  const [editNote, setEditNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadCbcmData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [staffRes, listRes] = await Promise.all([
        authFetch('/api/cbcm/staff-options'),
        authFetch('/api/cbcm/complaints'),
      ]);
      if (staffRes.ok) {
        const sData = (await staffRes.json()) as { staff?: StaffOption[] };
        setStaffOptions(sData.staff ?? []);
      }
      if (!listRes.ok) {
        const errPayload = (await listRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Could not load complaints register.');
      }
      const cData = (await listRes.json()) as { complaints?: CBCMComplaint[] };
      setComplaints(cData.complaints ?? []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadCbcmData();
  }, [loadCbcmData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (summary.trim().length < 5) return;
    setSubmitting(true);
    setError(null);
    setLastRef(null);
    try {
      const res = await authFetch('/api/cbcm/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          component,
          channel,
          anonymous,
          category,
          summary: summary.trim(),
          about_staff_user_id: aboutStaffId || null,
          event_date: eventDate,
        }),
      });
      const data = (await res.json()) as { complaint?: CBCMComplaint; error?: string };
      if (!res.ok || !data.complaint) {
        throw new Error(data.error || 'Failed to submit complaint.');
      }
      setLastRef({
        reference_no: data.complaint.reference_no,
        sla_due_date: data.complaint.sla_due_date,
        excluded: Boolean(data.complaint.about_staff_user_id),
      });
      setSummary('');
      setAboutStaffId('');
      notify(`Complaint logged (${data.complaint.reference_no}).`);
      await loadCbcmData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    setUpdating(true);
    setError(null);
    try {
      const res = await authFetch(`/api/cbcm/complaints/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus,
          response_note: editNote.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not update complaint.');
      notify(`Updated ${editing.reference_no} to ${editStatus}.`);
      setEditing(null);
      setEditNote('');
      await loadCbcmData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const buckets = [
    {
      label: 'Total Feedback & Protection Items',
      display: vaultSummary?.total_cases?.display_value ?? '—',
      suppressed: Boolean(vaultSummary?.total_cases?.suppressed),
    },
    {
      label: 'Urgent GBV / PSEA / Child Protection',
      display: vaultSummary?.urgent_count?.display_value ?? '—',
      suppressed: Boolean(vaultSummary?.urgent_count?.suppressed),
    },
    {
      label: 'Consent Documented',
      display: vaultSummary?.consent_verified_count?.display_value ?? '—',
      suppressed: Boolean(vaultSummary?.consent_verified_count?.suppressed),
    },
    {
      label: 'Completed Referrals',
      display: vaultSummary?.referred_count?.display_value ?? '—',
      suppressed: Boolean(vaultSummary?.referred_count?.suppressed),
    },
    ...(vaultSummary?.by_category ?? []).map((item) => ({
      label: item.category,
      display: item.display_value,
      suppressed: item.suppressed,
    })),
  ];

  const statusVariant = (status: CBCMComplaint['status']): 'green' | 'crimson' | 'amber' | 'blue' => {
    if (status === 'CLOSED' || status === 'RESPONDED') return 'green';
    if (status === 'ESCALATED') return 'crimson';
    if (status === 'INVESTIGATING' || status === 'ASSIGNED') return 'amber';
    return 'blue';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
            CBCM Feedback &amp; Accountability Register
          </h1>
          <p className="text-[13px] text-[#7C8DA6] mt-1">
            Anonymous &amp; confidential complaint intake with server-enforced anti-retaliation routing, SLA tracking, and small-cell vault suppression (&lt; 5).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadCbcmData()}
            className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[12px] font-medium inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          {permissions.canAccessVault && (
            <button
              type="button"
              onClick={() => navigate('/safeguarding')}
              className="h-9 px-4 rounded-[10px] bg-[#1F2737] text-white text-[12.5px] font-medium"
            >
              Open Segregated Vault Intake
            </button>
          )}
        </div>
      </div>

      <div className="p-4 rounded-[10px] border border-[#34D399]/35 bg-[#34D399]/12 flex items-center gap-2.5 text-[12.5px] text-[#6EE7B7]">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>
          Anti-retaliation protection active: any complaint naming a staff member is automatically hidden from that staff member on the server. Safeguarding / PSEA items route exclusively to Protection Officers.
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-[10px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#F5C451] text-[12.5px] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Intake + Tracker Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard
          title="Log Feedback or Complaint"
          subtitle="Text is PII-redacted server-side before saving. Earlier event dates are automatically flagged as back-entered."
          className="xl:col-span-5"
        >
          <form onSubmit={handleSubmit} className="space-y-3 text-[12.5px]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-[#CBD5E1] mb-1">Component</label>
                <select
                  value={component}
                  onChange={(e) => setComponent(e.target.value as 'COMPONENT_1' | 'COMPONENT_2')}
                  className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  <option value="COMPONENT_1">Component 1 — Addis Ababa</option>
                  <option value="COMPONENT_2">Component 2 — Debre Birhan</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#CBD5E1] mb-1">Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as CBCMComplaint['channel'])}
                  className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  {CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>{ch}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-[#CBD5E1] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CBCMComplaint['category'])}
                  className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#CBD5E1] mb-1">Event Date</label>
                <input
                  type="date"
                  value={eventDate}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E] font-mono text-[12px]"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#CBD5E1] mb-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#A78BFA]" />
                Involves Staff Member (Optional Anti-Retaliation Exclusion)
              </label>
              <select
                value={aboutStaffId}
                onChange={(e) => setAboutStaffId(e.target.value)}
                className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
              >
                <option value="">None / General programme feedback</option>
                {staffOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.role})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#7C8DA6] mt-1">
                If selected, that staff account is blocked from viewing, acknowledging, or closing this record.
              </p>
            </div>

            <label className="inline-flex items-center gap-2 text-[12px] text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="rounded border-[#334155]"
              />
              Record anonymously (do not store submitter identity)
            </label>

            <div>
              <label className="block font-medium text-[#CBD5E1] mb-1">Summary (auto-redacted server-side)</label>
              <textarea
                rows={4}
                required
                minLength={5}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe the feedback, delay, or concern without unnecessary personal identifiers..."
                className="w-full px-3 py-2 border border-[#232B3B] rounded-[10px] text-[12.5px]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || summary.trim().length < 5}
              className="w-full h-10 rounded-[10px] bg-[#6D28D9] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#5B21B6] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting securely…' : 'Submit to Server CBCM Register'}
            </button>

            {lastRef && (
              <div className="p-3 rounded-[10px] bg-[#34D399]/12 border border-[#34D399]/35 text-[12px] text-[#6EE7B7] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  Logged as <strong className="font-mono">{lastRef.reference_no}</strong> · SLA Due{' '}
                  <strong className="font-mono">{lastRef.sla_due_date}</strong>
                  {lastRef.excluded && ' · Named staff member excluded from access.'}
                </div>
              </div>
            )}
          </form>
        </SectionCard>

        <SectionCard
          title={`Visible Complaints Register (${complaints.length})`}
          subtitle="Filtered strictly by server-side anti-retaliation and safeguarding access rules."
          className="xl:col-span-7 p-0 overflow-hidden"
        >
          {complaints.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-[#7C8DA6]">
              No complaints currently visible to your account. Submit a feedback item on the left to test SLA tracking and anti-retaliation routing.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead className="bg-[#161B26] border-b border-[#232B3B] text-left text-[#7C8DA6]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Reference</th>
                    <th className="py-2.5 px-3 font-medium">Category &amp; Redacted Summary</th>
                    <th className="py-2.5 px-3 font-medium">SLA / Dates</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2534]">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-[#161B26] align-top">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-[#F8FAFC]">{c.reference_no}</div>
                        <div className="text-[11px] text-[#7C8DA6]">{c.channel}</div>
                        {c.anonymous && (
                          <div className="mt-1"><StatusLabel variant="slate">Anonymous</StatusLabel></div>
                        )}
                      </td>
                      <td className="py-3 px-3 max-w-[260px]">
                        <div className="font-medium text-[#F8FAFC]">{c.category}</div>
                        <div className="text-[11.5px] text-[#A5B4C9] mt-0.5 leading-snug">{c.summary_redacted}</div>
                        {c.about_staff_label && (
                          <div className="mt-1 text-[10.5px] text-[#F5C451] font-medium">
                            Staff excluded: {c.about_staff_label}
                          </div>
                        )}
                        {c.response_note && (
                          <div className="mt-1 text-[11px] text-[#6EE7B7]">
                            Response: {c.response_note}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-[#A5B4C9]">
                        <div>SLA: {c.sla_due_date}</div>
                        <div className="text-[#64748B]">Event: {c.event_date}</div>
                        {c.is_back_entered && (
                          <div className="mt-1"><StatusLabel variant="amber">Back-entered</StatusLabel></div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <StatusLabel variant={statusVariant(c.status)}>{c.status}</StatusLabel>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(c);
                            setEditStatus(c.status);
                            setEditNote(c.response_note || '');
                          }}
                          className="px-2.5 py-1 text-[11.5px] font-medium rounded-[7px] border border-[#232B3B] bg-[#11151E] hover:bg-[#1B2231]"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Existing Server-Aggregated Vault Summary */}
      <SectionCard
        title="Aggregated Channel & Category Counts (Segregated Vault)"
        subtitle={vaultSummary?.note ?? 'Small-cell suppression (< 5) enforced server-side.'}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {buckets.map((b) => (
            <div key={b.label} className="p-4 rounded-[10px] border border-[#232B3B] bg-[#161B26]">
              <div className="text-[12px] text-[#7C8DA6]">{b.label}</div>
              <div className="text-[22px] font-bold font-mono tabular-nums text-[#F8FAFC] mt-1">
                {b.display}
              </div>
              {b.suppressed && (
                <div className="mt-1">
                  <StatusLabel variant="slate">Privacy suppressed</StatusLabel>
                </div>
              )}
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Supported Anonymous Intake Channels">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[13px] text-[#A5B4C9]">
          {[
            'Free Hotline',
            'Anonymous Suggestion Box',
            'Complaints Email',
            'Mentor Home Visit (Restricted Flag)',
            'Community Outreach Volunteer',
            'Community Outreach Activity',
          ].map((ch) => (
            <div key={ch} className="p-3 rounded-[10px] border border-[#232B3B] bg-[#11151E]">
              {ch}
            </div>
          ))}
        </div>
      </SectionCard>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-[#11151E] border border-[#232B3B] rounded-[16px] max-w-md w-full p-5 shadow-xl">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-[11px] font-mono text-[#7C8DA6]">{editing.reference_no}</div>
                <h3 className="text-[15px] font-semibold text-[#F8FAFC]">Update Complaint Status</h3>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="text-[#7C8DA6]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-[12.5px]">
              <div>
                <label className="block font-medium mb-1">New Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as CBCMComplaint['status'])}
                  className="w-full h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Response / Action Note (auto-redacted)</label>
                <textarea
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full px-3 py-2 border border-[#232B3B] rounded-[10px]"
                  placeholder="Record response or referral confirmation without personal identifiers..."
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3 py-2 text-[12px] rounded-[10px] border border-[#232B3B]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={handleUpdate}
                className="px-4 py-2 text-[12px] font-medium rounded-[10px] bg-[#059669] text-white disabled:opacity-45"
              >
                {updating ? 'Saving…' : 'Save Update'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
