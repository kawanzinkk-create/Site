import type { Express } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type { FranchiseBible } from '../src/types.ts';
import type {
  CanonChangeHistoryEntry,
  CentralModuleId,
  MasterCanonRegistry,
} from '../src/utils/centralIntegridadeTypes.ts';
import { createInitialMasterCanonRegistry } from '../src/utils/centralIntegridadeSeed.ts';
import {
  runCentralIntegridadeAudit,
  type IntegritySimulationScenario,
} from '../src/utils/centralIntegridadeEngine.ts';
import {
  appendCanonChangeAndDecision,
  getProjectIntegrityState,
  saveProjectIntegrityReport,
} from '../src/db/integrityRepo.ts';
import {
  DEFAULT_AI_MODEL,
  isRateLimitOrQuotaError,
  LOCAL_FALLBACK_NOTICE,
  wrapUntrustedContent,
} from './providers/aiProvider.ts';
import { chamarGeminiPelaPortaria, criarClienteGemini } from './agentes/gemini.ts';
import { buildApiErrorBody, FranchiseBibleMinimalSchema } from './schemas/contracts.ts';

const IntegrityAuditRequestSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  registroMestre: z.record(z.string(), z.unknown()).optional(),
  persistir: z.boolean().optional().default(true),
});

const IntegritySimulateRequestSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  registroMestre: z.record(z.string(), z.unknown()).optional(),
  scenario: z.record(z.string(), z.unknown()),
});

const IntegrityDecisionRequestSchema = z.object({
  projectId: z.string().min(1).max(120),
  reportId: z.string().min(1).max(120),
  causaId: z.string().max(120).optional(),
  decisao: z.enum(['aprovada', 'revisao_solicitada', 'rejeitada']),
  actorType: z.enum(['humano', 'sistema', 'ia']).optional().default('humano'),
  responsavel: z.string().min(2).max(120),
  motivo: z.string().min(4).max(1500),
  campoOuRegra: z.string().max(240).optional(),
  valorAnterior: z.string().max(1000).optional(),
  novoValor: z.string().max(1000).optional(),
  documentosAfetados: z.array(z.string().max(180)).max(20).optional().default([]),
  moduloOrigem: z.string().max(80).optional().default('registro_mestre'),
  registroMestreAtualizado: z.record(z.string(), z.unknown()).optional(),
});

const IntegrityAiEnrichRequestSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  report: z.record(z.string(), z.unknown()),
  focoPergunta: z.string().max(1000).optional(),
});

export function registerIntegrityRoutes(
  app: Express,
  deps?: { ai?: GoogleGenAI; modelId?: string }
): void {
  const aiClient =
    deps?.ai ??
    (process.env['GEMINI_API_KEY']
      ? criarClienteGemini(process.env['GEMINI_API_KEY'])
      : null);
  const modelId = deps?.modelId || DEFAULT_AI_MODEL;

  // 1. Load persisted integrity reports, Master Canon snapshot & change history
  app.get('/api/v1/integrity/:projectId', async (req, res) => {
    try {
      const projectId = String(req.params.projectId || '').trim();
      if (!projectId) {
        res.status(400).json(
          buildApiErrorBody({ code: 'INVALID_PROJECT_ID', message: 'Informe um ID de projeto válido.' })
        );
        return;
      }
      const state = await getProjectIntegrityState(projectId);
      res.json(state);
    } catch (error) {
      res.status(500).json(
        buildApiErrorBody({
          code: 'INTEGRITY_READ_ERROR',
          message: error instanceof Error ? error.message : 'Falha ao consultar Central de Integridade.',
        })
      );
    }
  });

  // 2. Execute full deterministic 12-module audit + cross-checks (zero LLM dependency)
  app.post('/api/v1/integrity/audit', async (req, res) => {
    const parsed = IntegrityAuditRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_INTEGRITY_PAYLOAD',
          message: 'Envie uma bíblia válida para executar a auditoria dos 12 módulos.',
          details: { issues: parsed.error.issues.slice(0, 5) },
        })
      );
      return;
    }

    try {
      const bible = parsed.data.bible as unknown as FranchiseBible;
      const persisted = await getProjectIntegrityState(bible.id);
      const registroMestre =
        (parsed.data.registroMestre as unknown as MasterCanonRegistry | undefined) ||
        bible.studio?.centralIntegridade?.registroMestre ||
        persisted.registroMestre ||
        createInitialMasterCanonRegistry(bible);

      const report = runCentralIntegridadeAudit({
        bible,
        registroMestre,
      });

      const savedState = parsed.data.persistir
        ? await saveProjectIntegrityReport({
            projectId: bible.id,
            report,
            registroMestre,
          })
        : persisted;

      res.json({
        report,
        historicoRelatorios: savedState.historicoRelatorios,
        historicoAlteracoes: savedState.historicoAlteracoes,
      });
    } catch (error) {
      res.status(500).json(
        buildApiErrorBody({
          code: 'INTEGRITY_AUDIT_ERROR',
          message: error instanceof Error ? error.message : 'Erro ao executar a auditoria de integridade.',
        })
      );
    }
  });

  // 3. Simulate a script / equipment / power / colosso / chronology scenario without altering Registro Mestre
  app.post('/api/v1/integrity/simulate', async (req, res) => {
    const parsed = IntegritySimulateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_SIMULATION_PAYLOAD',
          message: 'Informe bíblia e cenário válidos para simulação.',
        })
      );
      return;
    }

    try {
      const bible = parsed.data.bible as unknown as FranchiseBible;
      const persisted = await getProjectIntegrityState(bible.id);
      const registroMestre =
        (parsed.data.registroMestre as unknown as MasterCanonRegistry | undefined) ||
        bible.studio?.centralIntegridade?.registroMestre ||
        persisted.registroMestre ||
        createInitialMasterCanonRegistry(bible);

      const scenario = parsed.data.scenario as unknown as IntegritySimulationScenario;
      const report = runCentralIntegridadeAudit({
        bible,
        registroMestre,
        scenario,
      });

      res.json({
        simulated: true,
        registroMestrePreservado: true,
        report,
      });
    } catch (error) {
      res.status(500).json(
        buildApiErrorBody({
          code: 'INTEGRITY_SIMULATION_ERROR',
          message: error instanceof Error ? error.message : 'Falha na simulação de cenário.',
        })
      );
    }
  });

  // 4. Human-only governance decision & immutable change history recording (Regra 3 & Regra 7)
  app.post('/api/v1/integrity/decision', async (req, res) => {
    const parsed = IntegrityDecisionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_DECISION_PAYLOAD',
          message: 'Informe projeto, relatório, decisão, responsável e motivo válido (mínimo 4 caracteres).',
          details: { issues: parsed.error.issues.slice(0, 5) },
        })
      );
      return;
    }

    // Regra 7: Nenhuma regra nova pode se tornar verdade definitiva sem decisão humana
    if (parsed.data.actorType === 'ia') {
      res.status(403).json(
        buildApiErrorBody({
          code: 'HUMAN_DECISION_REQUIRED',
          message:
            'Regra 7 violada: agentes ou IA não podem aprovar regras canônicas. A decisão precisa ser humana.',
        })
      );
      return;
    }

    try {
      const now = new Date().toISOString();
      const changeEntry: CanonChangeHistoryEntry | undefined =
        parsed.data.campoOuRegra || parsed.data.novoValor
          ? {
              id: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              moduloOrigem: (parsed.data.moduloOrigem as CentralModuleId | 'registro_mestre') || 'registro_mestre',
              campoOuRegra: parsed.data.campoOuRegra || 'Decisão sobre achado de auditoria',
              valorAnterior: parsed.data.valorAnterior || '(estado anterior preservado)',
              novoValor: parsed.data.novoValor || parsed.data.decisao,
              motivo: parsed.data.motivo,
              responsavel: parsed.data.responsavel,
              data: now,
              aprovacao:
                parsed.data.decisao === 'aprovada'
                  ? 'aprovada_humano'
                  : parsed.data.decisao === 'rejeitada'
                    ? 'rejeitada'
                    : 'proposta_pendente',
              documentosAfetados:
                parsed.data.documentosAfetados.length > 0
                  ? parsed.data.documentosAfetados
                  : ['Registro Mestre do Cânone'],
            }
          : undefined;

      const updated = await appendCanonChangeAndDecision({
        projectId: parsed.data.projectId,
        reportId: parsed.data.reportId,
        causaId: parsed.data.causaId,
        decisao: parsed.data.decisao,
        responsavel: parsed.data.responsavel,
        motivo: parsed.data.motivo,
        changeEntry,
        registroMestreAtualizado: parsed.data.registroMestreAtualizado as unknown as
          | MasterCanonRegistry
          | undefined,
      });

      res.json({
        ok: true,
        state: updated,
        changeEntry,
      });
    } catch (error) {
      res.status(500).json(
        buildApiErrorBody({
          code: 'INTEGRITY_DECISION_ERROR',
          message: error instanceof Error ? error.message : 'Falha ao registrar decisão humana.',
        })
      );
    }
  });

  // 5. Optional on-demand Gemini interpretation (NEVER alters Registro Mestre automatically — Regra 6 & 10)
  app.post('/api/v1/integrity/ai-enrich', async (req, res) => {
    const parsed = IntegrityAiEnrichRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_AI_ENRICH_PAYLOAD',
          message: 'Informe uma bíblia e um relatório determinístico válido.',
        })
      );
      return;
    }

    const avisoBase =
      'Regra 6 & 10: Aprofundamento opcional por IA apenas consultivo. Fatos oficiais e vereditos continuam regidos pelo código determinístico e pelo Registro Mestre; nenhuma regra foi alterada automaticamente.';

    if (!aiClient || !process.env['GEMINI_API_KEY']) {
      res.json({
        executionMode: 'local',
        modeNotice: LOCAL_FALLBACK_NOTICE,
        analiseIaOpcional: {
          executada: false,
          avisoSeparacaoFatos: avisoBase,
          erro: 'Chave Gemini não configurada no servidor — validação determinística segue 100% operacional.',
        },
      });
      return;
    }

    try {
      const schema = {
        type: 'object',
        properties: {
          observacoesInterpretativas: { type: 'string' },
          sugestoesReescrita: { type: 'array', items: { type: 'string' } },
        },
        required: ['observacoesInterpretativas', 'sugestoesReescrita'],
      };

      const prompt = `Você é um Consultor Sênior de Integridade Narrativa analisando um relatório já validado deterministicamente em código.
NUNCA invente fatos canônicos novos nem altere regras fechadas; apenas dê observações interpretativas e 3 a 5 sugestões práticas de reescrita para o autor humano aprovar.

Franquia: ${parsed.data.bible.tituloDaFranquia}
Resumo do relatório determinístico:
${wrapUntrustedContent('relatorio_central', JSON.stringify(parsed.data.report).slice(0, 12000), 12000)}
${parsed.data.focoPergunta ? `\nDúvida do autor humano: ${wrapUntrustedContent('foco_autor', parsed.data.focoPergunta, 1000)}` : ''}`;

      const interaction = await chamarGeminiPelaPortaria(aiClient, {
        model: modelId,
        input: prompt,
        system_instruction:
          'Responda apenas em pt-BR separando claramente o que é fato do Registro Mestre e o que é sugestão criativa opcional.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const cleaned = (interaction.output_text || '')
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsedOut = JSON.parse(cleaned || '{}') as {
        observacoesInterpretativas?: string;
        sugestoesReescrita?: string[];
      };

      res.json({
        executionMode: 'ai',
        analiseIaOpcional: {
          executada: true,
          executadaEm: new Date().toISOString(),
          modeloUtilizado: modelId,
          avisoSeparacaoFatos: avisoBase,
          observacoesInterpretativas: parsedOut.observacoesInterpretativas || '',
          sugestoesReescrita: Array.isArray(parsedOut.sugestoesReescrita)
            ? parsedOut.sugestoesReescrita.slice(0, 6)
            : [],
        },
      });
    } catch (error) {
      const rateLimited = isRateLimitOrQuotaError(error);
      res.json({
        executionMode: 'local',
        modeNotice: rateLimited
          ? LOCAL_FALLBACK_NOTICE
          : 'IA indisponível no momento; resultado baseado exclusivamente na auditoria determinística local.',
        analiseIaOpcional: {
          executada: false,
          modeloUtilizado: modelId,
          avisoSeparacaoFatos: avisoBase,
          erro: rateLimited
            ? LOCAL_FALLBACK_NOTICE
            : error instanceof Error
              ? `IA indisponível no momento (${error.message}). A validação determinística segue íntegra.`
              : 'IA indisponível no momento.',
        },
      });
    }
  });
}
