import { useState } from 'react';
import { Check, Copy, RotateCw, X } from 'lucide-react';
import type { AlertStatus, ScanRecord } from '../types/security';
import { formatDateTime } from '../utils/formatters';
import { toContractPayload } from '../services/api';
import { RiskGauge } from './RiskGauge';
import { RiskLabel } from './RiskLabel';

interface RecordDetailModalProps {
  record: ScanRecord | null;
  onClose: () => void;
  onRescan: (domain: string) => void;
  onUpdateAlertStatus?: (id: string, status: AlertStatus) => void;
}

export function RecordDetailModal({
  record,
  onClose,
  onRescan,
  onUpdateAlertStatus,
}: RecordDetailModalProps) {
  const [copiedJson, setCopiedJson] = useState(false);

  if (!record) return null;

  const handleCopyJson = () => {
    const json = JSON.stringify(toContractPayload(record), null, 2);
    navigator.clipboard.writeText(json).catch(() => {});
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#0B1528] border border-[#1B2D4F] p-6 animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1B2D4F]">
          <div className="min-w-0">
            <h2
              id="record-detail-title"
              className="font-mono text-base sm:text-lg font-semibold text-[#E6EEF8] break-all"
            >
              {record.domain}
            </h2>
            {record.inputUrl && (
              <p className="mt-1 font-mono text-xs text-[#607491] break-all">
                Input: {record.inputUrl}
              </p>
            )}
            <p className="mt-1 text-xs text-[#8FA3BF] flex flex-wrap items-center gap-2">
              <span>Scanned {formatDateTime(record.scannedAt)}</span>
              <span aria-hidden="true">·</span>
              <RiskLabel level={record.riskLevel} />
              <span aria-hidden="true">·</span>
              <span className={record.source === 'flask' ? 'text-cyan-300' : 'text-[#8FA3BF]'}>
                {record.source === 'flask' ? 'Flask API response' : 'Sample mock analysis'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8FA3BF] hover:text-[#E6EEF8] hover:bg-[#132340] shrink-0"
            aria-label="Close report"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center gap-8">
          <RiskGauge score={record.riskScore} level={record.riskLevel} size={156} />

          <div className="flex-1 w-full space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#1B2D4F]">
              <div>
                <div className="text-xs text-[#8FA3BF]">Matched Bank</div>
                <div className="mt-1 text-sm font-semibold text-[#E6EEF8]">{record.matchedBank}</div>
              </div>
              <div>
                <div className="text-xs text-[#8FA3BF]">Official Domain</div>
                <div className="mt-1 font-mono text-sm text-cyan-300">
                  {record.officialDomain ?? 'Not applicable'}
                </div>
              </div>
            </div>

            {record.riskLevel !== 'Low' && onUpdateAlertStatus && (
              <div>
                <label htmlFor="modal-alert-status" className="block text-xs text-[#8FA3BF] mb-1.5">
                  Alert Status
                </label>
                <select
                  id="modal-alert-status"
                  value={record.alertStatus ?? 'Open'}
                  onChange={(e) => onUpdateAlertStatus(record.id, e.target.value as AlertStatus)}
                  className="w-full sm:w-56 rounded-lg bg-[#060D1A] border border-[#1B2D4F] px-3 py-2 text-sm text-[#E6EEF8] focus:outline-none focus:border-cyan-400"
                >
                  <option value="Open">Open</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#1B2D4F]">
          <h3 className="text-sm font-semibold text-[#E6EEF8] mb-3">Detection Findings</h3>
          <ul className="space-y-2.5">
            {record.reasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-[#CBD5E1] leading-relaxed">
                <span className="font-mono text-xs text-cyan-400 mt-0.5 tabular-nums shrink-0">
                  0{idx + 1}.
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 pt-4 border-t border-[#1B2D4F] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#1B2D4F] text-sm font-medium text-[#E6EEF8] hover:bg-[#132340] transition-colors whitespace-nowrap"
          >
            {copiedJson ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copiedJson ? 'Copied JSON' : 'Copy JSON Response'}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onRescan(record.domain);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <RotateCw className="w-4 h-4" />
              <span>Re-scan Domain</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
