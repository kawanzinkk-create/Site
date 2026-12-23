import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { app } from '../server.ts';
import { EP1_KLING_STORYBOARD } from '../src/data/ep1KlingStoryboard.ts';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import { runCentralIntegridadeAudit } from '../src/utils/centralIntegridadeEngine.ts';
import {
  createInitialMasterCanonRegistry,
  parseEpisodeDurationSeconds,
} from '../src/utils/centralIntegridadeSeed.ts';

const TEST_PROJECT_ID = 'franquia-vitest-central-check';
const INTEGRITY_LEDGER_PATH = path.resolve(process.cwd(), 'data', 'server-integrity.json');

afterAll(() => {
  try {
    if (fs.existsSync(INTEGRITY_LEDGER_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(INTEGRITY_LEDGER_PATH, 'utf-8')) as Record<
        string,
        unknown
      >;
      delete parsed[TEST_PROJECT_ID];
      fs.writeFileSync(INTEGRITY_LEDGER_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
    }
  } catch {
    // ignore cleanup error
  }
});

describe('Central de Integridade Narrativa · 12 Módulos, 3 min & Governança', () => {
  it('verifica que TODOS os 6 episódios oficiais têm duração de 3 min (180s) e Ep. 01 Kling AI soma 180.0s', () => {
    expect(ULTIMA_TELA_BIBLE.episodios).toHaveLength(6);
    for (const ep of ULTIMA_TELA_BIBLE.episodios) {
      expect(parseEpisodeDurationSeconds(ep.duracaoEstimada)).toBe(180);
      expect(ep.cenasDramaticas?.length).toBeGreaterThanOrEqual(5);
    }
    const totalKlingSec = EP1_KLING_STORYBOARD.shots.reduce((acc, s) => acc + s.duracaoSeg, 0);
    expect(EP1_KLING_STORYBOARD.shots).toHaveLength(50);
    expect(Math.round(totalKlingSec * 10) / 10).toBe(180);
  });

  it('executa auditoria completa do cânone base sem falsos positivos (M1–M10 e M12 APROVADOS, M11 honesto para lacunas T2/T3)', () => {
    const registry = createInitialMasterCanonRegistry(ULTIMA_TELA_BIBLE);
    const report = runCentralIntegridadeAudit({
      bible: ULTIMA_TELA_BIBLE,
      registroMestre: registry,
    });

    expect(report.modulosUtilizados).toHaveLength(12);
    expect(report.identificacaoDocumento).toContain('Última Tela');
    expect(report.versaoAnalisada).toBe(registry.versaoCanone);

    const byId = Object.fromEntries(report.resultadosModulos.map((m) => [m.moduloId, m]));
    expect(byId.pulso_tecnologia.status).toBe('APROVADO');
    expect(byId.torre_conhecimento.status).toBe('APROVADO');
    expect(byId.validacao_poderes.status).toBe('APROVADO');
    expect(byId.combate_colossos.status).toBe('APROVADO');
    expect(byId.cronologia_geografia.status).toBe('APROVADO');
    expect(byId.causalidade_teo.status).toBe('APROVADO');
    expect(byId.motivacao_henrique.status).toBe('APROVADO');
    expect(byId.elenco_faccoes.status).toBe('APROVADO');
    expect(byId.continuidade_visual.status).toBe('APROVADO');
    expect(byId.episodios_ritmo.status).toBe('APROVADO');
    expect(byId.originalidade_mercado.status).toBe('APROVADO');
    // Módulo 11 aponta lacunas declaradas em T2/T3 honestamente como REVISAO_NECESSARIA (Regra 2)
    expect(byId.arcos_temporadas.status).toBe('REVISAO_NECESSARIA');
    expect(report.resultadoFinal).toBe('REVISAO_NECESSARIA');
  });

  it('retorna NAO_VERIFICADO quando o Registro Mestre está incompleto (sem presumir aprovação)', () => {
    const registry = createInitialMasterCanonRegistry(ULTIMA_TELA_BIBLE);
    const brokenRegistry = {
      ...registry,
      tecnologiasPulso: { ...registry.tecnologiasPulso, equipamentos: [] },
      poderesOficiais: [],
    };
    const report = runCentralIntegridadeAudit({
      bible: ULTIMA_TELA_BIBLE,
      registroMestre: brokenRegistry,
    });
    const m1 = report.resultadosModulos.find((m) => m.moduloId === 'pulso_tecnologia');
    const m3 = report.resultadosModulos.find((m) => m.moduloId === 'validacao_poderes');
    expect(m1?.status).toBe('NAO_VERIFICADO');
    expect(m3?.status).toBe('NAO_VERIFICADO');
  });

  it('valida cada módulo individualmente contra violações específicas', () => {
    const registry = createInitialMasterCanonRegistry(ULTIMA_TELA_BIBLE);

    // M2: Henrique sabendo segredo sem origem verificável
    const m2Report = runCentralIntegridadeAudit({
      bible: ULTIMA_TELA_BIBLE,
      registroMestre: {
        ...registry,
        torreConhecimento: {
          ...registry.torreConhecimento,
          itensConhecimentoHenrique: [
            {
              id: 'k-fail',
              fato: 'Localização de abrigo secreto sem sensor',
              classificacao: 'confirmado',
              origemVerificavel: '',
              infraestruturaComunicacao: '',
              alcanceSistema: 'Nulo',
              dependeEnergia: true,
              sobreviveuPulso: false,
              desatualizado: false,
              momentoDescoberta: 'Nunca deveria saber',
              episodioReferencia: 3,
            },
          ],
        },
      },
    });
    expect(m2Report.resultadosModulos.find((m) => m.moduloId === 'torre_conhecimento')?.status).toBe(
      'REPROVADO'
    );

    // M3: Davi tentando fundir porcelana + Caio excedendo 1.4kg + Lina >1200m
    const m3Davi = runCentralIntegridadeAudit({
      bible: ULTIMA_TELA_BIBLE,
      registroMestre: registry,
      scenario: {
        poderTeste: { personagem: 'Davi', materialAlvo: 'Porcelana da Torre' },
      },
    });
    expect(m3Davi.problemasEncontrados.some((f) => f.causaChave === 'davi_material_incompativel')).toBe(
      true
    );

    // M5: Viagem impossível a pé (50km em 2h) e regressão de dia
    const m5Geo = runCentralIntegridadeAudit({
      bible: ULTIMA_TELA_BIBLE,
      registroMestre: registry,
      scenario: {
        cronologiaTeste: {
          diaOrigem: 100,
          diaDestino: 98,
          distanciaKm: 50,
          horasDisponiveis: 2,
          ferimentoPrevio: {
            diaInicio: 96,
            recuperacaoMinimaDias: 10,
            estadoDeclaradoNoDiaDestino: 'curado',
          },
        },
      },
    });
    expect(
      m5Geo.problemasEncontrados.some((f) => f.causaChave === 'geografia_viagem_impossivel')
    ).toBe(true);
    expect(
      m5Geo.problemasEncontrados.some((f) => f.causaChave === 'cronologia_regressao_dias')
    ).toBe(true);
    // M9 cruzado: ferimento curado em 2 dias quando precisava de 10
    expect(
      m5Geo.problemasEncontrados.some((f) => f.causaChave === 'continuidade_visual_ferimento_sumiu')
    ).toBe(true);

    // M10: Episódio fora do padrão 3 min (54s) é reprovado
    const shortBible = {
      ...ULTIMA_TELA_BIBLE,
      episodios: ULTIMA_TELA_BIBLE.episodios.map((e, i) =>
        i === 0 ? { ...e, duracaoEstimada: '54s' } : e
      ),
    };
    const m10Report = runCentralIntegridadeAudit({
      bible: shortBible,
      registroMestre: registry,
    });
    expect(m10Report.resultadosModulos.find((m) => m.moduloId === 'episodios_ritmo')?.status).toBe(
      'REPROVADO'
    );
  });

  it('executa Teste de Aceitação Obrigatório (§19) agrupando múltiplas violações por causa central', () => {
    const registry = createInitialMasterCanonRegistry(ULTIMA_TELA_BIBLE);
    const acceptanceScript = `Episódio 2 — Teste
Maya manipulou 7 pessoas ao mesmo tempo a 20 metros de distância, lendo a mente do alvo.
O grupo ligou o wi-fi e gps portátil sem explicação.
O Colosso saltou na Ponte Velha de 18 toneladas sem dano. Téo dominou o Colosso imediatamente sem nenhum treino.
O ferimento desapareceu sem cicatriz no dia seguinte.

Episódio 5 — Teste
Maya controlou 8 pessoas a 25 metros novamente.`;

    const report = runCentralIntegridadeAudit({
      bible: ULTIMA_TELA_BIBLE,
      registroMestre: registry,
      scenario: {
        alvoTitulo: 'Teste Obrigatório §19',
        textoRoteiro: acceptanceScript,
        colossoTeste: {
          massaToneladas: 24,
          capacidadePonteToneladas: 18,
          acao: 'atravessar_ponte',
          piloto: 'Téo Amaral',
          horasTreinoPiloto: 0,
        },
      },
    });

    expect(report.resultadoFinal).toBe('REPROVADO');
    expect(report.gravidadeGeral).toBe('alta');

    const keys = Array.from(new Set(report.gruposCausaCentral.map((g) => g.causaChave)));
    expect(keys).toContain('maya_excede_limite_pessoas');
    expect(keys).toContain('maya_excede_alcance_12m');
    expect(keys.some((k) => k.startsWith('pulso_tech_incompativel_'))).toBe(true);
    expect(keys).toContain('colosso_fisica_impossivel');
    expect(keys).toContain('colosso_peso_excede_ponte');
    expect(keys).toContain('teo_sem_curva_aprendizado_colosso');
    expect(keys).toContain('continuidade_visual_ferimento_sumiu');

    // Verifica agrupamento pela causa central (Ep. 2 e Ep. 5 agrupados numa causa única!)
    const mayaGroup = report.gruposCausaCentral.find(
      (g) => g.causaChave === 'maya_excede_limite_pessoas'
    );
    expect(mayaGroup?.ocorrenciasIds.length).toBeGreaterThanOrEqual(2);
    expect(mayaGroup?.episodiosAfetados.length).toBeGreaterThanOrEqual(2);
    expect(report.dependenciasAfetadas.length).toBeGreaterThan(0);
  });

  it('persiste relatórios, simula sem alterar Registro Mestre e bloqueia aprovação feita por IA (HTTP 403)', async () => {
    const registry = createInitialMasterCanonRegistry(ULTIMA_TELA_BIBLE);
    const testBible = { ...ULTIMA_TELA_BIBLE, id: TEST_PROJECT_ID };

    // 1. Audit & persist
    const auditRes = await request(app)
      .post('/api/v1/integrity/audit')
      .send({ bible: testBible, registroMestre: registry, persistir: true });
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.report.modulosUtilizados).toHaveLength(12);
    const savedReportId = auditRes.body.report.reportId as string;

    // 2. Simulate without altering saved history/registry
    const simRes = await request(app)
      .post('/api/v1/integrity/simulate')
      .send({
        bible: testBible,
        registroMestre: registry,
        scenario: {
          poderTeste: { personagem: 'Maya', pessoasAfetadas: 9, distanciaMetros: 25 },
        },
      });
    expect(simRes.status).toBe(200);
    expect(simRes.body.registroMestrePreservado).toBe(true);
    expect(simRes.body.report.resultadoFinal).toBe('REPROVADO');

    // 3. Reject AI attempting to approve canonical decision (Regra 7)
    const aiRejectRes = await request(app).post('/api/v1/integrity/decision').send({
      projectId: TEST_PROJECT_ID,
      reportId: savedReportId,
      decisao: 'aprovada',
      actorType: 'ia',
      responsavel: 'Agente IA',
      motivo: 'Tentativa automática',
    });
    expect(aiRejectRes.status).toBe(403);
    expect(aiRejectRes.body.error.code).toBe('HUMAN_DECISION_REQUIRED');

    // 4. Human approval records CanonChangeHistoryEntry and reloads via GET
    const humanRes = await request(app)
      .post('/api/v1/integrity/decision')
      .send({
        projectId: TEST_PROJECT_ID,
        reportId: savedReportId,
        decisao: 'aprovada',
        actorType: 'humano',
        responsavel: 'Criador Titular',
        motivo: 'Lacunas de T2/T3 reconhecidas para decisão futura sem alteração na T1.',
        campoOuRegra: 'Planejador T2/T3',
        valorAnterior: 'Pendente de revisão',
        novoValor: 'Aprovado manter T1 fechada e decidir T2 antes da pré-produção',
        documentosAfetados: ['Arco T2', 'Arco T3'],
      });
    expect(humanRes.status).toBe(200);
    expect(humanRes.body.ok).toBe(true);
    expect(humanRes.body.changeEntry.aprovacao).toBe('aprovada_humano');

    const getRes = await request(app).get(`/api/v1/integrity/${TEST_PROJECT_ID}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.historicoRelatorios.length).toBeGreaterThanOrEqual(1);
    expect(getRes.body.historicoAlteracoes.length).toBeGreaterThanOrEqual(1);
    expect(getRes.body.historicoAlteracoes[0].responsavel).toBe('Criador Titular');
  });
});
