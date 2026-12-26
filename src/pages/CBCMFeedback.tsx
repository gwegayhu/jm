import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { SectionCard, StatusLabel } from '../components/SharedUI';
import { useNavigate } from 'react-router-dom';

export const CBCMFeedback: React.FC = () => {
  const { vaultSummary, permissions } = useMignote();
  const navigate = useNavigate();

  const buckets = [
    {
      label: 'Total Feedback & Protection Items',
      display: vaultSummary?.total_cases.display_value ?? '—',
      suppressed: Boolean(vaultSummary?.total_cases.suppressed),
    },
    {
      label: 'Urgent GBV / PSEA / Child Protection',
      display: vaultSummary?.urgent_count.display_value ?? '—',
      suppressed: Boolean(vaultSummary?.urgent_count.suppressed),
    },
    {
      label: 'Consent Documented',
      display: vaultSummary?.consent_verified_count.display_value ?? '—',
      suppressed: Boolean(vaultSummary?.consent_verified_count.suppressed),
    },
    {
      label: 'Completed Referrals',
      display: vaultSummary?.referred_count.display_value ?? '—',
      suppressed: Boolean(vaultSummary?.referred_count.suppressed),
    },
    ...(vaultSummary?.by_category ?? []).map((item) => ({
      label: item.category,
      display: item.display_value,
      suppressed: item.suppressed,
    })),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">
            CBCM Feedback &amp; Accountability Summary
          </h1>
          <p className="text-[13px] text-[#5B6E87] mt-1">
            De-identified, server-aggregated Community-Based Complaints Mechanism metrics with small-cell suppression (counts 1–4 masked before leaving the server).
          </p>
        </div>
        {permissions.canAccessVault && (
          <button
            type="button"
            onClick={() => navigate('/safeguarding')}
            className="px-4 py-2 rounded-[10px] bg-[#0D2240] text-white text-[12.5px] font-medium"
          >
            Open Segregated Vault Intake
          </button>
        )}
      </div>

      <div className="p-4 rounded-[10px] border border-[#BBE7CC] bg-[#E6F6EC] flex items-center gap-2.5 text-[12.5px] text-[#0A6B34]">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>
          Zero raw vault cases are transmitted to general roles. Suppression (&lt; 5) is enforced on the server before response delivery.
        </span>
      </div>

      <SectionCard title="Aggregated Channel & Category Counts" subtitle={vaultSummary?.note ?? 'Small-cell suppression (< 5) enforced server-side.'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {buckets.map((b) => (
            <div key={b.label} className="p-4 rounded-[10px] border border-[#E1E9F2] bg-[#F5F9FE]">
              <div className="text-[12px] text-[#5B6E87]">{b.label}</div>
              <div className="text-[22px] font-bold font-mono tabular-nums text-[#0D2240] mt-1">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[13px] text-[#3C516C]">
          {[
            'Free Hotline',
            'Anonymous Suggestion Box',
            'Complaints Email',
            'Mentor Home Visit (Restricted Flag)',
            'Community Outreach Volunteer',
            'Community Outreach Activity',
          ].map((ch) => (
            <div key={ch} className="p-3 rounded-[10px] border border-[#E1E9F2] bg-white">
              {ch}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};
