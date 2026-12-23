import type { Express } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type {
  AgentId,
  DepartmentDiscipline,
  DesignResearchPacket,
  FranchiseBible,
  IncoherencePatchProposal,
  IncoherenceSweepReport,
  ResearchSource,
  TrailerProjectConfig,
  TrailerSceneClip,
  TrailerVisualPreset,
  VersionSnapshot,
} from '../src/types.ts';
import { optionalAuth, type AuthRequest } from '../src/middleware/auth.ts';
import { getUserByUid } from '../src/db/users.ts';
import { getAuthoritativeLockedPillars } from '../src/db/projectsRepo.ts';
import { getAuthoritativeGovernanceProtectedTargets } from '../src/db/governanceRepo.ts';
import { AGENTS_BY_ID } from './agentsRegistry.ts';
import { estimateTokens, logActivity, recordApiCall } from './studioStore.ts';
import { chamarGeminiPelaPortaria, criarClienteGemini } from './agentes/gemini.ts';
import {
  DEFAULT_AI_MODEL,
  isRateLimitOrQuotaError,
  LOCAL_FALLBACK_NOTICE,
  wrapUntrustedContent,
} from './providers/aiProvider.ts';
import {
  assembleLocalTrailer,
  buildLocalResearchToDesignPacket,
  runLocalIncoherenceSweep,
} from './services/localEngines.ts';
import { buildApiErrorBody, FranchiseBibleMinimalSchema } from './schemas/contracts.ts';
import { runCentralIntegridadeAudit } from '../src/utils/centralIntegridadeEngine.ts';
import { createInitialMasterCanonRegistry } from '../src/utils/centralIntegridadeSeed.ts';
import { ensureStudioState } from '../src/utils/studioVersioning.ts';
import { EP1_KLING_STORYBOARD } from '../src/data/ep1KlingStoryboard.ts';

const DEPT_AGENT_MAP: Record<Exclude<DepartmentDiscipline, 'incoerencia'>, AgentId> = {
  design: 'design_diretor',
  cabelo: 'dept_cabelo',
  trajes: 'dept_trajes',
  ambiente: 'dept_ambiente',
  personagens: 'psicologo',
  som: 'diretor_cinematografico',
  tecnologia: 'worldbuilding',
};

const ExecutionModeInputSchema = z.enum(['local', 'ia', 'ia_sob_demanda', 'hibrido']).optional();

const ResearchToDesignSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  departamento: z.enum(['design', 'cabelo', 'trajes', 'ambiente', 'personagens', 'som', 'tecnologia']),
  pedido: z.string().min(4).max(2000),
  mode: ExecutionModeInputSchema,
});

const IncoherenceSweepSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  focoExtra: z.string().max(1500).optional(),
  mode: ExecutionModeInputSchema,
});

const PatchProposalSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().min(1),
  categoria: z.enum([
    'cronologia',
    'poder_limite',
    'tecnologia_pulso',
    'personagem',
    'traje_cabelo_ambiente',
    'tom_pov',
  ]),
  gravidade: z.enum(['alta', 'media', 'baixa']),
  episodioOuAlvo: z.string().min(1),
  targetPath: z.object({
    tipo: z.enum([
      'episodio_campo',
      'episodio_cena_campo',
      'episodio_cena_dramatica',
      'mundo_campo',
      'personagem_campo',
      'traje_campo',
      'cronica_geral',
      'prompt_campo',
    ]),
    episodioNumero: z.number().int().positive().optional(),
    cenaIndice: z.number().int().nonnegative().optional(),
    campo: z.string().min(1),
    alvoNome: z.string().optional(),
  }),
  regraCanonicaViolada: z.string().min(1),
  evidenciaTextoAntes: z.string().min(1),
  textoCorrigidoProposto: z.string().min(1),
  impactoEmOutrasCenas: z.string().optional().default(''),
});

const ApplyPatchRequestSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  proposal: PatchProposalSchema,
  autor: z.string().max(120).optional(),
  executarSegundaChecagem: z.boolean().optional().default(false),
});

const ApplyPatchesBatchRequestSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  proposals: z.array(PatchProposalSchema).min(1).max(50),
  autor: z.string().max(120).optional(),
});

const TrailerAssembleRequestSchema = z.object({
  bible: FranchiseBibleMinimalSchema,
  focoTrailer: z.string().min(3).max(1200),
  duracaoAlvoSeg: z.number().min(20).max(90).optional().default(48),
  mode: ExecutionModeInputSchema,
});

function safeParseJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error('O modelo retornou uma resposta vazia.');
  }
  return JSON.parse(cleaned) as T;
}

function formatApiError(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string };
  const rawMessage = err?.message || 'Erro inesperado ao consultar o Gemini.';
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || err?.status === 403) {
    return {
      status: 403,
      message: 'A chave de API do Gemini não está configurada ou é inválida. Verifique em Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || err?.status === 429) {
    return {
      status: 429,
      message: 'Limite de requisições atingido temporariamente. Aguarde alguns instantes e tente novamente.',
    };
  }
  return {
    status: err?.status && err.status >= 400 && err.status < 600 ? err.status : 500,
    message: rawMessage,
  };
}

export function mapTargetTypeToPillar(
  tipo: IncoherencePatchProposal['targetPath']['tipo']
): 'episodios' | 'mundo' | 'personagens' | 'trajes' | 'prompts' | 'cronica' {
  if (
    tipo === 'episodio_campo' ||
    tipo === 'episodio_cena_campo' ||
    tipo === 'episodio_cena_dramatica'
  ) {
    return 'episodios';
  }
  if (tipo === 'personagem_campo') return 'personagens';
  if (tipo === 'traje_campo') return 'trajes';
  if (tipo === 'prompt_campo') return 'prompts';
  if (tipo === 'cronica_geral') return 'cronica';
  return 'mundo';
}

export function readTargetTextValue(
  bible: FranchiseBible,
  targetPath: IncoherencePatchProposal['targetPath']
): string | null {
  if (targetPath.tipo === 'episodio_campo') {
    const ep = (bible.episodios || []).find((e) => e.numero === targetPath.episodioNumero);
    if (!ep) return null;
    const val = (ep as unknown as Record<string, unknown>)[targetPath.campo];
    return typeof val === 'string' ? val : null;
  }
  if (targetPath.tipo === 'episodio_cena_campo') {
    const ep = (bible.episodios || []).find((e) => e.numero === targetPath.episodioNumero);
    if (!ep || !Array.isArray(ep.roteiroDecupado) || typeof targetPath.cenaIndice !== 'number') {
      return null;
    }
    const beat = ep.roteiroDecupado[targetPath.cenaIndice];
    if (!beat) return null;
    const val = (beat as unknown as Record<string, unknown>)[targetPath.campo];
    return typeof val === 'string' ? val : null;
  }
  if (targetPath.tipo === 'episodio_cena_dramatica') {
    const ep = (bible.episodios || []).find((e) => e.numero === targetPath.episodioNumero);
    if (!ep || !Array.isArray(ep.cenasDramaticas) || typeof targetPath.cenaIndice !== 'number') {
      return null;
    }
    const sc = ep.cenasDramaticas[targetPath.cenaIndice];
    if (!sc) return null;
    const val = (sc as unknown as Record<string, unknown>)[targetPath.campo];
    return typeof val === 'string' ? val : null;
  }
  if (targetPath.tipo === 'mundo_campo') {
    const val = (bible.mundo as unknown as Record<string, unknown>)[targetPath.campo];
    return typeof val === 'string' ? val : null;
  }
  if (targetPath.tipo === 'personagem_campo') {
    const targetName = (targetPath.alvoNome || '').toLowerCase().trim();
    const char = (bible.personagens || []).find((p) => p.nome.toLowerCase().includes(targetName));
    if (!char) return null;
    const val = (char as unknown as Record<string, unknown>)[targetPath.campo];
    return typeof val === 'string' ? val : null;
  }
  if (targetPath.tipo === 'traje_campo') {
    const val = (bible.trajes as unknown as Record<string, unknown>)[targetPath.campo];
    return typeof val === 'string' ? val : null;
  }
  if (targetPath.tipo === 'cronica_geral') {
    const val = (bible.cronica?.geral as unknown as Record<string, unknown> | undefined)?.[
      targetPath.campo
    ];
    return typeof val === 'string' ? val : null;
  }
  if (targetPath.tipo === 'prompt_campo') {
    const prompts = bible.prompts || [];
    const target =
      typeof targetPath.cenaIndice === 'number'
        ? prompts[targetPath.cenaIndice]
        : prompts.find((p) => p.id === targetPath.alvoNome);
    if (!target) return null;
    const val = (target as unknown as Record<string, unknown>)[targetPath.campo];
    return typeof val === 'string' ? val : null;
  }
  return null;
}

export function applySurgicalPatchToBible(params: {
  bible: FranchiseBible;
  proposal: IncoherencePatchProposal;
  autor: string;
}): { updatedBible: FranchiseBible; snapshot: VersionSnapshot } {
  const { bible, proposal, autor } = params;
  const cloned = structuredClone(bible);
  const { targetPath, evidenciaTextoAntes, textoCorrigidoProposto } = proposal;

  const currentText = readTargetTextValue(cloned, targetPath);
  if (currentText === null) {
    throw new Error(
      `Campo alvo não encontrado para aplicação cirúrgica (${targetPath.tipo}:${targetPath.campo}).`
    );
  }

  let newText: string;
  if (currentText.includes(evidenciaTextoAntes)) {
    newText = currentText.replace(evidenciaTextoAntes, textoCorrigidoProposto);
  } else {
    if (textoCorrigidoProposto.length < 15) {
      throw new Error(
        'O trecho literal a substituir não foi encontrado exatamente no texto atual.'
      );
    }
    newText = textoCorrigidoProposto;
  }

  if (targetPath.tipo === 'episodio_campo') {
    const ep = cloned.episodios.find((e) => e.numero === targetPath.episodioNumero);
    if (ep) {
      (ep as unknown as Record<string, unknown>)[targetPath.campo] = newText;
    }
  } else if (targetPath.tipo === 'episodio_cena_campo') {
    const ep = cloned.episodios.find((e) => e.numero === targetPath.episodioNumero);
    const beat = ep?.roteiroDecupado?.[targetPath.cenaIndice ?? -1];
    if (beat) {
      (beat as unknown as Record<string, unknown>)[targetPath.campo] = newText;
    }
  } else if (targetPath.tipo === 'episodio_cena_dramatica') {
    const ep = cloned.episodios.find((e) => e.numero === targetPath.episodioNumero);
    const sc = ep?.cenasDramaticas?.[targetPath.cenaIndice ?? -1];
    if (sc) {
      (sc as unknown as Record<string, unknown>)[targetPath.campo] = newText;
    }
  } else if (targetPath.tipo === 'mundo_campo') {
    (cloned.mundo as unknown as Record<string, unknown>)[targetPath.campo] = newText;
  } else if (targetPath.tipo === 'personagem_campo') {
    const targetName = (targetPath.alvoNome || '').toLowerCase().trim();
    const char = cloned.personagens.find((p) => p.nome.toLowerCase().includes(targetName));
    if (char) {
      (char as unknown as Record<string, unknown>)[targetPath.campo] = newText;
    }
  } else if (targetPath.tipo === 'traje_campo') {
    (cloned.trajes as unknown as Record<string, unknown>)[targetPath.campo] = newText;
  } else if (targetPath.tipo === 'cronica_geral' && cloned.cronica?.geral) {
    (cloned.cronica.geral as unknown as Record<string, unknown>)[targetPath.campo] = newText;
  } else if (targetPath.tipo === 'prompt_campo' && Array.isArray(cloned.prompts)) {
    const target =
      typeof targetPath.cenaIndice === 'number'
        ? cloned.prompts[targetPath.cenaIndice]
        : cloned.prompts.find((p) => p.id === targetPath.alvoNome);
    if (target) {
      (target as unknown as Record<string, unknown>)[targetPath.campo] = newText;
    }
  }

  const nowIso = new Date().toISOString();
  cloned.atualizadoEm = nowIso;
  const studio = ensureStudioState(cloned);

  const snapshot: VersionSnapshot = {
    id: `ver-inc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    criadoEm: nowIso,
    autor,
    agenteId: 'dept_incoerencia',
    alvo: proposal.episodioOuAlvo,
    alvoTipo: 'pilar',
    resumoMudanca: `[Blindagem] ${proposal.titulo}`,
    conteudoAnterior: currentText.slice(0, 1200),
    conteudoNovo: newText.slice(0, 1200),
    aprovacao: 'aprovada',
  };

  studio.versoes = [snapshot, ...(studio.versoes || [])].slice(0, 80);

  if (Array.isArray(studio.varredurasIncoerencia)) {
    studio.varredurasIncoerencia = studio.varredurasIncoerencia.map((sweep) => ({
      ...sweep,
      propostasCorrecao: (sweep.propostasCorrecao || []).map((p) =>
        p.id === proposal.id ? { ...p, aplicada: true, aplicadaEm: nowIso } : p
      ),
    }));
  }

  cloned.studio = studio;
  return { updatedBible: cloned, snapshot };
}

export function registerDepartmentRoutes(
  app: Express,
  deps?: { ai?: GoogleGenAI; modelId?: string }
): void {
  const aiClient =
    deps?.ai ??
    (process.env['GEMINI_API_KEY']
      ? criarClienteGemini(process.env['GEMINI_API_KEY'])
      : null);
  const modelId = deps?.modelId || DEFAULT_AI_MODEL;

  // 1. Chained Pipeline: Pesquisador IA (Google Search Grounding) -> Designer/Departamento IA -> Revisão Final
  app.post('/api/v1/departments/research-to-design', async (req, res) => {
    const parsed = ResearchToDesignSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_RESEARCH_DESIGN_PAYLOAD',
          message: 'Informe um departamento válido, a bíblia da franquia e um pedido descritivo.',
          details: { issues: parsed.error.issues.slice(0, 5) },
        })
      );
      return;
    }

    const bible = parsed.data.bible as unknown as FranchiseBible;
    const { departamento, pedido, mode } = parsed.data;

    if (mode === 'local' || !aiClient) {
      const packet = buildLocalResearchToDesignPacket({
        bible,
        departamento,
        pedido,
      });
      res.json({
        packet,
        executionMode: 'local',
        modeNotice:
          mode === 'local'
            ? 'Executado pelo motor determinístico local.'
            : LOCAL_FALLBACK_NOTICE,
      });
      return;
    }

    try {
      const specialistId = DEPT_AGENT_MAP[departamento];
      const specialist = AGENTS_BY_ID[specialistId] || AGENTS_BY_ID.design_diretor;
      const researcher = AGENTS_BY_ID.pesquisador;

      // PASS 1: Real Google Search Grounding (web research)
      const searchQueryInput = `Você é o Pesquisador Factual da franquia "${bible.tituloDaFranquia}".
Departamento solicitante: ${departamento.toUpperCase()} (${specialist.nome}).
Pedido de produção: "${pedido.trim()}"

Pesquise referências reais, legíveis e verificáveis na web (materiais têxteis, texturas capilares reais 1A-4C, costura histórica/sobrevivência, arquitetura de concreto/ferrugem, acústica real ou engenharia pós-apagão — conforme o pedido).
Separe rigorosamente o que é FATO REAL VERIFICADO do que seria sugestão estética. Nunca invente fontes ou links.`;

      const grounded = await chamarGeminiPelaPortaria(aiClient, {
        model: modelId,
        input: searchQueryInput,
        tools: [{ type: 'google_search' }],
        store: false,
      });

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
      const rawGrounded = grounded.output_text || '';
      recordApiCall({ agentKey: 'pesquisador', tokens: estimateTokens(searchQueryInput, rawGrounded) });

      // Structuring Pass 1 cleanly (no invented URLs)
      const pesquisaSchema = {
        type: 'object',
        properties: {
          temaPesquisa: { type: 'string' },
          sintese: { type: 'string' },
          fatosReais: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                fato: { type: 'string' },
                aplicacaoNaObra: { type: 'string' },
                fonte: { type: 'string' },
              },
              required: ['fato', 'aplicacaoNaObra', 'fonte'],
            },
          },
          coresReferenciasHex: { type: 'array', items: { type: 'string' } },
        },
        required: ['temaPesquisa', 'sintese', 'fatosReais', 'coresReferenciasHex'],
      };

      const structRes = await chamarGeminiPelaPortaria(aiClient, {
        model: modelId,
        input: `Organize EXCLUSIVAMENTE o conteúdo pesquisado abaixo em JSON para a equipe de ${departamento} da franquia "${bible.tituloDaFranquia}", sem inventar URLs nem fatos não contidos no texto:

PESQUISA BRUTA:
${wrapUntrustedContent('pesquisa_grounding', rawGrounded, 10000)}

FONTES ANEXADAS:
${fontesWeb.map((f, i) => `${i + 1}. ${f.title} — ${f.url}`).join('\n') || '(sem citações web anexadas)'}`,
        system_instruction: researcher.systemInstruction,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: pesquisaSchema },
      });
      const parsedResearch = safeParseJson<{
        temaPesquisa: string;
        sintese: string;
        fatosReais: Array<{ fato: string; aplicacaoNaObra: string; fonte: string }>;
        coresReferenciasHex: string[];
      }>(structRes.output_text);

      // PASS 2: Specialist reads verified research -> specifies design + revision + locked 2D prompt
      const designSchema = {
        type: 'object',
        properties: {
          decisaoEstetica: { type: 'string' },
          especificacaoDetalhada: { type: 'string' },
          coerenciaComPaletaECanone: { type: 'string' },
          alertasEvitados: { type: 'array', items: { type: 'string' } },
          aprovadoPorContinuidadeEDiversidade: { type: 'boolean' },
          conclusaoExecutiva: { type: 'string' },
          promptPronto2D: { type: 'string' },
        },
        required: [
          'decisaoEstetica',
          'especificacaoDetalhada',
          'coerenciaComPaletaECanone',
          'alertasEvitados',
          'aprovadoPorContinuidadeEDiversidade',
          'conclusaoExecutiva',
          'promptPronto2D',
        ],
      };

      const designInput = `${specialist.buildContext(bible, pedido)}

PACOTE DO PESQUISADOR IA (FONTES & FATOS VERIFICADOS — USE COMO BASE):
Tema: ${parsedResearch.temaPesquisa}
Síntese: ${parsedResearch.sintese}
Fatos reais:
${parsedResearch.fatosReais.map((f, i) => `${i + 1}. ${f.fato} -> Aplicação: ${f.aplicacaoNaObra} (Fonte: ${f.fonte})`).join('\n')}
HEX sugeridos pela pesquisa: ${(parsedResearch.coresReferenciasHex || []).join(', ')}

REGRAS CROMÁTICAS E VISUAIS DA OBRA:
- Paleta travada: Chumbo Fosco #1A2024, Musgo Úmido #2F4838, Terracota #B85D3B, Âmbar Fogueira #D49A45, Cinza Névoa #636A70, Porcelana Estéril #E6E9EC, Azul-Vidro #3A7CA5.
- Mídia oficial: animação 2D estilizada com traço nítido e textura tátil (estilo Arcane / Spider-Verse sem 3D genérico), ZERO tecnologia acesa pós-Pulso em humanos, ZERO luva sem dedos na Lina.

Leia a pesquisa acima, faça a revisão crítica do departamento de "${departamento}", conclua a especificação final em pt-BR e entregue "promptPronto2D" em inglês técnico pronto para Kling AI / gerador 2D.`;

      const designRes = await chamarGeminiPelaPortaria(aiClient, {
        model: modelId,
        input: designInput,
        system_instruction: `${specialist.systemInstruction}\nVocê agora executa revisão final integrada com Continuidade e Diversidade.`,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: designSchema },
      });

      const parsedDesign = safeParseJson<{
        decisaoEstetica: string;
        especificacaoDetalhada: string;
        coerenciaComPaletaECanone: string;
        alertasEvitados: string[];
        aprovadoPorContinuidadeEDiversidade: boolean;
        conclusaoExecutiva: string;
        promptPronto2D: string;
      }>(designRes.output_text);

      recordApiCall({
        agentKey: specialistId,
        tokens: estimateTokens(designInput, designRes.output_text || ''),
      });

      const packet: DesignResearchPacket = {
        id: `drp-${Date.now().toString(36)}`,
        criadoEm: new Date().toISOString(),
        departamento,
        pedido: pedido.trim(),
        temaPesquisa: parsedResearch.temaPesquisa || pedido.trim(),
        pesquisaVerificada: {
          sintese: parsedResearch.sintese || '',
          fatosReais: Array.isArray(parsedResearch.fatosReais) ? parsedResearch.fatosReais : [],
          coresReferenciasHex: Array.isArray(parsedResearch.coresReferenciasHex)
            ? parsedResearch.coresReferenciasHex
            : [],
          fontesWeb,
          groundingAtivo: fontesWeb.length > 0,
        },
        parecerDesign: {
          decisaoEstetica: parsedDesign.decisaoEstetica || '',
          especificacaoDetalhada: parsedDesign.especificacaoDetalhada || '',
          coerenciaComPaletaECanone: parsedDesign.coerenciaComPaletaECanone || '',
          alertasEvitados: Array.isArray(parsedDesign.alertasEvitados)
            ? parsedDesign.alertasEvitados
            : [],
        },
        revisaoFinal: {
          aprovadoPorContinuidadeEDiversidade: Boolean(parsedDesign.aprovadoPorContinuidadeEDiversidade),
          conclusaoExecutiva: parsedDesign.conclusaoExecutiva || '',
          promptPronto2D: parsedDesign.promptPronto2D || '',
        },
      };

      logActivity({
        franchiseId: bible.id,
        tipo: 'pesquisa',
        autor: `${researcher.nome} → ${specialist.nome}`,
        descricao: `Concluiu pesquisa + revisão de ${departamento}: ${packet.temaPesquisa}`,
      });

      res.json({ packet: { ...packet, executionMode: 'ai' }, executionMode: 'ai' });
    } catch (error) {
      if (isRateLimitOrQuotaError(error)) {
        const packet = buildLocalResearchToDesignPacket({
          bible,
          departamento,
          pedido,
        });
        packet.modeNotice = LOCAL_FALLBACK_NOTICE;
        res.json({
          packet,
          executionMode: 'local',
          modeNotice: LOCAL_FALLBACK_NOTICE,
        });
        return;
      }
      const formatted = formatApiError(error);
      res.status(formatted.status).json(
        buildApiErrorBody({
          code: 'RESEARCH_TO_DESIGN_ERROR',
          message: formatted.message,
        })
      );
    }
  });

  // 2. Departamento da Incoerência: Deterministic 12-module audit + Deep AI Whole-Script Reader & Auto-Fix Proposals
  app.post('/api/v1/departments/incoherence-sweep', async (req, res) => {
    const parsed = IncoherenceSweepSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_SWEEP_PAYLOAD',
          message: 'Envie uma bíblia válida para varredura completa do Departamento da Incoerência.',
        })
      );
      return;
    }

    try {
      const bible = parsed.data.bible as unknown as FranchiseBible;
      const focoExtra = (parsed.data.focoExtra || '').trim();
      const registroMestre =
        bible.studio?.centralIntegridade?.registroMestre || createInitialMasterCanonRegistry(bible);

      const auditDet = runCentralIntegridadeAudit({ bible, registroMestre });
      const deterministicAlerts = auditDet.problemasEncontrados.filter(
        (c) => c.gravidade === 'alta' || c.gravidade === 'media'
      );

      const { mode } = parsed.data;
      if (mode === 'local' || !aiClient) {
        const { report, auditDet: localAudit } = runLocalIncoherenceSweep({
          bible,
          focoExtra,
          executionMode: mode === 'local' ? 'local' : 'local_fallback',
          modeNotice:
            mode === 'local'
              ? 'Varredura executada pelo motor determinístico local.'
              : LOCAL_FALLBACK_NOTICE,
        });
        res.json({
          report,
          auditDet: localAudit,
          executionMode: 'local',
          modeNotice: report.modeNotice,
        });
        return;
      }

      const epDigest = (bible.episodios || []).map((ep) => ({
        numero: ep.numero,
        titulo: ep.titulo,
        duracaoEstimada: ep.duracaoEstimada,
        ganchoInicial: ep.ganchoInicial,
        conflitoCentral: ep.conflitoCentral,
        microVirada: ep.microVirada,
        cliffhangerFinal: ep.cliffhangerFinal,
        direcaoDeCamera: ep.direcaoDeCamera,
        cenasDecupadas: (ep.roteiroDecupado || []).map((b, idx) => ({
          cenaIndice: idx,
          tempo: b.tempo,
          acaoECor: b.acaoECor,
          falaOuNarracao: b.falaOuNarracao,
        })),
      }));

      const storyboardDigest =
        bible.id === 'franquia-a-ultima-tela'
          ? EP1_KLING_STORYBOARD.shots
              .map((s) => `${s.id} (${s.tempo}): ${s.acaoVisualPt} | Voz: ${s.narracao}`)
              .join('\n')
          : 'Projeto customizado sem storyboard Ep. 1 seed.';

      const sweepSchema = {
        type: 'object',
        properties: {
          statusGeral: { type: 'string' },
          diagnosticoCompleto: { type: 'string' },
          chatAgentesIncoerencia: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                agente: { type: 'string' },
                papel: { type: 'string' },
                veredito: { type: 'string' },
                pontosChecados: { type: 'string' },
              },
              required: ['agente', 'papel', 'veredito', 'pontosChecados'],
            },
          },
          propostasCorrecao: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                titulo: { type: 'string' },
                categoria: { type: 'string' },
                gravidade: { type: 'string' },
                episodioOuAlvo: { type: 'string' },
                targetPath: {
                  type: 'object',
                  properties: {
                    tipo: { type: 'string' },
                    episodioNumero: { type: 'integer' },
                    cenaIndice: { type: 'integer' },
                    campo: { type: 'string' },
                    alvoNome: { type: 'string' },
                  },
                  required: ['tipo', 'campo'],
                },
                regraCanonicaViolada: { type: 'string' },
                evidenciaTextoAntes: { type: 'string' },
                textoCorrigidoProposto: { type: 'string' },
                impactoEmOutrasCenas: { type: 'string' },
              },
              required: [
                'id',
                'titulo',
                'categoria',
                'gravidade',
                'episodioOuAlvo',
                'targetPath',
                'regraCanonicaViolada',
                'evidenciaTextoAntes',
                'textoCorrigidoProposto',
                'impactoEmOutrasCenas',
              ],
            },
          },
        },
        required: ['statusGeral', 'diagnosticoCompleto', 'chatAgentesIncoerencia', 'propostasCorrecao'],
      };

      const deptSpec = AGENTS_BY_ID.dept_incoerencia;
      const sweepInput = `${deptSpec.buildContext(bible, focoExtra)}

RESULTADO DETERMINÍSTICO DOS 12 MÓDULOS DE INTEGRIDADE (${auditDet.problemasEncontrados.length} achados totais):
${
  auditDet.problemasEncontrados.length > 0
    ? auditDet.problemasEncontrados
        .slice(0, 12)
        .map(
          (c) =>
            `- [${c.gravidade.toUpperCase()}] ${c.moduloId}: ${c.regraViolada} | Evidência: ${c.evidencia}`
        )
        .join('\n')
    : '- Zero violações determinísticas encontradas pelos 12 módulos.'
}

CONTEÚDO INTEGRAL DOS 6 EPISÓDIOS E CENAS:
${wrapUntrustedContent('episodios_completos', JSON.stringify(epDigest, null, 2), 26000)}

STORYBOARD EP. 01 TRAVADO (50 PLANOS KLING):
${wrapUntrustedContent('storyboard_ep1', storyboardDigest, 8000)}

MISSÃO CRÍTICA:
1. Leia TUDO do começo ao fim: Regras Bloco 1/2, Mundo, Personagens, Trajes, os 6 Episódios e o Storyboard Ep. 1.
2. NÃO INVENTE erros inexistentes! Se algo já foi corrigido e obedece às regras (ex.: pino da bicicleta há 5 anos na oficina do tio; Lina 350m / 1,2km Colosso; toque tátil de Maya em Rafael; luva inteira de couro na Lina; Clara -6 anos e Márcia no mesmo corredor; fecho em modo manual), reconheça que está coerente.
3. No array "chatAgentesIncoerencia", traga o debate real entre 4 vozes:
   - "Departamento da Incoerência"
   - "Supervisor de Continuidade & Regras"
   - "Diretor de Ação & Física Pós-Pulso"
   - "Auditor Independente de Cânone"
   Cada um citando detalhes literais que leu no roteiro.
4. No array "propostasCorrecao", liste APENAS contradições reais ou fragilidades textuais que ainda existam no JSON acima. Para cada proposta:
   - "targetPath.tipo" deve ser um de: "episodio_campo", "episodio_cena_campo", "mundo_campo", "personagem_campo", "traje_campo".
   - "evidenciaTextoAntes" deve ser uma SUBSTRING LITERAL EXATA existente dentro do campo-alvo no JSON fornecido!
   - "textoCorrigidoProposto" deve ser a substituição cirúrgica daquela substring mantendo voz dramática pt-BR e 100% de respeito ao Cânone.
   - Se não houver nenhuma incoerência real, retorne "propostasCorrecao": [] e "statusGeral": "BLINDADO_100".`;

      const aiRes = await chamarGeminiPelaPortaria(aiClient, {
        model: modelId,
        input: sweepInput,
        system_instruction: deptSpec.systemInstruction,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: sweepSchema },
      });

      const parsedAi = safeParseJson<{
        statusGeral: string;
        diagnosticoCompleto: string;
        chatAgentesIncoerencia: IncoherenceSweepReport['chatAgentesIncoerencia'];
        propostasCorrecao: IncoherencePatchProposal[];
      }>(aiRes.output_text);

      recordApiCall({
        agentKey: 'dept_incoerencia',
        tokens: estimateTokens(sweepInput, aiRes.output_text || ''),
      });

      // Server-side reality check: filter proposals so only genuinely patchable targets survive
      const verifiedProposals: IncoherencePatchProposal[] = [];
      for (const prop of parsedAi.propostasCorrecao || []) {
        if (!prop?.targetPath?.tipo || !prop?.targetPath?.campo || !prop.evidenciaTextoAntes) continue;
        const actualFieldValue = readTargetTextValue(bible, prop.targetPath);
        if (actualFieldValue === null) continue;
        if (!actualFieldValue.includes(prop.evidenciaTextoAntes)) continue;
        if (prop.evidenciaTextoAntes === prop.textoCorrigidoProposto) continue;

        verifiedProposals.push({
          ...prop,
          id: prop.id || `inc-${Date.now().toString(36)}-${verifiedProposals.length + 1}`,
          aplicada: false,
        });
      }

      const highDetCount = deterministicAlerts.filter((d) => d.gravidade === 'alta').length;
      const statusGeral: IncoherenceSweepReport['statusGeral'] =
        highDetCount > 0
          ? 'CRITICO_BLOQUEADO'
          : verifiedProposals.length > 0 || deterministicAlerts.length > 0
            ? 'PENDENCIAS_CORRIGIVEIS'
            : 'BLINDADO_100';

      const report: IncoherenceSweepReport = {
        id: `sweep-${Date.now().toString(36)}`,
        executadoEm: new Date().toISOString(),
        modeloUsado: modelId,
        varreduraDeterministicaAchados: auditDet.problemasEncontrados.length,
        statusGeral,
        diagnosticoCompleto: parsedAi.diagnosticoCompleto || '',
        chatAgentesIncoerencia: Array.isArray(parsedAi.chatAgentesIncoerencia)
          ? parsedAi.chatAgentesIncoerencia
          : [],
        propostasCorrecao: verifiedProposals,
      };

      logActivity({
        franchiseId: bible.id,
        tipo: 'auditoria',
        autor: 'Departamento da Incoerência',
        descricao: `Varredura completa: ${auditDet.problemasEncontrados.length} alertas determinísticos e ${verifiedProposals.length} correções cirúrgicas verificadas.`,
      });

      res.json({ report: { ...report, executionMode: 'ai' }, auditDet, executionMode: 'ai' });
    } catch (error) {
      if (isRateLimitOrQuotaError(error)) {
        const bible = parsed.data.bible as unknown as FranchiseBible;
        const { report, auditDet } = runLocalIncoherenceSweep({
          bible,
          focoExtra: parsed.data.focoExtra,
          executionMode: 'local_fallback',
          modeNotice: LOCAL_FALLBACK_NOTICE,
        });
        res.json({
          report,
          auditDet,
          executionMode: 'local',
          modeNotice: LOCAL_FALLBACK_NOTICE,
        });
        return;
      }
      const formatted = formatApiError(error);
      res.status(formatted.status).json(
        buildApiErrorBody({
          code: 'INCOHERENCE_SWEEP_ERROR',
          message: formatted.message,
        })
      );
    }
  });

  // 3. Apply a verified incoherence patch surgically (enforces HTTP 423 locks & re-runs audit)
  app.post('/api/v1/departments/apply-patch', optionalAuth, async (req: AuthRequest, res) => {
    const parsed = ApplyPatchRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_PATCH_PAYLOAD',
          message: 'Proposta de correção cirúrgica inválida.',
          details: { issues: parsed.error.issues.slice(0, 5) },
        })
      );
      return;
    }

    try {
      const bible = parsed.data.bible as unknown as FranchiseBible;
      const proposal = parsed.data.proposal as IncoherencePatchProposal;
      const pillar = mapTargetTypeToPillar(proposal.targetPath.tipo);

      const ownerUser = req.user ? await getUserByUid(req.user.uid) : null;
      const clientLocks = Array.isArray(bible.studio?.travas) ? bible.studio.travas.map(String) : [];

      const authLocks = await getAuthoritativeLockedPillars({
        projectId: bible.id,
        ownerUserId: ownerUser?.id,
        clientFallbackLocks: clientLocks,
      });
      const govProtected = await getAuthoritativeGovernanceProtectedTargets({
        projectId: bible.id,
        ownerUserId: ownerUser?.id,
      });

      const govPillarState = govProtected.protectedTargets[`pilar:${pillar}`];
      const epNum = proposal.targetPath.episodioNumero;
      const govEpState =
        typeof epNum === 'number' ? govProtected.protectedTargets[`episodio:${epNum}`] : undefined;

      if (
        authLocks.locks.includes(pillar) ||
        govPillarState === 'APROVADO' ||
        govPillarState === 'EM_REVISAO' ||
        govEpState === 'APROVADO' ||
        govEpState === 'EM_REVISAO'
      ) {
        res.status(423).json(
          buildApiErrorBody({
            code: 'LOCKED_PILLAR_OR_GOVERNANCE',
            message:
              govPillarState || govEpState
                ? `Bloqueio de governança: "${proposal.episodioOuAlvo}" está em ${govEpState || govPillarState}. Destrave ou crie proposta derivada antes de aplicar correção automática.`
                : `O capítulo "${pillar}" está travado no servidor. Destrave em Memória & Versões antes de aplicar esta correção.`,
          })
        );
        return;
      }

      const autor = (parsed.data.autor || 'Depto. da Incoerência (Correção Cirúrgica)').trim();
      const { updatedBible, snapshot } = applySurgicalPatchToBible({
        bible,
        proposal,
        autor,
      });

      const registroMestre =
        updatedBible.studio?.centralIntegridade?.registroMestre ||
        createInitialMasterCanonRegistry(updatedBible);
      const auditAfter = runCentralIntegridadeAudit({
        bible: updatedBible,
        registroMestre,
      });

      let secondPass: { aprovado: boolean; parecer: string } | null = null;
      let executionMode: 'ai' | 'local' = 'local';
      let modeNotice: string | undefined;
      if (parsed.data.executarSegundaChecagem && aiClient) {
        const auditor = AGENTS_BY_ID.auditor_independente;
        const verifySchema = {
          type: 'object',
          properties: {
            aprovado: { type: 'boolean' },
            parecer: { type: 'string' },
          },
          required: ['aprovado', 'parecer'],
        };
        const highAfter = auditAfter.problemasEncontrados.filter((p) => p.gravidade === 'alta').length;
        const scoreAfter = Math.max(0, 100 - highAfter * 20 - auditAfter.problemasEncontrados.length * 5);
        const checkInput = `Verifique se a correção cirúrgica aplicada pelo Departamento da Incoerência criou alguma nova regressão de cânone.
TÍTULO: ${proposal.titulo}
REGRA PROTEGIDA: ${proposal.regraCanonicaViolada}
ANTES: "${proposal.evidenciaTextoAntes}"
DEPOIS: "${proposal.textoCorrigidoProposto}"
ACHADOS DETERMINÍSTICOS APÓS PATCH: ${auditAfter.problemasEncontrados.length} (Score: ${scoreAfter}/100)`;

        try {
          const vRes = await chamarGeminiPelaPortaria(aiClient, {
            model: modelId,
            input: checkInput,
            system_instruction: auditor.systemInstruction,
            store: false,
            response_format: { type: 'text', mime_type: 'application/json', schema: verifySchema },
          });
          secondPass = safeParseJson<{ aprovado: boolean; parecer: string }>(vRes.output_text);
          executionMode = 'ai';
        } catch (vErr) {
          if (isRateLimitOrQuotaError(vErr)) {
            executionMode = 'local';
            modeNotice = LOCAL_FALLBACK_NOTICE;
            secondPass = {
              aprovado: highAfter === 0,
              parecer: `2ª checagem local determinística: ${auditAfter.problemasEncontrados.length} achado(s) (${highAfter} alto(s)) após patch.`,
            };
          } else {
            throw vErr;
          }
        }
      }

      logActivity({
        franchiseId: updatedBible.id,
        tipo: 'versao',
        autor,
        descricao: `Aplicou correção cirúrgica em ${proposal.episodioOuAlvo}: ${proposal.titulo}`,
      });

      res.json({
        bible: updatedBible,
        auditAfter,
        snapshot,
        secondPass,
        executionMode,
        ...(modeNotice ? { modeNotice } : {}),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Falha ao aplicar correção.';
      const status = msg.includes('não encontrado') ? 404 : 400;
      res.status(status).json(
        buildApiErrorBody({
          code: 'PATCH_APPLY_ERROR',
          message: msg,
        })
      );
    }
  });

  // 3b. Batch apply surgical patches (reuses applySurgicalPatchToBible + authoritative locks)
  app.post('/api/v1/departments/apply-patches-batch', optionalAuth, async (req: AuthRequest, res) => {
    const parsed = ApplyPatchesBatchRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_PATCH_BATCH_PAYLOAD',
          message: 'Envie uma bíblia válida e um array "proposals" não vazio.',
          details: { issues: parsed.error.issues.slice(0, 8) },
        })
      );
      return;
    }

    const baseBible = parsed.data.bible as unknown as FranchiseBible;
    const autor = (parsed.data.autor || 'Depto. da Incoerência (Lote Cirúrgico)').trim();
    const ownerUser = req.user ? await getUserByUid(req.user.uid) : null;
    const clientLocks = Array.isArray(baseBible.studio?.travas)
      ? baseBible.studio.travas.map(String)
      : [];

    const authLocks = await getAuthoritativeLockedPillars({
      projectId: baseBible.id,
      ownerUserId: ownerUser?.id,
      clientFallbackLocks: clientLocks,
    });
    const govProtected = await getAuthoritativeGovernanceProtectedTargets({
      projectId: baseBible.id,
      ownerUserId: ownerUser?.id,
    });

    let workingBible = structuredClone(baseBible);
    const results: Array<{
      id: string;
      titulo: string;
      status: 'applied' | 'skipped_locked' | 'error';
      executionMode: 'local';
      snapshot?: VersionSnapshot;
      error?: string;
    }> = [];

    for (const rawProposal of parsed.data.proposals) {
      const proposal = rawProposal as IncoherencePatchProposal;
      const pillar = mapTargetTypeToPillar(proposal.targetPath.tipo);
      const govPillarState = govProtected.protectedTargets[`pilar:${pillar}`];
      const epNum = proposal.targetPath.episodioNumero;
      const govEpState =
        typeof epNum === 'number' ? govProtected.protectedTargets[`episodio:${epNum}`] : undefined;

      if (
        authLocks.locks.includes(pillar) ||
        govPillarState === 'APROVADO' ||
        govPillarState === 'EM_REVISAO' ||
        govEpState === 'APROVADO' ||
        govEpState === 'EM_REVISAO'
      ) {
        results.push({
          id: proposal.id,
          titulo: proposal.titulo,
          status: 'skipped_locked',
          executionMode: 'local',
          error: govPillarState || govEpState
            ? `Bloqueado por governança (${govEpState || govPillarState}).`
            : `Capítulo "${pillar}" travado em server-locks.`,
        });
        continue;
      }

      // Per-item rollback: only commit workingBible if applySurgicalPatchToBible succeeds
      const rollbackCopy = structuredClone(workingBible);
      try {
        const applied = applySurgicalPatchToBible({
          bible: rollbackCopy,
          proposal,
          autor,
        });
        workingBible = applied.updatedBible;
        results.push({
          id: proposal.id,
          titulo: proposal.titulo,
          status: 'applied',
          executionMode: 'local',
          snapshot: applied.snapshot,
        });
      } catch (itemErr) {
        results.push({
          id: proposal.id,
          titulo: proposal.titulo,
          status: 'error',
          executionMode: 'local',
          error: itemErr instanceof Error ? itemErr.message : 'Falha ao aplicar patch.',
        });
      }
    }

    const appliedCount = results.filter((r) => r.status === 'applied').length;
    const lockedCount = results.filter((r) => r.status === 'skipped_locked').length;
    const errorCount = results.filter((r) => r.status === 'error').length;

    const registroMestre =
      workingBible.studio?.centralIntegridade?.registroMestre ||
      createInitialMasterCanonRegistry(workingBible);
    const auditAfter = runCentralIntegridadeAudit({
      bible: workingBible,
      registroMestre,
    });

    if (appliedCount > 0) {
      logActivity({
        franchiseId: workingBible.id,
        tipo: 'versao',
        autor,
        descricao: `Lote aplicado: ${appliedCount} aplicado(s), ${lockedCount} travado(s), ${errorCount} erro(s).`,
      });
    }

    res.json({
      bible: workingBible,
      auditAfter,
      executionMode: 'local',
      lockSource: authLocks.source,
      summary: {
        total: results.length,
        applied: appliedCount,
        skippedLocked: lockedCount,
        errors: errorCount,
      },
      results,
    });
  });

  // 4. Trailer 9:16 AI Assembler
  app.post('/api/v1/departments/trailer-assemble', async (req, res) => {
    const parsed = TrailerAssembleRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_TRAILER_PAYLOAD',
          message: 'Informe a bíblia e o foco dramático do trailer.',
        })
      );
      return;
    }

    const bible = parsed.data.bible as unknown as FranchiseBible;
    const { focoTrailer, duracaoAlvoSeg, mode } = parsed.data;

    if (mode === 'local' || !aiClient) {
      const trailerProjeto = assembleLocalTrailer({
        bible,
        focoTrailer,
        duracaoAlvoSeg,
      });
      res.json({
        trailerProjeto,
        executionMode: 'local',
        modeNotice:
          mode === 'local'
            ? 'Trailer montado pelo motor determinístico local.'
            : LOCAL_FALLBACK_NOTICE,
      });
      return;
    }

    try {

      const trailerSchema = {
        type: 'object',
        properties: {
          titulo: { type: 'string' },
          clips: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                titulo: { type: 'string' },
                ato: { type: 'string' },
                duracaoSeg: { type: 'number' },
                narracao: { type: 'string' },
                legendaCurta: { type: 'string' },
                palavraDestaque: { type: 'string' },
                visualPreset: { type: 'string' },
                somCamada: { type: 'string' },
                cameraMovimento: { type: 'string' },
                promptKeyframe2D: { type: 'string' },
              },
              required: [
                'titulo',
                'ato',
                'duracaoSeg',
                'narracao',
                'legendaCurta',
                'palavraDestaque',
                'visualPreset',
                'somCamada',
                'cameraMovimento',
                'promptKeyframe2D',
              ],
            },
          },
        },
        required: ['titulo', 'clips'],
      };

      const validPresets: TrailerVisualPreset[] = [
        'glitch_cell_1pct',
        'blackout_skyline',
        'moss_bridge_dawn',
        'campfire_circle',
        'subway_lead_case',
        'nanomesh_awaken',
        'four_seconds_late',
        'porcelain_tower_ring',
        'split_amber_blue',
        'colosso_silhouette',
      ];

      const dirInput = `${AGENTS_BY_ID.diretor_cinematografico.buildContext(bible, focoTrailer)}

Monte um TRAILER OFICIAL 9:16 VERTICAL de aproximadamente ${duracaoAlvoSeg} segundos com 8 a 10 planos sincronizados (áudio, legenda centralizada e movimento de câmera).
FOCO SOLICITADO PELO CRIADOR: "${focoTrailer}"

REGRAS ESTRITAS:
- Use APENAS estes valores em "visualPreset": ${validPresets.join(', ')}.
- Use APENAS estes valores em "somCamada": silencio_1s, fogueira_violao, subgrave_torre, estalo_metal_trama, toque_notificacao_400.
- Use APENAS estes valores em "cameraMovimento": push_in, pan_vertical, split_screen, shake_impact, slow_zoom_out.
- Em "legendaCurta", use no máximo 4 palavras em CAIXA ALTA envolvendo a palavra em destaque entre colchetes, ex.: O ÚLTIMO [1%].
- Nunca quebre o cânone: 4 módulos na caixa de chumbo, Téo 4s atrasado, sem telas ligadas nos humanos pós-Pulso, luva direita inteira na Lina, Colosso de 9m / 24T.`;

      const aiRes = await chamarGeminiPelaPortaria(aiClient, {
        model: modelId,
        input: dirInput,
        system_instruction: `${AGENTS_BY_ID.diretor_cinematografico.systemInstruction}\n${AGENTS_BY_ID.roteirista.systemInstruction}`,
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: trailerSchema },
      });

      const parsedTrailer = safeParseJson<{
        titulo: string;
        clips: Array<Omit<TrailerSceneClip, 'id' | 'ordem' | 'paletaDominanteHex'>>;
      }>(aiRes.output_text);

      recordApiCall({
        agentKey: 'diretor_cinematografico',
        tokens: estimateTokens(dirInput, aiRes.output_text || ''),
      });

      const presetPaletteMap: Record<TrailerVisualPreset, string[]> = {
        glitch_cell_1pct: ['#1A2024', '#3A7CA5'],
        blackout_skyline: ['#1A2024', '#0E0E10'],
        moss_bridge_dawn: ['#2F4838', '#636A70', '#1A2024'],
        campfire_circle: ['#D49A45', '#B85D3B', '#2F4838'],
        subway_lead_case: ['#1A2024', '#D49A45'],
        nanomesh_awaken: ['#B85D3B', '#D49A45', '#2F4838'],
        four_seconds_late: ['#636A70', '#1A2024'],
        porcelain_tower_ring: ['#E6E9EC', '#3A7CA5', '#1A2024'],
        split_amber_blue: ['#D49A45', '#3A7CA5'],
        colosso_silhouette: ['#D49A45', '#3A7CA5', '#1A2024'],
      };

      const clips: TrailerSceneClip[] = (parsedTrailer.clips || []).slice(0, 12).map((c, idx) => {
        const preset = validPresets.includes(c.visualPreset)
          ? c.visualPreset
          : validPresets[idx % validPresets.length];

        let assetImageUrl: string | undefined;
        if (preset === 'moss_bridge_dawn' && bible.imagemCapa) assetImageUrl = bible.imagemCapa;
        if (preset === 'nanomesh_awaken' && bible.imagemTraje) assetImageUrl = bible.imagemTraje;
        if (preset === 'porcelain_tower_ring' && bible.imagemVilao) assetImageUrl = bible.imagemVilao;

        const validSounds = new Set([
          'silencio_1s',
          'fogueira_violao',
          'subgrave_torre',
          'estalo_metal_trama',
          'toque_notificacao_400',
        ]);
        const validMoves = new Set([
          'push_in',
          'pan_vertical',
          'split_screen',
          'shake_impact',
          'slow_zoom_out',
        ]);

        return {
          id: `tr-ai-${idx + 1}`,
          ordem: idx + 1,
          titulo: c.titulo || `Cena ${idx + 1}`,
          ato: c.ato || 'Bloco do Trailer',
          duracaoSeg: Math.min(8, Math.max(2.5, Number(c.duracaoSeg) || 4)),
          narracao: c.narracao || '',
          legendaCurta: c.legendaCurta || '',
          palavraDestaque: c.palavraDestaque || '',
          visualPreset: preset,
          ...(assetImageUrl ? { assetImageUrl } : {}),
          paletaDominanteHex: presetPaletteMap[preset],
          somCamada: validSounds.has(c.somCamada) ? c.somCamada : 'fogueira_violao',
          cameraMovimento: validMoves.has(c.cameraMovimento) ? c.cameraMovimento : 'push_in',
          promptKeyframe2D: c.promptKeyframe2D || '',
        };
      });

      const trailerProjeto: TrailerProjectConfig = {
        id: `trailer-${Date.now().toString(36)}`,
        titulo: parsedTrailer.titulo || `Trailer 9:16 — ${focoTrailer.slice(0, 48)}`,
        formato: '9:16 Vertical (1080x1920)',
        atualizadoEm: new Date().toISOString(),
        clips,
      };

      res.json({ trailerProjeto, executionMode: 'ai' });
    } catch (error) {
      if (isRateLimitOrQuotaError(error)) {
        const trailerProjeto = assembleLocalTrailer({
          bible,
          focoTrailer,
          duracaoAlvoSeg,
        });
        res.json({
          trailerProjeto,
          executionMode: 'local',
          modeNotice: LOCAL_FALLBACK_NOTICE,
        });
        return;
      }
      const formatted = formatApiError(error);
      res.status(formatted.status).json(
        buildApiErrorBody({
          code: 'TRAILER_ASSEMBLE_ERROR',
          message: formatted.message,
        })
      );
    }
  });
}
