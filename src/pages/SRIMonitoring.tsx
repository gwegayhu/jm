import React, { useMemo, useState } from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { useMignote } from '../context/MignoteContext';
import { SRI_DOMAINS } from '../data/seedData';
import { RestrictedAccessView, SectionCard, StatusLabel } from '../components/SharedUI';
import { ROLE_META } from '../i18n/translations';

export const SRIMonitoring: React.FC = () => {
  const { role, permissions, visibleHouseholds, sriAssessments, updateSRIAssessment } = useMignote();
  const [selectedHH, setSelectedHH] = useState<string>(visibleHouseholds[0]?.id ?? 'HH-0001');
  const [editCode, setEditCode] = useState('7');
  const [editScore, setEditScore] = useState(72);
  const [editEvidence, setEditEvidence] = useState('Fortnightly mentor verification (demo)');

  const hh = visibleHouseholds.find((h) => h.id === selectedHH) ?? visibleHouseholds[0];
  const assessment = sriAssessments.find((a) => a.household_id === hh?.id);

  const radarData = useMemo(() => {
    return SRI_DOMAINS.map((d) => ({
      domain: d.configured ? `${d.code} ${d.label.split(' ')[0]}` : `${d.code} (TBD)`,
      Current: d.configured ? (assessment?.domains[d.code]?.current_score ?? 0) : 0,
      Previous: d.configured ? (assessment?.domains[d.code]?.previous_score ?? 0) : 0,
    }));
  }, [assessment]);

  if (!permissions.canAccessPersonalRecords) {
    return (
      <RestrictedAccessView
        title="Household SRI Assessment Restricted"
        description="Individual Self-Reliance Index assessments are accessible to authorized programme leads, MEAL Officers, Livelihood Officers, and assigned Mentors. Aggregated SRI progress appears on the Executive Dashboard."
        currentRole={ROLE_META[role].short}
        requiredRole="MEAL Officer, Livelihood Officer, Mentor, or Programme Lead"
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
            Self-Reliance Index (SRI) Monitoring
          </h1>
          <p className="text-[13px] text-[#7C8DA6] mt-1">
            Configurable 12-domain framework: 8 documented domains active · 4 explicitly marked awaiting Graduation Criteria instrument.
          </p>
        </div>
        <select
          value={hh?.id ?? ''}
          onChange={(e) => setSelectedHH(e.target.value)}
          className="h-9 px-3 text-[13px] font-mono bg-[#161B26] text-[#F1F5F9] border border-[#232B3B] rounded-[10px] focus:outline-none focus:border-[#A78BFA]/60"
        >
          {visibleHouseholds.map((h) => (
            <option key={h.id} value={h.id}>
              {h.reference_no} — {h.subcity} (SRI {h.sri_score ?? '—'}%)
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <SectionCard
          title={`12-Domain Radar — ${hh?.reference_no ?? '—'}`}
          subtitle="Unconfigured domains remain at 0 / labelled Not Configured rather than inventing official questionnaire values."
          className="xl:col-span-6"
        >
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#232B3B" />
                <PolarAngleAxis dataKey="domain" tick={{ fontSize: 10.5, fill: '#94A3B8' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} />
                <Radar name="Previous" dataKey="Previous" stroke="#F5C451" fill="#F5C451" fillOpacity={0.14} />
                <Radar name="Current" dataKey="Current" stroke="#A78BFA" fill="#A78BFA" fillOpacity={0.32} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#CBD5E1' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161B26',
                    borderColor: '#2C364B',
                    borderRadius: '10px',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-4 border-t border-[#232B3B] grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={editCode}
              onChange={(e) => setEditCode(e.target.value)}
              className="h-9 px-2.5 text-[12px] border border-[#232B3B] rounded-[10px] bg-[#161B26] text-[#F1F5F9]"
            >
              {SRI_DOMAINS.filter((d) => d.configured).map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} — {d.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              max={100}
              value={editScore}
              onChange={(e) => setEditScore(Number(e.target.value))}
              className="h-9 px-3 text-[12.5px] font-mono bg-[#161B26] text-[#F1F5F9] border border-[#232B3B] rounded-[10px]"
            />
            <button
              type="button"
              onClick={() => hh && updateSRIAssessment(hh.id, editCode, editScore, editEvidence)}
              className="h-9 px-3 text-[12.5px] font-semibold rounded-[10px] bg-[#E4D7FF] text-[#0B0E14] hover:bg-[#D5C3FF] transition-colors"
            >
              Update Domain Score
            </button>
            <input
              value={editEvidence}
              onChange={(e) => setEditEvidence(e.target.value)}
              placeholder="Evidence reference..."
              className="sm:col-span-3 h-9 px-3 text-[12px] bg-[#161B26] text-[#F1F5F9] placeholder-[#64748B] border border-[#232B3B] rounded-[10px]"
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Domain Breakdown & Configuration Status"
          subtitle="Overall average computed across configured domains only."
          className="xl:col-span-6"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead className="text-left text-[#7C8DA6] border-b border-[#232B3B]">
                <tr>
                  <th className="py-2 font-medium">Code</th>
                  <th className="py-2 font-medium">Domain</th>
                  <th className="py-2 font-medium text-right">Prev</th>
                  <th className="py-2 font-medium text-right">Curr</th>
                  <th className="py-2 font-medium text-right">Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2534]">
                {SRI_DOMAINS.map((d) => {
                  const row = assessment?.domains[d.code];
                  return (
                    <tr key={d.code} className="hover:bg-[#161B26] transition-colors">
                      <td className="py-2 font-mono text-[#7C8DA6]">{d.code}</td>
                      <td className="py-2">
                        <div className="font-medium text-[#F8FAFC]">{d.label}</div>
                        <div className="text-[10.5px] text-[#7C8DA6]">{d.source_note}</div>
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-[#7C8DA6]">
                        {d.configured ? (row?.previous_score ?? '—') : '—'}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums font-semibold text-[#F5C451]">
                        {d.configured ? (row?.current_score ?? '—') : 'Not configured'}
                      </td>
                      <td className="py-2 text-right">
                        {!d.configured ? (
                          <StatusLabel variant="slate">Pending</StatusLabel>
                        ) : row?.risk_flag === 'Priority Support' ? (
                          <StatusLabel variant="amber" icon="warn">Support</StatusLabel>
                        ) : row?.risk_flag === 'Watch' ? (
                          <StatusLabel variant="blue">Watch</StatusLabel>
                        ) : (
                          <StatusLabel variant="green" icon="check">OK</StatusLabel>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
