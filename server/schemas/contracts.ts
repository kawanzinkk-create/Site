import { z } from 'zod';

export function buildApiErrorBody(params: {
  code: string;
  message: string;
  requestId?: string;
  details?: Record<string, unknown>;
}) {
  return {
    error: {
      code: params.code,
      message: params.message,
      requestId: params.requestId || `req_${Date.now().toString(36)}`,
      ...(params.details ? { details: params.details } : {}),
    },
  };
}

export const FranchiseBibleMinimalSchema = z
  .object({
    id: z.string().min(1).max(120),
    tituloDaFranquia: z.string().min(1).max(200),
    subtitulo: z.string().optional().default(''),
    logline: z.string().min(1),
    mundo: z.record(z.string(), z.unknown()),
    personagens: z.array(z.record(z.string(), z.unknown())),
    episodios: z.array(z.record(z.string(), z.unknown())),
  })
  .passthrough();

export const SaveProjectSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  expectedVersion: z.number().int().nonnegative().optional(),
  motivo: z.string().max(400).optional(),
});

export const UpdateLocksSchema = z.object({
  lockedPillars: z.array(z.string().min(1).max(60)).max(20),
  motivo: z.string().max(400).optional(),
});

export const RefinePillarContractSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  pillar: z.enum(['mundo', 'personagens', 'trajes', 'cores', 'episodios', 'som', 'prompts']),
  instruction: z.string().min(3).max(4000),
  projectId: z.string().min(1).max(120).optional(),
});

export const ApplyAuditFixContractSchema = z.object({
  mode: z.enum(['franquia', 'externo']).optional().default('franquia'),
  bible: FranchiseBibleMinimalSchema.optional(),
  externalText: z.string().max(60000).optional(),
  finding: z
    .object({
      id: z.string().optional(),
      titulo: z.string().min(1),
      explicacao: z.string().optional().default(''),
      sugestaoCorrecao: z.string().min(1),
      ondeAparece: z.string().optional().default(''),
      alvoCampo: z.string().optional().default('episodios'),
      trechoOriginalExterno: z.string().optional(),
    })
    .passthrough(),
});

export const ValidationRunRequestSchema = z.object({
  modo: z.enum(['rapida', 'agentes', 'completa']).optional().default('rapida'),
  challengeIds: z.array(z.string().min(1).max(80)).max(20).optional(),
});

export const GovernanceStateEnum = z.enum([
  'PROPOSTA',
  'RASCUNHO',
  'EM_REVISAO',
  'APROVADO',
  'REJEITADO',
  'SUBSTITUIDO',
  'ARQUIVADO',
]);

export const GovernanceDepartmentEnum = z.enum([
  'central',
  'projetos',
  'biblia',
  'personagens',
  'mundo',
  'narrativa',
  'inteligencia',
  'continuidade',
  'direcao_arte',
  'producao',
  'validacao',
  'administracao',
  'comercial',
  'biblioteca',
]);

export const GovernanceTargetTypeEnum = z.enum([
  'projeto_visao',
  'franquia_ip',
  'bloco_canon',
  'cronica',
  'personagem',
  'regra_mundo',
  'episodio',
  'cena_roteiro',
  'parecer_ia',
  'regra_memoria',
  'referencia_visual',
  'traje',
  'paleta',
  'plano_producao',
  'achado_auditoria',
  'trava_governanca',
  'estrategia_comercial',
  'template_conhecimento',
]);

export const CreateGovernanceRecordSchema = z.object({
  department: GovernanceDepartmentEnum,
  targetType: GovernanceTargetTypeEnum,
  targetId: z.string().min(1).max(160),
  title: z.string().min(2).max(240),
  initialState: z.enum(['PROPOSTA', 'RASCUNHO']).optional().default('PROPOSTA'),
  actorType: z.enum(['humano', 'sistema', 'ia']).optional().default('humano'),
  justification: z.string().max(1000).optional().default(''),
  currentSnapshot: z.unknown().optional(),
  sourceMetadata: z.record(z.string(), z.unknown()).optional().default({}),
});

export const GovernanceTransitionSchema = z.object({
  toState: GovernanceStateEnum,
  justification: z.string().max(1500).optional().default(''),
  expectedLockVersion: z.number().int().positive().optional(),
  expectedContentVersion: z.number().int().positive().optional(),
  replacedById: z.string().max(160).optional(),
  newSnapshot: z.unknown().optional(),
  origin: z.string().max(200).optional(),
  isReopening: z.boolean().optional().default(false),
  actorType: z.enum(['humano', 'sistema', 'ia']).optional().default('humano'),
});

export const GovernanceReopenSchema = z.object({
  justification: z.string().min(5).max(1500),
  newTitle: z.string().min(2).max(240).optional(),
  expectedLockVersion: z.number().int().positive().optional(),
  actorType: z.enum(['humano', 'sistema', 'ia']).optional().default('humano'),
});

export const GovernanceReviewNoteSchema = z.object({
  comentario: z.string().min(3).max(2000),
});

