import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock,
  Compass,
  FilePlus2,
  FolderKanban,
  Layers,
  Shield,
  Sparkles,
  TerminalSquare,
} from 'lucide-react';
import ultimaTelaWorldImg from '../assets/images/ultima_tela_world_1797879364993.jpg';
import type { FranchiseBible, PillarKey } from '../types';
import {
  buildHomeDashboardMetrics,
  formatPtBrDate,
  formatPtBrDateTime,
  formatToneLabel,
  ULTIMA_TELA_ID,
  type HomeActivityKind,
  type HomeNavTarget,
} from '../utils/homeMetrics';
import { GovernanceBadge } from './GovernanceBadge';

interface HomeViewProps {
  projects: FranchiseBible[];
  activeId: string;
  onNavigate: (view: HomeNavTarget) => void;
  onOpenProject: (projectId: string, tab?: PillarKey, view?: HomeNavTarget) => void;
  onNewFranchise: () => void;
}

const ACTIVITY_KIND_META: Record<HomeActivityKind, { label: string; colorClass: string }> = {
  governanca: { label: 'Governança', colorClass: 'text-[#D4A14B]' },
  versao: { label: 'Versão', colorClass: 'text-[#7DB3D4]' },
  alerta: { label: 'Impacto', colorClass: 'text-[#E07A6B]' },
  auditoria: { label: 'Auditoria', colorClass: 'text-[#E07A6B]' },
  agente: { label: 'Agente IA', colorClass: 'text-[#D8D4CB]' },
  sala: { label: 'Roteiro', colorClass: 'text-[#D4A14B]' },
  restauracao: { label: 'Restauração', colorClass: 'text-[#7DB88E]' },
  pesquisa: { label: 'Pesquisa', colorClass: 'text-[#7DB3D4]' },
  producao: { label: 'Produção', colorClass: 'text-[#7DB88E]' },
  diagnostico: { label: 'Diagnóstico', colorClass: 'text-[#D8D4CB]' },
};

export function HomeView({
  projects,
  activeId,
  onNavigate,
  onOpenProject,
  onNewFranchise,
}: HomeViewProps) {
  const [coverFailed, setCoverFailed] = useState(false);

  const metrics = useMemo(
    () => buildHomeDashboardMetrics(projects, activeId, { maxActivities: 12 }),
    [projects, activeId]
  );

  const featured = metrics.featuredProject;
  const hasUltimaTelaCover = featured?.id === ULTIMA_TELA_ID && !coverFailed;

  const pendingBreakdownParts: string[] = [];
  if (metrics.pending.auditFindingsOpen > 0) {
    pendingBreakdownParts.push(`${metrics.pending.auditFindingsOpen} auditoria`);
  }
  if (metrics.pending.rippleAlertsOpen > 0) {
    pendingBreakdownParts.push(`${metrics.pending.rippleAlertsOpen} impacto`);
  }
  if (metrics.pending.writersRoomPending > 0) {
    pendingBreakdownParts.push(`${metrics.pending.writersRoomPending} sala`);
  }
  if (metrics.pending.productionTasksPending > 0) {
    pendingBreakdownParts.push(`${metrics.pending.productionTasksPending} produção`);
  }
  if (metrics.pending.versionSnapshotsPending > 0) {
    pendingBreakdownParts.push(`${metrics.pending.versionSnapshotsPending} versões`);
  }

  const handlePendingClick = () => {
    const target = metrics.pending.primaryTarget;
    if (target) {
      if (target.view === 'estudio') {
        onOpenProject(target.projectId, target.tab);
      } else {
        onNavigate(target.view);
      }
      return;
    }
    if (featured) {
      onOpenProject(featured.id, 'auditor');
    } else {
      onNavigate('projetos');
    }
  };

  const handleReviewClick = () => {
    const projectId = metrics.awaitingReview.primaryProjectId || featured?.id;
    if (projectId) {
      onOpenProject(projectId, 'memoria');
    } else {
      onNavigate('projetos');
    }
  };

  const handleScrollToActivity = () => {
    const el = document.getElementById('atividade-recente');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const quickShortcuts: Array<{
    id: string;
    title: string;
    description: string;
    Icon: typeof FilePlus2;
    action: () => void;
    disabled?: boolean;
  }> = [
    {
      id: 'criar',
      title: 'Criar projeto',
      description: 'Gerar uma nova bíblia narrativa a partir de uma ideia curta.',
      Icon: FilePlus2,
      action: onNewFranchise,
    },
    {
      id: 'estudio',
      title: 'Estúdio',
      description: featured
        ? `Editar capítulos, crônica e cânone de ${featured.title}.`
        : 'Abrir o ambiente de desenvolvimento narrativo.',
      Icon: Layers,
      action: () => (featured ? onOpenProject(featured.id) : onNavigate('estudio')),
    },
    {
      id: 'inteligencia',
      title: 'Inteligência',
      description: 'Conselho de agentes, pesquisa factual, produção e validação.',
      Icon: Sparkles,
      action: () => onNavigate('inteligencia'),
    },
    {
      id: 'prompts',
      title: 'Biblioteca de prompts',
      description: 'Prompts mestres travados para roteiro, imagem, vídeo e traje.',
      Icon: TerminalSquare,
      action: () => onNavigate('prompts'),
    },
    {
      id: 'metodo',
      title: 'Método',
      description: 'Arquitetura editorial das 7 camadas e regras de consistência.',
      Icon: BookOpen,
      action: () => onNavigate('metodo'),
    },
    {
      id: 'projetos',
      title: 'Projetos',
      description: 'Gerenciar biblioteca, duplicar, exportar ou reimportar backups JSON.',
      Icon: FolderKanban,
      action: () => onNavigate('projetos'),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-7 sm:py-12 space-y-12 sm:space-y-16">
      {/* B. Apresentação do ecossistema */}
      <section className="border-b border-white/10 pb-8 sm:pb-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4A14B]">
              Ecossistema Cânone
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.12] tracking-tight text-[#F4F1EA]">
              Painel central de comando narrativo
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#9C9A93] max-w-xl">
              Ambiente único para governar bíblias de franquia, revisar continuidade, acompanhar
              pendências reais e retomar a produção com rastreabilidade.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {featured ? (
              <button
                type="button"
                onClick={() => onOpenProject(featured.id)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] cursor-pointer whitespace-nowrap"
              >
                <span>Retomar {featured.title}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onNewFranchise}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] cursor-pointer whitespace-nowrap"
              >
                <span>Criar primeiro projeto</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('projetos')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-white/15 px-4 py-2.5 text-sm font-medium text-[#D8D4CB] transition-colors hover:border-[#D4A14B] hover:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
            >
              Ver projetos
            </button>
          </div>
        </div>
      </section>

      {/* B2. Por onde começar (guia rápido em 3 passos) */}
      <section aria-labelledby="por-onde-comecar-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="por-onde-comecar-heading"
              className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4A14B]"
            >
              Por onde começar
            </h2>
            <p className="text-sm text-[#D8D4CB] mt-1">
              Siga estes 3 passos em ordem — cada botão já abre direto a aba certa.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: 'Passo 1',
              title: 'Ler e ajustar a história',
              why: 'Confira as regras do mundo, personagens e os 6 episódios antes de gerar qualquer vídeo.',
              cta: 'Abrir Regras & Dossiê',
              onClick: () => (featured ? onOpenProject(featured.id, 'canon') : onNewFranchise()),
            },
            {
              step: 'Passo 2',
              title: 'Copiar roteiro Kling AI (Ep. 01 · 3 min)',
              why: 'Pegue os 50 planos 2D prontos (180s) com estilo travado, prompt negativo e cortes sincronizados.',
              cta: 'Abrir Sala de Roteiristas',
              onClick: () => (featured ? onOpenProject(featured.id, 'sala') : onNewFranchise()),
            },
            {
              step: 'Passo 3',
              title: 'Blindar incoerências & ver Trailer 9:16',
              why: 'Varra o roteiro inteiro no Depto. da Incoerência, revise Cabelos/Trajes/Elenco (16+) e assista ao trailer no site.',
              cta: 'Abrir Depto. da Incoerência',
              onClick: () => (featured ? onOpenProject(featured.id, 'incoerencia') : onNewFranchise()),
            },
          ].map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={item.onClick}
              className="group flex flex-col justify-between gap-4 rounded-lg border border-white/10 bg-[#161619] p-5 text-left transition-colors hover:border-[#D4A14B]/60 hover:bg-[#1C1C20] cursor-pointer"
            >
              <div className="space-y-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A14B]">
                  {item.step}
                </span>
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  {item.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#9C9A93]">{item.why}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4A14B] group-hover:text-[#E1B262]">
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* C. Visão geral operacional (100% dados reais) */}
      <section aria-labelledby="visao-operacional-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2
            id="visao-operacional-heading"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9C9A93]"
          >
            Visão geral operacional
          </h2>
          <p className="text-xs text-[#9C9A93]">
            Indicadores calculados em tempo real a partir dos registros salvos.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/10 rounded-lg bg-[#161619] overflow-hidden">
          {/* 1. Projetos ativos */}
          <button
            type="button"
            onClick={() => onNavigate('projetos')}
            className="group flex flex-col justify-between gap-3 p-4 sm:p-6 text-left transition-colors hover:bg-[#1C1C20] cursor-pointer min-h-[124px] border-r border-b border-white/10 lg:border-b-0"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#9C9A93]">Projetos ativos</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#9C9A93] group-hover:text-[#D4A14B] transition-colors shrink-0" />
            </div>
            <div className="space-y-1">
              <p className="font-display text-3xl sm:text-4xl font-semibold tabular-nums text-[#F4F1EA]">
                {metrics.activeProjectsCount}
              </p>
              <p className="text-[11px] leading-snug text-[#9C9A93]">
                {metrics.activeProjectsCount === 0
                  ? 'Nenhum projeto cadastrado'
                  : metrics.activeProjectsCount === 1
                    ? '1 franquia no catálogo'
                    : `${metrics.activeProjectsCount} franquias no catálogo`}
              </p>
            </div>
          </button>

          {/* 2. Pendências */}
          <button
            type="button"
            onClick={handlePendingClick}
            className="group flex flex-col justify-between gap-3 p-4 sm:p-6 text-left transition-colors hover:bg-[#1C1C20] cursor-pointer min-h-[124px] border-b border-white/10 lg:border-b-0 lg:border-r"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#9C9A93]">Pendências</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#9C9A93] group-hover:text-[#D4A14B] transition-colors shrink-0" />
            </div>
            <div className="space-y-1">
              <p
                className={`font-display text-3xl sm:text-4xl font-semibold tabular-nums ${
                  metrics.pending.total > 0 ? 'text-[#E07A6B]' : 'text-[#F4F1EA]'
                }`}
              >
                {metrics.pending.total}
              </p>
              <p className="text-[11px] leading-snug text-[#9C9A93]">
                {metrics.pending.total === 0
                  ? 'Nenhuma pendência aberta'
                  : pendingBreakdownParts.join(' · ')}
              </p>
            </div>
          </button>

          {/* 3. Itens aguardando revisão */}
          <button
            type="button"
            onClick={handleReviewClick}
            className="group flex flex-col justify-between gap-3 p-4 sm:p-6 text-left transition-colors hover:bg-[#1C1C20] cursor-pointer min-h-[124px] border-r border-white/10"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#9C9A93]">Aguardando revisão</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#9C9A93] group-hover:text-[#D4A14B] transition-colors shrink-0" />
            </div>
            <div className="space-y-1">
              <p
                className={`font-display text-3xl sm:text-4xl font-semibold tabular-nums ${
                  metrics.awaitingReview.inFormalReview > 0 ? 'text-[#7DB3D4]' : 'text-[#F4F1EA]'
                }`}
              >
                {metrics.awaitingReview.total}
              </p>
              <p className="text-[11px] leading-snug text-[#9C9A93]">
                {metrics.awaitingReview.total === 0
                  ? 'Nenhum item aguardando revisão'
                  : `${metrics.awaitingReview.inFormalReview} em revisão · ${metrics.awaitingReview.flaggedForReview} p/ validar`}
              </p>
            </div>
          </button>

          {/* 4. Atividades recentes */}
          <button
            type="button"
            onClick={handleScrollToActivity}
            className="group flex flex-col justify-between gap-3 p-4 sm:p-6 text-left transition-colors hover:bg-[#1C1C20] cursor-pointer min-h-[124px]"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#9C9A93]">Atividades recentes</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#9C9A93] group-hover:text-[#D4A14B] transition-colors shrink-0" />
            </div>
            <div className="space-y-1">
              <p className="font-display text-3xl sm:text-4xl font-semibold tabular-nums text-[#F4F1EA]">
                {metrics.totalActivityEvents}
              </p>
              <p className="text-[11px] leading-snug text-[#9C9A93] tabular-nums">
                {metrics.recentActivities[0]
                  ? `Última: ${formatPtBrDateTime(metrics.recentActivities[0].timestamp)}`
                  : 'Nenhum evento registrado'}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* D. Área de continuidade de trabalho */}
      <section aria-labelledby="continuidade-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2
            id="continuidade-heading"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9C9A93]"
          >
            Continuidade de trabalho
          </h2>
          {featured?.isUltimaTela && (
            <span className="font-mono text-[11px] text-[#D4A14B]">Projeto principal</span>
          )}
        </div>

        {!featured ? (
          <div className="rounded-lg border border-dashed border-white/15 bg-[#161619] px-6 py-12 text-center space-y-4">
            <Compass className="h-7 w-7 text-[#9C9A93] mx-auto" />
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                Nenhum projeto disponível ainda
              </h3>
              <p className="text-sm text-[#9C9A93]">
                Crie uma nova franquia a partir de uma ideia curta ou reimporte um arquivo de backup
                em formato JSON.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onNewFranchise}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#D4A14B] px-5 text-sm font-semibold text-[#0E0E10] hover:bg-[#E1B262] cursor-pointer"
              >
                Criar primeiro projeto
              </button>
              <button
                type="button"
                onClick={() => onNavigate('projetos')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/15 px-4 text-sm font-medium text-[#D8D4CB] hover:border-[#D4A14B] cursor-pointer"
              >
                Importar backup (.json)
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Spotlight card */}
            <article className="rounded-lg border border-[#D4A14B]/30 bg-[#161619] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 relative min-h-[200px] sm:min-h-[240px] bg-[#0E0E10] overflow-hidden">
                {hasUltimaTelaCover ? (
                  <img
                    src={ultimaTelaWorldImg}
                    alt={`Cena conceitual de ${featured.title}`}
                    onError={() => setCoverFailed(true)}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col justify-end p-6 bg-gradient-to-br from-[#1C1C20] via-[#141417] to-[#0E0E10]">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9C9A93]">
                      Paleta de referência
                    </p>
                    <div className="mt-3 flex h-3 w-full overflow-hidden rounded-sm border border-white/10">
                      {featured.palette.length > 0 ? (
                        featured.palette.map((sw, idx) => (
                          <span
                            key={`${sw.hex}-${idx}`}
                            style={{ backgroundColor: sw.hex }}
                            className="flex-1"
                            title={`${sw.nome} (${sw.hex})`}
                          />
                        ))
                      ) : (
                        <span className="flex-1 bg-[#D4A14B]/30" />
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 flex flex-col justify-between gap-6 p-5 sm:p-8">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs text-[#9C9A93]">
                    <span className="font-mono text-[11px] text-[#D8D4CB] break-all">
                      {featured.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatToneLabel(featured.tone)}</span>
                    {featured.governanceState ? (
                      <GovernanceBadge
                        state={featured.governanceState}
                        version={featured.governanceVersion}
                        needsReview={featured.needsReview}
                        compact
                      />
                    ) : (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Sem estado definido</span>
                      </>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
                      {featured.title}
                    </h3>
                    {featured.logline && (
                      <p className="text-sm leading-relaxed text-[#D8D4CB]/85 line-clamp-3">
                        {featured.logline}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#9C9A93] tabular-nums">
                    <span>{featured.episodesCount} episódios</span>
                    <span aria-hidden="true">·</span>
                    <span>{featured.charactersCount} personagens</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {featured.locksCount}{' '}
                      {featured.locksCount === 1 ? 'capítulo travado' : 'capítulos travados'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      {featured.lastActivityAt
                        ? `${
                            featured.lastActivitySource === 'evento'
                              ? 'Último evento'
                              : 'Atualizado'
                          }: ${formatPtBrDate(featured.lastActivityAt)}`
                        : 'Sem data registrada'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onOpenProject(featured.id)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-5 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] cursor-pointer whitespace-nowrap"
                  >
                    <span>Continuar trabalhando</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProject(featured.id, 'memoria')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-white/15 px-4 text-sm font-medium text-[#D8D4CB] transition-colors hover:border-[#D4A14B] hover:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
                  >
                    <Shield className="h-4 w-4 text-[#D4A14B]" />
                    <span>Governança e travas</span>
                  </button>
                </div>
              </div>
            </article>

            {/* Other persisted projects (concise rows) */}
            {metrics.secondaryProjects.length > 0 && (
              <div className="rounded-lg border border-white/10 bg-[#161619] divide-y divide-white/10">
                {metrics.secondaryProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h4 className="font-display text-lg font-semibold text-[#F4F1EA] truncate">
                          {proj.title}
                        </h4>
                        {proj.governanceState && (
                          <GovernanceBadge
                            state={proj.governanceState}
                            version={proj.governanceVersion}
                            needsReview={proj.needsReview}
                            compact
                          />
                        )}
                      </div>
                      <p className="text-xs text-[#9C9A93] tabular-nums">
                        <span className="font-mono text-[11px]">{proj.id}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{proj.episodesCount} episódios</span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {proj.lastActivityAt
                            ? `Atualizado: ${formatPtBrDate(proj.lastActivityAt)}`
                            : 'Sem data'}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj.id)}
                      className="inline-flex min-h-[44px] items-center justify-center sm:justify-start gap-1.5 rounded-md border border-white/12 px-4 text-xs font-medium text-[#D4A14B] hover:border-[#D4A14B] hover:bg-[#D4A14B]/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Abrir projeto</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* E. Acesso rápido */}
      <section aria-labelledby="acesso-rapido-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2
            id="acesso-rapido-heading"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9C9A93]"
          >
            Acesso rápido
          </h2>
          <p className="text-xs text-[#9C9A93]">
            Atalhos diretos para as áreas operacionais disponíveis no Cânone.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-white/10 rounded-lg bg-[#161619] overflow-hidden">
          {quickShortcuts.map((item, index) => {
            const Icon = item.Icon;
            const isLast = index === quickShortcuts.length - 1;
            const borderClasses = [
              isLast ? 'border-b-0' : 'border-b',
              index >= 4 ? 'sm:border-b-0' : 'sm:border-b',
              index >= 3 ? 'lg:border-b-0' : 'lg:border-b',
              index % 2 === 0 ? 'sm:border-r' : 'sm:border-r-0',
              (index + 1) % 3 === 0 ? 'lg:border-r-0' : 'lg:border-r',
            ].join(' ');
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className={`group flex flex-col justify-between gap-4 p-5 sm:p-6 text-left border-white/10 transition-colors hover:bg-[#1C1C20] cursor-pointer min-h-[120px] ${borderClasses}`}
              >
                <div className="flex items-start justify-between gap-3 w-full">
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[#D4A14B] shrink-0" />
                    <span className="font-display text-lg font-semibold text-[#F4F1EA]">
                      {item.title}
                    </span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#9C9A93] group-hover:text-[#D4A14B] transition-colors shrink-0" />
                </div>
                <p className="text-xs leading-relaxed text-[#9C9A93]">{item.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* F. Atividade recente (somente histórico real) */}
      <section id="atividade-recente" aria-labelledby="atividade-recente-heading" className="space-y-4 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2
            id="atividade-recente-heading"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9C9A93]"
          >
            Atividade recente
          </h2>
          <p className="text-xs text-[#9C9A93]">
            {metrics.totalActivityEvents > 0
              ? `Exibindo ${metrics.recentActivities.length} de ${metrics.totalActivityEvents} evento(s) registrado(s).`
              : 'Transições de governança, versões, alertas e execuções de IA aparecerão aqui.'}
          </p>
        </div>

        {metrics.recentActivities.length === 0 ? (
          <div className="rounded-lg border border-dashed border-white/15 bg-[#161619] px-6 py-10 text-center space-y-4">
            <AlertCircle className="h-6 w-6 text-[#9C9A93] mx-auto" />
            <div className="space-y-1 max-w-lg mx-auto">
              <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Nenhuma atividade registrada ainda
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-[#9C9A93]">
                O histórico não simula eventos. Assim que você registrar uma transição de governança,
                salvar uma versão, abrir um alerta ou executar uma análise de IA, o registro real
                será listado em ordem cronológica.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {featured && (
                <button
                  type="button"
                  onClick={() => onOpenProject(featured.id, 'memoria')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/15 px-4 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer"
                >
                  Abrir Governança e Versões
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('inteligencia')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/15 px-4 text-xs font-medium text-[#D8D4CB] hover:border-[#D4A14B] cursor-pointer"
              >
                Abrir Inteligência
              </button>
            </div>
          </div>
        ) : (
          <ul className="rounded-lg border border-white/10 bg-[#161619] divide-y divide-white/10">
            {metrics.recentActivities.map((item) => {
              const meta = ACTIVITY_KIND_META[item.kind];
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProject(item.projectId, item.targetTab, item.targetView);
                    }}
                    className="group flex w-full flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-6 px-4 sm:px-6 py-4 text-left transition-colors hover:bg-[#1C1C20] cursor-pointer min-h-[56px]"
                  >
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                        <span className={`font-mono uppercase tracking-wider ${meta.colorClass}`}>
                          {meta.label}
                        </span>
                        <span aria-hidden="true" className="text-[#9C9A93]">·</span>
                        <span className="text-[#D8D4CB] font-medium truncate max-w-[240px]">
                          {item.projectTitle}
                        </span>
                        <span aria-hidden="true" className="text-[#9C9A93]">·</span>
                        <span className="text-[#9C9A93]">{item.areaLabel}</span>
                      </div>
                      <p className="text-sm font-medium text-[#F4F1EA] group-hover:text-[#D4A14B] transition-colors">
                        {item.title}
                      </p>
                      {item.detail && (
                        <p className="text-xs leading-relaxed text-[#9C9A93] line-clamp-2">
                          {item.detail}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#9C9A93] shrink-0 sm:pt-0.5">
                      <span>{formatPtBrDateTime(item.timestamp)}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100 group-hover:text-[#D4A14B] transition-all" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
