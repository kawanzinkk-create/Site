import { describe, expect, it } from 'vitest';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import {
  computeDepartmentsBadge,
  computeIntegrityBadge,
  computePromptsBadge,
  computeTrailerBadge,
} from '../src/utils/statusBadges.ts';
import { runCentralIntegridadeAudit } from '../src/utils/centralIntegridadeEngine.ts';
import { createInitialMasterCanonRegistry } from '../src/utils/centralIntegridadeSeed.ts';

describe('Bloco 4 — Status badges calculados a partir de dados reais', () => {
  it('Central de Integridade muda de "sem dados" para contagem real após auditoria', () => {
    const emptyBible = structuredClone(ULTIMA_TELA_BIBLE);
    if (emptyBible.studio) {
      delete emptyBible.studio.centralIntegridade;
    }

    const before = computeIntegrityBadge(emptyBible);
    expect(before.label).toBe('sem dados');
    expect(before.hasData).toBe(false);

    const report = runCentralIntegridadeAudit({
      bible: emptyBible,
      registroMestre: createInitialMasterCanonRegistry(emptyBible),
    });

    const afterBible = structuredClone(emptyBible);
    afterBible.studio = {
      ...(afterBible.studio!),
      centralIntegridade: {
        registroMestre: createInitialMasterCanonRegistry(emptyBible),
        ultimoRelatorio: report,
        historicoRelatorios: [report],
        historicoAlteracoes: [],
      },
    };

    const after = computeIntegrityBadge(afterBible);
    expect(after.hasData).toBe(true);
    expect(after.label).not.toBe('sem dados');
    expect(after.label).not.toBe(before.label);
  });

  it('Departamentos, Trailer e Prompts refletem dados reais e "sem dados" quando vazios', () => {
    const bare = structuredClone(ULTIMA_TELA_BIBLE);
    bare.prompts = [];
    if (bare.studio) {
      bare.studio.varredurasIncoerencia = [];
      bare.studio.versoes = [];
      delete bare.studio.trailerProjeto;
      delete bare.studio.centralIntegridade;
    }

    expect(computeDepartmentsBadge(bare).label).toBe('sem dados');
    expect(computeTrailerBadge(bare).label).toBe('sem dados');
    expect(computePromptsBadge(bare).label).toBe('sem dados');

    const withVersion = structuredClone(bare);
    withVersion.studio = {
      memoria: [],
      versoes: [
        {
          id: 'snap-1',
          criadoEm: new Date().toISOString(),
          autor: 'Teste',
          alvo: 'Episódio 1',
          alvoTipo: 'pilar',
          resumoMudanca: 'Ajuste real',
          conteudoAnterior: 'antes',
          conteudoNovo: 'depois',
          aprovacao: 'aprovada',
        },
      ],
      travas: [],
      alertasImpacto: [],
      referenciasVisuais: [],
      ultimasAnalisesAgentes: [],
      analisesPersonagens: [],
      simulacoesPersonagens: [],
      relatoriosVisuais: [],
      pesquisas: [],
      simulacoesPublico: [],
      automacaoAgentes: {},
      historicoSalas: [],
    };
    expect(computeDepartmentsBadge(withVersion).label).toContain('1 patch(es) aplicado(s)');
  });
});
