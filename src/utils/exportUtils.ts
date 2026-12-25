import { UserRole } from '../types/mignote';

export interface ExportMeta {
  title: string;
  component: string;
  reportingPeriod: string;
  dataStatus: string;
  responsibleOfficer: string;
  sourceRef: string;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
  meta: ExportMeta
): void {
  const esc = (val: unknown) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const metaLines = [
    `# Export: ${meta.title}`,
    `# Export Date: ${new Date().toISOString()}`,
    `# Component: ${meta.component}`,
    `# Reporting Period: ${meta.reportingPeriod}`,
    `# Data Status: ${meta.dataStatus}`,
    `# Responsible Officer: ${meta.responsibleOfficer}`,
    `# Source References: ${meta.sourceRef}`,
    '',
  ];

  const csvBody = [
    headers.map(esc).join(','),
    ...rows.map((r) => r.map(esc).join(',')),
  ].join('\n');

  const blob = new Blob([metaLines.join('\n') + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatETB(value: number): string {
  return `ETB ${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function formatEUR(value: number): string {
  return `€${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return '—';
  return iso.slice(0, 10);
}

export function canAccessRoute(role: UserRole, path: string): boolean {
  if (path === '/safeguarding') return role === 'PROTECTION_OFFICER';
  if (role === 'DIRECTOR_DONOR') {
    return ['/', '/mel', '/reports', '/ontology', '/finance', '/education-health', '/approvals', '/agents', '/data-quality', '/cbcm', '/settings'].includes(path);
  }
  if (role === 'MEAL_OFFICER') {
    return path !== '/safeguarding';
  }
  if (role === 'LIVELIHOOD_MENTOR') {
    return ['/', '/intake', '/beneficiaries', '/roadmaps', '/sri', '/home-visits', '/finance', '/cbcm', '/approvals', '/ontology'].includes(path);
  }
  if (role === 'PROTECTION_OFFICER') {
    return ['/', '/safeguarding', '/cbcm', '/approvals', '/agents', '/ontology', '/settings'].includes(path);
  }
  if (role === 'CBO_COMMITTEE') {
    return ['/', '/finance', '/beneficiaries', '/cbcm', '/approvals', '/education-health', '/ontology'].includes(path);
  }
  return true;
}

export function smallCellSuppress(count: number): string {
  if (count > 0 && count < 5) return '< 5 (suppressed)';
  return String(count);
}
