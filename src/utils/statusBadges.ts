import type { FranchiseBible } from '../types';

export interface ComputedStatusBadge {
  label: string;
  tone: 'neutral' | 'ok' | 'warning' | 'danger';
  hasData: boolean;
}

export function computeIntegrityBadge(bible: FranchiseBible): ComputedStatusBadge {
  const report = bible.studio?.centralIntegridade?.ultimoRelatorio;
  if (!report) {
    return { label: 'sem dados', tone: 'neutral', hasData: false };
  }
  const findingsCount = report.problemasEncontrados?.length ?? 0;
  const highCount = (report.problemasEncontrados ?? []).filter((p) => p.gravidade === 'alta').length;
  if (highCount > 0) {
    return {
      label: `${findingsCount} alerta(s) · ${highCount} crítico(s)`,
      tone: 'danger',
      hasData: true,
    };
  }
  if (findingsCount > 0) {
    return {
      label: `${findingsCount} alerta(s) em revisão`,
      tone: 'warning',
      hasData: true,
    };
  }
  return {
    label: `0 alertas em ${report.resultadosModulos?.length ?? 0} módulo(s)`,
    tone: 'ok',
    hasData: true,
  };
}

export function computeDepartmentsBadge(bible: FranchiseBible): ComputedStatusBadge {
  const latestSweep = bible.studio?.varredurasIncoerencia?.[0];
  const appliedSnapshots = (bible.studio?.versoes ?? []).filter(
    (v) => v.conteudoAnterior !== v.conteudoNovo
  ).length;
  if (!latestSweep && appliedSnapshots === 0) {
    return { label: 'sem dados', tone: 'neutral', hasData: false };
  }
  const pendingCount = latestSweep?.propostasCorrecao?.length ?? 0;
  if (pendingCount > 0) {
    return {
      label: `${pendingCount} pendência(s) · ${appliedSnapshots} patch(es) aplicado(s)`,
      tone: 'warning',
      hasData: true,
    };
  }
  return {
    label: `0 pendências · ${appliedSnapshots} patch(es) aplicado(s)`,
    tone: appliedSnapshots > 0 ? 'ok' : 'neutral',
    hasData: true,
  };
}

export function computeTrailerBadge(bible: FranchiseBible): ComputedStatusBadge {
  const clips = bible.studio?.trailerProjeto?.clips;
  if (!clips || clips.length === 0) {
    return { label: 'sem dados', tone: 'neutral', hasData: false };
  }
  const withImage = clips.filter((c) => Boolean(c.assetImageUrl)).length;
  const procedural = clips.length - withImage;
  return {
    label: `${clips.length} clipe(s) · ${withImage} com imagem · ${procedural} procedural`,
    tone: withImage === clips.length ? 'ok' : 'warning',
    hasData: true,
  };
}

export function computePromptsBadge(bible: FranchiseBible): ComputedStatusBadge {
  const prompts = bible.prompts;
  if (!prompts || prompts.length === 0) {
    return { label: 'sem dados', tone: 'neutral', hasData: false };
  }
  const report = bible.studio?.centralIntegridade?.ultimoRelatorio;
  if (!report) {
    return {
      label: `${prompts.length} prompt(s) · auditoria: sem dados`,
      tone: 'neutral',
      hasData: true,
    };
  }
  const promptAlerts = (report.problemasEncontrados ?? []).length;
  return {
    label: `${prompts.length} prompt(s) · ${promptAlerts} alerta(s) na Central`,
    tone: promptAlerts > 0 ? 'warning' : 'ok',
    hasData: true,
  };
}

export function badgeToneClasses(tone: ComputedStatusBadge['tone']): string {
  switch (tone) {
    case 'ok':
      return 'border-[#7DB88E]/40 bg-[#7DB88E]/10 text-[#7DB88E]';
    case 'warning':
      return 'border-[#D4A14B]/40 bg-[#D4A14B]/10 text-[#D4A14B]';
    case 'danger':
      return 'border-[#E05C5C]/40 bg-[#E05C5C]/10 text-[#F5B7B1]';
    default:
      return 'border-white/15 bg-white/5 text-[#9C9A93]';
  }
}
