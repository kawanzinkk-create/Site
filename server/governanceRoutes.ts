import type { Express, Response } from 'express';
import { isDatabaseConfigured } from '../src/db/index.ts';
import {
  addGovernanceReviewNoteWithVersion,
  bootstrapProjectGovernance,
  createProjectGovernanceRecord,
  GovernanceConflictError,
  GovernanceForbiddenError,
  GovernanceNotFoundError,
  GovernanceValidationError,
  listProjectGovernance,
  reopenProjectGovernanceRecord,
  transitionProjectGovernanceRecord,
} from '../src/db/governanceRepo.ts';
import { getOrCreateUser } from '../src/db/users.ts';
import { requireAuth, type AuthRequest } from '../src/middleware/auth.ts';
import type { FranchiseBible } from '../src/types.ts';
import type {
  GovernanceDepartment,
  GovernanceState,
  GovernanceTargetType,
} from '../src/utils/governance.ts';
import {
  buildApiErrorBody,
  CreateGovernanceRecordSchema,
  FranchiseBibleMinimalSchema,
  GovernanceDepartmentEnum,
  GovernanceReopenSchema,
  GovernanceReviewNoteSchema,
  GovernanceStateEnum,
  GovernanceTargetTypeEnum,
  GovernanceTransitionSchema,
} from './schemas/contracts.ts';

function handleGovernanceError(res: Response, error: unknown): void {
  if (error instanceof GovernanceConflictError) {
    res.status(409).json(
      buildApiErrorBody({
        code: error.code,
        message: error.message,
        details: error.details,
      })
    );
    return;
  }
  if (error instanceof GovernanceForbiddenError) {
    res.status(403).json(
      buildApiErrorBody({
        code: error.code,
        message: error.message,
      })
    );
    return;
  }
  if (error instanceof GovernanceNotFoundError) {
    res.status(404).json(
      buildApiErrorBody({
        code: error.code,
        message: error.message,
      })
    );
    return;
  }
  if (error instanceof GovernanceValidationError) {
    res.status(error.status).json(
      buildApiErrorBody({
        code: error.code,
        message: error.message,
      })
    );
    return;
  }
  res.status(500).json(
    buildApiErrorBody({
      code: 'GOVERNANCE_INTERNAL_ERROR',
      message: error instanceof Error ? error.message : 'Erro interno no sistema de governança.',
    })
  );
}

export function registerGovernanceRoutes(app: Express): void {
  // 1. List project governance records & immutable transitions
  app.get('/api/v1/projects/:id/governance', requireAuth, async (req: AuthRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json(
        buildApiErrorBody({
          code: 'DB_UNAVAILABLE',
          message: 'Banco PostgreSQL não configurado neste ambiente.',
        })
      );
      return;
    }

    try {
      const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
      const stateParse = req.query.state ? GovernanceStateEnum.safeParse(req.query.state) : null;
      const deptParse = req.query.department
        ? GovernanceDepartmentEnum.safeParse(req.query.department)
        : null;
      const typeParse = req.query.targetType
        ? GovernanceTargetTypeEnum.safeParse(req.query.targetType)
        : null;

      const data = await listProjectGovernance({
        projectId: String(req.params.id || ''),
        userId: dbUser.id,
        filters: {
          state: stateParse?.success ? (stateParse.data as GovernanceState) : undefined,
          department: deptParse?.success ? (deptParse.data as GovernanceDepartment) : undefined,
          targetType: typeParse?.success ? (typeParse.data as GovernanceTargetType) : undefined,
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          needsReviewOnly: req.query.needsReview === 'true',
        },
      });
      res.json(data);
    } catch (error) {
      handleGovernanceError(res, error);
    }
  });

  // 2. Conservative, idempotent migration bootstrap of existing project objects
  app.post('/api/v1/projects/:id/governance/bootstrap', requireAuth, async (req: AuthRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json(
        buildApiErrorBody({
          code: 'DB_UNAVAILABLE',
          message: 'Banco PostgreSQL não configurado neste ambiente.',
        })
      );
      return;
    }

    const parsedBible = FranchiseBibleMinimalSchema.safeParse(req.body?.bible);
    if (!parsedBible.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_BIBLE',
          message: 'Envie uma bíblia válida para inicializar a governança do projeto.',
        })
      );
      return;
    }

    try {
      const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
      const result = await bootstrapProjectGovernance({
        projectId: String(req.params.id || ''),
        ownerUserId: dbUser.id,
        ownerUid: dbUser.uid,
        bible: parsedBible.data as unknown as FranchiseBible,
      });
      res.json(result);
    } catch (error) {
      handleGovernanceError(res, error);
    }
  });

  // 3. Create new governance record (PROPOSTA or RASCUNHO only)
  app.post('/api/v1/projects/:id/governance/records', requireAuth, async (req: AuthRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json(
        buildApiErrorBody({
          code: 'DB_UNAVAILABLE',
          message: 'Banco PostgreSQL não configurado neste ambiente.',
        })
      );
      return;
    }

    const parsed = CreateGovernanceRecordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_GOVERNANCE_RECORD',
          message: 'Dados inválidos para criação de registro de governança.',
          details: { issues: parsed.error.issues.slice(0, 5) },
        })
      );
      return;
    }

    try {
      const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
      const created = await createProjectGovernanceRecord({
        projectId: String(req.params.id || ''),
        userId: dbUser.id,
        actorUid: dbUser.uid,
        actorName: dbUser.email || 'Criador',
        input: {
          department: parsed.data.department as GovernanceDepartment,
          targetType: parsed.data.targetType as GovernanceTargetType,
          targetId: parsed.data.targetId,
          title: parsed.data.title,
          initialState: parsed.data.initialState,
          actorType: parsed.data.actorType,
          justification: parsed.data.justification,
          currentSnapshot: parsed.data.currentSnapshot,
          sourceMetadata: parsed.data.sourceMetadata,
        },
      });
      res.status(201).json(created);
    } catch (error) {
      handleGovernanceError(res, error);
    }
  });

  // 4. Authoritative 7-state transition endpoint
  app.post(
    '/api/v1/projects/:id/governance/records/:recordId/transition',
    requireAuth,
    async (req: AuthRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json(
          buildApiErrorBody({
            code: 'DB_UNAVAILABLE',
            message: 'Banco PostgreSQL não configurado neste ambiente.',
          })
        );
        return;
      }

      const parsed = GovernanceTransitionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json(
          buildApiErrorBody({
            code: 'INVALID_TRANSITION_PAYLOAD',
            message: 'Parâmetros inválidos para transição de estado.',
            details: { issues: parsed.error.issues.slice(0, 5) },
          })
        );
        return;
      }

      try {
        const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
        const result = await transitionProjectGovernanceRecord({
          projectId: String(req.params.id || ''),
          recordId: String(req.params.recordId || ''),
          userId: dbUser.id,
          actorUid: dbUser.uid,
          actorName: dbUser.email || 'Criador',
          payload: {
            toState: parsed.data.toState as GovernanceState,
            justification: parsed.data.justification,
            expectedLockVersion: parsed.data.expectedLockVersion,
            expectedContentVersion: parsed.data.expectedContentVersion,
            replacedById: parsed.data.replacedById,
            newSnapshot: parsed.data.newSnapshot,
            origin: parsed.data.origin,
            isReopening: parsed.data.isReopening,
            actorType: parsed.data.actorType,
          },
        });
        res.json(result);
      } catch (error) {
        handleGovernanceError(res, error);
      }
    }
  );

  // 5. Controlled reopening (REJEITADO/SUBSTITUIDO -> new derived PROPOSTA; ARQUIVADO -> RASCUNHO)
  app.post(
    '/api/v1/projects/:id/governance/records/:recordId/reopen',
    requireAuth,
    async (req: AuthRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json(
          buildApiErrorBody({
            code: 'DB_UNAVAILABLE',
            message: 'Banco PostgreSQL não configurado neste ambiente.',
          })
        );
        return;
      }

      const parsed = GovernanceReopenSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json(
          buildApiErrorBody({
            code: 'INVALID_REOPEN_PAYLOAD',
            message: 'Informe uma justificativa clara (mínimo 5 caracteres) para reabertura.',
          })
        );
        return;
      }

      try {
        const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
        const result = await reopenProjectGovernanceRecord({
          projectId: String(req.params.id || ''),
          recordId: String(req.params.recordId || ''),
          userId: dbUser.id,
          actorUid: dbUser.uid,
          actorName: dbUser.email || 'Criador',
          payload: {
            justification: parsed.data.justification,
            newTitle: parsed.data.newTitle,
            expectedLockVersion: parsed.data.expectedLockVersion,
            actorType: parsed.data.actorType,
          },
        });
        res.json(result);
      } catch (error) {
        handleGovernanceError(res, error);
      }
    }
  );

  // 6. Add formal review note during EM_REVISAO / RASCUNHO / PROPOSTA
  app.post(
    '/api/v1/projects/:id/governance/records/:recordId/notes',
    requireAuth,
    async (req: AuthRequest, res) => {
      if (!isDatabaseConfigured()) {
        res.status(503).json(
          buildApiErrorBody({
            code: 'DB_UNAVAILABLE',
            message: 'Banco PostgreSQL não configurado neste ambiente.',
          })
        );
        return;
      }

      const parsed = GovernanceReviewNoteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json(
          buildApiErrorBody({
            code: 'INVALID_REVIEW_NOTE',
            message: 'O comentário de revisão deve ter ao menos 3 caracteres.',
          })
        );
        return;
      }

      try {
        const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
        const result = await addGovernanceReviewNoteWithVersion({
          projectId: String(req.params.id || ''),
          recordId: String(req.params.recordId || ''),
          userId: dbUser.id,
          actorUid: dbUser.uid,
          actorName: dbUser.email || 'Revisor',
          comentario: parsed.data.comentario,
        });
        res.json(result);
      } catch (error) {
        handleGovernanceError(res, error);
      }
    }
  );
}
