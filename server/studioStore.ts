import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { IaIndisponivel } from './agentes/portaria.ts';
import type {
  ActivityLogEntry,
  ApiUsageStats,
  FranchiseBible,
  StudioTemplate,
  ValidationSuiteRun,
} from '../src/types.ts';

interface CacheEntry {
  key: string;
  createdAt: number;
  ttlMs: number;
  value: unknown;
}

interface StudioStoreData {
  usage: ApiUsageStats;
  activityLog: ActivityLogEntry[];
  templates: StudioTemplate[];
  cache: Record<string, CacheEntry>;
  validationRuns: ValidationSuiteRun[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'canone-studio-store.json');

const DEFAULT_TEMPLATES: StudioTemplate[] = [
  {
    id: 'tpl-regra-poder',
    nome: 'Matriz de Sistema de Poder & Custo',
    categoria: 'desenvolvimento',
    descricao: 'Estrutura reutilizável para definir qualquer habilidade sem furos de escala ou conveniência.',
    estruturaReutilizavel:
      '1. Fonte e origem · 2. Alcance máximo mensurável · 3. Duração e recarga · 4. Materiais/condições incompatíveis · 5. Custo físico ou emocional do uso excessivo · 6. O que a habilidade NUNCA faz.',
    criadoEm: '2026-12-21T00:00:00.000Z',
    origemMetodo: 'Protocolo Cânone · Bloco de Regras',
  },
  {
    id: 'tpl-auditoria-dupla',
    nome: 'Auditoria em Duas Camadas (Furo + 2ª Verificação)',
    categoria: 'auditoria',
    descricao: 'Fluxo de checagem onde o agente revisor nunca é o mesmo que propôs a correção.',
    estruturaReutilizavel:
      'Camada 1: Mapeamento por gravidade (crítico / médio / linguagem) com evidência literal em conflito. Camada 2: Auditor Independente confirma correção da raiz, ausência de regressão e respeito à hierarquia de cânone.',
    criadoEm: '2026-12-21T00:00:00.000Z',
    origemMetodo: 'Protocolo Cânone · Verificação Independente',
  },
  {
    id: 'tpl-traje-3-estagios',
    nome: 'Evolução Visual de Traje em 3 Estágios',
    categoria: 'direcao_arte',
    descricao: 'Planejamento de figurino ligado a narrativa, desgaste, função e paleta 60-30-10.',
    estruturaReutilizavel:
      'Estágio I (Improvisado/Funcional) → Estágio II (Identidade/Custo real) → Estágio III (Transformado pelo sacrifício). Para cada estágio: gatilho dramático, silhueta a 50m, mudança funcional, textura tátil e custo físico.',
    criadoEm: '2026-12-21T00:00:00.000Z',
    origemMetodo: 'Protocolo Cânone · Direção de Arte',
  },
  {
    id: 'tpl-cena-vertical',
    nome: 'Checklist de Episódio Vertical 9:16',
    categoria: 'planejamento',
    descricao: 'Modelo para validar gancho, conflito ativo, virada merecida e cliffhanger em formato curto.',
    estruturaReutilizavel:
      '0–1,5s: Gancho visual/sonoro concreto · 2–15s: Conflito com vontades opostas · 15–38s: Escalada em 2–3 cenas com consequência · Virada nascida de pista anterior · Final: Pergunta dramática aberta.',
    criadoEm: '2026-12-21T00:00:00.000Z',
    origemMetodo: 'Protocolo Cânone · Retenção 9:16',
  },
  {
    id: 'tpl-producao-episodio',
    nome: 'Fluxo de Pré-Produção e Trava Visual',
    categoria: 'producao',
    descricao: 'Ordem segura de dependências para evitar retrabalho entre roteiro, arte e pós.',
    estruturaReutilizavel:
      '1. Travar cânone e memória oficial · 2. Aprovar cena na Sala de Roteiristas · 3. Travar referência visual do elenco (rosto, idade, traje) · 4. Decupar planos e som · 5. Checar impedimentos e executar produção.',
    criadoEm: '2026-12-21T00:00:00.000Z',
    origemMetodo: 'Protocolo Cânone · Produção Executiva',
  },
];

function createEmptyStore(): StudioStoreData {
  return {
    usage: {
      totalChamadas: 0,
      cacheHits: 0,
      erros: 0,
      retries: 0,
      tokensEstimadosTotal: 0,
      porAgente: {},
    },
    activityLog: [
      {
        id: 'act-init',
        timestamp: new Date().toISOString(),
        tipo: 'sistema',
        autor: 'Cânone Studio',
        descricao: 'Armazenamento estruturado local inicializado com 14 agentes especializados e 5 templates reutilizáveis.',
      },
    ],
    templates: DEFAULT_TEMPLATES,
    cache: {},
    validationRuns: [],
  };
}

let memoryStore: StudioStoreData | null = null;

function ensureStoreLoaded(): StudioStoreData {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StudioStoreData>;
      memoryStore = {
        usage: {
          totalChamadas: parsed.usage?.totalChamadas ?? 0,
          cacheHits: parsed.usage?.cacheHits ?? 0,
          erros: parsed.usage?.erros ?? 0,
          retries: parsed.usage?.retries ?? 0,
          tokensEstimadosTotal: parsed.usage?.tokensEstimadosTotal ?? 0,
          ultimaChamadaEm: parsed.usage?.ultimaChamadaEm,
          porAgente: parsed.usage?.porAgente ?? {},
        },
        activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
        templates: Array.isArray(parsed.templates) && parsed.templates.length > 0 ? parsed.templates : DEFAULT_TEMPLATES,
        cache: parsed.cache && typeof parsed.cache === 'object' ? parsed.cache : {},
        validationRuns: Array.isArray(parsed.validationRuns) ? parsed.validationRuns : [],
      };
      return memoryStore;
    }
  } catch {
    // Fallback to clean store
  }
  memoryStore = createEmptyStore();
  persistStore(memoryStore);
  return memoryStore;
}

function persistStore(store: StudioStoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.warn('Não foi possível gravar canone-studio-store.json:', err);
  }
}

export function hashRequest(payload: unknown): string {
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return crypto.createHash('sha256').update(serialized).digest('hex').slice(0, 24);
}

export function getCachedResult<T>(key: string): T | null {
  const store = ensureStoreLoaded();
  const entry = store.cache[key];
  if (!entry) return null;
  if (Date.now() - entry.createdAt > entry.ttlMs) {
    delete store.cache[key];
    persistStore(store);
    return null;
  }
  store.usage.cacheHits += 1;
  persistStore(store);
  return entry.value as T;
}

export function setCachedResult(key: string, value: unknown, ttlMs = 30 * 60 * 1000): void {
  const store = ensureStoreLoaded();
  store.cache[key] = { key, createdAt: Date.now(), ttlMs, value };
  // Keep cache bounded to 100 latest entries
  const keys = Object.keys(store.cache);
  if (keys.length > 100) {
    const sorted = keys.sort((a, b) => store.cache[a].createdAt - store.cache[b].createdAt);
    sorted.slice(0, keys.length - 100).forEach((k) => delete store.cache[k]);
  }
  persistStore(store);
}

export function estimateTokens(inputText: string, outputText: string): number {
  return Math.max(1, Math.ceil((inputText.length + outputText.length) / 3.8));
}

export function recordApiCall(params: {
  agentKey: string;
  tokens: number;
  error?: boolean;
  retries?: number;
}): void {
  const store = ensureStoreLoaded();
  store.usage.totalChamadas += 1;
  store.usage.tokensEstimadosTotal += params.tokens;
  store.usage.ultimaChamadaEm = new Date().toISOString();
  store.usage.porAgente[params.agentKey] = (store.usage.porAgente[params.agentKey] || 0) + 1;
  if (params.error) store.usage.erros += 1;
  if (params.retries) store.usage.retries += params.retries;
  persistStore(store);
}

export function logActivity(entry: Omit<ActivityLogEntry, 'id' | 'timestamp'>): ActivityLogEntry {
  const store = ensureStoreLoaded();
  const full: ActivityLogEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  store.activityLog = [full, ...store.activityLog].slice(0, 120);
  persistStore(store);
  return full;
}

export function getStoreSummary() {
  const store = ensureStoreLoaded();
  return {
    usage: store.usage,
    cacheEntries: Object.keys(store.cache).length,
    activityLog: store.activityLog.slice(0, 40),
    templates: store.templates,
    storageMode: 'Arquivo estruturado local (data/canone-studio-store.json) + sincronia localStorage',
  };
}

export function addTemplate(input: Omit<StudioTemplate, 'id' | 'criadoEm'>): StudioTemplate {
  const store = ensureStoreLoaded();
  const created: StudioTemplate = {
    id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    criadoEm: new Date().toISOString(),
    ...input,
  };
  store.templates = [created, ...store.templates];
  persistStore(store);
  logActivity({
    tipo: 'template',
    autor: 'Criador',
    descricao: `Template reutilizável salvo: "${created.nome}" (${created.categoria})`,
  });
  return created;
}

export function getValidationRuns(): ValidationSuiteRun[] {
  const store = ensureStoreLoaded();
  return store.validationRuns.slice(0, 20);
}

export function saveValidationRun(run: ValidationSuiteRun): ValidationSuiteRun {
  const store = ensureStoreLoaded();
  store.validationRuns = [run, ...store.validationRuns].slice(0, 20);
  persistStore(store);
  logActivity({
    tipo: 'auditoria',
    autor: 'Protocolo de Validação',
    descricao: `Execução "${run.modo}" concluída: ${run.resumo.aprovada} aprov., ${run.resumo.reprovada} reprov., ${run.resumo.parcial} parc., ${run.resumo.bloqueada_externa} bloq.`,
  });
  return run;
}

export function deleteTemplate(id: string): boolean {
  const store = ensureStoreLoaded();
  const before = store.templates.length;
  store.templates = store.templates.filter((t) => t.id !== id);
  if (store.templates.length === before) return false;
  persistStore(store);
  return true;
}

export function isRateLimitOrQuotaError(err: unknown): boolean {
  if (err instanceof IaIndisponivel) return true;
  const e = err as { status?: number; code?: number; message?: string } | null;
  const status = e?.status ?? e?.code;
  const msg = (e?.message || '').toLowerCase();
  if (status === 429 || status === 403) return true;
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('ia indisponível') ||
    msg.includes('api_key_invalid') ||
    msg.includes('permission_denied') ||
    msg.includes('api key not valid')
  );
}

// Retentativas desativadas aqui: apenas server/agentes/portaria.ts decide esperar/repetir ou bloquear.
export async function withRetry<T>(
  fn: () => Promise<T>,
  _onRetry?: () => void,
  _maxRetries = 0
): Promise<T> {
  return fn();
}

export interface SearchHit {
  secao: string;
  titulo: string;
  trecho: string;
  relevancia: number;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function searchFranchiseDocuments(bible: FranchiseBible, query: string): SearchHit[] {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const terms = normalize(trimmed)
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (terms.length === 0) return [];

  const docs: Array<{ secao: string; titulo: string; texto: string }> = [
    { secao: 'Visão', titulo: bible.tituloDaFranquia, texto: `${bible.logline} ${bible.conflitoFilosofico} ${bible.promessaEmocional}` },
    { secao: 'Mundo', titulo: bible.mundo.nomeDoMundo, texto: `${bible.mundo.regraFundamental} ${bible.mundo.custoDoPoder} ${bible.mundo.limiteInquebravel} ${bible.mundo.historiaOculta} ${bible.mundo.artefatoCentral}` },
  ];

  bible.personagens.forEach((p) => {
    docs.push({
      secao: 'Personagens',
      titulo: p.nome,
      texto: `${p.papel} ${p.arquetipo} ${p.feridaEmocional} ${p.desejoConsciente} ${p.necessidadeInconsciente} ${p.falhaFatal} ${p.arcoDeTransformacao} ${p.gestoOuTiqueVisual} ${p.quimicaComElenco} ${p.corAssinaturaNome} ${p.corAssinaturaHex}`,
    });
  });

  if (bible.trajes) {
    docs.push({
      secao: 'Trajes',
      titulo: 'Figurino & Evolução',
      texto: `${bible.trajes.silhuetaCinquentaMetros} ${bible.trajes.emblemaIconico} ${bible.trajes.paletaDeMateriais} ${bible.trajes.assinaturaDeCorDoTraje} ${JSON.stringify(bible.trajes.evolucaoDeTraje || [])}`,
    });
  }

  if (bible.cores) {
    docs.push({
      secao: 'Cores & Luz',
      titulo: 'Cinematografia e Paleta',
      texto: `${bible.cores.teseCromatica} ${bible.cores.contrasteHeroiVsVilao} ${bible.cores.iluminacaoELentes} ${JSON.stringify(bible.cores.paleta || [])}`,
    });
  }

  if (bible.som) {
    docs.push({
      secao: 'Som',
      titulo: 'Identidade Sonora',
      texto: `${bible.som.temaMusicalPrincipal} ${bible.som.instrumentacaoAssinatura} ${bible.som.assinaturaSonoraDoPoder} ${bible.som.usoDoSilencio}`,
    });
  }

  bible.episodios.forEach((ep) => {
    const cenasTxt = (ep.cenasDramaticas || []).map((c) => `${c.cena} ${c.acaoEProgressao} ${c.dialogoChave}`).join(' ');
    docs.push({
      secao: 'Episódios',
      titulo: `Ep. ${ep.numero} — ${ep.titulo}`,
      texto: `${ep.ganchoInicial} ${ep.conflitoCentral} ${ep.microVirada} ${ep.cliffhangerFinal} ${cenasTxt}`,
    });
  });

  if (bible.cronica?.geral?.texto) {
    docs.push({ secao: 'Crônica', titulo: bible.cronica.geral.titulo, texto: bible.cronica.geral.texto });
  }

  if (bible.canonBloco1) {
    docs.push({
      secao: 'Bloco 1',
      titulo: 'Regras Fechadas (1–13)',
      texto: JSON.stringify(bible.canonBloco1),
    });
  }

  if (bible.canonBloco2) {
    docs.push({
      secao: 'Bloco 2',
      titulo: 'Dossiê (18 Diretrizes)',
      texto: JSON.stringify(bible.canonBloco2),
    });
  }

  (bible.studio?.memoria || []).forEach((m) => {
    docs.push({
      secao: `Memória (${m.status})`,
      titulo: m.titulo,
      texto: `${m.categoria} ${m.conteudo} ${m.impactoSeAlterado || ''}`,
    });
  });

  const hits: SearchHit[] = [];
  for (const doc of docs) {
    const hay = normalize(doc.texto);
    const titleHay = normalize(doc.titulo);
    let score = 0;
    let firstIdx = -1;
    for (const term of terms) {
      if (titleHay.includes(term)) score += 4;
      let idx = hay.indexOf(term);
      if (idx !== -1) {
        if (firstIdx === -1) firstIdx = idx;
        let count = 0;
        while (idx !== -1 && count < 8) {
          count += 1;
          idx = hay.indexOf(term, idx + term.length);
        }
        score += count;
      }
    }
    if (score > 0) {
      const start = Math.max(0, firstIdx - 70);
      const end = Math.min(doc.texto.length, start + 240);
      const snippet = doc.texto.slice(start, end).replace(/["{}\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
      hits.push({
        secao: doc.secao,
        titulo: doc.titulo,
        trecho: `${start > 0 ? '...' : ''}${snippet}${end < doc.texto.length ? '...' : ''}`,
        relevancia: score,
      });
    }
  }

  return hits.sort((a, b) => b.relevancia - a.relevancia).slice(0, 12);
}
