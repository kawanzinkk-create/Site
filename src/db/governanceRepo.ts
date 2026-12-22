import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import type { FranchiseBible } from '../types.ts';
import {
  createDerivedProposalFromClosed,
  executeGovernanceTransition,
  type GovernanceActorType,
  type GovernanceDepartment,
  type GovernanceRecord,
  type GovernanceReviewNote,
  type GovernanceState,
  type GovernanceTargetType,
  type GovernanceTransitionLog,
} from '../utils/governance.ts';
import { migrateBibleToGovernanceRecords } from '../utils/governanceMigration.ts';
import { db, isDatabaseConfigured } from './index.ts';
import {
  canonVersions,
  governanceRecords,
  governanceTransitions,
  projects,
} from './schema.ts';
import { recordSecurityEvent } from './users.ts';

export class GovernanceConflictError extends Error {
  public readonly code: string;
  public readonly details?: Record<string, unknown>;
  constructor(message: string, code = 'GOVERNANCE_CONFLICT', details?: Record<string, unknown>) {
    super(message);
    this.name = 'GovernanceConflictError';
    this.code = code;
    this.details = details;
  }
}

export class GovernanceForbiddenError extends Error {
  public readonly code: string;
  constructor(message: string, code = 'FORBIDDEN') {
    super(message);
    this.name = 'GovernanceForbiddenError';
    this.code = code;
  }
}

export class GovernanceValidationError extends Error {
  public readonly code: string;
  public readonly status: number;
  constructor(message: string, code = 'INVALID_GOVERNANCE_OPERATION', status = 422) {
    super(message);
    this.name = 'GovernanceValidationError';
    this.code = code;
    this.status = status;
  }
}

export class GovernanceNotFoundError extends Error {
  public readonly code: string;
  constructor(message: string, code = 'NOT_FOUND') {
    super(message);
    this.name = 'GovernanceNotFoundError';
    this.code = code;
  }
}

const GOVERNANCE_LEDGER_PATH = path.resolve(process.cwd(), 'data', 'server-governance.json');

interface GovernanceLedgerEntry {
  protectedTargets: Record<string, GovernanceState>;
}

function readGovernanceLedger(): Record<string, GovernanceLedgerEntry> {
  try {
    if (!fs.existsSync(GOVERNANCE_LEDGER_PATH)) return {};
    const parsed = JSON.parse(fs.readFileSync(GOVERNANCE_LEDGER_PATH, 'utf-8'));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, GovernanceLedgerEntry>) : {};
  } catch {
    return {};
  }
}

function writeGovernanceLedger(ledger: Record<string, GovernanceLedgerEntry>): void {
  try {
    const dir = path.dirname(GOVERNANCE_LEDGER_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${GOVERNANCE_LEDGER_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(ledger, null, 2), 'utf-8');
    fs.renameSync(tmp, GOVERNANCE_LEDGER_PATH);
  } catch (err) {
    console.warn('Falha ao gravar server-governance.json:', err);
  }
}

export function setServerGovernanceProtectedTargets(
  projectId: string,
  targets: Record<string, GovernanceState>
): void {
  const ledger = readGovernanceLedger();
  const filtered: Record<string, GovernanceState> = {};
  for (const [k, v] of Object.entries(targets)) {
    if (v === 'APROVADO' || v === 'EM_REVISAO') {
      filtered[k] = v;
    }
  }
  ledger[projectId] = { protectedTargets: filtered };
  writeGovernanceLedger(ledger);
}

function syncProtectedTargetsToLedger(projectId: string, records: GovernanceRecord[]): void {
  const targets: Record<string, GovernanceState> = {};
  for (const r of records) {
    if (r.state === 'APROVADO' || r.state === 'EM_REVISAO') {
      targets[r.targetId] = r.state;
    }
  }
  setServerGovernanceProtectedTargets(projectId, targets);
}

export async function getAuthoritativeGovernanceProtectedTargets(params: {
  projectId?: string;
  ownerUserId?: number;
}): Promise<{ protectedTargets: Record<string, GovernanceState>; source: 'postgresql' | 'server_ledger' | 'none' }> {
  const { projectId, ownerUserId } = params;
  if (!projectId) {
    return { protectedTargets: {}, source: 'none' };
  }

  const ledger = readGovernanceLedger();
  const ledgerTargets = ledger[projectId]?.protectedTargets || {};

  if (isDatabaseConfigured()) {
    try {
      const ownCheck =
        typeof ownerUserId === 'number'
          ? and(eq(projects.id, projectId), eq(projects.ownerUserId, ownerUserId), isNull(projects.deletedAt))
          : and(eq(projects.id, projectId), isNull(projects.deletedAt));

      const projectRow = await db.select({ id: projects.id }).from(projects).where(ownCheck).limit(1);
      if (projectRow[0]) {
        const rows = await db
          .select({ targetId: governanceRecords.targetId, state: governanceRecords.state })
          .from(governanceRecords)
          .where(
            and(
              eq(governanceRecords.projectId, projectId),
              inArray(governanceRecords.state, ['APROVADO', 'EM_REVISAO'])
            )
          );
        const merged: Record<string, GovernanceState> = { ...ledgerTargets };
        for (const row of rows) {
          merged[row.targetId] = row.state as GovernanceState;
        }
        return { protectedTargets: merged, source: 'postgresql' };
      }
    } catch (err) {
      console.error('Authoritative governance query failed:', err);
    }
  }

  if (Object.keys(ledgerTargets).length > 0) {
    return { protectedTargets: ledgerTargets, source: 'server_ledger' };
  }
  return { protectedTargets: {}, source: 'none' };
}

function rowToGovernanceRecord(row: typeof governanceRecords.$inferSelect): GovernanceRecord {
  return {
    id: row.id,
    projectId: row.projectId,
    department: row.department as GovernanceDepartment,
    targetType: row.targetType as GovernanceTargetType,
    targetId: row.targetId,
    title: row.title,
    state: row.state as GovernanceState,
    version: row.version,
    approvedVersion: row.approvedVersion ?? undefined,
    approvedSnapshot: row.approvedSnapshotJson ?? undefined,
    currentSnapshot: row.currentSnapshotJson ?? undefined,
    submittedVersion: row.submittedVersion ?? undefined,
    reviewRequestedBy: row.reviewRequestedBy ?? undefined,
    reviewRequestedAt: row.reviewRequestedAt ? row.reviewRequestedAt.toISOString() : undefined,
    reviewNotes: Array.isArray(row.reviewNotesJson)
      ? (row.reviewNotesJson as GovernanceReviewNote[])
      : [],
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    approvedBy: row.approvedBy ?? undefined,
    approvedAt: row.approvedAt ? row.approvedAt.toISOString() : undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    stateEnteredAt: row.stateEnteredAt.toISOString(),
    justification: row.justification,
    replacedById: row.replacedById ?? undefined,
    derivedFromId: row.derivedFromId ?? undefined,
    sourceMetadata:
      row.sourceMetadataJson && typeof row.sourceMetadataJson === 'object'
        ? row.sourceMetadataJson
        : {},
    lockVersion: row.lockVersion,
    needsReview: row.needsReview === 1,
  };
}

function rowToTransitionLog(row: typeof governanceTransitions.$inferSelect): GovernanceTransitionLog {
  return {
    id: row.id,
    recordId: row.recordId,
    projectId: row.projectId,
    fromState: row.fromState as GovernanceState,
    toState: row.toState as GovernanceState,
    versionInvolved: row.versionInvolved,
    actorUid: row.actorUid,
    actorName: row.actorName,
    actorType: row.actorType as GovernanceActorType,
    justification: row.justification,
    origin: row.origin,
    validationResult: row.validationResult as 'permitida' | 'bloqueada',
    replacedById: row.replacedById ?? undefined,
    metadata:
      row.metadataJson && typeof row.metadataJson === 'object' ? row.metadataJson : undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

async function assertProjectOwnership(projectId: string, userId: number, actionLabel: string) {
  const rows = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), isNull(projects.deletedAt)))
    .limit(1);
  const proj = rows[0];
  if (!proj) {
    throw new GovernanceNotFoundError(
      'Projeto não encontrado no banco. Salve o projeto antes de gerenciar governança.',
      'PROJECT_NOT_FOUND'
    );
  }
  if (proj.ownerUserId !== userId) {
    await recordSecurityEvent({
      userId,
      projectId,
      acao: actionLabel,
      alvo: projectId,
      resultado: 'bloqueado',
      detalhes: { reason: 'cross_user_governance_attempt' },
    });
    throw new GovernanceForbiddenError(
      'Você não tem permissão para acessar a governança deste projeto.',
      'FORBIDDEN_PROJECT_ACCESS'
    );
  }
  return proj;
}

export async function listProjectGovernance(params: {
  projectId: string;
  userId: number;
  filters?: {
    state?: GovernanceState;
    department?: GovernanceDepartment;
    targetType?: GovernanceTargetType;
    q?: string;
    needsReviewOnly?: boolean;
  };
}): Promise<{
  records: GovernanceRecord[];
  transitions: GovernanceTransitionLog[];
  projectVersion: number;
  lockedPillars: string[];
}> {
  const { projectId, userId, filters } = params;
  const proj = await assertProjectOwnership(projectId, userId, 'listar_governanca');

  const recordRows = await db
    .select()
    .from(governanceRecords)
    .where(eq(governanceRecords.projectId, projectId))
    .orderBy(desc(governanceRecords.updatedAt));

  const transitionRows = await db
    .select()
    .from(governanceTransitions)
    .where(eq(governanceTransitions.projectId, projectId))
    .orderBy(desc(governanceTransitions.createdAt))
    .limit(150);

  let records = recordRows.map(rowToGovernanceRecord);
  const transitions = transitionRows.map(rowToTransitionLog);

  if (filters?.state) {
    records = records.filter((r) => r.state === filters.state);
  }
  if (filters?.department) {
    records = records.filter((r) => r.department === filters.department);
  }
  if (filters?.targetType) {
    records = records.filter((r) => r.targetType === filters.targetType);
  }
  if (filters?.needsReviewOnly) {
    records = records.filter((r) => r.needsReview);
  }
  if (filters?.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    records = records.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.targetId.toLowerCase().includes(q) ||
        r.justification.toLowerCase().includes(q)
    );
  }

  return {
    records,
    transitions,
    projectVersion: proj.version,
    lockedPillars: Array.isArray(proj.lockedPillars) ? proj.lockedPillars : [],
  };
}

export async function bootstrapProjectGovernance(params: {
  projectId: string;
  ownerUserId: number;
  ownerUid: string;
  bible: FranchiseBible;
}): Promise<{
  createdCount: number;
  records: GovernanceRecord[];
  transitions: GovernanceTransitionLog[];
  projectVersion: number;
  lockedPillars: string[];
}> {
  const { projectId, ownerUserId, ownerUid, bible } = params;
  const proj = await assertProjectOwnership(projectId, ownerUserId, 'bootstrap_governanca');

  const existingRows = await db
    .select()
    .from(governanceRecords)
    .where(eq(governanceRecords.projectId, projectId));
  const existingKeys = new Set(existingRows.map((r) => `${r.targetType}:${r.targetId}`));
  const existingIds = new Set(existingRows.map((r) => r.id));

  // Migrate conservatively without ever reading forged client governance states
  const sanitizedBible: FranchiseBible = {
    ...bible,
    id: projectId,
    studio: {
      ...(bible.studio || {
        memoria: [],
        versoes: [],
        travas: proj.lockedPillars,
        alertasImpacto: [],
        referenciasVisuais: [],
        historicoSalas: [],
        ultimasAnalisesAgentes: [],
        analisesPersonagens: [],
        simulacoesPersonagens: [],
        relatoriosVisuais: [],
        pesquisas: [],
        simulacoesPublico: [],
        automacaoAgentes: {},
      }),
      travas: proj.lockedPillars,
      governanca: undefined,
    },
  };

  const candidates = migrateBibleToGovernanceRecords(sanitizedBible);
  const missing = candidates.filter(
    (c) => !existingKeys.has(`${c.targetType}:${c.targetId}`) && !existingIds.has(c.id)
  );

  if (missing.length > 0) {
    const now = new Date();
    await db.transaction(async (tx) => {
      for (const rec of missing) {
        await tx
          .insert(governanceRecords)
          .values({
            id: rec.id,
            projectId,
            department: rec.department,
            targetType: rec.targetType,
            targetId: rec.targetId,
            title: rec.title,
            state: rec.state,
            version: rec.version,
            approvedVersion: rec.approvedVersion ?? null,
            approvedSnapshotJson: rec.approvedSnapshot ?? null,
            currentSnapshotJson: rec.currentSnapshot ?? null,
            submittedVersion: rec.submittedVersion ?? null,
            reviewRequestedBy: rec.reviewRequestedBy ?? null,
            reviewRequestedAt: rec.reviewRequestedAt ? new Date(rec.reviewRequestedAt) : null,
            reviewNotesJson: rec.reviewNotes,
            createdBy: rec.createdBy,
            updatedBy: rec.updatedBy,
            approvedBy: rec.approvedBy ?? null,
            approvedAt: rec.approvedAt ? new Date(rec.approvedAt) : null,
            stateEnteredAt: now,
            justification: rec.justification,
            replacedById: rec.replacedById ?? null,
            derivedFromId: rec.derivedFromId ?? null,
            sourceMetadataJson: rec.sourceMetadata,
            lockVersion: 1,
            needsReview: rec.needsReview ? 1 : 0,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing();

        await tx
          .insert(governanceTransitions)
          .values({
            id: `gov-boot-${rec.id}-${Date.now().toString(36)}`.slice(0, 120),
            recordId: rec.id,
            projectId,
            fromState: rec.state,
            toState: rec.state,
            versionInvolved: rec.version,
            actorUid: ownerUid,
            actorName: 'Sistema (Migração Conservadora)',
            actorType: 'sistema',
            justification: rec.justification,
            origin: 'Bootstrap Conservador Artigo V',
            validationResult: 'permitida',
            metadataJson: { needsReview: Boolean(rec.needsReview), migration: true },
          })
          .onConflictDoNothing();
      }
    });
  }

  const full = await listProjectGovernance({ projectId, userId: ownerUserId });
  syncProtectedTargetsToLedger(projectId, full.records);

  // Sync clean snapshot back into project's bibleJson.studio.governanca
  const nextProjVersion = missing.length > 0 ? proj.version + 1 : proj.version;
  const currentBible = proj.bibleJson as unknown as FranchiseBible;
  await db
    .update(projects)
    .set({
      version: nextProjVersion,
      bibleJson: {
        ...currentBible,
        studio: {
          ...(currentBible.studio || {}),
          governanca: {
            records: full.records,
            transitions: full.transitions.slice(0, 120),
          },
        },
      } as unknown as Record<string, unknown>,
      updatedAt: new Date(),
    })
    .where(and(eq(projects.id, projectId), eq(projects.ownerUserId, ownerUserId)));

  return {
    createdCount: missing.length,
    records: full.records,
    transitions: full.transitions,
    projectVersion: nextProjVersion,
    lockedPillars: Array.isArray(proj.lockedPillars) ? proj.lockedPillars : [],
  };
}

export async function createProjectGovernanceRecord(params: {
  projectId: string;
  userId: number;
  actorUid: string;
  actorName: string;
  input: {
    department: GovernanceDepartment;
    targetType: GovernanceTargetType;
    targetId: string;
    title: string;
    initialState: 'PROPOSTA' | 'RASCUNHO';
    actorType: GovernanceActorType;
    justification?: string;
    currentSnapshot?: unknown;
    sourceMetadata?: Record<string, unknown>;
  };
}): Promise<{
  record: GovernanceRecord;
  transition: GovernanceTransitionLog;
  projectVersion: number;
  lockedPillars: string[];
}> {
  const { projectId, userId, actorUid, actorName, input } = params;
  const proj = await assertProjectOwnership(projectId, userId, 'criar_registro_governanca');

  if (input.actorType === 'ia' && input.initialState !== 'PROPOSTA' && input.initialState !== 'RASCUNHO') {
    throw new GovernanceForbiddenError(
      'A IA só pode criar novos itens como Proposta ou Rascunho.',
      'AI_FORBIDDEN'
    );
  }

  const now = new Date();
  const id = `gov-${projectId.slice(0, 20)}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const transitionId = `gov-tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const justification =
    input.justification?.trim() ||
    `Novo registro criado como ${input.initialState === 'PROPOSTA' ? 'Proposta' : 'Rascunho'}.`;

  const created = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(governanceRecords)
      .values({
        id,
        projectId,
        department: input.department,
        targetType: input.targetType,
        targetId: input.targetId.trim(),
        title: input.title.trim(),
        state: input.initialState,
        version: 1,
        currentSnapshotJson: input.currentSnapshot ?? null,
        reviewNotesJson: [],
        createdBy: actorName,
        updatedBy: actorName,
        stateEnteredAt: now,
        justification,
        sourceMetadataJson: input.sourceMetadata || {},
        lockVersion: 1,
        needsReview: 0,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const trInserted = await tx
      .insert(governanceTransitions)
      .values({
        id: transitionId,
        recordId: id,
        projectId,
        fromState: input.initialState,
        toState: input.initialState,
        versionInvolved: 1,
        actorUid,
        actorName,
        actorType: input.actorType,
        justification,
        origin: 'Criação de registro',
        validationResult: 'permitida',
        metadataJson: { department: input.department, targetType: input.targetType },
        createdAt: now,
      })
      .returning();

    const createdRec = rowToGovernanceRecord(inserted[0]);
    const createdTr = rowToTransitionLog(trInserted[0]);
    const currentBible = proj.bibleJson as unknown as FranchiseBible;
    const prevRecords = currentBible.studio?.governanca?.records || [];
    const prevTransitions = currentBible.studio?.governanca?.transitions || [];

    await tx
      .update(projects)
      .set({
        version: proj.version + 1,
        bibleJson: {
          ...currentBible,
          atualizadoEm: now.toISOString(),
          studio: {
            ...(currentBible.studio || {}),
            governanca: {
              records: [createdRec, ...prevRecords],
              transitions: [createdTr, ...prevTransitions].slice(0, 120),
            },
          },
        } as unknown as Record<string, unknown>,
        updatedAt: now,
      })
      .where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId)));

    return { record: createdRec, transition: createdTr };
  });

  await recordSecurityEvent({
    userId,
    projectId,
    acao: 'criar_registro_governanca',
    alvo: `${input.department}:${input.targetId}`,
    resultado: 'permitido',
    detalhes: { initialState: input.initialState },
  });

  return {
    record: created.record,
    transition: created.transition,
    projectVersion: proj.version + 1,
    lockedPillars: Array.isArray(proj.lockedPillars) ? proj.lockedPillars : [],
  };
}

export async function transitionProjectGovernanceRecord(params: {
  projectId: string;
  recordId: string;
  userId: number;
  actorUid: string;
  actorName: string;
  payload: {
    toState: GovernanceState;
    justification?: string;
    expectedLockVersion?: number;
    expectedContentVersion?: number;
    replacedById?: string;
    newSnapshot?: unknown;
    origin?: string;
    isReopening?: boolean;
    actorType?: GovernanceActorType;
  };
}): Promise<{
  record: GovernanceRecord;
  transition: GovernanceTransitionLog;
  lockedPillars: string[];
  projectVersion: number;
}> {
  const { projectId, recordId, userId, actorUid, actorName, payload } = params;
  const proj = await assertProjectOwnership(projectId, userId, 'transicao_governanca');
  const actorType: GovernanceActorType = payload.actorType || 'humano';

  let blockedAuditToRecord: GovernanceTransitionLog | null = null;
  let result: {
    record: GovernanceRecord;
    transition: GovernanceTransitionLog;
    lockedPillars: string[];
    projectVersion: number;
  };

  try {
    result = await db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(governanceRecords)
        .where(and(eq(governanceRecords.id, recordId), eq(governanceRecords.projectId, projectId)))
        .limit(1);

      const row = rows[0];
      if (!row) {
        throw new GovernanceNotFoundError(
          'Registro de governança não encontrado neste projeto.',
          'RECORD_NOT_FOUND'
        );
      }

      if (
        typeof payload.expectedLockVersion === 'number' &&
        row.lockVersion !== payload.expectedLockVersion
      ) {
        throw new GovernanceConflictError(
          `Conflito de concorrência: o registro já foi atualizado no servidor (lockVersion=${row.lockVersion}, enviado=${payload.expectedLockVersion}). Recarregue antes de alterar o estado.`,
          'LOCK_VERSION_CONFLICT',
          { serverLockVersion: row.lockVersion }
        );
      }

      // Validate replacement target belongs to same project, isn't self, and isn't closed
      if (payload.toState === 'SUBSTITUIDO' && payload.replacedById) {
        const targetId = payload.replacedById.trim();
        if (targetId === recordId) {
          throw new GovernanceValidationError(
            'Um registro não pode substituir a si mesmo.',
            'INVALID_REPLACEMENT_TARGET',
            400
          );
        }
        const repRows = await tx
          .select({ id: governanceRecords.id, state: governanceRecords.state })
          .from(governanceRecords)
          .where(and(eq(governanceRecords.id, targetId), eq(governanceRecords.projectId, projectId)))
          .limit(1);
        if (!repRows[0]) {
          throw new GovernanceValidationError(
            'O registro substituto informado não existe neste projeto.',
            'REPLACEMENT_TARGET_NOT_FOUND',
            400
          );
        }
        if (
          repRows[0].state === 'REJEITADO' ||
          repRows[0].state === 'SUBSTITUIDO' ||
          repRows[0].state === 'ARQUIVADO'
        ) {
          throw new GovernanceValidationError(
            `O registro substituto informado está encerrado (${repRows[0].state}). Escolha um registro ativo para assumir a substituição.`,
            'INVALID_REPLACEMENT_TARGET',
            422
          );
        }
      }

      const currentRecord = rowToGovernanceRecord(row);
      const exec = executeGovernanceTransition({
        record: currentRecord,
        toState: payload.toState,
        actorUid,
        actorName,
        actorType,
        justification: payload.justification,
        origin: payload.origin || 'Painel de Governança Cânone',
        replacedById: payload.replacedById,
        expectedContentVersion: payload.expectedContentVersion,
        newSnapshot: payload.newSnapshot,
        isReopening: Boolean(payload.isReopening),
      });

      if (!exec.ok || !exec.record || !exec.transition) {
        blockedAuditToRecord = exec.blockedTransition || null;
        const errCode = exec.error?.code || 'INVALID_TRANSITION';
        const errMsg = exec.error?.message || 'Transição de estado não permitida.';

        if (errCode === 'AI_FORBIDDEN') {
          throw new GovernanceForbiddenError(errMsg, errCode);
        }
        if (errCode === 'REVIEW_VERSION_MISMATCH') {
          throw new GovernanceConflictError(errMsg, errCode);
        }
        throw new GovernanceValidationError(errMsg, errCode, 422);
      }

      const nextRec = exec.record;
      const now = new Date();
      const updatedRows = await tx
        .update(governanceRecords)
        .set({
          state: nextRec.state,
          version: nextRec.version,
          approvedVersion: nextRec.approvedVersion ?? null,
          approvedSnapshotJson: nextRec.approvedSnapshot ?? null,
          currentSnapshotJson: nextRec.currentSnapshot ?? null,
          submittedVersion: nextRec.submittedVersion ?? null,
          reviewRequestedBy: nextRec.reviewRequestedBy ?? null,
          reviewRequestedAt: nextRec.reviewRequestedAt ? new Date(nextRec.reviewRequestedAt) : null,
          updatedBy: nextRec.updatedBy,
          approvedBy: nextRec.approvedBy ?? null,
          approvedAt: nextRec.approvedAt ? new Date(nextRec.approvedAt) : null,
          stateEnteredAt: now,
          justification: nextRec.justification,
          replacedById: nextRec.replacedById ?? null,
          lockVersion: nextRec.lockVersion,
          needsReview: nextRec.needsReview ? 1 : 0,
          updatedAt: now,
        })
        .where(
          and(
            eq(governanceRecords.id, recordId),
            eq(governanceRecords.projectId, projectId),
            eq(governanceRecords.lockVersion, row.lockVersion)
          )
        )
        .returning();

      if (!updatedRows[0]) {
        throw new GovernanceConflictError(
          'Conflito concorrente detectado ao gravar transição. Tente novamente.',
          'LOCK_VERSION_CONFLICT'
        );
      }

      const trInserted = await tx
        .insert(governanceTransitions)
        .values({
          id: exec.transition.id,
          recordId,
          projectId,
          fromState: exec.transition.fromState,
          toState: exec.transition.toState,
          versionInvolved: exec.transition.versionInvolved,
          actorUid,
          actorName,
          actorType,
          justification: exec.transition.justification,
          origin: exec.transition.origin,
          validationResult: 'permitida',
          replacedById: exec.transition.replacedById ?? null,
          metadataJson: {
            previousLockVersion: row.lockVersion,
            newLockVersion: nextRec.lockVersion,
          },
          createdAt: now,
        })
        .returning();

      const mappedTransition = rowToTransitionLog(trInserted[0]);

      // Sync pillar lock when transitioning a pillar target
      let nextLocks = Array.isArray(proj.lockedPillars) ? [...proj.lockedPillars] : [];
      if (row.targetId.startsWith('pilar:')) {
        const pillarName = row.targetId.slice('pilar:'.length);
        if (nextRec.state === 'APROVADO' || nextRec.state === 'EM_REVISAO') {
          if (!nextLocks.includes(pillarName)) nextLocks.push(pillarName);
        } else if (
          nextRec.state === 'RASCUNHO' ||
          nextRec.state === 'REJEITADO' ||
          nextRec.state === 'SUBSTITUIDO' ||
          nextRec.state === 'ARQUIVADO'
        ) {
          nextLocks = nextLocks.filter((p) => p !== pillarName);
        }
      }

      const currentBible = proj.bibleJson as unknown as FranchiseBible;
      const allProjectRecRows = await tx
        .select()
        .from(governanceRecords)
        .where(eq(governanceRecords.projectId, projectId));
      const allRecords = allProjectRecRows.map(rowToGovernanceRecord);
      const nextProjectVersion = proj.version + 1;
      const prevTransitions = currentBible.studio?.governanca?.transitions || [];

      const updatedProj = await tx
        .update(projects)
        .set({
          lockedPillars: nextLocks,
          version: nextProjectVersion,
          bibleJson: {
            ...currentBible,
            studio: {
              ...(currentBible.studio || {}),
              travas: nextLocks,
              governanca: {
                records: allRecords,
                transitions: [mappedTransition, ...prevTransitions].slice(0, 120),
              },
            },
            atualizadoEm: now.toISOString(),
          } as unknown as Record<string, unknown>,
          updatedAt: now,
        })
        .where(
          and(
            eq(projects.id, projectId),
            eq(projects.ownerUserId, userId),
            eq(projects.version, proj.version)
          )
        )
        .returning({ version: projects.version });

      if (!updatedProj[0]) {
        throw new GovernanceConflictError(
          'Conflito concorrente na versão do projeto durante a gravação da governança. Recarregue antes de tentar novamente.',
          'PROJECT_VERSION_CONFLICT'
        );
      }

      await tx.insert(canonVersions).values({
        id: `cv-gov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        projectId,
        versionNumber: nextProjectVersion,
        autor: actorName,
        autorUid: actorUid,
        alvo: row.targetId,
        alvoTipo: row.targetType,
        estado: nextRec.state.toLowerCase(),
        resumoMudanca: `Governança [${row.title}]: ${row.state} → ${nextRec.state} (v${nextRec.version})`,
        motivo: exec.transition.justification,
        conteudoAnterior: { state: row.state, version: row.version },
        conteudoNovo: {
          state: nextRec.state,
          version: nextRec.version,
          approvedVersion: nextRec.approvedVersion,
        },
      });

      syncProtectedTargetsToLedger(projectId, allRecords);

      return {
        record: rowToGovernanceRecord(updatedRows[0]),
        transition: mappedTransition,
        lockedPillars: nextLocks,
        projectVersion: nextProjectVersion,
      };
    });
  } catch (err) {
    if (blockedAuditToRecord) {
      const blocked: GovernanceTransitionLog = blockedAuditToRecord;
      try {
        await db.insert(governanceTransitions).values({
          id: blocked.id,
          recordId: blocked.recordId,
          projectId: blocked.projectId,
          fromState: blocked.fromState,
          toState: blocked.toState,
          versionInvolved: blocked.versionInvolved,
          actorUid: blocked.actorUid,
          actorName: blocked.actorName,
          actorType: blocked.actorType,
          justification: blocked.justification,
          origin: blocked.origin,
          validationResult: 'bloqueada',
          replacedById: blocked.replacedById ?? null,
          metadataJson: blocked.metadata || {},
        });
      } catch {
        // Ignore audit insert error so original validation error propagates
      }
    }

    await recordSecurityEvent({
      userId,
      projectId,
      acao: 'transicao_governanca',
      alvo: `${recordId}:${payload.toState}`,
      resultado: 'bloqueado',
      detalhes: {
        actorType,
        reason: err instanceof Error ? err.message : 'blocked',
      },
    });
    throw err;
  }

  await recordSecurityEvent({
    userId,
    projectId,
    acao: 'transicao_governanca',
    alvo: `${recordId}:${payload.toState}`,
    resultado: 'permitido',
    detalhes: { fromState: result.transition.fromState, toState: result.transition.toState },
  });

  return result;
}

export async function reopenProjectGovernanceRecord(params: {
  projectId: string;
  recordId: string;
  userId: number;
  actorUid: string;
  actorName: string;
  payload: {
    justification: string;
    newTitle?: string;
    expectedLockVersion?: number;
    actorType?: GovernanceActorType;
  };
}): Promise<{
  mode: 'derived_proposal' | 'reopened_to_draft';
  record: GovernanceRecord;
  transition: GovernanceTransitionLog;
  lockedPillars: string[];
  projectVersion: number;
}> {
  const { projectId, recordId, userId, actorUid, actorName, payload } = params;
  if (payload.actorType === 'ia') {
    await recordSecurityEvent({
      userId,
      projectId,
      acao: 'reabrir_governanca',
      alvo: recordId,
      resultado: 'bloqueado',
      detalhes: { reason: 'ai_forbidden' },
    });
    throw new GovernanceForbiddenError(
      'A inteligência artificial não pode reabrir registros encerrados autonomamente.',
      'AI_FORBIDDEN'
    );
  }

  const proj = await assertProjectOwnership(projectId, userId, 'reabrir_governanca');

  const rows = await db
    .select()
    .from(governanceRecords)
    .where(and(eq(governanceRecords.id, recordId), eq(governanceRecords.projectId, projectId)))
    .limit(1);
  const row = rows[0];
  if (!row) {
    throw new GovernanceNotFoundError('Registro não encontrado para reabertura.', 'RECORD_NOT_FOUND');
  }

  if (row.state === 'ARQUIVADO') {
    const res = await transitionProjectGovernanceRecord({
      projectId,
      recordId,
      userId,
      actorUid,
      actorName,
      payload: {
        toState: 'RASCUNHO',
        justification: payload.justification,
        expectedLockVersion: payload.expectedLockVersion,
        isReopening: true,
        actorType: 'humano',
        origin: 'Reabertura explícita de registro arquivado',
      },
    });
    return {
      mode: 'reopened_to_draft',
      record: res.record,
      transition: res.transition,
      lockedPillars: res.lockedPillars,
      projectVersion: res.projectVersion,
    };
  }

  if (row.state === 'REJEITADO' || row.state === 'SUBSTITUIDO') {
    if (
      typeof payload.expectedLockVersion === 'number' &&
      row.lockVersion !== payload.expectedLockVersion
    ) {
      throw new GovernanceConflictError(
        `Conflito de concorrência: o registro já foi atualizado no servidor (lockVersion=${row.lockVersion}, enviado=${payload.expectedLockVersion}). Recarregue antes de reabrir.`,
        'LOCK_VERSION_CONFLICT',
        { serverLockVersion: row.lockVersion }
      );
    }

    const derived = createDerivedProposalFromClosed({
      sourceRecord: rowToGovernanceRecord(row),
      actorUid,
      actorName,
      justification: payload.justification,
      newTitle: payload.newTitle,
    });
    if (!derived.ok || !derived.newRecord || !derived.transition) {
      throw new GovernanceValidationError(
        derived.message || 'Falha ao derivar nova proposta.',
        'REOPEN_FAILED',
        422
      );
    }

    const now = new Date();
    const newRec = derived.newRecord;
    const nextProjectVersion = proj.version + 1;

    const inserted = await db.transaction(async (tx) => {
      const recRow = await tx
        .insert(governanceRecords)
        .values({
          id: newRec.id,
          projectId,
          department: newRec.department,
          targetType: newRec.targetType,
          targetId: newRec.targetId,
          title: newRec.title,
          state: 'PROPOSTA',
          version: 1,
          currentSnapshotJson: newRec.currentSnapshot ?? null,
          reviewNotesJson: [],
          createdBy: actorName,
          updatedBy: actorName,
          stateEnteredAt: now,
          justification: newRec.justification,
          derivedFromId: row.id,
          sourceMetadataJson: newRec.sourceMetadata,
          lockVersion: 1,
          needsReview: 0,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      const trRow = await tx
        .insert(governanceTransitions)
        .values({
          id: derived.transition!.id,
          recordId: newRec.id,
          projectId,
          fromState: row.state,
          toState: 'PROPOSTA',
          versionInvolved: 1,
          actorUid,
          actorName,
          actorType: 'humano',
          justification: derived.transition!.justification,
          origin: derived.transition!.origin,
          validationResult: 'permitida',
          metadataJson: derived.transition!.metadata || {},
          createdAt: now,
        })
        .returning();

      const mappedRec = rowToGovernanceRecord(recRow[0]);
      const mappedTr = rowToTransitionLog(trRow[0]);
      const currentBible = proj.bibleJson as unknown as FranchiseBible;
      const prevRecords = currentBible.studio?.governanca?.records || [];
      const prevTransitions = currentBible.studio?.governanca?.transitions || [];

      await tx
        .update(projects)
        .set({
          version: nextProjectVersion,
          bibleJson: {
            ...currentBible,
            atualizadoEm: now.toISOString(),
            studio: {
              ...(currentBible.studio || {}),
              governanca: {
                records: [mappedRec, ...prevRecords],
                transitions: [mappedTr, ...prevTransitions].slice(0, 120),
              },
            },
          } as unknown as Record<string, unknown>,
          updatedAt: now,
        })
        .where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId)));

      await tx.insert(canonVersions).values({
        id: `cv-reopen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        projectId,
        versionNumber: nextProjectVersion,
        autor: actorName,
        autorUid: actorUid,
        alvo: newRec.targetId,
        alvoTipo: newRec.targetType,
        estado: 'proposta',
        resumoMudanca: `Nova Proposta [${newRec.title}] derivada de ${row.title} (${row.state})`,
        motivo: payload.justification.trim(),
        conteudoAnterior: { id: row.id, state: row.state },
        conteudoNovo: { id: newRec.id, state: 'PROPOSTA', derivedFromId: row.id },
      });

      return { record: mappedRec, transition: mappedTr };
    });

    await recordSecurityEvent({
      userId,
      projectId,
      acao: 'reabrir_como_proposta',
      alvo: `${row.id}->${newRec.id}`,
      resultado: 'permitido',
      detalhes: { fromClosedState: row.state },
    });

    return {
      mode: 'derived_proposal',
      record: inserted.record,
      transition: inserted.transition,
      lockedPillars: Array.isArray(proj.lockedPillars) ? proj.lockedPillars : [],
      projectVersion: nextProjectVersion,
    };
  }

  throw new GovernanceValidationError(
    `Somente registros Rejeitados, Substituídos ou Arquivados podem passar pelo fluxo de reabertura (estado atual: ${row.state}).`,
    'INVALID_REOPEN_STATE',
    422
  );
}

export async function addGovernanceReviewNoteWithVersion(params: {
  projectId: string;
  recordId: string;
  userId: number;
  actorUid: string;
  actorName: string;
  comentario: string;
}): Promise<{ record: GovernanceRecord; projectVersion: number }> {
  const { projectId, recordId, userId, actorUid, actorName, comentario } = params;
  const proj = await assertProjectOwnership(projectId, userId, 'nota_revisao_governanca');

  const rows = await db
    .select()
    .from(governanceRecords)
    .where(and(eq(governanceRecords.id, recordId), eq(governanceRecords.projectId, projectId)))
    .limit(1);
  const row = rows[0];
  if (!row) {
    throw new GovernanceNotFoundError('Registro não encontrado.', 'RECORD_NOT_FOUND');
  }
  if (row.state !== 'EM_REVISAO' && row.state !== 'RASCUNHO' && row.state !== 'PROPOSTA') {
    throw new GovernanceValidationError(
      'Apontamentos de revisão só podem ser adicionados em Proposta, Rascunho ou Em revisão.',
      'INVALID_NOTE_STATE',
      422
    );
  }

  const existingNotes = Array.isArray(row.reviewNotesJson)
    ? (row.reviewNotesJson as GovernanceReviewNote[])
    : [];
  const nextNote: GovernanceReviewNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    autor: actorName,
    autorUid: actorUid,
    versaoSubmetida: row.submittedVersion ?? row.version,
    comentario: comentario.trim(),
    criadoEm: new Date().toISOString(),
  };

  const now = new Date();
  const nextProjectVersion = proj.version + 1;

  const updatedRecord = await db.transaction(async (tx) => {
    const updated = await tx
      .update(governanceRecords)
      .set({
        reviewNotesJson: [nextNote, ...existingNotes],
        updatedBy: actorName,
        updatedAt: now,
      })
      .where(and(eq(governanceRecords.id, recordId), eq(governanceRecords.projectId, projectId)))
      .returning();

    const mapped = rowToGovernanceRecord(updated[0]);
    const currentBible = proj.bibleJson as unknown as FranchiseBible;
    const prevRecords = currentBible.studio?.governanca?.records || [];
    const nextRecords = prevRecords.map((r) => (r.id === mapped.id ? mapped : r));

    await tx
      .update(projects)
      .set({
        version: nextProjectVersion,
        bibleJson: {
          ...currentBible,
          atualizadoEm: now.toISOString(),
          studio: {
            ...(currentBible.studio || {}),
            governanca: {
              ...(currentBible.studio?.governanca || { transitions: [] }),
              records: nextRecords,
            },
          },
        } as unknown as Record<string, unknown>,
        updatedAt: now,
      })
      .where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId)));

    return mapped;
  });

  return { record: updatedRecord, projectVersion: nextProjectVersion };
}

export async function addGovernanceReviewNote(params: {
  projectId: string;
  recordId: string;
  userId: number;
  actorUid: string;
  actorName: string;
  comentario: string;
}): Promise<GovernanceRecord> {
  const { record } = await addGovernanceReviewNoteWithVersion(params);
  return record;
}
