import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { RiskLevel } from '../types/security';
import { getRiskPalette } from '../utils/formatters';

interface RiskLabelProps {
  level: RiskLevel;
  showIcon?: boolean;
  className?: string;
}

export function RiskLabel({ level, showIcon = true, className = '' }: RiskLabelProps) {
  const palette = getRiskPalette(level);
  const Icon =
    level === 'High' ? ShieldAlert : level === 'Medium' ? AlertTriangle : CheckCircle2;

  return (
    <span className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${palette.text} ${className}`}>
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{level} Risk</span>
    </span>
  );
}

interface ScoreMeterProps {
  score: number;
  level: RiskLevel;
  compact?: boolean;
}

export function ScoreMeter({ score, level, compact = false }: ScoreMeterProps) {
  const palette = getRiskPalette(level);
  const clamped = Math.max(0, Math.min(100, Math.round(score)));

  return (
    <div className="inline-flex items-center gap-2.5">
      <span className={`font-mono text-sm font-medium tabular-nums w-7 text-right ${palette.text}`}>
        {clamped}
      </span>
      <div
        className={`${compact ? 'w-14' : 'w-20'} h-1.5 rounded-full bg-[#1B2D4F] overflow-hidden shrink-0`}
        aria-label={`Risk score ${clamped} out of 100`}
      >
        <div
          className={`h-full rounded-full ${palette.bar} transition-all duration-300`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
