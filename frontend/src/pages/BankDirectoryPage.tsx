import { useMemo, useState } from 'react';
import { Check, Copy, ScanSearch, Search } from 'lucide-react';
import { OFFICIAL_BANK_DIRECTORY } from '../data/banks';
import type { BankRecord } from '../types/security';

interface BankDirectoryPageProps {
  onTestScanDomain: (domain: string) => void;
}

const REGIONS: ('All' | BankRecord['region'])[] = [
  'All',
  'North America',
  'Europe',
  'Asia-Pacific',
  'Global',
];

export function BankDirectoryPage({ onTestScanDomain }: BankDirectoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'All' | BankRecord['region']>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OFFICIAL_BANK_DIRECTORY.filter((bank) => {
      if (regionFilter !== 'All' && bank.region !== regionFilter) return false;
      if (q) {
        return (
          bank.name.toLowerCase().includes(q) ||
          bank.officialDomain.toLowerCase().includes(q) ||
          bank.headquarters.toLowerCase().includes(q) ||
          bank.region.toLowerCase().includes(q) ||
          bank.commonKeywords.some((kw) => kw.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [searchQuery, regionFilter]);

  const handleCopyDomain = (bank: BankRecord) => {
    navigator.clipboard.writeText(bank.officialDomain).catch(() => {});
    setCopiedId(bank.id);
    setTimeout(() => setCopiedId((prev) => (prev === bank.id ? null : prev)), 1600);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Search & Region Filter */}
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
            placeholder="Search bank name, official domain, or city..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#0B1528] border border-[#1B2D4F] text-sm text-[#E6EEF8] placeholder:text-[#607491] focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B1528] border border-[#1B2D4F]" role="group" aria-label="Filter banks by region">
          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                regionFilter === region
                  ? 'bg-[#132340] text-cyan-300'
                  : 'text-[#8FA3BF] hover:text-[#E6EEF8]'
              }`}
            >
              {region}
            </button>
          ))}
        </div>
      </div>

      <div className="text-xs text-[#8FA3BF]">
        Showing <span className="font-mono text-[#E6EEF8] tabular-nums">{filtered.length}</span> verified official banking domains
      </div>

      {/* Directory Table */}
      <div className="rounded-xl bg-[#0B1528] border border-[#1B2D4F] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-[#8FA3BF]">No banks match your search query.</p>
            {(searchQuery || regionFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRegionFilter('All');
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
                  <th className="py-3 px-5 font-medium">Official Bank</th>
                  <th className="py-3 px-4 font-medium">Verified Domain</th>
                  <th className="py-3 px-4 font-medium">Region</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2D4F]">
                {filtered.map((bank) => (
                  <tr key={bank.id} className="hover:bg-[#0F1C34] transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="text-sm font-semibold text-[#E6EEF8]">{bank.name}</div>
                      <div className="text-xs text-[#607491]">{bank.headquarters}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono text-sm text-cyan-300">{bank.officialDomain}</span>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-[#CBD5E1] whitespace-nowrap">
                      {bank.region}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#8FA3BF] whitespace-nowrap">
                      {bank.category}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyDomain(bank)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#1B2D4F] text-xs font-medium text-[#CBD5E1] hover:text-[#E6EEF8] hover:bg-[#132340] transition-colors"
                        >
                          {copiedId === bank.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onTestScanDomain(bank.officialDomain)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                        >
                          <ScanSearch className="w-3.5 h-3.5" />
                          <span>Scan</span>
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
