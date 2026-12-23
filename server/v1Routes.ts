import type { Express } from 'express';
import type { FranchiseBible } from '../src/types.ts';
import { requireAuth, type AuthRequest } from '../src/middleware/auth.ts';
import { getOrCreateUser } from '../src/db/users.ts';
import {
  listProjectVersions,
  listUserProjects,
  saveUserProject,
  softDeleteUserProject,
  updateAuthoritativeProjectLocks,
  VersionConflictError,
} from '../src/db/projectsRepo.ts';
import { isDatabaseConfigured } from '../src/db/index.ts';
import {
  analyzeImpactForTarget,
  buildContinuityGraph,
  runDeterministicContinuityChecks,
} from '../src/utils/continuityGraph.ts';
import {
  buildApiErrorBody,
  FranchiseBibleMinimalSchema,
  SaveProjectSchema,
  UpdateLocksSchema,
} from './schemas/contracts.ts';
import { registerGovernanceRoutes } from './governanceRoutes.ts';
import { registerIntegrityRoutes } from './integrityRoutes.ts';
import { registerDepartmentRoutes } from './departmentRoutes.ts';
import { registerLiveCycleRoutes } from './liveCycleRoutes.ts';
import type { GoogleGenAI } from '@google/genai';

export function registerV1Routes(app: Express, deps?: { ai?: GoogleGenAI; modelId?: string }): void {
  registerGovernanceRoutes(app);
  registerIntegrityRoutes(app, deps);
  registerDepartmentRoutes(app, deps);
  registerLiveCycleRoutes(app);
  // 1. Verify current Firebase session and sync PostgreSQL user record
  app.get('/api/v1/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const dbUser = await getOrCreateUser(uid, email);
      res.json({
        user: {
          uid: dbUser.uid,
          email: dbUser.email,
          role: dbUser.role,
          dbSynced: true,
        },
      });
    } catch (error) {
      res.status(500).json(
        buildApiErrorBody({
          code: 'AUTH_SYNC_ERROR',
          message: error instanceof Error ? error.message : 'Erro ao sincronizar usuário.',
        })
      );
    }
  });

  // 2. List authenticated user's persisted projects from PostgreSQL
  app.get('/api/v1/projects', requireAuth, async (req: AuthRequest, res) => {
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
      const projects = await listUserProjects(dbUser.id);
      res.json({ projects, source: 'postgresql' });
    } catch (error) {
      res.status(500).json(
        buildApiErrorBody({
          code: 'DB_READ_ERROR',
          message: error instanceof Error ? error.message : 'Falha ao consultar projetos.',
        })
      );
    }
  });

  // 3. Upsert project with optimistic concurrency check (HTTP 409 on conflict) & server-side lock preservation
  app.put('/api/v1/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json(
        buildApiErrorBody({
          code: 'DB_UNAVAILABLE',
          message: 'Banco PostgreSQL não configurado neste ambiente.',
        })
      );
      return;
    }

    const parsed = SaveProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_PAYLOAD',
          message: 'Dados da franquia inválidos para persistência.',
          details: { issues: parsed.error.issues.slice(0, 5) },
        })
      );
      return;
    }

    const targetId = String(req.params.id || '').trim();
    if (!targetId || targetId !== parsed.data.bible.id) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'PROJECT_ID_MISMATCH',
          message: 'O ID da URL deve corresponder ao ID da franquia.',
        })
      );
      return;
    }

    try {
      const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
      const saved = await saveUserProject({
        userId: dbUser.id,
        ownerUid: dbUser.uid,
        bible: parsed.data.bible as unknown as FranchiseBible,
        expectedVersion: parsed.data.expectedVersion,
        motivo: parsed.data.motivo,
      });
      res.json({ project: saved, savedAt: new Date().toISOString() });
    } catch (error) {
      if (error instanceof VersionConflictError) {
        res.status(409).json(
          buildApiErrorBody({
            code: 'VERSION_CONFLICT',
            message: error.message,
            details: { serverVersion: error.serverVersion },
          })
        );
        return;
      }
      if (error instanceof Error && error.message === 'FORBIDDEN_PROJECT_ACCESS') {
        res.status(403).json(
          buildApiErrorBody({
            code: 'FORBIDDEN',
            message: 'Você não tem permissão para alterar este projeto.',
          })
        );
        return;
      }
      res.status(500).json(
        buildApiErrorBody({
          code: 'DB_WRITE_ERROR',
          message: error instanceof Error ? error.message : 'Falha ao salvar no PostgreSQL.',
        })
      );
    }
  });

  // 4. Authoritative lock management endpoint on PostgreSQL
  app.put('/api/v1/projects/:id/locks', requireAuth, async (req: AuthRequest, res) => {
    const parsed = UpdateLocksSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_LOCKS_PAYLOAD',
          message: 'Lista de capítulos travados inválida.',
        })
      );
      return;
    }

    try {
      const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
      const updated = await updateAuthoritativeProjectLocks({
        userId: dbUser.id,
        ownerUid: dbUser.uid,
        projectId: String(req.params.id || ''),
        lockedPillars: parsed.data.lockedPillars,
        motivo: parsed.data.motivo,
      });
      res.json(updated);
    } catch (error) {
      if (error instanceof Error && error.message === 'PROJECT_NOT_FOUND') {
        res.status(404).json(
          buildApiErrorBody({
            code: 'PROJECT_NOT_FOUND',
            message: 'Salve o projeto no banco antes de gerenciar travas no servidor.',
          })
        );
        return;
      }
      if (error instanceof Error && error.message === 'FORBIDDEN_PROJECT_ACCESS') {
        res.status(403).json(
          buildApiErrorBody({
            code: 'FORBIDDEN',
            message: 'Acesso negado às travas deste projeto.',
          })
        );
        return;
      }
      res.status(500).json(
        buildApiErrorBody({
          code: 'DB_WRITE_ERROR',
          message: error instanceof Error ? error.message : 'Falha ao gravar travas.',
        })
      );
    }
  });

  // 5. Append-only version audit trail from PostgreSQL
  app.get('/api/v1/projects/:id/versions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
      const versions = await listProjectVersions(dbUser.id, String(req.params.id || ''));
      res.json({ versions });
    } catch (error) {
      res.status(500).json(
        buildApiErrorBody({
          code: 'DB_READ_ERROR',
          message: error instanceof Error ? error.message : 'Falha ao consultar histórico de versões.',
        })
      );
    }
  });

  // 6. Soft-delete project scoped by authenticated owner
  app.delete('/api/v1/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
      const ok = await softDeleteUserProject(dbUser.id, String(req.params.id || ''));
      if (!ok) {
        res.status(404).json(
          buildApiErrorBody({
            code: 'PROJECT_NOT_FOUND',
            message: 'Projeto não encontrado ou já removido.',
          })
        );
        return;
      }
      res.json({ ok: true, softDeleted: true });
    } catch (error) {
      res.status(500).json(
        buildApiErrorBody({
          code: 'DB_DELETE_ERROR',
          message: error instanceof Error ? error.message : 'Falha ao remover projeto.',
        })
      );
    }
  });

  // 7. Deterministic Continuity Graph & Rule Integrity Analyzer (zero LLM cost)
  app.post('/api/v1/continuity/analyze', (req, res) => {
    const parsedBible = FranchiseBibleMinimalSchema.safeParse(req.body?.bible);
    if (!parsedBible.success) {
      res.status(400).json(
        buildApiErrorBody({
          code: 'INVALID_BIBLE',
          message: 'Envie uma bíblia válida para análise determinística do grafo.',
        })
      );
      return;
    }

    const bible = parsedBible.data as unknown as FranchiseBible;
    const targetArea = typeof req.body?.targetArea === 'string' ? req.body.targetArea : 'mundo';
    const graph = buildContinuityGraph(bible);
    const deterministicFindings = runDeterministicContinuityChecks(bible);
    const impacts = analyzeImpactForTarget(bible, targetArea);

    res.json({
      graph: {
        nodesCount: graph.nodes.length,
        edgesCount: graph.edges.length,
        nodes: graph.nodes.slice(0, 60),
        edges: graph.edges.slice(0, 80),
      },
      deterministicFindings,
      impacts,
    });
  });
}
