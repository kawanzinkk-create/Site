import { describe, expect, it } from 'vitest';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import { EXAMPLE_BIBLE } from '../src/data/exampleBible.ts';
import { migrateAndHydrateProjects } from '../src/utils/projectHydration.ts';
import { createSnapshot, ensureStudioState, revertVersionSnapshot } from '../src/utils/studioVersioning.ts';
import { buildFranchiseExportPackage, parseAndValidateFranchiseImport } from '../src/utils/exportPortability.ts';
import type { FranchiseBible } from '../src/types.ts';

describe('Hidratação não destrutiva (Correção do Defeito A)', () => {
  it('NUNCA sobrescreve edições persistidas em A Última Tela com os dados da seed inicial', () => {
    const editedUltimaTela: FranchiseBible = {
      ...ULTIMA_TELA_BIBLE,
      logline: 'Logline editada manualmente pelo criador no celular e salva.',
      mundo: {
        ...ULTIMA_TELA_BIBLE.mundo,
        nomeDoMundo: 'Terra Subterrânea Revisada',
      },
      atualizadoEm: '2026-12-21T10:00:00.000Z',
    };

    const { projects, migrationsApplied } = migrateAndHydrateProjects(
      [editedUltimaTela],
      [ULTIMA_TELA_BIBLE, EXAMPLE_BIBLE]
    );

    const hydratedUltima = projects.find((p) => p.id === ULTIMA_TELA_BIBLE.id);
    expect(hydratedUltima).toBeDefined();
    expect(hydratedUltima?.logline).toBe('Logline editada manualmente pelo criador no celular e salva.');
    expect(hydratedUltima?.mundo.nomeDoMundo).toBe('Terra Subterrânea Revisada');
    expect(projects.some((p) => p.id === EXAMPLE_BIBLE.id)).toBe(true);
    expect(migrationsApplied.length).toBeGreaterThanOrEqual(1);
  });

  it('preenche apenas campos estritamente undefined sem apagar arrays personalizados', () => {
    const partialSaved = {
      ...ULTIMA_TELA_BIBLE,
      canonBloco1: undefined,
      personagens: [ULTIMA_TELA_BIBLE.personagens[0]],
    } as unknown as FranchiseBible;

    const { projects } = migrateAndHydrateProjects([partialSaved], [ULTIMA_TELA_BIBLE]);
    const hydrated = projects.find((p) => p.id === ULTIMA_TELA_BIBLE.id);
    expect(hydrated?.personagens).toHaveLength(1);
    expect(hydrated?.canonBloco1).toBeDefined();
  });
});

describe('Versionamento e reversão real de pilares e cenas livres', () => {
  it('restaura pilar estruturado (JSON) ao texto anterior', () => {
    const originalWorld = { ...EXAMPLE_BIBLE.mundo };
    const modifiedWorld = { ...originalWorld, nomeDoMundo: 'Mundo Alterado Por Teste' };

    const snap = createSnapshot({
      autor: 'Teste',
      alvo: 'mundo',
      resumoMudanca: 'Alteração de nome do mundo',
      conteudoAnterior: JSON.stringify(originalWorld, null, 2),
      conteudoNovo: JSON.stringify(modifiedWorld, null, 2),
      aprovacao: 'aprovada',
    });

    const bibleWithEdit: FranchiseBible = {
      ...EXAMPLE_BIBLE,
      mundo: modifiedWorld,
      studio: {
        ...ensureStudioState(EXAMPLE_BIBLE),
        versoes: [snap],
      },
    };

    const result = revertVersionSnapshot(bibleWithEdit, snap.id);
    expect(result.ok).toBe(true);
    expect(result.restoredKind).toBe('pilar');
    expect(result.bible.mundo.nomeDoMundo).toBe(originalWorld.nomeDoMundo);
  });

  it('restaura cena em texto livre preservando o original e sincronizando a Sala de Roteiristas', () => {
    const originalText = 'Caio segura a lanterna quebrada no túnel escuro.';
    const editedText = 'Caio acende um tablet holográfico no túnel iluminado.';

    const snap = createSnapshot({
      autor: 'Sala de Roteiristas IA',
      alvo: 'Ep. 1 — Cena do Túnel',
      alvoTipo: 'cena_livre',
      sessionId: 'room-1',
      resumoMudanca: 'Revisão dramática',
      conteudoAnterior: originalText,
      conteudoNovo: editedText,
      aprovacao: 'aprovada',
    });

    const bibleWithScene: FranchiseBible = {
      ...EXAMPLE_BIBLE,
      studio: {
        ...ensureStudioState(EXAMPLE_BIBLE),
        versoes: [snap],
        cenasLivresSalvas: { 'Ep. 1 — Cena do Túnel': editedText },
      },
    };

    const result = revertVersionSnapshot(bibleWithScene, snap.id);
    expect(result.ok).toBe(true);
    expect(result.restoredKind).toBe('cena_livre');
    expect(result.bible.studio?.cenasLivresSalvas?.['Ep. 1 — Cena do Túnel']).toBe(originalText);
    expect(result.bible.studio?.ultimaCenaRestaurada?.texto).toBe(originalText);
  });
});

describe('Exportação e reimportação JSON completa', () => {
  it('preserva estrutura completa, memória e relações na ida e volta', () => {
    const preparedBible: FranchiseBible = {
      ...ULTIMA_TELA_BIBLE,
      studio: ensureStudioState(ULTIMA_TELA_BIBLE),
    };
    const pkg = buildFranchiseExportPackage(preparedBible);
    const jsonString = JSON.stringify(pkg);
    const parsed = parseAndValidateFranchiseImport(jsonString);

    expect(parsed.ok).toBe(true);
    expect(parsed.bible?.id).toBe(ULTIMA_TELA_BIBLE.id);
    expect(parsed.bible?.personagens.length).toBe(ULTIMA_TELA_BIBLE.personagens.length);
    expect(parsed.bible?.episodios.length).toBe(ULTIMA_TELA_BIBLE.episodios.length);
    expect(parsed.bible?.studio?.memoria.length).toBeGreaterThan(0);
  });
});
