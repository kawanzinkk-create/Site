import { describe, expect, it } from 'vitest';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import { EXAMPLE_BIBLE } from '../src/data/exampleBible.ts';
import type { FranchiseBible } from '../src/types.ts';
import {
  buildHomeDashboardMetrics,
  formatPtBrDate,
  formatPtBrDateTime,
  formatToneLabel,
  ULTIMA_TELA_ID,
} from '../src/utils/homeMetrics.ts';
import { createEmptyStudioState } from '../src/utils/studioVersioning.ts';

function cloneUltimaTela(overrides?: Partial<FranchiseBible>): FranchiseBible {
  return {
    ...structuredClone(ULTIMA_TELA_BIBLE),
    ...overrides,
  };
}

describe('buildHomeDashboardMetrics — dados reais e estados vazios', () => {
  it('retorna estado vazio honesto quando não há projetos', () => {
    const res = buildHomeDashboardMetrics([], '');

    expect(res.activeProjectsCount).toBe(0);
    expect(res.pending.total).toBe(0);
    expect(res.awaitingReview.total).toBe(0);
    expect(res.recentActivities).toEqual([]);
    expect(res.totalActivityEvents).toBe(0);
    expect(res.featuredProject).toBeNull();
    expect(res.secondaryProjects).toEqual([]);
  });

  it('prioriza A Última Tela como projeto em destaque mesmo se outro projeto estiver selecionado', () => {
    const res = buildHomeDashboardMetrics([EXAMPLE_BIBLE, ULTIMA_TELA_BIBLE], EXAMPLE_BIBLE.id);

    expect(res.activeProjectsCount).toBe(2);
    expect(res.featuredProject?.id).toBe(ULTIMA_TELA_ID);
    expect(res.featuredProject?.title).toBe('A Última Tela');
    expect(res.featuredProject?.isUltimaTela).toBe(true);
    expect(res.featuredProject?.episodesCount).toBe(ULTIMA_TELA_BIBLE.episodios.length);
    expect(res.featuredProject?.charactersCount).toBe(ULTIMA_TELA_BIBLE.personagens.length);
    expect(res.secondaryProjects).toHaveLength(1);
    expect(res.secondaryProjects[0].id).toBe(EXAMPLE_BIBLE.id);
  });

  it('nunca inventa eventos de atividade quando projetos não possuem histórico real', () => {
    const cleanProject = cloneUltimaTela({
      ultimaAuditoria: undefined,
      studio: createEmptyStudioState(),
    });

    const res = buildHomeDashboardMetrics([cleanProject], cleanProject.id);

    expect(res.recentActivities).toEqual([]);
    expect(res.totalActivityEvents).toBe(0);
    expect(res.pending.total).toBe(0);
    expect(res.featuredProject?.lastActivitySource).toBe('atualizado_em');
  });

  it('soma exatamente pendências reais de auditoria, alertas, sala, produção e versões', () => {
    const studio = createEmptyStudioState();
    studio.alertasImpacto = [
      {
        id: 'rip-1',
        criadoEm: '2026-12-22T02:00:00.000Z',
        origemAlteracao: 'Regra de energia revisada',
        areasImpactadas: ['mundo'],
        explicacao: 'Impacto em cenas do Ep 1',
        severidade: 'critico',
        resolvido: false,
      },
      {
        id: 'rip-2',
        criadoEm: '2026-12-21T10:00:00.000Z',
        origemAlteracao: 'Cor ajustada',
        areasImpactadas: ['cores'],
        explicacao: 'Já verificado',
        severidade: 'baixo',
        resolvido: true,
      },
    ];
    studio.versoes = [
      {
        id: 'ver-1',
        criadoEm: '2026-12-22T03:00:00.000Z',
        autor: 'Criador',
        alvo: 'mundo',
        resumoMudanca: 'Ajuste no limite do Pulso Branco',
        conteudoAnterior: '{}',
        conteudoNovo: '{}',
        aprovacao: 'pendente',
      },
      {
        id: 'ver-2',
        criadoEm: '2026-12-20T03:00:00.000Z',
        autor: 'Criador',
        alvo: 'cores',
        resumoMudanca: 'Versão aprovada',
        conteudoAnterior: '{}',
        conteudoNovo: '{}',
        aprovacao: 'aprovada',
      },
    ];
    studio.historicoSalas = [
      {
        id: 'sala-1',
        criadoEm: '2026-12-22T01:00:00.000Z',
        alvoTitulo: 'Cena da ponte',
        cenaOriginal: 'Texto',
        objetivo: 'Aumentar tensão',
        criticas: [],
        versaoSintetizada: 'Texto v2',
        resumoMelhorias: [],
        decisoesPreservadas: [],
        divergenciasAbertas: [],
        status: 'pendente',
      },
    ];
    studio.ultimoPlanoProducao = {
      id: 'prod-1',
      criadoEm: '2026-12-22T00:30:00.000Z',
      resumoExecutivo: 'Plano inicial',
      etapas: [],
      tarefas: [
        {
          id: 't1',
          fase: 'Pré',
          titulo: 'Fechar bíblia visual',
          responsavelPerfil: 'Diretor de Arte',
          dependencias: [],
          complexidade: 'alta',
          estimativa: '3 dias',
          recursosNecessarios: [],
          status: 'pendente',
        },
        {
          id: 't2',
          fase: 'Pré',
          titulo: 'Validar elenco',
          responsavelPerfil: 'Showrunner',
          dependencias: [],
          complexidade: 'media',
          estimativa: '2 dias',
          recursosNecessarios: [],
          status: 'bloqueada',
        },
        {
          id: 't3',
          fase: 'Pré',
          titulo: 'Briefing inicial',
          responsavelPerfil: 'Criador',
          dependencias: [],
          complexidade: 'baixa',
          estimativa: '1 dia',
          recursosNecessarios: [],
          status: 'concluida',
        },
      ],
      impedimentosCriticos: [],
      planoEpisodios: [],
      orcamentoConceitual: 'N/A',
    };

    const project = cloneUltimaTela({
      studio,
      ultimaAuditoria: {
        geradoEm: '2026-12-22T03:30:00.000Z',
        modo: 'franquia',
        resumoExecutivo: '1 achado aberto',
        diagnosticoLinguagem: 'Tom consistente',
        pontosFortes: [],
        achados: [
          {
            id: 'a1',
            gravidade: 'critico',
            categoria: 'contradicao',
            titulo: 'Falta custo no Ep 2',
            ondeAparece: 'Episódio 2',
            trechosEmConflito: ['Trecho X'],
            explicacao: 'Uso sem custo explícito',
            sugestaoCorrecao: 'Explicitar custo',
            alvoCampo: 'episodios',
            status: 'aberto',
          },
          {
            id: 'a2',
            gravidade: 'medio',
            categoria: 'linguagem',
            titulo: 'Gancho longo',
            ondeAparece: 'Episódio 1',
            trechosEmConflito: ['Trecho Y'],
            explicacao: 'Gancho passa de 2 segundos',
            sugestaoCorrecao: 'Encurtar',
            alvoCampo: 'episodios',
            status: 'aplicado',
          },
        ],
      },
    });

    const res = buildHomeDashboardMetrics([project], project.id);

    expect(res.pending.auditFindingsOpen).toBe(1);
    expect(res.pending.rippleAlertsOpen).toBe(1);
    expect(res.pending.writersRoomPending).toBe(1);
    expect(res.pending.productionTasksPending).toBe(2);
    expect(res.pending.versionSnapshotsPending).toBe(1);
    expect(res.pending.total).toBe(6);
    expect(res.pending.primaryTarget?.tab).toBe('auditor');
  });

  it('ordena atividades reais em ordem cronológica decrescente com origem, projeto e data', () => {
    const studio = createEmptyStudioState();
    studio.governanca = {
      records: [
        {
          id: 'gov-1',
          projectId: ULTIMA_TELA_ID,
          department: 'mundo',
          targetType: 'regra_mundo',
          targetId: 'pilar:mundo',
          title: '01. Mundo & Regras',
          state: 'EM_REVISAO',
          version: 1,
          reviewNotes: [],
          createdBy: 'Criador',
          updatedBy: 'Criador',
          createdAt: '2026-12-21T10:00:00.000Z',
          updatedAt: '2026-12-22T04:00:00.000Z',
          stateEnteredAt: '2026-12-22T04:00:00.000Z',
          justification: 'Pronto para revisão',
          sourceMetadata: {},
          lockVersion: 2,
          needsReview: false,
        },
      ],
      transitions: [
        {
          id: 'tr-1',
          recordId: 'gov-1',
          projectId: ULTIMA_TELA_ID,
          fromState: 'RASCUNHO',
          toState: 'EM_REVISAO',
          versionInvolved: 1,
          actorUid: 'u1',
          actorName: 'Criador',
          actorType: 'humano',
          justification: 'Enviado para avaliação formal',
          origin: 'Estúdio',
          validationResult: 'permitida',
          createdAt: '2026-12-22T04:00:00.000Z',
        },
      ],
    };
    studio.versoes = [
      {
        id: 'ver-older',
        criadoEm: '2026-12-22T02:00:00.000Z',
        autor: 'Criador',
        alvo: 'mundo',
        resumoMudanca: 'Ajuste anterior',
        conteudoAnterior: '',
        conteudoNovo: '',
        aprovacao: 'aprovada',
      },
    ];

    const project = cloneUltimaTela({ studio });
    const res = buildHomeDashboardMetrics([project], project.id);

    expect(res.totalActivityEvents).toBe(2);
    expect(res.recentActivities[0].kind).toBe('governanca');
    expect(res.recentActivities[0].title).toBe('Rascunho → Em revisão');
    expect(res.recentActivities[0].projectId).toBe(ULTIMA_TELA_ID);
    expect(res.recentActivities[0].projectTitle).toBe('A Última Tela');
    expect(res.recentActivities[0].areaLabel).toBe('05. Mundo');
    expect(res.recentActivities[1].kind).toBe('versao');
    expect(res.featuredProject?.lastActivitySource).toBe('evento');
    expect(res.featuredProject?.lastActivityAt).toBe('2026-12-22T04:00:00.000Z');
    expect(res.awaitingReview.inFormalReview).toBe(1);
    expect(res.awaitingReview.total).toBe(1);
  });

  it('respeita limite maxActivities e formata datas/tons com segurança', () => {
    const studio = createEmptyStudioState();
    studio.versoes = Array.from({ length: 5 }, (_, i) => ({
      id: `v-${i}`,
      criadoEm: `2026-12-22T0${i}:00:00.000Z`,
      autor: 'Criador',
      alvo: 'mundo',
      resumoMudanca: `Mudança ${i}`,
      conteudoAnterior: '',
      conteudoNovo: '',
      aprovacao: 'aprovada' as const,
    }));

    const project = cloneUltimaTela({ studio });
    const res = buildHomeDashboardMetrics([project], project.id, { maxActivities: 3 });

    expect(res.totalActivityEvents).toBe(5);
    expect(res.recentActivities).toHaveLength(3);
    expect(res.recentActivities[0].id).toContain('v-4');
    expect(formatPtBrDate(null)).toBe('Sem data');
    expect(formatPtBrDateTime('data-invalida')).toBe('Sem registro');
    expect(formatToneLabel('fantasia-epica')).toBe('Fantasia Épica');
  });
});
