import { useMemo, useState } from 'react';
import { Download, Eye, RotateCcw, RotateCw, Search, Trash2 } from 'lucide-react';
import type { RiskLevel, ScanRecord } from '../types/security';
import { exportScanHistoryCsv, formatDateTime } from '../utils/formatters';
import { RiskLabel, ScoreMeter } from '../components/RiskLabel';

interface ScanHistoryPageProps {
  records: ScanRecord[];
  onInspectRecord: (record: ScanRecord) => void;
  onRescan: (domain: string) => void;
  onDeleteRecord: (id: string) => void;
  onResetSampleData: () => void;
}

type SortOption = 'newest' | 'highest' | 'lowest' | 'alpha';

export function ScanHistoryPage({
  records,
  onInspectRecord,
  onRescan,
  onDeleteRecord,
  onResetSampleData,
}: ScanHistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [confirmReset, setConfirmReset] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = records.filter((r) => {
      if (riskFilter !== 'All' && r.riskLevel !== riskFilter) return false;
      if (q) {
        return (
          r.domain.toLowerCase().includes(q) ||
          r.matchedBank.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'highest') return b.riskScore - a.riskScore;
      if (sortBy === 'lowest') return a.riskScore - b.riskScore;
      if (sortBy === 'alpha') return a.domain.localeCompare(b.domain);
      return new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime();
    });
  }, [records, searchQuery, riskFilter, sortBy]);

  const hasFilters = Boolean(searchQuery) || riskFilter !== 'All';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#607491]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by domain or bank name..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#0B1528] border border-[#1B2D4F] text-sm text-[#E6EEF8] placeholder:text-[#607491] focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 rounded-lg bg-[#0B1528] border border-[#1B2D4F]" role="group" aria-label="Filter by risk level">
            {(['All', 'High', 'Medium', 'Low'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setRiskFilter(lvl)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  riskFilter === lvl
                    ? 'bg-[#132340] text-cyan-300'
                    : 'text-[#8FA3BF] hover:text-[#E6EEF8]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort scan history"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-lg bg-[#0B1528] border border-[#1B2D4F] px-3 py-2 text-xs font-medium text-[#E6EEF8] focus:outline-none focus:border-cyan-400"
          >
            <option value="newest">Sort: Newest</option>
            <option value="highest">Sort: Highest Risk</option>
            <option value="lowest">Sort: Lowest Risk</option>
            <option value="alpha">Sort: Domain A–Z</option>
          </select>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => exportScanHistoryCsv(filtered)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#1B2D4F] bg-[#0B1528] hover:bg-[#132340] disabled:opacity-50 text-xs font-medium text-[#E6EEF8] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Results count & reset sample data */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#8FA3BF]">
        <span>
          Showing <span className="font-mono text-[#E6EEF8] tabular-nums">{filtered.length}</span> of{' '}
          <span className="font-mono text-[#E6EEF8] tabular-nums">{records.length}</span> scan records
        </span>

        {confirmReset ? (
          <div className="inline-flex items-center gap-3">
            <span className="text-amber-300">Restore default sample records?</span>
            <button
              type="button"
              onClick={() => {
                onResetSampleData();
                setConfirmReset(false);
              }}
              className="font-medium text-cyan-400 hover:text-cyan-300"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="text-[#8FA3BF] hover:text-[#E6EEF8]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-[#8FA3BF] hover:text-[#E6EEF8] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Data</span>
          </button>
        )}
      </div>

      {/* History Table */}
      <div className="rounded-xl bg-[#0B1528] border border-[#1B2D4F] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-[#8FA3BF]">No scan history records match your filters.</p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRiskFilter('All');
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
                  <th className="py-3 px-5 font-medium">Domain</th>
                  <th className="py-3 px-4 font-medium">Bank Name</th>
                  <th className="py-3 px-4 font-medium">Risk Score</th>
                  <th className="py-3 px-4 font-medium">Risk Level</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                  <th className="py-3 px-4 font-medium">Date &amp; Time</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2D4F]">
                {filtered.map((record) => (
                  <tr key={record.id} className="hover:bg-[#0F1C34] transition-colors">
                    <td className="py-3.5 px-5 max-w-[260px]">
                      <button
                        type="button"
                        onClick={() => onInspectRecord(record)}
                        className="font-mono text-sm text-[#E6EEF8] hover:text-cyan-300 text-left truncate block w-full"
                      >
                        {record.domain}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-[#CBD5E1] whitespace-nowrap">
                      {record.matchedBank}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <ScoreMeter score={record.riskScore} level={record.riskLevel} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <RiskLabel level={record.riskLevel} className="text-xs" />
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <span className={record.source === 'flask' ? 'text-cyan-300' : 'text-[#8FA3BF]'}>
                        {record.source === 'flask' ? 'Flask API' : 'Sample'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#8FA3BF] tabular-nums whitespace-nowrap">
                      {formatDateTime(record.scannedAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onInspectRecord(record)}
                          className="p-2 rounded-md text-[#8FA3BF] hover:text-[#E6EEF8] hover:bg-[#132340] transition-colors"
                          title="View report"
                          aria-label={`View report for ${record.domain}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRescan(record.domain)}
                          className="p-2 rounded-md text-[#8FA3BF] hover:text-cyan-400 hover:bg-[#132340] transition-colors"
                          title="Re-scan domain"
                          aria-label={`Re-scan ${record.domain}`}
                        >
                          <RotateCw className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(record.id)}
                          className="p-2 rounded-md text-[#8FA3BF] hover:text-rose-400 hover:bg-[#132340] transition-colors"
                          title="Remove entry"
                          aria-label={`Delete ${record.domain} from history`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
