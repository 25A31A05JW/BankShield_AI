import { useEffect, useMemo, useState } from 'react';
import { Menu, ScanSearch } from 'lucide-react';
import type { AlertStatus, DailyActivityPoint, PageId, ScanRecord } from './types/security';
import { BASE_ACTIVITY_SERIES, INITIAL_SCAN_RECORDS } from './data/seedData';
import { Sidebar } from './components/Sidebar';
import { ApiModal } from './components/ApiModal';
import { RecordDetailModal } from './components/RecordDetailModal';
import { DashboardPage } from './pages/DashboardPage';
import { DomainScannerPage } from './pages/DomainScannerPage';
import { ThreatAlertsPage } from './pages/ThreatAlertsPage';
import { ScanHistoryPage } from './pages/ScanHistoryPage';
import { BankDirectoryPage } from './pages/BankDirectoryPage';

const STORAGE_KEY_RECORDS = 'cyberbank_shield_records_v1';
const STORAGE_KEY_API_URL = 'cyberbank_shield_api_url_v1';

const PAGE_META: Record<PageId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Security Dashboard',
    subtitle: 'Overview of sample and scanned domains, risk distribution, and alert triage activity.',
  },
  scanner: {
    title: 'Domain Scanner',
    subtitle: 'Analyze domain names and full URLs using sample mock checks or your connected Python Flask API.',
  },
  alerts: {
    title: 'Threat Alerts',
    subtitle: 'Review and triage medium- and high-risk flagged records (sample mock data until Flask is connected).',
  },
  history: {
    title: 'Scan History',
    subtitle: 'Search, filter, sort, export, and manage previously scanned domains.',
  },
  directory: {
    title: 'Bank Directory',
    subtitle: 'Verified reference list of official banking institution names and domains.',
  },
};

function loadInitialRecords(): ScanRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        return parsed as ScanRecord[];
      }
    }
  } catch {
    // Fallback to initial seed data
  }
  return INITIAL_SCAN_RECORDS;
}

function loadInitialApiUrl(): string {
  try {
    return localStorage.getItem(STORAGE_KEY_API_URL) ?? '';
  } catch {
    return '';
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [records, setRecords] = useState<ScanRecord[]>(loadInitialRecords);
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(loadInitialApiUrl);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [pendingScanDomain, setPendingScanDomain] = useState<string | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_API_URL, apiBaseUrl);
    } catch {
      // Ignore storage errors
    }
  }, [apiBaseUrl]);

  const openAlertsCount = useMemo(
    () =>
      records.filter(
        (r) => (r.riskLevel === 'High' || r.riskLevel === 'Medium') && (r.alertStatus ?? 'Open') !== 'Resolved'
      ).length,
    [records]
  );

  // Add session scans dynamically onto the final "Today" bar of the weekly activity chart
  const activityData: DailyActivityPoint[] = useMemo(() => {
    const baseIds = new Set(INITIAL_SCAN_RECORDS.map((r) => r.id));
    const newRecords = records.filter((r) => !baseIds.has(r.id));
    const newSuspicious = newRecords.filter((r) => r.riskLevel !== 'Low').length;

    return BASE_ACTIVITY_SERIES.map((point, idx) =>
      idx === BASE_ACTIVITY_SERIES.length - 1
        ? {
            ...point,
            totalScans: point.totalScans + newRecords.length,
            suspiciousCount: point.suspiciousCount + newSuspicious,
          }
        : point
    );
  }, [records]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedRecordId) ?? null,
    [records, selectedRecordId]
  );

  const handleScanComplete = (newRecord: ScanRecord) => {
    setRecords((prev) => [newRecord, ...prev]);
  };

  const handleUpdateAlertStatus = (id: string, status: AlertStatus) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, alertStatus: status } : r))
    );
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (selectedRecordId === id) {
      setSelectedRecordId(null);
    }
  };

  const handleResetSampleData = () => {
    setRecords(INITIAL_SCAN_RECORDS);
    setSelectedRecordId(null);
  };

  const handleTriggerScan = (domain: string) => {
    setPendingScanDomain(domain);
    setActivePage('scanner');
  };

  const pageMeta = PAGE_META[activePage];

  return (
    <div className="min-h-screen bg-[#060D1A] text-[#E6EEF8] flex">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        openAlertsCount={openAlertsCount}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onOpenApiModal={() => setIsApiModalOpen(true)}
        apiBaseUrl={apiBaseUrl}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-[252px]">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-[#060D1A]/90 backdrop-blur-md border-b border-[#1B2D4F] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#8FA3BF] hover:text-[#E6EEF8] hover:bg-[#0F1C34]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#E6EEF8] truncate">
              {pageMeta.title}
            </h1>
          </div>

          {activePage !== 'scanner' && (
            <button
              type="button"
              onClick={() => setActivePage('scanner')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <ScanSearch className="w-4 h-4" />
              <span>Scan Domain</span>
            </button>
          )}
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1400px] w-full mx-auto">
          <p className="text-sm text-[#8FA3BF] mb-6">{pageMeta.subtitle}</p>

          {activePage === 'dashboard' && (
            <DashboardPage
              records={records}
              activityData={activityData}
              onNavigate={setActivePage}
              onInspectRecord={(r) => setSelectedRecordId(r.id)}
            />
          )}

          {activePage === 'scanner' && (
            <DomainScannerPage
              apiBaseUrl={apiBaseUrl}
              initialDomain={pendingScanDomain}
              onClearInitialDomain={() => setPendingScanDomain(undefined)}
              onScanComplete={handleScanComplete}
              onNavigate={setActivePage}
              onOpenApiModal={() => setIsApiModalOpen(true)}
            />
          )}

          {activePage === 'alerts' && (
            <ThreatAlertsPage
              records={records}
              onUpdateStatus={handleUpdateAlertStatus}
              onInspectRecord={(r) => setSelectedRecordId(r.id)}
              onRescan={handleTriggerScan}
            />
          )}

          {activePage === 'history' && (
            <ScanHistoryPage
              records={records}
              onInspectRecord={(r) => setSelectedRecordId(r.id)}
              onRescan={handleTriggerScan}
              onDeleteRecord={handleDeleteRecord}
              onResetSampleData={handleResetSampleData}
            />
          )}

          {activePage === 'directory' && (
            <BankDirectoryPage onTestScanDomain={handleTriggerScan} />
          )}
        </main>
      </div>

      {/* Modals */}
      <ApiModal
        isOpen={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
        apiBaseUrl={apiBaseUrl}
        onSaveApiBaseUrl={setApiBaseUrl}
      />

      <RecordDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecordId(null)}
        onRescan={handleTriggerScan}
        onUpdateAlertStatus={handleUpdateAlertStatus}
      />
    </div>
  );
}
