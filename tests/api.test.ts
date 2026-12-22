import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import { app } from '../server.ts';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import { setServerLedgerLocks } from '../src/db/projectsRepo.ts';

const TEST_PROJECT_ID = 'proj-vitest-lock-check';
const LOCKS_PATH = path.resolve(process.cwd(), 'data', 'server-locks.json');

afterAll(() => {
  // Clean up synthetic test project lock from server ledger
  try {
    if (fs.existsSync(LOCKS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCKS_PATH, 'utf-8')) as Record<string, string[]>;
      delete parsed[TEST_PROJECT_ID];
      fs.writeFileSync(LOCKS_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
    }
  } catch {
    // ignore cleanup error
  }
});

describe('API Express & Contratos de Segurança (Supertest)', () => {
  it('GET /api/health responde 200 OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('bloqueia acesso não autenticado em /api/v1/projects e /locks com HTTP 401 estruturado', async () => {
    const resList = await request(app).get('/api/v1/projects');
    expect(resList.status).toBe(401);
    expect(resList.body.error?.code).toBe('UNAUTHORIZED');

    const resSave = await request(app)
      .put('/api/v1/projects/ultima-tela')
      .send({ bible: ULTIMA_TELA_BIBLE });
    expect(resSave.status).toBe(401);

    const resLocks = await request(app)
      .put('/api/v1/projects/ultima-tela/locks')
      .send({ lockedPillars: ['mundo'] });
    expect(resLocks.status).toBe(401);
  });

  it('impede alteração de capítulo travado no servidor mesmo quando o cliente adultera travas=[] (HTTP 423)', async () => {
    setServerLedgerLocks(TEST_PROJECT_ID, ['mundo']);

    const tamperedBible = {
      ...ULTIMA_TELA_BIBLE,
      id: TEST_PROJECT_ID,
      studio: {
        ...ULTIMA_TELA_BIBLE.studio,
        travas: [], // Tampered client payload attempting to strip locks
      },
    };

    const res = await request(app).post('/api/refine-pillar').send({
      bible: tamperedBible,
      projectId: TEST_PROJECT_ID,
      pillar: 'mundo',
      instruction: 'Adicione magia livre sem custo algum no mundo.',
    });

    expect(res.status).toBe(423);
    expect(res.body.locked).toBe(true);
  });

  it('rejeita payload inválido no refinamento cirúrgico com HTTP 400 (Zod)', async () => {
    const res = await request(app).post('/api/refine-pillar').send({
      bible: ULTIMA_TELA_BIBLE,
      pillar: 'capitulo_inexistente',
      instruction: 'Alterar algo',
    });
    expect(res.status).toBe(400);
  });

  it('POST /api/v1/continuity/analyze retorna grafo e achados determinísticos (200) e valida entrada (400)', async () => {
    const badRes = await request(app).post('/api/v1/continuity/analyze').send({ bible: {} });
    expect(badRes.status).toBe(400);

    const okRes = await request(app).post('/api/v1/continuity/analyze').send({
      bible: ULTIMA_TELA_BIBLE,
      targetArea: 'personagens',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.graph.nodesCount).toBeGreaterThan(10);
    expect(Array.isArray(okRes.body.impacts)).toBe(true);
  });

  it('POST /api/studio/search localiza elementos semânticos da franquia sem depender da IA', async () => {
    const res = await request(app).post('/api/studio/search').send({
      bible: ULTIMA_TELA_BIBLE,
      query: 'Henrique',
    });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.hits)).toBe(true);
    expect(res.body.hits.length).toBeGreaterThan(0);
  });
});
