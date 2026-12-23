import fs from 'fs';
import path from 'path';
import { eq, sql } from 'drizzle-orm';
import type {
  CanonChangeHistoryEntry,
  CentralAuditReport,
  MasterCanonRegistry,
} from '../utils/centralIntegridadeTypes.ts';
import { db, isDatabaseConfigured } from './index.ts';
import { canonRuleHistory, integrityProjectState } from './schema.ts';

const INTEGRITY_LEDGER_PATH = path.resolve(process.cwd(), 'data', 'server-integrity.json');

export interface ProjectIntegrityLedger {
  projectId: string;
  registroMestre?: MasterCanonRegistry;
  historicoRelatorios: CentralAuditReport[];
  historicoAlteracoes: CanonChangeHistoryEntry[];
  updatedAt: string;
}

function readLocalLedgerMap(): Record<string, ProjectIntegrityLedger> {
  try {
    if (!fs.existsSync(INTEGRITY_LEDGER_PATH)) return {};
    const parsed = JSON.parse(fs.readFileSync(INTEGRITY_LEDGER_PATH, 'utf-8'));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ProjectIntegrityLedger>) : {};
  } catch {
    return {};
  }
}

function writeLocalLedgerMap(map: Record<string, ProjectIntegrityLedger>): void {
  try {
    const dir = path.dirname(INTEGRITY_LEDGER_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${INTEGRITY_LEDGER_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(map, null, 2), 'utf-8');
    fs.renameSync(tmp, INTEGRITY_LEDGER_PATH);
  } catch (err) {
    console.warn('Falha ao gravar server-integrity.json:', err);
  }
}

export async function getProjectIntegrityState(projectId: string): Promise<ProjectIntegrityLedger> {
  if (isDatabaseConfigured()) {
    try {
      const rows = await db
        .select()
        .from(integrityProjectState)
        .where(eq(integrityProjectState.projectId, projectId))
        .limit(1);

      if (rows[0]) {
        const row = rows[0];
        return {
          projectId,
          registroMestre: (row.registroMestreJson as unknown as MasterCanonRegistry | null) ?? undefined,
          historicoRelatorios: Array.isArray(row.historicoRelatoriosJson)
            ? (row.historicoRelatoriosJson as unknown as CentralAuditReport[])
            : [],
          historicoAlteracoes: Array.isArray(row.historicoAlteracoesJson)
            ? (row.historicoAlteracoesJson as unknown as CanonChangeHistoryEntry[])
            : [],
          updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : new Date().toISOString(),
        };
      }
    } catch (err) {
      console.warn('Erro ao ler integrity_project_state, usando fallback local:', err);
    }
  }

  const map = readLocalLedgerMap();
  return (
    map[projectId] || {
      projectId,
      historicoRelatorios: [],
      historicoAlteracoes: [],
      updatedAt: new Date().toISOString(),
    }
  );
}

export async function saveProjectIntegrityReport(params: {
  projectId: string;
  report: CentralAuditReport;
  registroMestre?: MasterCanonRegistry;
}): Promise<ProjectIntegrityLedger> {
  const current = await getProjectIntegrityState(params.projectId);
  const nextReports = [
    params.report,
    ...current.historicoRelatorios.filter((r) => r.reportId !== params.report.reportId),
  ].slice(0, 25);

  const nextState: ProjectIntegrityLedger = {
    projectId: params.projectId,
    registroMestre: params.registroMestre ?? current.registroMestre,
    historicoRelatorios: nextReports,
    historicoAlteracoes: current.historicoAlteracoes,
    updatedAt: new Date().toISOString(),
  };

  await persistIntegrityLedger(nextState);
  return nextState;
}

export async function appendCanonChangeAndDecision(params: {
  projectId: string;
  reportId: string;
  causaId?: string;
  decisao: 'aprovada' | 'revisao_solicitada' | 'rejeitada';
  responsavel: string;
  motivo: string;
  changeEntry?: CanonChangeHistoryEntry;
  registroMestreAtualizado?: MasterCanonRegistry;
}): Promise<ProjectIntegrityLedger> {
  const current = await getProjectIntegrityState(params.projectId);
  const now = new Date().toISOString();

  const updatedReports = current.historicoRelatorios.map((rep) => {
    if (rep.reportId !== params.reportId) return rep;
    const updatedGroups = rep.gruposCausaCentral.map((g) => {
      if (params.causaId && g.causaId !== params.causaId) return g;
      return {
        ...g,
        decisaoHumana: params.decisao,
        observacaoHumana: params.motivo,
        decididoEm: now,
        decididoPor: params.responsavel,
      };
    });

    const mappedStatus =
      params.decisao === 'aprovada'
        ? 'aprovado'
        : params.decisao === 'rejeitada'
          ? 'rejeitado'
          : 'revisao_solicitada';

    return {
      ...rep,
      gruposCausaCentral: updatedGroups,
      decisaoHumana: {
        status: mappedStatus,
        responsavel: params.responsavel,
        motivo: params.motivo,
        data: now,
      },
    } satisfies CentralAuditReport;
  });

  const nextChanges = params.changeEntry
    ? [params.changeEntry, ...current.historicoAlteracoes].slice(0, 120)
    : current.historicoAlteracoes;

  const nextState: ProjectIntegrityLedger = {
    projectId: params.projectId,
    registroMestre: params.registroMestreAtualizado ?? current.registroMestre,
    historicoRelatorios: updatedReports,
    historicoAlteracoes: nextChanges,
    updatedAt: now,
  };

  await persistIntegrityLedger(nextState);

  if (params.changeEntry && isDatabaseConfigured()) {
    try {
      await db
        .insert(canonRuleHistory)
        .values({
          id: params.changeEntry.id,
          projectId: params.projectId,
          moduloOrigem: params.changeEntry.moduloOrigem,
          campoOuRegra: params.changeEntry.campoOuRegra,
          valorAnterior: params.changeEntry.valorAnterior,
          novoValor: params.changeEntry.novoValor,
          motivo: params.changeEntry.motivo,
          responsavel: params.changeEntry.responsavel,
          aprovacao: params.changeEntry.aprovacao,
          documentosAfetadosJson: params.changeEntry.documentosAfetados || [],
        })
        .onConflictDoNothing({ target: canonRuleHistory.id });
    } catch (err) {
      console.warn('Falha ao inserir em canon_rule_history:', err);
    }
  }

  return nextState;
}

async function persistIntegrityLedger(state: ProjectIntegrityLedger): Promise<void> {
  if (isDatabaseConfigured()) {
    try {
      await db
        .insert(integrityProjectState)
        .values({
          projectId: state.projectId,
          registroMestreJson: state.registroMestre
            ? (state.registroMestre as unknown as Record<string, unknown>)
            : null,
          historicoRelatoriosJson: state.historicoRelatorios as unknown[],
          historicoAlteracoesJson: state.historicoAlteracoes as unknown[],
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: integrityProjectState.projectId,
          set: {
            registroMestreJson: state.registroMestre
              ? (state.registroMestre as unknown as Record<string, unknown>)
              : sql`integrity_project_state.registro_mestre_json`,
            historicoRelatoriosJson: state.historicoRelatorios as unknown[],
            historicoAlteracoesJson: state.historicoAlteracoes as unknown[],
            updatedAt: new Date(),
          },
        });
    } catch (err) {
      console.warn('Erro ao gravar integrity_project_state, persistindo no fallback local:', err);
    }
  }

  const map = readLocalLedgerMap();
  map[state.projectId] = state;
  writeLocalLedgerMap(map);
}
