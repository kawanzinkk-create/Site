import { relations } from 'drizzle-orm';
import { integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').notNull().default('proprietario'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: text('id').primaryKey(),
  ownerUserId: integer('owner_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  titulo: text('titulo').notNull(),
  subtitulo: text('subtitulo').notNull().default(''),
  schemaVersion: integer('schema_version').notNull().default(2),
  version: integer('version').notNull().default(1),
  lockedPillars: jsonb('locked_pillars').$type<string[]>().notNull().default([]),
  bibleJson: jsonb('bible_json').$type<Record<string, unknown>>().notNull(),
  deletedAt: timestamp('deleted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const canonVersions = pgTable('canon_versions', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  versionNumber: integer('version_number').notNull(),
  autor: text('autor').notNull(),
  autorUid: text('autor_uid').notNull(),
  alvo: text('alvo').notNull(),
  alvoTipo: text('alvo_tipo').notNull().default('pilar'),
  estado: text('estado').notNull().default('proposta'),
  resumoMudanca: text('resumo_mudanca').notNull(),
  motivo: text('motivo').notNull().default(''),
  conteudoAnterior: jsonb('conteudo_anterior').$type<unknown>().notNull(),
  conteudoNovo: jsonb('conteudo_novo').$type<unknown>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const memoryEntries = pgTable('memory_entries', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  categoria: text('categoria').notNull(),
  tipoMemoria: text('tipo_memoria').notNull().default('fato_canonico'),
  titulo: text('titulo').notNull(),
  conteudo: text('conteudo').notNull(),
  statusConfianca: text('status_confianca').notNull().default('proposta'),
  fonte: text('fonte').notNull(),
  origemId: text('origem_id').notNull().default(''),
  autor: text('autor').notNull().default('sistema'),
  versaoCanone: integer('versao_canone').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const continuityEdges = pgTable('continuity_edges', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  origemTipo: text('origem_tipo').notNull(),
  origemNome: text('origem_nome').notNull(),
  relacao: text('relacao').notNull(),
  destinoTipo: text('destino_tipo').notNull(),
  destinoNome: text('destino_nome').notNull(),
  evidencia: text('evidencia').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studioStateRecords = pgTable('studio_state_records', {
  scopeId: text('scope_id').primaryKey(),
  usageJson: jsonb('usage_json').$type<Record<string, unknown>>().notNull(),
  templatesJson: jsonb('templates_json').$type<unknown[]>().notNull(),
  activityLogJson: jsonb('activity_log_json').$type<unknown[]>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const validationRuns = pgTable('validation_runs', {
  runId: text('run_id').primaryKey(),
  projectId: text('project_id').notNull().default('global'),
  appVersion: text('app_version').notNull(),
  modo: text('modo').notNull(),
  resumoJson: jsonb('resumo_json').$type<Record<string, number>>().notNull(),
  resultadosJson: jsonb('resultados_json').$type<unknown[]>().notNull(),
  auditoriaFinalJson: jsonb('auditoria_final_json').$type<Record<string, unknown> | null>(),
  createdByUid: text('created_by_uid').notNull().default('system'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const securityAuditEvents = pgTable('security_audit_events', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  projectId: text('project_id').notNull().default('global'),
  acao: text('acao').notNull(),
  alvo: text('alvo').notNull().default(''),
  resultado: text('resultado').notNull(),
  detalhesJson: jsonb('detalhes_json').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const governanceRecords = pgTable('governance_records', {
  id: text('id').primaryKey(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  department: text('department').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  title: text('title').notNull(),
  state: text('state').notNull().default('PROPOSTA'),
  version: integer('version').notNull().default(1),
  approvedVersion: integer('approved_version'),
  approvedSnapshotJson: jsonb('approved_snapshot_json').$type<unknown>(),
  currentSnapshotJson: jsonb('current_snapshot_json').$type<unknown>(),
  submittedVersion: integer('submitted_version'),
  reviewRequestedBy: text('review_requested_by'),
  reviewRequestedAt: timestamp('review_requested_at'),
  reviewNotesJson: jsonb('review_notes_json').$type<unknown[]>().notNull().default([]),
  createdBy: text('created_by').notNull(),
  updatedBy: text('updated_by').notNull(),
  approvedBy: text('approved_by'),
  approvedAt: timestamp('approved_at'),
  stateEnteredAt: timestamp('state_entered_at').defaultNow().notNull(),
  justification: text('justification').notNull().default(''),
  replacedById: text('replaced_by_id'),
  derivedFromId: text('derived_from_id'),
  sourceMetadataJson: jsonb('source_metadata_json').$type<Record<string, unknown>>().notNull().default({}),
  lockVersion: integer('lock_version').notNull().default(1),
  needsReview: integer('needs_review').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const governanceTransitions = pgTable('governance_transitions', {
  id: text('id').primaryKey(),
  recordId: text('record_id')
    .references(() => governanceRecords.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: text('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  fromState: text('from_state').notNull(),
  toState: text('to_state').notNull(),
  versionInvolved: integer('version_involved').notNull(),
  actorUid: text('actor_uid').notNull(),
  actorName: text('actor_name').notNull(),
  actorType: text('actor_type').notNull().default('humano'),
  justification: text('justification').notNull().default(''),
  origin: text('origin').notNull().default('Estúdio Cânone'),
  validationResult: text('validation_result').notNull().default('permitida'),
  replacedById: text('replaced_by_id'),
  metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  securityEvents: many(securityAuditEvents),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, {
    fields: [projects.ownerUserId],
    references: [users.id],
  }),
  versions: many(canonVersions),
  memoryEntries: many(memoryEntries),
  continuityEdges: many(continuityEdges),
  governanceRecords: many(governanceRecords),
  governanceTransitions: many(governanceTransitions),
}));

export const governanceRecordsRelations = relations(governanceRecords, ({ one, many }) => ({
  project: one(projects, {
    fields: [governanceRecords.projectId],
    references: [projects.id],
  }),
  transitions: many(governanceTransitions),
}));

export const integrityProjectState = pgTable('integrity_project_state', {
  projectId: text('project_id').primaryKey(),
  registroMestreJson: jsonb('registro_mestre_json').$type<Record<string, unknown> | null>(),
  historicoRelatoriosJson: jsonb('historico_relatorios_json').$type<unknown[]>().notNull().default([]),
  historicoAlteracoesJson: jsonb('historico_alteracoes_json').$type<unknown[]>().notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const canonRuleHistory = pgTable('canon_rule_history', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull(),
  moduloOrigem: text('modulo_origem').notNull(),
  campoOuRegra: text('campo_ou_regra').notNull(),
  valorAnterior: text('valor_anterior').notNull(),
  novoValor: text('novo_valor').notNull(),
  motivo: text('motivo').notNull(),
  responsavel: text('responsavel').notNull(),
  aprovacao: text('aprovacao').notNull(),
  documentosAfetadosJson: jsonb('documentos_afetados_json').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});


