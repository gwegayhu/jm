import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { SectionCard, StatusLabel } from '../components/SharedUI';
import { smallCellSuppress } from '../utils/exportUtils';
import { useNavigate } from 'react-router-dom';

export const CBCMFeedback: React.FC = () => {
  const { aggregatedProtectionStats, role } = useMignote();
  const navigate = useNavigate();

  const buckets = [
    { label: 'Total Feedback & Protection Items', count: aggregatedProtectionStats.total },
    { label: 'Standard Feedback', count: aggregatedProtectionStats.standard },
    { label: 'Malnutrition / Health', count: aggregatedProtectionStats.health },
    { label: 'MHPSS Distress', count: aggregatedProtectionStats.mhpss },
    { label: 'Urgent GBV / PSEA / Child Protection', count: aggregatedProtectionStats.urgent },
    { label: 'Completed Referrals', count: aggregatedProtectionStats.referred },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">
            CBCM Feedback & Accountability Summary
          </h1>
          <p className="text-[13px] text-[#5B6E87] mt-1">
            De-identified, aggregated Community-Based Complaints Mechanism metrics with small-cell suppression (counts 1–4 masked).
          </p>
        </div>
        {role === 'PROTECTION_OFFICER' && (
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
          Non-identifying aggregation only. No survivor narratives, names, phones, or household identifiers are exposed outside the Protection Vault.
        </span>
      </div>

      <SectionCard title="Aggregated Channel & Category Counts" subtitle="Small-cell suppression (< 5) enforced globally.">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {buckets.map((b) => {
            const suppressed = b.count > 0 && b.count < 5;
            return (
              <div key={b.label} className="p-4 rounded-[10px] border border-[#E1E9F2] bg-[#F5F9FE]">
                <div className="text-[12px] text-[#5B6E87]">{b.label}</div>
                <div className="text-[22px] font-bold font-mono tabular-nums text-[#0D2240] mt-1">
                  {smallCellSuppress(b.count)}
                </div>
                {suppressed && (
                  <div className="mt-1">
                    <StatusLabel variant="slate">Privacy suppressed</StatusLabel>
                  </div>
                )}
              </div>
            );
          })}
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
