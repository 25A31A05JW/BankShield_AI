import type { RiskLevel, ScanApiResponse, ScanRecord, ScanSource } from '../types/security';
import { OFFICIAL_BANK_DIRECTORY } from '../data/banks';

const DEFAULT_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getApiBaseUrl(customBaseUrl?: string): string {
  return (customBaseUrl !== undefined ? customBaseUrl : DEFAULT_API_BASE).replace(/\/+$/, '');
}

export function getApiEndpoint(customBaseUrl?: string): string {
  const base = getApiBaseUrl(customBaseUrl);
  return `${base}/api/scan`;
}

/**
 * Accepts domain names, subdomains, paths, protocol-relative URLs,
 * and full HTTP/HTTPS URLs and extracts a clean normalized hostname.
 */
export function cleanDomainForDisplay(rawInput: string): string {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) return '';

  // Reject whitespace inside a single hostname/URL
  if (/\s/.test(trimmed)) return '';

  let candidate = trimmed;
  if (candidate.startsWith('//')) {
    candidate = `https:${candidate}`;
  } else if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.replace(/\.+$/, '');
    return host;
  } catch {
    return trimmed
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
      .replace(/^\/\//, '')
      .replace(/^[^@/]*@/, '')
      .split(/[/?#]/)[0]
      .split(':')[0]
      .replace(/\.+$/, '');
  }
}

export function isValidDomainOrIp(host: string): boolean {
  if (!host || host.length > 253 || !host.includes('.')) return false;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
    return host.split('.').every((octet) => {
      const n = Number(octet);
      return Number.isInteger(n) && n >= 0 && n <= 255;
    });
  }
  const labels = host.split('.');
  if (labels.some((label) => !label || label.length > 63)) return false;
  if (labels.some((label) => label.startsWith('-') || label.endsWith('-'))) return false;
  return labels.every((label) => /^[a-z0-9-]+$/i.test(label));
}

const HIGH_RISK_TLDS = new Set([
  'xyz', 'top', 'click', 'loan', 'zip', 'tk', 'ml', 'ga', 'cf', 'gq',
  'icu', 'vip', 'buzz', 'work', 'support', 'security', 'rest', 'cyou',
  'monster', 'shop', 'online', 'site', 'live', 'info', 'club', 'link',
]);

const LURE_KEYWORDS = [
  'login', 'signin', 'verify', 'verification', 'secure', 'security',
  'alert', 'update', 'auth', 'authenticate', 'account', 'confirm',
  'unlock', 'suspend', 'suspended', 'billing', 'support', 'portal',
  'banking', 'password', 'reset', 'wallet', 'kyc', 'otp', 'recovery',
  'notice', 'warning', 'helpdesk', 'refund', 'urgent', 'freeze',
];

function normalizeHomoglyphs(value: string): string {
  return value
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's');
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

/**
 * Deterministic client-side mock analyzer used only as a fallback when no
 * external Python Flask backend is reachable. Results are clearly labeled
 * as sample mock data, never real threat detections.
 */
export function buildSampleMockScan(hostname: string): ScanApiResponse {
  const cleanHost = hostname.startsWith('www.') ? hostname.slice(4) : hostname;
  const scannedAt = new Date().toISOString();

  for (const bank of OFFICIAL_BANK_DIRECTORY) {
    if (cleanHost === bank.officialDomain || cleanHost.endsWith(`.${bank.officialDomain}`)) {
      const isSub = cleanHost !== bank.officialDomain;
      return {
        domain: hostname,
        matched_bank: bank.name,
        risk_score: isSub ? 8 : 4,
        risk_level: 'Low',
        official_domain: bank.officialDomain,
        scanned_at: scannedAt,
        reasons: [
          `Sample check: matches reference domain (${bank.officialDomain}) for ${bank.name}.`,
          isSub
            ? 'Sample check: appears to be a subdomain under the listed bank root domain.'
            : 'Sample check: no lookalike characters or lure keywords found in this hostname.',
          'Connect a Python Flask backend via POST /api/scan for live threat verification.',
        ],
      };
    }
  }

  const labels = cleanHost.split('.').filter(Boolean);
  const tld = labels[labels.length - 1] || '';
  const sld = labels.length >= 2 ? labels[labels.length - 2] : cleanHost;
  const subdomain = labels.length > 2 ? labels.slice(0, labels.length - 2).join('.') : '';
  const compactSld = sld.replace(/[^a-z0-9]/g, '');
  const normalizedSld = normalizeHomoglyphs(compactSld);
  const hasHomoglyphs = compactSld !== normalizedSld;

  let score = 0;
  const reasons: string[] = [];
  let matchedBank = OFFICIAL_BANK_DIRECTORY.find((bank) => {
    const slug = bank.officialDomain.split('.')[0];
    const tokens = [slug, ...bank.commonKeywords];
    return tokens.some(
      (token) =>
        token.length >= 3 &&
        (sld.includes(token) || subdomain.includes(token) || (hasHomoglyphs && normalizedSld.includes(token)))
    );
  });

  if (!matchedBank) {
    matchedBank = OFFICIAL_BANK_DIRECTORY.find((bank) => {
      const slug = bank.officialDomain.split('.')[0];
      const segments = sld.split('-').filter((seg) => seg.length >= 3);
      return [compactSld, normalizedSld, ...segments].some((cand) => {
        const dist = levenshteinDistance(cand, slug);
        return slug.length >= 4 && dist > 0 && dist <= (slug.length >= 7 ? 2 : 1);
      });
    });
  }

  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(cleanHost)) {
    score += 65;
    reasons.push('Sample check: hostname is a raw IPv4 address rather than a registered domain.');
  }

  if (cleanHost.includes('xn--')) {
    score += 42;
    reasons.push('Sample check: contains Punycode (IDN) prefix sometimes seen in homograph lookalikes.');
  }

  if (matchedBank) {
    if (hasHomoglyphs) {
      score += 48;
      reasons.push(`Sample check: character substitution resembles ${matchedBank.name} (${matchedBank.officialDomain}).`);
    } else if (subdomain.includes(matchedBank.officialDomain.split('.')[0])) {
      score += 46;
      reasons.push(`Sample check: brand keyword appears in a subdomain outside ${matchedBank.officialDomain}.`);
    } else {
      score += 36;
      reasons.push(`Sample check: resembles ${matchedBank.name} while using a different root domain than ${matchedBank.officialDomain}.`);
    }
  }

  if (HIGH_RISK_TLDS.has(tld)) {
    score += matchedBank ? 22 : 24;
    reasons.push(`Sample check: uses a top-level domain (.${tld}) commonly flagged in mock phishing heuristics.`);
  }

  const matchedKeywords = LURE_KEYWORDS.filter((kw) => cleanHost.includes(kw));
  if (matchedKeywords.length > 0) {
    score += Math.min(28, matchedKeywords.length * 12);
    reasons.push(`Sample check: contains account-related lure keywords (${matchedKeywords.slice(0, 4).join(', ')}).`);
  }

  const hyphenCount = (sld.match(/-/g) || []).length;
  if (hyphenCount >= 2) {
    score += 14;
    reasons.push(`Sample check: primary domain label contains ${hyphenCount} hyphens.`);
  } else if (hyphenCount === 1 && matchedBank) {
    score += 8;
    reasons.push('Sample check: pairs a brand keyword with a hyphenated modifier.');
  }

  if (labels.length >= 4) {
    score += 14;
    reasons.push(`Sample check: deep subdomain nesting (${labels.length} levels).`);
  }

  if (reasons.length === 0) {
    reasons.push('Sample check: no bank brand keywords or suspicious lexical patterns matched.');
    reasons.push('Connect a Python Flask backend via POST /api/scan for real threat verification.');
  }

  const finalScore = Math.max(0, Math.min(100, score));
  const riskLevel: RiskLevel = finalScore >= 70 ? 'High' : finalScore >= 35 ? 'Medium' : 'Low';

  return {
    domain: hostname,
    matched_bank: matchedBank ? matchedBank.name : 'None detected',
    risk_score: finalScore,
    risk_level: riskLevel,
    official_domain: matchedBank ? matchedBank.officialDomain : null,
    scanned_at: scannedAt,
    reasons,
  };
}

export interface ScanDomainOptions {
  apiBaseUrl?: string;
}

export interface ScanApiCallOutcome {
  response: ScanApiResponse;
  source: ScanSource;
  notice?: string;
}

/**
 * Sends POST /api/scan with JSON body { "domain": "<hostname>" }.
 * - When an external Python Flask base URL is configured and responds, source = "flask".
 * - When using the built-in local preview endpoint (or if an external Flask API is offline),
 *   source = "sample" so the UI honestly labels the result as simulated/sample data.
 */
export async function scanDomainApi(
  rawInput: string,
  options: ScanDomainOptions = {}
): Promise<ScanApiCallOutcome> {
  const baseUrl = getApiBaseUrl(options.apiBaseUrl);
  const endpoint = getApiEndpoint(options.apiBaseUrl);
  const cleaned = cleanDomainForDisplay(rawInput);

  if (!isValidDomainOrIp(cleaned)) {
    throw new Error(
      'Enter a valid domain name or URL (for example, chase-secure-verify.xyz or https://www.hdfcbank.com/login).'
    );
  }

  const hasCustomFlaskBackend = Boolean(baseUrl);

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ domain: cleaned }),
      signal: controller.signal,
    });

    window.clearTimeout(timeoutId);

    if (!res.ok) {
      const errorBody = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.status === 400 && errorBody?.error) {
        throw new Error(errorBody.error);
      }
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as Partial<ScanApiResponse>;
    if (
      typeof data.domain !== 'string' ||
      typeof data.risk_score !== 'number' ||
      !Array.isArray(data.reasons)
    ) {
      throw new Error('Unexpected response format from /api/scan.');
    }

    const normalizedLevel: RiskLevel =
      data.risk_level === 'High' || data.risk_level === 'Medium' || data.risk_level === 'Low'
        ? data.risk_level
        : data.risk_score >= 70
          ? 'High'
          : data.risk_score >= 35
            ? 'Medium'
            : 'Low';

    const matchedBank = data.matched_bank || 'None detected';
    const directoryMatch = OFFICIAL_BANK_DIRECTORY.find(
      (bank) => bank.name.toLowerCase() === matchedBank.toLowerCase()
    );

    return {
      source: hasCustomFlaskBackend ? 'flask' : 'sample',
      notice: hasCustomFlaskBackend
        ? undefined
        : 'Preview heuristic result via local /api/scan. Connect a Python Flask backend for live threat intelligence.',
      response: {
        domain: data.domain,
        matched_bank: matchedBank,
        risk_score: Math.max(0, Math.min(100, Math.round(data.risk_score))),
        risk_level: normalizedLevel,
        reasons: data.reasons,
        official_domain: data.official_domain ?? directoryMatch?.officialDomain ?? null,
        scanned_at: data.scanned_at ?? new Date().toISOString(),
      },
    };
  } catch (err) {
    // Re-throw explicit validation errors from the server
    if (err instanceof Error && err.message.startsWith('Invalid domain')) {
      throw err;
    }

    // Graceful mock fallback when backend is disconnected or unreachable
    return {
      source: 'sample',
      notice: hasCustomFlaskBackend
        ? `Could not reach ${endpoint}. Displaying sample mock analysis instead.`
        : 'Displaying sample mock analysis until a Python Flask backend is connected.',
      response: buildSampleMockScan(cleaned),
    };
  }
}

export async function testApiConnection(
  customBaseUrl: string
): Promise<{ ok: boolean; message: string }> {
  const endpoint = getApiEndpoint(customBaseUrl);
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 4000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ domain: 'example.com' }),
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (!res.ok) {
      return { ok: false, message: `Endpoint returned HTTP ${res.status}.` };
    }
    const data = (await res.json().catch(() => null)) as Partial<ScanApiResponse> | null;
    if (!data || typeof data.risk_score !== 'number' || !Array.isArray(data.reasons)) {
      return {
        ok: false,
        message: 'Endpoint responded, but JSON does not match { domain, matched_bank, risk_score, risk_level, reasons }.',
      };
    }
    return {
      ok: true,
      message: customBaseUrl.trim()
        ? `Connected to ${endpoint} successfully.`
        : 'Built-in preview /api/scan endpoint is active and returning the Flask-compatible JSON contract.',
    };
  } catch {
    return {
      ok: false,
      message: `Unable to reach ${endpoint}. Check that your Flask server is running with CORS enabled.`,
    };
  }
}

export function mapApiResponseToRecord(
  response: ScanApiResponse,
  source: ScanSource,
  inputUrl?: string
): ScanRecord {
  const trimmedInput = inputUrl?.trim();
  return {
    id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    domain: response.domain,
    inputUrl: trimmedInput && trimmedInput.toLowerCase() !== response.domain ? trimmedInput : undefined,
    matchedBank: response.matched_bank,
    officialDomain: response.official_domain ?? null,
    riskScore: response.risk_score,
    riskLevel: response.risk_level,
    reasons: response.reasons,
    scannedAt: response.scanned_at ?? new Date().toISOString(),
    alertStatus: response.risk_level === 'Low' ? undefined : 'Open',
    source,
  };
}

export function toContractPayload(record: ScanRecord): ScanApiResponse {
  return {
    domain: record.domain,
    matched_bank: record.matchedBank,
    risk_score: record.riskScore,
    risk_level: record.riskLevel,
    reasons: record.reasons,
  };
}
