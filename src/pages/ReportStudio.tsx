import React, { useState } from 'react';
import { Bot, Loader2, AlertTriangle, Printer, Download, CheckCircle2, FileText, X } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { AgentEnvelope, LogFrameIndicator, ReportVersion } from '../types/mignote';
import {
  JsonEnvelopeViewer,
  SectionCard,
  StatusLabel,
} from '../components/SharedUI';
import { exportToCsv, exportToJson, smallCellSuppress } from '../utils/exportUtils';
import { ROLE_META } from '../i18n/translations';

interface Agent5Draft {
  title: string;
  executive_summary: string;
  sections: ReportVersion['sections'];
  audit_warnings: string[];
  confidence: number;
}

export const ReportStudio: React.FC = () => {
  const {
    role,
    permissions,
    authFetch,
    logframeIndicators,
    openReconciliationCount,
    reports,
    addReport,
    updateReportStatus,
    recordAgentRun,
    aggregatedProtectionStats,
    notify,
  } = useMignote();

  const [component, setComponent] = useState<'ALL' | 'COMPONENT_1' | 'COMPONENT_2'>('ALL');
  const [frequency, setFrequency] = useState<ReportVersion['reporting_frequency']>('Quarterly');
  const [reportingPeriod, setReportingPeriod] = useState('Sep 2024 – Aug 2026 (Historical Ref) vs Q2 2026–2027 (New)');
  const [activeReportId, setActiveReportId] = useState<string>(reports[0]?.id ?? '');
  const [citationModal, setCitationModal] = useState<LogFrameIndicator | null>(null);

  const [running, setRunning] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [lastEnvelope, setLastEnvelope] = useState<AgentEnvelope<Agent5Draft> | null>(null);

  const activeReport = reports.find((r) => r.id === activeReportId) ?? reports[0];

  const generateReport = async () => {
    setRunning(true);
    setAgentError(null);
    try {
      const selectedIndicators = logframeIndicators.filter(
        (i) => component === 'ALL' || i.component === component
      );

      const res = await authFetch('/api/agents/mel-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          component,
          reporting_frequency: frequency,
          reporting_period: reportingPeriod,
          indicators: selectedIndicators.map((i) => ({
            code: i.code,
            indicator: i.indicator,
            baseline: i.baseline,
            target: `${i.year1_target} / ${i.year2_target} / ${i.year3_target}`,
            historical_actual: i.historical_actual,
            current_actual: i.current_actual,
            numerator: i.numerator,
            denominator: i.denominator,
            verification_status: i.verification_status,
            reconciliation_flag: i.reconciliation_flag,
            data_source: i.data_source,
          })),
          aggregated_protection_note: `Non-identifying aggregated counts only (small-cell suppression <5 applied): Total ${smallCellSuppress(aggregatedProtectionStats.total)}, Referrals ${smallCellSuppress(aggregatedProtectionStats.referred)}.`,
        }),
      });

      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Agent 5 report generation failed.');

      const draft: Agent5Draft = payload.recommendation;
      const newRpt: ReportVersion = {
        id: `RPT-${Date.now().toString().slice(-4)}`,
        title: draft.title,
        component: component === 'COMPONENT_2' ? 'COMPONENT_2' : 'COMPONENT_1',
        cohort: 'ALL',
        reporting_frequency: frequency,
        reporting_period: reportingPeriod,
        status: 'DRAFT_REPORT',
        sections: draft.sections,
        audit_warnings: draft.audit_warnings,
        created_by_agent: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: 'Agent 5 (MEL Auditor)',
        updated_by: 'Agent 5 (MEL Auditor)',
        verification_status: 'PROVISIONAL',
        source_ref: payload.execution_id,
        record_status: 'DRAFT_REPORT',
      };

      setLastEnvelope(payload);
      recordAgentRun(payload);
      addReport(newRpt);
      setActiveReportId(newRpt.id);
      notify('Citation-locked draft generated. MEAL validation required before Director approval.');
    } catch (err) {
      setAgentError((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const openCitation = (code: string) => {
    const match = logframeIndicators.find((i) => i.code === code);
    if (match) setCitationModal(match);
  };

  const handleExportCsv = () => {
    if (!activeReport) return;
    exportToCsv(
      `${activeReport.id}_citations.csv`,
      ['Section', 'Citation Label', 'Indicator Code', 'Audit Flag'],
      activeReport.sections.flatMap((s) =>
        s.citations.map((c) => [s.heading, c.label, c.indicator_code, c.flag ?? 'OK'])
      ),
      {
        title: activeReport.title,
        component,
        reportingPeriod: activeReport.reporting_period,
        dataStatus: activeReport.status,
        responsibleOfficer: ROLE_META[role].short,
        sourceRef: activeReport.source_ref,
      }
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#F8FAFC] tracking-tight">
            AI Donor Report Studio (Citation-Locked)
          </h1>
          <p className="text-[13px] text-[#7C8DA6] mt-1">
            Embassy of the Kingdom of the Netherlands reporting · Drafts cannot be marked FINAL without MEAL validation + Director approval.
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[12px] font-medium inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[12px] font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          {activeReport && (
            <button
              type="button"
              onClick={() => exportToJson(`${activeReport.id}.json`, activeReport)}
              className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[12px] font-medium"
            >
              JSON
            </button>
          )}
        </div>
      </div>

      {/* Generator Controls */}
      <SectionCard
        title="Agent 5 — MEL Auditor & Donor Report Writer"
        subtitle="Generates structured narrative drafts citing only supplied indicator codes. Missing evidence is explicitly flagged."
        className="no-print"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[12.5px]">
          <select
            value={component}
            onChange={(e) => setComponent(e.target.value as 'ALL' | 'COMPONENT_1' | 'COMPONENT_2')}
            className="h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
          >
            <option value="ALL">All Components</option>
            <option value="COMPONENT_1">Component 1 — Addis Ababa</option>
            <option value="COMPONENT_2">Component 2 — Debre Birhan</option>
          </select>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as ReportVersion['reporting_frequency'])}
            className="h-9 px-2.5 border border-[#232B3B] rounded-[10px] bg-[#11151E]"
          >
            <option>Monthly</option>
            <option>Quarterly</option>
            <option>Biannual</option>
            <option>Annual</option>
            <option>Final</option>
            <option>Outcome Summary</option>
            <option>Donor Briefing</option>
          </select>
          <input
            value={reportingPeriod}
            onChange={(e) => setReportingPeriod(e.target.value)}
            className="h-9 px-3 border border-[#232B3B] rounded-[10px]"
          />
          <button
            type="button"
            onClick={generateReport}
            disabled={running}
            className="h-9 px-4 rounded-[10px] bg-[#059669] text-white font-medium hover:bg-[#047857] inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
            Generate Narrative Draft
          </button>
        </div>

        {agentError && (
          <div className="mt-3 p-3 rounded-[10px] border border-[#F5C451]/35 bg-[#F5C451]/12 text-[#F5C451] text-[12px] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{agentError}</span>
          </div>
        )}

        {lastEnvelope && <JsonEnvelopeViewer envelope={lastEnvelope} />}
      </SectionCard>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Version History */}
        <SectionCard title="Report Versions" className="xl:col-span-4 no-print">
          <div className="space-y-2">
            {reports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveReportId(r.id)}
                className={`w-full text-left p-3 rounded-[9px] border transition-colors ${
                  activeReport?.id === r.id
                    ? 'border-[#34D399]/60 bg-[#34D399]/12'
                    : 'border-[#232B3B] bg-[#11151E] hover:bg-[#161B26]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#F8FAFC]">{r.id}</span>
                  <StatusLabel
                    variant={
                      r.status === 'FINAL_REPORT'
                        ? 'green'
                        : r.status === 'MEAL_VALIDATED'
                          ? 'blue'
                          : 'amber'
                    }
                  >
                    {r.status}
                  </StatusLabel>
                </div>
                <div className="text-[12.5px] font-medium text-[#F8FAFC] mt-1 line-clamp-2">{r.title}</div>
                <div className="text-[11px] text-[#7C8DA6] mt-0.5">{r.reporting_frequency} · {r.reporting_period}</div>
              </button>
            ))}
          </div>
        </SectionCard>

        {/* Active Report Viewer with Clickable Citations */}
        <SectionCard className="xl:col-span-8">
          {!activeReport ? (
            <div className="py-10 text-center text-[#7C8DA6] text-[13px]">No reports yet. Generate a draft above.</div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#232B3B]">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#7C8DA6]">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{activeReport.id}</span>
                    <span>·</span>
                    <span>{activeReport.reporting_frequency}</span>
                    <span>·</span>
                    <span>{activeReport.reporting_period}</span>
                  </div>
                  <h2 className="text-[18px] font-bold text-[#F8FAFC] mt-1">{activeReport.title}</h2>
                </div>
                <StatusLabel
                  variant={
                    activeReport.status === 'FINAL_REPORT'
                      ? 'green'
                      : activeReport.status === 'MEAL_VALIDATED'
                        ? 'blue'
                        : 'amber'
                  }
                  icon={activeReport.status === 'FINAL_REPORT' ? 'check' : 'warn'}
                >
                  {activeReport.status}
                </StatusLabel>
              </div>

              {/* Evidence Audit Warnings */}
              {activeReport.audit_warnings.length > 0 && (
                <div className="p-3.5 rounded-[10px] bg-[#F5C451]/12 border border-[#F5C451]/35 text-[12px] text-[#F5C451] space-y-1">
                  <div className="font-semibold">Evidence Audit Warnings</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {activeReport.audit_warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Sections + Clickable Citations */}
              <div className="space-y-5">
                {activeReport.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-2">
                    <h3 className="text-[15px] font-semibold text-[#F8FAFC]">{sec.heading}</h3>
                    <p className="text-[13.5px] leading-relaxed text-[#A5B4C9]">{sec.narrative}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {sec.citations.map((cit, cIdx) => (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => openCitation(cit.indicator_code)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] border text-[11px] font-mono hover:opacity-85 ${
                            !cit.flag || cit.flag === 'OK'
                              ? 'bg-[#34D399]/12 border-[#34D399]/35 text-[#6EE7B7]'
                              : 'bg-[#F5C451]/12 border-[#F5C451]/35 text-[#F5C451]'
                          }`}
                        >
                          <span>[{cit.indicator_code}: {cit.label}]</span>
                          {cit.flag && cit.flag !== 'OK' && <strong>{cit.flag}</strong>}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Open Reconciliation Dispute Lock Banner */}
              {openReconciliationCount > 0 && (
                <div className="p-3 rounded-[10px] bg-[#F5C451]/12 border border-[#F5C451]/35 flex items-start gap-2 text-[12px] text-[#FDE68A] no-print">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F5C451]" />
                  <span>
                    <strong>FINAL Approval Locked:</strong> {openReconciliationCount} unresolved conflict(s) remain OPEN in the Data Reconciliation Register. Resolve or document formal sign-off before approving a FINAL donor report.
                  </span>
                </div>
              )}

              {/* Approval Pipeline Controls */}
              <div className="pt-4 border-t border-[#232B3B] flex flex-wrap items-center justify-between gap-3 no-print">
                <div className="text-[11.5px] text-[#7C8DA6]">
                  Draft → MEAL Validated → EOTC-DICAC / JeCCDO Lead Final
                  {activeReport.validated_by && ` · Validated by ${activeReport.validated_by}`}
                  {activeReport.approved_by && ` · Approved by ${activeReport.approved_by}`}
                </div>
                <div className="flex gap-2">
                  {activeReport.status === 'DRAFT_REPORT' && (
                    <button
                      type="button"
                      disabled={!permissions.canValidateReport}
                      onClick={() =>
                        updateReportStatus(activeReport.id, 'MEAL_VALIDATED', 'MEAL Officer validated evidence citations.')
                      }
                      className="px-3.5 py-2 text-[12px] font-medium rounded-[10px] bg-[#6D28D9] text-white disabled:opacity-40"
                    >
                      MEAL Validate Draft
                    </button>
                  )}
                  {activeReport.status === 'MEAL_VALIDATED' && (
                    <button
                      type="button"
                      disabled={!permissions.canApproveFinalReport || openReconciliationCount > 0}
                      title={
                        openReconciliationCount > 0
                          ? `Blocked: ${openReconciliationCount} open dispute(s) in Data Reconciliation Register.`
                          : !permissions.canApproveFinalReport
                            ? 'Only EOTC-DICAC Lead or JeCCDO Coordinator can approve FINAL reports.'
                            : 'Approve final donor report'
                      }
                      onClick={() =>
                        updateReportStatus(activeReport.id, 'FINAL_REPORT', 'Leadership approved final donor report after reconciliation cleared.')
                      }
                      className="px-4 py-2 text-[12px] font-medium rounded-[10px] bg-[#059669] text-white inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {openReconciliationCount > 0 ? `FINAL Locked (${openReconciliationCount} Open)` : 'Approve FINAL'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Citation Evidence Modal */}
      {citationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-[#11151E] border border-[#232B3B] rounded-[16px] max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono text-[#7C8DA6]">Citation Evidence Record · {citationModal.code}</div>
                <h3 className="text-[16px] font-semibold text-[#F8FAFC] mt-0.5">{citationModal.indicator}</h3>
              </div>
              <button type="button" onClick={() => setCitationModal(null)} className="text-[#7C8DA6]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-[#1E2534] text-[12.5px]">
              <div className="py-1.5 flex justify-between"><span className="text-[#7C8DA6]">Source</span><span className="font-medium text-right">{citationModal.data_source}</span></div>
              <div className="py-1.5 flex justify-between"><span className="text-[#7C8DA6]">Source Reference</span><span className="font-mono">{citationModal.source_ref}</span></div>
              <div className="py-1.5 flex justify-between"><span className="text-[#7C8DA6]">Historical Actual</span><span className="font-mono font-semibold text-[#34D399]">{citationModal.historical_actual}</span></div>
              <div className="py-1.5 flex justify-between"><span className="text-[#7C8DA6]">Numerator</span><span className="font-mono">{citationModal.numerator ?? 'MISSING'}</span></div>
              <div className="py-1.5 flex justify-between"><span className="text-[#7C8DA6]">Denominator</span><span className="font-mono">{citationModal.denominator ?? 'DENOMINATOR REQUIRED'}</span></div>
              <div className="py-1.5 flex justify-between"><span className="text-[#7C8DA6]">Verification Status</span><span>{citationModal.verification_status}</span></div>
              <div className="py-1.5 flex justify-between"><span className="text-[#7C8DA6]">Responsible Officer</span><span>{citationModal.responsible_officer}</span></div>
            </div>
            <p className="mt-3 p-3 rounded-[10px] bg-[#161B26] border border-[#232B3B] text-[12px] text-[#A5B4C9]">
              <strong>Definition:</strong> {citationModal.definition}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
