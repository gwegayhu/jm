import { UserRole } from '../types/mignote';

export interface ExportMeta {
  title: string;
  component: string;
  reportingPeriod: string;
  dataStatus: string;
  responsibleOfficer: string;
  sourceRef: string;
}

export function escapeCsvCell(val: unknown): string {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
  meta: ExportMeta
): void {
  const esc = escapeCsvCell;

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
  if (role === 'SYSTEM_ADMIN') return true;
  if (path === '/safeguarding') return role === 'PROTECTION_OFFICER';
  switch (role) {
    case 'EOTC_DICAC_LEAD':
    case 'JECCDO_COORDINATOR':
      return path !== '/safeguarding';
    case 'MEAL_OFFICER':
      return path !== '/safeguarding';
    case 'LIVELIHOOD_OFFICER':
      return ['/', '/intake', '/beneficiaries', '/roadmaps', '/sri', '/home-visits', '/finance', '/cbcm', '/approvals', '/ontology'].includes(path);
    case 'MENTOR':
      return ['/', '/intake', '/beneficiaries', '/roadmaps', '/sri', '/home-visits', '/cbcm', '/ontology'].includes(path);
    case 'PROTECTION_OFFICER':
      return ['/', '/safeguarding', '/cbcm', '/approvals', '/agents', '/ontology'].includes(path);
    case 'FINANCE_OFFICER':
      return ['/', '/finance', '/mel', '/reports', '/approvals', '/agents', '/data-quality', '/ontology', '/settings'].includes(path);
    case 'CBO_OFFICER':
      return ['/', '/finance', '/education-health', '/cbcm', '/ontology'].includes(path);
    case 'DONOR_STEERING':
      return ['/', '/mel', '/reports', '/finance', '/education-health', '/data-quality', '/cbcm', '/ontology'].includes(path);
    default:
      return false;
  }
}

export function smallCellSuppress(count: number): string {
  if (count > 0 && count < 5) return '< 5 (suppressed)';
  return String(count);
}
