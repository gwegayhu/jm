import React from 'react';
import { ShieldAlert, CheckCircle2, Clock, AlertTriangle, Info, X } from 'lucide-react';
import { AgentEnvelope } from '../types/mignote';

export const SectionCard: React.FC<{
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, icon, action, children, className = '' }) => (
  <section className={`mignote-card p-5 ${className}`}>
    {(title || action) && (
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && <div className="shrink-0">{icon}</div>}
          <div className="min-w-0">
            {title && (
              <h2 className="text-[15px] font-bold text-[#0D2240] tracking-[-0.015em] truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-[12px] text-[#5B6E87] mt-0.5 leading-snug">{subtitle}</p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    )}
    {children}
  </section>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  meta?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, meta, actions }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 pb-1">
    <div className="min-w-0">
      {meta && (
        <div className="text-[11.5px] font-medium text-[#5B6E87] mb-1">
          {meta}
        </div>
      )}
      <h1 className="text-[24px] sm:text-[26px] font-extrabold text-[#0D2240] tracking-[-0.025em] leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[13.5px] text-[#4A5F79] mt-1 max-w-3xl leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const MetricTile: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'blue' | 'orange' | 'green' | 'navy' | 'crimson';
  progressPct?: number;
}> = ({ label, value, subtext, icon, accent = 'blue', progressPct }) => {
  const badgeBg = {
    blue: 'bg-[#0057B8] shadow-[0_3px_12px_rgba(0,87,184,0.24)]',
    orange: 'bg-[#F58220] shadow-[0_3px_12px_rgba(245,130,32,0.26)]',
    green: 'bg-[#0E8A44] shadow-[0_3px_12px_rgba(14,138,68,0.24)]',
    navy: 'bg-[#0D2240] shadow-[0_3px_12px_rgba(13,34,64,0.22)]',
    crimson: 'bg-[#C81E1E] shadow-[0_3px_12px_rgba(200,30,30,0.24)]',
  }[accent];

  const barBg = {
    blue: 'bg-[#0057B8]',
    orange: 'bg-[#F58220]',
    green: 'bg-[#0E8A44]',
    navy: 'bg-[#0D2240]',
    crimson: 'bg-[#C81E1E]',
  }[accent];

  return (
    <div className="mignote-card mignote-card-interactive p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-start gap-3.5">
        <div className={`w-11 h-11 rounded-[12px] text-white flex items-center justify-center shrink-0 ${badgeBg}`}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-medium text-[#5B6E87] leading-tight">
            {label}
          </div>
          <div className="text-[23px] sm:text-[25px] font-extrabold tabular-nums text-[#0D2240] tracking-[-0.025em] leading-tight mt-0.5 truncate">
            {value}
          </div>
          {subtext && (
            <div className="text-[11.5px] font-medium text-[#5B6E87] mt-1 tabular-nums truncate">
              {subtext}
            </div>
          )}
        </div>
      </div>
      {typeof progressPct === 'number' && (
        <div className="mt-3.5 h-1.5 rounded-full bg-[#E8F0F8] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barBg}`}
            style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
          />
        </div>
      )}
    </div>
  );
};

export const StatusLabel: React.FC<{
  variant: 'green' | 'amber' | 'crimson' | 'blue' | 'slate';
  children: React.ReactNode;
  icon?: 'check' | 'clock' | 'warn' | 'alert' | 'info' | 'none';
}> = ({ variant, children, icon = 'none' }) => {
  const styles = {
    green: 'text-[#0A6B34] bg-[#E6F6EC] border-[#BBE7CC]',
    amber: 'text-[#9A4E0B] bg-[#FFF4E3] border-[#F7D49B]',
    crimson: 'text-[#991B1B] bg-[#FEECEC] border-[#F8C4C4]',
    blue: 'text-[#004494] bg-[#EBF3FD] border-[#BCD6F7]',
    slate: 'text-[#3C516C] bg-[#F1F5FA] border-[#DCE5F0]',
  };
  const IconComp =
    icon === 'check' ? CheckCircle2 :
    icon === 'clock' ? Clock :
    icon === 'warn' ? AlertTriangle :
    icon === 'alert' ? ShieldAlert :
    icon === 'info' ? Info : null;

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold leading-snug whitespace-nowrap ${styles[variant]}`}>
      {IconComp && <IconComp className="w-3 h-3 shrink-0" />}
      {children}
    </span>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="text-center py-12 px-6 border border-dashed border-[#C7D6E6] rounded-[12px] bg-[#F6F9FD]">
    <p className="text-[14px] font-bold text-[#0D2240]">{title}</p>
    <p className="text-[13px] text-[#5B6E87] mt-1 max-w-md mx-auto leading-relaxed">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const PeriodNoticeBanner: React.FC<{
  isHistorical: boolean;
  text: string;
}> = ({ isHistorical, text }) => (
  <div
    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-[12px] border text-[12px] font-medium ${
      isHistorical
        ? 'bg-[#EBF3FD] border-[#BCD6F7] text-[#004494]'
        : 'bg-[#FFF6EA] border-[#F6D6A3] text-[#8F4A07]'
    }`}
  >
    <Info className="w-4 h-4 shrink-0" />
    <span className="leading-snug">{text}</span>
  </div>
);

export const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ title, subtitle, onClose, children, maxWidthClass = 'max-w-lg' }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2240]/50 p-4 backdrop-blur-[3px]"
    onClick={onClose}
    role="dialog"
    aria-modal="true"
  >
    <div
      className={`bg-white border border-[#E1E9F2] rounded-[16px] ${maxWidthClass} w-full p-6 shadow-[0_24px_60px_rgba(13,34,64,0.22)] page-enter`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          {subtitle && (
            <div className="text-[11px] font-mono font-medium text-[#5B6E87] mb-0.5 truncate">
              {subtitle}
            </div>
          )}
          <h3 className="text-[17px] font-bold text-[#0D2240] tracking-[-0.015em] leading-snug">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="p-1.5 rounded-[8px] text-[#5B6E87] hover:text-[#0D2240] hover:bg-[#EEF4FA] transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

export const JsonEnvelopeViewer: React.FC<{ envelope: AgentEnvelope<unknown> }> = ({ envelope }) => (
  <div className="mt-3 rounded-[12px] border border-[#1E3659] bg-[#0D2240] text-[#E2EBF6] overflow-hidden shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#09182E] border-b border-[#1E3659] text-[11px] font-mono">
      <span className="font-semibold text-[#F6AD55]">{envelope.agent_id} · {envelope.execution_id}</span>
      <span className="text-[#9AB1CC] tabular-nums">
        v{envelope.agent_version} · confidence {(envelope.confidence * 100).toFixed(0)}%
        {envelope.duration_ms ? ` · ${envelope.duration_ms}ms` : ''}
      </span>
    </div>
    <pre className="p-4 text-[11.5px] leading-relaxed font-mono overflow-x-auto max-h-[340px]">
      {JSON.stringify(envelope, null, 2)}
    </pre>
  </div>
);

export const RestrictedAccessView: React.FC<{
  title: string;
  description: string;
  currentRole: string;
  requiredRole: string;
}> = ({ title, description, currentRole, requiredRole }) => (
  <div className="max-w-xl mx-auto my-12 mignote-card p-8 text-center page-enter">
    <div className="w-12 h-12 rounded-[14px] bg-[#EBF3FD] text-[#0057B8] flex items-center justify-center mx-auto mb-4">
      <ShieldAlert className="w-6 h-6" />
    </div>
    <h2 className="text-[19px] font-bold text-[#0D2240]">{title}</h2>
    <p className="text-[13.5px] text-[#5B6E87] mt-2 leading-relaxed">{description}</p>
    <div className="mt-5 pt-4 border-t border-[#E1E9F2] flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-[#5B6E87]">
      <span>Current role: <strong className="text-[#0D2240]">{currentRole}</strong></span>
      <span aria-hidden="true">·</span>
      <span>Required: <strong className="text-[#0D2240]">{requiredRole}</strong></span>
    </div>
  </div>
);
