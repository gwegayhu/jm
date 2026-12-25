import React from 'react';
import { useMignote } from '../context/MignoteContext';
import { SectionCard, StatusLabel } from '../components/SharedUI';

export const EducationHealth: React.FC = () => {
  const { eduHealth } = useMignote();
  const historical = eduHealth.filter((r) => r.period_type === 'HISTORICAL');
  const currentDemo = eduHealth.filter((r) => r.period_type === 'CURRENT_DEMO');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">
          Education & Health Services (Component 2 — Debre Birhan)
        </h1>
        <p className="text-[13px] text-[#5B6E87] mt-1">
          CBHI household enrollments, supported health centres and schools, vulnerable student support, and menstrual hygiene production.
        </p>
      </div>

      <SectionCard
        title="Historical Reference Actuals (Sep 2024 – Aug 2026)"
        subtitle="Verified JeCCDO reference records — strictly separated from new 2026–2029 cycle."
        action={<StatusLabel variant="blue" icon="info">Historical 2024–2026</StatusLabel>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {historical.map((r) => (
            <div key={r.id} className="p-4 rounded-[10px] border border-[#E1E9F2] bg-[#F5F9FE]">
              <div className="text-[11px] font-mono text-[#5B6E87]">{r.category} · {r.source_ref}</div>
              <div className="text-[26px] font-bold font-mono tabular-nums text-[#0D2240] mt-1">
                {r.value.toLocaleString()}
              </div>
              <div className="text-[12.5px] font-medium text-[#0D2240] mt-0.5">{r.metric_label}</div>
              <div className="text-[11px] text-[#5B6E87] mt-1">{r.facility_name} · {r.unit}</div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="New Programme Cycle Records (2026–2029)"
        subtitle="Demonstration sample entries — awaiting verified field submissions."
        action={<StatusLabel variant="amber" icon="warn">DEMO DATA</StatusLabel>}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead className="text-left text-[#5B6E87] border-b border-[#E1E9F2]">
              <tr>
                <th className="py-2 font-medium">ID</th>
                <th className="py-2 font-medium">Metric</th>
                <th className="py-2 font-medium">Facility / Location</th>
                <th className="py-2 font-medium">Period</th>
                <th className="py-2 font-medium text-right">Value</th>
                <th className="py-2 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9]">
              {currentDemo.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 font-mono text-[#5B6E87]">{r.id}</td>
                  <td className="py-2.5 font-medium text-[#0D2240]">{r.metric_label}</td>
                  <td className="py-2.5 text-[#4A5F79]">{r.facility_name} · {r.location}</td>
                  <td className="py-2.5 text-[#5B6E87]">{r.period_label}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold">{r.value.toLocaleString()} {r.unit}</td>
                  <td className="py-2.5 text-right"><StatusLabel variant="amber">DEMO</StatusLabel></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};
