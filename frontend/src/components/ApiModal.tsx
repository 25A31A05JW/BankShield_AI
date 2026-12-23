import { useEffect, useState } from 'react';
import { Check, Copy, Loader2, X } from 'lucide-react';
import { testApiConnection } from '../services/api';

interface ApiModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiBaseUrl: string;
  onSaveApiBaseUrl: (url: string) => void;
}

const FLASK_SNIPPET = `from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route("/api/scan", methods=["POST"])
def scan_domain():
    data = request.get_json(silent=True) or {}
    domain = data.get("domain", "").strip().lower()
    if not domain:
        return jsonify({"error": "Domain is required"}), 400

    # Replace with your ML / heuristic detection logic
    return jsonify({
        "domain": domain,
        "matched_bank": "Chase Bank",
        "risk_score": 88,
        "risk_level": "High",
        "reasons": [
            "Lookalike domain outside chase.com",
            "Suspicious top-level domain (.xyz)"
        ]
    })`;

const SAMPLE_RESPONSE = `{
  "domain": "chase-secure-verify.xyz",
  "matched_bank": "Chase Bank",
  "risk_score": 94,
  "risk_level": "High",
  "reasons": [
    "Impersonates Chase Bank outside chase.com",
    "Uses high-risk top-level domain (.xyz)"
  ]
}`;

export function ApiModal({ isOpen, onClose, apiBaseUrl, onSaveApiBaseUrl }: ApiModalProps) {
  const [draftUrl, setDraftUrl] = useState(apiBaseUrl);
  const [copiedCode, setCopiedCode] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftUrl(apiBaseUrl);
      setTestResult(null);
    }
  }, [isOpen, apiBaseUrl]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveApiBaseUrl(draftUrl.trim().replace(/\/+$/, ''));
    onClose();
  };

  const handleReset = () => {
    setDraftUrl('');
    onSaveApiBaseUrl('');
    setTestResult(null);
    onClose();
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const outcome = await testApiConnection(draftUrl.trim());
    setTestResult(outcome);
    setTesting(false);
  };

  const copySnippet = () => {
    navigator.clipboard.writeText(FLASK_SNIPPET).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#0B1528] border border-[#1B2D4F] p-6 animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1B2D4F]">
          <div>
            <h2 id="api-modal-title" className="text-lg font-bold text-[#E6EEF8]">
              Flask REST API Integration
            </h2>
            <p className="mt-1 text-sm text-[#8FA3BF]">
              Point the scanner to your Python Flask backend or leave blank to use sample mock heuristics.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8FA3BF] hover:text-[#E6EEF8] hover:bg-[#132340]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <label htmlFor="flask-base-url" className="block text-sm font-medium text-[#E6EEF8] mb-2">
              API Base URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="flask-base-url"
                type="url"
                value={draftUrl}
                onChange={(e) => {
                  setDraftUrl(e.target.value);
                  setTestResult(null);
                }}
                placeholder="http://localhost:5000"
                className="flex-1 rounded-lg bg-[#060D1A] border border-[#1B2D4F] px-3.5 py-2.5 font-mono text-sm text-[#E6EEF8] placeholder:text-[#607491] focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                disabled={testing}
                onClick={handleTest}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#1B2D4F] bg-[#060D1A] hover:bg-[#132340] disabled:opacity-60 text-sm font-medium text-[#E6EEF8] transition-colors whitespace-nowrap shrink-0"
              >
                {testing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Test</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
              >
                Save Endpoint
              </button>
            </div>
            <p className="mt-2 text-xs text-[#8FA3BF]">
              Active target:{' '}
              <span className="font-mono text-cyan-300">
                POST {draftUrl.trim() ? `${draftUrl.trim().replace(/\/+$/, '')}/api/scan` : '/api/scan'}
              </span>
            </p>
            {testResult && (
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  testResult.ok ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {testResult.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#1B2D4F]">
            <div>
              <h3 className="text-xs font-medium text-[#8FA3BF] mb-2">Expected Request JSON</h3>
              <pre className="p-3.5 rounded-lg bg-[#060D1A] border border-[#1B2D4F] font-mono text-xs text-cyan-200 overflow-x-auto">
{`{
  "domain": "chase-secure-verify.xyz"
}`}
              </pre>
            </div>
            <div>
              <h3 className="text-xs font-medium text-[#8FA3BF] mb-2">Expected Response JSON</h3>
              <pre className="p-3.5 rounded-lg bg-[#060D1A] border border-[#1B2D4F] font-mono text-xs text-[#CBD5E1] overflow-x-auto">
                {SAMPLE_RESPONSE}
              </pre>
            </div>
          </div>

          <div className="pt-4 border-t border-[#1B2D4F]">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-[#E6EEF8]">Starter Python Flask Handler</h3>
              <button
                type="button"
                onClick={copySnippet}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-lg bg-[#060D1A] border border-[#1B2D4F] font-mono text-xs text-[#CBD5E1] overflow-x-auto leading-relaxed">
              {FLASK_SNIPPET}
            </pre>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#1B2D4F] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="text-sm text-[#8FA3BF] hover:text-[#E6EEF8] transition-colors whitespace-nowrap"
          >
            Use Sample Preview Endpoint
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#1B2D4F] text-sm font-medium text-[#E6EEF8] hover:bg-[#132340] transition-colors whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
