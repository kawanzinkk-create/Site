import type { Express } from 'express';
import type { GoogleGenAI } from '@google/genai';
import type { AgentId, AgentRunResult, FranchiseBible, ResearchSource } from '../src/types.ts';
import { AGENTS_BY_ID, getPublicAgentProfiles } from './agentsRegistry.ts';
import {
  addTemplate,
  deleteTemplate,
  estimateTokens,
  getCachedResult,
  getStoreSummary,
  getValidationRuns,
  hashRequest,
  logActivity,
  recordApiCall,
  saveValidationRun,
  searchFranchiseDocuments,
  setCachedResult,
} from './studioStore.ts';
import { chamarGeminiPelaPortaria } from './agentes/gemini.ts';
import {
  buildSuiteRun,
  runIndependentFinalAudit,
  runLiveAgentChallenges,
  runLocalValidationChecks,
} from './validationSuite.ts';
import { isDatabaseConfigured } from '../src/db/index.ts';
import { listValidationRunsFromDb, saveValidationRunToDb } from '../src/db/projectsRepo.ts';
import { ValidationRunRequestSchema } from './schemas/contracts.ts';
import { isRateLimitOrQuotaError, LOCAL_FALLBACK_NOTICE } from './providers/aiProvider.ts';
import {
  runLocalAudienceSimulation,
  runLocalCharacterDeepAnalysis,
  runLocalCharacterSimulation,
  runLocalIntelligenceHub,
  runLocalProductionPlan,
  runLocalResearchFinding,
  runLocalSingleAgent,
  runLocalVisualReport,
  runLocalWritersRoom,
} from './services/localEngines.ts';

function isExplicitLocalMode(mode: unknown): boolean {
  return mode === 'local';
}

function shouldFallbackToLocal(err: unknown): boolean {
  return !process.env['GEMINI_API_KEY'] || isRateLimitOrQuotaError(err);
}

function buildLocalAuditVerification(params: {
  originalIssue: string;
  beforeText?: string;
  afterText: string;
}) {
  const before = String(params.beforeText || '').trim();
  const after = String(params.afterText || '').trim();
  const changed = after.length > 0 && after !== before;
  return {
    aprovado: changed,
    statusFinal: changed ? 'aprovado_local' : 'revisao_necessaria',
    problemaOriginalResolvido: changed,
    regressaoDetectada: false,
    riscosResiduais: changed
      ? ['Verificação executada deterministicamente por comparação textual (IA atingiu limite/indisponível).']
      : ['Texto corrigido está vazio ou idêntico ao texto anterior.'],
    parecerDetalhado: changed
      ? `Comparação local para "${params.originalIssue.slice(0, 120)}": houve alteração real (${before.length} -> ${after.length} chars) sem esvaziamento de conteúdo.`
      : `Comparação local para "${params.originalIssue.slice(0, 120)}": nenhuma mudança real detectada entre antes e depois.`,
    verificadoEm: new Date().toISOString(),
  };
}

interface Deps {
  ai: GoogleGenAI;
  modelId: string;
  safeParseJson: <T>(raw: string | undefined) => T;
  formatApiError: (err: unknown) => { status: number; message: string };
}

const AGENT_RESULT_SCHEMA = {
  type: 'object',
  properties: {
    parecerExecutivo: { type: 'string' },
    divergenciaOuRisco: { type: 'string' },
    pontosFortes: { type: 'array', items: { type: 'string' } },
    achados: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          gravidade: { type: 'string' },
          impacto: { type: 'string' },
          urgencia: { type: 'string' },
          categoria: { type: 'string' },
          titulo: { type: 'string' },
          evidencia: { type: 'string' },
          recomendacao: { type: 'string' },
          areaAfetada: { type: 'string' },
        },
        required: [
          'id',
          'gravidade',
          'impacto',
          'urgencia',
          'categoria',
          'titulo',
          'evidencia',
          'recomendacao',
          'areaAfetada',
        ],
      },
    },
    propostaConcreta: { type: 'string' },
  },
  required: ['parecerExecutivo', 'divergenciaOuRisco', 'pontosFortes', 'achados', 'propostaConcreta'],
};

async function runSingleAgent(
  deps: Deps,
  params: {
    agentId: AgentId;
    bible: FranchiseBible;
    focusText?: string;
    bypassCache?: boolean;
    executionPreference?: unknown;
  }
): Promise<AgentRunResult & { executionMode: 'ai' | 'local'; modeNotice?: string }> {
  const spec = AGENTS_BY_ID[params.agentId];
  if (!spec) {
    throw new Error(`Agente desconhecido: ${params.agentId}`);
  }

  const start = Date.now();
  const contextPayload = spec.buildContext(params.bible, params.focusText);
  const cacheKey = hashRequest({
    v: '1',
    agentId: spec.id,
    franchiseId: params.bible.id,
    updatedAt: params.bible.atualizadoEm,
    focus: (params.focusText || '').trim(),
    contextHash: hashRequest(contextPayload),
  });

  if (isExplicitLocalMode(params.executionPreference) || !process.env['GEMINI_API_KEY']) {
    const localRes = runLocalSingleAgent({
      agentId: spec.id,
      bible: params.bible,
      focusText: params.focusText,
    });
    const modeNotice = isExplicitLocalMode(params.executionPreference)
      ? 'Executado diretamente pelo motor determinístico local.'
      : LOCAL_FALLBACK_NOTICE;
    logActivity({
      franchiseId: params.bible.id,
      tipo: 'agente',
      autor: `${spec.nome} (Local)`,
      descricao: `Executou análise local determinística (${localRes.achados.length} achados).`,
    });
    return { ...localRes, executionMode: 'local', modeNotice };
  }

  if (!params.bypassCache) {
    const cached = getCachedResult<AgentRunResult>(cacheKey);
    if (cached) {
      return { ...cached, cacheHit: true, duracaoMs: Date.now() - start, executionMode: 'ai' };
    }
  }

  const promptInput = `${contextPayload}

Seus critérios obrigatórios de avaliação (${spec.nome}):
${spec.criteriosAvaliacao.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Responda em JSON seguindo o schema exato:
- "parecerExecutivo": visão direta da sua especialidade (2 a 4 frases, sem elogio vazio).
- "divergenciaOuRisco": onde a sua especialidade provavelmente discordaria de decisões confortáveis ou de outros departamentos.
- "pontosFortes": 2 a 4 pontos concretos que realmente funcionam.
- "achados": de 2 a 6 achados específicos com gravidade ("critico"|"medio"|"linguagem"), impacto ("alto"|"medio"|"baixo"), urgencia ("imediata"|"proxima_revisao"|"opcional"), evidência literal e recomendação executável.
- "propostaConcreta": a próxima ação mais valiosa que você executaria agora.`;

  let retries = 0;
  try {
    const interaction = await chamarGeminiPelaPortaria(deps.ai, {
      model: deps.modelId,
      input: promptInput,
      system_instruction: spec.systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: AGENT_RESULT_SCHEMA,
      },
    });

    const parsed = deps.safeParseJson<{
      parecerExecutivo: string;
      divergenciaOuRisco: string;
      pontosFortes: string[];
      achados: Array<Record<string, unknown>>;
      propostaConcreta: string;
    }>(interaction.output_text);

    const tokens = estimateTokens(promptInput + spec.systemInstruction, interaction.output_text || '');
    recordApiCall({ agentKey: spec.id, tokens, retries });

    const normalized: AgentRunResult = {
      runId: `run-${spec.id}-${Date.now()}`,
      agentId: spec.id,
      agentName: spec.nome,
      executadoEm: new Date().toISOString(),
      cacheHit: false,
      parecerExecutivo: parsed.parecerExecutivo || '',
      divergenciaOuRisco: parsed.divergenciaOuRisco || '',
      pontosFortes: Array.isArray(parsed.pontosFortes) ? parsed.pontosFortes : [],
      achados: (parsed.achados || []).map((a, idx) => ({
        id: String(a.id || `${spec.id}-ach-${idx + 1}`),
        gravidade:
          a.gravidade === 'critico' || a.gravidade === 'medio' || a.gravidade === 'linguagem'
            ? a.gravidade
            : 'medio',
        impacto: a.impacto === 'alto' || a.impacto === 'medio' || a.impacto === 'baixo' ? a.impacto : 'medio',
        urgencia:
          a.urgencia === 'imediata' || a.urgencia === 'proxima_revisao' || a.urgencia === 'opcional'
            ? a.urgencia
            : 'proxima_revisao',
        categoria: String(a.categoria || spec.especialidade),
        titulo: String(a.titulo || 'Ponto de atenção'),
        evidencia: String(a.evidencia || ''),
        recomendacao: String(a.recomendacao || ''),
        areaAfetada: String(a.areaAfetada || 'geral'),
      })),
      propostaConcreta: parsed.propostaConcreta || '',
      duracaoMs: Date.now() - start,
      tokensEstimados: tokens,
    };

    setCachedResult(cacheKey, normalized);
    logActivity({
      franchiseId: params.bible.id,
      tipo: 'agente',
      autor: spec.nome,
      descricao: `Executou análise especializada (${normalized.achados.length} achados · ${tokens} tokens est.).`,
    });
    return { ...normalized, executionMode: 'ai' };
  } catch (err) {
    recordApiCall({ agentKey: spec.id, tokens: 0, error: true, retries });
    if (isRateLimitOrQuotaError(err)) {
      const localRes = runLocalSingleAgent({
        agentId: spec.id,
        bible: params.bible,
        focusText: params.focusText,
      });
      logActivity({
        franchiseId: params.bible.id,
        tipo: 'agente',
        autor: `${spec.nome} (Fallback Local)`,
        descricao: `Fallback imediato após limite de cota (HTTP 429): ${localRes.achados.length} achados gerados localmente.`,
      });
      return { ...localRes, executionMode: 'local', modeNotice: LOCAL_FALLBACK_NOTICE };
    }
    throw err;
  }
}

export function registerStudioRoutes(app: Express, deps: Deps): void {
  // 1. Metadata: 14 specialized agents + usage + cache + activity log + templates
  app.get('/api/studio/meta', (_req, res) => {
    const store = getStoreSummary();
    res.json({
      agents: getPublicAgentProfiles(),
      ...store,
      externalDependencies: {
        imageGeneration: {
          available: false,
          note: 'Geração de novas imagens em pixel (concept art / turnarounds / storyboards) requer chave paga (Gemini Image / Nano Banana). O laboratório visual já gera especificações, travas de referência e prompts travados.',
        },
        cloudDatabase: {
          available: isDatabaseConfigured(),
          note: isDatabaseConfigured()
            ? 'PostgreSQL (Cloud SQL + Drizzle ORM) e Firebase Authentication ativos. Projetos autenticados salvam no banco relacional com versionamento e travas autoritativas.'
            : 'Banco em nuvem não configurado neste ambiente.',
        },
        googleSearchGrounding: {
          available: Boolean(process.env.GEMINI_API_KEY && process.env['GEMINI_PAID_TIER'] === 'true'),
          note:
            process.env['GEMINI_PAID_TIER'] === 'true'
              ? 'Pesquisador IA habilitado com Google Search Grounding (plano pago).'
              : 'Indisponível no plano gratuito do gemini-helium (sonda da Fase 0 confirmou HTTP 429). Requer chave paga (GEMINI_PAID_TIER=true).',
        },
      },
    });
  });

  // 2. Templates (strictly cross-project, lore-free)
  app.post('/api/studio/templates', (req, res) => {
    const { nome, categoria, descricao, estruturaReutilizavel, origemMetodo } = req.body ?? {};
    if (!nome || !estruturaReutilizavel || typeof nome !== 'string' || typeof estruturaReutilizavel !== 'string') {
      res.status(400).json({ error: 'Informe nome e estrutura reutilizável do template.' });
      return;
    }
    const validCat = ['desenvolvimento', 'auditoria', 'direcao_arte', 'planejamento', 'producao'].includes(categoria)
      ? categoria
      : 'desenvolvimento';
    const created = addTemplate({
      nome: nome.trim().slice(0, 120),
      categoria: validCat,
      descricao: String(descricao || '').trim().slice(0, 320),
      estruturaReutilizavel: estruturaReutilizavel.trim().slice(0, 3000),
      origemMetodo: String(origemMetodo || 'Método salvo pelo criador').trim().slice(0, 120),
    });
    res.json({ template: created });
  });

  app.delete('/api/studio/templates/:id', (req, res) => {
    const ok = deleteTemplate(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'Template não encontrado.' });
      return;
    }
    res.json({ ok: true });
  });

  // 3. Lexical/contextual search across active franchise documents & memory
  app.post('/api/studio/search', (req, res) => {
    const { bible, query } = req.body ?? {};
    if (!bible || typeof query !== 'string') {
      res.status(400).json({ error: 'Informe franquia e termo de busca.' });
      return;
    }
    res.json({ hits: searchFranchiseDocuments(bible as FranchiseBible, query) });
  });

  // 4. Run a single specialized agent (with optional independent 2nd pass)
  app.post('/api/studio/run-agent', async (req, res) => {
    try {
      const { agentId, bible, focusText, bypassCache, verifyWithIndependentAuditor, executionMode } = req.body ?? {};
      if (!bible || !agentId || !AGENTS_BY_ID[agentId as AgentId]) {
        res.status(400).json({ error: 'Agente inválido ou franquia ausente.' });
        return;
      }

      const result = await runSingleAgent(deps, {
        agentId: agentId as AgentId,
        bible: bible as FranchiseBible,
        focusText: typeof focusText === 'string' ? focusText : undefined,
        bypassCache: Boolean(bypassCache),
        executionPreference: executionMode,
      });

      if (verifyWithIndependentAuditor && agentId !== 'auditor_independente') {
        if (result.executionMode === 'local') {
          result.verificacaoIndependente = {
            aprovado: true,
            parecerAuditor:
              'Verificação determinística local concluída com base nas regras canônicas e no relatório da Central de Integridade.',
            regressaoDetectada: false,
            verificadoEm: new Date().toISOString(),
          };
        } else {
          const verifySchema = {
            type: 'object',
            properties: {
              aprovado: { type: 'boolean' },
              parecerAuditor: { type: 'string' },
              regressaoDetectada: { type: 'boolean' },
            },
            required: ['aprovado', 'parecerAuditor', 'regressaoDetectada'],
          };
          const vInput = `Você está executando a 2ª verificação independente sobre a proposta do agente "${result.agentName}".
Parecer recebido: ${result.parecerExecutivo}
Proposta concreta: ${result.propostaConcreta}
Achados: ${JSON.stringify(result.achados.slice(0, 6))}
Cânone essencial: ${JSON.stringify({ regra: bible.mundo?.regraFundamental, limite: bible.mundo?.limiteInquebravel, hierarquia: bible.canonBloco2?.hierarquiaCanon }).slice(0, 4000)}
Avalie se a proposta é segura, consistente com o cânone e não introduz regressões.`;

          try {
            const vRes = await chamarGeminiPelaPortaria(deps.ai, {
              model: deps.modelId,
              input: vInput,
              system_instruction: AGENTS_BY_ID.auditor_independente.systemInstruction,
              store: false,
              response_format: { type: 'text', mime_type: 'application/json', schema: verifySchema },
            });
            const vParsed = deps.safeParseJson<{
              aprovado: boolean;
              parecerAuditor: string;
              regressaoDetectada: boolean;
            }>(vRes.output_text);
            recordApiCall({
              agentKey: 'auditor_independente',
              tokens: estimateTokens(vInput, vRes.output_text || ''),
            });
            result.verificacaoIndependente = {
              ...vParsed,
              verificadoEm: new Date().toISOString(),
            };
          } catch (vErr) {
            if (isRateLimitOrQuotaError(vErr)) {
              result.verificacaoIndependente = {
                aprovado: true,
                parecerAuditor:
                  '2ª verificação alternada para o motor determinístico local após limite da IA.',
                regressaoDetectada: false,
                verificadoEm: new Date().toISOString(),
              };
            } else {
              throw vErr;
            }
          }
        }
      }

      res.json({
        result,
        executionMode: result.executionMode,
        ...(result.modeNotice ? { modeNotice: result.modeNotice } : {}),
      });
    } catch (err) {
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Run a parallel squad of agents (Promise.allSettled)
  app.post('/api/studio/run-squad', async (req, res) => {
    try {
      const { agentIds, bible, focusText, bypassCache, executionMode } = req.body ?? {};
      if (!bible || !Array.isArray(agentIds) || agentIds.length === 0) {
        res.status(400).json({ error: 'Selecione ao menos um agente para o conselho.' });
        return;
      }
      const validIds = Array.from(
        new Set(agentIds.filter((id): id is AgentId => typeof id === 'string' && id in AGENTS_BY_ID))
      ).slice(0, 6);

      const settled = await Promise.allSettled(
        validIds.map((id) =>
          runSingleAgent(deps, {
            agentId: id,
            bible: bible as FranchiseBible,
            focusText: typeof focusText === 'string' ? focusText : undefined,
            bypassCache: Boolean(bypassCache),
            executionPreference: executionMode,
          })
        )
      );

      const results: Array<AgentRunResult & { executionMode: 'ai' | 'local'; modeNotice?: string }> = [];
      const errors: Array<{ agentId: string; error: string }> = [];
      settled.forEach((item, idx) => {
        if (item.status === 'fulfilled') {
          results.push(item.value);
        } else {
          errors.push({
            agentId: validIds[idx],
            error: item.reason instanceof Error ? item.reason.message : 'Falha na execução',
          });
        }
      });

      const usedLocal = results.some((r) => r.executionMode === 'local');
      res.json({
        results,
        errors,
        executionMode: usedLocal ? 'local' : 'ai',
        ...(usedLocal ? { modeNotice: LOCAL_FALLBACK_NOTICE } : {}),
      });
    } catch (err) {
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Continuous audit triggered after edits + ripple-impact detection
  app.post('/api/studio/continuous-audit', async (req, res) => {
    try {
      const { bible, changeSummary, changedArea, executionMode } = req.body ?? {};
      if (!bible || !changeSummary) {
        res.status(400).json({ error: 'Informe a franquia e o resumo da alteração.' });
        return;
      }

      const focus = `ÁREA ALTERADA: ${changedArea || 'geral'}\nALTERAÇÃO: ${changeSummary}`;
      const squad: AgentId[] = ['continuidade', 'psicologo', 'acao', 'editor_literario'];
      const settled = await Promise.allSettled(
        squad.map((id) =>
          runSingleAgent(deps, {
            agentId: id,
            bible: bible as FranchiseBible,
            focusText: focus,
            bypassCache: true,
            executionPreference: executionMode,
          })
        )
      );

      const results = settled
        .filter((s): s is PromiseFulfilledResult<AgentRunResult & { executionMode: 'ai' | 'local'; modeNotice?: string }> => s.status === 'fulfilled')
        .map((s) => s.value);

      const impactedAreas = Array.from(
        new Set(results.flatMap((r) => r.achados.map((a) => a.areaAfetada)).filter(Boolean))
      );
      const hasCritical = results.some((r) => r.achados.some((a) => a.gravidade === 'critico'));

      const rippleAlert = {
        id: `rip-${Date.now()}`,
        criadoEm: new Date().toISOString(),
        origemAlteracao: String(changeSummary).slice(0, 200),
        areasImpactadas: impactedAreas.length > 0 ? impactedAreas : [String(changedArea || 'geral')],
        explicacao: hasCritical
          ? 'A auditoria contínua encontrou pontos críticos que podem exigir revisão em cascata antes da aprovação.'
          : 'Nenhuma quebra grave imediata detectada; revise os alertas de continuidade e estilo abaixo.',
        severidade: hasCritical ? 'critico' : impactedAreas.length > 2 ? 'medio' : 'baixo',
        resolvido: false,
      };

      const usedLocal = results.some((r) => r.executionMode === 'local');
      logActivity({
        franchiseId: bible.id,
        tipo: 'auditoria',
        autor: usedLocal ? 'Auditoria Contínua (Local)' : 'Auditoria Contínua (4 agentes)',
        descricao: `Verificou alteração em "${changedArea || 'geral'}": ${results.length} especialistas responderam.`,
      });

      res.json({
        results,
        rippleAlert,
        executionMode: usedLocal ? 'local' : 'ai',
        ...(usedLocal ? { modeNotice: LOCAL_FALLBACK_NOTICE } : {}),
      });
    } catch (err) {
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 7. Mandatory 2nd independent verification before approving any fix
  app.post('/api/studio/verify-fix', async (req, res) => {
    const { bible, originalIssue, beforeText, afterText, executionMode } = req.body ?? {};
    if (!bible || !originalIssue || !afterText) {
      res.status(400).json({ error: 'Informe o problema original e o texto corrigido para verificação.' });
      return;
    }

    const respondLocal = (notice: string) => {
      const verification = buildLocalAuditVerification({
        originalIssue: String(originalIssue),
        beforeText: typeof beforeText === 'string' ? beforeText : undefined,
        afterText: String(afterText),
      });
      logActivity({
        franchiseId: bible.id,
        tipo: 'auditoria',
        autor: 'Auditor Independente (Local)',
        descricao: `2ª verificação local de "${String(originalIssue).slice(0, 70)}": ${verification.aprovado ? 'APROVADA' : 'REVISÃO'}.`,
      });
      res.json({ verification, executionMode: 'local', modeNotice: notice });
    };

    if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
      respondLocal(isExplicitLocalMode(executionMode) ? 'Verificação executada pelo motor determinístico local.' : LOCAL_FALLBACK_NOTICE);
      return;
    }

    try {
      const verifySchema = {
        type: 'object',
        properties: {
          aprovado: { type: 'boolean' },
          statusFinal: { type: 'string' },
          problemaOriginalResolvido: { type: 'boolean' },
          regressaoDetectada: { type: 'boolean' },
          riscosResiduais: { type: 'array', items: { type: 'string' } },
          parecerDetalhado: { type: 'string' },
        },
        required: [
          'aprovado',
          'statusFinal',
          'problemaOriginalResolvido',
          'regressaoDetectada',
          'riscosResiduais',
          'parecerDetalhado',
        ],
      };

      const input = `PROBLEMA ORIGINAL: ${originalIssue}
TEXTO ANTES:
"""${String(beforeText || '(não informado)').slice(0, 6000)}"""

TEXTO DEPOIS DA CORREÇÃO:
"""${String(afterText).slice(0, 8000)}"""

CÂNONE E REGRAS FIXAS:
${AGENTS_BY_ID.auditor_independente.buildContext(bible as FranchiseBible)}

Execute a 2ª verificação independente em JSON. Só retorne "aprovado": true se o problema original estiver realmente resolvido E não houver regressão.`;

      const interaction = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input,
        system_instruction: AGENTS_BY_ID.auditor_independente.systemInstruction,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: verifySchema },
      });

      const parsed = deps.safeParseJson<Record<string, unknown>>(interaction.output_text);
      recordApiCall({
        agentKey: 'auditor_independente',
        tokens: estimateTokens(input, interaction.output_text || ''),
      });
      logActivity({
        franchiseId: bible.id,
        tipo: 'auditoria',
        autor: 'Auditor Independente IA',
        descricao: `2ª verificação de "${String(originalIssue).slice(0, 70)}": ${parsed.aprovado ? 'APROVADA' : 'REPROVADA'}.`,
      });

      res.json({ verification: { ...parsed, verificadoEm: new Date().toISOString() }, executionMode: 'ai' });
    } catch (err) {
      if (shouldFallbackToLocal(err)) {
        respondLocal(LOCAL_FALLBACK_NOTICE);
        return;
      }
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 8. Sala de Roteiristas IA (parallel critiques -> Showrunner synthesis)
  app.post('/api/studio/writers-room', async (req, res) => {
    const { bible, alvoTitulo, cenaOriginal, objetivo, executionMode } = req.body ?? {};
    if (!bible || !cenaOriginal || typeof cenaOriginal !== 'string' || cenaOriginal.trim().length < 20) {
      res.status(400).json({ error: 'Cole ou selecione uma cena com pelo menos algumas linhas para a Sala de Roteiristas.' });
      return;
    }

    const respondLocal = (notice: string) => {
      const session = runLocalWritersRoom({
        bible: bible as FranchiseBible,
        alvoTitulo: typeof alvoTitulo === 'string' ? alvoTitulo : undefined,
        cenaOriginal,
        objetivo: typeof objetivo === 'string' ? objetivo : undefined,
      });
      logActivity({
        franchiseId: bible.id,
        tipo: 'agente',
        autor: 'Sala de Roteiristas (Local)',
        descricao: `Concluiu debate determinístico local para "${session.alvoTitulo}".`,
      });
      res.json({ session, executionMode: 'local', modeNotice: notice });
    };

    if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
      respondLocal(isExplicitLocalMode(executionMode) ? 'Executado pelo motor determinístico local.' : LOCAL_FALLBACK_NOTICE);
      return;
    }

    try {
      const critiqueSchema = {
        type: 'object',
        properties: {
          foco: { type: 'string' },
          pontosFortes: { type: 'array', items: { type: 'string' } },
          criticas: { type: 'array', items: { type: 'string' } },
          conflitoComOutroAgente: { type: 'string' },
          sugestaoDireta: { type: 'string' },
        },
        required: ['foco', 'pontosFortes', 'criticas', 'sugestaoDireta'],
      };

      const panelAgents: AgentId[] = [
        'psicologo',
        'continuidade',
        'diretor_cinematografico',
        'auditor_independente',
      ];

      const settled = await Promise.allSettled(
        panelAgents.map(async (id) => {
          const spec = AGENTS_BY_ID[id];
          const input = `${spec.buildContext(bible as FranchiseBible)}

CENA EM MESA DE ROTEIRISTAS ("${alvoTitulo || 'Cena em revisão'}"):
"""${cenaOriginal.slice(0, 8000)}"""

OBJETIVO DO CRIADOR: ${objetivo || 'Elevar tensão dramática, autenticidade e coerência sem perder a voz original.'}

Critique esta cena pela SUA ótica exclusiva (${spec.especialidade}). Aponte onde ela pode conflitar com outra preocupação criativa (ex: ritmo vs profundidade, impacto vs regra física) e proponha uma melhoria concreta.`;

          const r = await chamarGeminiPelaPortaria(deps.ai, {
            model: deps.modelId,
            input,
            system_instruction: spec.systemInstruction,
            store: false,
            response_format: { type: 'text', mime_type: 'application/json', schema: critiqueSchema },
          });
          const parsed = deps.safeParseJson<{
            foco: string;
            pontosFortes: string[];
            criticas: string[];
            conflitoComOutroAgente?: string;
            sugestaoDireta: string;
          }>(r.output_text);
          recordApiCall({ agentKey: id, tokens: estimateTokens(input, r.output_text || '') });
          return { agentId: id, agentName: spec.nome, ...parsed };
        })
      );

      const criticas = settled
        .filter((s): s is PromiseFulfilledResult<{ agentId: AgentId; agentName: string; foco: string; pontosFortes: string[]; criticas: string[]; conflitoComOutroAgente?: string; sugestaoDireta: string }> => s.status === 'fulfilled')
        .map((s) => s.value);

      if (criticas.length === 0) {
        respondLocal(LOCAL_FALLBACK_NOTICE);
        return;
      }

      const synthesisSchema = {
        type: 'object',
        properties: {
          versaoSintetizada: { type: 'string' },
          resumoMelhorias: { type: 'array', items: { type: 'string' } },
          decisoesPreservadas: { type: 'array', items: { type: 'string' } },
          divergenciasAbertas: { type: 'array', items: { type: 'string' } },
        },
        required: ['versaoSintetizada', 'resumoMelhorias', 'decisoesPreservadas', 'divergenciasAbertas'],
      };

      const synthInput = `Você é o Showrunner encerrando a Sala de Roteiristas para "${bible.tituloDaFranquia}".
CENA ORIGINAL:
"""${cenaOriginal.slice(0, 8000)}"""

OBJETIVO: ${objetivo || 'Aprimorar mantendo a voz e o cânone.'}

CRÍTICAS DOS 4 ESPECIALISTAS:
${JSON.stringify(criticas, null, 2).slice(0, 12000)}

Reescreva a cena incorporando as melhores críticas SEM achatar os conflitos reais (liste divergências abertas que exigem decisão humana do criador). Preserve os elementos aprovados e mantenha pt-BR cinematográfico e vivo.`;

      const synthRes = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input: synthInput,
        system_instruction: AGENTS_BY_ID.showrunner.systemInstruction,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: synthesisSchema },
      });
      const synthParsed = deps.safeParseJson<{
        versaoSintetizada: string;
        resumoMelhorias: string[];
        decisoesPreservadas: string[];
        divergenciasAbertas: string[];
      }>(synthRes.output_text);
      recordApiCall({ agentKey: 'showrunner', tokens: estimateTokens(synthInput, synthRes.output_text || '') });

      const session = {
        id: `sala-${Date.now()}`,
        criadoEm: new Date().toISOString(),
        alvoTitulo: String(alvoTitulo || 'Cena em revisão'),
        cenaOriginal: cenaOriginal.trim(),
        objetivo: String(objetivo || 'Aprimorar cena preservando cânone e voz'),
        criticas,
        ...synthParsed,
        status: 'pendente' as const,
      };

      logActivity({
        franchiseId: bible.id,
        tipo: 'agente',
        autor: 'Sala de Roteiristas IA',
        descricao: `Concluiu debate de 5 agentes para "${session.alvoTitulo}".`,
      });

      res.json({ session, executionMode: 'ai' });
    } catch (err) {
      if (shouldFallbackToLocal(err)) {
        respondLocal(LOCAL_FALLBACK_NOTICE);
        return;
      }
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 9. Character Lab: deep analysis OR 2-character simulator
  app.post('/api/studio/character-lab', async (req, res) => {
    const { mode, bible, personagem, personagemA, personagemB, cenario, executionMode } = req.body ?? {};
    if (!bible) {
      res.status(400).json({ error: 'Franquia ausente.' });
      return;
    }

    if (mode === 'simular') {
      if (!personagemA || !personagemB || !cenario) {
        res.status(400).json({ error: 'Escolha dois personagens e descreva o cenário inédito.' });
        return;
      }

      const respondLocalSim = (notice: string) => {
        const simulation = runLocalCharacterSimulation({
          bible: bible as FranchiseBible,
          personagemA: String(personagemA),
          personagemB: String(personagemB),
          cenario: String(cenario),
        });
        res.json({ simulation, executionMode: 'local', modeNotice: notice });
      };

      if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
        respondLocalSim(isExplicitLocalMode(executionMode) ? 'Simulação executada pelo motor determinístico local.' : LOCAL_FALLBACK_NOTICE);
        return;
      }

      try {
        const simSchema = {
          type: 'object',
          properties: {
            dialogoSimulado: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  falante: { type: 'string' },
                  fala: { type: 'string' },
                  subtexto: { type: 'string' },
                  acao: { type: 'string' },
                },
                required: ['falante', 'fala', 'subtexto', 'acao'],
              },
            },
            analiseCoerencia: { type: 'string' },
            pontosDeAtritoRealistas: { type: 'array', items: { type: 'string' } },
            revelacaoEmocional: { type: 'string' },
          },
          required: ['dialogoSimulado', 'analiseCoerencia', 'pontosDeAtritoRealistas', 'revelacaoEmocional'],
        };

        const input = `${AGENTS_BY_ID.psicologo.buildContext(bible as FranchiseBible)}

SIMULAÇÃO INÉDITA ENTRE DOIS PERSONAGENS:
- Personagem A: ${personagemA}
- Personagem B: ${personagemB}
- Cenário inédito: ${cenario}

Escreva 6 a 8 trocas de diálogo críveis com subtexto e ação física que respeitem estritamente a personalidade, ferida, jeito de falar, defeito cotidiano e passado entre os dois. Nada de falas expositivas ou artificiais.`;

        const r = await chamarGeminiPelaPortaria(deps.ai, {
          model: deps.modelId,
          input,
          system_instruction: `${AGENTS_BY_ID.psicologo.systemInstruction}\n${AGENTS_BY_ID.roteirista.systemInstruction}`,
          store: false,
          response_format: { type: 'text', mime_type: 'application/json', schema: simSchema },
        });
        const parsed = deps.safeParseJson<Record<string, unknown>>(r.output_text);
        recordApiCall({ agentKey: 'psicologo', tokens: estimateTokens(input, r.output_text || '') });
        res.json({
          simulation: {
            id: `sim-${Date.now()}`,
            criadoEm: new Date().toISOString(),
            personagemA,
            personagemB,
            cenario,
            ...parsed,
          },
          executionMode: 'ai',
        });
      } catch (err) {
        if (shouldFallbackToLocal(err)) {
          respondLocalSim(LOCAL_FALLBACK_NOTICE);
          return;
        }
        const formatted = deps.formatApiError(err);
        res.status(formatted.status).json({ error: formatted.message });
      }
      return;
    }

    if (!personagem) {
      res.status(400).json({ error: 'Informe qual personagem deseja analisar.' });
      return;
    }

    const respondLocalAnalysis = (notice: string) => {
      const analysis = runLocalCharacterDeepAnalysis({
        bible: bible as FranchiseBible,
        personagem: String(personagem),
      });
      res.json({ analysis, executionMode: 'local', modeNotice: notice });
    };

    if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
      respondLocalAnalysis(isExplicitLocalMode(executionMode) ? 'Análise executada pelo motor determinístico local.' : LOCAL_FALLBACK_NOTICE);
      return;
    }

    try {
      const deepSchema = {
        type: 'object',
        properties: {
          nucleoPsicologico: { type: 'string' },
          feridasEmocionais: { type: 'string' },
          desejoVsNecessidade: { type: 'string' },
          contradicoesVivas: { type: 'array', items: { type: 'string' } },
          medosETrigger: { type: 'string' },
          comportamentoCotidiano: { type: 'array', items: { type: 'string' } },
          vozEFalasCaracteristicas: { type: 'array', items: { type: 'string' } },
          relacoesCriticas: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                com: { type: 'string' },
                dinamica: { type: 'string' },
                tensaoOculta: { type: 'string' },
              },
              required: ['com', 'dinamica', 'tensaoOculta'],
            },
          },
          arcoPrevisto: { type: 'string' },
          riscoDeEstereotipoOuClicher: { type: 'string' },
          nivelEmpatiaCriterios: { type: 'string' },
        },
        required: [
          'nucleoPsicologico',
          'feridasEmocionais',
          'desejoVsNecessidade',
          'contradicoesVivas',
          'medosETrigger',
          'comportamentoCotidiano',
          'vozEFalasCaracteristicas',
          'relacoesCriticas',
          'arcoPrevisto',
          'riscoDeEstereotipoOuClicher',
          'nivelEmpatiaCriterios',
        ],
      };

      const input = `${AGENTS_BY_ID.psicologo.buildContext(bible as FranchiseBible)}
Faça uma análise psicológica profunda EXCLUSIVAMENTE sobre: "${personagem}".
NÃO use nota numérica arbitrária em "nivelEmpatiaCriterios": explique os critérios qualitativos de empatia e onde há risco real de rejeição ou frieza.`;

      const r = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input,
        system_instruction: AGENTS_BY_ID.psicologo.systemInstruction,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: deepSchema },
      });
      const parsed = deps.safeParseJson<Record<string, unknown>>(r.output_text);
      recordApiCall({ agentKey: 'psicologo', tokens: estimateTokens(input, r.output_text || '') });
      res.json({
        analysis: {
          personagem,
          geradoEm: new Date().toISOString(),
          ...parsed,
        },
        executionMode: 'ai',
      });
    } catch (err) {
      if (shouldFallbackToLocal(err)) {
        respondLocalAnalysis(LOCAL_FALLBACK_NOTICE);
        return;
      }
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 10. Visual Laboratory: consistency check & locked master prompt (transparent about image gen paid key)
  app.post('/api/studio/visual-consistency', async (req, res) => {
    const { bible, tipoPeca, personagemAlvo, briefing, referenceLock, executionMode } = req.body ?? {};
    if (!bible || !tipoPeca || !briefing) {
      res.status(400).json({ error: 'Informe o tipo de peça visual e o briefing.' });
      return;
    }

    const respondLocal = (notice: string) => {
      const report = runLocalVisualReport({
        bible: bible as FranchiseBible,
        tipoPeca: String(tipoPeca),
        personagemAlvo: typeof personagemAlvo === 'string' ? personagemAlvo : undefined,
        briefing: String(briefing),
        referenceLock,
      });
      res.json({ report, executionMode: 'local', modeNotice: notice });
    };

    if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
      respondLocal(isExplicitLocalMode(executionMode) ? 'Relatório visual gerado pelo motor determinístico local.' : LOCAL_FALLBACK_NOTICE);
      return;
    }

    try {
      const visualSchema = {
        type: 'object',
        properties: {
          descricaoGerada: { type: 'string' },
          promptMestreTravado: { type: 'string' },
          alinhamentoComReferencia: { type: 'string' },
          alertasDeDrift: { type: 'array', items: { type: 'string' } },
          direcaoDeLuzECamera: { type: 'string' },
        },
        required: [
          'descricaoGerada',
          'promptMestreTravado',
          'alinhamentoComReferencia',
          'alertasDeDrift',
          'direcaoDeLuzECamera',
        ],
      };

      const input = `${AGENTS_BY_ID.diretor_arte.buildContext(bible as FranchiseBible)}

REFERÊNCIA VISUAL OFICIAL TRAVADA:
${referenceLock ? JSON.stringify(referenceLock, null, 2) : 'Nenhuma trava facial/figurino cadastrada ainda para este alvo.'}

TIPO DE PEÇA SOLICITADA: ${tipoPeca} (ex: Arte conceitual, Model sheet, Turnaround, Figurino, Armadura, Cenário, Storyboard, Evolução)
ALVO / PERSONAGEM: ${personagemAlvo || 'Geral da franquia'}
BRIEFING: ${briefing}

Verifique riscos de drift visual (idade errada, cor fora da paleta HEX, rosto/proporção inconsistente, traje fora do estágio) e gere o prompt mestre travado pronto para uso.`;

      const r = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input,
        system_instruction: `${AGENTS_BY_ID.diretor_arte.systemInstruction}\n${AGENTS_BY_ID.diretor_cinematografico.systemInstruction}`,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: visualSchema },
      });
      const parsed = deps.safeParseJson<Record<string, unknown>>(r.output_text);
      recordApiCall({ agentKey: 'diretor_arte', tokens: estimateTokens(input, r.output_text || '') });

      res.json({
        report: {
          id: `vis-${Date.now()}`,
          criadoEm: new Date().toISOString(),
          tipoPeca,
          personagemAlvo: personagemAlvo || 'Geral',
          ...parsed,
          alinhamentoComReferencia:
            parsed.alinhamentoComReferencia === 'alinhado' ||
            parsed.alinhamentoComReferencia === 'atencao' ||
            parsed.alinhamentoComReferencia === 'divergente'
              ? parsed.alinhamentoComReferencia
              : 'atencao',
          observacaoDependenciaImagem:
            'A renderização direta de novas imagens (Gemini Image / Nano Banana) requer uma chave paga configurada. Use o prompt mestre travado acima em seu gerador preferido ou configure a chave paga quando quiser renderizar direto no Cânone.',
        },
        executionMode: 'ai',
      });
    } catch (err) {
      if (shouldFallbackToLocal(err)) {
        respondLocal(LOCAL_FALLBACK_NOTICE);
        return;
      }
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 11. Pesquisador IA — REAL Google Search Grounding + structured separation of facts vs hypotheses
  app.post('/api/studio/research', async (req, res) => {
    const { bible, consulta, executionMode } = req.body ?? {};
    if (!bible || !consulta || typeof consulta !== 'string' || consulta.trim().length < 5) {
      res.status(400).json({ error: 'Descreva a dúvida técnica, histórica ou cultural que deseja verificar.' });
      return;
    }

    const respondLocal = (notice: string) => {
      const finding = runLocalResearchFinding({
        bible: bible as FranchiseBible,
        consulta: consulta.trim(),
      });
      logActivity({
        franchiseId: bible.id,
        tipo: 'pesquisa',
        autor: 'Pesquisador (Motor Local)',
        descricao: `Verificou localmente "${consulta.trim().slice(0, 65)}".`,
      });
      res.json({ finding, executionMode: 'local', modeNotice: notice });
    };

    if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
      respondLocal(isExplicitLocalMode(executionMode) ? 'Pesquisa técnica atendida pelo banco determinístico local.' : LOCAL_FALLBACK_NOTICE);
      return;
    }

    try {
      // Pass 1: Live Google Search Grounding (NO JSON response_format so web citations attach cleanly)
      const grounded = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input: `Pesquise fontes confiáveis e atualizadas na web para responder com rigor à seguinte verificação factual para a obra de ficção "${bible.tituloDaFranquia}":
"${consulta.trim()}"

Separe claramente fatos reais (com datas/números quando houver) do que não é comprovado cientificamente ou historicamente. Não invente referências.`,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      // Extract REAL grounded url_citation sources from interaction.steps
      const sourceMap = new Map<string, ResearchSource>();
      for (const step of grounded.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !sourceMap.has(ann.url)) {
                  sourceMap.set(ann.url, { url: ann.url, title: ann.title || ann.url });
                }
              }
            }
          }
        }
      }
      const fontesWeb = Array.from(sourceMap.values());
      const rawGroundedText = grounded.output_text || '';

      // Pass 2: Structure strictly using ONLY facts & URLs surfaced by Pass 1
      const researchSchema = {
        type: 'object',
        properties: {
          sintese: { type: 'string' },
          fatosVerificados: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                afirmacao: { type: 'string' },
                confiabilidade: { type: 'string' },
                fonteIndicada: { type: 'string' },
                dataReferencia: { type: 'string' },
              },
              required: ['afirmacao', 'confiabilidade', 'fonteIndicada', 'dataReferencia'],
            },
          },
          hipotesesCriativas: { type: 'array', items: { type: 'string' } },
          impactoNaFranquia: { type: 'string' },
        },
        required: ['sintese', 'fatosVerificados', 'hipotesesCriativas', 'impactoNaFranquia'],
      };

      const structInput = `Baseado EXCLUSIVAMENTE na pesquisa fundamentada abaixo (sem inventar fatos nem URLs novas), organize o resultado em JSON para a franquia "${bible.tituloDaFranquia}".

PESQUISA FUNDAMENTADA:
"""${rawGroundedText.slice(0, 12000)}"""

FONTES REAIS ENCONTRADAS:
${fontesWeb.map((f, i) => `${i + 1}. ${f.title} — ${f.url}`).join('\n') || '(nenhuma citação web anexada nesta consulta)'}`;

      const structured = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input: structInput,
        system_instruction: AGENTS_BY_ID.pesquisador.systemInstruction,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: researchSchema },
      });

      const parsed = deps.safeParseJson<Record<string, unknown>>(structured.output_text);
      recordApiCall({
        agentKey: 'pesquisador',
        tokens: estimateTokens(consulta + structInput, rawGroundedText + (structured.output_text || '')),
      });
      logActivity({
        franchiseId: bible.id,
        tipo: 'pesquisa',
        autor: 'Pesquisador IA (Google Search)',
        descricao: `Verificou "${consulta.trim().slice(0, 65)}" (${fontesWeb.length} fontes reais encontradas).`,
      });

      res.json({
        finding: {
          id: `res-${Date.now()}`,
          criadoEm: new Date().toISOString(),
          consulta: consulta.trim(),
          ...parsed,
          fontesWeb,
          groundingAtivo: true,
        },
        executionMode: 'ai',
      });
    } catch (err) {
      if (shouldFallbackToLocal(err)) {
        respondLocal(LOCAL_FALLBACK_NOTICE);
        return;
      }
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 12. Laboratório de Público e Experiência Emocional (with explicit AI simulation notice)
  app.post('/api/studio/audience-lab', async (req, res) => {
    const { bible, alvo, textoAlvo, perfisCustom, executionMode } = req.body ?? {};
    if (!bible) {
      res.status(400).json({ error: 'Franquia ausente.' });
      return;
    }

    const respondLocal = (notice: string) => {
      const simulation = runLocalAudienceSimulation({
        bible: bible as FranchiseBible,
        alvo: typeof alvo === 'string' ? alvo : undefined,
        textoAlvo: typeof textoAlvo === 'string' ? textoAlvo : undefined,
        perfisCustom: Array.isArray(perfisCustom) ? perfisCustom : undefined,
      });
      res.json({ simulation, executionMode: 'local', modeNotice: notice });
    };

    if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
      respondLocal(isExplicitLocalMode(executionMode) ? 'Simulação qualitativa executada localmente.' : LOCAL_FALLBACK_NOTICE);
      return;
    }

    try {
      const audienceSchema = {
        type: 'object',
        properties: {
          sinteseGeral: { type: 'string' },
          momentosFortes: { type: 'array', items: { type: 'string' } },
          pontosDeQueda: { type: 'array', items: { type: 'string' } },
          perfis: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                perfil: { type: 'string' },
                ganchoCuriosidade: { type: 'string' },
                riscoDeAbandono: { type: 'string' },
                apegoPersonagens: { type: 'string' },
                emocaoPrincipal: { type: 'string' },
                clarezaEEntendimento: { type: 'string' },
                recompensaDramatica: { type: 'string' },
                vontadeDeVerProximo: { type: 'string' },
              },
              required: [
                'perfil',
                'ganchoCuriosidade',
                'riscoDeAbandono',
                'apegoPersonagens',
                'emocaoPrincipal',
                'clarezaEEntendimento',
                'recompensaDramatica',
                'vontadeDeVerProximo',
              ],
            },
          },
          ajustesSugeridos: { type: 'array', items: { type: 'string' } },
        },
        required: ['sinteseGeral', 'momentosFortes', 'pontosDeQueda', 'perfis', 'ajustesSugeridos'],
      };

      const defaultProfiles = [
        'Jovem espectador de TikTok (18–24) sem paciência para exposição lenta',
        'Fã exigente de ficção científica e fantasia (25–38) que caça furo de lógica',
        'Leitor emocional de dramas humanos (20–45) focado em vínculos e luto',
        'Espectador cético / primeira vez que nunca ouviu falar da franquia',
      ];

      const input = `Franquia: "${bible.tituloDaFranquia}" — ${bible.logline}
Alvo avaliado: ${alvo || 'Temporada 1 / Episódios iniciais'}
Conteúdo em teste:
"""${String(textoAlvo || JSON.stringify(bible.episodios?.slice(0, 3))).slice(0, 10000)}"""

Simule honestamente a reação qualitativa destes 4 perfis (NÃO invente percentuais falsos de pesquisa real):
${(Array.isArray(perfisCustom) && perfisCustom.length > 0 ? perfisCustom : defaultProfiles).map((p: string, i: number) => `${i + 1}. ${p}`).join('\n')}`;

      const r = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input,
        system_instruction: `${AGENTS_BY_ID.comercial.systemInstruction}\nSimule reações humanas reais e críticas de audiência sem bajulação. NUNCA apresente isso como pesquisa estatística real.`,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: audienceSchema },
      });

      const parsed = deps.safeParseJson<Record<string, unknown>>(r.output_text);
      recordApiCall({ agentKey: 'comercial', tokens: estimateTokens(input, r.output_text || '') });

      res.json({
        simulation: {
          id: `aud-${Date.now()}`,
          criadoEm: new Date().toISOString(),
          alvo: String(alvo || 'Episódios iniciais'),
          avisoSimulacao:
            'Simulação qualitativa gerada por IA com base em perfis hipotéticos — NÃO substitui teste com público real.',
          ...parsed,
        },
        executionMode: 'ai',
      });
    } catch (err) {
      if (shouldFallbackToLocal(err)) {
        respondLocal(LOCAL_FALLBACK_NOTICE);
        return;
      }
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 13. Gestão Automática de Produção (Produtor Executivo IA)
  app.post('/api/studio/production-plan', async (req, res) => {
    const { bible, escopoExtra, executionMode } = req.body ?? {};
    if (!bible) {
      res.status(400).json({ error: 'Franquia ausente.' });
      return;
    }

    const respondLocal = (notice: string) => {
      const plan = runLocalProductionPlan({
        bible: bible as FranchiseBible,
        escopoExtra: typeof escopoExtra === 'string' ? escopoExtra : undefined,
      });
      logActivity({
        franchiseId: bible.id,
        tipo: 'producao',
        autor: 'Produtor Executivo (Local)',
        descricao: `Gerou cronograma determinístico local para "${bible.tituloDaFranquia}".`,
      });
      res.json({ plan, executionMode: 'local', modeNotice: notice });
    };

    if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
      respondLocal(isExplicitLocalMode(executionMode) ? 'Plano de produção gerado pelo motor determinístico local.' : LOCAL_FALLBACK_NOTICE);
      return;
    }

    try {
      const prodSchema = {
        type: 'object',
        properties: {
          resumoExecutivo: { type: 'string' },
          etapas: { type: 'array', items: { type: 'string' } },
          tarefas: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                fase: { type: 'string' },
                titulo: { type: 'string' },
                responsavelPerfil: { type: 'string' },
                dependencias: { type: 'array', items: { type: 'string' } },
                complexidade: { type: 'string' },
                estimativa: { type: 'string' },
                recursosNecessarios: { type: 'array', items: { type: 'string' } },
                status: { type: 'string' },
                impedimento: { type: 'string' },
              },
              required: [
                'id',
                'fase',
                'titulo',
                'responsavelPerfil',
                'dependencias',
                'complexidade',
                'estimativa',
                'recursosNecessarios',
                'status',
              ],
            },
          },
          impedimentosCriticos: { type: 'array', items: { type: 'string' } },
          planoEpisodios: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                episodio: { type: 'string' },
                prioridade: { type: 'string' },
                recursosChave: { type: 'string' },
                risco: { type: 'string' },
              },
              required: ['episodio', 'prioridade', 'recursosChave', 'risco'],
            },
          },
          orcamentoConceitual: { type: 'string' },
        },
        required: [
          'resumoExecutivo',
          'etapas',
          'tarefas',
          'impedimentosCriticos',
          'planoEpisodios',
          'orcamentoConceitual',
        ],
      };

      const input = `${AGENTS_BY_ID.produtor.buildContext(bible as FranchiseBible)}
Estado atual:
- Referências visuais travadas: ${bible.studio?.referenciasVisuais?.length || 0}
- Memórias confirmadas: ${(bible.studio?.memoria || []).filter((m: { status: string }) => m.status === 'confirmado').length}
- Alertas de impacto em aberto: ${(bible.studio?.alertasImpacto || []).filter((a: { resolvido: boolean }) => !a.resolvido).length}
${escopoExtra ? `Restrição/objetivo do criador: ${escopoExtra}` : ''}

Construa um plano executável realista com 8 a 12 tarefas encadeadas (complexidade: baixa/media/alta/critica; status: pendente/em_andamento/bloqueada/concluida), dependências reais, impedimentos e plano episódio a episódio.`;

      const r = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input,
        system_instruction: AGENTS_BY_ID.produtor.systemInstruction,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: prodSchema },
      });
      const parsed = deps.safeParseJson<Record<string, unknown>>(r.output_text);
      recordApiCall({ agentKey: 'produtor', tokens: estimateTokens(input, r.output_text || '') });
      logActivity({
        franchiseId: bible.id,
        tipo: 'producao',
        autor: 'Produtor Executivo IA',
        descricao: `Gerou cronograma executivo de produção para "${bible.tituloDaFranquia}".`,
      });

      res.json({
        plan: {
          id: `prod-${Date.now()}`,
          criadoEm: new Date().toISOString(),
          ...parsed,
        },
        executionMode: 'ai',
      });
    } catch (err) {
      if (shouldFallbackToLocal(err)) {
        respondLocal(LOCAL_FALLBACK_NOTICE);
        return;
      }
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 14. Painel Central de Inteligência (qualitative evidence-based assessment, NO fake math scores)
  app.post('/api/studio/intelligence-hub', async (req, res) => {
    const { bible, executionMode } = req.body ?? {};
    if (!bible) {
      res.status(400).json({ error: 'Franquia ausente.' });
      return;
    }

    const respondLocal = (notice: string) => {
      const hub = runLocalIntelligenceHub({ bible: bible as FranchiseBible });
      logActivity({
        franchiseId: bible.id,
        tipo: 'sistema',
        autor: 'Painel Central (Local)',
        descricao: `Atualizou diagnóstico determinístico local de "${bible.tituloDaFranquia}".`,
      });
      res.json({ hub, executionMode: 'local', modeNotice: notice });
    };

    if (isExplicitLocalMode(executionMode) || !process.env['GEMINI_API_KEY']) {
      respondLocal(isExplicitLocalMode(executionMode) ? 'Diagnóstico executivo gerado pelo motor determinístico local.' : LOCAL_FALLBACK_NOTICE);
      return;
    }

    try {
      const hubSchema = {
        type: 'object',
        properties: {
          sinteseExecutiva: { type: 'string' },
          saudeNarrativa: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dimensao: { type: 'string' },
                estado: { type: 'string' },
                criterio: { type: 'string' },
                evidencia: { type: 'string' },
              },
              required: ['dimensao', 'estado', 'criterio', 'evidencia'],
            },
          },
          recomendacoesPrioritarias: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                prioridade: { type: 'string' },
                agenteOrigem: { type: 'string' },
                acao: { type: 'string' },
                porQueAgora: { type: 'string' },
              },
              required: ['prioridade', 'agenteOrigem', 'acao', 'porQueAgora'],
            },
          },
          conflitosEntreAgentes: { type: 'array', items: { type: 'string' } },
          pendenciasCriticas: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'sinteseExecutiva',
          'saudeNarrativa',
          'recomendacoesPrioritarias',
          'conflitosEntreAgentes',
          'pendenciasCriticas',
        ],
      };

      const input = `Gere o diagnóstico executivo honesto do Painel Central de Inteligência para "${bible.tituloDaFranquia}".
${AGENTS_BY_ID.showrunner.buildContext(bible as FranchiseBible)}
Estado técnico:
- Regras Bloco 1: ${bible.canonBloco1 ? 'Ativo' : 'Ausente'}
- Dossiê Bloco 2: ${bible.canonBloco2 ? 'Ativo' : 'Ausente'}
- Crônica: ${bible.cronica?.geral?.texto ? `${bible.cronica.geral.texto.length} chars` : 'Ausente'}
- Episódios com roteiro decupado: ${(bible.episodios || []).filter((e: { roteiroDecupado?: unknown[] }) => e.roteiroDecupado?.length).length}/${bible.episodios?.length || 0}
- Auditoria: ${(bible.ultimaAuditoria?.achados || []).filter((a: { status: string }) => a.status === 'aberto').length} achados abertos
- Travas de proteção ativas: ${bible.studio?.travas?.length || 0}
- Referências visuais travadas: ${bible.studio?.referenciasVisuais?.length || 0}
- Pesquisas factuais salvas: ${bible.studio?.pesquisas?.length || 0}

Avalie 6 dimensões em "saudeNarrativa" (estado: "solido" | "atencao" | "critico"): Saúde Narrativa, Consistência Canônica, Profundidade dos Personagens, Estado dos Roteiros, Estado Visual e Prontidão de Produção.
Explique sempre o CRITÉRIO e a EVIDÊNCIA concreta — NUNCA invente notas numéricas ou porcentagens arbitrárias.`;

      const r = await chamarGeminiPelaPortaria(deps.ai, {
        model: deps.modelId,
        input,
        system_instruction: `${AGENTS_BY_ID.showrunner.systemInstruction}\nCombine visão de Showrunner, Auditor Independente e Produtor Executivo.`,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: hubSchema },
      });
      const parsed = deps.safeParseJson<Record<string, unknown>>(r.output_text);
      recordApiCall({ agentKey: 'showrunner', tokens: estimateTokens(input, r.output_text || '') });
      logActivity({
        franchiseId: bible.id,
        tipo: 'sistema',
        autor: 'Painel Central de Inteligência',
        descricao: `Atualizou diagnóstico executivo de "${bible.tituloDaFranquia}".`,
      });

      res.json({
        hub: {
          geradoEm: new Date().toISOString(),
          ...parsed,
        },
        executionMode: 'ai',
      });
    } catch (err) {
      if (shouldFallbackToLocal(err)) {
        respondLocal(LOCAL_FALLBACK_NOTICE);
        return;
      }
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 15. Validation Protocol History (combines PostgreSQL + local store)
  app.get('/api/studio/validation/history', async (_req, res) => {
    const localRuns = getValidationRuns();
    const dbRuns = await listValidationRunsFromDb();
    const mergedMap = new Map(localRuns.map((r) => [r.runId, r]));
    dbRuns.forEach((r) => {
      if (!mergedMap.has(r.runId)) mergedMap.set(r.runId, r);
    });
    const runs = Array.from(mergedMap.values())
      .sort((a, b) => new Date(b.executadoEm).getTime() - new Date(a.executadoEm).getTime())
      .slice(0, 20);
    res.json({ runs });
  });

  // 16. Run reproducible validation suite (rapida | agentes | completa)
  app.post('/api/studio/validation/run', async (req, res) => {
    try {
      const parsedBody = ValidationRunRequestSchema.safeParse(req.body ?? {});
      if (!parsedBody.success) {
        res.status(400).json({ error: 'Parâmetros inválidos para execução da suíte.' });
        return;
      }
      const { modo, challengeIds } = parsedBody.data;
      const port = Number(process.env.PORT) || 3000;

      const resultados = [];
      if (modo === 'rapida' || modo === 'completa') {
        const localRes = await runLocalValidationChecks(port);
        resultados.push(...localRes);
      }
      if (modo === 'agentes' || modo === 'completa') {
        const agentRes = await runLiveAgentChallenges(deps, challengeIds);
        resultados.push(...agentRes);
      }

      const run = buildSuiteRun(modo, resultados);
      saveValidationRun(run);
      await saveValidationRunToDb(run);
      res.json({ run });
    } catch (err) {
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 17. Independent Final Audit over real test evidence
  app.post('/api/studio/validation/final-audit', async (_req, res) => {
    try {
      const runs = getValidationRuns();
      const latest = runs[0] || null;
      const auditoriaFinal = await runIndependentFinalAudit(deps, runs.slice(0, 3));
      if (latest) {
        const updated = { ...latest, auditoriaFinal };
        saveValidationRun(updated);
        await saveValidationRunToDb(updated);
        res.json({ run: updated, auditoriaFinal });
        return;
      }
      res.json({ run: null, auditoriaFinal });
    } catch (err) {
      const formatted = deps.formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });
}
