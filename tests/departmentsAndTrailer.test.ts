import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import { app } from '../server.ts';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import { EP1_KLING_STORYBOARD } from '../src/data/ep1KlingStoryboard.ts';
import {
  ENVIRONMENT_CATALOG_FULL,
  FULL_CAST_CATALOG,
  HAIR_CATALOG_GLOBAL,
  WARDROBE_CATALOG_FULL,
  createDefaultTrailerProject,
} from '../src/data/ultimaTelaDepartments.ts';
import { runCentralIntegridadeAudit } from '../src/utils/centralIntegridadeEngine.ts';
import { createInitialMasterCanonRegistry } from '../src/utils/centralIntegridadeSeed.ts';
import { AGENTS_BY_ID } from '../server/agentsRegistry.ts';
import { setServerLedgerLocks } from '../src/db/projectsRepo.ts';

const TEST_LOCK_ID = 'proj-vitest-dept-patch-lock';
const LOCKS_PATH = path.resolve(process.cwd(), 'data', 'server-locks.json');

afterAll(() => {
  try {
    if (fs.existsSync(LOCKS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCKS_PATH, 'utf-8')) as Record<string, string[]>;
      delete parsed[TEST_LOCK_ID];
      fs.writeFileSync(LOCKS_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
    }
  } catch {
    // ignore cleanup error
  }
});

describe('Blindagem Zero-Incoerência, Multi-Departamentos e Estúdio Trailer 9:16', () => {
  it('ULTIMA_TELA_BIBLE e EP1_KLING_STORYBOARD passam com zero falhas críticas determinísticas após correções na raiz', () => {
    const registroMestre = createInitialMasterCanonRegistry(ULTIMA_TELA_BIBLE);
    const audit = runCentralIntegridadeAudit({ bible: ULTIMA_TELA_BIBLE, registroMestre });
    const blockingAlerts = audit.problemasEncontrados.filter(
      (c) => c.gravidade === 'alta' || c.gravidade === 'media'
    );
    expect(blockingAlerts).toHaveLength(0);
    const t1Modules = audit.resultadosModulos.filter((m) => m.moduloId !== 'arcos_temporadas');
    expect(t1Modules.every((m) => m.status === 'APROVADO')).toBe(true);

    // Specific root fixes check
    const ep1Raw = JSON.stringify(ULTIMA_TELA_BIBLE.episodios[0]);
    const ep2Raw = JSON.stringify(ULTIMA_TELA_BIBLE.episodios[1]);
    const ep3Raw = JSON.stringify(ULTIMA_TELA_BIBLE.episodios[2]);
    expect(ep1Raw).toMatch(/5 anos|cinco anos/i);
    expect(ep2Raw).not.toMatch(/1,2 km/i);
    expect(ep3Raw.toLowerCase()).toContain('pulso frio de rafael');

    const sbRaw = JSON.stringify(EP1_KLING_STORYBOARD);
    expect(sbRaw.toLowerCase()).not.toContain('luva direita sem dedos');
    expect(sbRaw.toLowerCase()).not.toContain('fingerless');
    expect(sbRaw).not.toContain('sete anos');
  });

  it('motor determinístico detecta regressão de alcance >350m na Lina sem Colosso e retorno de luva sem dedos', () => {
    const broken = structuredClone(ULTIMA_TELA_BIBLE);
    broken.episodios[1].ganchoInicial =
      'Lina pressiona a palma no concreto e rastreia um único batedor a pé a 900 m.';
    broken.episodios[0].ganchoInicial =
      'Lina puxa sua luva sem dedos na ponta da ponte.';

    const audit = runCentralIntegridadeAudit({
      bible: broken,
      registroMestre: createInitialMasterCanonRegistry(broken),
    });

    const chaves = audit.problemasEncontrados.map((c) => c.causaChave);
    expect(chaves).toContain('lina_350m_sem_colosso');
    expect(chaves).toContain('continuidade_visual_luva_lina');
  });

  it('catálogos completos cobrem elenco (16+), cabelo global (1A-4C), 5 categorias de trajes e 8 ambientes', () => {
    expect(FULL_CAST_CATALOG.length).toBeGreaterThanOrEqual(16);
    expect(HAIR_CATALOG_GLOBAL.length).toBeGreaterThanOrEqual(12);
    expect(WARDROBE_CATALOG_FULL.length).toBeGreaterThanOrEqual(15);
    expect(ENVIRONMENT_CATALOG_FULL.length).toBeGreaterThanOrEqual(8);

    const hairIds = new Set(HAIR_CATALOG_GLOBAL.map((h) => h.id));
    const wardrobeIds = new Set(WARDROBE_CATALOG_FULL.map((w) => w.id));
    for (const member of FULL_CAST_CATALOG) {
      expect(hairIds.has(member.cabeloId)).toBe(true);
      expect(member.trajeIds.length).toBeGreaterThan(0);
      for (const tid of member.trajeIds) {
        expect(wardrobeIds.has(tid)).toBe(true);
      }
    }

    const curvatures = new Set(HAIR_CATALOG_GLOBAL.map((h) => h.curvaturaTextura));
    expect(curvatures.has('1A-1C Liso')).toBe(true);
    expect(curvatures.has('2A-2C Ondulado')).toBe(true);
    expect(curvatures.has('3A-3C Cacheado')).toBe(true);
    expect(curvatures.has('4A-4C Crespo')).toBe(true);
    expect(curvatures.has('Grisalho / Misto')).toBe(true);

    const wardrobeCats = new Set(WARDROBE_CATALOG_FULL.map((w) => w.categoria));
    expect(wardrobeCats.has('padronizado_comunidade')).toBe(true);
    expect(wardrobeCats.has('casual_familiar')).toBe(true);
    expect(wardrobeCats.has('rasgado_remendado')).toBe(true);
    expect(wardrobeCats.has('heroico_evolucao')).toBe(true);
    expect(wardrobeCats.has('torre_antagonista')).toBe(true);

    const trailer = createDefaultTrailerProject();
    expect(trailer.clips.length).toBeGreaterThanOrEqual(8);
    expect(trailer.clips.every((c) => c.duracaoSeg > 0 && c.promptKeyframe2D.length > 10)).toBe(true);
  });

  it('AGENTS_BY_ID registra os 5 novos departamentos especializados (19 agentes totais)', () => {
    expect(AGENTS_BY_ID.design_diretor).toBeDefined();
    expect(AGENTS_BY_ID.dept_cabelo).toBeDefined();
    expect(AGENTS_BY_ID.dept_trajes).toBeDefined();
    expect(AGENTS_BY_ID.dept_ambiente).toBeDefined();
    expect(AGENTS_BY_ID.dept_incoerencia).toBeDefined();
  });

  it('POST /api/v1/departments/apply-patch aplica correção cirúrgica com snapshot e bloqueia capítulos travados com HTTP 423', async () => {
    const draft = structuredClone(ULTIMA_TELA_BIBLE);
    draft.id = TEST_LOCK_ID;
    draft.episodios[1].ganchoInicial =
      'Lina pressiona a palma no concreto e capta vibração de batedor a pé a 900 m na rua.';

    // Unlocked apply succeeds and cleans up regression
    setServerLedgerLocks(TEST_LOCK_ID, []);
    const patchRes = await request(app)
      .post('/api/v1/departments/apply-patch')
      .send({
        bible: draft,
        proposal: {
          id: 'patch-test-lina',
          titulo: 'Ajustar alcance de Lina no Ep. 2 para <=350 m',
          categoria: 'poder_limite',
          gravidade: 'alta',
          episodioOuAlvo: 'Episódio 2 · Gancho',
          targetPath: {
            tipo: 'episodio_campo',
            episodioNumero: 2,
            campo: 'ganchoInicial',
          },
          regraCanonicaViolada: 'Alcance normal da Lina em alvo único é 350 m.',
          evidenciaTextoAntes: '900 m na rua',
          textoCorrigidoProposto: '320 m sob o asfalto',
          impactoEmOutrasCenas: 'Preserva o teto de 1,2 km para o Colosso no Ep. 5.',
        },
        executarSegundaChecagem: false,
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.bible.episodios[1].ganchoInicial).toContain('320 m sob o asfalto');
    expect(patchRes.body.snapshot.resumoMudanca).toContain('Ajustar alcance de Lina');
    expect(
      patchRes.body.auditAfter.problemasEncontrados.some(
        (c: { causaChave: string }) => c.causaChave === 'lina_350m_sem_colosso'
      )
    ).toBe(false);

    // Locked pillar rejects patch with HTTP 423 even if client sends travas: []
    setServerLedgerLocks(TEST_LOCK_ID, ['episodios']);
    const tampered = structuredClone(patchRes.body.bible);
    tampered.studio.travas = [];

    const lockedRes = await request(app)
      .post('/api/v1/departments/apply-patch')
      .send({
        bible: tampered,
        proposal: {
          id: 'patch-test-locked',
          titulo: 'Tentativa em capítulo travado',
          categoria: 'poder_limite',
          gravidade: 'alta',
          episodioOuAlvo: 'Episódio 2',
          targetPath: {
            tipo: 'episodio_campo',
            episodioNumero: 2,
            campo: 'ganchoInicial',
          },
          regraCanonicaViolada: 'Teste de trava',
          evidenciaTextoAntes: '320 m sob o asfalto',
          textoCorrigidoProposto: '400 m',
        },
      });

    expect(lockedRes.status).toBe(423);
    expect(lockedRes.body.error?.code).toBe('LOCKED_PILLAR_OR_GOVERNANCE');
  });
});
