import { useMemo, useState } from 'react';
import { Eye, RotateCw, Search } from 'lucide-react';
import type { AlertStatus, ScanRecord } from '../types/security';
import { formatDateTime, getAlertStatusColor } from '../utils/formatters';
import { RiskLabel, ScoreMeter } from '../components/RiskLabel';

interface ThreatAlertsPageProps {
  records: ScanRecord[];
  onUpdateStatus: (id: string, status: AlertStatus) => void;
  onInspectRecord: (record: ScanRecord) => void;
  onRescan: (domain: string) => void;
}

export function ThreatAlertsPage({
  records,
  onUpdateStatus,
  onInspectRecord,
  onRescan,
}: ThreatAlertsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | 'High' | 'Medium'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | AlertStatus>('All');

  const alertRecords = useMemo(
    () => records.filter((r) => r.riskLevel === 'High' || r.riskLevel === 'Medium'),
    [records]
  );

  const openCount = alertRecords.filter((r) => (r.alertStatus ?? 'Open') === 'Open').length;
  const investigatingCount = alertRecords.filter((r) => r.alertStatus === 'Investigating').length;
  const resolvedCount = alertRecords.filter((r) => r.alertStatus === 'Resolved').length;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alertRecords.filter((r) => {
      if (severityFilter !== 'All' && r.riskLevel !== severityFilter) return false;
      const status = r.alertStatus ?? 'Open';
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (q) {
        return (
          r.domain.toLowerCase().includes(q) ||
          r.matchedBank.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [alertRecords, searchQuery, severityFilter, statusFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Compact inline summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl bg-[#0B1528] border border-[#1B2D4F] divide-y sm:divide-y-0 sm:divide-x divide-[#1B2D4F]">
        <div className="p-5">
          <div className="text-xs font-medium text-[#8FA3BF]">Open Alerts</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-rose-400 tabular-nums">
            {openCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-[#8FA3BF]">Investigating</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {investigatingCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-[#8FA3BF]">Resolved</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {resolvedCount}
          </div>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#607491]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search suspicious domains or banks..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#0B1528] border border-[#1B2D4F] text-sm text-[#E6EEF8] placeholder:text-[#607491] focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 rounded-lg bg-[#0B1528] border border-[#1B2D4F]" role="group" aria-label="Filter by severity">
            {(['All', 'High', 'Medium'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSeverityFilter(lvl)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  severityFilter === lvl
                    ? 'bg-[#132340] text-cyan-300'
                    : 'text-[#8FA3BF] hover:text-[#E6EEF8]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-1 rounded-lg bg-[#0B1528] border border-[#1B2D4F]" role="group" aria-label="Filter by alert status">
            {(['All', 'Open', 'Investigating', 'Resolved'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#132340] text-cyan-300'
                    : 'text-[#8FA3BF] hover:text-[#E6EEF8]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="rounded-xl bg-[#0B1528] border border-[#1B2D4F] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-[#8FA3BF]">
              No threat alerts match the current search or filter criteria.
            </p>
            {(searchQuery || severityFilter !== 'All' || statusFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSeverityFilter('All');
                  setStatusFilter('All');
                }}
                className="px-4 py-2 rounded-lg border border-[#1B2D4F] text-xs font-medium text-cyan-300 hover:bg-[#132340] transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1B2D4F] text-xs font-medium text-[#8FA3BF] bg-[#091222]">
                  <th className="py-3 px-5 font-medium">Suspicious Domain</th>
                  <th className="py-3 px-4 font-medium">Matched Bank</th>
                  <th className="py-3 px-4 font-medium">Risk Score</th>
                  <th className="py-3 px-4 font-medium">Detection Date</th>
                  <th className="py-3 px-4 font-medium">Severity</th>
                  <th className="py-3 px-4 font-medium">Alert Status</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2D4F]">
                {filtered.map((alert) => {
                  const status = alert.alertStatus ?? 'Open';
                  return (
                    <tr key={alert.id} className="hover:bg-[#0F1C34] transition-colors">
                      <td className="py-3.5 px-5 max-w-[260px]">
                        <button
                          type="button"
                          onClick={() => onInspectRecord(alert)}
                          className="font-mono text-sm text-[#E6EEF8] hover:text-cyan-300 text-left truncate block w-full"
                        >
                          {alert.domain}
                        </button>
                        <div className="mt-0.5 text-[11px] text-[#607491]">
                          {alert.source === 'flask' ? 'Flask API' : 'Sample data'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-[#CBD5E1] whitespace-nowrap">
                        {alert.matchedBank}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <ScoreMeter score={alert.riskScore} level={alert.riskLevel} compact />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#8FA3BF] tabular-nums whitespace-nowrap">
                        {formatDateTime(alert.scannedAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <RiskLabel level={alert.riskLevel} className="text-xs" />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Alert status for ${alert.domain}`}
                          value={status}
                          onChange={(e) => onUpdateStatus(alert.id, e.target.value as AlertStatus)}
                          className={`rounded-md bg-[#060D1A] border border-[#1B2D4F] px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-cyan-400 ${getAlertStatusColor(status)}`}
                        >
                          <option value="Open" className="text-[#E6EEF8]">Open</option>
                          <option value="Investigating" className="text-[#E6EEF8]">Investigating</option>
                          <option value="Resolved" className="text-[#E6EEF8]">Resolved</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInspectRecord(alert)}
                            className="p-2 rounded-md text-[#8FA3BF] hover:text-[#E6EEF8] hover:bg-[#132340] transition-colors"
                            title="Inspect alert details"
                            aria-label={`Inspect ${alert.domain}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRescan(alert.domain)}
                            className="p-2 rounded-md text-[#8FA3BF] hover:text-cyan-400 hover:bg-[#132340] transition-colors"
                            title="Re-scan domain"
                            aria-label={`Re-scan ${alert.domain}`}
                          >
                            <RotateCw className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
