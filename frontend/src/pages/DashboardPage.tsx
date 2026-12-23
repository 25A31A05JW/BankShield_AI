import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ScanSearch } from 'lucide-react';
import type { DailyActivityPoint, PageId, ScanRecord } from '../types/security';
import { RiskLabel, ScoreMeter } from '../components/RiskLabel';
import { formatRelativeTime, getAlertStatusColor } from '../utils/formatters';

interface DashboardPageProps {
  records: ScanRecord[];
  activityData: DailyActivityPoint[];
  onNavigate: (page: PageId) => void;
  onInspectRecord: (record: ScanRecord) => void;
}

const DISTRIBUTION_COLORS = {
  High: '#F43F5E',
  Medium: '#F59E0B',
  Low: '#10B981',
};

export function DashboardPage({
  records,
  activityData,
  onNavigate,
  onInspectRecord,
}: DashboardPageProps) {
  const totalScanned = records.length;
  const highRiskCount = records.filter((r) => r.riskLevel === 'High').length;
  const mediumRiskCount = records.filter((r) => r.riskLevel === 'Medium').length;
  const lowRiskCount = records.filter((r) => r.riskLevel === 'Low').length;
  const suspiciousCount = highRiskCount + mediumRiskCount;

  const distributionData = [
    { name: 'High Risk', key: 'High' as const, value: highRiskCount, color: DISTRIBUTION_COLORS.High },
    { name: 'Medium Risk', key: 'Medium' as const, value: mediumRiskCount, color: DISTRIBUTION_COLORS.Medium },
    { name: 'Low Risk', key: 'Low' as const, value: lowRiskCount, color: DISTRIBUTION_COLORS.Low },
  ];

  const recentAlerts = records.filter((r) => r.riskLevel !== 'Low').slice(0, 5);
  const recentScans = records.slice(0, 6);

  const kpis = [
    {
      label: 'Total Domains Scanned',
      value: totalScanned,
      sublabel: `${records.filter((r) => r.matchedBank !== 'None detected').length} matched to bank directory`,
      accent: 'text-[#E6EEF8]',
    },
    {
      label: 'Suspicious Domains Detected',
      value: suspiciousCount,
      sublabel:
        totalScanned > 0
          ? `${Math.round((suspiciousCount / totalScanned) * 100)}% of total scans`
          : '0% of total scans',
      accent: 'text-amber-400',
    },
    {
      label: 'High-Risk Threats',
      value: highRiskCount,
      sublabel: `${records.filter((r) => r.riskLevel === 'High' && r.alertStatus !== 'Resolved').length} active requiring review`,
      accent: 'text-rose-400',
    },
    {
      label: 'Low-Risk Domains',
      value: lowRiskCount,
      sublabel:
        totalScanned > 0
          ? `${Math.round((lowRiskCount / totalScanned) * 100)}% verified or benign`
          : '0% verified or benign',
      accent: 'text-emerald-400',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI strip — gap-px hairline grid avoids uneven borders across breakpoints */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[#1B2D4F] rounded-xl border border-[#1B2D4F] overflow-hidden"
      >
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-[#0B1528] p-5 sm:p-6">
            <div className="text-xs font-medium text-[#8FA3BF]">{kpi.label}</div>
            <div className={`mt-2.5 font-mono text-3xl font-semibold tabular-nums tracking-tight ${kpi.accent}`}>
              {kpi.value}
            </div>
            <div className="mt-1.5 text-xs text-[#607491]">{kpi.sublabel}</div>
          </div>
        ))}
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Threat Distribution Donut */}
        <div className="lg:col-span-5 min-w-0 rounded-xl bg-[#0B1528] border border-[#1B2D4F] p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#E6EEF8]">Threat Distribution</h2>
              <p className="mt-1 text-xs text-[#8FA3BF]">
                Breakdown of sample and scanned domains by risk level
              </p>
            </div>
          </div>

          {totalScanned === 0 ? (
            <div className="mt-6 flex-1 min-h-[192px] flex flex-col items-center justify-center text-center gap-3">
              <p className="text-sm text-[#8FA3BF]">No scan records to chart yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors"
              >
                <ScanSearch className="w-3.5 h-3.5" />
                <span>Scan a Domain</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 flex-1 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center justify-center gap-6">
              <div className="relative w-48 h-48 shrink-0">
                <ResponsiveContainer width="100%" height={192}>
                  <PieChart>
                    <Pie
                      data={distributionData.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={82}
                      paddingAngle={distributionData.filter((d) => d.value > 0).length > 1 ? 3 : 0}
                      stroke="none"
                    >
                      {distributionData
                        .filter((d) => d.value > 0)
                        .map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F1C34',
                        border: '1px solid #27406B',
                        borderRadius: '8px',
                        color: '#E6EEF8',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#E6EEF8' }}
                      formatter={(value) => {
                        const numeric = Number(value ?? 0);
                        const pct = totalScanned > 0 ? Math.round((numeric / totalScanned) * 100) : 0;
                        return [`${numeric} (${pct}%)`, 'Domains'];
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-mono text-2xl font-semibold text-[#E6EEF8] tabular-nums">
                    {totalScanned}
                  </span>
                  <span className="text-[11px] text-[#8FA3BF]">Scanned</span>
                </div>
              </div>

              <div className="w-full max-w-[200px] space-y-3.5">
                {distributionData.map((item) => {
                  const pct = totalScanned > 0 ? Math.round((item.value / totalScanned) * 100) : 0;
                  return (
                    <div key={item.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[#CBD5E1] font-medium">{item.name}</span>
                        <span className="font-mono text-xs tabular-nums text-[#E6EEF8]">
                          {item.value} · {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#1B2D4F] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Scan Activity Over Time */}
        <div className="lg:col-span-7 min-w-0 rounded-xl bg-[#0B1528] border border-[#1B2D4F] p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#E6EEF8]">Weekly Scan Activity</h2>
              <p className="mt-1 text-xs text-[#8FA3BF]">
                Illustrative sample baseline updated with your session scans
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#8FA3BF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-cyan-400 inline-block" aria-hidden="true" />
                Total Scans
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-rose-400 inline-block" aria-hidden="true" />
                Suspicious
              </span>
            </div>
          </div>

          <div className="mt-6 h-60 w-full min-w-0">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={activityData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalScansGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="suspiciousGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1B2D4F" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#8FA3BF', fontSize: 12 }}
                  axisLine={{ stroke: '#1B2D4F' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#8FA3BF', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1C34',
                    border: '1px solid #27406B',
                    borderRadius: '8px',
                    color: '#E6EEF8',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="totalScans"
                  name="Total Scans"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fill="url(#totalScansGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="suspiciousCount"
                  name="Suspicious"
                  stroke="#F43F5E"
                  strokeWidth={2}
                  fill="url(#suspiciousGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Recent Alerts & Recent Scan Activity */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Threat Alerts */}
        <div className="xl:col-span-6 min-w-0 rounded-xl bg-[#0B1528] border border-[#1B2D4F] overflow-hidden flex flex-col">
          <div className="px-5 sm:px-6 py-4 border-b border-[#1B2D4F] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#E6EEF8]">Recent Threat Alerts</h2>
              <p className="mt-0.5 text-xs text-[#8FA3BF]">Latest medium and high-risk flagged records</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentAlerts.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8FA3BF]">
              No suspicious domains flagged yet. Scan a domain to inspect sample alerts.
            </div>
          ) : (
            <div className="divide-y divide-[#1B2D4F]">
              {recentAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onInspectRecord(alert)}
                  className="w-full px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#0F1C34] transition-colors focus-visible:outline-none focus-visible:bg-[#0F1C34]"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-sm text-[#E6EEF8] truncate">{alert.domain}</div>
                    <div className="mt-1 text-xs text-[#8FA3BF] flex flex-wrap items-center gap-2">
                      <span>{alert.matchedBank}</span>
                      <span aria-hidden="true">·</span>
                      <span className={getAlertStatusColor(alert.alertStatus ?? 'Open')}>
                        {alert.alertStatus ?? 'Open'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(alert.scannedAt)}</span>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <ScoreMeter score={alert.riskScore} level={alert.riskLevel} compact />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Scan Activity */}
        <div className="xl:col-span-6 min-w-0 rounded-xl bg-[#0B1528] border border-[#1B2D4F] overflow-hidden flex flex-col">
          <div className="px-5 sm:px-6 py-4 border-b border-[#1B2D4F] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#E6EEF8]">Recent Scan Activity</h2>
              <p className="mt-0.5 text-xs text-[#8FA3BF]">Latest domain lookups and classifications</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Full history</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentScans.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#8FA3BF]">No domains scanned yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
              >
                <ScanSearch className="w-4 h-4" />
                <span>Start First Scan</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1B2D4F] text-xs font-medium text-[#8FA3BF]">
                    <th className="py-2.5 px-5 sm:px-6 font-medium">Domain</th>
                    <th className="py-2.5 px-3 font-medium">Risk Level</th>
                    <th className="py-2.5 px-5 sm:px-6 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2D4F]">
                  {recentScans.map((scan) => (
                    <tr
                      key={scan.id}
                      onClick={() => onInspectRecord(scan)}
                      className="hover:bg-[#0F1C34] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5 sm:px-6 max-w-[240px]">
                        <div className="font-mono text-sm text-[#E6EEF8] truncate">{scan.domain}</div>
                        <div className="text-xs text-[#607491] truncate">{scan.matchedBank}</div>
                      </td>
                      <td className="py-3 px-3">
                        <RiskLabel level={scan.riskLevel} className="text-xs" />
                      </td>
                      <td className="py-3 px-5 sm:px-6 text-right font-mono text-xs text-[#8FA3BF] tabular-nums whitespace-nowrap">
                        {formatRelativeTime(scan.scannedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
