import {
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  GitCompare,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import {
  GOVERNANCE_STATE_META,
  type GovernanceState,
} from '../utils/governance';

interface GovernanceBadgeProps {
  state: GovernanceState;
  version?: number;
  approvedVersion?: number;
  needsReview?: boolean;
  compact?: boolean;
}

const STATE_STYLES: Record<
  GovernanceState,
  { border: string; bg: string; text: string; Icon: typeof CheckCircle2 }
> = {
  PROPOSTA: {
    border: 'border-[#D4A14B]/40',
    bg: 'bg-[#D4A14B]/10',
    text: 'text-[#E8C073]',
    Icon: Lightbulb,
  },
  RASCUNHO: {
    border: 'border-white/20',
    bg: 'bg-white/[0.04]',
    text: 'text-[#D8D4CB]',
    Icon: FileEdit,
  },
  EM_REVISAO: {
    border: 'border-[#7DB3D4]/45',
    bg: 'bg-[#7DB3D4]/10',
    text: 'text-[#9AD0F0]',
    Icon: Clock,
  },
  APROVADO: {
    border: 'border-[#7DB88E]/50',
    bg: 'bg-[#7DB88E]/12',
    text: 'text-[#9AE0B0]',
    Icon: CheckCircle2,
  },
  REJEITADO: {
    border: 'border-[#E07A6B]/45',
    bg: 'bg-[#E07A6B]/10',
    text: 'text-[#F2A094]',
    Icon: XCircle,
  },
  SUBSTITUIDO: {
    border: 'border-[#B892D4]/45',
    bg: 'bg-[#B892D4]/10',
    text: 'text-[#D3B5EC]',
    Icon: GitCompare,
  },
  ARQUIVADO: {
    border: 'border-white/15',
    bg: 'bg-[#0E0E10]',
    text: 'text-[#9C9A93]',
    Icon: Archive,
  },
};

export function GovernanceBadge({
  state,
  version,
  approvedVersion,
  needsReview,
  compact = false,
}: GovernanceBadgeProps) {
  const meta = GOVERNANCE_STATE_META[state] || GOVERNANCE_STATE_META.RASCUNHO;
  const style = STATE_STYLES[state] || STATE_STYLES.RASCUNHO;
  const Icon = style.Icon;

  return (
    <span
      title={meta.description}
      className={`inline-flex items-center gap-1.5 rounded border ${style.border} ${style.bg} ${style.text} ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      } font-mono font-medium whitespace-nowrap`}
    >
      <Icon className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
      <span>{meta.shortLabel}</span>
      {typeof version === 'number' && (
        <span className="opacity-80">
          v{version}
          {approvedVersion && state !== 'APROVADO' ? ` (aprov. v${approvedVersion})` : ''}
        </span>
      )}
      {needsReview && state !== 'APROVADO' && (
        <span className="ml-0.5 text-[#D4A14B]" title="Classificação conservadora — requer revisão formal">
          · Revisar
        </span>
      )}
    </span>
  );
}
