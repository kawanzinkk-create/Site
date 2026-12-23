import { describe, expect, it } from 'vitest';
import {
  classificarFalha,
  comOrcamento,
  criarPortaria,
  IaIndisponivel,
  msAteMeiaNoitePacifico,
} from '../server/agentes/portaria.ts';
import { isRateLimitOrQuotaError, withRetry } from '../server/studioStore.ts';

const erro = (status: number, message: string) => Object.assign(new Error(message), { status });

describe('Fase 1 — Portaria e controle de 429', () => {
  it('classifica 429 por dia, por minuto, mensagem real da sonda Fase 0, 503 e 400', () => {
    expect(classificarFalha(erro(429, 'quotaId: GenerateRequestsPerDayPerProject')).tipo).toBe(
      'limite_dia'
    );
    expect(classificarFalha(erro(429, 'PerMinute retryDelay: "22s"'))).toEqual({
      tipo: 'limite_minuto',
      esperarMs: 22000,
    });
    expect(classificarFalha(erro(429, 'Please retry in 70236s')).tipo).toBe('limite_dia');
    expect(
      classificarFalha(
        erro(
          429,
          '429 You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits.'
        )
      ).tipo
    ).toBe('limite_dia');
    expect(classificarFalha(erro(503, 'Service unavailable'))).toEqual({
      tipo: 'transitorio',
      esperarMs: 2000,
    });
    expect(classificarFalha(erro(400, 'Bad request')).tipo).toBe('fatal');
  });

  it('calcula milissegundos até meia-noite do Pacífico', () => {
    expect(msAteMeiaNoitePacifico(new Date('2026-12-23T07:00:00Z'))).toBe(3_600_000);
  });

  it('espera e repete em limite 429 por minuto', async () => {
    let chamadas = 0;
    const esperas: number[] = [];
    const chamar = criarPortaria(
      async () => {
        if (++chamadas === 1) throw erro(429, 'PerMinute retry in 5s');
        return { id: 'ok', steps: [] };
      },
      { esperar: async (ms) => void esperas.push(ms) }
    );
    const res = await chamar({ model: 'gemini-helium', input: 'oi' });
    expect(res.id).toBe('ok');
    expect(chamadas).toBe(2);
    expect(esperas).toEqual([5000]);
  });

  it('não repete em limite diário (incluindo mensagem real da sonda) e bloqueia chamadas seguintes', async () => {
    let chamadas = 0;
    const chamar = criarPortaria(async () => {
      chamadas += 1;
      throw erro(
        429,
        '429 You exceeded your current quota, please check your plan and billing details.'
      );
    });
    await expect(chamar({ model: 'gemini-helium', input: 'a' })).rejects.toBeInstanceOf(
      IaIndisponivel
    );
    await expect(chamar({ model: 'gemini-helium', input: 'b' })).rejects.toBeInstanceOf(
      IaIndisponivel
    );
    expect(chamadas).toBe(1);
  });

  it('respeita orçamento global e integra IaIndisponivel com isRateLimitOrQuotaError e withRetry sem retry', async () => {
    const chamar = comOrcamento(async () => ({ id: 'ok', steps: [] }), 2);
    await chamar({ model: 'm', input: '1' });
    await chamar({ model: 'm', input: '2' });
    await expect(chamar({ model: 'm', input: '3' })).rejects.toMatchObject({
      motivo: 'orcamento',
    });

    expect(isRateLimitOrQuotaError(new IaIndisponivel('limite_dia'))).toBe(true);

    let tentativas = 0;
    await expect(
      withRetry(async () => {
        tentativas += 1;
        throw erro(503, 'falha');
      })
    ).rejects.toThrow('falha');
    expect(tentativas).toBe(1);
  });
});
