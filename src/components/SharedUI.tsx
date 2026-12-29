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
              <h2 className="text-[15px] font-bold text-[#F8FAFC] tracking-[-0.015em] truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-[12px] text-[#7C8DA6] mt-0.5 leading-snug">{subtitle}</p>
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
        <div className="text-[11.5px] font-medium text-[#7C8DA6] mb-1">
          {meta}
        </div>
      )}
      <h1 className="text-[24px] sm:text-[26px] font-extrabold text-[#F8FAFC] tracking-[-0.025em] leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[13.5px] text-[#94A3B8] mt-1 max-w-3xl leading-relaxed">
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
  const iconStyle = {
    blue: 'bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/25',
    orange: 'bg-[#F5C451]/15 text-[#F5C451] border border-[#F5C451]/25',
    green: 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25',
    navy: 'bg-[#A78BFA]/15 text-[#A78BFA] border border-[#A78BFA]/25',
    crimson: 'bg-[#F87171]/15 text-[#F87171] border border-[#F87171]/25',
  }[accent];

  const barBg = {
    blue: 'bg-[#38BDF8]',
    orange: 'bg-[#F5C451]',
    green: 'bg-[#34D399]',
    navy: 'bg-[#A78BFA]',
    crimson: 'bg-[#F87171]',
  }[accent];

  return (
    <div className="mignote-card mignote-card-interactive p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-start gap-3.5">
        <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 ${iconStyle}`}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-medium text-[#7C8DA6] leading-tight">
            {label}
          </div>
          <div className="text-[23px] sm:text-[25px] font-extrabold tabular-nums text-[#F5C451] tracking-[-0.025em] leading-tight mt-0.5 truncate">
            {value}
          </div>
          {subtext && (
            <div className="text-[11.5px] font-medium text-[#94A3B8] mt-1 tabular-nums truncate">
              {subtext}
            </div>
          )}
        </div>
      </div>
      {typeof progressPct === 'number' && (
        <div className="mt-3.5 h-1.5 rounded-full bg-[#1E2534] overflow-hidden">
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
    green: 'text-[#34D399] bg-[#34D399]/12 border-[#34D399]/30',
    amber: 'text-[#F5C451] bg-[#F5C451]/12 border-[#F5C451]/30',
    crimson: 'text-[#F87171] bg-[#F87171]/12 border-[#F87171]/30',
    blue: 'text-[#38BDF8] bg-[#38BDF8]/12 border-[#38BDF8]/30',
    slate: 'text-[#A5B4C9] bg-[#1A202D] border-[#2B354A]',
  };
  const IconComp =
    icon === 'check' ? CheckCircle2 :
    icon === 'clock' ? Clock :
    icon === 'warn' ? AlertTriangle :
    icon === 'alert' ? ShieldAlert :
    icon === 'info' ? Info : null;

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold leading-snug whitespace-nowrap ${styles[variant]}`}>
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
  <div className="text-center py-12 px-6 border border-dashed border-[#2A354B] rounded-[12px] bg-[#0D1018]">
    <p className="text-[14px] font-bold text-[#F1F5F9]">{title}</p>
    <p className="text-[13px] text-[#7C8DA6] mt-1 max-w-md mx-auto leading-relaxed">{description}</p>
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
        ? 'bg-[#38BDF8]/10 border-[#38BDF8]/25 text-[#BAE6FD]'
        : 'bg-[#F5C451]/10 border-[#F5C451]/25 text-[#FDE68A]'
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
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[3px]"
    onClick={onClose}
    role="dialog"
    aria-modal="true"
  >
    <div
      className={`obsidian-glass rounded-[16px] ${maxWidthClass} w-full p-6 page-enter text-[#F1F5F9]`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          {subtitle && (
            <div className="text-[11px] font-mono font-medium text-[#7C8DA6] mb-0.5 truncate">
              {subtitle}
            </div>
          )}
          <h3 className="text-[17px] font-bold text-[#F8FAFC] tracking-[-0.015em] leading-snug">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="p-1.5 rounded-[8px] text-[#7C8DA6] hover:text-white hover:bg-white/10 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

export const JsonEnvelopeViewer: React.FC<{ envelope: AgentEnvelope<unknown> }> = ({ envelope }) => (
  <div className="mt-3 rounded-[12px] border border-[#232B3B] bg-[#0B0E15] text-[#E2E8F0] overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#11151E] border-b border-[#232B3B] text-[11px] font-mono">
      <span className="font-semibold text-[#F5C451]">{envelope.agent_id} · {envelope.execution_id}</span>
      <span className="text-[#7C8DA6] tabular-nums">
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
    <div className="w-12 h-12 rounded-[14px] bg-[#A78BFA]/15 text-[#A78BFA] border border-[#A78BFA]/25 flex items-center justify-center mx-auto mb-4">
      <ShieldAlert className="w-6 h-6" />
    </div>
    <h2 className="text-[19px] font-bold text-[#F8FAFC]">{title}</h2>
    <p className="text-[13.5px] text-[#94A3B8] mt-2 leading-relaxed">{description}</p>
    <div className="mt-5 pt-4 border-t border-[#232B3B] flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-[#7C8DA6]">
      <span>Current role: <strong className="text-[#F1F5F9]">{currentRole}</strong></span>
      <span aria-hidden="true">·</span>
      <span>Required: <strong className="text-[#F1F5F9]">{requiredRole}</strong></span>
    </div>
  </div>
);
