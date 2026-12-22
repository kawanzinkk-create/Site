import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  History,
  Loader2,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { FranchiseBible } from '../types';
import { auth, authFetch } from '../lib/firebase';
import {
  ALLOWED_TRANSITIONS,
  createDerivedProposalFromClosed,
  DEPARTMENT_LABELS,
  executeGovernanceTransition,
  GOVERNANCE_STATE_META,
  GOVERNANCE_STATES,
  type GovernanceDepartment,
  type GovernanceRecord,
  type GovernanceState,
  type GovernanceTargetType,
  type GovernanceTransitionLog,
} from '../utils/governance';
import { ensureStudioState } from '../utils/studioVersioning';
import { GovernanceBadge } from './GovernanceBadge';

interface GovernancePanelProps {
  bible: FranchiseBible;
  onUpdateBible: (
    updated: FranchiseBible,
    opts?: { skipCloudSave?: boolean; serverVersion?: number }
  ) => void;
}

const TARGET_TYPE_LABELS: Record<GovernanceTargetType, string> = {
  projeto_visao: 'Visão do Projeto',
  franquia_ip: 'Propriedade Intelectual',
  bloco_canon: 'Bloco de Regras',
  cronica: 'Crônica Literária',
  personagem: 'Personagem',
  regra_mundo: 'Regra de Mundo',
  episodio: 'Episódio',
  cena_roteiro: 'Cena / Roteiro',
  parecer_ia: 'Parecer de IA',
  regra_memoria: 'Memória / Continuidade',
  referencia_visual: 'Referência Visual',
  traje: 'Traje & Merch',
  paleta: 'Paleta Cromática',
  plano_producao: 'Plano de Produção',
  achado_auditoria: 'Achado de Auditoria',
  trava_governanca: 'Política de Travas',
  estrategia_comercial: 'Estratégia Comercial',
  template_conhecimento: 'Template / Prompt',
};

function syncLockFromRecord(travas: string[], record: GovernanceRecord): string[] {
  if (!record.targetId.startsWith('pilar:')) return travas;
  const pillar = record.targetId.slice('pilar:'.length);
  if (record.state === 'APROVADO' || record.state === 'EM_REVISAO') {
    return Array.from(new Set([...travas, pillar]));
  }
  return travas.filter((t) => t !== pillar);
}

export function GovernancePanel({ bible, onUpdateBible }: GovernancePanelProps) {
  const studio = ensureStudioState(bible);
  const localRecords = studio.governanca?.records || [];
  const localTransitions = studio.governanca?.transitions || [];

  const [stateFilter, setStateFilter] = useState<'TODOS' | 'REVISAO_CONSERVADORA' | GovernanceState>('TODOS');
  const [deptFilter, setDeptFilter] = useState<'todos' | GovernanceDepartment>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(localRecords[0]?.id || '');

  // Transition controls
  const [pendingTargetState, setPendingTargetState] = useState<GovernanceState | null>(null);
  const [justificationInput, setJustificationInput] = useState('');
  const [replacementId, setReplacementId] = useState('');
  const [reviewNoteInput, setReviewNoteInput] = useState('');
  const [reopenTitleInput, setReopenTitleInput] = useState('');
  const [reopenModeOpen, setReopenModeOpen] = useState(false);

  // Create form
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDept, setNewDept] = useState<GovernanceDepartment>('biblia');
  const [newTargetType, setNewTargetType] = useState<GovernanceTargetType>('bloco_canon');
  const [newInitialState, setNewInitialState] = useState<'PROPOSTA' | 'RASCUNHO'>('PROPOSTA');
  const [newJustification, setNewJustification] = useState('');

  // Server sync states
  const [cloudSynced, setCloudSynced] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [conflictReloadNeeded, setConflictReloadNeeded] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const isAuthenticated = Boolean(auth.currentUser);

  const applyGovernanceToBible = (
    nextRecords: GovernanceRecord[],
    nextTransitions: GovernanceTransitionLog[],
    nextLocks?: string[],
    opts?: { skipCloudSave?: boolean; serverVersion?: number }
  ) => {
    onUpdateBible(
      {
        ...bible,
        studio: {
          ...studio,
          travas: nextLocks ?? studio.travas,
          governanca: {
            records: nextRecords,
            transitions: nextTransitions.slice(0, 120),
          },
        },
        atualizadoEm: new Date().toISOString(),
      },
      opts
    );
  };

  const fetchServerGovernance = async (runBootstrapIfNeeded = false) => {
    if (!auth.currentUser) return;
    setBusyAction(true);
    setSyncError(null);
    setConflictReloadNeeded(false);
    try {
      const res = await authFetch(`/api/v1/projects/${encodeURIComponent(bible.id)}/governance`);
      let syncedVersion: number | undefined;
      if (res.status === 404 && runBootstrapIfNeeded) {
        // Project needs initial cloud save before governance bootstrap
        const putRes = await authFetch(`/api/v1/projects/${encodeURIComponent(bible.id)}`, {
          method: 'PUT',
          body: JSON.stringify({ bible, motivo: 'Sincronização inicial para governança 7 estados' }),
        });
        if (putRes.ok) {
          const putData = await putRes.json();
          if (typeof putData?.version === 'number') syncedVersion = putData.version;
        }
        const bootRes = await authFetch(
          `/api/v1/projects/${encodeURIComponent(bible.id)}/governance/bootstrap`,
          {
            method: 'POST',
            body: JSON.stringify({ bible }),
          }
        );
        if (bootRes.ok) {
          const bootData = await bootRes.json();
          applyGovernanceToBible(
            bootData.records || [],
            bootData.transitions || [],
            Array.isArray(bootData.lockedPillars) ? bootData.lockedPillars : undefined,
            {
              skipCloudSave: true,
              serverVersion:
                typeof bootData.projectVersion === 'number'
                  ? bootData.projectVersion
                  : syncedVersion,
            }
          );
          setCloudSynced(true);
          return;
        }
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(
          errData?.error?.message ||
            errData?.error ||
            `Não foi possível sincronizar com o banco (HTTP ${res.status}).`
        );
      }
      const data = await res.json();
      if (Array.isArray(data.records) && data.records.length === 0 && runBootstrapIfNeeded) {
        const bootRes = await authFetch(
          `/api/v1/projects/${encodeURIComponent(bible.id)}/governance/bootstrap`,
          {
            method: 'POST',
            body: JSON.stringify({ bible }),
          }
        );
        if (bootRes.ok) {
          const bootData = await bootRes.json();
          applyGovernanceToBible(
            bootData.records || [],
            bootData.transitions || [],
            Array.isArray(bootData.lockedPillars) ? bootData.lockedPillars : undefined,
            {
              skipCloudSave: true,
              serverVersion:
                typeof bootData.projectVersion === 'number'
                  ? bootData.projectVersion
                  : undefined,
            }
          );
          setCloudSynced(true);
          return;
        }
      }
      if (Array.isArray(data.records) && data.records.length > 0) {
        applyGovernanceToBible(
          data.records,
          data.transitions || [],
          Array.isArray(data.lockedPillars) ? data.lockedPillars : undefined,
          {
            skipCloudSave: true,
            serverVersion:
              typeof data.projectVersion === 'number' ? data.projectVersion : undefined,
          }
        );
        setCloudSynced(true);
      }
    } catch (err) {
      setCloudSynced(false);
      setSyncError(
        err instanceof Error
          ? err.message
          : 'Sem conexão com o servidor; operando sobre o estado local.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  useEffect(() => {
    setPendingTargetState(null);
    setReopenModeOpen(false);
    setConflictReloadNeeded(false);
    setFeedback(null);
    if (isAuthenticated) {
      void fetchServerGovernance(true);
    } else {
      setCloudSynced(false);
      setSyncError(null);
    }
  }, [bible.id, isAuthenticated]);

  const countsByState = useMemo(() => {
    const counts: Record<GovernanceState, number> = {
      PROPOSTA: 0,
      RASCUNHO: 0,
      EM_REVISAO: 0,
      APROVADO: 0,
      REJEITADO: 0,
      SUBSTITUIDO: 0,
      ARQUIVADO: 0,
    };
    localRecords.forEach((r) => {
      if (counts[r.state] !== undefined) counts[r.state] += 1;
    });
    return counts;
  }, [localRecords]);

  const needsReviewCount = useMemo(
    () => localRecords.filter((r) => r.needsReview && r.state !== 'APROVADO').length,
    [localRecords]
  );

  const filteredRecords = useMemo(() => {
    return localRecords.filter((r) => {
      if (stateFilter === 'REVISAO_CONSERVADORA' && (!r.needsReview || r.state === 'APROVADO')) {
        return false;
      }
      if (
        stateFilter !== 'TODOS' &&
        stateFilter !== 'REVISAO_CONSERVADORA' &&
        r.state !== stateFilter
      ) {
        return false;
      }
      if (deptFilter !== 'todos' && r.department !== deptFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.targetId.toLowerCase().includes(q) ||
          r.justification.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [localRecords, stateFilter, deptFilter, searchQuery]);

  const selectedRecord = useMemo(
    () => filteredRecords.find((r) => r.id === selectedId) || filteredRecords[0] || null,
    [filteredRecords, selectedId]
  );

  const selectedTransitions = useMemo(
    () =>
      selectedRecord
        ? localTransitions.filter((t) => t.recordId === selectedRecord.id)
        : [],
    [localTransitions, selectedRecord]
  );

  const replacementCandidates = useMemo(
    () =>
      selectedRecord
        ? localRecords.filter(
            (r) =>
              r.id !== selectedRecord.id &&
              r.state !== 'REJEITADO' &&
              r.state !== 'SUBSTITUIDO' &&
              r.state !== 'ARQUIVADO'
          )
        : [],
    [localRecords, selectedRecord]
  );

  const handleTransitionSubmit = async (targetState: GovernanceState) => {
    if (!selectedRecord) return;
    setFeedback(null);
    setConflictReloadNeeded(false);

    if (auth.currentUser) {
      setBusyAction(true);
      try {
        const res = await authFetch(
          `/api/v1/projects/${encodeURIComponent(bible.id)}/governance/records/${encodeURIComponent(selectedRecord.id)}/transition`,
          {
            method: 'POST',
            body: JSON.stringify({
              toState: targetState,
              justification: justificationInput.trim(),
              expectedLockVersion: selectedRecord.lockVersion,
              expectedContentVersion:
                selectedRecord.state === 'EM_REVISAO' && targetState === 'APROVADO'
                  ? selectedRecord.submittedVersion ?? selectedRecord.version
                  : undefined,
              replacedById: targetState === 'SUBSTITUIDO' ? replacementId : undefined,
              isReopening: selectedRecord.state === 'ARQUIVADO' && targetState === 'RASCUNHO',
              origin: 'Painel de Governança 7 Estados',
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          const errCode = data?.error?.code;
          if (
            res.status === 409 ||
            errCode === 'LOCK_VERSION_CONFLICT' ||
            errCode === 'REVIEW_VERSION_MISMATCH' ||
            errCode === 'PROJECT_VERSION_CONFLICT'
          ) {
            setConflictReloadNeeded(true);
          }
          throw new Error(
            data?.error?.message || data?.error || 'Transição rejeitada pelo servidor.'
          );
        }
        const nextRec = data.record as GovernanceRecord;
        const nextTr = data.transition as GovernanceTransitionLog;
        const nextRecords = localRecords.map((r) => (r.id === nextRec.id ? nextRec : r));
        applyGovernanceToBible(
          nextRecords,
          [nextTr, ...localTransitions],
          Array.isArray(data.lockedPillars) ? data.lockedPillars : undefined,
          {
            skipCloudSave: true,
            serverVersion:
              typeof data.projectVersion === 'number' ? data.projectVersion : undefined,
          }
        );
        setPendingTargetState(null);
        setJustificationInput('');
        setReplacementId('');
        setFeedback({
          ok: true,
          msg: `Estado atualizado para ${GOVERNANCE_STATE_META[nextRec.state].label} (v${nextRec.version}) no PostgreSQL.`,
        });
      } catch (err) {
        setFeedback({
          ok: false,
          msg: err instanceof Error ? err.message : 'Erro ao executar transição.',
        });
      } finally {
        setBusyAction(false);
      }
      return;
    }

    // Local draft mode execution via central state machine
    const exec = executeGovernanceTransition({
      record: selectedRecord,
      toState: targetState,
      actorUid: 'local-creator',
      actorName: 'Criador (Local)',
      actorType: 'humano',
      justification: justificationInput.trim(),
      replacedById: targetState === 'SUBSTITUIDO' ? replacementId : undefined,
      expectedContentVersion:
        selectedRecord.state === 'EM_REVISAO' && targetState === 'APROVADO'
          ? selectedRecord.submittedVersion ?? selectedRecord.version
          : undefined,
      isReopening: selectedRecord.state === 'ARQUIVADO' && targetState === 'RASCUNHO',
      origin: 'Painel Local 7 Estados',
    });

    if (!exec.ok || !exec.record || !exec.transition) {
      if (exec.blockedTransition) {
        applyGovernanceToBible(localRecords, [exec.blockedTransition, ...localTransitions]);
      }
      setFeedback({
        ok: false,
        msg: exec.error?.message || 'Transição bloqueada pela máquina de estados.',
      });
      return;
    }

    const nextRecords = localRecords.map((r) => (r.id === exec.record!.id ? exec.record! : r));
    const nextLocks = syncLockFromRecord(studio.travas, exec.record);
    applyGovernanceToBible(nextRecords, [exec.transition, ...localTransitions], nextLocks);
    setPendingTargetState(null);
    setJustificationInput('');
    setReplacementId('');
    setFeedback({
      ok: true,
      msg: `Estado alterado localmente para ${GOVERNANCE_STATE_META[exec.record.state].label} (v${exec.record.version}).`,
    });
  };

  const handleReopenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setFeedback(null);
    setConflictReloadNeeded(false);

    if (auth.currentUser) {
      setBusyAction(true);
      try {
        const res = await authFetch(
          `/api/v1/projects/${encodeURIComponent(bible.id)}/governance/records/${encodeURIComponent(selectedRecord.id)}/reopen`,
          {
            method: 'POST',
            body: JSON.stringify({
              justification: justificationInput.trim(),
              newTitle: reopenTitleInput.trim() || undefined,
              expectedLockVersion: selectedRecord.lockVersion,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          const errCode = data?.error?.code;
          if (
            res.status === 409 ||
            errCode === 'LOCK_VERSION_CONFLICT' ||
            errCode === 'PROJECT_VERSION_CONFLICT'
          ) {
            setConflictReloadNeeded(true);
          }
          throw new Error(data?.error?.message || 'Falha na reabertura controlada.');
        }
        const rec = data.record as GovernanceRecord;
        const tr = data.transition as GovernanceTransitionLog;
        const nextRecords =
          data.mode === 'derived_proposal'
            ? [rec, ...localRecords]
            : localRecords.map((r) => (r.id === rec.id ? rec : r));
        applyGovernanceToBible(
          nextRecords,
          [tr, ...localTransitions],
          Array.isArray(data.lockedPillars) ? data.lockedPillars : undefined,
          {
            skipCloudSave: true,
            serverVersion:
              typeof data.projectVersion === 'number' ? data.projectVersion : undefined,
          }
        );
        setSelectedId(rec.id);
        setReopenModeOpen(false);
        setJustificationInput('');
        setReopenTitleInput('');
        setFeedback({
          ok: true,
          msg:
            data.mode === 'derived_proposal'
              ? 'Nova Proposta derivada criada no banco; o registro histórico original permaneceu intacto.'
              : 'Registro arquivado reaberto explicitamente para Rascunho.',
        });
      } catch (err) {
        setFeedback({
          ok: false,
          msg: err instanceof Error ? err.message : 'Erro ao reabrir registro.',
        });
      } finally {
        setBusyAction(false);
      }
      return;
    }

    if (selectedRecord.state === 'ARQUIVADO') {
      await handleTransitionSubmit('RASCUNHO');
      setReopenModeOpen(false);
      return;
    }

    const derived = createDerivedProposalFromClosed({
      sourceRecord: selectedRecord,
      actorUid: 'local-creator',
      actorName: 'Criador (Local)',
      justification: justificationInput.trim(),
      newTitle: reopenTitleInput.trim() || undefined,
    });
    if (!derived.ok || !derived.newRecord || !derived.transition) {
      setFeedback({ ok: false, msg: derived.message || 'Falha ao derivar proposta.' });
      return;
    }
    applyGovernanceToBible(
      [derived.newRecord, ...localRecords],
      [derived.transition, ...localTransitions]
    );
    setSelectedId(derived.newRecord.id);
    setReopenModeOpen(false);
    setJustificationInput('');
    setReopenTitleInput('');
    setFeedback({
      ok: true,
      msg: 'Nova Proposta derivada criada preservando integralmente o registro rejeitado/substituído.',
    });
  };

  const handleAddReviewNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord || reviewNoteInput.trim().length < 3) return;
    setFeedback(null);
    setConflictReloadNeeded(false);

    if (auth.currentUser) {
      setBusyAction(true);
      try {
        const res = await authFetch(
          `/api/v1/projects/${encodeURIComponent(bible.id)}/governance/records/${encodeURIComponent(selectedRecord.id)}/notes`,
          {
            method: 'POST',
            body: JSON.stringify({ comentario: reviewNoteInput.trim() }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 409) setConflictReloadNeeded(true);
          throw new Error(data?.error?.message || 'Erro ao registrar apontamento.');
        }
        const updatedRec = data.record as GovernanceRecord;
        applyGovernanceToBible(
          localRecords.map((r) => (r.id === updatedRec.id ? updatedRec : r)),
          localTransitions,
          undefined,
          {
            skipCloudSave: true,
            serverVersion:
              typeof data.projectVersion === 'number' ? data.projectVersion : undefined,
          }
        );
        setReviewNoteInput('');
        setFeedback({ ok: true, msg: 'Apontamento de revisão registrado na versão submetida.' });
      } catch (err) {
        setFeedback({ ok: false, msg: err instanceof Error ? err.message : 'Erro ao salvar nota.' });
      } finally {
        setBusyAction(false);
      }
      return;
    }

    const updatedRec: GovernanceRecord = {
      ...selectedRecord,
      reviewNotes: [
        {
          id: `note-${Date.now()}`,
          autor: 'Criador (Local)',
          autorUid: 'local-creator',
          versaoSubmetida: selectedRecord.submittedVersion ?? selectedRecord.version,
          comentario: reviewNoteInput.trim(),
          criadoEm: new Date().toISOString(),
        },
        ...selectedRecord.reviewNotes,
      ],
    };
    applyGovernanceToBible(
      localRecords.map((r) => (r.id === updatedRec.id ? updatedRec : r)),
      localTransitions
    );
    setReviewNoteInput('');
    setFeedback({ ok: true, msg: 'Apontamento de revisão adicionado localmente.' });
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 2) return;
    setFeedback(null);
    setConflictReloadNeeded(false);
    const targetId = `item:${Date.now().toString(36)}`;

    if (auth.currentUser) {
      setBusyAction(true);
      try {
        const res = await authFetch(
          `/api/v1/projects/${encodeURIComponent(bible.id)}/governance/records`,
          {
            method: 'POST',
            body: JSON.stringify({
              department: newDept,
              targetType: newTargetType,
              targetId,
              title: newTitle.trim(),
              initialState: newInitialState,
              justification: newJustification.trim(),
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 409) setConflictReloadNeeded(true);
          throw new Error(data?.error?.message || 'Erro ao criar item de governança.');
        }
        const rec = data.record as GovernanceRecord;
        const tr = data.transition as GovernanceTransitionLog;
        applyGovernanceToBible([rec, ...localRecords], [tr, ...localTransitions], undefined, {
          skipCloudSave: true,
          serverVersion:
            typeof data.projectVersion === 'number' ? data.projectVersion : undefined,
        });
        setSelectedId(rec.id);
        setCreateOpen(false);
        setNewTitle('');
        setNewJustification('');
        setFeedback({ ok: true, msg: `Registro criado em ${rec.state} no banco PostgreSQL.` });
      } catch (err) {
        setFeedback({ ok: false, msg: err instanceof Error ? err.message : 'Falha ao criar.' });
      } finally {
        setBusyAction(false);
      }
      return;
    }

    const now = new Date().toISOString();
    const rec: GovernanceRecord = {
      id: `gov-loc-${Date.now()}`,
      projectId: bible.id,
      department: newDept,
      targetType: newTargetType,
      targetId,
      title: newTitle.trim(),
      state: newInitialState,
      version: 1,
      reviewNotes: [],
      createdBy: 'Criador (Local)',
      updatedBy: 'Criador (Local)',
      createdAt: now,
      updatedAt: now,
      stateEnteredAt: now,
      justification: newJustification.trim() || 'Registro criado no painel de governança.',
      sourceMetadata: { origin: 'Painel Local' },
      lockVersion: 1,
    };
    const tr: GovernanceTransitionLog = {
      id: `gov-tr-${Date.now()}`,
      recordId: rec.id,
      projectId: bible.id,
      fromState: newInitialState,
      toState: newInitialState,
      versionInvolved: 1,
      actorUid: 'local-creator',
      actorName: 'Criador (Local)',
      actorType: 'humano',
      justification: rec.justification,
      origin: 'Criação de registro',
      validationResult: 'permitida',
      createdAt: now,
    };
    applyGovernanceToBible([rec, ...localRecords], [tr, ...localTransitions]);
    setSelectedId(rec.id);
    setCreateOpen(false);
    setNewTitle('');
    setNewJustification('');
    setFeedback({ ok: true, msg: `Registro criado localmente em ${rec.state}.` });
  };

  return (
    <div className="space-y-6">
      {/* Header & Sync Indicator */}
      <div className="rounded-lg border border-white/10 bg-[#161619] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#D4A14B]">
              <ShieldCheck className="h-4 w-4" />
              <span className="font-medium">Artigo V · Ciclo Universal de 7 Estados</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F4F1EA]">
              Governança autoritativa em {localRecords.length} registros
            </h3>
            <p className="text-xs text-[#9C9A93]">
              Nenhum objeto passa diretamente de Rascunho para Aprovado, e a IA não pode aprovar,
              substituir ou arquivar registros oficiais sem autorização humana.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCreateOpen((v) => !v)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-md bg-[#D4A14B] px-3.5 py-2 text-xs font-semibold text-[#0E0E10] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova Proposta / Rascunho
            </button>
            {isAuthenticated && (
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void fetchServerGovernance(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3 py-2 text-xs text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer disabled:opacity-50"
              >
                {busyAction ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Sincronizar banco
              </button>
            )}
          </div>
        </div>

        {/* Mode Banner */}
        <div
          className={`rounded border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
            isAuthenticated && cloudSynced
              ? 'border-[#7DB88E]/35 bg-[#142018] text-[#D8F0DF]'
              : syncError
                ? 'border-[#E07A6B]/40 bg-[#261614] text-[#F4CFC9]'
                : 'border-[#D4A14B]/35 bg-[#1F1B12] text-[#F1DEC0]'
          }`}
        >
          <span className="break-words">
            {isAuthenticated && cloudSynced
              ? 'Governança conectada ao PostgreSQL com auditoria imutável e trava otimista.'
              : syncError
                ? syncError
                : isAuthenticated
                  ? 'Sincronizando registros de governança com o servidor...'
                  : 'Modo rascunho local ativo (entre com sua conta Google no topo para persistir no banco PostgreSQL).'}
          </span>
          {needsReviewCount > 0 && (
            <button
              type="button"
              onClick={() => setStateFilter('REVISAO_CONSERVADORA')}
              className="min-h-[44px] sm:min-h-0 underline text-[#D4A14B] hover:text-[#F4F1EA] cursor-pointer text-left"
            >
              {needsReviewCount} item(ns) migrado(s) requerem revisão formal
            </button>
          )}
        </div>

        {/* 7-State Counter Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {GOVERNANCE_STATES.map((st) => {
            const active = stateFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStateFilter(active ? 'TODOS' : st)}
                className={`rounded border px-3 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D4A14B] bg-[#1F1C15]'
                    : 'border-white/10 bg-[#0E0E10] hover:border-white/25'
                }`}
              >
                <p className="text-[10px] font-mono uppercase text-[#9C9A93] truncate">
                  {GOVERNANCE_STATE_META[st].shortLabel}
                </p>
                <p className="text-base font-semibold tabular-nums text-[#F4F1EA]">
                  {countsByState[st]}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Create New Record Drawer */}
      {createOpen && (
        <form
          onSubmit={handleCreateRecord}
          className="rounded-lg border border-[#D4A14B]/40 bg-[#161619] p-4 sm:p-5 space-y-4"
        >
          <h4 className="text-sm font-semibold text-[#F4F1EA]">
            Registrar novo item governado (entra apenas como Proposta ou Rascunho)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título do registro (ex: Regra da Antena Analógica)"
              className="min-h-[42px] rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
            />
            <select
              value={newDept}
              onChange={(e) => setNewDept(e.target.value as GovernanceDepartment)}
              className="min-h-[42px] rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
            >
              {(Object.keys(DEPARTMENT_LABELS) as GovernanceDepartment[]).map((d) => (
                <option key={d} value={d}>
                  {DEPARTMENT_LABELS[d]}
                </option>
              ))}
            </select>
            <select
              value={newTargetType}
              onChange={(e) => setNewTargetType(e.target.value as GovernanceTargetType)}
              className="min-h-[42px] rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
            >
              {(Object.keys(TARGET_TYPE_LABELS) as GovernanceTargetType[]).map((t) => (
                <option key={t} value={t}>
                  {TARGET_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
            <select
              value={newInitialState}
              onChange={(e) => setNewInitialState(e.target.value as 'PROPOSTA' | 'RASCUNHO')}
              className="min-h-[42px] rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
            >
              <option value="PROPOSTA">Iniciar como Proposta</option>
              <option value="RASCUNHO">Iniciar como Rascunho</option>
            </select>
          </div>
          <input
            type="text"
            value={newJustification}
            onChange={(e) => setNewJustification(e.target.value)}
            placeholder="Justificativa / contexto de origem"
            className="min-h-[42px] w-full rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busyAction || newTitle.trim().length < 2}
              className="min-h-[40px] rounded bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] cursor-pointer disabled:opacity-50"
            >
              Criar registro
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-[40px] rounded border border-white/15 px-4 py-2 text-xs text-[#9C9A93] hover:text-[#F4F1EA] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {feedback && (
        <div
          role={feedback.ok ? 'status' : 'alert'}
          className={`rounded-md border px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3 ${
            feedback.ok
              ? 'border-[#7DB88E]/40 bg-[#142018] text-[#D8F0DF]'
              : 'border-[#E07A6B]/40 bg-[#261614] text-[#F4CFC9]'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            {feedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7DB88E] mt-0.5" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#E07A6B] mt-0.5" />
            )}
            <span className="break-words leading-relaxed">{feedback.msg}</span>
          </div>
          {!feedback.ok && conflictReloadNeeded && isAuthenticated && (
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void fetchServerGovernance(false)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded border border-[#E07A6B]/50 bg-[#0E0E10] px-3 py-2 text-xs font-medium text-[#F4CFC9] hover:border-[#D4A14B] hover:text-[#F4F1EA] cursor-pointer shrink-0 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Recarregar do banco
            </button>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar por título, alvo ou justificativa..."
          className="min-h-[42px] rounded border border-white/15 bg-[#161619] px-3 py-2 text-xs text-[#F4F1EA]"
        />
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value as 'todos' | GovernanceDepartment)}
          className="min-h-[42px] rounded border border-white/15 bg-[#161619] px-3 py-2 text-xs text-[#F4F1EA]"
        >
          <option value="todos">Todos os 14 departamentos</option>
          {(Object.keys(DEPARTMENT_LABELS) as GovernanceDepartment[]).map((d) => (
            <option key={d} value={d}>
              {DEPARTMENT_LABELS[d]}
            </option>
          ))}
        </select>
        <select
          value={stateFilter}
          onChange={(e) =>
            setStateFilter(
              e.target.value as 'TODOS' | 'REVISAO_CONSERVADORA' | GovernanceState
            )
          }
          className="min-h-[42px] rounded border border-white/15 bg-[#161619] px-3 py-2 text-xs text-[#F4F1EA]"
        >
          <option value="TODOS">Todos os estados ({localRecords.length})</option>
          <option value="REVISAO_CONSERVADORA">
            Requer revisão formal ({needsReviewCount})
          </option>
          {GOVERNANCE_STATES.map((st) => (
            <option key={st} value={st}>
              {GOVERNANCE_STATE_META[st].label} ({countsByState[st]})
            </option>
          ))}
        </select>
      </div>

      {/* Master-Detail Governance Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Record List */}
        <div className="lg:col-span-5 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#161619] max-h-[600px] overflow-y-auto">
          {filteredRecords.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#9C9A93]">
              Nenhum registro encontrado com os filtros atuais.
            </div>
          ) : (
            filteredRecords.map((rec) => {
              const active = selectedRecord?.id === rec.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(rec.id);
                    setPendingTargetState(null);
                    setReopenModeOpen(false);
                    setFeedback(null);
                  }}
                  className={`w-full p-4 text-left space-y-2 transition-colors cursor-pointer ${
                    active ? 'bg-[#1F1C15]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#D4A14B]">
                      {DEPARTMENT_LABELS[rec.department]}
                    </span>
                    <GovernanceBadge
                      state={rec.state}
                      version={rec.version}
                      approvedVersion={rec.approvedVersion}
                      needsReview={rec.needsReview}
                      compact
                    />
                  </div>
                  <p className="text-sm font-medium text-[#F4F1EA] leading-snug">{rec.title}</p>
                  <p className="text-[11px] text-[#9C9A93] truncate">
                    {TARGET_TYPE_LABELS[rec.targetType]} · {rec.targetId}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Record Inspector & Controls */}
        <div className="lg:col-span-7 rounded-lg border border-white/10 bg-[#161619] p-4 sm:p-6 space-y-6">
          {selectedRecord ? (
            <>
              <div className="space-y-3 border-b border-white/10 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#D4A14B]">
                    {DEPARTMENT_LABELS[selectedRecord.department]} ·{' '}
                    {TARGET_TYPE_LABELS[selectedRecord.targetType]}
                  </span>
                  <GovernanceBadge
                    state={selectedRecord.state}
                    version={selectedRecord.version}
                    approvedVersion={selectedRecord.approvedVersion}
                    needsReview={selectedRecord.needsReview}
                  />
                </div>
                <h4 className="font-display text-xl sm:text-2xl font-semibold text-[#F4F1EA] break-words">
                  {selectedRecord.title}
                </h4>
                <p className="text-xs text-[#D8D4CB] leading-relaxed">
                  {GOVERNANCE_STATE_META[selectedRecord.state].description}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] text-[#9C9A93]">
                  <p>
                    Autor / Origem:{' '}
                    <span className="text-[#F4F1EA] break-words">{selectedRecord.createdBy}</span>
                  </p>
                  <p>
                    Última atualização:{' '}
                    <span className="text-[#F4F1EA]">
                      {new Date(selectedRecord.updatedAt).toLocaleString('pt-BR')}
                    </span>
                  </p>
                  {selectedRecord.approvedBy && (
                    <p>
                      Aprovado por:{' '}
                      <span className="text-[#9AE0B0]">
                        {selectedRecord.approvedBy} (v{selectedRecord.approvedVersion})
                      </span>
                    </p>
                  )}
                  {selectedRecord.submittedVersion && selectedRecord.state === 'EM_REVISAO' && (
                    <p>
                      Versão congelada para revisão:{' '}
                      <span className="text-[#9AD0F0]">
                        v{selectedRecord.submittedVersion} ({selectedRecord.reviewRequestedBy})
                      </span>
                    </p>
                  )}
                  {selectedRecord.replacedById && (
                    <p className="sm:col-span-2 break-all">
                      Substituído por:{' '}
                      <span className="font-mono text-[#D3B5EC]">
                        {selectedRecord.replacedById}
                      </span>
                    </p>
                  )}
                  {selectedRecord.derivedFromId && (
                    <p className="sm:col-span-2 break-all">
                      Derivado de histórico fechado:{' '}
                      <span className="font-mono text-[#E8C073]">
                        {selectedRecord.derivedFromId}
                      </span>
                    </p>
                  )}
                </div>
                {selectedRecord.justification && (
                  <div className="rounded border border-white/10 bg-[#0E0E10] px-3 py-2 text-xs text-[#D8D4CB] break-words">
                    <span className="text-[#9C9A93]">Justificativa atual: </span>
                    {selectedRecord.justification}
                  </div>
                )}
              </div>

              {/* Allowed State Transitions */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#F4F1EA] flex items-center gap-1.5">
                  <GitBranch className="h-3.5 w-3.5 text-[#D4A14B]" />
                  Transições permitidas pela Constituição (Artigo V)
                </p>

                <div className="flex flex-wrap gap-2">
                  {(ALLOWED_TRANSITIONS[selectedRecord.state] || []).map((targetState) => {
                    if (selectedRecord.state === 'ARQUIVADO' && targetState === 'RASCUNHO') {
                      return null; // Handled via explicit reopen flow below
                    }
                    const isSelected = pendingTargetState === targetState;
                    return (
                      <button
                        key={targetState}
                        type="button"
                        onClick={() => {
                          setPendingTargetState(isSelected ? null : targetState);
                          setReopenModeOpen(false);
                        }}
                        className={`min-h-[44px] rounded border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-[#D4A14B] bg-[#D4A14B] text-[#0E0E10]'
                            : 'border-white/20 bg-[#0E0E10] text-[#F4F1EA] hover:border-[#D4A14B]'
                        }`}
                      >
                        Mover para {GOVERNANCE_STATE_META[targetState].label}
                      </button>
                    );
                  })}

                  {(selectedRecord.state === 'REJEITADO' ||
                    selectedRecord.state === 'SUBSTITUIDO') && (
                    <button
                      type="button"
                      onClick={() => {
                        setReopenModeOpen((v) => !v);
                        setPendingTargetState(null);
                      }}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded border border-[#D4A14B]/50 bg-[#D4A14B]/10 px-3 py-2 text-xs font-medium text-[#E8C073] hover:bg-[#D4A14B] hover:text-[#0E0E10] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reabrir como nova proposta
                    </button>
                  )}

                  {selectedRecord.state === 'ARQUIVADO' && (
                    <button
                      type="button"
                      onClick={() => {
                        setReopenModeOpen((v) => !v);
                        setPendingTargetState(null);
                      }}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded border border-[#D4A14B]/50 bg-[#D4A14B]/10 px-3 py-2 text-xs font-medium text-[#E8C073] hover:bg-[#D4A14B] hover:text-[#0E0E10] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reabrir arquivo para Rascunho
                    </button>
                  )}
                </div>

                {/* Transition Confirmation Form */}
                {pendingTargetState && (
                  <div className="rounded border border-[#D4A14B]/40 bg-[#0E0E10] p-4 space-y-3">
                    <p className="text-xs font-semibold text-[#F4F1EA]">
                      Confirmar transição: {GOVERNANCE_STATE_META[selectedRecord.state].label} →{' '}
                      {GOVERNANCE_STATE_META[pendingTargetState].label}
                    </p>
                    {selectedRecord.state === 'APROVADO' &&
                      pendingTargetState === 'RASCUNHO' && (
                        <p className="text-[11px] text-[#E8C073] flex items-center gap-1.5">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          Isso abrirá a versão v{selectedRecord.version + 1} mantendo v
                          {selectedRecord.approvedVersion ?? selectedRecord.version} preservada
                          como referência histórica aprovada.
                        </p>
                      )}
                    {pendingTargetState === 'SUBSTITUIDO' && (
                      <div className="space-y-1">
                        <label className="text-[11px] text-[#9C9A93]">
                          Selecione o registro substituto obrigatório:
                        </label>
                        <select
                          value={replacementId}
                          onChange={(e) => setReplacementId(e.target.value)}
                          className="min-h-[40px] w-full rounded border border-white/15 bg-[#161619] px-3 py-2 text-xs text-[#F4F1EA]"
                        >
                          <option value="">-- Escolha o registro substituto --</option>
                          {replacementCandidates.map((c) => (
                            <option key={c.id} value={c.id}>
                              [{GOVERNANCE_STATE_META[c.state].shortLabel}] {c.title} ({c.id})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <textarea
                      rows={2}
                      value={justificationInput}
                      onChange={(e) => setJustificationInput(e.target.value)}
                      placeholder="Justificativa formal desta transição (obrigatória para rejeitar, substituir, arquivar ou criar nova versão de item aprovado)..."
                      className="w-full rounded border border-white/15 bg-[#161619] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void handleTransitionSubmit(pendingTargetState)}
                        className="min-h-[40px] rounded bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] cursor-pointer disabled:opacity-50"
                      >
                        {busyAction ? 'Gravando...' : 'Executar transição'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingTargetState(null)}
                        className="min-h-[40px] rounded border border-white/15 px-3 py-2 text-xs text-[#9C9A93] hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Controlled Reopening Form */}
                {reopenModeOpen && (
                  <form
                    onSubmit={handleReopenSubmit}
                    className="rounded border border-[#D4A14B]/40 bg-[#0E0E10] p-4 space-y-3"
                  >
                    <p className="text-xs font-semibold text-[#E8C073]">
                      {selectedRecord.state === 'ARQUIVADO'
                        ? 'Reabertura explícita de registro Arquivado para Rascunho'
                        : 'Derivação de nova Proposta (o registro fechado original permanecerá intacto)'}
                    </p>
                    {selectedRecord.state !== 'ARQUIVADO' && (
                      <input
                        type="text"
                        value={reopenTitleInput}
                        onChange={(e) => setReopenTitleInput(e.target.value)}
                        placeholder={`Título da nova proposta (opcional — padrão: "${selectedRecord.title} (Nova Proposta)")`}
                        className="min-h-[40px] w-full rounded border border-white/15 bg-[#161619] px-3 py-2 text-xs text-[#F4F1EA]"
                      />
                    )}
                    <textarea
                      required
                      rows={2}
                      value={justificationInput}
                      onChange={(e) => setJustificationInput(e.target.value)}
                      placeholder="Justificativa obrigatória para reabrir (mínimo 5 caracteres)..."
                      className="w-full rounded border border-white/15 bg-[#161619] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busyAction || justificationInput.trim().length < 5}
                        className="min-h-[40px] rounded bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] cursor-pointer disabled:opacity-50"
                      >
                        Confirmar reabertura
                      </button>
                      <button
                        type="button"
                        onClick={() => setReopenModeOpen(false)}
                        className="min-h-[40px] rounded border border-white/15 px-3 py-2 text-xs text-[#9C9A93] hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Review Notes */}
              <div className="space-y-3 border-t border-white/10 pt-4">
                <p className="text-xs font-medium text-[#F4F1EA] flex items-center gap-1.5">
                  <MessageSquarePlus className="h-3.5 w-3.5 text-[#7DB3D4]" />
                  Apontamentos & Pareceres de Revisão ({selectedRecord.reviewNotes.length})
                </p>

                {(selectedRecord.state === 'EM_REVISAO' ||
                  selectedRecord.state === 'RASCUNHO' ||
                  selectedRecord.state === 'PROPOSTA') && (
                  <form onSubmit={handleAddReviewNote} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={reviewNoteInput}
                      onChange={(e) => setReviewNoteInput(e.target.value)}
                      placeholder="Registrar solicitação de correção ou apontamento de revisão..."
                      className="min-h-[40px] flex-1 rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                    <button
                      type="submit"
                      disabled={busyAction || reviewNoteInput.trim().length < 3}
                      className="min-h-[40px] rounded border border-white/20 px-3.5 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#7DB3D4] cursor-pointer disabled:opacity-50"
                    >
                      Anotar
                    </button>
                  </form>
                )}

                {selectedRecord.reviewNotes.length > 0 && (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {selectedRecord.reviewNotes.map((note) => (
                      <div
                        key={note.id}
                        className="rounded border border-white/10 bg-[#0E0E10] px-3 py-2 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between text-[10px] text-[#9C9A93]">
                          <span>
                            {note.autor} · v{note.versaoSubmetida}
                          </span>
                          <span>{new Date(note.criadoEm).toLocaleString('pt-BR')}</span>
                        </div>
                        <p className="text-[#D8D4CB]">{note.comentario}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Immutable Transition Log */}
              <div className="space-y-3 border-t border-white/10 pt-4">
                <p className="text-xs font-medium text-[#F4F1EA] flex items-center gap-1.5">
                  <History className="h-3.5 w-3.5 text-[#D4A14B]" />
                  Histórico de Transições ({selectedTransitions.length})
                </p>
                {selectedTransitions.length === 0 ? (
                  <p className="text-[11px] text-[#9C9A93]">
                    Registro em estado inicial conservador; próximas transições aparecerão aqui de
                    forma imutável.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selectedTransitions.map((tr) => {
                      const isBlocked = tr.validationResult === 'bloqueada';
                      return (
                        <div
                          key={tr.id}
                          className={`rounded border px-3 py-2 text-[11px] space-y-1 ${
                            isBlocked
                              ? 'border-[#E07A6B]/35 bg-[#201312]'
                              : 'border-white/10 bg-[#0E0E10]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[#F4F1EA]">
                                {tr.fromState} → {tr.toState} (v{tr.versionInvolved})
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-mono uppercase ${
                                  isBlocked
                                    ? 'border-[#E07A6B]/50 bg-[#261614] text-[#F4CFC9]'
                                    : 'border-[#7DB88E]/40 bg-[#142018] text-[#9AE0B0]'
                                }`}
                              >
                                {isBlocked ? 'Bloqueada' : 'Permitida'}
                              </span>
                            </div>
                            <span className="text-[#9C9A93]">
                              {tr.actorName} · {new Date(tr.createdAt).toLocaleString('pt-BR')}
                            </span>
                          </div>
                          <p className="text-[#D8D4CB] break-words">{tr.justification}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-xs text-[#9C9A93]">
              Selecione um registro à esquerda para gerenciar seu ciclo de 7 estados.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
