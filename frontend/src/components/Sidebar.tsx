import {
  AlertTriangle,
  Building2,
  Code2,
  History,
  LayoutDashboard,
  ScanSearch,
  X,
} from 'lucide-react';
import type { PageId } from '../types/security';
import { ShieldLogo } from './ShieldLogo';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  openAlertsCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onOpenApiModal: () => void;
  apiBaseUrl: string;
}

const NAV_ITEMS: { id: PageId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'scanner', label: 'Domain Scanner', icon: ScanSearch },
  { id: 'alerts', label: 'Threat Alerts', icon: AlertTriangle },
  { id: 'history', label: 'Scan History', icon: History },
  { id: 'directory', label: 'Bank Directory', icon: Building2 },
];

export function Sidebar({
  activePage,
  onSelectPage,
  openAlertsCount,
  isOpenMobile,
  onCloseMobile,
  onOpenApiModal,
  apiBaseUrl,
}: SidebarProps) {
  const handleNav = (id: PageId) => {
    onSelectPage(id);
    onCloseMobile();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[252px] bg-[#091222] border-r border-[#1B2D4F] flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#1B2D4F] shrink-0">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
          >
            <ShieldLogo className="w-8 h-8 shrink-0" />
            <span className="font-display font-bold text-[15px] tracking-tight text-[#E6EEF8] whitespace-nowrap">
              CyberBank Shield
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-md text-[#8FA3BF] hover:text-[#E6EEF8] hover:bg-[#132340]"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isActive
                    ? 'bg-[#132340] text-cyan-300 border border-[#23406F]'
                    : 'text-[#8FA3BF] border border-transparent hover:text-[#E6EEF8] hover:bg-[#0F1C34]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-[#607491]'}`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                {id === 'alerts' && openAlertsCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-rose-400 font-medium">
                    {openAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Flask API Integration trigger */}
        <div className="p-4 border-t border-[#1B2D4F] shrink-0">
          <button
            type="button"
            onClick={() => {
              onOpenApiModal();
              onCloseMobile();
            }}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1528] border border-[#1B2D4F] hover:border-cyan-500/50 hover:bg-[#0F1C34] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-[#E6EEF8]">
              <Code2 className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Flask API Settings</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-[#8FA3BF] truncate">
              POST {apiBaseUrl ? `${apiBaseUrl}/api/scan` : '/api/scan'}
            </p>
          </button>
        </div>
      </aside>
    </>
  );
}
