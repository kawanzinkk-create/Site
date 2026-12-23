import type { Express, Response } from 'express';
import { z } from 'zod';
import type { FranchiseBible } from '../src/types.ts';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import { optionalAuth, type AuthRequest } from '../src/middleware/auth.ts';
import { getUserByUid } from '../src/db/users.ts';
import { getAuthoritativeLockedPillars } from '../src/db/projectsRepo.ts';
import { getAuthoritativeGovernanceProtectedTargets } from '../src/db/governanceRepo.ts';
import { runCentralIntegridadeAudit } from '../src/utils/centralIntegridadeEngine.ts';
import { createInitialMasterCanonRegistry } from '../src/utils/centralIntegridadeSeed.ts';
import { runLocalIncoherenceSweep } from './services/localEngines.ts';
import {
  applySurgicalPatchToBible,
  mapTargetTypeToPillar,
} from './departmentRoutes.ts';
import { logActivity } from './studioStore.ts';
import { FranchiseBibleMinimalSchema } from './schemas/contracts.ts';

export interface LiveCyclePatchDiff {
  id: string;
  titulo: string;
  alvo: string;
  categoria: string;
  conteudoAnterior: string;
  conteudoNovo: string;
  changed: boolean;
  status: 'applied' | 'skipped_locked' | 'unchanged' | 'error';
  reason?: string;
}

export interface LiveCycleEventPayload {
  id: string;
  timestamp: string;
  step: 'start' | 'read' | 'detect' | 'patch' | 'recheck' | 'complete' | 'no_changes' | 'error';
  senderName: string;
  senderRole: string;
  action: string;
  message: string;
  progress: number;
  executionMode: 'local';
  data?: Record<string, unknown>;
}

const PostLiveCycleSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  instruction: z.string().max(1500).optional(),
  applyPatches: z.boolean().optional().default(true),
  maxPatches: z.number().int().min(1).max(15).optional().default(5),
});

function writeSseEvent(res: Response, event: LiveCycleEventPayload): void {
  res.write(`event: ${event.step}\n`);
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

function makeEvent(
  partial: Omit<LiveCycleEventPayload, 'id' | 'timestamp' | 'executionMode'>
): LiveCycleEventPayload {
  return {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    executionMode: 'local',
    ...partial,
  };
}

export async function runLiveCycleCore(params: {
  baseBible: FranchiseBible;
  instruction?: string;
  applyPatches: boolean;
  maxPatches: number;
  ownerUserId?: number;
  onEvent: (event: LiveCycleEventPayload) => void;
}): Promise<{
  changed: boolean;
  diffs: LiveCyclePatchDiff[];
  bibleAfter: FranchiseBible;
  issuesBeforeCount: number;
  issuesAfterCount: number;
  sweepProposalsCount: number;
}> {
  const { baseBible, instruction, applyPatches, maxPatches, ownerUserId, onEvent } = params;
  const cleanInstr = (instruction || '').trim();

  onEvent(
    makeEvent({
      step: 'start',
      senderName: 'Orquestrador Local · Cânone',
      senderRole: 'Motor Determinístico SSE',
      action: 'cycle_started',
      progress: 5,
      message: cleanInstr
        ? `Ciclo real iniciado para "${baseBible.tituloDaFranquia}" com diretriz: "${cleanInstr}".`
        : `Ciclo real iniciado para "${baseBible.tituloDaFranquia}".`,
      data: {
        projectId: baseBible.id,
        applyPatches,
        instruction: cleanInstr || null,
      },
    })
  );

  // 1. Read current state
  const registro =
    baseBible.studio?.centralIntegridade?.registroMestre ||
    createInitialMasterCanonRegistry(baseBible);
  const episodesCount = baseBible.episodios?.length || 0;
  const charsCount = baseBible.personagens?.length || 0;
  const clientLocks = Array.isArray(baseBible.studio?.travas)
    ? baseBible.studio.travas.map(String)
    : [];

  const authLocks = await getAuthoritativeLockedPillars({
    projectId: baseBible.id,
    ownerUserId,
    clientFallbackLocks: clientLocks,
  });
  const govProtected = await getAuthoritativeGovernanceProtectedTargets({
    projectId: baseBible.id,
    ownerUserId,
  });

  onEvent(
    makeEvent({
      step: 'read',
      senderName: 'Showrunner Local',
      senderRole: 'Leitura Real do Estado',
      action: 'state_read',
      progress: 20,
      message: `Estado lido: ${episodesCount} episódios, ${charsCount} personagens, ${authLocks.locks.length} travas autoritativas (${authLocks.source}).`,
      data: {
        episodesCount,
        charsCount,
        locksCount: authLocks.locks.length,
        lockSource: authLocks.source,
        governanceSource: govProtected.source,
        hasChronicle: Boolean(baseBible.cronica?.geral?.texto),
        hasTrailer: Boolean(baseBible.studio?.trailerProjeto?.clips?.length),
      },
    })
  );

  // 2. Detect issues with real deterministic engines
  const auditBefore = runCentralIntegridadeAudit({
    bible: baseBible,
    registroMestre: registro,
  });
  const sweepResult = runLocalIncoherenceSweep({
    bible: baseBible,
    focoExtra: cleanInstr || undefined,
    executionMode: 'local',
    modeNotice: 'Varredura executada pelo motor determinístico local em streaming SSE.',
  });

  const issuesBeforeCount = auditBefore.problemasEncontrados.length;
  const proposals = sweepResult.report.propostasCorrecao || [];

  onEvent(
    makeEvent({
      step: 'detect',
      senderName: 'Especialista em Continuidade',
      senderRole: 'Central de Integridade + Varredura',
      action: 'issues_detected',
      progress: 45,
      message:
        proposals.length > 0 || issuesBeforeCount > 0
          ? `Detecção concluída: ${issuesBeforeCount} alerta(s) nos 12 módulos da Central e ${proposals.length} proposta(s) real(is) de patch.`
          : 'Detecção concluída: 0 alertas nos 12 módulos e 0 propostas automáticas pendentes.',
      data: {
        gravidadeGeralAntes: auditBefore.gravidadeGeral,
        issuesBeforeCount,
        sweepProposalsCount: proposals.length,
        resumoCentral: auditBefore.problemasEncontrados.slice(0, 6).map((p) => ({
          moduloId: p.moduloId,
          gravidade: p.gravidade,
          regraViolada: p.regraViolada,
        })),
        propostas: proposals.slice(0, maxPatches).map((p) => ({
          id: p.id,
          titulo: p.titulo,
          alvo: p.episodioOuAlvo,
          categoria: p.categoria,
          gravidade: p.gravidade,
        })),
      },
    })
  );

  // 3. Apply real patches when requested and proposals exist
  let workingBible = structuredClone(baseBible);
  const diffs: LiveCyclePatchDiff[] = [];

  if (applyPatches && proposals.length > 0) {
    const batch = proposals.slice(0, maxPatches);
    for (let i = 0; i < batch.length; i += 1) {
      const proposal = batch[i];
      const pillar = mapTargetTypeToPillar(proposal.targetPath.tipo);
      const govState =
        govProtected.protectedTargets[`pilar:${pillar}`] ||
        (proposal.targetPath.episodioNumero
          ? govProtected.protectedTargets[`ep:${proposal.targetPath.episodioNumero}`]
          : undefined);

      if (authLocks.locks.includes(pillar) || govState === 'APROVADO' || govState === 'EM_REVISAO') {
        const skippedDiff: LiveCyclePatchDiff = {
          id: proposal.id,
          titulo: proposal.titulo,
          alvo: proposal.episodioOuAlvo,
          categoria: proposal.categoria,
          conteudoAnterior: proposal.evidenciaTextoAntes,
          conteudoNovo: proposal.evidenciaTextoAntes,
          changed: false,
          status: 'skipped_locked',
          reason: govState
            ? `Protegido por governança (${govState})`
            : `Capítulo "${pillar}" travado (${authLocks.source})`,
        };
        diffs.push(skippedDiff);
        onEvent(
          makeEvent({
            step: 'patch',
            senderName: 'Guardião de Governança',
            senderRole: 'Travas & Segurança',
            action: 'patch_skipped_locked',
            progress: Math.min(78, 45 + Math.round(((i + 1) / batch.length) * 30)),
            message: `Patch "${proposal.titulo}" bloqueado: ${skippedDiff.reason}.`,
            data: { diff: skippedDiff },
          })
        );
        continue;
      }

      let applied: { updatedBible: FranchiseBible; snapshot: { conteudoAnterior: string; conteudoNovo: string } };
      try {
        applied = applySurgicalPatchToBible({
          bible: workingBible,
          proposal,
          autor: 'Ciclo Real SSE (Motor Local)',
        });
      } catch (patchErr) {
        const errMessage =
          patchErr instanceof Error ? patchErr.message : 'Erro ao aplicar patch cirúrgico.';
        const errDiff: LiveCyclePatchDiff = {
          id: proposal.id,
          titulo: proposal.titulo,
          alvo: proposal.episodioOuAlvo,
          categoria: proposal.categoria,
          conteudoAnterior: proposal.evidenciaTextoAntes,
          conteudoNovo: proposal.evidenciaTextoAntes,
          changed: false,
          status: 'error',
          reason: errMessage,
        };
        diffs.push(errDiff);
        onEvent(
          makeEvent({
            step: 'patch',
            senderName: 'Editor Cirúrgico Local',
            senderRole: 'Aplicação de Patch',
            action: 'patch_error',
            progress: Math.min(78, 45 + Math.round(((i + 1) / batch.length) * 30)),
            message: `Patch "${proposal.titulo}" falhou com rollback: ${errMessage}`,
            data: { diff: errDiff },
          })
        );
        continue;
      }

      const actuallyChanged = applied.snapshot.conteudoAnterior !== applied.snapshot.conteudoNovo;
      if (actuallyChanged) {
        workingBible = applied.updatedBible;
      }

      const diff: LiveCyclePatchDiff = {
        id: proposal.id,
        titulo: proposal.titulo,
        alvo: proposal.episodioOuAlvo,
        categoria: proposal.categoria,
        conteudoAnterior: applied.snapshot.conteudoAnterior,
        conteudoNovo: applied.snapshot.conteudoNovo,
        changed: actuallyChanged,
        status: actuallyChanged ? 'applied' : 'unchanged',
        reason: actuallyChanged ? undefined : 'Texto proposto idêntico ao conteúdo já salvo.',
      };
      diffs.push(diff);

      onEvent(
        makeEvent({
          step: 'patch',
          senderName: 'Roteirista Local',
          senderRole: 'Patch Cirúrgico Real',
          action: actuallyChanged ? 'patch_applied' : 'patch_unchanged',
          progress: Math.min(78, 45 + Math.round(((i + 1) / batch.length) * 30)),
          message: actuallyChanged
            ? `Patch aplicado em "${proposal.episodioOuAlvo}": ${proposal.titulo} (${diff.conteudoAnterior.length} → ${diff.conteudoNovo.length} chars).`
            : `Patch "${proposal.titulo}" não alterou texto (conteúdo já era idêntico).`,
          data: { diff },
        })
      );
    }
  }

  // 4. Re-read & compare after patches
  const appliedCount = diffs.filter((d) => d.status === 'applied' && d.changed).length;
  const skippedCount = diffs.filter((d) => d.status === 'skipped_locked').length;
  const errorCount = diffs.filter((d) => d.status === 'error').length;

  const auditAfter = runCentralIntegridadeAudit({
    bible: workingBible,
    registroMestre:
      workingBible.studio?.centralIntegridade?.registroMestre ||
      createInitialMasterCanonRegistry(workingBible),
  });
  const issuesAfterCount = auditAfter.problemasEncontrados.length;

  onEvent(
    makeEvent({
      step: 'recheck',
      senderName: 'Auditor Independente Local',
      senderRole: 'Releitura e Comparação Real',
      action: 'state_rechecked',
      progress: 92,
      message: `Releitura concluída: alertas ${issuesBeforeCount} → ${issuesAfterCount} | patches com mudança real: ${appliedCount}.`,
      data: {
        issuesBeforeCount,
        issuesAfterCount,
        gravidadeGeralAntes: auditBefore.gravidadeGeral,
        gravidadeGeralDepois: auditAfter.gravidadeGeral,
        appliedCount,
        skippedCount,
        errorCount,
      },
    })
  );

  const anyRealChange = appliedCount > 0;
  logActivity({
    franchiseId: baseBible.id,
    tipo: 'auditoria',
    autor: 'Ciclo Real SSE (Motor Local)',
    descricao: `Ciclo real: ${issuesBeforeCount}→${issuesAfterCount} alertas, ${appliedCount} patch(es) aplicado(s), ${skippedCount} bloqueado(s), ${errorCount} erro(s).`,
  });

  if (anyRealChange) {
    workingBible.atualizadoEm = new Date().toISOString();
    onEvent(
      makeEvent({
        step: 'complete',
        senderName: 'Sistema · Cânone Mestre',
        senderRole: 'Conclusão Verificada',
        action: 'cycle_complete_changed',
        progress: 100,
        message: `Ciclo concluído com ${appliedCount} alteração(ões) real(is) verificada(s) entre conteudoAnterior e conteudoNovo.`,
        data: {
          changed: true,
          summary: {
            issuesBeforeCount,
            issuesAfterCount,
            sweepProposalsCount: proposals.length,
            appliedCount,
            skippedCount,
            errorCount,
          },
          diffs,
          auditAfter,
          bible: workingBible,
        },
      })
    );
  } else {
    onEvent(
      makeEvent({
        step: 'no_changes',
        senderName: 'Sistema · Cânone Mestre',
        senderRole: 'Conclusão Honesta',
        action: 'cycle_complete_no_changes',
        progress: 100,
        message:
          proposals.length === 0
            ? 'Nenhuma mudança necessária: o motor determinístico não encontrou incoerências corrigíveis automaticamente.'
            : skippedCount > 0
              ? `Nenhuma mudança aplicada: ${skippedCount} proposta(s) bloqueada(s) por travas/governança.`
              : 'Nenhuma mudança aplicada: as propostas já correspondiam ao conteúdo atual ou falharam na validação.',
        data: {
          changed: false,
          summary: {
            issuesBeforeCount,
            issuesAfterCount,
            sweepProposalsCount: proposals.length,
            appliedCount,
            skippedCount,
            errorCount,
          },
          diffs,
          auditAfter,
        },
      })
    );
  }

  return {
    changed: anyRealChange,
    diffs,
    bibleAfter: workingBible,
    issuesBeforeCount,
    issuesAfterCount,
    sweepProposalsCount: proposals.length,
  };
}

export function registerLiveCycleRoutes(app: Express): void {
  // GET SSE stream (works directly with EventSource and curl -N)
  app.get('/api/v1/agents/live-cycle', optionalAuth, async (req: AuthRequest, res) => {
    const projectId = String(req.query.projectId || ULTIMA_TELA_BIBLE.id).trim();
    const instruction =
      typeof req.query.instruction === 'string' ? req.query.instruction : undefined;
    const applyPatches = req.query.applyPatches !== 'false';
    const maxPatchesRaw = Number(req.query.maxPatches || 5);
    const maxPatches = Number.isFinite(maxPatchesRaw)
      ? Math.max(1, Math.min(15, Math.floor(maxPatchesRaw)))
      : 5;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    try {
      const ownerUser = req.user ? await getUserByUid(req.user.uid) : null;
      // Load canonical seed bible matching projectId (or ULTIMA_TELA_BIBLE by default)
      const baseBible: FranchiseBible = {
        ...structuredClone(ULTIMA_TELA_BIBLE),
        id: projectId || ULTIMA_TELA_BIBLE.id,
      };

      await runLiveCycleCore({
        baseBible,
        instruction,
        applyPatches,
        maxPatches,
        ownerUserId: ownerUser?.id,
        onEvent: (event) => {
          if (!closed) writeSseEvent(res, event);
        },
      });
    } catch (error) {
      if (!closed) {
        writeSseEvent(
          res,
          makeEvent({
            step: 'error',
            senderName: 'Sistema · Cânone',
            senderRole: 'Erro no Fluxo SSE',
            action: 'cycle_error',
            progress: 100,
            message:
              error instanceof Error
                ? `Erro ao executar ciclo real: ${error.message}`
                : 'Erro inesperado ao executar ciclo real.',
          })
        );
      }
    } finally {
      if (!closed) res.end();
    }
  });

  // POST SSE stream (receives the active client bible JSON so edits are analyzed & patched live)
  app.post('/api/v1/agents/live-cycle', optionalAuth, async (req: AuthRequest, res) => {
    const parsed = PostLiveCycleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'INVALID_LIVE_CYCLE_PAYLOAD',
          message: 'Envie uma bíblia válida para iniciar o ciclo SSE.',
          details: { issues: parsed.error.issues.slice(0, 5) },
        },
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    try {
      const ownerUser = req.user ? await getUserByUid(req.user.uid) : null;
      await runLiveCycleCore({
        baseBible: parsed.data.bible as unknown as FranchiseBible,
        instruction: parsed.data.instruction,
        applyPatches: parsed.data.applyPatches,
        maxPatches: parsed.data.maxPatches,
        ownerUserId: ownerUser?.id,
        onEvent: (event) => {
          if (!closed) writeSseEvent(res, event);
        },
      });
    } catch (error) {
      if (!closed) {
        writeSseEvent(
          res,
          makeEvent({
            step: 'error',
            senderName: 'Sistema · Cânone',
            senderRole: 'Erro no Fluxo SSE',
            action: 'cycle_error',
            progress: 100,
            message:
              error instanceof Error
                ? `Erro ao executar ciclo real: ${error.message}`
                : 'Erro inesperado ao executar ciclo real.',
          })
        );
      }
    } finally {
      if (!closed) res.end();
    }
  });
}
