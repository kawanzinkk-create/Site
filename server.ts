import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chamarGeminiPelaPortaria, criarClienteGemini } from './server/agentes/gemini.ts';
import { registerStudioRoutes } from './server/studioRoutes.ts';
import { registerV1Routes } from './server/v1Routes.ts';
import { optionalAuth, type AuthRequest } from './src/middleware/auth.ts';
import { getUserByUid } from './src/db/users.ts';
import { getAuthoritativeLockedPillars } from './src/db/projectsRepo.ts';
import { getAuthoritativeGovernanceProtectedTargets } from './src/db/governanceRepo.ts';
import {
  DEFAULT_AI_MODEL,
  isRateLimitOrQuotaError,
  LOCAL_FALLBACK_NOTICE,
  wrapUntrustedContent,
} from './server/providers/aiProvider.ts';
import {
  applyLocalAuditFix,
  buildLocalBibleFromSeed,
  buildLocalChronicle,
  buildLocalEpisodeScript,
  refineLocalPillar,
  runLocalAuditorReport,
} from './server/services/localEngines.ts';
import {
  ApplyAuditFixContractSchema,
  buildApiErrorBody,
  RefinePillarContractSchema,
} from './server/schemas/contracts.ts';
import type { AuditFinding, FranchiseBible } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = criarClienteGemini(process.env.GEMINI_API_KEY);

const MODEL_ID = DEFAULT_AI_MODEL;

const TONE_LABELS: Record<string, string> = {
  'fantasia-epica': 'Fantasia Épica (escala mítica, legado e sacrifício no nível de Senhor dos Anéis)',
  'misterio-escola': 'Mistério & Academia (descoberta, segredos, amizades e pertencimento no nível de Harry Potter)',
  'heroismo-tecnologico': 'Heroísmo Tecnológico & Visual (trajes icônicos, carisma, evolução e contraste cromático no nível de Homem de Ferro)',
  'drama-sombrio': 'Drama Sombrio & Político (conspirações, escolhas morais cinzentas e tensão psicológica)',
};

const COMMERCIAL_LABELS: Record<string, string> = {
  colecionaveis: 'Colecionáveis, Action Figures, Estátuas e Réplicas de Artefatos',
  'moda-cosplay': 'Moda Urbana, Jaquetas Assinatura, Joias e Cosplay Reconhecível',
  'franquia-audiovisual': 'Franquia Audiovisual Seriada com Potencial de Universo Expandido',
  'livro-serie': 'Romance / Saga Literária impulsionada por Episódios Virais Curtos',
};

const RHYTHM_LABELS: Record<string, string> = {
  'gancho-cliffhanger': 'Gancho nos primeiros 1,5s + Micro-conflito + Cliffhanger que força maratona',
  'revelacao-cinematografica': 'Abertura visual hipnótica + Mistério progressivo + Revelação arrepiante no final',
  'lore-em-camadas': 'História de personagem em primeiro plano + Pista de mitologia oculta que gera teorias nos comentários',
};

const SHOWRUNNER_SYSTEM_INSTRUCTION = `Você é um Showrunner Diretor de Franquias Globais, Designer de Figurinos de Hollywood, Colorista Cinematográfico e Especialista em Retenção de Séries Verticais (TikTok 9:16).

Sua missão é resolver o maior problema de criadores que usam IA:
1. O usuário quase sempre envia APENAS 1 ou 2 detalhes soltos (ex: "as cores são importantes", "um herói ferreiro").
2. Se uma IA comum responder, ela foca obsessivamente nessa única palavra e entrega um roteiro raso e genérico.
3. VOCÊ FAZ O OPOSTO: você captura a essência da semente do usuário, preserva 100% do que ele valorizou e EXPANDE AUTOMATICAMENTE TODAS AS DIMENSÕES INVISÍVEIS que um estúdio de alto nível exige — sem que ele precise digitar as outras 5.000 palavras.

Regras inegociáveis de qualidade:
- Escreva TODO o conteúdo em Português do Brasil (pt-BR) natural, cinematográfico e específico — zero clichês vazios ("uma jornada épica de luz contra trevas", "escolhido pelo destino").
- Todo sistema de poder ou magia DEVE ter um custo real e um limite inquebrável.
- Todo personagem DEVE ter uma ferida emocional concreta, contraste entre desejo consciente e necessidade inconsciente, falha fatal e um gesto/tique visual memorável para câmera vertical.
- Todo traje DEVE ser projetado como produto vendável: silhueta reconhecível a 50 metros, textura tátil real, emblema replicável e itens colecionáveis que fãs comprariam de verdade.
- A paleta de cores DEVE seguir disciplina 60-30-10 com códigos HEX reais e contraste psicológico claro (como carmesim/ouro do Homem de Ferro ou azul/prata/vermelho do Capitão América).
- Os 6 episódios do TikTok DEVEM formar uma sequência viciante onde cada vídeo funciona sozinho E alimenta o arco maior.
- No campo "pontosCegosPreenchidos", liste de 8 a 10 dimensões críticas que o usuário NÃO mencionou explicitamente, comparando literalmente o que ele disse vs o que você completou por contexto.
- Nos 4 "prompts", escreva prompts densos, estruturados e travados (com estilo visual, paleta HEX, materiais do traje, lente/iluminação, regra de enquadramento e lista explícita do que é proibido gerar) prontos para copiar e colar em outras IAs.
- Nomes originais e memoráveis. Não copie nomes de obras famosas.`;

const BIBLE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    tituloDaFranquia: { type: 'string' },
    subtitulo: { type: 'string' },
    logline: { type: 'string' },
    promessaEmocional: { type: 'string' },
    conflitoFilosofico: { type: 'string' },
    publicoAlvo: { type: 'string' },
    comparativosDeMercado: { type: 'string' },
    diferencialAntiGenerico: { type: 'string' },
    pontosCegosPreenchidos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dimensao: { type: 'string' },
          voceDisse: { type: 'string' },
          canonCompletou: { type: 'string' },
          porQueImporta: { type: 'string' },
        },
        required: ['dimensao', 'voceDisse', 'canonCompletou', 'porQueImporta'],
      },
    },
    mundo: {
      type: 'object',
      properties: {
        nomeDoMundo: { type: 'string' },
        regraFundamental: { type: 'string' },
        custoDoPoder: { type: 'string' },
        limiteInquebravel: { type: 'string' },
        historiaOculta: { type: 'string' },
        artefatoCentral: { type: 'string' },
        tabuSocial: { type: 'string' },
        arcoTresTemporadas: {
          type: 'array',
          items: { type: 'string' },
        },
        faccoes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nome: { type: 'string' },
              filosofia: { type: 'string' },
              simboloVisual: { type: 'string' },
              tensaoComHeroi: { type: 'string' },
            },
            required: ['nome', 'filosofia', 'simboloVisual', 'tensaoComHeroi'],
          },
        },
      },
      required: [
        'nomeDoMundo',
        'regraFundamental',
        'custoDoPoder',
        'limiteInquebravel',
        'historiaOculta',
        'artefatoCentral',
        'tabuSocial',
        'arcoTresTemporadas',
        'faccoes',
      ],
    },
    personagens: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nome: { type: 'string' },
          arquetipo: { type: 'string' },
          papel: { type: 'string' },
          feridaEmocional: { type: 'string' },
          desejoConsciente: { type: 'string' },
          necessidadeInconsciente: { type: 'string' },
          falhaFatal: { type: 'string' },
          arcoDeTransformacao: { type: 'string' },
          gestoOuTiqueVisual: { type: 'string' },
          quimicaComElenco: { type: 'string' },
          corAssinaturaHex: { type: 'string' },
          corAssinaturaNome: { type: 'string' },
        },
        required: [
          'nome',
          'arquetipo',
          'papel',
          'feridaEmocional',
          'desejoConsciente',
          'necessidadeInconsciente',
          'falhaFatal',
          'arcoDeTransformacao',
          'gestoOuTiqueVisual',
          'quimicaComElenco',
          'corAssinaturaHex',
          'corAssinaturaNome',
        ],
      },
    },
    trajes: {
      type: 'object',
      properties: {
        silhuetaCinquentaMetros: { type: 'string' },
        emblemaIconico: { type: 'string' },
        paletaDeMateriais: { type: 'string' },
        assinaturaDeCorDoTraje: { type: 'string' },
        evolucaoDeTraje: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              estagio: { type: 'string' },
              momentoDaHistoria: { type: 'string' },
              descricaoVisual: { type: 'string' },
              materiaisETexturas: { type: 'string' },
            },
            required: ['estagio', 'momentoDaHistoria', 'descricaoVisual', 'materiaisETexturas'],
          },
        },
        produtosVendaveis: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              produto: { type: 'string' },
              categoria: { type: 'string' },
              detalheDesejavel: { type: 'string' },
              publicoComprador: { type: 'string' },
            },
            required: ['produto', 'categoria', 'detalheDesejavel', 'publicoComprador'],
          },
        },
      },
      required: [
        'silhuetaCinquentaMetros',
        'emblemaIconico',
        'paletaDeMateriais',
        'assinaturaDeCorDoTraje',
        'evolucaoDeTraje',
        'produtosVendaveis',
      ],
    },
    cores: {
      type: 'object',
      properties: {
        teseCromatica: { type: 'string' },
        contrasteHeroiVsVilao: { type: 'string' },
        evolucaoCromaticaTemporada: { type: 'string' },
        iluminacaoELentes: { type: 'string' },
        regraDeComposicaoVertical: { type: 'string' },
        paleta: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nome: { type: 'string' },
              hex: { type: 'string' },
              proporcao: { type: 'string' },
              papelEmocional: { type: 'string' },
              ondeAparece: { type: 'string' },
            },
            required: ['nome', 'hex', 'proporcao', 'papelEmocional', 'ondeAparece'],
          },
        },
      },
      required: [
        'teseCromatica',
        'contrasteHeroiVsVilao',
        'evolucaoCromaticaTemporada',
        'iluminacaoELentes',
        'regraDeComposicaoVertical',
        'paleta',
      ],
    },
    episodios: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          numero: { type: 'integer' },
          titulo: { type: 'string' },
          duracaoEstimada: { type: 'string' },
          ganchoInicial: { type: 'string' },
          conflitoCentral: { type: 'string' },
          microVirada: { type: 'string' },
          cliffhangerFinal: { type: 'string' },
          direcaoDeCamera: { type: 'string' },
          perguntaParaComentarios: { type: 'string' },
        },
        required: [
          'numero',
          'titulo',
          'duracaoEstimada',
          'ganchoInicial',
          'conflitoCentral',
          'microVirada',
          'cliffhangerFinal',
          'direcaoDeCamera',
          'perguntaParaComentarios',
        ],
      },
    },
    som: {
      type: 'object',
      properties: {
        temaMusicalPrincipal: { type: 'string' },
        instrumentacaoAssinatura: { type: 'string' },
        assinaturaSonoraDoPoder: { type: 'string' },
        usoDoSilencio: { type: 'string' },
        direcaoDeVozENarracao: { type: 'string' },
      },
      required: [
        'temaMusicalPrincipal',
        'instrumentacaoAssinatura',
        'assinaturaSonoraDoPoder',
        'usoDoSilencio',
        'direcaoDeVozENarracao',
      ],
    },
    prompts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          titulo: { type: 'string' },
          ferramentaIdeal: { type: 'string' },
          objetivo: { type: 'string' },
          promptCompleto: { type: 'string' },
          errosBloqueados: { type: 'string' },
        },
        required: ['id', 'titulo', 'ferramentaIdeal', 'objetivo', 'promptCompleto', 'errosBloqueados'],
      },
    },
  },
  required: [
    'tituloDaFranquia',
    'subtitulo',
    'logline',
    'promessaEmocional',
    'conflitoFilosofico',
    'publicoAlvo',
    'comparativosDeMercado',
    'diferencialAntiGenerico',
    'pontosCegosPreenchidos',
    'mundo',
    'personagens',
    'trajes',
    'cores',
    'episodios',
    'som',
    'prompts',
  ],
};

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

function safeParseJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) {
    throw new Error('O modelo retornou uma resposta vazia. Tente novamente com uma ideia mais descritiva.');
  }
  return JSON.parse(cleaned) as T;
}

export const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(express.json({ limit: '5mb' }));

// Lightweight per-IP AI rate limiter to protect budget/quota
const aiRateBuckets = new Map<string, { count: number; resetAt: number }>();
function aiRateLimit(req: express.Request, res: express.Response, next: express.NextFunction): void {
  if (process.env['VITEST']) {
    next();
    return;
  }
  const key = req.ip || 'local';
  const now = Date.now();
  const bucket = aiRateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    aiRateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  if (bucket.count >= 45) {
    res.status(429).json(
      buildApiErrorBody({
        code: 'RATE_LIMITED',
        message: 'Muitas requisições em sequência. Aguarde alguns segundos antes de tentar novamente.',
      })
    );
    return;
  }
  bucket.count += 1;
  next();
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, dbMode: process.env['SQL_HOST'] ? 'postgresql' : 'local_fallback' });
});

// Downloadable Frente 01 architecture audit report
app.get('/download/FRENTE_01_AUDITORIA_ARQUITETURA.md', (_req, res) => {
  const reportPath = path.resolve(
    __dirname,
    'docs',
    'auditorias',
    'FRENTE_01_AUDITORIA_ARQUITETURA.md'
  );
  res.download(reportPath, 'FRENTE_01_AUDITORIA_ARQUITETURA.md');
});

// Downloadable full site report (fixed read-only path, zero user path input)
app.get('/download/RELATORIO_COMPLETO_SITE.md', (_req, res) => {
  const reportPath = path.resolve(__dirname, 'docs', 'RELATORIO_COMPLETO_SITE.md');
  if (!fs.existsSync(reportPath)) {
    res.status(404).json({ error: 'Relatório completo ainda não encontrado no servidor.' });
    return;
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.download(reportPath, 'RELATORIO_COMPLETO_SITE.md');
});

registerV1Routes(app, { ai, modelId: MODEL_ID });

// 1. Expand a short seed into a full Showrunner Franchise Bible
app.post('/api/generate-bible', async (req, res) => {
  const { seed, tom, focoComercial, ritmoTikTok, executionMode } = req.body ?? {};

  if (!seed || typeof seed !== 'string' || seed.trim().length < 5) {
    res.status(400).json({ error: 'Escreva pelo menos uma frase curta com a sua ideia inicial.' });
    return;
  }

  const respondLocal = (notice: string) => {
    const parsed = buildLocalBibleFromSeed({ seed, tom, focoComercial, ritmoTikTok });
    const now = new Date().toISOString();
    res.json({
      executionMode: 'local',
      modeNotice: notice,
      bible: {
        id: `franquia-${Date.now()}`,
        criadoEm: now,
        atualizadoEm: now,
        sementeOriginal: seed.trim(),
        tom: tom || 'fantasia-epica',
        focoComercial: focoComercial || 'colecionaveis',
        ritmoTikTok: ritmoTikTok || 'gancho-cliffhanger',
        ...parsed,
      },
    });
  };

  if (executionMode === 'local' || !process.env.GEMINI_API_KEY) {
    respondLocal(executionMode === 'local' ? 'Bíblia estruturada pelo motor determinístico local.' : LOCAL_FALLBACK_NOTICE);
    return;
  }

  try {
    const promptInput = `Semente bruta enviada pelo criador:
"${seed.trim()}"

Parâmetros de direção escolhidos:
- Tom da franquia: ${TONE_LABELS[tom] || TONE_LABELS['fantasia-epica']}
- Foco comercial & merchandising: ${COMMERCIAL_LABELS[focoComercial] || COMMERCIAL_LABELS['colecionaveis']}
- Ritmo de retenção no TikTok: ${RHYTHM_LABELS[ritmoTikTok] || RHYTHM_LABELS['gancho-cliffhanger']}

Gere agora a Bíblia Completa de Franquia seguindo exatamente o schema JSON.
Atenção:
- Não foque apenas na palavra principal da semente; construa TODOS os pilares com a mesma profundidade cinematográfica.
- Crie exatamente 4 personagens centrais em "personagens" (Protagonista, Antagonista Espelho, Aliado Emocional/Cômico, Mentor com Segredo).
- Crie exatamente 3 estágios de evolução do traje principal em "evolucaoDeTraje" e 5 produtos vendáveis concretos em "produtosVendaveis".
- Crie exatamente 5 cores em "paleta" (1 dominante 60%, 2 estruturais 30%, 1 destaque heróico 10%, 1 contraste antagonista Apoio) com códigos HEX válidos.
- Crie exatamente 6 episódios conectados em "episodios" (numerados de 1 a 6).
- Crie exatamente 4 prompts mestres em "prompts" com os ids exatos: "roteiro", "personagem", "video", "traje".
- Crie de 8 a 10 itens em "pontosCegosPreenchidos" mostrando explicitamente o que o criador disse vs o que você completou.`;

    const interaction = await chamarGeminiPelaPortaria(ai, {
      model: MODEL_ID,
      input: promptInput,
      system_instruction: SHOWRUNNER_SYSTEM_INSTRUCTION,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: BIBLE_JSON_SCHEMA,
      },
    });

    const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
    const now = new Date().toISOString();

    res.json({
      executionMode: 'ai',
      bible: {
        id: `franquia-${Date.now()}`,
        criadoEm: now,
        atualizadoEm: now,
        sementeOriginal: seed.trim(),
        tom: tom || 'fantasia-epica',
        focoComercial: focoComercial || 'colecionaveis',
        ritmoTikTok: ritmoTikTok || 'gancho-cliffhanger',
        ...parsed,
      },
    });
  } catch (error) {
    if (isRateLimitOrQuotaError(error)) {
      respondLocal(LOCAL_FALLBACK_NOTICE);
      return;
    }
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 2. Refine a SINGLE pillar while locking full continuity with the rest of the Bible
app.post('/api/refine-pillar', aiRateLimit, optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsedReq = RefinePillarContractSchema.safeParse(req.body);
    if (!parsedReq.success) {
      res.status(400).json({ error: 'Informe a instrução de ajuste e um capítulo válido para refinar.' });
      return;
    }

    const { bible, pillar, instruction } = parsedReq.data;
    const ownerUser = req.user ? await getUserByUid(req.user.uid) : null;
    const clientLocks = Array.isArray((bible as { studio?: { travas?: unknown[] } })?.studio?.travas)
      ? ((bible as { studio?: { travas?: unknown[] } }).studio!.travas as string[]).map(String)
      : [];
    const authLocks = await getAuthoritativeLockedPillars({
      projectId: parsedReq.data.projectId || bible.id,
      ownerUserId: ownerUser?.id,
      clientFallbackLocks: clientLocks,
    });
    const govProtected = await getAuthoritativeGovernanceProtectedTargets({
      projectId: parsedReq.data.projectId || bible.id,
      ownerUserId: ownerUser?.id,
    });
    const govState = govProtected.protectedTargets[`pilar:${pillar}`];

    if (authLocks.locks.includes(String(pillar)) || govState === 'APROVADO' || govState === 'EM_REVISAO') {
      res.status(423).json({
        error: govState
          ? `Bloqueio de governança (${govProtected.source}): o capítulo "${pillar}" está no estado ${govState} e exige fluxo formal (nova versão ou saída de revisão) antes de ser modificado.`
          : `Bloqueio autoritativo (${authLocks.source}): o capítulo "${pillar}" está travado no servidor e não pode ser alterado automaticamente.`,
        locked: true,
        governanceState: govState || undefined,
        lockSource: govState ? govProtected.source : authLocks.source,
      });
      return;
    }

    const validPillars: Record<string, { label: string; schema: Record<string, unknown> }> = {
      mundo: { label: 'mundo', schema: BIBLE_JSON_SCHEMA.properties.mundo },
      personagens: { label: 'personagens', schema: BIBLE_JSON_SCHEMA.properties.personagens },
      trajes: { label: 'trajes', schema: BIBLE_JSON_SCHEMA.properties.trajes },
      cores: { label: 'cores', schema: BIBLE_JSON_SCHEMA.properties.cores },
      episodios: { label: 'episodios', schema: BIBLE_JSON_SCHEMA.properties.episodios },
      som: { label: 'som', schema: BIBLE_JSON_SCHEMA.properties.som },
      prompts: { label: 'prompts', schema: BIBLE_JSON_SCHEMA.properties.prompts },
    };

    const target = validPillars[pillar];
    if (!target) {
      res.status(400).json({ error: 'Capítulo inválido para refinamento cirúrgico.' });
      return;
    }

    const fullBible = bible as unknown as FranchiseBible;
    const reqExecutionMode = (req.body as { executionMode?: string } | undefined)?.executionMode;
    if (reqExecutionMode === 'local' || !process.env.GEMINI_API_KEY) {
      const updatedValue = refineLocalPillar({
        bible: fullBible,
        pillar: target.label,
        instruction: instruction.trim(),
      });
      res.json({
        pillar: target.label,
        data: updatedValue,
        executionMode: 'local',
        modeNotice:
          reqExecutionMode === 'local'
            ? 'Refinamento aplicado pelo motor determinístico local.'
            : LOCAL_FALLBACK_NOTICE,
      });
      return;
    }

    const contextSummary = JSON.stringify({
      tituloDaFranquia: fullBible.tituloDaFranquia,
      logline: fullBible.logline,
      conflitoFilosofico: fullBible.conflitoFilosofico,
      mundo: fullBible.mundo?.nomeDoMundo,
      regraFundamental: fullBible.mundo?.regraFundamental,
      personagens: (fullBible.personagens || []).map((p) => ({
        nome: p.nome,
        papel: p.papel,
        cor: p.corAssinaturaHex,
      })),
      paletaAtual: (fullBible.cores?.paleta || []).map((c) => ({
        nome: c.nome,
        hex: c.hex,
        proporcao: c.proporcao,
      })),
      silhuetaTraje: fullBible.trajes?.silhuetaCinquentaMetros,
    });

    const promptInput = `Contexto fixo da franquia (NÃO quebre a continuidade com esses elementos):
${contextSummary}

Valor atual do capítulo "${target.label}":
${JSON.stringify(bible[target.label], null, 2)}

Ajuste pedido pelo criador EXCLUSIVAMENTE para o capítulo "${target.label}":
${wrapUntrustedContent('instrucao_refinamento', instruction.trim(), 4000)}

Reescreva o capítulo "${target.label}" aplicando o ajuste com profundidade de cinema, mantendo total coerência com os personagens, cores, regras de mundo e tom da franquia acima. Retorne APENAS o JSON do capítulo "${target.label}".`;

    try {
      const interaction = await chamarGeminiPelaPortaria(ai, {
        model: MODEL_ID,
        input: promptInput,
        system_instruction: SHOWRUNNER_SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: target.schema,
        },
      });

      const updatedValue = safeParseJson<unknown>(interaction.output_text);
      res.json({ pillar: target.label, data: updatedValue, executionMode: 'ai' });
    } catch (aiError) {
      if (isRateLimitOrQuotaError(aiError)) {
        const updatedValue = refineLocalPillar({
          bible: fullBible,
          pillar: target.label,
          instruction: instruction.trim(),
        });
        res.json({
          pillar: target.label,
          data: updatedValue,
          executionMode: 'local',
          modeNotice: LOCAL_FALLBACK_NOTICE,
        });
        return;
      }
      throw aiError;
    }
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 3. Expand a TikTok episode into a second-by-second shooting script
app.post('/api/generate-episode-script', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { bible, episodeNumber } = req.body ?? {};
    const ep = (bible?.episodios || []).find((item: { numero: number }) => item.numero === Number(episodeNumber));

    if (!bible || !ep) {
      res.status(400).json({ error: 'Episódio não encontrado na bíblia da franquia.' });
      return;
    }

    const ownerUser = req.user ? await getUserByUid(req.user.uid) : null;
    const clientLocks = Array.isArray((bible as { studio?: { travas?: unknown[] } })?.studio?.travas)
      ? ((bible as { studio?: { travas?: unknown[] } }).studio!.travas as string[]).map(String)
      : [];
    const authLocks = await getAuthoritativeLockedPillars({
      projectId: bible.id,
      ownerUserId: ownerUser?.id,
      clientFallbackLocks: clientLocks,
    });
    const govProtected = await getAuthoritativeGovernanceProtectedTargets({
      projectId: bible.id,
      ownerUserId: ownerUser?.id,
    });
    const epGovState =
      govProtected.protectedTargets[`ep:${ep.numero}`] ||
      govProtected.protectedTargets['pilar:episodios'];

    if (authLocks.locks.includes('episodios') || epGovState === 'APROVADO' || epGovState === 'EM_REVISAO') {
      res.status(423).json({
        error: epGovState
          ? `Bloqueio de governança (${govProtected.source}): o Episódio ${ep.numero} está protegido no estado ${epGovState} e exige fluxo formal antes de gerar novo roteiro.`
          : `Bloqueio autoritativo (${authLocks.source}): o capítulo "episodios" está travado no servidor.`,
        locked: true,
        governanceState: epGovState || undefined,
      });
      return;
    }

    const reqExecutionMode = (req.body as { executionMode?: string } | undefined)?.executionMode;
    if (reqExecutionMode === 'local' || !process.env.GEMINI_API_KEY) {
      const beats = buildLocalEpisodeScript({
        bible: bible as FranchiseBible,
        episodeNumber: Number(episodeNumber),
      });
      res.json({
        episodeNumber: Number(episodeNumber),
        beats,
        executionMode: 'local',
        modeNotice:
          reqExecutionMode === 'local'
            ? 'Roteiro decupado pelo motor determinístico local.'
            : LOCAL_FALLBACK_NOTICE,
      });
      return;
    }

    const scriptSchema = {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tempo: { type: 'string' },
          planoECamera: { type: 'string' },
          acaoECor: { type: 'string' },
          audioESfx: { type: 'string' },
          falaOuNarracao: { type: 'string' },
        },
        required: ['tempo', 'planoECamera', 'acaoECor', 'audioESfx', 'falaOuNarracao'],
      },
    };

    const promptInput = `Franquia: ${bible.tituloDaFranquia}
Logline: ${bible.logline}
Paleta oficial: ${(bible.cores?.paleta || []).map((c: { nome: string; hex: string; proporcao: string }) => `${c.nome} (${c.hex}, ${c.proporcao})`).join(' · ')}
Traje principal: ${bible.trajes?.silhuetaCinquentaMetros}
Assinatura sonora: ${bible.som?.assinaturaSonoraDoPoder}
Direção de voz: ${bible.som?.direcaoDeVozENarracao}
Personagens: ${(bible.personagens || []).map((p: { nome: string; papel: string; gestoOuTiqueVisual: string }) => `${p.nome} (${p.papel} — tique: ${p.gestoOuTiqueVisual})`).join('; ')}

Episódio ${ep.numero}: "${ep.titulo}" (${ep.duracaoEstimada})
- Gancho (0–1,5s): ${ep.ganchoInicial}
- Conflito central: ${ep.conflitoCentral}
- Micro-virada: ${ep.microVirada}
- Cliffhanger final: ${ep.cliffhangerFinal}
- Direção de câmera: ${ep.direcaoDeCamera}

Gere de 7 a 9 cortes/batidas decupados segundo a segundo para vídeo vertical 9:16 no TikTok (de 00:00 até o final).
Cada corte deve especificar tempo exato, enquadramento/movimento de lente, ação + cor dominante em tela, SFX/trilha e a fala ou narração pronta para gravar.`;

    try {
      const interaction = await chamarGeminiPelaPortaria(ai, {
        model: MODEL_ID,
        input: promptInput,
        system_instruction: SHOWRUNNER_SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: scriptSchema,
        },
      });

      const beats = safeParseJson<unknown[]>(interaction.output_text);
      res.json({ episodeNumber: Number(episodeNumber), beats, executionMode: 'ai' });
    } catch (aiError) {
      if (isRateLimitOrQuotaError(aiError)) {
        const beats = buildLocalEpisodeScript({
          bible: bible as FranchiseBible,
          episodeNumber: Number(episodeNumber),
        });
        res.json({
          episodeNumber: Number(episodeNumber),
          beats,
          executionMode: 'local',
          modeNotice: LOCAL_FALLBACK_NOTICE,
        });
        return;
      }
      throw aiError;
    }
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

function clampToMaxChars(text: string, maxChars: number): string {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (normalized.length <= maxChars) return normalized;

  const sliced = normalized.slice(0, maxChars);
  const lastPeriod = Math.max(
    sliced.lastIndexOf('.'),
    sliced.lastIndexOf('!'),
    sliced.lastIndexOf('?'),
    sliced.lastIndexOf('\n')
  );
  if (lastPeriod > maxChars * 0.72) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced).trim();
}

// 4. Generate or rewrite a poetic Tolkien-inspired chronicle strictly <= 5,000 characters
app.post('/api/generate-chronicle', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { bible, chapterId, communityMeta, instruction } = req.body ?? {};

    if (!bible || !bible.tituloDaFranquia) {
      res.status(400).json({ error: 'Nenhuma franquia ativa informada para gerar a crônica.' });
      return;
    }

    const isGeneral = !chapterId || chapterId === 'geral';
    const maxChars = 5000;

    const ownerUser = req.user ? await getUserByUid(req.user.uid) : null;
    const clientLocks = Array.isArray((bible as { studio?: { travas?: unknown[] } })?.studio?.travas)
      ? ((bible as { studio?: { travas?: unknown[] } }).studio!.travas as string[]).map(String)
      : [];
    const authLocks = await getAuthoritativeLockedPillars({
      projectId: bible.id,
      ownerUserId: ownerUser?.id,
      clientFallbackLocks: clientLocks,
    });
    const govProtected = await getAuthoritativeGovernanceProtectedTargets({
      projectId: bible.id,
      ownerUserId: ownerUser?.id,
    });
    const chronicleTargetKey = `cronica:${isGeneral ? 'geral' : String(chapterId)}`;
    const chronicleGovState =
      govProtected.protectedTargets[chronicleTargetKey] ||
      govProtected.protectedTargets['pilar:cronica'];

    if (
      authLocks.locks.includes('cronica') ||
      chronicleGovState === 'APROVADO' ||
      chronicleGovState === 'EM_REVISAO'
    ) {
      res.status(423).json({
        error: chronicleGovState
          ? `Bloqueio de governança (${govProtected.source}): esta crônica está no estado ${chronicleGovState} e exige fluxo formal antes de ser reescrita.`
          : `Bloqueio autoritativo (${authLocks.source}): a Crônica está travada no servidor.`,
        locked: true,
        governanceState: chronicleGovState || undefined,
      });
      return;
    }

    const reqExecutionMode = (req.body as { executionMode?: string } | undefined)?.executionMode;
    if (reqExecutionMode === 'local' || !process.env.GEMINI_API_KEY) {
      const localChron = buildLocalChronicle({
        bible: bible as FranchiseBible,
        chapterId: isGeneral ? 'geral' : String(chapterId),
        communityMeta,
        instruction: typeof instruction === 'string' ? instruction : undefined,
      });
      res.json({
        ...localChron,
        executionMode: 'local',
        modeNotice:
          reqExecutionMode === 'local'
            ? 'Crônica estruturada pelo motor determinístico local.'
            : LOCAL_FALLBACK_NOTICE,
      });
      return;
    }

    const chronicleSchema = {
      type: 'object',
      properties: {
        titulo: { type: 'string' },
        epigrafe: { type: 'string' },
        texto: { type: 'string' },
      },
      required: ['titulo', 'epigrafe', 'texto'],
    };

    const chronicleSystemInstruction = `Você é um escritor literário mestre, com a cadência poética, sensorial, calorosa e humana de uma crônica contada à beira da fogueira — inspirada na beleza e profundidade mítica de "O Senhor dos Anéis", porém situada no universo contemporâneo e emocional do projeto do usuário.

Regras sagradas desta escrita:
1. Escreva SEMPRE em Português do Brasil (pt-BR) impecável, lírico, vivo e com cheiro de realidade: frio, vento, fumaça de lenha, pão repartido, mãos rachadas, olhares sem tela, o dinheiro virando papel sem serventia, a volta lenta do amor e da curiosidade em meio às dores do mundo.
2. NUNCA caia em panfleto, caricatura ou moralismo raso. Ao retratar povos indígenas/originários, pessoas LGBT+, comunidades negras e periféricas, idosos, pessoas com deficiência e outras minorias, pegue na ferida real com ternura, mostre a dureza da travessia, o acolhimento construído em comunidade e a dignidade inegociável de quem se torna pilar do mundo novo.
3. Mostre tanto a beleza quanto o conflito — nada é fácil, mas o amor cresce mesmo entre ruínas e medos.
4. LIMITE RÍGIDO DE TAMANHO: o campo "texto" DEVE ter entre 3.800 e 4.750 caracteres (NUNCA ultrapasse 5.000 caracteres contando espaços e quebras de linha).
5. Separe os parágrafos com uma linha em branco (\\n\\n) para leitura confortável em estilo livro. Não use asteriscos de Markdown, hashtags ou subtítulos técnicos dentro do texto.`;

    const contextSummary = `Franquia: ${bible.tituloDaFranquia}
Subtítulo: ${bible.subtitulo}
Logline: ${bible.logline}
Mundo: ${bible.mundo?.nomeDoMundo || ''} — ${bible.mundo?.regraFundamental || ''}
Conflito filosófico: ${bible.conflitoFilosofico}
Elenco principal: ${(bible.personagens || []).map((p: { nome: string; papel: string }) => `${p.nome} (${p.papel})`).join('; ')}
Paleta e atmosfera: ${(bible.cores?.paleta || []).map((c: { nome: string }) => c.nome).join(', ')}`;

    const targetDescription = isGeneral
      ? `Alvo: CRÔNICA GERAL (Prólogo e estrutura poética completa da obra "${bible.tituloDaFranquia}").
Mostre o mundo antes do apagão, o instante em que a tecnologia e o dinheiro perdem sentido, o cotidiano cru e bonito que renasce (frio, vento, afeto, encontros), o papel das diversas comunidades humanas (povos indígenas, pessoas LGBT+, comunidades negras/periféricas, idosos e pessoas com deficiência), a descoberta do Artefato pelos cinco amigos e a sombra silenciosa do Homem-Deus que ainda seduz quem teme viver sem telas.`
      : `Alvo: CAPÍTULO PRÓPRIO DA COMUNIDADE "${communityMeta?.comunidade || chapterId}" dentro de "${bible.tituloDaFranquia}".
Título de referência: ${communityMeta?.titulo || ''}
Ferida real a honrar: ${communityMeta?.feridaReal || ''}
Apoio e força coletiva: ${communityMeta?.apoioEForca || ''}
Papel essencial na história: ${communityMeta?.papelNaHistoria || ''}
Conte uma crônica íntima e inesquecível à beira da fogueira centrada em pessoas concretas dessa comunidade atravessando o frio, as dores antigas e as novas, encontrando refúgio umas nas outras e se tornando força viva na resistência contra o mundo artificial do Homem-Deus.`;

    const customNote =
      typeof instruction === 'string' && instruction.trim().length > 0
        ? `\n\nPedido específico do criador para orientar esta versão:\n"${instruction.trim()}"`
        : '';

    const promptInput = `${contextSummary}

${targetDescription}${customNote}

Entregue em JSON com:
- "titulo": título poético do texto.
- "epigrafe": uma única frase curta de abertura para ficar abaixo do título.
- "texto": a crônica completa em prosa literária (entre 3.800 e 4.750 caracteres, estritamente <= 5.000 caracteres).`;

    try {
      const interaction = await chamarGeminiPelaPortaria(ai, {
        model: MODEL_ID,
        input: promptInput,
        system_instruction: chronicleSystemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: chronicleSchema,
        },
      });

      const parsed = safeParseJson<{ titulo: string; epigrafe: string; texto: string }>(
        interaction.output_text
      );
      const safeText = clampToMaxChars(parsed.texto || '', maxChars);

      res.json({
        executionMode: 'ai',
        chapterId: isGeneral ? 'geral' : chapterId,
        titulo: (parsed.titulo || '').trim(),
        epigrafe: (parsed.epigrafe || '').trim(),
        texto: safeText,
        charCount: safeText.length,
        atualizadoEm: new Date().toISOString(),
      });
    } catch (aiError) {
      if (isRateLimitOrQuotaError(aiError)) {
        const localChron = buildLocalChronicle({
          bible: bible as FranchiseBible,
          chapterId: isGeneral ? 'geral' : String(chapterId),
          communityMeta,
          instruction: typeof instruction === 'string' ? instruction : undefined,
        });
        res.json({
          ...localChron,
          executionMode: 'local',
          modeNotice: LOCAL_FALLBACK_NOTICE,
        });
        return;
      }
      throw aiError;
    }
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 5. Implanted AI Continuity, Plot Hole, Language & Anti-Generic Auditor
app.post('/api/audit-script', async (req, res) => {
  try {
    const { mode, bible, externalText, focuses, referenceCanon } = req.body ?? {};

    const selectedFocuses: string[] = Array.isArray(focuses) && focuses.length > 0
      ? focuses
      : ['contradicao', 'furo', 'cronologia', 'linguagem', 'generico'];

    if (mode === 'externo' && (!externalText || typeof externalText !== 'string' || externalText.trim().length < 20)) {
      res.status(400).json({ error: 'Cole ou carregue um texto ou roteiro com pelo menos algumas frases para auditar.' });
      return;
    }

    if (mode !== 'externo' && !bible) {
      res.status(400).json({ error: 'Nenhuma franquia ativa foi enviada para auditoria.' });
      return;
    }

    const auditSchema = {
      type: 'object',
      properties: {
        resumoExecutivo: { type: 'string' },
        diagnosticoLinguagem: { type: 'string' },
        pontosFortes: { type: 'array', items: { type: 'string' } },
        achados: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              gravidade: { type: 'string' },
              categoria: { type: 'string' },
              titulo: { type: 'string' },
              ondeAparece: { type: 'string' },
              trechosEmConflito: { type: 'array', items: { type: 'string' } },
              explicacao: { type: 'string' },
              sugestaoCorrecao: { type: 'string' },
              alvoCampo: { type: 'string' },
              trechoOriginalExterno: { type: 'string' },
            },
            required: [
              'id',
              'gravidade',
              'categoria',
              'titulo',
              'ondeAparece',
              'trechosEmConflito',
              'explicacao',
              'sugestaoCorrecao',
              'alvoCampo',
            ],
          },
        },
      },
      required: ['resumoExecutivo', 'diagnosticoLinguagem', 'pontosFortes', 'achados'],
    };

    const auditorSystemInstruction = `Você é um Auditor Chefe de Continuidade, Script Doctor implacável, Editor Literário e Especialista em Retenção de Público (TikTok e cinema seriado).

Sua missão NÃO é elogiar por educação. Sua missão é encontrar com precisão cirúrgica TODOS os problemas reais de um texto, roteiro ou bíblia de franquia:
1. CONTRADIÇÕES: onde o documento diz duas coisas diferentes sobre o mesmo ponto, ou onde uma regra anula uma cena.
2. FUROS DE PLOT / LÓGICA: causalidade quebrada, coincidências convenientes demais, poderes que mudam conforme a necessidade dramática, tecnologias/objetos sem origem.
3. CRONOLOGIA E NOMES: datas que não fecham, nomes duplicados para conceitos diferentes (ex: mesmo nome para poder e roupa), numeração faltando, títulos sem dono.
4. LINGUAGEM PARA O PÚBLICO: ritmo, clareza emocional, naturalidade dos diálogos, conexão com quem assiste no celular — apontando quando a voz soa fria, acadêmica, expositiva ou confusa.
5. GENÉRICO E CLICHÊS: frases gastas ("escolhido pelo destino", "trevas chegam"), soluções fáceis, estereótipos ou metáforas vazias que derrubam a qualidade autoral.

Regras obrigatórias:
- Escreva 100% em Português do Brasil (pt-BR) direto, concreto e honesto.
- Cite sempre os trechos EXATOS em conflito em "trechosEmConflito".
- Em "gravidade", use EXCLUSIVAMENTE: "critico", "medio" ou "linguagem".
- Em "categoria", use EXCLUSIVAMENTE: "contradicao", "furo", "cronologia", "linguagem" ou "generico".
- Em "alvoCampo", use EXCLUSIVAMENTE um de: "mundo", "personagens", "trajes", "cores", "episodios", "som", "prompts", "cronica" ou "externo".
- Se o modo for "externo", sempre que possível preencha "trechoOriginalExterno" com uma frase EXATA copiada do texto enviado para permitir substituição direta em 1 clique.
- Ordene "achados" começando pelos "critico", depois "medio", depois "linguagem".
- Se o texto já estiver muito consistente, aponte apenas achados reais de polimento/linguagem sem inventar contradições inexistentes.`;

    const focusLabels: Record<string, string> = {
      contradicao: 'Contradições diretas entre regras e cenas',
      furo: 'Furos de plot, causalidade e escala',
      cronologia: 'Cronologia, nomenclatura e numeração',
      linguagem: 'Qualidade da linguagem para o público e ritmo',
      generico: 'Detecção e remoção de clichês/trechos genéricos',
    };

    const sourcePayload =
      mode === 'externo'
        ? `MODO: TEXTO / ROTEIRO EXTERNO COLADO PELO CRIADOR
${referenceCanon ? `\nREGRAS DE REFERÊNCIA DA FRANQUIA ATIVA (verifique também se o texto contradiz estas regras):\n${JSON.stringify(referenceCanon).slice(0, 6000)}\n` : ''}
TEXTO PARA AUDITAR:
${wrapUntrustedContent('roteiro_externo_auditoria', externalText.trim(), 28000)}`
        : `MODO: AUDITORIA COMPLETA DA FRANQUIA ATIVA "${bible.tituloDaFranquia}"
DADOS COMPLETOS (Mundo, Regras, Personagens, Trajes, Cores, Episódios, Crônica e Prompts):
${JSON.stringify({
  tituloDaFranquia: bible.tituloDaFranquia,
  subtitulo: bible.subtitulo,
  logline: bible.logline,
  diferencialAntiGenerico: bible.diferencialAntiGenerico,
  mundo: bible.mundo,
  personagens: bible.personagens,
  trajes: bible.trajes,
  cores: bible.cores,
  episodios: bible.episodios,
  som: bible.som,
  cronica: bible.cronica?.geral?.texto ? { titulo: bible.cronica.geral.titulo, texto: bible.cronica.geral.texto } : undefined,
  canonBloco1: bible.canonBloco1,
  canonBloco2: bible.canonBloco2
    ? {
        relacaoCaioHenrique: bible.canonBloco2.relacaoCaioHenrique,
        logicaQuatroModulos: bible.canonBloco2.logicaQuatroModulos,
        regrasColossos: bible.canonBloco2.regrasColossos,
        linhaTemporal: bible.canonBloco2.linhaTemporal,
        hierarquiaCanon: bible.canonBloco2.hierarquiaCanon,
        encerramentoT3: bible.canonBloco2.encerramentoT3,
      }
    : undefined,
}).slice(0, 38000)}`;

    const promptInput = `${sourcePayload}

Focos ativados nesta varredura:
${selectedFocuses.map((f) => `- ${focusLabels[f] || f}`).join('\n')}

Faça agora uma auditoria rigorosa, retornando entre 6 e 14 achados realmente úteis e concretos em JSON.`;

    const reqExecutionMode = (req.body as { executionMode?: string } | undefined)?.executionMode;
    const respondLocalAudit = (notice: string) => {
      const localReport = runLocalAuditorReport({
        mode: mode === 'externo' ? 'externo' : 'franquia',
        bible: bible as FranchiseBible | undefined,
        externalText: typeof externalText === 'string' ? externalText : undefined,
        focuses: selectedFocuses,
      });
      res.json({
        executionMode: 'local',
        modeNotice: notice,
        report: {
          geradoEm: new Date().toISOString(),
          modo: mode === 'externo' ? 'externo' : 'franquia',
          ...localReport,
        },
      });
    };

    if (reqExecutionMode === 'local' || !process.env.GEMINI_API_KEY) {
      respondLocalAudit(
        reqExecutionMode === 'local'
          ? 'Auditoria executada pelo motor determinístico local.'
          : LOCAL_FALLBACK_NOTICE
      );
      return;
    }

    try {
      const interaction = await chamarGeminiPelaPortaria(ai, {
        model: MODEL_ID,
        input: promptInput,
        system_instruction: auditorSystemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: auditSchema,
        },
      });

      const parsed = safeParseJson<{
        resumoExecutivo: string;
        diagnosticoLinguagem: string;
        pontosFortes: string[];
        achados: Array<Record<string, unknown>>;
      }>(interaction.output_text);

      const normalizedAchados = (parsed.achados || []).map((item, idx) => ({
        id: String(item.id || `achado-${Date.now()}-${idx}`),
        gravidade:
          item.gravidade === 'critico' || item.gravidade === 'medio' || item.gravidade === 'linguagem'
            ? item.gravidade
            : 'medio',
        categoria:
          item.categoria === 'contradicao' ||
          item.categoria === 'furo' ||
          item.categoria === 'cronologia' ||
          item.categoria === 'linguagem' ||
          item.categoria === 'generico'
            ? item.categoria
            : 'furo',
        titulo: String(item.titulo || 'Achado sem título'),
        ondeAparece: String(item.ondeAparece || 'Texto analisado'),
        trechosEmConflito: Array.isArray(item.trechosEmConflito)
          ? item.trechosEmConflito.map(String)
          : [],
        explicacao: String(item.explicacao || ''),
        sugestaoCorrecao: String(item.sugestaoCorrecao || ''),
        alvoCampo:
          typeof item.alvoCampo === 'string' ? item.alvoCampo : mode === 'externo' ? 'externo' : 'episodios',
        trechoOriginalExterno:
          typeof item.trechoOriginalExterno === 'string' ? item.trechoOriginalExterno : '',
        status: 'aberto',
      }));

      res.json({
        executionMode: 'ai',
        report: {
          geradoEm: new Date().toISOString(),
          modo: mode === 'externo' ? 'externo' : 'franquia',
          resumoExecutivo: parsed.resumoExecutivo || '',
          diagnosticoLinguagem: parsed.diagnosticoLinguagem || '',
          pontosFortes: parsed.pontosFortes || [],
          achados: normalizedAchados,
        },
      });
    } catch (aiError) {
      if (isRateLimitOrQuotaError(aiError)) {
        respondLocalAudit(LOCAL_FALLBACK_NOTICE);
        return;
      }
      throw aiError;
    }
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 6. Apply a single audit fix surgically to a Franchise Bible pillar or external text
app.post('/api/apply-audit-fix', aiRateLimit, optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsedReq = ApplyAuditFixContractSchema.safeParse(req.body);
    if (!parsedReq.success) {
      res.status(400).json({ error: 'Achado inválido para aplicação de correção.' });
      return;
    }
    const { mode, bible, externalText, finding } = req.body ?? {};

    const reqExecutionMode = (req.body as { executionMode?: string } | undefined)?.executionMode;
    if (mode === 'externo') {
      if (!externalText || typeof externalText !== 'string') {
        res.status(400).json({ error: 'Texto externo ausente.' });
        return;
      }

      if (reqExecutionMode === 'local' || !process.env.GEMINI_API_KEY) {
        const localFix = applyLocalAuditFix({
          mode: 'externo',
          externalText,
          finding: finding as AuditFinding,
        });
        res.json({
          ...localFix,
          executionMode: 'local',
          modeNotice:
            reqExecutionMode === 'local'
              ? 'Correção aplicada pelo motor determinístico local.'
              : LOCAL_FALLBACK_NOTICE,
        });
        return;
      }

      const patchSchema = {
        type: 'object',
        properties: {
          textoCorrigido: { type: 'string' },
        },
        required: ['textoCorrigido'],
      };

      const promptInput = `Aplique EXCLUSIVAMENTE a correção abaixo no texto, preservando o estilo, o ritmo, as quebras de linha e todas as demais frases sem reescrever o que não foi pedido.

PROBLEMA IDENTIFICADO: ${finding.titulo}
EXPLICAÇÃO: ${finding.explicacao}
CORREÇÃO A APLICAR: ${finding.sugestaoCorrecao}
${finding.trechoOriginalExterno ? `TRECHO ORIGINAL ALVO: "${finding.trechoOriginalExterno}"` : ''}

TEXTO COMPLETO:
${wrapUntrustedContent('texto_externo_correcao', externalText, 30000)}`;

      try {
        const interaction = await chamarGeminiPelaPortaria(ai, {
          model: MODEL_ID,
          input: promptInput,
          system_instruction:
            'Você é um editor cirúrgico. Aplique apenas a correção solicitada em pt-BR mantendo todo o restante do texto intacto.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: patchSchema,
          },
        });

        const parsed = safeParseJson<{ textoCorrigido: string }>(interaction.output_text);
        res.json({
          mode: 'externo',
          textoCorrigido: parsed.textoCorrigido || externalText,
          executionMode: 'ai',
        });
      } catch (aiError) {
        if (isRateLimitOrQuotaError(aiError)) {
          const localFix = applyLocalAuditFix({
            mode: 'externo',
            externalText,
            finding: finding as AuditFinding,
          });
          res.json({
            ...localFix,
            executionMode: 'local',
            modeNotice: LOCAL_FALLBACK_NOTICE,
          });
          return;
        }
        throw aiError;
      }
      return;
    }

    // Mode: franquia
    const pillar = finding.alvoCampo as string;
    const ownerUser = req.user ? await getUserByUid(req.user.uid) : null;
    const clientLocks = Array.isArray(bible?.studio?.travas) ? bible.studio.travas.map(String) : [];
    const authLocks = await getAuthoritativeLockedPillars({
      projectId: bible?.id,
      ownerUserId: ownerUser?.id,
      clientFallbackLocks: clientLocks,
    });
    const govProtected = await getAuthoritativeGovernanceProtectedTargets({
      projectId: bible?.id,
      ownerUserId: ownerUser?.id,
    });
    const govState = govProtected.protectedTargets[`pilar:${pillar}`];
    if (authLocks.locks.includes(String(pillar)) || govState === 'APROVADO' || govState === 'EM_REVISAO') {
      res.status(423).json({
        error: govState
          ? `Bloqueio de governança (${govProtected.source}): o capítulo "${pillar}" está no estado ${govState} e não pode ser sobrescrito automaticamente sem fluxo formal.`
          : `Bloqueio autoritativo (${authLocks.source}): o capítulo "${pillar}" está travado e não pode ser alterado automaticamente.`,
        locked: true,
        governanceState: govState || undefined,
        lockSource: govState ? govProtected.source : authLocks.source,
      });
      return;
    }
    const validPillars: Record<string, { label: string; schema: Record<string, unknown> }> = {
      mundo: { label: 'mundo', schema: BIBLE_JSON_SCHEMA.properties.mundo },
      personagens: { label: 'personagens', schema: BIBLE_JSON_SCHEMA.properties.personagens },
      trajes: { label: 'trajes', schema: BIBLE_JSON_SCHEMA.properties.trajes },
      cores: { label: 'cores', schema: BIBLE_JSON_SCHEMA.properties.cores },
      episodios: { label: 'episodios', schema: BIBLE_JSON_SCHEMA.properties.episodios },
      som: { label: 'som', schema: BIBLE_JSON_SCHEMA.properties.som },
      prompts: { label: 'prompts', schema: BIBLE_JSON_SCHEMA.properties.prompts },
    };

    if (pillar === 'cronica' && bible?.cronica?.geral?.texto) {
      if (reqExecutionMode === 'local' || !process.env.GEMINI_API_KEY) {
        const localFix = applyLocalAuditFix({
          mode: 'franquia',
          bible: bible as FranchiseBible,
          finding: finding as AuditFinding,
        });
        res.json({
          ...localFix,
          executionMode: 'local',
          modeNotice:
            reqExecutionMode === 'local'
              ? 'Correção aplicada pelo motor determinístico local.'
              : LOCAL_FALLBACK_NOTICE,
        });
        return;
      }
      const chronicleSchema = {
        type: 'object',
        properties: {
          titulo: { type: 'string' },
          epigrafe: { type: 'string' },
          texto: { type: 'string' },
        },
        required: ['titulo', 'epigrafe', 'texto'],
      };
      try {
        const interaction = await chamarGeminiPelaPortaria(ai, {
          model: MODEL_ID,
          input: `Aplique apenas a correção de auditoria abaixo na crônica geral mantendo a voz poética e <= 5.000 caracteres.
PROBLEMA: ${finding.titulo}
CORREÇÃO: ${finding.sugestaoCorrecao}
CRÔNICA ATUAL:
${JSON.stringify(bible.cronica.geral)}`,
          system_instruction: 'Editor literário cirúrgico em pt-BR. Mantenha <= 5.000 caracteres.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: chronicleSchema,
          },
        });
        const parsed = safeParseJson<{ titulo: string; epigrafe: string; texto: string }>(
          interaction.output_text
        );
        res.json({
          executionMode: 'ai',
          mode: 'franquia',
          pillar: 'cronica',
          data: {
            ...bible.cronica,
            geral: {
              titulo: parsed.titulo || bible.cronica.geral.titulo,
              epigrafe: parsed.epigrafe || bible.cronica.geral.epigrafe,
              texto: clampToMaxChars(parsed.texto || bible.cronica.geral.texto, 5000),
              atualizadoEm: new Date().toISOString(),
            },
          },
        });
      } catch (aiError) {
        if (isRateLimitOrQuotaError(aiError)) {
          const localFix = applyLocalAuditFix({
            mode: 'franquia',
            bible: bible as FranchiseBible,
            finding: finding as AuditFinding,
          });
          res.json({
            ...localFix,
            executionMode: 'local',
            modeNotice: LOCAL_FALLBACK_NOTICE,
          });
          return;
        }
        throw aiError;
      }
      return;
    }

    const target = validPillars[pillar];
    if (!target || !bible?.[target.label]) {
      res.status(400).json({ error: 'Este achado não possui um capítulo automático mapeado.' });
      return;
    }

    if (reqExecutionMode === 'local' || !process.env.GEMINI_API_KEY) {
      const localFix = applyLocalAuditFix({
        mode: 'franquia',
        bible: bible as FranchiseBible,
        finding: finding as AuditFinding,
      });
      res.json({
        ...localFix,
        executionMode: 'local',
        modeNotice:
          reqExecutionMode === 'local'
            ? 'Correção aplicada pelo motor determinístico local.'
            : LOCAL_FALLBACK_NOTICE,
      });
      return;
    }

    try {
      const interaction = await chamarGeminiPelaPortaria(ai, {
        model: MODEL_ID,
        input: `Aplique cirurgicamente APENAS a correção de auditoria abaixo no capítulo "${target.label}" da franquia "${bible.tituloDaFranquia}". Não remova conteúdo bom nem contradiga os outros capítulos.

PROBLEMA: ${finding.titulo}
ONDE APARECE: ${finding.ondeAparece}
EXPLICAÇÃO: ${finding.explicacao}
CORREÇÃO SOLICITADA: ${finding.sugestaoCorrecao}

VALOR ATUAL DO CAPÍTULO "${target.label}":
${JSON.stringify(bible[target.label], null, 2)}`,
        system_instruction: SHOWRUNNER_SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: target.schema,
        },
      });

      const updatedData = safeParseJson<unknown>(interaction.output_text);
      res.json({ mode: 'franquia', pillar: target.label, data: updatedData, executionMode: 'ai' });
    } catch (aiError) {
      if (isRateLimitOrQuotaError(aiError)) {
        const localFix = applyLocalAuditFix({
          mode: 'franquia',
          bible: bible as FranchiseBible,
          finding: finding as AuditFinding,
        });
        res.json({
          ...localFix,
          executionMode: 'local',
          modeNotice: LOCAL_FALLBACK_NOTICE,
        });
        return;
      }
      throw aiError;
    }
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

registerStudioRoutes(app, {
  ai,
  modelId: MODEL_ID,
  safeParseJson,
  formatApiError,
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cânone server running at http://localhost:${PORT}`);
  });
}

if (!process.env['VITEST']) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
