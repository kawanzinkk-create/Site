import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import type { GoogleGenAI } from '@google/genai';
import { app } from '../server.ts';
import { withRetry, isRateLimitOrQuotaError } from '../server/studioStore.ts';
import { registerStudioRoutes } from '../server/studioRoutes.ts';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';

describe('Bloco 1 — Fallback imediato em HTTP 429 (sem retries)', () => {
  it('withRetry não faz retry em erro 429 / RESOURCE_EXHAUSTED', async () => {
    let attempts = 0;
    let retries = 0;

    await expect(
      withRetry(
        async () => {
          attempts += 1;
          const err = Object.assign(new Error('RESOURCE_EXHAUSTED: quota exceeded'), { status: 429 });
          throw err;
        },
        () => {
          retries += 1;
        }
      )
    ).rejects.toThrow(/RESOURCE_EXHAUSTED/);

    expect(attempts).toBe(1);
    expect(retries).toBe(0);
    expect(isRateLimitOrQuotaError({ status: 429, message: 'Too Many Requests' })).toBe(true);
  });

  it('POST /api/studio/run-agent cai imediatamente para motor local em 429 (mock apenas no teste)', async () => {
    const prevKey = process.env['GEMINI_API_KEY'];
    process.env['GEMINI_API_KEY'] = 'test-key-for-429-simulation';

    let providerCalls = 0;
    const fake429Ai = {
      interactions: {
        create: async () => {
          providerCalls += 1;
          throw Object.assign(new Error('RESOURCE_EXHAUSTED: Daily quota 20/20 reached'), {
            status: 429,
          });
        },
      },
    } as unknown as GoogleGenAI;

    const testApp = express();
    testApp.use(express.json({ limit: '5mb' }));
    registerStudioRoutes(testApp, {
      ai: fake429Ai,
      modelId: 'gemini-helium',
      safeParseJson: (raw) => JSON.parse(raw || '{}'),
      formatApiError: (err) => ({
        status: (err as { status?: number })?.status || 500,
        message: err instanceof Error ? err.message : 'erro',
      }),
    });

    try {
      const res = await request(testApp)
        .post('/api/studio/run-agent')
        .send({
          agentId: 'continuidade',
          bible: { ...ULTIMA_TELA_BIBLE, id: `test-429-${Date.now()}` },
          bypassCache: true,
        });

      expect(res.status).toBe(200);
      expect(providerCalls).toBe(1);
      expect(res.body.executionMode).toBe('local');
      expect(typeof res.body.modeNotice).toBe('string');
      expect(res.body.modeNotice.length).toBeGreaterThan(10);
      expect(JSON.stringify(res.body)).not.toContain('Daily quota 20/20 reached');
      expect(res.body.result?.agentId).toBe('continuidade');
    } finally {
      if (prevKey === undefined) {
        delete process.env['GEMINI_API_KEY'];
      } else {
        process.env['GEMINI_API_KEY'] = prevKey;
      }
    }
  });
});

describe('Bloco 2 — POST /api/v1/departments/apply-patches-batch', () => {
  it('rejeita corpo inválido com HTTP 400', async () => {
    const res = await request(app)
      .post('/api/v1/departments/apply-patches-batch')
      .send({ invalid: true });

    expect(res.status).toBe(400);
    expect(res.body.error?.code).toBe('INVALID_PATCH_BATCH_PAYLOAD');
  });

  it('aplica patch válido com resultado real e executionMode local', async () => {
    const bible = structuredClone(ULTIMA_TELA_BIBLE);
    const ep1 = bible.episodios[0];
    const textoAntes = ep1.ganchoInicial;
    const textoDepois = `${textoAntes} [Revisão técnica aplicada]`;

    const res = await request(app)
      .post('/api/v1/departments/apply-patches-batch')
      .send({
        bible,
        proposals: [
          {
            id: 'patch-valido-1',
            titulo: 'Reforçar gancho do EP 1',
            categoria: 'tom_pov',
            gravidade: 'media',
            episodioOuAlvo: 'Episódio 1',
            targetPath: {
              tipo: 'episodio_campo',
              episodioNumero: ep1.numero,
              campo: 'ganchoInicial',
            },
            regraCanonicaViolada: 'Clareza nos primeiros 1,5s',
            evidenciaTextoAntes: textoAntes,
            textoCorrigidoProposto: textoDepois,
            impactoEmOutrasCenas: 'Nenhum conflito colateral',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.executionMode).toBe('local');
    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0].status).toBe('applied');
    expect(res.body.bible.episodios[0].ganchoInicial).toBe(textoDepois);
    expect(res.body.bible.episodios[0].ganchoInicial).not.toBe(textoAntes);
  });

  it('retorna sucesso parcial por item quando há 1 patch válido e 1 inválido no mesmo lote', async () => {
    const bible = structuredClone(ULTIMA_TELA_BIBLE);
    const ep1 = bible.episodios[0];
    const novoGancho = `${ep1.ganchoInicial} [Lote parcial]`;

    const res = await request(app)
      .post('/api/v1/departments/apply-patches-batch')
      .send({
        bible,
        proposals: [
          {
            id: 'patch-ok',
            titulo: 'Patch válido EP1',
            categoria: 'tom_pov',
            gravidade: 'baixa',
            episodioOuAlvo: 'Episódio 1',
            targetPath: {
              tipo: 'episodio_campo',
              episodioNumero: ep1.numero,
              campo: 'ganchoInicial',
            },
            regraCanonicaViolada: 'Regra de clareza',
            evidenciaTextoAntes: ep1.ganchoInicial,
            textoCorrigidoProposto: novoGancho,
          },
          {
            id: 'patch-invalido',
            titulo: 'Patch em episódio inexistente',
            categoria: 'cronologia',
            gravidade: 'alta',
            episodioOuAlvo: 'Episódio 999',
            targetPath: {
              tipo: 'episodio_campo',
              episodioNumero: 999,
              campo: 'ganchoInicial',
            },
            regraCanonicaViolada: 'Cronologia',
            evidenciaTextoAntes: 'texto inexistente',
            textoCorrigidoProposto: 'correcao invalida',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(2);
    expect(res.body.results[0].status).toBe('applied');
    expect(res.body.results[1].status).toBe('error');
    expect(res.body.summary.applied).toBe(1);
    expect(res.body.summary.errors).toBe(1);
    expect(res.body.bible.episodios[0].ganchoInicial).toBe(novoGancho);
  });
});
