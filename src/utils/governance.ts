import type { FranchiseBible } from '../types';

export const GOVERNANCE_STATES = [
  'PROPOSTA',
  'RASCUNHO',
  'EM_REVISAO',
  'APROVADO',
  'REJEITADO',
  'SUBSTITUIDO',
  'ARQUIVADO',
] as const;

export type GovernanceState = (typeof GOVERNANCE_STATES)[number];

export type GovernanceDepartment =
  | 'central'
  | 'projetos'
  | 'biblia'
  | 'personagens'
  | 'mundo'
  | 'narrativa'
  | 'inteligencia'
  | 'continuidade'
  | 'direcao_arte'
  | 'producao'
  | 'validacao'
  | 'administracao'
  | 'comercial'
  | 'biblioteca';

export type GovernanceTargetType =
  | 'projeto_visao'
  | 'franquia_ip'
  | 'bloco_canon'
  | 'cronica'
  | 'personagem'
  | 'regra_mundo'
  | 'episodio'
  | 'cena_roteiro'
  | 'parecer_ia'
  | 'regra_memoria'
  | 'referencia_visual'
  | 'traje'
  | 'paleta'
  | 'plano_producao'
  | 'achado_auditoria'
  | 'trava_governanca'
  | 'estrategia_comercial'
  | 'template_conhecimento';

export type GovernanceActorType = 'humano' | 'sistema' | 'ia';

export interface GovernanceReviewNote {
  id: string;
  autor: string;
  autorUid: string;
  versaoSubmetida: number;
  comentario: string;
  criadoEm: string;
}

export interface GovernanceTransitionLog {
  id: string;
  recordId: string;
  projectId: string;
  fromState: GovernanceState;
  toState: GovernanceState;
  versionInvolved: number;
  actorUid: string;
  actorName: string;
  actorType: GovernanceActorType;
  justification: string;
  origin: string;
  validationResult: 'permitida' | 'bloqueada';
  replacedById?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface GovernanceRecord {
  id: string;
  projectId: string;
  department: GovernanceDepartment;
  targetType: GovernanceTargetType;
  targetId: string;
  title: string;
  state: GovernanceState;
  version: number;
  approvedVersion?: number;
  approvedSnapshot?: unknown;
  currentSnapshot?: unknown;
  submittedVersion?: number;
  reviewRequestedBy?: string;
  reviewRequestedAt?: string;
  reviewNotes: GovernanceReviewNote[];
  createdBy: string;
  updatedBy: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
  stateEnteredAt: string;
  justification: string;
  replacedById?: string;
  derivedFromId?: string;
  sourceMetadata: Record<string, unknown>;
  lockVersion: number;
  needsReview?: boolean;
}

export interface GovernanceStateMeta {
  id: GovernanceState;
  label: string;
  shortLabel: string;
  description: string;
  isCanonicalReference: boolean;
  isClosedHistorical: boolean;
}

export const GOVERNANCE_STATE_META: Record<GovernanceState, GovernanceStateMeta> = {
  PROPOSTA: {
    id: 'PROPOSTA',
    label: 'Proposta',
    shortLabel: 'Proposta',
    description: 'Ideia ou sugestão ainda não incorporada formalmente ao cânone.',
    isCanonicalReference: false,
    isClosedHistorical: false,
  },
  RASCUNHO: {
    id: 'RASCUNHO',
    label: 'Rascunho',
    shortLabel: 'Rascunho',
    description: 'Conteúdo em desenvolvimento ativo, preservando versões anteriores.',
    isCanonicalReference: false,
    isClosedHistorical: false,
  },
  EM_REVISAO: {
    id: 'EM_REVISAO',
    label: 'Em revisão',
    shortLabel: 'Em revisão',
    description: 'Submetido a avaliação formal com versão congelada para parecer.',
    isCanonicalReference: false,
    isClosedHistorical: false,
  },
  APROVADO: {
    id: 'APROVADO',
    label: 'Aprovado',
    shortLabel: 'Aprovado',
    description: 'Referência canônica oficial dentro do escopo e versão aprovados.',
    isCanonicalReference: true,
    isClosedHistorical: false,
  },
  REJEITADO: {
    id: 'REJEITADO',
    label: 'Rejeitado',
    shortLabel: 'Rejeitado',
    description: 'Avaliado e recusado com justificativa; preservado no histórico.',
    isCanonicalReference: false,
    isClosedHistorical: true,
  },
  SUBSTITUIDO: {
    id: 'SUBSTITUIDO',
    label: 'Substituído',
    shortLabel: 'Substituído',
    description: 'Superado formalmente por outro registro; não é referência atual.',
    isCanonicalReference: false,
    isClosedHistorical: true,
  },
  ARQUIVADO: {
    id: 'ARQUIVADO',
    label: 'Arquivado',
    shortLabel: 'Arquivado',
    description: 'Retirado do fluxo operacional ativo e preservado para consulta.',
    isCanonicalReference: false,
    isClosedHistorical: true,
  },
};

export const DEPARTMENT_LABELS: Record<GovernanceDepartment, string> = {
  central: '01. Central de Operações',
  projetos: '02. Projetos & IP',
  biblia: '03. Bíblia & Regras',
  personagens: '04. Personagens',
  mundo: '05. Mundo',
  narrativa: '06. Narrativa',
  inteligencia: '07. Inteligência & Agentes',
  continuidade: '08. Continuidade',
  direcao_arte: '09. Direção de Arte',
  producao: '10. Produção Audiovisual',
  validacao: '11. Validação & Auditoria',
  administracao: '12. Administração & Travas',
  comercial: '13. Comercial & Público',
  biblioteca: '14. Biblioteca & Referências',
};

/**
 * Single authoritative transition table for the 7-state lifecycle.
 * No module may invent parallel transition conditionals outside this map.
 */
export const ALLOWED_TRANSITIONS: Record<GovernanceState, readonly GovernanceState[]> = {
  PROPOSTA: ['RASCUNHO', 'EM_REVISAO', 'REJEITADO', 'ARQUIVADO'],
  RASCUNHO: ['EM_REVISAO', 'REJEITADO', 'ARQUIVADO'],
  EM_REVISAO: ['RASCUNHO', 'APROVADO', 'REJEITADO', 'ARQUIVADO'],
  APROVADO: ['RASCUNHO', 'SUBSTITUIDO', 'ARQUIVADO'],
  REJEITADO: ['ARQUIVADO'],
  SUBSTITUIDO: ['ARQUIVADO'],
  ARQUIVADO: ['RASCUNHO'],
};

const STATES_REQUIRING_JUSTIFICATION = new Set<GovernanceState>([
  'REJEITADO',
  'SUBSTITUIDO',
  'ARQUIVADO',
]);

export interface TransitionValidationInput {
  recordId?: string;
  fromState: GovernanceState;
  toState: GovernanceState;
  actorType: GovernanceActorType;
  justification?: string;
  replacedById?: string;
  expectedContentVersion?: number;
  currentContentVersion: number;
  submittedVersion?: number;
  isReopening?: boolean;
}

export interface TransitionValidationResult {
  allowed: boolean;
  code?:
    | 'SAME_STATE'
    | 'INVALID_TRANSITION'
    | 'AI_FORBIDDEN'
    | 'JUSTIFICATION_REQUIRED'
    | 'REPLACEMENT_REQUIRED'
    | 'INVALID_REPLACEMENT_TARGET'
    | 'REVIEW_VERSION_MISMATCH'
    | 'REOPEN_EXPLICIT_REQUIRED';
  message?: string;
}

export function validateGovernanceTransition(
  input: TransitionValidationInput
): TransitionValidationResult {
  const {
    recordId,
    fromState,
    toState,
    actorType,
    justification = '',
    replacedById,
    expectedContentVersion,
    currentContentVersion,
    submittedVersion,
    isReopening = false,
  } = input;

  if (fromState === toState) {
    return {
      allowed: false,
      code: 'SAME_STATE',
      message: `O registro já se encontra no estado ${GOVERNANCE_STATE_META[toState].label}.`,
    };
  }

  // AI cannot autonomously approve, supersede, archive, or reopen closed records
  if (
    actorType === 'ia' &&
    (toState === 'APROVADO' ||
      toState === 'SUBSTITUIDO' ||
      toState === 'ARQUIVADO' ||
      fromState === 'APROVADO' ||
      fromState === 'REJEITADO' ||
      fromState === 'SUBSTITUIDO' ||
      fromState === 'ARQUIVADO')
  ) {
    return {
      allowed: false,
      code: 'AI_FORBIDDEN',
      message:
        'A inteligência artificial não tem autoridade para aprovar, substituir, arquivar ou alterar registros oficiais sem autorização humana.',
    };
  }

  const allowedTargets = ALLOWED_TRANSITIONS[fromState] || [];
  if (!allowedTargets.includes(toState)) {
    return {
      allowed: false,
      code: 'INVALID_TRANSITION',
      message: `Transição proibida: ${GOVERNANCE_STATE_META[fromState].label} não pode ir diretamente para ${GOVERNANCE_STATE_META[toState].label}.`,
    };
  }

  // Archived reopening must be explicit and justified
  if (fromState === 'ARQUIVADO' && toState === 'RASCUNHO' && !isReopening) {
    return {
      allowed: false,
      code: 'REOPEN_EXPLICIT_REQUIRED',
      message: 'Reabrir conteúdo arquivado exige procedimento explícito de reabertura com justificativa.',
    };
  }

  const needsReason =
    STATES_REQUIRING_JUSTIFICATION.has(toState) ||
    (fromState === 'APROVADO' && toState === 'RASCUNHO') ||
    (fromState === 'ARQUIVADO' && toState === 'RASCUNHO');

  if (needsReason && justification.trim().length < 5) {
    return {
      allowed: false,
      code: 'JUSTIFICATION_REQUIRED',
      message: `Informe uma justificativa clara (mínimo 5 caracteres) para mover de ${GOVERNANCE_STATE_META[fromState].label} para ${GOVERNANCE_STATE_META[toState].label}.`,
    };
  }

  if (toState === 'SUBSTITUIDO') {
    if (!replacedById || !replacedById.trim()) {
      return {
        allowed: false,
        code: 'REPLACEMENT_REQUIRED',
        message: 'Substituição formal exige informar o identificador do registro substituto.',
      };
    }
    if (recordId && replacedById.trim() === recordId) {
      return {
        allowed: false,
        code: 'INVALID_REPLACEMENT_TARGET',
        message: 'Um registro não pode substituir a si mesmo.',
      };
    }
  }

  // Prevent silent approval of a version different from the one submitted for review
  if (fromState === 'EM_REVISAO' && toState === 'APROVADO') {
    const versionToApprove = submittedVersion ?? currentContentVersion;
    if (
      typeof expectedContentVersion === 'number' &&
      expectedContentVersion !== versionToApprove
    ) {
      return {
        allowed: false,
        code: 'REVIEW_VERSION_MISMATCH',
        message: `Conflito de revisão: a versão submetida é v${versionToApprove}, mas foi solicitada aprovação para v${expectedContentVersion}. Reenvie para revisão antes de aprovar.`,
      };
    }
    if (submittedVersion !== undefined && submittedVersion !== currentContentVersion) {
      return {
        allowed: false,
        code: 'REVIEW_VERSION_MISMATCH',
        message: `O conteúdo foi alterado (v${currentContentVersion}) após ser submetido para revisão (v${submittedVersion}). Submeta a versão atual antes de aprovar.`,
      };
    }
  }

  return { allowed: true };
}

export interface ExecuteTransitionParams {
  record: GovernanceRecord;
  toState: GovernanceState;
  actorUid: string;
  actorName: string;
  actorType: GovernanceActorType;
  justification?: string;
  origin?: string;
  replacedById?: string;
  expectedContentVersion?: number;
  newSnapshot?: unknown;
  isReopening?: boolean;
}

export function executeGovernanceTransition(params: ExecuteTransitionParams): {
  ok: boolean;
  error?: TransitionValidationResult;
  record?: GovernanceRecord;
  transition?: GovernanceTransitionLog;
  blockedTransition?: GovernanceTransitionLog;
} {
  const {
    record,
    toState,
    actorUid,
    actorName,
    actorType,
    justification = '',
    origin = 'Estúdio Cânone',
    replacedById,
    expectedContentVersion,
    newSnapshot,
    isReopening = false,
  } = params;

  const check = validateGovernanceTransition({
    recordId: record.id,
    fromState: record.state,
    toState,
    actorType,
    justification,
    replacedById,
    expectedContentVersion,
    currentContentVersion: record.version,
    submittedVersion: record.submittedVersion,
    isReopening,
  });

  const now = new Date().toISOString();

  if (!check.allowed) {
    const blockedTransition: GovernanceTransitionLog = {
      id: `gov-blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recordId: record.id,
      projectId: record.projectId,
      fromState: record.state,
      toState,
      versionInvolved: record.version,
      actorUid,
      actorName,
      actorType,
      justification: check.message || justification.trim() || 'Transição bloqueada.',
      origin,
      validationResult: 'bloqueada',
      replacedById: replacedById?.trim() || undefined,
      metadata: { errorCode: check.code },
      createdAt: now,
    };
    return { ok: false, error: check, blockedTransition };
  }

  const isNewDraftFromApproved = record.state === 'APROVADO' && toState === 'RASCUNHO';
  const nextVersion = isNewDraftFromApproved ? record.version + 1 : record.version;
  const nextSnapshot = newSnapshot !== undefined ? newSnapshot : record.currentSnapshot;

  const updatedRecord: GovernanceRecord = {
    ...record,
    state: toState,
    version: nextVersion,
    currentSnapshot: nextSnapshot,
    updatedBy: actorName,
    updatedAt: now,
    stateEnteredAt: now,
    justification: justification.trim() || record.justification,
    lockVersion: record.lockVersion + 1,
    needsReview: toState === 'EM_REVISAO' ? Boolean(record.needsReview) : false,
    ...(toState === 'RASCUNHO'
      ? {
          submittedVersion: undefined,
          reviewRequestedBy: undefined,
          reviewRequestedAt: undefined,
        }
      : {}),
    ...(toState === 'EM_REVISAO'
      ? {
          submittedVersion: nextVersion,
          reviewRequestedBy: actorName,
          reviewRequestedAt: now,
        }
      : {}),
    ...(toState === 'APROVADO'
      ? {
          approvedVersion: nextVersion,
          approvedSnapshot: nextSnapshot,
          approvedBy: actorName,
          approvedAt: now,
        }
      : {}),
    ...(toState === 'SUBSTITUIDO'
      ? {
          replacedById: replacedById?.trim(),
        }
      : {}),
  };

  const transition: GovernanceTransitionLog = {
    id: `gov-tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recordId: record.id,
    projectId: record.projectId,
    fromState: record.state,
    toState,
    versionInvolved: nextVersion,
    actorUid,
    actorName,
    actorType,
    justification: justification.trim() || `Transição para ${GOVERNANCE_STATE_META[toState].label}`,
    origin,
    validationResult: 'permitida',
    replacedById: toState === 'SUBSTITUIDO' ? replacedById?.trim() : undefined,
    createdAt: now,
  };

  return { ok: true, record: updatedRecord, transition };
}

/**
 * Explicit audited reopening for REJEITADO or SUBSTITUIDO:
 * creates a brand new PROPOSTA derived from the closed record without silently mutating historical truth.
 */
export function createDerivedProposalFromClosed(params: {
  sourceRecord: GovernanceRecord;
  actorUid: string;
  actorName: string;
  justification: string;
  newTitle?: string;
}): {
  ok: boolean;
  message?: string;
  newRecord?: GovernanceRecord;
  transition?: GovernanceTransitionLog;
} {
  const { sourceRecord, actorUid, actorName, justification, newTitle } = params;
  if (sourceRecord.state !== 'REJEITADO' && sourceRecord.state !== 'SUBSTITUIDO') {
    return {
      ok: false,
      message: 'A criação de proposta derivada só se aplica a registros Rejeitados ou Substituídos.',
    };
  }
  if (justification.trim().length < 5) {
    return {
      ok: false,
      message: 'Informe justificativa clara (mínimo 5 caracteres) para derivar nova proposta.',
    };
  }

  const now = new Date().toISOString();
  const newId = `gov-prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const newRecord: GovernanceRecord = {
    id: newId,
    projectId: sourceRecord.projectId,
    department: sourceRecord.department,
    targetType: sourceRecord.targetType,
    targetId: `${sourceRecord.targetId}-rev-${Date.now().toString(36)}`,
    title: newTitle?.trim() || `${sourceRecord.title} (Nova Proposta)`,
    state: 'PROPOSTA',
    version: 1,
    currentSnapshot: sourceRecord.currentSnapshot,
    reviewNotes: [],
    createdBy: actorName,
    updatedBy: actorName,
    createdAt: now,
    updatedAt: now,
    stateEnteredAt: now,
    justification: justification.trim(),
    derivedFromId: sourceRecord.id,
    sourceMetadata: {
      origin: 'Reabertura controlada como nova proposta',
      derivedFromState: sourceRecord.state,
      derivedFromVersion: sourceRecord.version,
    },
    lockVersion: 1,
  };

  const transition: GovernanceTransitionLog = {
    id: `gov-tr-reopen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recordId: newId,
    projectId: sourceRecord.projectId,
    fromState: sourceRecord.state,
    toState: 'PROPOSTA',
    versionInvolved: 1,
    actorUid,
    actorName,
    actorType: 'humano',
    justification: justification.trim(),
    origin: `Derivado de ${sourceRecord.id} (${sourceRecord.state})`,
    validationResult: 'permitida',
    metadata: { derivedFromId: sourceRecord.id, historicalRecordPreserved: true },
    createdAt: now,
  };

  return { ok: true, newRecord, transition };
}

/**
 * Formats authoritative governance state context for the 14 AI agents
 * so they strictly separate APROVADO truth from RASCUNHO/PROPOSTA/REJEITADO/SUBSTITUIDO.
 */
export function buildAgentGovernanceContext(bible: FranchiseBible): string {
  const records = bible.studio?.governanca?.records || [];
  if (records.length === 0) {
    return 'GOVERNANÇA DE ESTADOS: Nenhuma classificação formal sincronizada ainda; trate apenas itens explicitamente travados como oficiais e sinalize os demais como em revisão/rascunho.';
  }

  const byState: Record<GovernanceState, string[]> = {
    APROVADO: [],
    EM_REVISAO: [],
    RASCUNHO: [],
    PROPOSTA: [],
    REJEITADO: [],
    SUBSTITUIDO: [],
    ARQUIVADO: [],
  };

  records.forEach((r) => {
    byState[r.state]?.push(
      `[${r.department}/${r.targetType}] ${r.title} (v${r.approvedVersion ?? r.version}${r.replacedById ? ` -> substituto:${r.replacedById}` : ''})`
    );
  });

  return [
    'MAPA OFICIAL DE GOVERNANÇA DO CÂNONE (RESPEITE ESTRITAMENTE ESTA HIERARQUIA):',
    `- INFORMAÇÃO OFICIAL (APROVADO): ${byState.APROVADO.slice(0, 20).join(' | ') || 'Nenhum registro aprovado'}`,
    `- EM REVISÃO FORMAL (CONGELADO PARA PARECER): ${byState.EM_REVISAO.slice(0, 15).join(' | ') || 'Nenhum'}`,
    `- EM DESENVOLVIMENTO (RASCUNHO/PROPOSTA — NÃO É VERDADE OFICIAL): ${[...byState.RASCUNHO, ...byState.PROPOSTA].slice(0, 20).join(' | ') || 'Nenhum'}`,
    `- NÃO É VERDADE ATUAL (REJEITADO/SUBSTITUÍDO/ARQUIVADO — PROIBIDO USAR COMO REFERÊNCIA ATIVA): ${[...byState.REJEITADO, ...byState.SUBSTITUIDO, ...byState.ARQUIVADO].slice(0, 15).join(' | ') || 'Nenhum'}`,
    'REGRA PARA A IA: Você pode propor ajustes (PROPOSTA/RASCUNHO) e recomendar aprovação, mas NUNCA aprovar, substituir ou alterar o estado oficial autonomamente.',
  ].join('\n');
}
