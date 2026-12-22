import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import type { FranchiseBible, ValidationSuiteRun } from '../../src/types.ts';
import { buildContinuityGraph } from '../../src/utils/continuityGraph.ts';
import type {
  GovernanceActorType,
  GovernanceDepartment,
  GovernanceRecord,
  GovernanceReviewNote,
  GovernanceState,
  GovernanceTargetType,
  GovernanceTransitionLog,
} from '../../src/utils/governance.ts';
import { migrateBibleToGovernanceRecords } from '../../src/utils/governanceMigration.ts';
import { db, isDatabaseConfigured } from '../../src/db/index.ts';
import {
  canonVersions,
  continuityEdges,
  governanceRecords,
  governanceTransitions,
  memoryEntries,
  projects,
  validationRuns,
} from '../../src/db/schema.ts';
import { recordSecurityEvent } from '../../src/db/users.ts';

export class VersionConflictError extends Error {
  public readonly serverVersion: number;
  constructor(message: string, serverVersion: number) {
    super(message);
    this.name = 'VersionConflictError';
    this.serverVersion = serverVersion;
  }
}

const LOCKS_FALLBACK_PATH = path.resolve(process.cwd(), 'data', 'server-locks.json');

function readFallbackLocksMap(): Record<string, string[]> {
  try {
    if (!fs.existsSync(LOCKS_FALLBACK_PATH)) return {};
    const parsed = JSON.parse(fs.readFileSync(LOCKS_FALLBACK_PATH, 'utf-8'));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

function writeFallbackLocksMap(map: Record<string, string[]>): void {
  try {
    const dir = path.dirname(LOCKS_FALLBACK_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${LOCKS_FALLBACK_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(map, null, 2), 'utf-8');
    fs.renameSync(tmp, LOCKS_FALLBACK_PATH);
  } catch (err) {
    console.warn('Falha ao gravar server-locks.json:', err);
  }
}

/**
 * Authoritative lock check: never trusts client payload alone.
 * Checks PostgreSQL `projects.locked_pillars` first when DB is configured and project exists,
 * plus server-side fallback lock ledger for preview/synthetic test isolation.
 */
export async function getAuthoritativeLockedPillars(params: {
  projectId?: string;
  ownerUserId?: number;
  clientFallbackLocks?: string[];
}): Promise<{ locks: string[]; source: 'postgresql' | 'server_ledger' | 'client_additive' }> {
  const { projectId, ownerUserId, clientFallbackLocks = [] } = params;
  const serverLedger = readFallbackLocksMap();
  const ledgerLocks = projectId ? serverLedger[projectId] || [] : [];

  if (isDatabaseConfigured() && projectId) {
    try {
      const whereClause =
        typeof ownerUserId === 'number'
          ? and(eq(projects.id, projectId), eq(projects.ownerUserId, ownerUserId), isNull(projects.deletedAt))
          : and(eq(projects.id, projectId), isNull(projects.deletedAt));
      const rows = await db
        .select({ lockedPillars: projects.lockedPillars })
        .from(projects)
        .where(whereClause)
        .limit(1);
      if (rows[0]) {
        const dbLocks = Array.isArray(rows[0].lockedPillars) ? rows[0].lockedPillars : [];
        return { locks: Array.from(new Set([...dbLocks, ...ledgerLocks])), source: 'postgresql' };
      }
    } catch (err) {
      console.error('Authoritative lock query failed:', err);
    }
  }

  // Never let a tampered client erase an existing server ledger lock, while honoring additive UI locks in preview mode
  if (ledgerLocks.length > 0) {
    return { locks: Array.from(new Set([...ledgerLocks, ...clientFallbackLocks])), source: 'server_ledger' };
  }
  return { locks: Array.from(new Set(clientFallbackLocks)), source: 'client_additive' };
}

export function setServerLedgerLocks(projectId: string, lockedPillars: string[]): void {
  const map = readFallbackLocksMap();
  map[projectId] = Array.from(new Set(lockedPillars));
  writeFallbackLocksMap(map);
}

export async function listUserProjects(userId: number) {
  try {
    const rows = await db
      .select()
      .from(projects)
      .where(and(eq(projects.ownerUserId, userId), isNull(projects.deletedAt)))
      .orderBy(desc(projects.updatedAt));

    const projectIds = rows.map((r) => r.id);
    const govRecRows =
      projectIds.length > 0
        ? await db
            .select()
            .from(governanceRecords)
            .where(inArray(governanceRecords.projectId, projectIds))
        : [];
    const govTrRows =
      projectIds.length > 0
        ? await db
            .select()
            .from(governanceTransitions)
            .where(inArray(governanceTransitions.projectId, projectIds))
            .orderBy(desc(governanceTransitions.createdAt))
        : [];

    const recsByProject = new Map<string, GovernanceRecord[]>();
    for (const r of govRecRows) {
      const mapped: GovernanceRecord = {
        id: r.id,
        projectId: r.projectId,
        department: r.department as GovernanceDepartment,
        targetType: r.targetType as GovernanceTargetType,
        targetId: r.targetId,
        title: r.title,
        state: r.state as GovernanceState,
        version: r.version,
        approvedVersion: r.approvedVersion ?? undefined,
        approvedSnapshot: r.approvedSnapshotJson ?? undefined,
        currentSnapshot: r.currentSnapshotJson ?? undefined,
        submittedVersion: r.submittedVersion ?? undefined,
        reviewRequestedBy: r.reviewRequestedBy ?? undefined,
        reviewRequestedAt: r.reviewRequestedAt ? r.reviewRequestedAt.toISOString() : undefined,
        reviewNotes: Array.isArray(r.reviewNotesJson) ? (r.reviewNotesJson as GovernanceReviewNote[]) : [],
        createdBy: r.createdBy,
        updatedBy: r.updatedBy,
        approvedBy: r.approvedBy ?? undefined,
        approvedAt: r.approvedAt ? r.approvedAt.toISOString() : undefined,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        stateEnteredAt: r.stateEnteredAt.toISOString(),
        justification: r.justification,
        replacedById: r.replacedById ?? undefined,
        derivedFromId: r.derivedFromId ?? undefined,
        sourceMetadata: r.sourceMetadataJson || {},
        lockVersion: r.lockVersion,
        needsReview: r.needsReview === 1,
      };
      const arr = recsByProject.get(r.projectId) || [];
      arr.push(mapped);
      recsByProject.set(r.projectId, arr);
    }

    const trByProject = new Map<string, GovernanceTransitionLog[]>();
    for (const t of govTrRows) {
      const mapped: GovernanceTransitionLog = {
        id: t.id,
        recordId: t.recordId,
        projectId: t.projectId,
        fromState: t.fromState as GovernanceState,
        toState: t.toState as GovernanceState,
        versionInvolved: t.versionInvolved,
        actorUid: t.actorUid,
        actorName: t.actorName,
        actorType: t.actorType as GovernanceActorType,
        justification: t.justification,
        origin: t.origin,
        validationResult: t.validationResult as 'permitida' | 'bloqueada',
        replacedById: t.replacedById ?? undefined,
        metadata: t.metadataJson || {},
        createdAt: t.createdAt.toISOString(),
      };
      const arr = trByProject.get(t.projectId) || [];
      if (arr.length < 80) arr.push(mapped);
      trByProject.set(t.projectId, arr);
    }

    return rows.map((row) => {
      const baseBible = row.bibleJson as unknown as FranchiseBible;
      const dbRecs = recsByProject.get(row.id);
      const dbTrs = trByProject.get(row.id) || [];
      return {
        id: row.id,
        version: row.version,
        schemaVersion: row.schemaVersion,
        lockedPillars: row.lockedPillars,
        updatedAt: row.updatedAt.toISOString(),
        bible: {
          ...baseBible,
          studio: {
            ...(baseBible.studio || {}),
            travas: row.lockedPillars,
            ...(dbRecs && dbRecs.length > 0
              ? { governanca: { records: dbRecs, transitions: dbTrs } }
              : {}),
          },
        },
      };
    });
  } catch (error) {
    console.error('Failed to list user projects:', error);
    throw new Error('Falha ao carregar projetos do banco PostgreSQL.', { cause: error });
  }
}

export async function saveUserProject(params: {
  userId: number;
  ownerUid: string;
  bible: FranchiseBible;
  expectedVersion?: number;
  motivo?: string;
}) {
  const { userId, ownerUid, bible, expectedVersion, motivo } = params;
  const now = new Date();
  try {
    const existingRows = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, bible.id), isNull(projects.deletedAt)))
      .limit(1);

    const existing = existingRows[0];
    if (existing && existing.ownerUserId !== userId) {
      await recordSecurityEvent({
        userId,
        projectId: bible.id,
        acao: 'salvar_projeto',
        alvo: bible.id,
        resultado: 'bloqueado',
        detalhes: { reason: 'cross_user_write_attempt' },
      });
      throw new Error('FORBIDDEN_PROJECT_ACCESS');
    }

    if (existing && typeof expectedVersion === 'number' && existing.version !== expectedVersion) {
      throw new VersionConflictError(
        `Conflito de versão: o servidor já está na revisão ${existing.version}, mas o cliente enviou ${expectedVersion}. Recarregue antes de salvar.`,
        existing.version
      );
    }

    const nextVersion = existing ? existing.version + 1 : 1;
    // Authoritative server locks cannot be stripped silently via general project save!
    const incomingLocks = Array.isArray(bible.studio?.travas) ? bible.studio.travas : [];
    const authoritativeLocks = existing
      ? existing.lockedPillars
      : incomingLocks;

    // Never allow client payload on general project save to forge APROVADO governance records;
    // preserve authoritative DB governance if already persisted, or compute conservatively.
    const existingBible = existing ? (existing.bibleJson as unknown as FranchiseBible) : null;
    const existingGov = existingBible?.studio?.governanca;
    const conservativeGovRecords = migrateBibleToGovernanceRecords({
      ...bible,
      studio: {
        ...(bible.studio || {
          memoria: [],
          versoes: [],
          travas: authoritativeLocks,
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
        travas: authoritativeLocks,
        governanca: existingGov,
      },
    });

    const cleanBible: FranchiseBible = {
      ...bible,
      atualizadoEm: now.toISOString(),
      studio: {
        ...(bible.studio || {
          memoria: [],
          versoes: [],
          travas: authoritativeLocks,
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
        travas: authoritativeLocks,
        governanca: {
          records: existingGov?.records?.length ? existingGov.records : conservativeGovRecords,
          transitions: existingGov?.transitions || [],
        },
      },
    };

    const result = await db.transaction(async (tx) => {
      if (existing) {
        const updateWhere =
          typeof expectedVersion === 'number'
            ? and(
                eq(projects.id, bible.id),
                eq(projects.ownerUserId, userId),
                eq(projects.version, expectedVersion)
              )
            : and(eq(projects.id, bible.id), eq(projects.ownerUserId, userId));

        const updated = await tx
          .update(projects)
          .set({
            titulo: cleanBible.tituloDaFranquia,
            subtitulo: cleanBible.subtitulo || '',
            schemaVersion: 2,
            version: nextVersion,
            bibleJson: cleanBible as unknown as Record<string, unknown>,
            updatedAt: now,
          })
          .where(updateWhere)
          .returning();

        if (!updated[0]) {
          const latestRows = await tx
            .select({ version: projects.version })
            .from(projects)
            .where(and(eq(projects.id, bible.id), eq(projects.ownerUserId, userId)))
            .limit(1);
          const serverVer = latestRows[0]?.version ?? existing.version;
          throw new VersionConflictError(
            `Conflito de versão: o servidor já está na revisão ${serverVer}, mas o cliente enviou ${expectedVersion}. Recarregue antes de salvar.`,
            serverVer
          );
        }

        await tx.insert(canonVersions).values({
          id: `cv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          projectId: bible.id,
          versionNumber: nextVersion,
          autor: 'Criador',
          autorUid: ownerUid,
          alvo: 'projeto_completo',
          alvoTipo: 'projeto',
          estado: 'aprovado',
          resumoMudanca: motivo || `Revisão #${nextVersion} salva no PostgreSQL`,
          motivo: motivo || 'Sincronização explícita pelo usuário',
          conteudoAnterior: { version: existing.version },
          conteudoNovo: { version: nextVersion, titulo: cleanBible.tituloDaFranquia },
        });

        return updated[0];
      }

      const inserted = await tx
        .insert(projects)
        .values({
          id: bible.id,
          ownerUserId: userId,
          titulo: cleanBible.tituloDaFranquia,
          subtitulo: cleanBible.subtitulo || '',
          schemaVersion: 2,
          version: 1,
          lockedPillars: authoritativeLocks,
          bibleJson: cleanBible as unknown as Record<string, unknown>,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      await tx.insert(canonVersions).values({
        id: `cv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        projectId: bible.id,
        versionNumber: 1,
        autor: 'Criador',
        autorUid: ownerUid,
        alvo: 'projeto_completo',
        alvoTipo: 'projeto',
        estado: 'canonico',
        resumoMudanca: 'Registro inicial no banco PostgreSQL',
        motivo: motivo || 'Seed/importação inicial protegida',
        conteudoAnterior: {},
        conteudoNovo: { version: 1, titulo: cleanBible.tituloDaFranquia },
      });

      return inserted[0];
    });

    // Sync continuity graph edges & memory entries cleanly
    const graph = buildContinuityGraph(cleanBible);
    await db.delete(continuityEdges).where(eq(continuityEdges.projectId, bible.id));
    if (graph.edges.length > 0) {
      await db
        .insert(continuityEdges)
        .values(
          graph.edges.slice(0, 120).map((e) => ({
            id: `${bible.id}-${e.id}`.slice(0, 120),
            projectId: bible.id,
            origemTipo: e.origemTipo,
            origemNome: e.origemNome,
            relacao: e.relacao,
            destinoTipo: e.destinoTipo,
            destinoNome: e.destinoNome,
            evidencia: e.evidencia.slice(0, 500),
          }))
        )
        .onConflictDoNothing();
    }

    const mems = cleanBible.studio?.memoria || [];
    if (mems.length > 0) {
      for (const m of mems.slice(0, 60)) {
        await db
          .insert(memoryEntries)
          .values({
            id: `${bible.id}-${m.id}`.slice(0, 120),
            projectId: bible.id,
            categoria: m.categoria,
            tipoMemoria: m.status === 'confirmado' ? 'fato_canonico' : 'hipotese_narrativa',
            titulo: m.titulo,
            conteudo: m.conteudo,
            statusConfianca: m.status,
            fonte: m.origem || 'Estúdio Cânone',
            origemId: m.id,
            autor: ownerUid,
            versaoCanone: nextVersion,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: memoryEntries.id,
            set: {
              conteudo: m.conteudo,
              statusConfianca: m.status,
              versaoCanone: nextVersion,
              updatedAt: now,
            },
          });
      }
    }

    // Ensure initial governance rows exist in governance_records on first persistence
    const existingGovCountRows = await db
      .select({ id: governanceRecords.id })
      .from(governanceRecords)
      .where(eq(governanceRecords.projectId, bible.id))
      .limit(1);
    if (!existingGovCountRows[0] && cleanBible.studio?.governanca?.records?.length) {
      for (const rec of cleanBible.studio.governanca.records) {
        await db
          .insert(governanceRecords)
          .values({
            id: rec.id,
            projectId: bible.id,
            department: rec.department,
            targetType: rec.targetType,
            targetId: rec.targetId,
            title: rec.title,
            state: rec.state,
            version: rec.version,
            approvedVersion: rec.approvedVersion ?? null,
            currentSnapshotJson: rec.currentSnapshot ?? null,
            reviewNotesJson: rec.reviewNotes,
            createdBy: rec.createdBy,
            updatedBy: rec.updatedBy,
            approvedBy: rec.approvedBy ?? null,
            approvedAt: rec.approvedAt ? new Date(rec.approvedAt) : null,
            stateEnteredAt: now,
            justification: rec.justification,
            sourceMetadataJson: rec.sourceMetadata,
            lockVersion: rec.lockVersion,
            needsReview: rec.needsReview ? 1 : 0,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing();
      }
    }

    setServerLedgerLocks(bible.id, result.lockedPillars);
    return {
      id: result.id,
      version: result.version,
      lockedPillars: result.lockedPillars,
      updatedAt: result.updatedAt.toISOString(),
      bible: result.bibleJson as unknown as FranchiseBible,
    };
  } catch (error) {
    if (error instanceof VersionConflictError || (error instanceof Error && error.message === 'FORBIDDEN_PROJECT_ACCESS')) {
      throw error;
    }
    console.error('Failed to save project in PostgreSQL:', error);
    throw new Error('Falha ao salvar projeto no banco PostgreSQL.', { cause: error });
  }
}

export async function updateAuthoritativeProjectLocks(params: {
  userId: number;
  ownerUid: string;
  projectId: string;
  lockedPillars: string[];
  motivo?: string;
}) {
  const { userId, ownerUid, projectId, lockedPillars, motivo } = params;
  const now = new Date();
  const cleanLocks = Array.from(new Set(lockedPillars));

  try {
    const rows = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), isNull(projects.deletedAt)))
      .limit(1);
    const existing = rows[0];
    if (!existing) {
      throw new Error('PROJECT_NOT_FOUND');
    }
    if (existing.ownerUserId !== userId) {
      await recordSecurityEvent({
        userId,
        projectId,
        acao: 'alterar_travas',
        alvo: projectId,
        resultado: 'bloqueado',
        detalhes: { reason: 'cross_user_lock_attempt' },
      });
      throw new Error('FORBIDDEN_PROJECT_ACCESS');
    }

    const updatedBible = {
      ...(existing.bibleJson as unknown as FranchiseBible),
      studio: {
        ...((existing.bibleJson as unknown as FranchiseBible).studio || {}),
        travas: cleanLocks,
      },
      atualizadoEm: now.toISOString(),
    };

    const nextVersion = existing.version + 1;
    await db.transaction(async (tx) => {
      await tx
        .update(projects)
        .set({
          lockedPillars: cleanLocks,
          bibleJson: updatedBible as unknown as Record<string, unknown>,
          version: nextVersion,
          updatedAt: now,
        })
        .where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId)));

      await tx.insert(canonVersions).values({
        id: `cv-lock-${Date.now()}`,
        projectId,
        versionNumber: nextVersion,
        autor: 'Criador',
        autorUid: ownerUid,
        alvo: 'travas_servidor',
        alvoTipo: 'seguranca',
        estado: 'canonico',
        resumoMudanca: `Travas atualizadas no servidor: ${cleanLocks.join(', ') || 'nenhuma'}`,
        motivo: motivo || 'Alteração explícita de trava de cânone',
        conteudoAnterior: existing.lockedPillars,
        conteudoNovo: cleanLocks,
      });
    });

    await recordSecurityEvent({
      userId,
      projectId,
      acao: 'alterar_travas',
      alvo: cleanLocks.join(',') || 'nenhuma',
      resultado: 'permitido',
    });

    setServerLedgerLocks(projectId, cleanLocks);
    return { version: nextVersion, lockedPillars: cleanLocks };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'PROJECT_NOT_FOUND' || error.message === 'FORBIDDEN_PROJECT_ACCESS')
    ) {
      throw error;
    }
    console.error('Failed to update authoritative project locks:', error);
    throw new Error('Falha ao atualizar travas no PostgreSQL.', { cause: error });
  }
}

export async function softDeleteUserProject(userId: number, projectId: string): Promise<boolean> {
  try {
    const updated = await db
      .update(projects)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId), isNull(projects.deletedAt)))
      .returning({ id: projects.id });
    if (updated.length > 0) {
      await recordSecurityEvent({
        userId,
        projectId,
        acao: 'excluir_projeto_soft_delete',
        alvo: projectId,
        resultado: 'permitido',
      });
      return true;
    }
    return false;
  } catch (error) {
    console.error('Failed to soft-delete project:', error);
    throw new Error('Falha ao remover projeto no PostgreSQL.', { cause: error });
  }
}

export async function listProjectVersions(userId: number, projectId: string) {
  try {
    const own = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.ownerUserId, userId)))
      .limit(1);
    if (!own[0]) return [];
    return await db
      .select()
      .from(canonVersions)
      .where(eq(canonVersions.projectId, projectId))
      .orderBy(desc(canonVersions.createdAt))
      .limit(40);
  } catch (error) {
    console.error('Failed to list project versions:', error);
    throw new Error('Falha ao consultar histórico de versões.', { cause: error });
  }
}

export async function saveValidationRunToDb(run: ValidationSuiteRun, createdByUid = 'system'): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    await db
      .insert(validationRuns)
      .values({
        runId: run.runId,
        projectId: 'global',
        appVersion: run.versao,
        modo: run.modo,
        resumoJson: run.resumo,
        resultadosJson: run.resultados,
        auditoriaFinalJson: (run.auditoriaFinal as unknown as Record<string, unknown>) || null,
        createdByUid,
      })
      .onConflictDoUpdate({
        target: validationRuns.runId,
        set: {
          resumoJson: run.resumo,
          resultadosJson: run.resultados,
          auditoriaFinalJson: (run.auditoriaFinal as unknown as Record<string, unknown>) || null,
        },
      });
  } catch (error) {
    console.error('Failed to persist validation run in PostgreSQL:', error);
  }
}

export async function listValidationRunsFromDb(): Promise<ValidationSuiteRun[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const rows = await db
      .select()
      .from(validationRuns)
      .orderBy(desc(validationRuns.createdAt))
      .limit(20);
    return rows.map((r) => ({
      runId: r.runId,
      versao: r.appVersion,
      executadoEm: r.createdAt.toISOString(),
      modo: (r.modo as ValidationSuiteRun['modo']) || 'rapida',
      resumo: r.resumoJson as ValidationSuiteRun['resumo'],
      resultados: r.resultadosJson as ValidationSuiteRun['resultados'],
      auditoriaFinal: (r.auditoriaFinalJson as unknown as ValidationSuiteRun['auditoriaFinal']) || undefined,
    }));
  } catch (error) {
    console.error('Failed to query validation runs from PostgreSQL:', error);
    return [];
  }
}
