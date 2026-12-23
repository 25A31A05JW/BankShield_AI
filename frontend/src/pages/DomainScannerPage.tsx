import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Loader2,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { PageId, ScanRecord } from '../types/security';
import { DEMO_SCAN_INPUTS } from '../data/seedData';
import {
  getApiBaseUrl,
  getApiEndpoint,
  mapApiResponseToRecord,
  scanDomainApi,
  toContractPayload,
} from '../services/api';
import { getRiskPalette } from '../utils/formatters';
import { RiskGauge } from '../components/RiskGauge';
import { RiskLabel } from '../components/RiskLabel';

interface DomainScannerPageProps {
  apiBaseUrl: string;
  initialDomain?: string;
  onClearInitialDomain?: () => void;
  onScanComplete: (record: ScanRecord) => void;
  onNavigate: (page: PageId) => void;
  onOpenApiModal: () => void;
}

const SCAN_STAGES = [
  'Normalizing URL and extracting hostname',
  'Matching against official banking directory',
  'Checking typosquatting and homoglyph substitutions',
  'Generating risk assessment summary',
];

export function DomainScannerPage({
  apiBaseUrl,
  initialDomain,
  onClearInitialDomain,
  onScanComplete,
  onNavigate,
  onOpenApiModal,
}: DomainScannerPageProps) {
  const [domainInput, setDomainInput] = useState(initialDomain ?? '');
  const [isScanning, setIsScanning] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [resultNotice, setResultNotice] = useState<string | undefined>(undefined);
  const [copiedJson, setCopiedJson] = useState(false);
  const [showPayload, setShowPayload] = useState(false);

  const runScan = async (target: string) => {
    const trimmed = target.trim();
    if (!trimmed) {
      setError('Enter a domain name or full URL to begin scanning.');
      return;
    }

    setError(null);
    setResult(null);
    setResultNotice(undefined);
    setIsScanning(true);
    setStageIndex(0);

    const stageInterval = window.setInterval(() => {
      setStageIndex((prev) => (prev < SCAN_STAGES.length - 1 ? prev + 1 : prev));
    }, 280);

    const startTime = Date.now();

    try {
      const outcome = await scanDomainApi(trimmed, { apiBaseUrl });
      const elapsed = Date.now() - startTime;
      const minDuration = 1150;
      if (elapsed < minDuration) {
        await new Promise((resolve) => setTimeout(resolve, minDuration - elapsed));
      }

      const record = mapApiResponseToRecord(outcome.response, outcome.source, trimmed);
      setResult(record);
      setResultNotice(outcome.notice);
      onScanComplete(record);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Enter a valid domain name or URL (for example, chase-verify.xyz or https://chase.com/login).';
      setError(message);
    } finally {
      window.clearInterval(stageInterval);
      setIsScanning(false);
    }
  };

  useEffect(() => {
    if (initialDomain) {
      setDomainInput(initialDomain);
      void runScan(initialDomain);
      onClearInitialDomain?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDomain]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runScan(domainInput);
  };

  const handleCopyJson = () => {
    if (!result) return;
    navigator.clipboard
      .writeText(JSON.stringify(toContractPayload(result), null, 2))
      .catch(() => {});
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleReset = () => {
    setDomainInput('');
    setResult(null);
    setResultNotice(undefined);
    setError(null);
    setShowPayload(false);
  };

  const palette = result ? getRiskPalette(result.riskLevel) : null;
  const endpointUrl = getApiEndpoint(apiBaseUrl);
  const usingExternalFlask = Boolean(getApiBaseUrl(apiBaseUrl));

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Scanner Input Card */}
      <section className="rounded-xl bg-[#0B1528] border border-[#1B2D4F] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-bold text-[#E6EEF8] text-balance">
              Inspect any banking URL or domain
            </h2>
            <p className="mt-2 text-sm text-[#8FA3BF] leading-relaxed">
              Accepts plain domains (<span className="font-mono text-[#CBD5E1]">chase.com</span>) or full URLs (<span className="font-mono text-[#CBD5E1]">https://example.com/login</span>). Results are simulated using sample mock heuristics until a Python Flask backend is connected.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenApiModal}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#1B2D4F] bg-[#060D1A] hover:bg-[#132340] text-xs font-medium text-[#CBD5E1] hover:text-[#E6EEF8] transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <Code2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>{usingExternalFlask ? 'Flask Connected' : 'Connect Flask API'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6">
          <label htmlFor="domain-input" className="sr-only">
            Domain or URL
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <ScanSearch
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#607491]"
                aria-hidden="true"
              />
              <input
                id="domain-input"
                type="text"
                value={domainInput}
                onChange={(e) => {
                  setDomainInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="https://chase-secure-verify.xyz/login or hdfcbank.com"
                disabled={isScanning}
                autoComplete="off"
                spellCheck={false}
                className="w-full pl-11 pr-10 py-3 rounded-lg bg-[#060D1A] border border-[#1B2D4F] font-mono text-sm text-[#E6EEF8] placeholder:text-[#607491] focus:outline-none focus:border-cyan-400 disabled:opacity-60 transition-colors"
              />
              {domainInput && !isScanning && (
                <button
                  type="button"
                  onClick={() => {
                    setDomainInput('');
                    setError(null);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#607491] hover:text-[#E6EEF8] transition-colors"
                  aria-label="Clear input"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isScanning}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/60 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <ScanSearch className="w-4 h-4" />
                  <span>Scan Domain</span>
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 px-4 py-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300 flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick demo sample inputs */}
        <div className="mt-6 pt-5 border-t border-[#1B2D4F] flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs">
          <span className="text-[#607491] font-medium">Sample inputs:</span>
          {DEMO_SCAN_INPUTS.map((sample) => (
            <button
              key={sample.domain}
              type="button"
              disabled={isScanning}
              onClick={() => {
                setDomainInput(sample.domain);
                void runScan(sample.domain);
              }}
              className="font-mono text-cyan-400 hover:text-cyan-300 underline decoration-cyan-500/30 hover:decoration-cyan-300 underline-offset-4 transition-colors disabled:opacity-50 text-left break-all"
            >
              {sample.domain}
            </button>
          ))}
        </div>
      </section>

      {/* Scanning Animation State */}
      {isScanning && (
        <section
          aria-live="polite"
          className="relative overflow-hidden rounded-xl bg-[#0B1528] border border-[#1B2D4F] p-8 sm:p-10 text-center"
        >
          <div
            className="pointer-events-none absolute inset-x-0 h-20 bg-gradient-to-b from-transparent via-cyan-400/10 to-transparent animate-scan-sweep"
            aria-hidden="true"
          />
          <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-[#1B2D4F]" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-cyan-400 border-r-blue-500 animate-rotate-slow" />
            <ScanSearch className="w-7 h-7 text-cyan-400" />
          </div>
          <h3 className="mt-5 text-base font-semibold text-[#E6EEF8] break-all">
            Analyzing {domainInput.trim()}
          </h3>
          <p className="mt-1.5 text-sm text-cyan-300">{SCAN_STAGES[stageIndex]}</p>

          <div className="mt-6 max-w-md mx-auto grid grid-cols-4 gap-2">
            {SCAN_STAGES.map((stage, idx) => (
              <div
                key={stage}
                className={`h-1 rounded-full transition-colors duration-300 ${
                  idx <= stageIndex ? 'bg-cyan-400' : 'bg-[#1B2D4F]'
                }`}
              />
            ))}
          </div>
        </section>
      )}

      {/* Color-coded Result Panel */}
      {result && !isScanning && palette && (
        <section
          className={`rounded-xl bg-[#0B1528] border ${palette.softBorder} p-6 sm:p-8 animate-fade-in`}
        >
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8 pb-6 border-b border-[#1B2D4F]">
            <RiskGauge score={result.riskScore} level={result.riskLevel} size={184} />

            <div className="flex-1 w-full text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1">
                <RiskLabel level={result.riskLevel} className="text-sm" />
                <span aria-hidden="true" className="text-[#607491]">
                  ·
                </span>
                <span className={`text-xs font-medium ${result.source === 'flask' ? 'text-cyan-300' : 'text-[#8FA3BF]'}`}>
                  {result.source === 'flask' ? 'Live Flask API response' : 'Sample mock analysis'}
                </span>
                <span aria-hidden="true" className="text-[#607491]">
                  ·
                </span>
                <span className="text-xs text-[#8FA3BF]">Added to Scan History</span>
              </div>

              <h3 className="mt-2 font-mono text-xl sm:text-2xl font-semibold text-[#E6EEF8] break-all">
                {result.domain}
              </h3>

              {result.inputUrl && (
                <p className="mt-1 text-xs text-[#8FA3BF] break-all">
                  Parsed from URL: <span className="font-mono text-[#CBD5E1]">{result.inputUrl}</span>
                </p>
              )}

              {resultNotice && (
                <p className="mt-2.5 text-xs text-amber-300/90 leading-relaxed">
                  {resultNotice}
                </p>
              )}

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#1B2D4F] text-left">
                <div>
                  <div className="text-xs text-[#8FA3BF]">Matched Bank</div>
                  <div className="mt-1 text-base font-semibold text-[#E6EEF8]">
                    {result.matchedBank}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#8FA3BF]">Official Reference Domain</div>
                  <div className="mt-1 font-mono text-sm text-cyan-300">
                    {result.officialDomain ?? 'No bank domain matched'}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#1B2D4F] bg-[#060D1A] hover:bg-[#132340] text-xs font-medium text-[#E6EEF8] transition-colors whitespace-nowrap"
                >
                  {copiedJson ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedJson ? 'JSON Copied' : 'Copy JSON Response'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPayload((prev) => !prev)}
                  className="px-3.5 py-2 rounded-lg border border-[#1B2D4F] text-xs font-medium text-[#CBD5E1] hover:text-[#E6EEF8] hover:bg-[#132340] transition-colors whitespace-nowrap"
                >
                  {showPayload ? 'Hide API Payload' : 'View API Payload'}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1B2D4F] text-xs font-medium text-[#CBD5E1] hover:text-[#E6EEF8] hover:bg-[#132340] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Scan Another</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate(result.riskLevel === 'Low' ? 'history' : 'alerts')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap px-2 py-2"
                >
                  <span>{result.riskLevel === 'Low' ? 'View in History' : 'Open Threat Alerts'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Detection Reasons */}
          <div className="mt-6">
            <h4 className="text-sm font-semibold text-[#E6EEF8] mb-3.5 flex items-center gap-2">
              {result.riskLevel === 'High' ? (
                <ShieldAlert className="w-4 h-4 text-rose-400" />
              ) : result.riskLevel === 'Medium' ? (
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              )}
              <span>
                {result.source === 'flask'
                  ? result.riskLevel === 'Low'
                    ? 'Verification Summary'
                    : 'Reasons for Suspicious Detection'
                  : result.riskLevel === 'Low'
                    ? 'Sample Verification Notes (Mock Data)'
                    : 'Sample Detection Reasons (Mock Data)'}
              </span>
            </h4>
            <ul className="divide-y divide-[#1B2D4F]">
              {result.reasons.map((reason, idx) => (
                <li key={idx} className="py-3 flex items-start gap-3.5 text-sm text-[#CBD5E1] leading-relaxed">
                  <span className={`font-mono text-xs font-medium tabular-nums mt-0.5 shrink-0 ${palette.text}`}>
                    0{idx + 1}.
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Expandable Flask API Payload Inspector */}
          {showPayload && (
            <div className="mt-6 pt-5 border-t border-[#1B2D4F] grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
              <div>
                <div className="text-xs font-medium text-[#8FA3BF] mb-2">
                  Request · POST {endpointUrl}
                </div>
                <pre className="p-3.5 rounded-lg bg-[#060D1A] border border-[#1B2D4F] font-mono text-xs text-cyan-200 overflow-x-auto">
                  {JSON.stringify({ domain: result.domain }, null, 2)}
                </pre>
              </div>
              <div>
                <div className="text-xs font-medium text-[#8FA3BF] mb-2">
                  Response JSON Contract
                </div>
                <pre className="p-3.5 rounded-lg bg-[#060D1A] border border-[#1B2D4F] font-mono text-xs text-[#CBD5E1] overflow-x-auto">
                  {JSON.stringify(toContractPayload(result), null, 2)}
                </pre>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
