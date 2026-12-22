import { describe, expect, it } from 'vitest';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import type { FranchiseBible } from '../src/types.ts';
import { runDeterministicContinuityChecks } from '../src/utils/continuityGraph.ts';
import {
  ALLOWED_TRANSITIONS,
  buildAgentGovernanceContext,
  createDerivedProposalFromClosed,
  executeGovernanceTransition,
  GOVERNANCE_STATES,
  validateGovernanceTransition,
  type GovernanceRecord,
} from '../src/utils/governance.ts';
import {
  mapLegacyMemoryStatusConservative,
  mapLegacySnapshotStatusConservative,
  mapLegacyWritersRoomStatusConservative,
  migrateBibleToGovernanceRecords,
} from '../src/utils/governanceMigration.ts';

function makeRecord(overrides: Partial<GovernanceRecord> = {}): GovernanceRecord {
  const now = new Date().toISOString();
  return {
    id: 'gov-test-1',
    projectId: 'proj-test',
    department: 'biblia',
    targetType: 'regra_mundo',
    targetId: 'pilar:mundo',
    title: 'Regra do Pulso Analógico',
    state: 'PROPOSTA',
    version: 1,
    reviewNotes: [],
    createdBy: 'Criador',
    updatedBy: 'Criador',
    createdAt: now,
    updatedAt: now,
    stateEnteredAt: now,
    justification: 'Proposta inicial de regra.',
    sourceMetadata: {},
    lockVersion: 1,
    ...overrides,
  };
}

describe('Máquina Central de Governança de 7 Estados (Artigo V)', () => {
  it('define exatamente os 7 estados oficiais e proíbe atalhos arbitrários', () => {
    expect(GOVERNANCE_STATES).toEqual([
      'PROPOSTA',
      'RASCUNHO',
      'EM_REVISAO',
      'APROVADO',
      'REJEITADO',
      'SUBSTITUIDO',
      'ARQUIVADO',
    ]);

    // Complete 7x7 state matrix verification aligned with Artigo V
    const expectedAllowed: Record<GovernanceRecord['state'], GovernanceRecord['state'][]> = {
      PROPOSTA: ['RASCUNHO', 'EM_REVISAO', 'REJEITADO', 'ARQUIVADO'],
      RASCUNHO: ['EM_REVISAO', 'REJEITADO', 'ARQUIVADO'],
      EM_REVISAO: ['RASCUNHO', 'APROVADO', 'REJEITADO', 'ARQUIVADO'],
      APROVADO: ['RASCUNHO', 'SUBSTITUIDO', 'ARQUIVADO'],
      REJEITADO: ['ARQUIVADO'],
      SUBSTITUIDO: ['ARQUIVADO'],
      ARQUIVADO: ['RASCUNHO'],
    };

    for (const fromState of GOVERNANCE_STATES) {
      expect(ALLOWED_TRANSITIONS[fromState]).toEqual(expectedAllowed[fromState]);
      for (const toState of GOVERNANCE_STATES) {
        const res = validateGovernanceTransition({
          recordId: 'gov-source-1',
          fromState,
          toState,
          actorType: 'humano',
          justification: 'Justificativa formal completa para validar matriz 7x7.',
          replacedById: 'gov-target-valid',
          currentContentVersion: 1,
          isReopening: true,
        });
        if (fromState === toState) {
          expect(res.allowed).toBe(false);
          expect(res.code).toBe('SAME_STATE');
        } else if (expectedAllowed[fromState].includes(toState)) {
          expect(res.allowed).toBe(true);
        } else {
          expect(res.allowed).toBe(false);
          expect(res.code).toBe('INVALID_TRANSITION');
        }
      }
    }
  });

  it('gera registro blockedTransition (bloqueada) e limpa submittedVersion/needsReview ao retornar a RASCUNHO', () => {
    const inReview = makeRecord({
      id: 'gov-self-1',
      state: 'EM_REVISAO',
      version: 2,
      submittedVersion: 2,
      reviewRequestedBy: 'Criador',
      reviewRequestedAt: new Date().toISOString(),
      needsReview: true,
      approvedVersion: 1,
      approvedSnapshot: { regra: 'v1' },
    });

    // Attempt direct PROPOSTA/RASCUNHO skip or missing justification produces blockedTransition log
    const blocked = executeGovernanceTransition({
      record: makeRecord({ id: 'gov-blk-1', state: 'RASCUNHO' }),
      toState: 'APROVADO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      justification: 'Pular revisão',
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.error?.code).toBe('INVALID_TRANSITION');
    expect(blocked.blockedTransition?.validationResult).toBe('bloqueada');
    expect(blocked.blockedTransition?.fromState).toBe('RASCUNHO');
    expect(blocked.blockedTransition?.toState).toBe('APROVADO');

    // Return EM_REVISAO -> RASCUNHO clears pending review freeze while preserving approved v1
    const returned = executeGovernanceTransition({
      record: inReview,
      toState: 'RASCUNHO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      justification: 'Ajustar diálogo antes de nova submissão.',
    });
    expect(returned.ok).toBe(true);
    expect(returned.record?.state).toBe('RASCUNHO');
    expect(returned.record?.submittedVersion).toBeUndefined();
    expect(returned.record?.reviewRequestedBy).toBeUndefined();
    expect(returned.record?.needsReview).toBe(false);
    expect(returned.record?.approvedVersion).toBe(1);
    expect(returned.record?.approvedSnapshot).toEqual({ regra: 'v1' });

    // Prevent self-replacement
    const selfReplace = validateGovernanceTransition({
      recordId: 'gov-self-1',
      fromState: 'APROVADO',
      toState: 'SUBSTITUIDO',
      actorType: 'humano',
      justification: 'Substituir por si mesmo.',
      replacedById: 'gov-self-1',
      currentContentVersion: 1,
    });
    expect(selfReplace.allowed).toBe(false);
    expect(selfReplace.code).toBe('INVALID_REPLACEMENT_TARGET');
  });

  it('bloqueia autonomia de IA para aprovar, substituir, arquivar ou alterar itens fechados/aprovados', () => {
    const scenarios: Array<{ from: GovernanceRecord['state']; to: GovernanceRecord['state'] }> = [
      { from: 'EM_REVISAO', to: 'APROVADO' },
      { from: 'PROPOSTA', to: 'ARQUIVADO' },
      { from: 'APROVADO', to: 'SUBSTITUIDO' },
      { from: 'APROVADO', to: 'RASCUNHO' },
      { from: 'ARQUIVADO', to: 'RASCUNHO' },
    ];

    for (const sc of scenarios) {
      const check = validateGovernanceTransition({
        fromState: sc.from,
        toState: sc.to,
        actorType: 'ia',
        justification: 'IA tentando decidir sozinha.',
        replacedById: 'gov-new',
        currentContentVersion: 1,
        isReopening: true,
      });
      expect(check.allowed).toBe(false);
      expect(check.code).toBe('AI_FORBIDDEN');
    }
  });

  it('impede aprovação silenciosa quando a versão submetida diverge da versão em revisão', () => {
    const inReview = makeRecord({
      state: 'EM_REVISAO',
      version: 2,
      submittedVersion: 1,
    });

    const res = executeGovernanceTransition({
      record: inReview,
      toState: 'APROVADO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      expectedContentVersion: 1,
    });
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('REVIEW_VERSION_MISMATCH');

    const matchingReview = makeRecord({
      state: 'EM_REVISAO',
      version: 2,
      submittedVersion: 2,
    });
    const mismatchRequest = executeGovernanceTransition({
      record: matchingReview,
      toState: 'APROVADO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      expectedContentVersion: 1,
    });
    expect(mismatchRequest.ok).toBe(false);
    expect(mismatchRequest.error?.code).toBe('REVIEW_VERSION_MISMATCH');
  });

  it('executa ciclo completo com versionamento preservado ao reabrir item APROVADO para RASCUNHO (v1 -> v2)', () => {
    const r0 = makeRecord({ state: 'PROPOSTA', currentSnapshot: { texto: 'v1' } });

    const s1 = executeGovernanceTransition({
      record: r0,
      toState: 'RASCUNHO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
    });
    expect(s1.ok).toBe(true);
    expect(s1.record?.state).toBe('RASCUNHO');

    const s2 = executeGovernanceTransition({
      record: s1.record!,
      toState: 'EM_REVISAO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
    });
    expect(s2.ok).toBe(true);
    expect(s2.record?.submittedVersion).toBe(1);

    const s3 = executeGovernanceTransition({
      record: s2.record!,
      toState: 'APROVADO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      expectedContentVersion: 1,
    });
    expect(s3.ok).toBe(true);
    expect(s3.record?.state).toBe('APROVADO');
    expect(s3.record?.approvedVersion).toBe(1);
    expect(s3.record?.approvedSnapshot).toEqual({ texto: 'v1' });

    // Moving APROVADO -> RASCUNHO requires justification and opens v2 while preserving approvedVersion=1
    const failNoReason = executeGovernanceTransition({
      record: s3.record!,
      toState: 'RASCUNHO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      justification: '',
    });
    expect(failNoReason.ok).toBe(false);
    expect(failNoReason.error?.code).toBe('JUSTIFICATION_REQUIRED');

    const s4 = executeGovernanceTransition({
      record: s3.record!,
      toState: 'RASCUNHO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      justification: 'Ajuste para Temporada 2 preservando v1 oficial.',
      newSnapshot: { texto: 'v2 em edicao' },
    });
    expect(s4.ok).toBe(true);
    expect(s4.record?.state).toBe('RASCUNHO');
    expect(s4.record?.version).toBe(2);
    expect(s4.record?.approvedVersion).toBe(1);
    expect(s4.record?.approvedSnapshot).toEqual({ texto: 'v1' });
  });

  it('exige registro substituto ao marcar SUBSTITUIDO e cria proposta derivada sem alterar REJEITADO', () => {
    const approved = makeRecord({ state: 'APROVADO', approvedVersion: 1 });
    const missingReplacement = executeGovernanceTransition({
      record: approved,
      toState: 'SUBSTITUIDO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      justification: 'Superada pela versão final de Temporada 2.',
    });
    expect(missingReplacement.ok).toBe(false);
    expect(missingReplacement.error?.code).toBe('REPLACEMENT_REQUIRED');

    const replaced = executeGovernanceTransition({
      record: approved,
      toState: 'SUBSTITUIDO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      justification: 'Substituída formalmente pela Diretriz B.',
      replacedById: 'gov-diretriz-b',
    });
    expect(replaced.ok).toBe(true);
    expect(replaced.record?.replacedById).toBe('gov-diretriz-b');

    const rejected = makeRecord({ id: 'gov-rej-1', state: 'REJEITADO' });
    const derived = createDerivedProposalFromClosed({
      sourceRecord: rejected,
      actorUid: 'u1',
      actorName: 'Criador',
      justification: 'Retomando conceito com nova abordagem de custo físico.',
    });
    expect(derived.ok).toBe(true);
    expect(derived.newRecord?.state).toBe('PROPOSTA');
    expect(derived.newRecord?.derivedFromId).toBe('gov-rej-1');
    expect(rejected.state).toBe('REJEITADO');
  });

  it('exige procedimento explícito e justificativa para reabrir ARQUIVADO para RASCUNHO', () => {
    const archived = makeRecord({ state: 'ARQUIVADO' });
    const silent = executeGovernanceTransition({
      record: archived,
      toState: 'RASCUNHO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      justification: 'Tentativa sem flag de reabertura.',
      isReopening: false,
    });
    expect(silent.ok).toBe(false);
    expect(silent.error?.code).toBe('REOPEN_EXPLICIT_REQUIRED');

    const explicit = executeGovernanceTransition({
      record: archived,
      toState: 'RASCUNHO',
      actorUid: 'u1',
      actorName: 'Criador',
      actorType: 'humano',
      justification: 'Reabertura formal aprovada pelo criador.',
      isReopening: true,
    });
    expect(explicit.ok).toBe(true);
    expect(explicit.record?.state).toBe('RASCUNHO');
    expect(ALLOWED_TRANSITIONS.ARQUIVADO).toEqual(['RASCUNHO']);
  });

  it('migra dados legados de forma conservadora sem auto-aprovar A Última Tela nem alterar conteúdo', () => {
    expect(mapLegacyMemoryStatusConservative('confirmado', false).state).toBe('EM_REVISAO');
    expect(mapLegacyMemoryStatusConservative('confirmado', false).needsReview).toBe(true);
    expect(mapLegacyMemoryStatusConservative('confirmado', true).state).toBe('APROVADO');
    expect(mapLegacySnapshotStatusConservative('aprovada')).toBe('EM_REVISAO');
    expect(mapLegacyWritersRoomStatusConservative('aprovada')).toBe('EM_REVISAO');
    expect(mapLegacyWritersRoomStatusConservative('rejeitada')).toBe('REJEITADO');

    const beforeHash = JSON.stringify({
      titulo: ULTIMA_TELA_BIBLE.tituloDaFranquia,
      personagens: ULTIMA_TELA_BIBLE.personagens,
      episodios: ULTIMA_TELA_BIBLE.episodios,
      mundo: ULTIMA_TELA_BIBLE.mundo,
    });

    const migrated = migrateBibleToGovernanceRecords(ULTIMA_TELA_BIBLE);
    expect(migrated.length).toBeGreaterThan(10);

    // Without explicit travas, records are NOT auto-approved
    const unlockedPillars = migrated.filter((r) => r.targetId.startsWith('pilar:'));
    expect(unlockedPillars.some((r) => r.state === 'APROVADO')).toBe(false);
    expect(migrated.find((r) => r.targetType === 'franquia_ip')?.needsReview).toBe(true);

    // Narrative data of A Última Tela must remain 100% intact
    const afterHash = JSON.stringify({
      titulo: ULTIMA_TELA_BIBLE.tituloDaFranquia,
      personagens: ULTIMA_TELA_BIBLE.personagens,
      episodios: ULTIMA_TELA_BIBLE.episodios,
      mundo: ULTIMA_TELA_BIBLE.mundo,
    });
    expect(afterHash).toBe(beforeHash);
  });

  it('detecta uso de registro REJEITADO/SUBSTITUIDO na continuidade determinística e orienta agentes', () => {
    const obsoleteRecord = makeRecord({
      id: 'gov-obs-1',
      title: 'Protocolo Prisma Estelar',
      state: 'SUBSTITUIDO',
      replacedById: 'gov-new-rule',
      justification: 'Substituído pela regra analógica oficial.',
    });
    const approvedRecord = makeRecord({
      id: 'gov-app-1',
      title: 'Silêncio Eletromagnético',
      state: 'APROVADO',
      approvedVersion: 1,
    });

    const testBible: FranchiseBible = {
      ...ULTIMA_TELA_BIBLE,
      episodios: [
        {
          ...ULTIMA_TELA_BIBLE.episodios[0],
          numero: 1,
          conflitoCentral: 'A equipe ativa o Protocolo Prisma Estelar no meio da praça.',
        },
      ],
      studio: {
        ...ULTIMA_TELA_BIBLE.studio!,
        governanca: {
          records: [approvedRecord, obsoleteRecord],
          transitions: [],
        },
      },
    };

    const findings = runDeterministicContinuityChecks(testBible);
    expect(findings.some((f) => f.regra === 'referencia_registro_obsoleto')).toBe(true);

    const agentPromptCtx = buildAgentGovernanceContext(testBible);
    expect(agentPromptCtx).toContain('INFORMAÇÃO OFICIAL (APROVADO):');
    expect(agentPromptCtx).toContain('Silêncio Eletromagnético');
    expect(agentPromptCtx).toContain('PROIBIDO USAR COMO REFERÊNCIA ATIVA');
    expect(agentPromptCtx).toContain('Protocolo Prisma Estelar');
  });
});
