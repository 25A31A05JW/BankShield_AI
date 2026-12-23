import type { AlertStatus, RiskLevel, ScanRecord } from '../types/security';

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Just now';

  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return formatShortDate(iso);
}

export function getRiskPalette(level: RiskLevel): {
  text: string;
  bar: string;
  stroke: string;
  softBorder: string;
  softSurface: string;
} {
  if (level === 'High') {
    return {
      text: 'text-rose-400',
      bar: 'bg-rose-500',
      stroke: '#F43F5E',
      softBorder: 'border-rose-500/30',
      softSurface: 'bg-rose-500/10',
    };
  }
  if (level === 'Medium') {
    return {
      text: 'text-amber-400',
      bar: 'bg-amber-500',
      stroke: '#F59E0B',
      softBorder: 'border-amber-500/30',
      softSurface: 'bg-amber-500/10',
    };
  }
  return {
    text: 'text-emerald-400',
    bar: 'bg-emerald-500',
    stroke: '#10B981',
    softBorder: 'border-emerald-500/30',
    softSurface: 'bg-emerald-500/10',
  };
}

export function getAlertStatusColor(status: AlertStatus): string {
  if (status === 'Open') return 'text-rose-400';
  if (status === 'Investigating') return 'text-amber-400';
  return 'text-emerald-400';
}

export function exportScanHistoryCsv(records: ScanRecord[]): void {
  const headers = ['Domain', 'Matched Bank', 'Official Domain', 'Risk Score', 'Risk Level', 'Scanned At', 'Alert Status', 'Reasons'];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = records.map((r) =>
    [
      escape(r.domain),
      escape(r.matchedBank),
      escape(r.officialDomain ?? ''),
      String(r.riskScore),
      r.riskLevel,
      escape(r.scannedAt),
      escape(r.alertStatus ?? 'N/A'),
      escape(r.reasons.join(' | ')),
    ].join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `cyberbank-shield-history-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
