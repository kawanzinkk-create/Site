import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { securityAuditEvents, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const now = new Date();
    const result = await db
      .insert(users)
      .values({ uid, email, role: 'proprietario', updatedAt: now })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: now },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Falha ao sincronizar conta de usuário no banco.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Falha ao consultar conta de usuário no banco.', { cause: error });
  }
}

export async function recordSecurityEvent(params: {
  userId?: number | null;
  projectId?: string;
  acao: string;
  alvo?: string;
  resultado: 'permitido' | 'bloqueado' | 'erro';
  detalhes?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.insert(securityAuditEvents).values({
      userId: params.userId ?? null,
      projectId: params.projectId || 'global',
      acao: params.acao,
      alvo: params.alvo || '',
      resultado: params.resultado,
      detalhesJson: params.detalhes || {},
    });
  } catch (error) {
    console.error('Failed to record security audit event:', error);
  }
}
