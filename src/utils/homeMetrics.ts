import type { FranchiseBible, PillarKey } from '../types';
import {
  DEPARTMENT_LABELS,
  GOVERNANCE_STATE_META,
  type GovernanceState,
} from './governance.ts';
import { ensureStudioState } from './studioVersioning.ts';

export const ULTIMA_TELA_ID = 'franquia-a-ultima-tela';

export type HomeNavTarget = 'inicio' | 'estudio' | 'inteligencia' | 'projetos' | 'prompts' | 'metodo';

export interface HomePendingBreakdown {
  total: number;
  auditFindingsOpen: number;
  rippleAlertsOpen: number;
  writersRoomPending: number;
  productionTasksPending: number;
  versionSnapshotsPending: number;
  primaryTarget?: {
    projectId: string;
    view: HomeNavTarget;
    tab?: PillarKey;
    label: string;
  };
}

export interface HomeReviewSummary {
  total: number;
  inFormalReview: number;
  flaggedForReview: number;
  primaryProjectId?: string;
}

export type HomeActivityKind =
  | 'governanca'
  | 'versao'
  | 'alerta'
  | 'auditoria'
  | 'agente'
  | 'sala'
  | 'restauracao'
  | 'pesquisa'
  | 'producao'
  | 'diagnostico';

export interface HomeActivityItem {
  id: string;
  kind: HomeActivityKind;
  title: string;
  detail: string;
  projectId: string;
  projectTitle: string;
  areaLabel: string;
  timestamp: string;
  timestampMs: number;
  targetView: HomeNavTarget;
  targetTab?: PillarKey;
}

export interface HomeFeaturedProject {
  id: string;
  title: string;
  subtitle: string;
  logline: string;
  tone: string;
  governanceState: GovernanceState | null;
  governanceVersion?: number;
  needsReview: boolean;
  lastActivityAt: string | null;
  lastActivitySource: 'evento' | 'atualizado_em' | null;
  episodesCount: number;
  charactersCount: number;
  locksCount: number;
  palette: FranchiseBible['cores']['paleta'];
  isUltimaTela: boolean;
  isActive: boolean;
}

export interface HomeDashboardMetrics {
  activeProjectsCount: number;
  pending: HomePendingBreakdown;
  awaitingReview: HomeReviewSummary;
  recentActivities: HomeActivityItem[];
  totalActivityEvents: number;
  featuredProject: HomeFeaturedProject | null;
  secondaryProjects: HomeFeaturedProject[];
}

function parseTimestampMs(raw?: string | null): number {
  if (!raw || typeof raw !== 'string') return 0;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function safeTruncate(text: string, maxLen: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function toProjectCardData(
  bible: FranchiseBible,
  activeId: string,
  latestEventMsByProject: Map<string, string>
): HomeFeaturedProject {
  const studio = ensureStudioState(bible);
  const ipRecord = studio.governanca?.records.find((r) => r.targetType === 'franquia_ip');
  const latestEventIso = latestEventMsByProject.get(bible.id) || null;
  const updatedIso = parseTimestampMs(bible.atualizadoEm) > 0 ? bible.atualizadoEm : null;

  const latestEventMs = parseTimestampMs(latestEventIso);
  const updatedMs = parseTimestampMs(updatedIso);

  let lastActivityAt: string | null = null;
  let lastActivitySource: HomeFeaturedProject['lastActivitySource'] = null;
  if (latestEventMs >= updatedMs && latestEventIso) {
    lastActivityAt = latestEventIso;
    lastActivitySource = 'evento';
  } else if (updatedIso) {
    lastActivityAt = updatedIso;
    lastActivitySource = 'atualizado_em';
  }

  return {
    id: bible.id,
    title: bible.tituloDaFranquia,
    subtitle: bible.subtitulo || '',
    logline: bible.logline || '',
    tone: bible.tom,
    governanceState: ipRecord?.state ?? null,
    governanceVersion: ipRecord?.version,
    needsReview: Boolean(ipRecord?.needsReview),
    lastActivityAt,
    lastActivitySource,
    episodesCount: Array.isArray(bible.episodios) ? bible.episodios.length : 0,
    charactersCount: Array.isArray(bible.personagens) ? bible.personagens.length : 0,
    locksCount: Array.isArray(studio.travas) ? studio.travas.length : 0,
    palette: Array.isArray(bible.cores?.paleta) ? bible.cores.paleta : [],
    isUltimaTela: bible.id === ULTIMA_TELA_ID,
    isActive: bible.id === activeId,
  };
}

/**
 * Pure aggregation of real workspace data for the Cânone Home Page.
 * Guarantees zero invented numbers, zero synthetic activity events,
 * and honest empty collections when no records exist.
 */
export function buildHomeDashboardMetrics(
  projects: FranchiseBible[],
  activeId: string,
  options?: { maxActivities?: number }
): HomeDashboardMetrics {
  const maxActivities = options?.maxActivities ?? 12;

  if (!Array.isArray(projects) || projects.length === 0) {
    return {
      activeProjectsCount: 0,
      pending: {
        total: 0,
        auditFindingsOpen: 0,
        rippleAlertsOpen: 0,
        writersRoomPending: 0,
        productionTasksPending: 0,
        versionSnapshotsPending: 0,
      },
      awaitingReview: {
        total: 0,
        inFormalReview: 0,
        flaggedForReview: 0,
      },
      recentActivities: [],
      totalActivityEvents: 0,
      featuredProject: null,
      secondaryProjects: [],
    };
  }

  let auditFindingsOpen = 0;
  let rippleAlertsOpen = 0;
  let writersRoomPending = 0;
  let productionTasksPending = 0;
  let versionSnapshotsPending = 0;

  let firstPendingTarget: HomePendingBreakdown['primaryTarget'];

  let inFormalReview = 0;
  let flaggedForReview = 0;
  let firstReviewProjectId: string | undefined;

  const events: HomeActivityItem[] = [];
  const latestEventIsoByProject = new Map<string, string>();

  const recordLatestProjectEvent = (projectId: string, iso: string) => {
    const ms = parseTimestampMs(iso);
    if (ms <= 0) return;
    const prevMs = parseTimestampMs(latestEventIsoByProject.get(projectId));
    if (ms > prevMs) {
      latestEventIsoByProject.set(projectId, iso);
    }
  };

  for (const project of projects) {
    const studio = ensureStudioState(project);
    const projectTitle = project.tituloDaFranquia;

    // --- Pending items (strictly real records) ---
    const openAudits = (project.ultimaAuditoria?.achados || []).filter(
      (a) => a.status === 'aberto'
    );
    auditFindingsOpen += openAudits.length;
    if (!firstPendingTarget && openAudits.length > 0) {
      firstPendingTarget = {
        projectId: project.id,
        view: 'estudio',
        tab: 'auditor',
        label: 'Revisar achados do Auditor IA',
      };
    }

    const openRipples = (studio.alertasImpacto || []).filter((a) => !a.resolvido);
    rippleAlertsOpen += openRipples.length;
    if (!firstPendingTarget && openRipples.length > 0) {
      firstPendingTarget = {
        projectId: project.id,
        view: 'estudio',
        tab: 'memoria',
        label: 'Verificar alertas de impacto',
      };
    }

    const pendingRooms = (studio.historicoSalas || []).filter((s) => s.status === 'pendente');
    writersRoomPending += pendingRooms.length;
    if (!firstPendingTarget && pendingRooms.length > 0) {
      firstPendingTarget = {
        projectId: project.id,
        view: 'estudio',
        tab: 'sala',
        label: 'Decidir sessões da Sala de Roteiristas',
      };
    }

    const pendingProd = (studio.ultimoPlanoProducao?.tarefas || []).filter(
      (t) => t.status === 'pendente' || t.status === 'bloqueada'
    );
    productionTasksPending += pendingProd.length;
    if (!firstPendingTarget && pendingProd.length > 0) {
      firstPendingTarget = {
        projectId: project.id,
        view: 'inteligencia',
        label: 'Acompanhar tarefas de produção',
      };
    }

    const pendingSnapshots = (studio.versoes || []).filter((v) => v.aprovacao === 'pendente');
    versionSnapshotsPending += pendingSnapshots.length;
    if (!firstPendingTarget && pendingSnapshots.length > 0) {
      firstPendingTarget = {
        projectId: project.id,
        view: 'estudio',
        tab: 'memoria',
        label: 'Aprovar ou reverter versões pendentes',
      };
    }

    // --- Governance awaiting review (real records from studio.governanca) ---
    const govRecords = studio.governanca?.records || [];
    for (const rec of govRecords) {
      if (rec.state === 'EM_REVISAO') {
        inFormalReview += 1;
        if (!firstReviewProjectId) firstReviewProjectId = project.id;
      } else if (
        rec.needsReview &&
        rec.state !== 'APROVADO' &&
        rec.state !== 'REJEITADO' &&
        rec.state !== 'SUBSTITUIDO' &&
        rec.state !== 'ARQUIVADO'
      ) {
        flaggedForReview += 1;
        if (!firstReviewProjectId) firstReviewProjectId = project.id;
      }
    }

    // --- Recent real activity events ONLY (zero synthetic placeholders) ---
    const pushEvent = (item: Omit<HomeActivityItem, 'timestampMs'>) => {
      const ms = parseTimestampMs(item.timestamp);
      if (ms <= 0) return;
      recordLatestProjectEvent(item.projectId, item.timestamp);
      events.push({ ...item, timestampMs: ms });
    };

    for (const tr of studio.governanca?.transitions || []) {
      const fromLabel = GOVERNANCE_STATE_META[tr.fromState]?.shortLabel || tr.fromState;
      const toLabel = GOVERNANCE_STATE_META[tr.toState]?.shortLabel || tr.toState;
      const blockedSuffix = tr.validationResult === 'bloqueada' ? ' (bloqueada)' : '';
      const matchedRec = govRecords.find((r) => r.id === tr.recordId);
      const areaLabel = matchedRec
        ? DEPARTMENT_LABELS[matchedRec.department] || 'Governança'
        : tr.origin || 'Governança';

      pushEvent({
        id: `tr:${project.id}:${tr.id}`,
        kind: 'governanca',
        title: `${fromLabel} → ${toLabel}${blockedSuffix}`,
        detail: safeTruncate(
          matchedRec ? `${matchedRec.title} · ${tr.justification}` : tr.justification,
          120
        ),
        projectId: project.id,
        projectTitle,
        areaLabel,
        timestamp: tr.createdAt,
        targetView: 'estudio',
        targetTab: 'memoria',
      });
    }

    for (const ver of studio.versoes || []) {
      pushEvent({
        id: `ver:${project.id}:${ver.id}`,
        kind: 'versao',
        title: `Versão registrada · ${ver.alvo}`,
        detail: safeTruncate(`${ver.resumoMudanca} (${ver.autor})`, 120),
        projectId: project.id,
        projectTitle,
        areaLabel: 'Memória & Versões',
        timestamp: ver.criadoEm,
        targetView: 'estudio',
        targetTab: 'memoria',
      });
    }

    for (const alert of studio.alertasImpacto || []) {
      pushEvent({
        id: `rip:${project.id}:${alert.id}`,
        kind: 'alerta',
        title: alert.resolvido ? 'Alerta de impacto resolvido' : 'Alerta de impacto aberto',
        detail: safeTruncate(alert.origemAlteracao || alert.explicacao, 120),
        projectId: project.id,
        projectTitle,
        areaLabel: 'Continuidade & Travas',
        timestamp: alert.criadoEm,
        targetView: 'estudio',
        targetTab: 'memoria',
      });
    }

    if (studio.ultimaCenaRestaurada?.restauradaEm) {
      pushEvent({
        id: `rest:${project.id}:${studio.ultimaCenaRestaurada.restauradaEm}`,
        kind: 'restauracao',
        title: `Cena restaurada · ${studio.ultimaCenaRestaurada.titulo}`,
        detail: 'Texto revertido para a versão anterior na Sala de Roteiristas.',
        projectId: project.id,
        projectTitle,
        areaLabel: 'Sala de Roteiristas',
        timestamp: studio.ultimaCenaRestaurada.restauradaEm,
        targetView: 'estudio',
        targetTab: 'sala',
      });
    }

    for (const run of studio.ultimasAnalisesAgentes || []) {
      pushEvent({
        id: `run:${project.id}:${run.runId}`,
        kind: 'agente',
        title: `Parecer de ${run.agentName}`,
        detail: safeTruncate(
          run.parecerExecutivo || `${run.achados.length} achado(s) identificado(s).`,
          120
        ),
        projectId: project.id,
        projectTitle,
        areaLabel: 'Inteligência & Agentes',
        timestamp: run.executadoEm,
        targetView: 'inteligencia',
      });
    }

    for (const room of studio.historicoSalas || []) {
      pushEvent({
        id: `room:${project.id}:${room.id}`,
        kind: 'sala',
        title: `Sala de Roteiristas · ${room.alvoTitulo}`,
        detail: safeTruncate(room.objetivo || `Status: ${room.status}`, 120),
        projectId: project.id,
        projectTitle,
        areaLabel: 'Sala de Roteiristas',
        timestamp: room.criadoEm,
        targetView: 'estudio',
        targetTab: 'sala',
      });
    }

    if (project.ultimaAuditoria?.geradoEm) {
      const openCount = openAudits.length;
      pushEvent({
        id: `aud:${project.id}:${project.ultimaAuditoria.geradoEm}`,
        kind: 'auditoria',
        title: 'Auditoria editorial concluída',
        detail:
          openCount > 0
            ? `${openCount} achado(s) em aberto aguardando decisão.`
            : safeTruncate(project.ultimaAuditoria.resumoExecutivo || 'Sem pendências abertas.', 120),
        projectId: project.id,
        projectTitle,
        areaLabel: 'Auditor IA',
        timestamp: project.ultimaAuditoria.geradoEm,
        targetView: 'estudio',
        targetTab: 'auditor',
      });
    }

    for (const res of studio.pesquisas || []) {
      pushEvent({
        id: `res:${project.id}:${res.id}`,
        kind: 'pesquisa',
        title: 'Pesquisa factual registrada',
        detail: safeTruncate(res.consulta, 120),
        projectId: project.id,
        projectTitle,
        areaLabel: 'Pesquisa & Grounding',
        timestamp: res.criadoEm,
        targetView: 'inteligencia',
      });
    }

    if (studio.ultimoPlanoProducao?.criadoEm) {
      pushEvent({
        id: `prod:${project.id}:${studio.ultimoPlanoProducao.id}`,
        kind: 'producao',
        title: 'Plano executivo de produção',
        detail: safeTruncate(studio.ultimoPlanoProducao.resumoExecutivo, 120),
        projectId: project.id,
        projectTitle,
        areaLabel: 'Produção',
        timestamp: studio.ultimoPlanoProducao.criadoEm,
        targetView: 'inteligencia',
      });
    }

    if (studio.ultimoHub?.geradoEm) {
      pushEvent({
        id: `hub:${project.id}:${studio.ultimoHub.geradoEm}`,
        kind: 'diagnostico',
        title: 'Diagnóstico do Painel Central',
        detail: safeTruncate(studio.ultimoHub.sinteseExecutiva, 120),
        projectId: project.id,
        projectTitle,
        areaLabel: 'Inteligência',
        timestamp: studio.ultimoHub.geradoEm,
        targetView: 'inteligencia',
      });
    }
  }

  events.sort((a, b) => b.timestampMs - a.timestampMs);

  // Featured project strictly prefers persisted A Última Tela if present, else activeId, else most recent
  const ultimaTela = projects.find((p) => p.id === ULTIMA_TELA_ID);
  const activeProject = projects.find((p) => p.id === activeId);
  const featuredSource =
    ultimaTela ||
    activeProject ||
    [...projects].sort(
      (a, b) => parseTimestampMs(b.atualizadoEm) - parseTimestampMs(a.atualizadoEm)
    )[0];

  const featuredProject = featuredSource
    ? toProjectCardData(featuredSource, activeId, latestEventIsoByProject)
    : null;

  const secondaryProjects = projects
    .filter((p) => p.id !== featuredSource?.id)
    .sort((a, b) => parseTimestampMs(b.atualizadoEm) - parseTimestampMs(a.atualizadoEm))
    .map((p) => toProjectCardData(p, activeId, latestEventIsoByProject));

  const pendingTotal =
    auditFindingsOpen +
    rippleAlertsOpen +
    writersRoomPending +
    productionTasksPending +
    versionSnapshotsPending;

  return {
    activeProjectsCount: projects.length,
    pending: {
      total: pendingTotal,
      auditFindingsOpen,
      rippleAlertsOpen,
      writersRoomPending,
      productionTasksPending,
      versionSnapshotsPending,
      primaryTarget: firstPendingTarget,
    },
    awaitingReview: {
      total: inFormalReview + flaggedForReview,
      inFormalReview,
      flaggedForReview,
      primaryProjectId: firstReviewProjectId || featuredProject?.id,
    },
    recentActivities: events.slice(0, maxActivities),
    totalActivityEvents: events.length,
    featuredProject,
    secondaryProjects,
  };
}

export function formatPtBrDate(iso?: string | null): string {
  if (!iso) return 'Sem data';
  const ms = parseTimestampMs(iso);
  if (ms <= 0) return 'Sem data';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return 'Sem data';
  }
}

export function formatPtBrDateTime(iso?: string | null): string {
  if (!iso) return 'Sem registro';
  const ms = parseTimestampMs(iso);
  if (ms <= 0) return 'Sem registro';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Sem registro';
  }
}

export function formatToneLabel(tone?: string): string {
  switch (tone) {
    case 'fantasia-epica':
      return 'Fantasia Épica';
    case 'misterio-escola':
      return 'Mistério & Escola';
    case 'heroismo-tecnologico':
      return 'Heroísmo Tecnológico';
    case 'drama-sombrio':
      return 'Drama Sombrio';
    default:
      return 'Franquia';
  }
}
