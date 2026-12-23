import { describe, expect, it } from 'vitest';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import { runLiveCycleCore, type LiveCycleEventPayload } from '../server/liveCycleRoutes.ts';

describe('Bloco 3 — Fluxo SSE real (runLiveCycleCore)', () => {
  it('detecta problema real, aplica patch e comprova conteudoAnterior !== conteudoNovo', async () => {
    const bible = structuredClone(ULTIMA_TELA_BIBLE);
    // Inject a genuine post-Pulse continuity contradiction inside EP 2 (not EP 1)
    bible.episodios[1].conflitoCentral =
      'Caio tenta conectar no Wi-Fi da torre usando um smartphone 5G para enviar áudio no WhatsApp durante o apagão.';

    const events: LiveCycleEventPayload[] = [];
    const result = await runLiveCycleCore({
      baseBible: bible,
      applyPatches: true,
      maxPatches: 5,
      onEvent: (evt) => events.push(evt),
    });

    // Must emit real sequential steps with ISO timestamps
    expect(events.some((e) => e.step === 'start')).toBe(true);
    expect(events.some((e) => e.step === 'read')).toBe(true);
    expect(events.some((e) => e.step === 'detect')).toBe(true);
    expect(events.some((e) => e.step === 'recheck')).toBe(true);
    for (const evt of events) {
      expect(Number.isNaN(new Date(evt.timestamp).getTime())).toBe(false);
    }

    // Must detect and actually modify content
    expect(result.sweepProposalsCount).toBeGreaterThan(0);
    const appliedDiffs = result.diffs.filter((d) => d.status === 'applied' && d.changed);
    expect(appliedDiffs.length).toBeGreaterThan(0);
    expect(result.changed).toBe(true);
    for (const diff of appliedDiffs) {
      expect(diff.conteudoAnterior).not.toBe(diff.conteudoNovo);
    }
    expect(events[events.length - 1].step).toBe('complete');
  });

  it('quando não há proposta aplicável, reporta no_changes honestamente sem inventar mudança', async () => {
    const bible = structuredClone(ULTIMA_TELA_BIBLE);
    // Lock all pillars so no patch can be forced
    bible.studio = {
      ...(bible.studio || {
        memoria: [],
        versoes: [],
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
      }),
      travas: ['episodios', 'mundo', 'personagens', 'trajes', 'cronica', 'prompts'],
    };

    const events: LiveCycleEventPayload[] = [];
    const result = await runLiveCycleCore({
      baseBible: bible,
      applyPatches: false,
      maxPatches: 5,
      onEvent: (evt) => events.push(evt),
    });

    expect(result.changed).toBe(false);
    expect(events[events.length - 1].step).toBe('no_changes');
  });
});
