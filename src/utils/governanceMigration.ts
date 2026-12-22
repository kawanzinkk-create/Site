import type {
  FranchiseBible,
  FranchiseMemoryEntry,
  MemoryStatus,
  VersionSnapshot,
  VisualReferenceLock,
  WritersRoomSession,
} from '../types';
import type {
  GovernanceDepartment,
  GovernanceRecord,
  GovernanceState,
  GovernanceTargetType,
} from './governance';

/**
 * Conservative, non-destructive migration of existing franchise objects into the 7-state governance model.
 * Rule (Section 10): Never mark an existing record APROVADO merely because it exists!
 * When there is insufficient evidence of formal approval, assign a conservative state (EM_REVISAO / RASCUNHO / PROPOSTA)
 * and flag `needsReview: true`.
 */

export function mapLegacyMemoryStatusConservative(
  status: MemoryStatus,
  hasExplicitLockEvidence: boolean
): { state: GovernanceState; needsReview: boolean; reason: string } {
  switch (status) {
    case 'confirmado':
      if (hasExplicitLockEvidence) {
        return {
          state: 'APROVADO',
          needsReview: false,
          reason: 'Migrado de memória confirmada com trava explícita de capítulo.',
        };
      }
      return {
        state: 'EM_REVISAO',
        needsReview: true,
        reason:
          'Migrado conservadoramente de "confirmado" sem trava explícita: recomenda revisão formal antes de aprovação canônica.',
      };
    case 'hipotese':
      return {
        state: 'RASCUNHO',
        needsReview: false,
        reason: 'Migrado de hipótese em desenvolvimento.',
      };
    case 'proposta':
      return {
        state: 'PROPOSTA',
        needsReview: false,
        reason: 'Migrado de proposta criativa aberta.',
      };
    case 'indefinido':
    default:
      return {
        state: 'RASCUNHO',
        needsReview: true,
        reason: 'Registro legado sem definição explícita classificado conservadoramente como rascunho para revisão.',
      };
  }
}

export function mapLegacySnapshotStatusConservative(
  aprovacao: VersionSnapshot['aprovacao']
): GovernanceState {
  if (aprovacao === 'aprovada') return 'EM_REVISAO';
  if (aprovacao === 'revertida') return 'SUBSTITUIDO';
  return 'EM_REVISAO';
}

export function mapLegacyWritersRoomStatusConservative(
  status: WritersRoomSession['status']
): GovernanceState {
  if (status === 'rejeitada') return 'REJEITADO';
  if (status === 'revertida') return 'SUBSTITUIDO';
  if (status === 'aprovada') return 'EM_REVISAO';
  return 'RASCUNHO';
}

const PILLAR_GOVERNANCE_MAP: Array<{
  pillar: string;
  department: GovernanceDepartment;
  targetType: GovernanceTargetType;
  title: string;
}> = [
  { pillar: 'visao', department: 'central', targetType: 'projeto_visao', title: 'Visão Geral & Logline' },
  { pillar: 'cronica', department: 'biblia', targetType: 'cronica', title: 'Crônica Literária' },
  { pillar: 'mundo', department: 'mundo', targetType: 'regra_mundo', title: '01. Mundo & Regras' },
  { pillar: 'personagens', department: 'personagens', targetType: 'personagem', title: '02. Elenco & Personagens' },
  { pillar: 'trajes', department: 'direcao_arte', targetType: 'traje', title: '03. Trajes & Merchandising' },
  { pillar: 'cores', department: 'direcao_arte', targetType: 'paleta', title: '04. Cores & Cinematografia' },
  { pillar: 'episodios', department: 'narrativa', targetType: 'episodio', title: '05. Episódios 9:16' },
  { pillar: 'som', department: 'producao', targetType: 'plano_producao', title: '06. Identidade Sonora' },
  { pillar: 'prompts', department: 'biblioteca', targetType: 'template_conhecimento', title: '07. Prompts Mestres' },
];

export function migrateBibleToGovernanceRecords(bible: FranchiseBible): GovernanceRecord[] {
  const existing = bible.studio?.governanca?.records || [];
  const existingByTargetKey = new Map(existing.map((r) => [`${r.targetType}:${r.targetId}`, r]));
  const now = new Date().toISOString();
  const locks = new Set(bible.studio?.travas || []);
  const records: GovernanceRecord[] = [...existing];

  const addIfMissing = (rec: GovernanceRecord) => {
    const key = `${rec.targetType}:${rec.targetId}`;
    if (!existingByTargetKey.has(key)) {
      existingByTargetKey.set(key, rec);
      records.push(rec);
    }
  };

  // 1. Project IP root record (never auto-approved just because it exists)
  addIfMissing({
    id: `gov-${bible.id}-ip`,
    projectId: bible.id,
    department: 'projetos',
    targetType: 'franquia_ip',
    targetId: bible.id,
    title: `Propriedade Intelectual: ${bible.tituloDaFranquia}`,
    state: locks.size >= 4 ? 'EM_REVISAO' : 'RASCUNHO',
    version: 1,
    reviewNotes: [],
    createdBy: 'Criador',
    updatedBy: 'Sistema (Migração Conservadora)',
    createdAt: bible.criadoEm || now,
    updatedAt: now,
    stateEnteredAt: now,
    justification: 'Classificação conservadora inicial preservando conteúdo existente sem alteração.',
    sourceMetadata: { origem: 'Projeto existente', legacySeedId: bible.id },
    lockVersion: 1,
    needsReview: true,
  });

  // 2. Pillars mapped across departments
  for (const meta of PILLAR_GOVERNANCE_MAP) {
    const isLocked = locks.has(meta.pillar);
    addIfMissing({
      id: `gov-${bible.id}-pillar-${meta.pillar}`,
      projectId: bible.id,
      department: meta.department,
      targetType: meta.targetType,
      targetId: `pilar:${meta.pillar}`,
      title: meta.title,
      state: isLocked ? 'APROVADO' : 'RASCUNHO',
      version: 1,
      approvedVersion: isLocked ? 1 : undefined,
      approvedBy: isLocked ? 'Trava explícita pré-existente' : undefined,
      approvedAt: isLocked ? now : undefined,
      reviewNotes: [],
      createdBy: 'Criador',
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: bible.criadoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: isLocked
        ? 'Migrado com trava explícita pré-existente em Travas & Impacto.'
        : 'Migrado conservadoramente como rascunho até aprovação formal.',
      sourceMetadata: { pillar: meta.pillar, hadLegacyLock: isLocked },
      lockVersion: 1,
      needsReview: !isLocked,
    });
  }

  // 3. Individual characters
  (bible.personagens || []).forEach((char, idx) => {
    const hasCharLock = locks.has('personagens');
    addIfMissing({
      id: `gov-${bible.id}-char-${idx}`,
      projectId: bible.id,
      department: 'personagens',
      targetType: 'personagem',
      targetId: `char:${char.nome}`,
      title: `Personagem: ${char.nome} (${char.papel})`,
      state: hasCharLock ? 'APROVADO' : 'EM_REVISAO',
      version: 1,
      approvedVersion: hasCharLock ? 1 : undefined,
      reviewNotes: [],
      createdBy: 'Criador',
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: bible.criadoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: hasCharLock
        ? 'Elenco protegido por trava explícita.'
        : 'Migrado para revisão formal; conteúdo original preservado.',
      sourceMetadata: { personagem: char.nome, papel: char.papel },
      lockVersion: 1,
      needsReview: !hasCharLock,
    });
  });

  // 4. Individual episodes
  (bible.episodios || []).forEach((ep) => {
    const hasEpLock = locks.has('episodios');
    addIfMissing({
      id: `gov-${bible.id}-ep-${ep.numero}`,
      projectId: bible.id,
      department: 'narrativa',
      targetType: 'episodio',
      targetId: `ep:${ep.numero}`,
      title: `Episódio ${ep.numero}: ${ep.titulo}`,
      state: hasEpLock ? 'APROVADO' : 'RASCUNHO',
      version: 1,
      approvedVersion: hasEpLock ? 1 : undefined,
      reviewNotes: [],
      createdBy: 'Criador',
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: bible.criadoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: hasEpLock
        ? 'Episódios protegidos por trava explícita.'
        : 'Episódio em desenvolvimento no ciclo narrativo.',
      sourceMetadata: { numero: ep.numero, titulo: ep.titulo },
      lockVersion: 1,
      needsReview: !hasEpLock,
    });
  });

  // 5. Structured memory entries (Continuity)
  (bible.studio?.memoria || []).forEach((mem: FranchiseMemoryEntry) => {
    const mapped = mapLegacyMemoryStatusConservative(mem.status, locks.has('mundo') || locks.has('canon'));
    addIfMissing({
      id: `gov-${bible.id}-mem-${mem.id}`,
      projectId: bible.id,
      department: 'continuidade',
      targetType: 'regra_memoria',
      targetId: `mem:${mem.id}`,
      title: mem.titulo,
      state: mapped.state,
      version: 1,
      approvedVersion: mapped.state === 'APROVADO' ? 1 : undefined,
      currentSnapshot: { conteudo: mem.conteudo, categoria: mem.categoria, legacyStatus: mem.status },
      reviewNotes: [],
      createdBy: mem.origem || 'Memória',
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: mem.atualizadoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: mapped.reason,
      sourceMetadata: { legacyStatus: mem.status, categoria: mem.categoria, origem: mem.origem },
      lockVersion: 1,
      needsReview: mapped.needsReview,
    });
  });

  // 6. Visual Reference Locks (Art Direction)
  (bible.studio?.referenciasVisuais || []).forEach((vis: VisualReferenceLock) => {
    addIfMissing({
      id: `gov-${bible.id}-vis-${vis.id}`,
      projectId: bible.id,
      department: 'direcao_arte',
      targetType: 'referencia_visual',
      targetId: `vis:${vis.id}`,
      title: `Referência Visual: ${vis.personagem}`,
      state: vis.travado ? 'APROVADO' : 'RASCUNHO',
      version: 1,
      approvedVersion: vis.travado ? 1 : undefined,
      approvedBy: vis.travado ? 'Trava visual explícita' : undefined,
      approvedAt: vis.travado ? vis.aprovadoEm : undefined,
      reviewNotes: [],
      createdBy: 'Direção de Arte',
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: vis.aprovadoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: vis.travado
        ? 'Referência visual travada explicitamente pelo usuário.'
        : 'Referência visual aguardando revisão e trava.',
      sourceMetadata: { personagem: vis.personagem, paletaHex: vis.paletaHex },
      lockVersion: 1,
      needsReview: !vis.travado,
    });
  });

  // 7. Commercial & Intelligence & Validation representative records
  addIfMissing({
    id: `gov-${bible.id}-comercial`,
    projectId: bible.id,
    department: 'comercial',
    targetType: 'estrategia_comercial',
    targetId: `comercial:${bible.id}`,
    title: `Posicionamento Comercial & Público (${bible.focoComercial})`,
    state: 'RASCUNHO',
    version: 1,
    reviewNotes: [],
    createdBy: 'Criador',
    updatedBy: 'Sistema (Migração Conservadora)',
    createdAt: bible.criadoEm || now,
    updatedAt: now,
    stateEnteredAt: now,
    justification: 'Estratégia comercial inicial aguardando aprovação.',
    sourceMetadata: { focoComercial: bible.focoComercial },
    lockVersion: 1,
    needsReview: true,
  });

  if (bible.studio?.ultimoPlanoProducao) {
    addIfMissing({
      id: `gov-${bible.id}-prod`,
      projectId: bible.id,
      department: 'producao',
      targetType: 'plano_producao',
      targetId: `prod:${bible.studio.ultimoPlanoProducao.id}`,
      title: 'Plano Executivo de Produção',
      state: 'PROPOSTA',
      version: 1,
      reviewNotes: [],
      createdBy: 'Produtor Executivo IA',
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: bible.studio.ultimoPlanoProducao.criadoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: 'Plano gerado por IA aguardando revisão e aprovação humana.',
      sourceMetadata: { generatedByAi: true },
      lockVersion: 1,
      needsReview: true,
    });
  }

  if (bible.studio?.ultimasAnalisesAgentes && bible.studio.ultimasAnalisesAgentes.length > 0) {
    const latest = bible.studio.ultimasAnalisesAgentes[0];
    addIfMissing({
      id: `gov-${bible.id}-ia-${latest.runId}`,
      projectId: bible.id,
      department: 'inteligencia',
      targetType: 'parecer_ia',
      targetId: `agent:${latest.runId}`,
      title: `Parecer ${latest.agentName}`,
      state: 'PROPOSTA',
      version: 1,
      reviewNotes: [],
      createdBy: latest.agentName,
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: latest.executadoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: 'Parecer de IA registrado sempre como Proposta sujeita à decisão humana.',
      sourceMetadata: { agentId: latest.agentId },
      lockVersion: 1,
      needsReview: true,
    });
  }

  if (bible.ultimaAuditoria?.achados && bible.ultimaAuditoria.achados.length > 0) {
    const topFinding = bible.ultimaAuditoria.achados[0];
    addIfMissing({
      id: `gov-${bible.id}-val-${topFinding.id}`,
      projectId: bible.id,
      department: 'validacao',
      targetType: 'achado_auditoria',
      targetId: `audit:${topFinding.id}`,
      title: `Auditoria: ${topFinding.titulo}`,
      state: topFinding.status === 'dispensado' ? 'REJEITADO' : 'EM_REVISAO',
      version: 1,
      reviewNotes: [],
      createdBy: 'Auditor IA',
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: bible.ultimaAuditoria.geradoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: 'Achado de auditoria acompanhado pelo ciclo formal de validação.',
      sourceMetadata: { gravidade: topFinding.gravidade },
      lockVersion: 1,
      needsReview: topFinding.status === 'aberto',
    });
  }

  // Admin governance lock summary record
  addIfMissing({
    id: `gov-${bible.id}-admin`,
    projectId: bible.id,
    department: 'administracao',
    targetType: 'trava_governanca',
    targetId: `admin-locks:${bible.id}`,
    title: `Política de Travas (${locks.size} capítulo(s) protegido(s))`,
    state: locks.size > 0 ? 'APROVADO' : 'RASCUNHO',
    version: 1,
    approvedVersion: locks.size > 0 ? 1 : undefined,
    reviewNotes: [],
    createdBy: 'Administração',
    updatedBy: 'Sistema (Migração Conservadora)',
    createdAt: now,
    updatedAt: now,
    stateEnteredAt: now,
    justification:
      locks.size > 0
        ? 'Travas autoritativas registradas e aplicadas no servidor.'
        : 'Nenhuma trava de capítulo configurada ainda.',
    sourceMetadata: { travas: Array.from(locks) },
    lockVersion: 1,
    needsReview: locks.size === 0,
  });

  // Writers Room Sessions
  (bible.studio?.historicoSalas || []).slice(0, 10).forEach((sess: WritersRoomSession) => {
    addIfMissing({
      id: `gov-${bible.id}-room-${sess.id}`,
      projectId: bible.id,
      department: 'narrativa',
      targetType: 'cena_roteiro',
      targetId: `room:${sess.id}`,
      title: `Cena (Sala): ${sess.alvoTitulo}`,
      state: mapLegacyWritersRoomStatusConservative(sess.status),
      version: 1,
      currentSnapshot: { cenaOriginal: sess.cenaOriginal, versaoSintetizada: sess.versaoSintetizada },
      reviewNotes: [],
      createdBy: 'Sala de Roteiristas IA',
      updatedBy: 'Sistema (Migração Conservadora)',
      createdAt: sess.criadoEm || now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: `Migrado do status "${sess.status}" preservando histórico.`,
      sourceMetadata: { legacyRoomStatus: sess.status },
      lockVersion: 1,
      needsReview: sess.status === 'aprovada' || sess.status === 'pendente',
    });
  });

  return records;
}
