import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  GitBranch,
  History,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import type {
  FranchiseBible,
  FranchiseMemoryEntry,
  MemoryCategory,
  MemoryStatus,
  VersionSnapshot,
} from '../types';
import {
  computeSimpleLineDiff,
  ensureStudioState,
  revertVersionSnapshot,
} from '../utils/studioVersioning';
import {
  analyzeImpactForTarget,
  buildContinuityGraph,
  runDeterministicContinuityChecks,
} from '../utils/continuityGraph';
import { GovernanceBadge } from './GovernanceBadge';
import { GovernancePanel } from './GovernancePanel';

interface MemoryAndVersionsPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (
    updated: FranchiseBible,
    opts?: { skipCloudSave?: boolean; serverVersion?: number }
  ) => void;
  onSyncLocks?: (projectId: string, lockedPillars: string[]) => Promise<{ ok: boolean; error?: string }>;
}

const STATUS_LABELS: Record<MemoryStatus, string> = {
  confirmado: 'Confirmado',
  hipotese: 'Hipótese',
  proposta: 'Proposta',
  indefinido: 'Indefinido',
};

const STATUS_COLORS: Record<MemoryStatus, string> = {
  confirmado: 'text-[#7DB88E]',
  hipotese: 'text-[#7DB3D4]',
  proposta: 'text-[#D4A14B]',
  indefinido: 'text-[#E07A6B]',
};

const LOCKABLE_AREAS = [
  { id: 'visao', label: 'Visão Geral & Logline' },
  { id: 'cronica', label: 'Crônica Literária' },
  { id: 'mundo', label: '01. Mundo & Regras' },
  { id: 'personagens', label: '02. Personagens' },
  { id: 'trajes', label: '03. Trajes & Merch' },
  { id: 'cores', label: '04. Cores & Luz' },
  { id: 'episodios', label: '05. Episódios 9:16' },
  { id: 'som', label: '06. Som' },
  { id: 'prompts', label: '07. Prompts Mestres' },
];

export function MemoryAndVersionsPanel({
  bible,
  onUpdateBible,
  onSyncLocks,
}: MemoryAndVersionsPanelProps) {
  const studio = ensureStudioState(bible);
  const [subTab, setSubTab] = useState<'governanca' | 'memoria' | 'versoes' | 'travas'>('governanca');
  const [statusFilter, setStatusFilter] = useState<'todos' | MemoryStatus>('todos');
  const [selectedVersion, setSelectedVersion] = useState<VersionSnapshot | null>(
    studio.versoes[0] || null
  );
  const [lockNotice, setLockNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const [syncingLock, setSyncingLock] = useState<string | null>(null);
  const [impactArea, setImpactArea] = useState<string>('mundo');
  const [serverGraphLoading, setServerGraphLoading] = useState(false);
  const [serverGraphInfo, setServerGraphInfo] = useState<string | null>(null);

  // Add memory form
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<MemoryCategory>('regra_fisica_tech');
  const [newStatus, setNewStatus] = useState<MemoryStatus>('proposta');
  const [newContent, setNewContent] = useState('');
  const [newImpact, setNewImpact] = useState('');

  const localGraph = useMemo(() => buildContinuityGraph(bible), [bible]);
  const deterministicFindings = useMemo(() => runDeterministicContinuityChecks(bible), [bible]);
  const impactNodes = useMemo(
    () => analyzeImpactForTarget(bible, impactArea),
    [bible, impactArea]
  );

  const updateStudio = (patch: Partial<typeof studio>) => {
    onUpdateBible({
      ...bible,
      studio: { ...studio, ...patch },
      atualizadoEm: new Date().toISOString(),
    });
  };

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    const entry: FranchiseMemoryEntry = {
      id: `mem-${Date.now()}`,
      categoria: newCat,
      titulo: newTitle.trim(),
      conteudo: newContent.trim(),
      status: newStatus,
      origem: 'Registro manual do criador',
      atualizadoEm: new Date().toISOString(),
      impactoSeAlterado: newImpact.trim() || undefined,
    };
    updateStudio({ memoria: [entry, ...studio.memoria] });
    setNewTitle('');
    setNewContent('');
    setNewImpact('');
  };

  const handleChangeMemoryStatus = (id: string, status: MemoryStatus) => {
    updateStudio({
      memoria: studio.memoria.map((m) =>
        m.id === id ? { ...m, status, atualizadoEm: new Date().toISOString() } : m
      ),
    });
  };

  const handleToggleLock = async (areaId: string) => {
    const exists = studio.travas.includes(areaId);
    const nextLocks = exists
      ? studio.travas.filter((t) => t !== areaId)
      : [...studio.travas, areaId];

    setLockNotice(null);
    updateStudio({ travas: nextLocks });

    if (onSyncLocks) {
      setSyncingLock(areaId);
      const result = await onSyncLocks(bible.id, nextLocks);
      setSyncingLock(null);
      if (!result.ok) {
        setLockNotice({
          ok: false,
          msg: result.error || 'Não foi possível confirmar a trava no servidor.',
        });
      } else {
        setLockNotice({
          ok: true,
          msg: exists
            ? `Capítulo "${areaId}" destravado e registrado.`
            : `Capítulo "${areaId}" travado contra alterações automáticas por IA.`,
        });
      }
    }
  };

  const handleServerContinuityRefresh = async () => {
    setServerGraphLoading(true);
    setServerGraphInfo(null);
    try {
      const res = await fetch('/api/v1/continuity/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bible, targetArea: impactArea }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || 'Erro ao analisar grafo no servidor.');
      setServerGraphInfo(
        `Análise no servidor concluída: ${data.graph.nodesCount} nós, ${data.graph.edgesCount} conexões e ${data.deterministicFindings.length} alerta(s) determinístico(s).`
      );
    } catch (err) {
      setServerGraphInfo(err instanceof Error ? err.message : 'Falha na análise do grafo.');
    } finally {
      setServerGraphLoading(false);
    }
  };

  const [versionNotice, setVersionNotice] = useState<string | null>(null);

  const handleVersionAction = (id: string, aprovacao: VersionSnapshot['aprovacao']) => {
    if (aprovacao === 'revertida') {
      const result = revertVersionSnapshot(bible, id);
      if (result.ok) {
        onUpdateBible(result.bible);
        setVersionNotice(result.message);
        if (selectedVersion?.id === id) {
          setSelectedVersion({ ...selectedVersion, aprovacao: 'revertida' });
        }
      }
      return;
    }

    const nextVersions = studio.versoes.map((v) => (v.id === id ? { ...v, aprovacao } : v));
    updateStudio({ versoes: nextVersions });
    setVersionNotice(null);
    if (selectedVersion?.id === id) {
      setSelectedVersion({ ...selectedVersion, aprovacao });
    }
  };

  const handleApproveAllPending = () => {
    updateStudio({
      versoes: studio.versoes.map((v) =>
        v.aprovacao === 'pendente' ? { ...v, aprovacao: 'aprovada' } : v
      ),
    });
  };

  const handleResolveRipple = (id: string) => {
    updateStudio({
      alertasImpacto: studio.alertasImpacto.map((a) =>
        a.id === id ? { ...a, resolvido: true } : a
      ),
    });
  };

  const filteredMemory =
    statusFilter === 'todos'
      ? studio.memoria
      : studio.memoria.filter((m) => m.status === statusFilter);

  const pendingVersionsCount = studio.versoes.filter((v) => v.aprovacao === 'pendente').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#D4A14B]">Memória Oficial & Proteção Criativa</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
            Nada no cânone muda em silêncio
          </h2>
          <p className="text-sm text-[#9C9A93]">
            Separe fatos confirmados de hipóteses, trave capítulos aprovados, compare diffs de
            versões anteriores e acompanhe o grafo determinístico de continuidade.
          </p>
        </div>

        <div className="flex flex-wrap rounded-md border border-white/15 bg-[#161619] p-1 self-start gap-1">
          <button
            type="button"
            onClick={() => setSubTab('governanca')}
            className={`min-h-[40px] rounded px-3.5 py-2 text-xs font-medium cursor-pointer ${
              subTab === 'governanca' ? 'bg-[#D4A14B] text-[#0E0E10]' : 'text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            Governança 7 Estados ({studio.governanca?.records.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('memoria')}
            className={`min-h-[40px] rounded px-3.5 py-2 text-xs font-medium cursor-pointer ${
              subTab === 'memoria' ? 'bg-[#D4A14B] text-[#0E0E10]' : 'text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            Memória ({studio.memoria.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('versoes')}
            className={`min-h-[40px] rounded px-3.5 py-2 text-xs font-medium cursor-pointer ${
              subTab === 'versoes' ? 'bg-[#D4A14B] text-[#0E0E10]' : 'text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            Versões ({studio.versoes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('travas')}
            className={`min-h-[40px] rounded px-3.5 py-2 text-xs font-medium cursor-pointer ${
              subTab === 'travas' ? 'bg-[#D4A14B] text-[#0E0E10]' : 'text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            Travas & Grafo ({studio.travas.length})
          </button>
        </div>
      </div>

      {/* GOVERNANÇA UNIVERSAL DE 7 ESTADOS */}
      {subTab === 'governanca' && (
        <GovernancePanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* MEMÓRIA ESTRUTURADA */}
      {subTab === 'memoria' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(['todos', 'confirmado', 'hipotese', 'proposta', 'indefinido'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[38px] rounded px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#D4A14B] text-[#0E0E10]'
                    : 'border border-white/15 text-[#9C9A93] hover:text-[#F4F1EA]'
                }`}
              >
                {st === 'todos' ? 'Todos' : STATUS_LABELS[st]}
              </button>
            ))}
          </div>

          <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-[#161619]">
            {filteredMemory.map((entry) => {
              const govRec = studio.governanca?.records.find(
                (r) => r.targetId === `mem:${entry.id}`
              );
              return (
              <div key={entry.id} className="p-4 sm:p-5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-mono uppercase ${STATUS_COLORS[entry.status]}`}>
                      {STATUS_LABELS[entry.status]}
                    </span>
                    {govRec && (
                      <GovernanceBadge
                        state={govRec.state}
                        version={govRec.version}
                        needsReview={govRec.needsReview}
                        compact
                      />
                    )}
                    <span className="text-[#9C9A93]">· {entry.categoria.replace(/_/g, ' ')}</span>
                    <span className="text-[#9C9A93]">· {entry.origem}</span>
                  </div>
                  <select
                    value={entry.status}
                    onChange={(e) => handleChangeMemoryStatus(entry.id, e.target.value as MemoryStatus)}
                    className="min-h-[36px] rounded border border-white/15 bg-[#0E0E10] px-2 py-1 text-[11px] text-[#F4F1EA]"
                  >
                    {(Object.keys(STATUS_LABELS) as MemoryStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
                <h3 className="text-sm font-semibold text-[#F4F1EA]">{entry.titulo}</h3>
                <p className="leading-relaxed text-[#D8D4CB]">{entry.conteudo}</p>
                {entry.impactoSeAlterado && (
                  <p className="text-[11px] text-[#D4A14B]">
                    Impacto se alterado: {entry.impactoSeAlterado}
                  </p>
                )}
              </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddMemory}
            className="rounded-lg border border-white/10 bg-[#161619] p-4 sm:p-6 space-y-4"
          >
            <h3 className="text-sm font-semibold text-[#F4F1EA]">
              Registrar novo item na memória da franquia
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Título (ex: Pista da estação sul)"
                className="min-h-[42px] rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
              />
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as MemoryCategory)}
                className="min-h-[42px] rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
              >
                <option value="personagem">Personagem</option>
                <option value="relacao">Relação</option>
                <option value="cronologia">Cronologia</option>
                <option value="local">Local</option>
                <option value="regra_fisica_tech">Regra física / tech</option>
                <option value="poder_limite">Poder / limite</option>
                <option value="traje_evolucao">Traje / evolução</option>
                <option value="evento_chave">Evento-chave</option>
                <option value="segredo">Segredo ainda não revelado</option>
                <option value="pista_plantada">Pista plantada</option>
                <option value="reviravolta_planejada">Reviravolta planejada</option>
                <option value="destino">Destino de personagem</option>
                <option value="decisao_aprovada">Decisão aprovada</option>
                <option value="decisao_rejeitada">Decisão rejeitada</option>
              </select>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as MemoryStatus)}
                className="min-h-[42px] rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
              >
                <option value="confirmado">Confirmado</option>
                <option value="hipotese">Hipótese</option>
                <option value="proposta">Proposta</option>
                <option value="indefinido">Indefinido</option>
              </select>
            </div>
            <textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              rows={2}
              placeholder="Descrição exata da regra, pista, segredo ou decisão..."
              className="w-full rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
            />
            <input
              type="text"
              value={newImpact}
              onChange={(e) => setNewImpact(e.target.value)}
              placeholder="Impacto caso este item seja alterado (opcional)"
              className="min-h-[42px] w-full rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
            />
            <button
              type="submit"
              disabled={!newTitle.trim() || !newContent.trim()}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Salvar na memória
            </button>
          </form>
        </div>
      )}

      {/* VERSÕES & DIFF */}
      {subTab === 'versoes' && (
        <div className="space-y-5">
          {versionNotice && (
            <div className="rounded-md border border-[#7DB88E]/40 bg-[#142018] px-4 py-3 text-xs text-[#D8F0DF]">
              {versionNotice}
            </div>
          )}
          {pendingVersionsCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 px-4 py-3 text-xs">
              <span className="text-[#F4F1EA]">
                {pendingVersionsCount} alteração(ões) aguardando aprovação.
              </span>
              <button
                type="button"
                onClick={handleApproveAllPending}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded bg-[#D4A14B] px-3 py-1.5 font-semibold text-[#0E0E10] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Aprovar em lote
              </button>
            </div>
          )}

          {studio.versoes.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#161619] p-10 text-center space-y-2">
              <History className="h-6 w-6 text-[#9C9A93] mx-auto" />
              <p className="text-sm text-[#F4F1EA]">Nenhuma versão registrada ainda</p>
              <p className="text-xs text-[#9C9A93]">
                Toda edição por refinamento cirúrgico ou aprovação na Sala de Roteiristas salva
                automaticamente um snapshot antes e depois para comparação e reversão.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#161619] max-h-[520px] overflow-y-auto">
                {studio.versoes.map((ver) => (
                  <button
                    key={ver.id}
                    type="button"
                    onClick={() => setSelectedVersion(ver)}
                    className={`w-full p-4 text-left text-xs space-y-1 cursor-pointer ${
                      selectedVersion?.id === ver.id ? 'bg-[#1F1C15]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#F4F1EA]">{ver.alvo}</span>
                      <span
                        className={`font-mono uppercase text-[10px] ${
                          ver.aprovacao === 'aprovada'
                            ? 'text-[#7DB88E]'
                            : ver.aprovacao === 'revertida'
                              ? 'text-[#E07A6B]'
                              : 'text-[#D4A14B]'
                        }`}
                      >
                        {ver.aprovacao}
                      </span>
                    </div>
                    <p className="text-[#D8D4CB]">{ver.resumoMudanca}</p>
                    <p className="font-mono text-[10px] text-[#9C9A93]">
                      {ver.autor} · {new Date(ver.criadoEm).toLocaleString('pt-BR')}
                    </p>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-7 rounded-lg border border-white/10 bg-[#161619] p-4 sm:p-5 space-y-4">
                {selectedVersion ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <p className="font-semibold text-sm text-[#F4F1EA]">
                          Diff · {selectedVersion.alvo}
                        </p>
                        <p className="text-xs text-[#9C9A93]">{selectedVersion.resumoMudanca}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedVersion.aprovacao !== 'aprovada' && (
                          <button
                            type="button"
                            onClick={() => handleVersionAction(selectedVersion.id, 'aprovada')}
                            className="min-h-[40px] inline-flex items-center gap-1 rounded bg-[#D4A14B] px-3 py-1.5 text-xs font-semibold text-[#0E0E10] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Aprovar
                          </button>
                        )}
                        {selectedVersion.aprovacao !== 'revertida' && (
                          <button
                            type="button"
                            onClick={() => handleVersionAction(selectedVersion.id, 'revertida')}
                            className="min-h-[40px] inline-flex items-center gap-1 rounded border border-white/20 px-3 py-1.5 text-xs text-[#D8D4CB] hover:border-[#E07A6B] hover:text-[#E07A6B] cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restaurar versão anterior
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="rounded border border-white/10 bg-[#0E0E10] p-3 font-mono text-[11px] max-h-[380px] overflow-y-auto space-y-1">
                      {computeSimpleLineDiff(
                        selectedVersion.conteudoAnterior,
                        selectedVersion.conteudoNovo
                      ).map((line, i) => (
                        <div
                          key={i}
                          className={`whitespace-pre-wrap px-2 py-0.5 rounded-sm ${
                            line.type === 'added'
                              ? 'bg-[#213626] text-[#B7EAC4]'
                              : line.type === 'removed'
                                ? 'bg-[#3B201E] text-[#F2B8B2] line-through'
                                : 'text-[#9C9A93]'
                          }`}
                        >
                          {line.type === 'added' ? '+ ' : line.type === 'removed' ? '- ' : '  '}
                          {line.text}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-[#9C9A93]">Selecione uma versão ao lado para comparar.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TRAVAS, GRAFO DE CONTINUIDADE & ALERTAS DE IMPACTO */}
      {subTab === 'travas' && (
        <div className="space-y-8">
          <section className="space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Travas de capítulos aprovados
            </h3>
            <p className="text-xs text-[#9C9A93]">
              Capítulos travados bloqueiam refinamento e correção automática por IA no servidor até
              você destravar manualmente.
            </p>
            {lockNotice && (
              <div
                className={`rounded-md border px-4 py-2.5 text-xs ${
                  lockNotice.ok
                    ? 'border-[#7DB88E]/40 bg-[#142018] text-[#D8F0DF]'
                    : 'border-[#E07A6B]/40 bg-[#261614] text-[#F4CFC9]'
                }`}
              >
                {lockNotice.msg}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {LOCKABLE_AREAS.map((area) => {
                const locked = studio.travas.includes(area.id);
                const busy = syncingLock === area.id;
                return (
                  <button
                    key={area.id}
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggleLock(area.id)}
                    className={`min-h-[48px] flex items-center justify-between rounded-lg border p-4 text-left text-xs transition-colors cursor-pointer disabled:opacity-60 ${
                      locked
                        ? 'border-[#D4A14B] bg-[#1D1A12] text-[#F4F1EA]'
                        : 'border-white/10 bg-[#161619] text-[#D8D4CB] hover:border-white/25'
                    }`}
                  >
                    <span className="font-medium">{area.label}</span>
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#D4A14B]" />
                    ) : locked ? (
                      <Lock className="h-4 w-4 text-[#D4A14B]" />
                    ) : (
                      <Unlock className="h-4 w-4 text-[#9C9A93]" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* DETERMINISTIC CONTINUITY GRAPH */}
          <section className="rounded-lg border border-white/10 bg-[#161619] p-4 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#D4A14B]">
                  <GitBranch className="h-4 w-4" />
                  <span className="font-medium">Grafo Determinístico de Continuidade</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F4F1EA]">
                  {localGraph.nodes.length} entidades · {localGraph.edges.length} conexões mapeadas
                </h3>
                <p className="text-xs text-[#9C9A93]">
                  Verificação estrutural sem custo de IA: regras físicas do mundo, saltos etários e
                  consistência de paleta.
                </p>
              </div>
              <button
                type="button"
                disabled={serverGraphLoading}
                onClick={handleServerContinuityRefresh}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-md border border-white/20 px-3.5 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {serverGraphLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5" />
                )}
                Validar grafo no servidor
              </button>
            </div>

            {serverGraphInfo && (
              <p className="rounded border border-white/10 bg-[#0E0E10] px-3.5 py-2.5 text-xs text-[#D8D4CB]">
                {serverGraphInfo}
              </p>
            )}

            {deterministicFindings.length === 0 ? (
              <div className="rounded border border-[#7DB88E]/30 bg-[#142018] px-4 py-3 text-xs text-[#D8F0DF] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#7DB88E]" />
                <span>
                  Nenhuma violação estrutural determinística detectada neste projeto.
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {deterministicFindings.map((f, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-[#E07A6B]/40 bg-[#261614] p-3.5 text-xs space-y-1"
                  >
                    <p className="font-semibold text-[#F4CFC9] flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#E07A6B]" />
                      [{f.gravidade.toUpperCase()}] {f.descricao}
                    </p>
                    <p className="font-mono text-[11px] text-[#D8D4CB]">{f.evidencia}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="impact-area-select" className="text-xs font-medium text-[#D8D4CB]">
                  Simular impacto se você editar:
                </label>
                <select
                  id="impact-area-select"
                  value={impactArea}
                  onChange={(e) => setImpactArea(e.target.value)}
                  className="min-h-[38px] rounded border border-white/15 bg-[#0E0E10] px-3 py-1.5 text-xs text-[#F4F1EA]"
                >
                  <option value="mundo">01. Mundo & Regras</option>
                  <option value="personagens">02. Personagens</option>
                  <option value="trajes">03. Trajes & Merch</option>
                  <option value="cores">04. Cores & Luz</option>
                  <option value="episodios">05. Episódios</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {impactNodes.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-white/10 bg-[#0E0E10] px-3 py-2 text-xs text-[#D8D4CB]"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Alertas de impacto em cascata
            </h3>
            {studio.alertasImpacto.length === 0 ? (
              <p className="text-xs text-[#9C9A93]">
                Nenhum alerta de impacto aberto. Sempre que você editar um capítulo estrutural, o
                Cânone sinaliza automaticamente quais outras áreas precisam de revisão.
              </p>
            ) : (
              <div className="space-y-3">
                {studio.alertasImpacto.map((al) => (
                  <div
                    key={al.id}
                    className="rounded-lg border border-white/10 bg-[#161619] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {al.resolvido ? (
                          <ShieldCheck className="h-4 w-4 text-[#7DB88E]" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-[#D4A14B]" />
                        )}
                        <span className="font-semibold text-[#F4F1EA]">{al.origemAlteracao}</span>
                      </div>
                      <p className="text-[#D8D4CB]">{al.explicacao}</p>
                      <p className="text-[#9C9A93]">
                        Áreas afetadas: {al.areasImpactadas.join(', ')}
                      </p>
                    </div>
                    {!al.resolvido && (
                      <button
                        type="button"
                        onClick={() => handleResolveRipple(al.id)}
                        className="min-h-[40px] rounded border border-white/20 px-3 py-1.5 text-[#F4F1EA] hover:border-[#7DB88E] hover:text-[#7DB88E] cursor-pointer whitespace-nowrap"
                      >
                        Marcar revisado
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
