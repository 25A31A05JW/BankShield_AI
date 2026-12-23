export type RiskLevel = 'Low' | 'Medium' | 'High';

export type AlertStatus = 'Open' | 'Investigating' | 'Resolved';

export type PageId = 'dashboard' | 'scanner' | 'alerts' | 'history' | 'directory';

export type ScanSource = 'sample' | 'flask';

/** Exact core contract expected from Python Flask POST /api/scan */
export interface ScanApiResponse {
  domain: string;
  matched_bank: string;
  risk_score: number;
  risk_level: RiskLevel;
  reasons: string[];
  official_domain?: string | null;
  scanned_at?: string;
}

export interface ScanRecord {
  id: string;
  domain: string;
  inputUrl?: string;
  matchedBank: string;
  officialDomain: string | null;
  riskScore: number;
  riskLevel: RiskLevel;
  reasons: string[];
  scannedAt: string; // ISO string
  alertStatus?: AlertStatus;
  source?: ScanSource;
}

export interface BankRecord {
  id: string;
  name: string;
  officialDomain: string;
  region: 'North America' | 'Europe' | 'Asia-Pacific' | 'Global';
  headquarters: string;
  category: 'Retail & Commercial' | 'Investment & Wealth' | 'Global Banking';
  commonKeywords: string[];
}

export interface DailyActivityPoint {
  date: string;
  label: string;
  totalScans: number;
  suspiciousCount: number;
}
