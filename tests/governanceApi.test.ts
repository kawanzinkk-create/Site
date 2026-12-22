import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import { eq } from 'drizzle-orm';
import { app } from '../server.ts';
import { ULTIMA_TELA_BIBLE } from '../src/data/ultimaTelaBible.ts';
import { db, isDatabaseConfigured } from '../src/db/index.ts';
import { users } from '../src/db/schema.ts';
import { getOrCreateUser } from '../src/db/users.ts';
import { listUserProjects, saveUserProject, VersionConflictError } from '../src/db/projectsRepo.ts';
import {
  addGovernanceReviewNote,
  addGovernanceReviewNoteWithVersion,
  bootstrapProjectGovernance,
  createProjectGovernanceRecord,
  GovernanceConflictError,
  GovernanceForbiddenError,
  GovernanceValidationError,
  listProjectGovernance,
  reopenProjectGovernanceRecord,
  setServerGovernanceProtectedTargets,
  transitionProjectGovernanceRecord,
} from '../src/db/governanceRepo.ts';
import type { FranchiseBible } from '../src/types.ts';

const TEST_HTTP_PROJ_ID = 'proj-vitest-gov-http';
const GOV_LEDGER_PATH = path.resolve(process.cwd(), 'data', 'server-governance.json');
const CREATED_USER_UIDS: string[] = [];

afterAll(async () => {
  try {
    if (fs.existsSync(GOV_LEDGER_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(GOV_LEDGER_PATH, 'utf-8')) as Record<string, unknown>;
      delete parsed[TEST_HTTP_PROJ_ID];
      delete parsed['proj-db-gov-integration'];
      fs.writeFileSync(GOV_LEDGER_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
    }
  } catch {
    // ignore ledger cleanup issues
  }

  if (isDatabaseConfigured() && CREATED_USER_UIDS.length > 0) {
    for (const uid of CREATED_USER_UIDS) {
      try {
        await db.delete(users).where(eq(users.uid, uid));
      } catch {
        // ignore DB cleanup issues
      }
    }
  }
});

describe('API & Persistência Autoritativa da Governança de 7 Estados', () => {
  it('bloqueia acesso não autenticado em todas as rotas /api/v1/projects/:id/governance* com HTTP 401', async () => {
    const rList = await request(app).get('/api/v1/projects/ultima-tela/governance');
    expect(rList.status).toBe(401);
    expect(rList.body.error?.code).toBe('UNAUTHORIZED');

    const rBoot = await request(app)
      .post('/api/v1/projects/ultima-tela/governance/bootstrap')
      .send({ bible: ULTIMA_TELA_BIBLE });
    expect(rBoot.status).toBe(401);

    const rCreate = await request(app)
      .post('/api/v1/projects/ultima-tela/governance/records')
      .send({
        department: 'biblia',
        targetType: 'bloco_canon',
        targetId: 'x',
        title: 'Teste',
      });
    expect(rCreate.status).toBe(401);

    const rTrans = await request(app)
      .post('/api/v1/projects/ultima-tela/governance/records/rec-1/transition')
      .send({ toState: 'RASCUNHO' });
    expect(rTrans.status).toBe(401);

    const rReopen = await request(app)
      .post('/api/v1/projects/ultima-tela/governance/records/rec-1/reopen')
      .send({ justification: 'Reabrir proposta' });
    expect(rReopen.status).toBe(401);

    const rNote = await request(app)
      .post('/api/v1/projects/ultima-tela/governance/records/rec-1/notes')
      .send({ comentario: 'Nota de teste' });
    expect(rNote.status).toBe(401);
  });

  it('bloqueia refinamento, correção automática, roteiro de episódio e crônica com HTTP 423 quando EM_REVISAO ou APROVADO no servidor', async () => {
    setServerGovernanceProtectedTargets(TEST_HTTP_PROJ_ID, {
      'pilar:mundo': 'EM_REVISAO',
      'pilar:personagens': 'APROVADO',
      'ep:1': 'APROVADO',
      'cronica:geral': 'EM_REVISAO',
    });

    const tamperedBible = {
      ...ULTIMA_TELA_BIBLE,
      id: TEST_HTTP_PROJ_ID,
      studio: {
        ...ULTIMA_TELA_BIBLE.studio,
        travas: [],
        governanca: { records: [], transitions: [] },
      },
    };

    const resRefine = await request(app).post('/api/refine-pillar').send({
      bible: tamperedBible,
      projectId: TEST_HTTP_PROJ_ID,
      pillar: 'mundo',
      instruction: 'Tentar alterar capítulo em revisão ignorando governança.',
    });
    expect(resRefine.status).toBe(423);
    expect(resRefine.body.locked).toBe(true);
    expect(resRefine.body.governanceState).toBe('EM_REVISAO');

    const resAuditFix = await request(app).post('/api/apply-audit-fix').send({
      mode: 'franquia',
      bible: tamperedBible,
      finding: {
        id: 'f-1',
        titulo: 'Ajustar personagem',
        sugestaoCorrecao: 'Trocar papel de Caio',
        alvoCampo: 'personagens',
      },
    });
    expect(resAuditFix.status).toBe(423);
    expect(resAuditFix.body.locked).toBe(true);
    expect(resAuditFix.body.governanceState).toBe('APROVADO');

    const resScript = await request(app).post('/api/generate-episode-script').send({
      bible: tamperedBible,
      episodeNumber: 1,
    });
    expect(resScript.status).toBe(423);
    expect(resScript.body.locked).toBe(true);
    expect(resScript.body.governanceState).toBe('APROVADO');

    const resChronicle = await request(app).post('/api/generate-chronicle').send({
      bible: tamperedBible,
      chapterId: 'geral',
      instruction: 'Tentar reescrever crônica em revisão.',
    });
    expect(resChronicle.status).toBe(423);
    expect(resChronicle.body.locked).toBe(true);
    expect(resChronicle.body.governanceState).toBe('EM_REVISAO');
  });

  const dbIt = isDatabaseConfigured() ? it : it.skip;

  dbIt(
    'persiste ciclo completo em PostgreSQL (transações, concorrência 409, bloqueio multiusuário/IA, auditoria e recarregamento pós-reinicialização)',
    async () => {
      const uidOwner = `vitest-owner-${Date.now()}`;
      const uidOther = `vitest-other-${Date.now()}`;
      CREATED_USER_UIDS.push(uidOwner, uidOther);

      const ownerUser = await getOrCreateUser(uidOwner, 'owner-gov@canone.test');
      const otherUser = await getOrCreateUser(uidOther, 'other-gov@canone.test');

      const forgedBible: FranchiseBible = {
        ...ULTIMA_TELA_BIBLE,
        id: 'proj-db-gov-integration',
        tituloDaFranquia: 'Projeto Teste Governança PostgreSQL',
        studio: {
          ...ULTIMA_TELA_BIBLE.studio!,
          travas: [],
          // Client attempt to forge an APROVADO state directly on general project save
          governanca: {
            records: [
              {
                id: 'forged-rec',
                projectId: 'proj-db-gov-integration',
                department: 'mundo',
                targetType: 'regra_mundo',
                targetId: 'pilar:mundo',
                title: 'Forjado',
                state: 'APROVADO',
                version: 99,
                reviewNotes: [],
                createdBy: 'Atacante',
                updatedBy: 'Atacante',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                stateEnteredAt: new Date().toISOString(),
                justification: 'Forjado',
                sourceMetadata: {},
                lockVersion: 1,
              },
            ],
            transitions: [],
          },
        },
      };

      const saved = await saveUserProject({
        userId: ownerUser.id,
        ownerUid: uidOwner,
        bible: forgedBible,
        motivo: 'Seed de teste de governança PostgreSQL',
      });
      expect(saved.id).toBe('proj-db-gov-integration');

      // Ensure forged APROVADO did NOT sneak into authoritative DB state
      const boot = await bootstrapProjectGovernance({
        projectId: saved.id,
        ownerUserId: ownerUser.id,
        ownerUid: uidOwner,
        bible: forgedBible,
      });
      expect(boot.records.length).toBeGreaterThan(8);
      const mundoRec = boot.records.find((r) => r.targetId === 'pilar:mundo');
      expect(mundoRec).toBeDefined();
      expect(mundoRec!.state).toBe('RASCUNHO'); // conservative, never forged APROVADO

      // Cross-user access must be rejected with GovernanceForbiddenError
      await expect(
        listProjectGovernance({ projectId: saved.id, userId: otherUser.id })
      ).rejects.toThrow(GovernanceForbiddenError);

      // RASCUNHO -> APROVADO direct jump must be rejected
      await expect(
        transitionProjectGovernanceRecord({
          projectId: saved.id,
          recordId: mundoRec!.id,
          userId: ownerUser.id,
          actorUid: uidOwner,
          actorName: 'Criador',
          payload: { toState: 'APROVADO', justification: 'Atalho inválido' },
        })
      ).rejects.toThrow(GovernanceValidationError);

      // RASCUNHO -> EM_REVISAO
      const stepReview = await transitionProjectGovernanceRecord({
        projectId: saved.id,
        recordId: mundoRec!.id,
        userId: ownerUser.id,
        actorUid: uidOwner,
        actorName: 'Criador',
        payload: { toState: 'EM_REVISAO', expectedLockVersion: mundoRec!.lockVersion },
      });
      expect(stepReview.record.state).toBe('EM_REVISAO');
      expect(stepReview.lockedPillars).toContain('mundo');

      // Stale lockVersion must raise 409 GovernanceConflictError
      await expect(
        transitionProjectGovernanceRecord({
          projectId: saved.id,
          recordId: mundoRec!.id,
          userId: ownerUser.id,
          actorUid: uidOwner,
          actorName: 'Criador',
          payload: { toState: 'RASCUNHO', expectedLockVersion: mundoRec!.lockVersion },
        })
      ).rejects.toThrow(GovernanceConflictError);

      // Review note persisted during EM_REVISAO and returns incremented projectVersion
      const notedWithVer = await addGovernanceReviewNoteWithVersion({
        projectId: saved.id,
        recordId: mundoRec!.id,
        userId: ownerUser.id,
        actorUid: uidOwner,
        actorName: 'Revisor',
        comentario: 'Conferir regra do cobre analógico antes de aprovar.',
      });
      expect(notedWithVer.record.reviewNotes.length).toBe(1);
      expect(typeof notedWithVer.projectVersion).toBe('number');
      const noted = notedWithVer.record;

      // AI attempting approval must be blocked (403)
      await expect(
        transitionProjectGovernanceRecord({
          projectId: saved.id,
          recordId: mundoRec!.id,
          userId: ownerUser.id,
          actorUid: 'ai-agent',
          actorName: 'Showrunner IA',
          payload: { toState: 'APROVADO', actorType: 'ia' },
        })
      ).rejects.toThrow(GovernanceForbiddenError);

      // Human approval succeeds and records approvedVersion=1
      const stepApproved = await transitionProjectGovernanceRecord({
        projectId: saved.id,
        recordId: mundoRec!.id,
        userId: ownerUser.id,
        actorUid: uidOwner,
        actorName: 'Criador',
        payload: {
          toState: 'APROVADO',
          expectedLockVersion: noted.lockVersion,
          expectedContentVersion: 1,
        },
      });
      expect(stepApproved.record.state).toBe('APROVADO');
      expect(stepApproved.record.approvedVersion).toBe(1);
      expect(stepApproved.lockedPillars).toContain('mundo');
      expect(typeof stepApproved.projectVersion).toBe('number');

      // Immediate saveUserProject using returned projectVersion must succeed without spurious 409
      const afterGovSave = await saveUserProject({
        userId: ownerUser.id,
        ownerUid: uidOwner,
        bible: { ...forgedBible, logline: 'Atualização após transição com versão sincronizada.' },
        expectedVersion: stepApproved.projectVersion,
        motivo: 'Edição legítima pós-governança',
      });
      expect(afterGovSave.version).toBe(stepApproved.projectVersion + 1);

      // Concurrent saveUserProject with identical expectedVersion: 1 succeeds, 1 throws VersionConflictError
      const parallelSaves = await Promise.allSettled([
        saveUserProject({
          userId: ownerUser.id,
          ownerUid: uidOwner,
          bible: { ...forgedBible, logline: 'Concorrente A' },
          expectedVersion: afterGovSave.version,
          motivo: 'Concorrente A',
        }),
        saveUserProject({
          userId: ownerUser.id,
          ownerUid: uidOwner,
          bible: { ...forgedBible, logline: 'Concorrente B' },
          expectedVersion: afterGovSave.version,
          motivo: 'Concorrente B',
        }),
      ]);
      const fulfilledSaves = parallelSaves.filter((r) => r.status === 'fulfilled');
      const rejectedSaves = parallelSaves.filter((r) => r.status === 'rejected');
      expect(fulfilledSaves.length).toBe(1);
      expect(rejectedSaves.length).toBe(1);
      expect((rejectedSaves[0] as PromiseRejectedResult).reason).toBeInstanceOf(VersionConflictError);

      // Create second proposal, reject it, ensure closed target cannot be used in SUBSTITUIDO, then reopen as derived proposal
      const prop = await createProjectGovernanceRecord({
        projectId: saved.id,
        userId: ownerUser.id,
        actorUid: uidOwner,
        actorName: 'Criador',
        input: {
          department: 'narrativa',
          targetType: 'cena_roteiro',
          targetId: 'cena:extra-1',
          title: 'Cena Experimental',
          initialState: 'PROPOSTA',
          actorType: 'humano',
        },
      });
      expect(typeof prop.projectVersion).toBe('number');

      const rej = await transitionProjectGovernanceRecord({
        projectId: saved.id,
        recordId: prop.record.id,
        userId: ownerUser.id,
        actorUid: uidOwner,
        actorName: 'Criador',
        payload: {
          toState: 'REJEITADO',
          justification: 'Quebra o ritmo dramático do Episódio 1.',
        },
      });
      expect(rej.record.state).toBe('REJEITADO');

      // Closed target REJEITADO cannot be cited as replacement target on SUBSTITUIDO
      await expect(
        transitionProjectGovernanceRecord({
          projectId: saved.id,
          recordId: mundoRec!.id,
          userId: ownerUser.id,
          actorUid: uidOwner,
          actorName: 'Criador',
          payload: {
            toState: 'SUBSTITUIDO',
            justification: 'Tentativa com alvo rejeitado.',
            replacedById: prop.record.id,
            expectedLockVersion: stepApproved.record.lockVersion,
          },
        })
      ).rejects.toThrow(GovernanceValidationError);

      // Concurrent governance transitions on the same record & lockVersion: 1 succeeds, 1 throws GovernanceConflictError
      const propArch = await createProjectGovernanceRecord({
        projectId: saved.id,
        userId: ownerUser.id,
        actorUid: uidOwner,
        actorName: 'Criador',
        input: {
          department: 'narrativa',
          targetType: 'cena_roteiro',
          targetId: 'cena:conc-1',
          title: 'Cena Concorrência',
          initialState: 'PROPOSTA',
          actorType: 'humano',
        },
      });
      const parallelGov = await Promise.allSettled([
        transitionProjectGovernanceRecord({
          projectId: saved.id,
          recordId: propArch.record.id,
          userId: ownerUser.id,
          actorUid: uidOwner,
          actorName: 'Criador A',
          payload: {
            toState: 'RASCUNHO',
            justification: 'Abertura A',
            expectedLockVersion: propArch.record.lockVersion,
          },
        }),
        transitionProjectGovernanceRecord({
          projectId: saved.id,
          recordId: propArch.record.id,
          userId: ownerUser.id,
          actorUid: uidOwner,
          actorName: 'Criador B',
          payload: {
            toState: 'EM_REVISAO',
            justification: 'Abertura B',
            expectedLockVersion: propArch.record.lockVersion,
          },
        }),
      ]);
      const fulfilledGov = parallelGov.filter((r) => r.status === 'fulfilled');
      const rejectedGov = parallelGov.filter((r) => r.status === 'rejected');
      expect(fulfilledGov.length).toBe(1);
      expect(rejectedGov.length).toBe(1);
      expect((rejectedGov[0] as PromiseRejectedResult).reason).toBeInstanceOf(
        GovernanceConflictError
      );

      const reopened = await reopenProjectGovernanceRecord({
        projectId: saved.id,
        recordId: prop.record.id,
        userId: ownerUser.id,
        actorUid: uidOwner,
        actorName: 'Criador',
        payload: {
          justification: 'Nova proposta adaptada para o Episódio 3.',
          newTitle: 'Cena Experimental v2',
        },
      });
      expect(reopened.mode).toBe('derived_proposal');
      expect(reopened.record.state).toBe('PROPOSTA');
      expect(reopened.record.derivedFromId).toBe(prop.record.id);
      expect(typeof reopened.projectVersion).toBe('number');

      // Reload from PostgreSQL cleanly (restart recovery verification)
      const reloadedProjects = await listUserProjects(ownerUser.id);
      const reloaded = reloadedProjects.find((p) => p.id === saved.id);
      expect(reloaded).toBeDefined();
      const reloadedGov = await listProjectGovernance({
        projectId: saved.id,
        userId: ownerUser.id,
      });
      expect(typeof reloadedGov.projectVersion).toBe('number');
      expect(
        reloadedGov.records.find((r) => r.id === mundoRec!.id)?.state
      ).toBe('APROVADO');
      expect(
        reloadedGov.records.find((r) => r.id === prop.record.id)?.state
      ).toBe('REJEITADO');
      expect(
        reloadedGov.records.find((r) => r.id === reopened.record.id)?.state
      ).toBe('PROPOSTA');
      expect(reloadedGov.transitions.length).toBeGreaterThanOrEqual(4);
      // Verify blocked transitions were also persisted to PostgreSQL audit ledger
      expect(
        reloadedGov.transitions.some((t) => t.validationResult === 'bloqueada')
      ).toBe(true);
    }
  );

});


