import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type BankEntry = {
  name: string;
  domain: string;
  aliases: string[];
};

type ScanResult = {
  domain: string;
  matched_bank: string;
  risk_score: number;
  risk_level: 'Low' | 'Medium' | 'High';
  reasons: string[];
  official_domain: string | null;
  scanned_at: string;
};

const OFFICIAL_BANKS: BankEntry[] = [
  { name: 'Chase Bank', domain: 'chase.com', aliases: ['chase', 'jpmorganchase'] },
  { name: 'Bank of America', domain: 'bankofamerica.com', aliases: ['bankofamerica', 'bofa', 'bac'] },
  { name: 'Wells Fargo', domain: 'wellsfargo.com', aliases: ['wellsfargo', 'wfbank'] },
  { name: 'Citibank', domain: 'citi.com', aliases: ['citi', 'citibank', 'citigroup'] },
  { name: 'Capital One', domain: 'capitalone.com', aliases: ['capitalone', 'capone'] },
  { name: 'Goldman Sachs', domain: 'goldmansachs.com', aliases: ['goldmansachs', 'marcus'] },
  { name: 'Morgan Stanley', domain: 'morganstanley.com', aliases: ['morganstanley'] },
  { name: 'U.S. Bank', domain: 'usbank.com', aliases: ['usbank'] },
  { name: 'PNC Bank', domain: 'pnc.com', aliases: ['pncbank', 'pnc'] },
  { name: 'TD Bank', domain: 'td.com', aliases: ['tdbank', 'tdcanada'] },
  { name: 'Royal Bank of Canada', domain: 'rbcroyalbank.com', aliases: ['rbcroyalbank', 'rbc'] },
  { name: 'HSBC', domain: 'hsbc.com', aliases: ['hsbc', 'hsbcbank'] },
  { name: 'Barclays', domain: 'barclays.co.uk', aliases: ['barclays', 'barclaycard'] },
  { name: 'Lloyds Bank', domain: 'lloydsbank.com', aliases: ['lloydsbank', 'lloyds'] },
  { name: 'NatWest', domain: 'natwest.com', aliases: ['natwest'] },
  { name: 'Santander', domain: 'santander.com', aliases: ['santander'] },
  { name: 'Deutsche Bank', domain: 'db.com', aliases: ['deutschebank', 'dbank'] },
  { name: 'BNP Paribas', domain: 'bnpparibas.com', aliases: ['bnpparibas', 'bnp'] },
  { name: 'HDFC Bank', domain: 'hdfcbank.com', aliases: ['hdfcbank', 'hdfc'] },
  { name: 'State Bank of India', domain: 'onlinesbi.sbi', aliases: ['onlinesbi', 'sbi', 'statebank'] },
  { name: 'ICICI Bank', domain: 'icicibank.com', aliases: ['icicibank', 'icici'] },
  { name: 'Axis Bank', domain: 'axisbank.com', aliases: ['axisbank', 'axis'] },
  { name: 'DBS Bank', domain: 'dbs.com', aliases: ['dbsbank', 'dbs'] },
  { name: 'Standard Chartered', domain: 'sc.com', aliases: ['standardchartered', 'stanchart'] },
];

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

function extractHostname(rawInput: string): string {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) {
    return '';
  }

  let candidate = trimmed;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    candidate = parsed.hostname;
  } catch {
    candidate = trimmed
      .replace(/^https?:\/\//i, '')
      .split(/[/?#]/)[0]
      .split(':')[0];
  }

  return candidate.replace(/\.+$/, '');
}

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

function getRegisteredParts(hostname: string): {
  subdomain: string;
  sld: string;
  tld: string;
  full: string;
  labels: string[];
} {
  const labels = hostname.split('.').filter(Boolean);
  if (labels.length < 2) {
    return { subdomain: '', sld: hostname, tld: '', full: hostname, labels };
  }

  const twoPartTlds = new Set(['co.uk', 'org.uk', 'com.au', 'co.in', 'com.sg', 'co.jp', 'net.au']);
  const lastTwo = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`;
  if (labels.length >= 3 && twoPartTlds.has(lastTwo)) {
    const tld = lastTwo;
    const sld = labels[labels.length - 3];
    const subdomain = labels.slice(0, labels.length - 3).join('.');
    return { subdomain, sld, tld, full: `${sld}.${tld}`, labels };
  }

  const tld = labels[labels.length - 1];
  const sld = labels[labels.length - 2];
  const subdomain = labels.slice(0, labels.length - 2).join('.');
  return { subdomain, sld, tld, full: `${sld}.${tld}`, labels };
}

function analyzeDomain(rawDomain: string): ScanResult {
  const hostname = extractHostname(rawDomain);
  const cleanHost = hostname.startsWith('www.') ? hostname.slice(4) : hostname;
  const scannedAt = new Date().toISOString();

  // Check exact official bank domain or verified subdomain
  for (const bank of OFFICIAL_BANKS) {
    if (cleanHost === bank.domain || cleanHost.endsWith(`.${bank.domain}`)) {
      const isSubdomain = cleanHost !== bank.domain;
      return {
        domain: hostname,
        matched_bank: bank.name,
        risk_score: isSubdomain ? 8 : 4,
        risk_level: 'Low',
        official_domain: bank.domain,
        scanned_at: scannedAt,
        reasons: [
          `Exact match to the verified official domain (${bank.domain}) for ${bank.name}.`,
          isSubdomain
            ? 'Hosted on an authenticated subdomain under the bank root zone.'
            : 'No typosquatting, homoglyph substitution, or deceptive lure keywords detected.',
          'Domain structure aligns with established banking DNS naming conventions.',
        ],
      };
    }
  }

  const reasons: string[] = [];
  let score = 0;

  const isIpAddress = /^(\d{1,3}\.){3}\d{1,3}$/.test(cleanHost);
  if (isIpAddress) {
    score += 65;
    reasons.push('Uses a raw IPv4 address instead of a registered banking domain name.');
  }

  const parts = getRegisteredParts(cleanHost);
  const compactHost = cleanHost.replace(/[^a-z0-9]/g, '');
  const normalizedHost = normalizeHomoglyphs(cleanHost);
  const compactSld = parts.sld.replace(/[^a-z0-9]/g, '');
  const normalizedSld = normalizeHomoglyphs(compactSld);
  const hasHomoglyphChars = compactSld !== normalizedSld;

  // Punycode / IDN check
  if (cleanHost.includes('xn--')) {
    score += 42;
    reasons.push('Contains Punycode (IDN) encoding commonly used in visual homograph attacks.');
  }

  // Bank matching via substring, homoglyph, or Levenshtein typosquatting
  let matchedBank: BankEntry | null = null;
  let matchConfidence = 0;

  for (const bank of OFFICIAL_BANKS) {
    const baseTokens = [bank.domain.split('.')[0], ...bank.aliases];
    for (const token of baseTokens) {
      if (token.length < 3) continue;

      if (parts.sld.includes(token)) {
        if (matchConfidence < 4) {
          matchedBank = bank;
          matchConfidence = 4;
        }
      } else if (parts.subdomain.includes(token)) {
        if (matchConfidence < 3) {
          matchedBank = bank;
          matchConfidence = 3;
        }
      } else if (normalizedSld.includes(token) && hasHomoglyphChars) {
        if (matchConfidence < 4) {
          matchedBank = bank;
          matchConfidence = 4;
        }
      } else if (normalizedHost.includes(token) && normalizeHomoglyphs(cleanHost) !== cleanHost) {
        if (matchConfidence < 3) {
          matchedBank = bank;
          matchConfidence = 3;
        }
      } else if (token.length >= 4) {
        // Check edit distance against whole SLD and against individual hyphenated tokens
        const segments = parts.sld.split('-').filter((seg) => seg.length >= 3);
        const candidates = [compactSld, normalizedSld, ...segments];
        for (const cand of candidates) {
          const dist = levenshteinDistance(cand, token);
          const maxDist = token.length >= 7 ? 2 : 1;
          if (dist > 0 && dist <= maxDist) {
            if (matchConfidence < 2) {
              matchedBank = bank;
              matchConfidence = 2;
            }
          }
        }
      }
    }
  }

  if (matchedBank) {
    const officialSlug = matchedBank.domain.split('.')[0];
    if (hasHomoglyphChars && normalizedSld.includes(officialSlug)) {
      score += 48;
      reasons.push(
        `Character substitution (homoglyph) detected resembling ${matchedBank.name} (${matchedBank.domain}).`
      );
    } else if (parts.subdomain.includes(officialSlug) || parts.subdomain.includes(matchedBank.domain)) {
      score += 46;
      reasons.push(
        `Embeds ${matchedBank.name} brand name inside a deceptive subdomain under an unrelated root (${parts.full}).`
      );
    } else if (matchConfidence === 2) {
      score += 44;
      reasons.push(
        `Domain spelling closely mimics ${matchedBank.name} (${matchedBank.domain}) via likely typosquatting.`
      );
    } else {
      score += 36;
      reasons.push(
        `Impersonates ${matchedBank.name} while resolving outside the official domain (${matchedBank.domain}).`
      );
    }
  }

  // Also flag generic lookalike homoglyphs even when no bank matched
  if (!matchedBank && hasHomoglyphChars && /[a-z][0134578][a-z]/.test(compactSld)) {
    score += 20;
    reasons.push('Contains digit-for-letter substitutions commonly seen in spoofing campaigns.');
  }

  // High-risk TLD check
  const topLevel = parts.labels[parts.labels.length - 1] || '';
  if (HIGH_RISK_TLDS.has(topLevel)) {
    score += matchedBank ? 22 : 24;
    reasons.push(`Uses high-risk or frequently abused top-level domain (.${topLevel}).`);
  }

  // Lure keywords check
  const matchedKeywords = LURE_KEYWORDS.filter((kw) => cleanHost.includes(kw));
  if (matchedKeywords.length > 0) {
    const keywordPoints = Math.min(28, matchedKeywords.length * 12);
    score += keywordPoints;
    const sample = matchedKeywords.slice(0, 4).join(', ');
    reasons.push(`Contains credential-harvesting lure keywords: ${sample}.`);
  }

  // Hyphen count check
  const hyphenCount = (parts.sld.match(/-/g) || []).length;
  if (hyphenCount >= 2) {
    score += 14;
    reasons.push(`Uses ${hyphenCount} hyphens in the primary domain label, a common spoofing obfuscation pattern.`);
  } else if (hyphenCount === 1 && matchedBank) {
    score += 8;
    reasons.push('Combines brand keyword with a hyphenated modifier to imitate an official portal.');
  }

  // Subdomain depth check
  if (parts.labels.length >= 4) {
    score += 14;
    reasons.push(`Excessive subdomain nesting (${parts.labels.length} domain levels) obscures the true destination.`);
  }

  // Unusual domain length check
  if (cleanHost.length >= 34) {
    score += 10;
    reasons.push(`Unusually long hostname (${cleanHost.length} characters) designed to mask the real domain on mobile screens.`);
  }

  // Embedded official-looking ".com" inside subdomain
  if (/\.(com|net|org|co)\./.test(cleanHost)) {
    score += 18;
    reasons.push('Embeds a secondary commercial extension inside the subdomain path to mislead visitors.');
  }

  // Clamp score
  const finalScore = Math.max(0, Math.min(100, score));

  let riskLevel: 'Low' | 'Medium' | 'High' = 'Low';
  if (finalScore >= 70) {
    riskLevel = 'High';
  } else if (finalScore >= 35) {
    riskLevel = 'Medium';
  }

  if (reasons.length === 0) {
    reasons.push('No official banking brand impersonation or lookalike patterns detected.');
    reasons.push('Standard top-level domain and clean hostname structure.');
    if (compactHost.length < 18) {
      reasons.push('Low lexical complexity with zero credential-lure keywords present.');
    }
  }

  return {
    domain: hostname,
    matched_bank: matchedBank ? matchedBank.name : 'None detected',
    risk_score: finalScore,
    risk_level: riskLevel,
    official_domain: matchedBank ? matchedBank.domain : null,
    scanned_at: scannedAt,
    reasons,
  };
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

// CORS headers so local demos or alternate origins can interact cleanly
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cyberbank-shield-api' });
});

app.post('/api/scan', (req, res) => {
  const rawDomain = typeof req.body?.domain === 'string' ? req.body.domain.trim() : '';

  if (!rawDomain) {
    res.status(400).json({ error: 'Please provide a valid domain or URL in the "domain" field.' });
    return;
  }

  const normalized = extractHostname(rawDomain);
  if (!normalized || normalized.length > 253 || !normalized.includes('.')) {
    res.status(400).json({
      error: 'Invalid domain format. Enter a hostname such as "example.com" or a full URL.',
    });
    return;
  }

  const result = analyzeDomain(rawDomain);
  res.json(result);
});

const port = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CyberBank Shield server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
