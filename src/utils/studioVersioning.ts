import type {
  FranchiseBible,
  FranchiseMemoryEntry,
  FranchiseStudioState,
  RippleAlert,
  VersionSnapshot,
  VisualReferenceLock,
} from '../types';
import { migrateBibleToGovernanceRecords } from './governanceMigration.ts';
import { createInitialCentralIntegridadeState } from './centralIntegridadeSeed.ts';
import { createDefaultTrailerProject } from '../data/ultimaTelaDepartments.ts';

export function createEmptyStudioState(): FranchiseStudioState {
  return {
    memoria: [],
    versoes: [],
    travas: [],
    alertasImpacto: [],
    referenciasVisuais: [],
    historicoSalas: [],
    ultimasAnalisesAgentes: [],
    analisesPersonagens: [],
    simulacoesPersonagens: [],
    relatoriosVisuais: [],
    pesquisas: [],
    simulacoesPublico: [],
    automacaoAgentes: {
      showrunner: 'sugestao_automatica',
      continuidade: 'sugestao_automatica',
      editor_literario: 'sugestao_automatica',
      dept_incoerencia: 'sugestao_automatica',
      auditor_independente: 'exige_autorizacao',
      pesquisador: 'exige_autorizacao',
    },
    pesquisasDesign: [],
    varredurasIncoerencia: [],
    trailerProjeto: createDefaultTrailerProject(),
  };
}

export function seedInitialMemoryFromBible(bible: FranchiseBible): FranchiseMemoryEntry[] {
  const now = new Date().toISOString();
  const entries: FranchiseMemoryEntry[] = [];

  if (bible.mundo?.regraFundamental) {
    entries.push({
      id: `mem-regra-${bible.id}`,
      categoria: 'regra_fisica_tech',
      titulo: `Regra central — ${bible.mundo.nomeDoMundo}`,
      conteudo: `${bible.mundo.regraFundamental} Limite inquebrável: ${bible.mundo.limiteInquebravel}`,
      status: 'confirmado',
      origem: '01. Mundo',
      atualizadoEm: now,
      impactoSeAlterado: 'Afeta todas as cenas de confronto, poderes e tecnologia do universo.',
    });
  }

  (bible.personagens || []).slice(0, 6).forEach((p, idx) => {
    entries.push({
      id: `mem-char-${bible.id}-${idx}`,
      categoria: 'personagem',
      titulo: `${p.nome} (${p.papel})`,
      conteudo: `Ferida: ${p.feridaEmocional} · Falha fatal: ${p.falhaFatal}`,
      status: 'confirmado',
      origem: '02. Personagens',
      atualizadoEm: now,
      impactoSeAlterado: 'Afeta diálogos, motivações e arcos emocionais.',
    });
  });

  if (bible.canonBloco1) {
    entries.push(
      {
        id: `mem-b1-semrosto`,
        categoria: 'poder_limite',
        titulo: 'Limites reais do Sem-Rosto',
        conteudo: `Controla: ${bible.canonBloco1.regrasSemRosto.controla} · Influência psicológica: ${bible.canonBloco1.regrasSemRosto.influenciaPsicologica}`,
        status: 'confirmado',
        origem: 'Bloco 1 · Item 01',
        atualizadoEm: now,
        impactoSeAlterado: 'Reabre contradições entre matéria analógica e influência humana.',
      },
      {
        id: `mem-b1-invisib`,
        categoria: 'regra_fisica_tech',
        titulo: 'Invisibilidade Analógica',
        conteudo: `Não controla: ${bible.canonBloco1.invisibilidadeAnalogica.oqueNaoControla} · Ainda detecta: ${bible.canonBloco1.invisibilidadeAnalogica.oqueAindaDetecta}`,
        status: 'confirmado',
        origem: 'Bloco 1 · Item 03',
        atualizadoEm: now,
        impactoSeAlterado: 'Desequilibra todas as estratégias de emboscada e fuga.',
      },
      {
        id: `mem-b1-caio-teo`,
        categoria: 'relacao',
        titulo: 'Passado Caio & Téo',
        conteudo: bible.canonBloco1.historiaCaioETeo.join(' | '),
        status: 'confirmado',
        origem: 'Bloco 1 · Item 06',
        atualizadoEm: now,
        impactoSeAlterado: 'Compromete o peso dramático da ruptura de Téo.',
      }
    );
  }

  if (bible.canonBloco2) {
    entries.push(
      {
        id: `mem-b2-modulos`,
        categoria: 'evento_chave',
        titulo: 'Lógica dos quatro módulos',
        conteudo: `${bible.canonBloco2.logicaQuatroModulos.porQueApenasQuatro} ${bible.canonBloco2.logicaQuatroModulos.porQueTeoChegouQuatroSegundosTarde}`,
        status: 'confirmado',
        origem: 'Bloco 2 · Diretriz 04',
        atualizadoEm: now,
        impactoSeAlterado: 'Altera diretamente a origem dos poderes e o arco de Téo.',
      },
      {
        id: `mem-b2-cronologia`,
        categoria: 'cronologia',
        titulo: 'Linha temporal oficial',
        conteudo: bible.canonBloco2.linhaTemporal.map((t) => `${t.marco} (${t.periodo})`).join(' → '),
        status: 'confirmado',
        origem: 'Bloco 2 · Diretriz 10',
        atualizadoEm: now,
        impactoSeAlterado: 'Pode gerar saltos impossíveis entre episódios e flashbacks.',
      },
      {
        id: `mem-b2-t3`,
        categoria: 'destino',
        titulo: 'Encerramento planejado da T3',
        conteudo: bible.canonBloco2.encerramentoT3.atoFinalDaTrama,
        status: 'proposta',
        origem: 'Bloco 2 · Diretriz 18',
        atualizadoEm: now,
        impactoSeAlterado: 'Exige replanejar pistas plantadas desde a Temporada 1.',
      }
    );
  }

  return entries;
}

export function seedInitialVisualLocks(bible: FranchiseBible): VisualReferenceLock[] {
  const now = new Date().toISOString();
  return (bible.personagens || []).slice(0, 4).map((p, idx) => ({
    id: `vislock-${bible.id}-${idx}`,
    personagem: p.nome,
    rostoIdentidade: `Traços distintos consistentes para ${p.nome} (${p.arquetipo}). Gesto recorrente: ${p.gestoOuTiqueVisual}`,
    idadeAparente: 'Manter idade aparente consistente entre todos os episódios da temporada.',
    cabelo: 'Definir e travar corte/textura oficial antes de renderizar novos frames.',
    proporcoesCorpo: 'Proporção realista e constante; evitar variação heroica exagerada entre cenas.',
    figurinoOficial: `Cor assinatura: ${p.corAssinaturaNome} (${p.corAssinaturaHex}). Seguir estágio atual da evolução do traje.`,
    paletaHex: [p.corAssinaturaHex, ...(bible.cores?.paleta?.slice(0, 2).map((c) => c.hex) || [])],
    regrasProibidas: [
      'Não trocar cor assinatura sem gatilho narrativo aprovado',
      'Não rejuvenecer nem alterar traços faciais entre ângulos',
      'Sem estética neon/genérica fora da paleta oficial',
    ],
    aprovadoEm: now,
    travado: false,
  }));
}

export function ensureStudioState(bible: FranchiseBible): FranchiseStudioState {
  if (bible.studio) {
    const base: FranchiseStudioState = {
      ...createEmptyStudioState(),
      ...bible.studio,
      memoria:
        bible.studio.memoria && bible.studio.memoria.length > 0
          ? bible.studio.memoria
          : seedInitialMemoryFromBible(bible),
      referenciasVisuais:
        bible.studio.referenciasVisuais && bible.studio.referenciasVisuais.length > 0
          ? bible.studio.referenciasVisuais
          : seedInitialVisualLocks(bible),
    };
    const existingRecords = base.governanca?.records || [];
    const existingTransitions = base.governanca?.transitions || [];
    return {
      ...base,
      centralIntegridade:
        base.centralIntegridade && base.centralIntegridade.registroMestre
          ? base.centralIntegridade
          : createInitialCentralIntegridadeState(bible),
      governanca: {
        records:
          existingRecords.length > 0
            ? existingRecords
            : migrateBibleToGovernanceRecords({ ...bible, studio: base }),
        transitions: existingTransitions,
      },
      pesquisasDesign: base.pesquisasDesign || [],
      varredurasIncoerencia: base.varredurasIncoerencia || [],
      trailerProjeto:
        base.trailerProjeto && Array.isArray(base.trailerProjeto.clips) && base.trailerProjeto.clips.length > 0
          ? base.trailerProjeto
          : createDefaultTrailerProject(),
    };
  }
  const fresh: FranchiseStudioState = {
    ...createEmptyStudioState(),
    memoria: seedInitialMemoryFromBible(bible),
    referenciasVisuais: seedInitialVisualLocks(bible),
  };
  return {
    ...fresh,
    centralIntegridade: createInitialCentralIntegridadeState(bible),
    governanca: {
      records: migrateBibleToGovernanceRecords({ ...bible, studio: fresh }),
      transitions: [],
    },
  };
}

export function createSnapshot(params: {
  autor: string;
  alvo: string;
  alvoTipo?: VersionSnapshot['alvoTipo'];
  sessionId?: string;
  resumoMudanca: string;
  conteudoAnterior: string;
  conteudoNovo: string;
  agenteId?: VersionSnapshot['agenteId'];
  aprovacao?: VersionSnapshot['aprovacao'];
}): VersionSnapshot {
  return {
    id: `ver-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    criadoEm: new Date().toISOString(),
    autor: params.autor,
    agenteId: params.agenteId,
    alvo: params.alvo,
    alvoTipo: params.alvoTipo,
    sessionId: params.sessionId,
    resumoMudanca: params.resumoMudanca,
    conteudoAnterior: params.conteudoAnterior,
    conteudoNovo: params.conteudoNovo,
    aprovacao: params.aprovacao ?? 'pendente',
  };
}

const RESTORABLE_PILLARS = new Set([
  'mundo',
  'personagens',
  'trajes',
  'cores',
  'episodios',
  'som',
  'prompts',
]);

export function revertVersionSnapshot(
  bible: FranchiseBible,
  snapshotId: string
): {
  ok: boolean;
  restoredKind: 'pilar' | 'cena_livre' | 'none';
  bible: FranchiseBible;
  message: string;
} {
  const studio = ensureStudioState(bible);
  const target = studio.versoes.find((v) => v.id === snapshotId);
  if (!target) {
    return { ok: false, restoredKind: 'none', bible, message: 'Versão não encontrada.' };
  }

  const now = new Date().toISOString();
  const nextVersions = studio.versoes.map((v) =>
    v.id === snapshotId ? { ...v, aprovacao: 'revertida' as const } : v
  );

  // 1. Structured JSON pillar restoration
  if (target.alvoTipo !== 'cena_livre' && RESTORABLE_PILLARS.has(target.alvo)) {
    try {
      const restoredData = JSON.parse(target.conteudoAnterior);
      return {
        ok: true,
        restoredKind: 'pilar',
        bible: {
          ...bible,
          [target.alvo]: restoredData,
          studio: {
            ...studio,
            versoes: nextVersions,
          },
          atualizadoEm: now,
        },
        message: `Capítulo "${target.alvo}" restaurado para a versão anterior.`,
      };
    } catch {
      // Fall through to free-text restoration if content is plain text
    }
  }

  // 2. Real free-text scene restoration (preserves original content and updates active scene/session state)
  const nextCenasLivres = {
    ...(studio.cenasLivresSalvas || {}),
    [target.alvo]: target.conteudoAnterior,
  };

  const matchSession = (s: { id: string; alvoTitulo: string }) =>
    (target.sessionId && s.id === target.sessionId) || s.alvoTitulo === target.alvo;

  const nextHistorico = studio.historicoSalas.map((s) =>
    matchSession(s) ? { ...s, status: 'revertida' as const } : s
  );

  const nextUltimaSala =
    studio.ultimaSalaRoteiristas && matchSession(studio.ultimaSalaRoteiristas)
      ? { ...studio.ultimaSalaRoteiristas, status: 'revertida' as const }
      : studio.ultimaSalaRoteiristas;

  return {
    ok: true,
    restoredKind: 'cena_livre',
    bible: {
      ...bible,
      studio: {
        ...studio,
        versoes: nextVersions,
        cenasLivresSalvas: nextCenasLivres,
        ultimaCenaRestaurada: {
          titulo: target.alvo,
          texto: target.conteudoAnterior,
          restauradaEm: now,
        },
        historicoSalas: nextHistorico,
        ultimaSalaRoteiristas: nextUltimaSala,
      },
      atualizadoEm: now,
    },
    message: `Cena "${target.alvo}" restaurada para o texto original na Sala de Roteiristas.`,
  };
}

export interface DiffLine {
  type: 'same' | 'removed' | 'added';
  text: string;
}

export function computeSimpleLineDiff(before: string, after: string): DiffLine[] {
  const aLines = (before || '').split('\n');
  const bLines = (after || '').split('\n');
  const result: DiffLine[] = [];
  const max = Math.max(aLines.length, bLines.length);

  for (let i = 0; i < max; i += 1) {
    const a = aLines[i];
    const b = bLines[i];
    if (a === b) {
      if (a !== undefined) result.push({ type: 'same', text: a });
    } else {
      if (a !== undefined) result.push({ type: 'removed', text: a });
      if (b !== undefined) result.push({ type: 'added', text: b });
    }
  }
  return result.slice(0, 120);
}

export function detectLocalRippleAlerts(
  changedArea: string,
  summary: string
): RippleAlert | null {
  const map: Record<string, { areas: string[]; explain: string; sev: 'critico' | 'medio' | 'baixo' }> = {
    mundo: {
      areas: ['personagens', 'episodios', 'trajes', 'cronica'],
      explain: 'Alterações nas regras do mundo podem afetar poderes, cenas de ação e coerência da crônica.',
      sev: 'critico',
    },
    personagens: {
      areas: ['episodios', 'trajes', 'prompts', 'cronica'],
      explain: 'Mudanças em personagens exigem revisar diálogos, paleta individual e referências visuais.',
      sev: 'medio',
    },
    trajes: {
      areas: ['cores', 'prompts', 'episodios'],
      explain: 'Mudança de traje impacta prompts travados, paleta e descrições visuais nos episódios.',
      sev: 'medio',
    },
    cores: {
      areas: ['trajes', 'prompts'],
      explain: 'Ajustes de paleta afetam consistência 60-30-10 e prompts visuais.',
      sev: 'baixo',
    },
    episodios: {
      areas: ['mundo', 'personagens', 'som'],
      explain: 'Alteração em episódio pode afetar continuidade temporal, arcos e ritmo sonoro.',
      sev: 'medio',
    },
  };

  const info = map[changedArea];
  if (!info) return null;

  return {
    id: `rip-loc-${Date.now()}`,
    criadoEm: new Date().toISOString(),
    origemAlteracao: `${changedArea}: ${summary}`.slice(0, 180),
    areasImpactadas: info.areas,
    explicacao: info.explain,
    severidade: info.sev,
    resolvido: false,
  };
}
