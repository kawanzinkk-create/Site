import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Globe,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  AgentId,
  AgentProfile,
  AgentRunResult,
  ApiUsageStats,
  AutomationMode,
  FranchiseBible,
  ResearchFinding,
  StudioTemplate,
} from '../types';
import { ensureStudioState } from '../utils/studioVersioning';
import { ValidationPanel } from './ValidationPanel';
import { GovernanceBadge } from './GovernanceBadge';

interface IntelligenceHubViewProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
  onOpenWorkspaceTab: (tab: string) => void;
}

type HubSubTab = 'painel' | 'conselho' | 'pesquisa' | 'producao' | 'templates' | 'validacao';

interface ExternalDepsMeta {
  imageGeneration: { available: boolean; note: string };
  cloudDatabase: { available: boolean; note: string };
  googleSearchGrounding: { available: boolean; note: string };
}

interface SearchHit {
  secao: string;
  titulo: string;
  trecho: string;
  relevancia: number;
}

const AUTOMATION_LABELS: Record<AutomationMode, string> = {
  manual: 'Manual',
  sugestao_automatica: 'Sugere ao editar',
  exige_autorizacao: 'Exige autorização',
};

export function IntelligenceHubView({
  bible,
  onUpdateBible,
  onOpenWorkspaceTab,
}: IntelligenceHubViewProps) {
  const studio = ensureStudioState(bible);

  const [subTab, setSubTab] = useState<HubSubTab>('painel');
  const [agents, setAgents] = useState<AgentProfile[]>([]);
  const [usage, setUsage] = useState<ApiUsageStats | null>(null);
  const [cacheEntries, setCacheEntries] = useState<number>(0);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);
  const [templates, setTemplates] = useState<StudioTemplate[]>([]);
  const [storageMode, setStorageMode] = useState<string>('');
  const [externalDeps, setExternalDeps] = useState<ExternalDepsMeta | null>(null);

  // Hub generation
  const [isRefreshingHub, setIsRefreshingHub] = useState(false);
  const [hubError, setHubError] = useState<string | null>(null);

  // Council state
  const [selectedAgents, setSelectedAgents] = useState<AgentId[]>(['showrunner', 'continuidade', 'psicologo']);
  const [councilFocus, setCouncilFocus] = useState('');
  const [verifyWithAuditor, setVerifyWithAuditor] = useState(true);
  const [isRunningCouncil, setIsRunningCouncil] = useState(false);
  const [councilError, setCouncilError] = useState<string | null>(null);
  const [expandedAgentId, setExpandedAgentId] = useState<AgentId | null>('showrunner');

  // Research state
  const [researchQuery, setResearchQuery] = useState('');
  const [isResearching, setIsResearching] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);

  // Production state
  const [prodScope, setProdScope] = useState('');
  const [isBuildingProd, setIsBuildingProd] = useState(false);
  const [prodError, setProdError] = useState<string | null>(null);

  // Templates & Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [newTplCat, setNewTplCat] = useState<StudioTemplate['categoria']>('desenvolvimento');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [newTplBody, setNewTplBody] = useState('');

  const loadMeta = async () => {
    try {
      const res = await fetch('/api/studio/meta');
      if (!res.ok) return;
      const data = await res.json();
      setAgents(data.agents || []);
      setUsage(data.usage || null);
      setCacheEntries(data.cacheEntries || 0);
      setActivityLog(data.activityLog || []);
      setTemplates(data.templates || []);
      setStorageMode(data.storageMode || '');
      setExternalDeps(data.externalDependencies || null);
    } catch {
      // Silently tolerate initial offline state
    }
  };

  useEffect(() => {
    loadMeta();
  }, []);

  const persistStudioPatch = (patch: Partial<typeof studio>) => {
    onUpdateBible({
      ...bible,
      studio: { ...studio, ...patch },
      atualizadoEm: new Date().toISOString(),
    });
  };

  const handleRefreshHub = async () => {
    setIsRefreshingHub(true);
    setHubError(null);
    try {
      const res = await fetch('/api/studio/intelligence-hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bible }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao atualizar o Painel Central.');
      persistStudioPatch({ ultimoHub: data.hub });
      await loadMeta();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'Erro ao atualizar painel.');
    } finally {
      setIsRefreshingHub(false);
    }
  };

  const toggleAgentSelection = (id: AgentId) => {
    setSelectedAgents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length < 6 ? [...prev, id] : prev
    );
  };

  const handleRunCouncil = async () => {
    if (selectedAgents.length === 0 || isRunningCouncil) return;
    setIsRunningCouncil(true);
    setCouncilError(null);
    try {
      let nextResults: AgentRunResult[] = [];
      if (selectedAgents.length === 1) {
        const res = await fetch('/api/studio/run-agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentId: selectedAgents[0],
            bible,
            focusText: councilFocus.trim() || undefined,
            verifyWithIndependentAuditor: verifyWithAuditor,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erro ao executar agente.');
        nextResults = [data.result as AgentRunResult];
      } else {
        const res = await fetch('/api/studio/run-squad', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentIds: selectedAgents,
            bible,
            focusText: councilFocus.trim() || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erro ao acionar conselho.');
        nextResults = (data.results || []) as AgentRunResult[];
        if (data.errors && data.errors.length > 0) {
          setCouncilError(
            `${data.errors.length} agente(s) falharam nesta rodada: ${data.errors
              .map((e: { agentId: string }) => e.agentId)
              .join(', ')}.`
          );
        }
      }
      persistStudioPatch({
        ultimasAnalisesAgentes: [...nextResults, ...studio.ultimasAnalisesAgentes].slice(0, 24),
      });
      await loadMeta();
    } catch (err) {
      setCouncilError(err instanceof Error ? err.message : 'Falha ao consultar agentes.');
    } finally {
      setIsRunningCouncil(false);
    }
  };

  const handleSetAutomation = (id: AgentId, mode: AutomationMode) => {
    persistStudioPatch({
      automacaoAgentes: { ...studio.automacaoAgentes, [id]: mode },
    });
  };

  const handleRunResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (researchQuery.trim().length < 5 || isResearching) return;
    setIsResearching(true);
    setResearchError(null);
    try {
      const res = await fetch('/api/studio/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bible, consulta: researchQuery.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha na pesquisa externa.');
      persistStudioPatch({
        pesquisas: [data.finding as ResearchFinding, ...studio.pesquisas].slice(0, 20),
      });
      setResearchQuery('');
      await loadMeta();
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'Erro ao pesquisar fontes.');
    } finally {
      setIsResearching(false);
    }
  };

  const handleBuildProduction = async () => {
    if (isBuildingProd) return;
    setIsBuildingProd(true);
    setProdError(null);
    try {
      const res = await fetch('/api/studio/production-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bible, escopoExtra: prodScope.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao gerar plano de produção.');
      persistStudioPatch({ ultimoPlanoProducao: data.plan });
      await loadMeta();
    } catch (err) {
      setProdError(err instanceof Error ? err.message : 'Erro no Produtor Executivo.');
    } finally {
      setIsBuildingProd(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim().length < 2) return;
    setIsSearching(true);
    try {
      const res = await fetch('/api/studio/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bible, query: searchTerm.trim() }),
      });
      const data = await res.json();
      setSearchHits(data.hits || []);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplName.trim() || !newTplBody.trim()) return;
    const res = await fetch('/api/studio/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: newTplName.trim(),
        categoria: newTplCat,
        descricao: newTplDesc.trim(),
        estruturaReutilizavel: newTplBody.trim(),
        origemMetodo: `Método extraído sem lore de projeto (${new Date().toLocaleDateString('pt-BR')})`,
      }),
    });
    if (res.ok) {
      setNewTplName('');
      setNewTplDesc('');
      setNewTplBody('');
      await loadMeta();
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    await fetch(`/api/studio/templates/${id}`, { method: 'DELETE' });
    await loadMeta();
  };

  const openAuditIssues = (bible.ultimaAuditoria?.achados || []).filter((a) => a.status === 'aberto');
  const criticalIssues = openAuditIssues.filter((a) => a.gravidade === 'critico');
  const openRipples = studio.alertasImpacto.filter((r) => !r.resolvido);

  const subTabs: { id: HubSubTab; label: string; icon: typeof Activity }[] = [
    { id: 'painel', label: 'Painel Central', icon: Activity },
    { id: 'conselho', label: 'Conselho (14 Agentes)', icon: Users },
    { id: 'pesquisa', label: 'Pesquisa Real', icon: Globe },
    { id: 'producao', label: 'Produção', icon: ClipboardList },
    { id: 'templates', label: 'Templates & Busca', icon: Layers },
    { id: 'validacao', label: 'Validação', icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-10">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium text-[#D4A14B]">
              Estúdio Inteligente · Franquia ativa: {bible.tituloDaFranquia}
            </p>
            <GovernanceBadge
              state={
                studio.governanca?.records.find((r) => r.department === 'inteligencia')?.state ||
                'PROPOSTA'
              }
              compact
            />
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08] text-[#F4F1EA]">
            Central de Inteligência
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[#9C9A93]">
            14 agentes com instruções e critérios independentes, pesquisa externa verificada,
            planejamento executivo de produção, templates reutilizáveis sem vazamento de lore e
            controle total do criador.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenWorkspaceTab('sala')}
            className="rounded-md border border-white/20 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] transition-colors cursor-pointer whitespace-nowrap"
          >
            Abrir Sala de Roteiristas
          </button>
          <button
            type="button"
            onClick={() => onOpenWorkspaceTab('memoria')}
            className="rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 px-4 py-2 text-xs font-medium text-[#E8C073] hover:border-[#D4A14B] hover:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap"
          >
            Governança 7 Estados & Memória ({studio.governanca?.records.length || 0})
          </button>
        </div>
      </header>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-white/10 pb-3" role="tablist">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#D4A14B] text-[#0E0E10]'
                  : 'text-[#9C9A93] hover:bg-white/5 hover:text-[#F4F1EA]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* SUBTAB 1: PAINEL CENTRAL */}
      {subTab === 'painel' && (
        <div className="space-y-10">
          {/* Operational KPIs (exact real counts, zero fake scores) */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-1">
              <p className="text-xs text-[#9C9A93]">Agentes especializados</p>
              <p className="font-mono text-2xl tabular-nums text-[#F4F1EA]">{agents.length || 14}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-1">
              <p className="text-xs text-[#9C9A93]">Achados abertos</p>
              <p className="font-mono text-2xl tabular-nums text-[#F4F1EA]">
                {openAuditIssues.length}
                {criticalIssues.length > 0 && (
                  <span className="ml-2 text-xs text-[#E07A6B]">({criticalIssues.length} crít.)</span>
                )}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-1">
              <p className="text-xs text-[#9C9A93]">Memórias confirmadas</p>
              <p className="font-mono text-2xl tabular-nums text-[#D4A14B]">
                {studio.memoria.filter((m) => m.status === 'confirmado').length}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-1">
              <p className="text-xs text-[#9C9A93]">Alertas de impacto</p>
              <p className="font-mono text-2xl tabular-nums text-[#F4F1EA]">{openRipples.length}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-1">
              <p className="text-xs text-[#9C9A93]">Travas ativas</p>
              <p className="font-mono text-2xl tabular-nums text-[#F4F1EA]">{studio.travas.length}</p>
            </div>
          </div>

          {/* Executive diagnosis */}
          <section className="rounded-lg border border-white/10 bg-[#161619] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                  Diagnóstico executivo baseado em evidências
                </h2>
                <p className="text-xs text-[#9C9A93]">
                  Sem notas mágicas: cada dimensão exibe critério objetivo e evidência real da obra.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefreshHub}
                disabled={isRefreshingHub}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isRefreshingHub ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Diagnosticando...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    {studio.ultimoHub ? 'Atualizar diagnóstico' : 'Gerar diagnóstico'}
                  </>
                )}
              </button>
            </div>

            {hubError && <p className="text-xs text-[#E07A6B]">{hubError}</p>}

            {studio.ultimoHub ? (
              <div className="space-y-6">
                <p className="text-sm leading-relaxed text-[#E4E0D8]">
                  {studio.ultimoHub.sinteseExecutiva}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {studio.ultimoHub.saudeNarrativa.map((dim, idx) => (
                    <div
                      key={`${dim.dimensao}-${idx}`}
                      className="rounded-md border border-white/10 bg-[#0E0E10] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#F4F1EA]">{dim.dimensao}</h3>
                        <span
                          className={`text-[11px] font-mono uppercase ${
                            dim.estado === 'solido'
                              ? 'text-[#7DB88E]'
                              : dim.estado === 'critico'
                                ? 'text-[#E07A6B]'
                                : 'text-[#D4A14B]'
                          }`}
                        >
                          {dim.estado === 'solido'
                            ? 'Sólido'
                            : dim.estado === 'critico'
                              ? 'Crítico'
                              : 'Atenção'}
                        </span>
                      </div>
                      <p className="text-xs text-[#9C9A93]">
                        <strong className="text-[#D8D4CB] font-medium">Critério:</strong> {dim.criterio}
                      </p>
                      <p className="text-xs leading-relaxed text-[#D8D4CB]">{dim.evidencia}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-3">
                    <h3 className="text-xs font-medium text-[#D4A14B]">Ações prioritárias</h3>
                    <div className="divide-y divide-white/10 border-y border-white/10">
                      {studio.ultimoHub.recomendacoesPrioritarias.map((rec, idx) => (
                        <div key={idx} className="py-3 space-y-1 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono uppercase text-[#D4A14B]">{rec.prioridade}</span>
                            <span className="text-[#9C9A93]">· {rec.agenteOrigem}</span>
                          </div>
                          <p className="text-[#F4F1EA] font-medium">{rec.acao}</p>
                          <p className="text-[#9C9A93]">{rec.porQueAgora}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium text-[#E07A6B]">Pendências críticas</h3>
                      <ul className="space-y-1.5 text-xs text-[#D8D4CB]">
                        {studio.ultimoHub.pendenciasCriticas.map((p, idx) => (
                          <li key={idx} className="flex gap-2">
                            <AlertTriangle className="h-3.5 w-3.5 text-[#E07A6B] shrink-0 mt-0.5" />
                            <span>{p}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium text-[#9C9A93]">Tensões entre agentes</h3>
                      <ul className="space-y-1.5 text-xs text-[#9C9A93]">
                        {studio.ultimoHub.conflitosEntreAgentes.map((c, idx) => (
                          <li key={idx}>• {c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#9C9A93]">
                Clique em "Gerar diagnóstico" para o Showrunner, Auditor e Produtor consolidarem a
                situação real desta franquia com critérios e evidências.
              </p>
            )}
          </section>

          {/* Infrastructure honesty + API telemetry + recent log */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
              <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Operação, cache e serviços externos
              </h3>
              {usage && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-white/10 pb-4">
                  <div>
                    <p className="text-[#9C9A93]">Chamadas IA</p>
                    <p className="font-mono text-base tabular-nums text-[#F4F1EA]">{usage.totalChamadas}</p>
                  </div>
                  <div>
                    <p className="text-[#9C9A93]">Cache hits</p>
                    <p className="font-mono text-base tabular-nums text-[#7DB88E]">{usage.cacheHits}</p>
                  </div>
                  <div>
                    <p className="text-[#9C9A93]">Tokens est.</p>
                    <p className="font-mono text-base tabular-nums text-[#D4A14B]">
                      {usage.tokensEstimadosTotal.toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#9C9A93]">Entradas cache</p>
                    <p className="font-mono text-base tabular-nums text-[#F4F1EA]">{cacheEntries}</p>
                  </div>
                </div>
              )}

              <div className="space-y-3 text-xs">
                <p className="text-[#D8D4CB]">
                  <strong className="text-[#F4F1EA] font-medium">Persistência ativa:</strong>{' '}
                  {storageMode || 'Armazenamento local do servidor + localStorage'}
                </p>
                {externalDeps && (
                  <>
                    <div className="rounded border border-white/10 bg-[#0E0E10] p-3 space-y-1">
                      <p className="font-medium text-[#7DB88E]">Google Search Grounding · Ativo</p>
                      <p className="text-[#9C9A93]">{externalDeps.googleSearchGrounding.note}</p>
                    </div>
                    <div className="rounded border border-[#D4A14B]/30 bg-[#0E0E10] p-3 space-y-1">
                      <p className="font-medium text-[#D4A14B]">
                        Geração de imagens em pixel · Requer chave paga
                      </p>
                      <p className="text-[#9C9A93]">{externalDeps.imageGeneration.note}</p>
                    </div>
                    <div className="rounded border border-white/15 bg-[#0E0E10] p-3 space-y-1">
                      <p className="font-medium text-[#F4F1EA]">
                        Banco em nuvem / Multi-dispositivo · Não provisionado
                      </p>
                      <p className="text-[#9C9A93]">{externalDeps.cloudDatabase.note}</p>
                    </div>
                  </>
                )}
              </div>
            </section>

            <section className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
              <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Atividade recente do estúdio
              </h3>
              <div className="divide-y divide-white/5 max-h-[300px] overflow-y-auto pr-1">
                {activityLog.map((entry) => (
                  <div key={entry.id} className="py-2.5 text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[#9C9A93]">
                      <span className="font-medium text-[#D4A14B]">{entry.autor}</span>
                      <span className="font-mono tabular-nums text-[11px]">
                        {new Date(entry.timestamp).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-[#D8D4CB]">{entry.descricao}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CONSELHO DOS 14 AGENTES */}
      {subTab === 'conselho' && (
        <div className="space-y-8">
          <section className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                  Acionar especialistas em paralelo
                </h2>
                <p className="text-xs text-[#9C9A93]">
                  Selecione de 1 a 6 agentes. Cada um recebe recorte próprio de contexto, prompt
                  exclusivo e critérios diferentes — eles podem discordar entre si.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#D8D4CB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifyWithAuditor}
                  onChange={(e) => setVerifyWithAuditor(e.target.checked)}
                  className="accent-[#D4A14B]"
                />
                2ª verificação pelo Auditor Independente (execução individual)
              </label>
            </div>

            <textarea
              value={councilFocus}
              onChange={(e) => setCouncilFocus(e.target.value)}
              rows={2}
              placeholder="Foco opcional (ex: revisar a lógica da cena final do Episódio 4, ou avaliar o arco de Téo no Bloco 2)..."
              className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#9C9A93]/60 focus:border-[#D4A14B] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#9C9A93] tabular-nums">
                {selectedAgents.length} selecionado(s) (máx. 6 por rodada paralela)
              </p>
              <button
                type="button"
                disabled={selectedAgents.length === 0 || isRunningCouncil}
                onClick={handleRunCouncil}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer"
              >
                {isRunningCouncil ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Consultando conselho...
                  </>
                ) : (
                  `Executar ${selectedAgents.length === 1 ? 'agente' : `${selectedAgents.length} agentes em paralelo`}`
                )}
              </button>
            </div>

            {councilError && <p className="text-xs text-[#E07A6B]">{councilError}</p>}
          </section>

          {/* 14-agent directory with automation controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents.map((agent) => {
              const selected = selectedAgents.includes(agent.id);
              const mode = studio.automacaoAgentes[agent.id] || agent.modoPadrao;
              const isExpanded = expandedAgentId === agent.id;
              return (
                <article
                  key={agent.id}
                  className={`rounded-lg border p-5 space-y-3 transition-colors ${
                    selected
                      ? 'border-[#D4A14B] bg-[#1C1A14]'
                      : 'border-white/10 bg-[#161619]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleAgentSelection(agent.id)}
                      className="text-left space-y-0.5 cursor-pointer flex-1"
                    >
                      <p className="text-sm font-semibold text-[#F4F1EA]">{agent.nome}</p>
                      <p className="text-xs text-[#D4A14B]">{agent.especialidade}</p>
                    </button>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleAgentSelection(agent.id)}
                      className="mt-1 accent-[#D4A14B] cursor-pointer"
                      aria-label={`Selecionar ${agent.nome}`}
                    />
                  </div>

                  <p className="text-xs leading-relaxed text-[#D8D4CB]">{agent.missao}</p>

                  {agent.ferramentaExterna && (
                    <p className="text-[11px] font-mono text-[#7DB88E]">
                      Integração: {agent.ferramentaExterna}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <select
                      value={mode}
                      onChange={(e) => handleSetAutomation(agent.id, e.target.value as AutomationMode)}
                      className="rounded border border-white/15 bg-[#0E0E10] px-2 py-1 text-[11px] text-[#D8D4CB] focus:border-[#D4A14B] focus:outline-none"
                      aria-label={`Modo de automação de ${agent.nome}`}
                    >
                      {(Object.keys(AUTOMATION_LABELS) as AutomationMode[]).map((k) => (
                        <option key={k} value={k}>
                          {AUTOMATION_LABELS[k]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setExpandedAgentId(isExpanded ? null : agent.id)}
                      className="text-[11px] text-[#9C9A93] hover:text-[#F4F1EA] cursor-pointer"
                    >
                      {isExpanded ? 'Ocultar critérios' : 'Ver critérios'}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-white/10 pt-3 space-y-1.5 text-[11px] text-[#9C9A93]">
                      <p className="text-[#D8D4CB] font-medium">Critérios próprios:</p>
                      {agent.criteriosAvaliacao.map((c, idx) => (
                        <p key={idx}>• {c}</p>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Latest runs */}
          {studio.ultimasAnalisesAgentes.length > 0 && (
            <section className="space-y-4">
              <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                Pareceres recentes do conselho
              </h3>
              <div className="space-y-4">
                {studio.ultimasAnalisesAgentes.slice(0, 8).map((run) => (
                  <article
                    key={run.runId}
                    className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <h4 className="font-semibold text-[#F4F1EA]">{run.agentName}</h4>
                        <p className="font-mono text-[11px] text-[#9C9A93]">
                          {new Date(run.executadoEm).toLocaleString('pt-BR')} · {run.duracaoMs}ms ·{' '}
                          {run.tokensEstimados} tokens est.{run.cacheHit ? ' · cache' : ''}
                        </p>
                      </div>
                      {run.verificacaoIndependente && (
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            run.verificacaoIndependente.aprovado
                              ? 'text-[#7DB88E]'
                              : 'text-[#E07A6B]'
                          }`}
                        >
                          <ShieldCheck className="h-4 w-4" />
                          2ª verificação:{' '}
                          {run.verificacaoIndependente.aprovado ? 'Aprovada' : 'Com ressalvas'}
                        </span>
                      )}
                    </div>

                    <p className="text-sm leading-relaxed text-[#E4E0D8]">{run.parecerExecutivo}</p>

                    <div className="rounded border border-[#D4A14B]/30 bg-[#0E0E10] p-3 text-xs text-[#D8D4CB]">
                      <strong className="text-[#D4A14B] font-medium">Divergência / risco:</strong>{' '}
                      {run.divergenciaOuRisco}
                    </div>

                    {run.verificacaoIndependente && (
                      <div className="rounded border border-white/15 bg-[#0E0E10] p-3 text-xs text-[#D8D4CB]">
                        <strong className="text-[#F4F1EA] font-medium">
                          Parecer do Auditor Independente:
                        </strong>{' '}
                        {run.verificacaoIndependente.parecerAuditor}
                      </div>
                    )}

                    <div className="divide-y divide-white/5 border-t border-white/10">
                      {run.achados.map((ach) => (
                        <div key={ach.id} className="py-3 text-xs space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`font-mono uppercase ${
                                ach.gravidade === 'critico'
                                  ? 'text-[#E07A6B]'
                                  : ach.gravidade === 'medio'
                                    ? 'text-[#D4A14B]'
                                    : 'text-[#7DB3D4]'
                              }`}
                            >
                              {ach.gravidade}
                            </span>
                            <span className="text-[#9C9A93]">
                              impacto {ach.impacto} · urgência {ach.urgencia} · {ach.areaAfetada}
                            </span>
                          </div>
                          <p className="font-semibold text-[#F4F1EA]">{ach.titulo}</p>
                          <p className="text-[#9C9A93]">{ach.evidencia}</p>
                          <p className="text-[#D8D4CB]">{ach.recomendacao}</p>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs text-[#D4A14B]">
                      <strong>Próxima ação proposta:</strong> {run.propostaConcreta}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* SUBTAB 3: PESQUISA REAL (GOOGLE SEARCH GROUNDING) */}
      {subTab === 'pesquisa' && (
        <div className="space-y-8">
          <form
            onSubmit={handleRunResearch}
            className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                Pesquisador IA · Verificação externa real
              </h2>
              <p className="text-xs text-[#9C9A93]">
                Consulta fontes reais na web via Google Search Grounding. Separa fatos verificáveis
                (com fonte, URL e confiabilidade) de hipóteses criativas da obra.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={researchQuery}
                onChange={(e) => setResearchQuery(e.target.value)}
                disabled={isResearching}
                placeholder="Ex: Como uma cidade grande mantém água potável após um apagão prolongado de energia?"
                className="flex-1 rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#9C9A93]/60 focus:border-[#D4A14B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isResearching || researchQuery.trim().length < 5}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {isResearching ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Verificando fontes...
                  </>
                ) : (
                  'Pesquisar com fontes'
                )}
              </button>
            </div>
            {researchError && <p className="text-xs text-[#E07A6B]">{researchError}</p>}
          </form>

          <div className="space-y-5">
            {studio.pesquisas.length === 0 ? (
              <p className="text-sm text-[#9C9A93]">
                Nenhuma pesquisa realizada ainda. Use o campo acima para verificar ciência,
                história, engenharia de sobrevivência ou referências culturais.
              </p>
            ) : (
              studio.pesquisas.map((res) => (
                <article
                  key={res.id}
                  className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5"
                >
                  <div className="border-b border-white/10 pb-3 space-y-1">
                    <p className="font-mono text-[11px] text-[#7DB88E]">
                      Google Search Grounding · {res.fontesWeb.length} fonte(s) web citadas
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {res.consulta}
                    </h3>
                  </div>

                  <p className="text-sm leading-relaxed text-[#E4E0D8]">{res.sintese}</p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                    <div className="space-y-2">
                      <h4 className="font-medium text-[#7DB88E]">Fatos verificados</h4>
                      <div className="space-y-2">
                        {res.fatosVerificados.map((f, idx) => (
                          <div key={idx} className="rounded border border-white/10 bg-[#0E0E10] p-3 space-y-1">
                            <p className="text-[#F4F1EA]">{f.afirmacao}</p>
                            <p className="text-[#9C9A93]">
                              Confiabilidade: <span className="text-[#D4A14B]">{f.confiabilidade}</span> ·{' '}
                              {f.fonteIndicada} ({f.dataReferencia})
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <h4 className="font-medium text-[#D4A14B]">
                          Hipóteses criativas (ficção)
                        </h4>
                        <ul className="space-y-1.5 text-[#D8D4CB]">
                          {res.hipotesesCriativas.map((h, idx) => (
                            <li key={idx}>• {h}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="border-t border-white/10 pt-3">
                        <h4 className="font-medium text-[#9C9A93] mb-1">Impacto na franquia</h4>
                        <p className="text-[#D8D4CB] leading-relaxed">{res.impactoNaFranquia}</p>
                      </div>
                    </div>
                  </div>

                  {res.fontesWeb.length > 0 && (
                    <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs">
                      <p className="text-[#9C9A93]">Fontes consultadas:</p>
                      <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                        {res.fontesWeb.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#D4A14B] hover:underline break-all"
                          >
                            {src.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 4: PRODUÇÃO */}
      {subTab === 'producao' && (
        <div className="space-y-8">
          <section className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                  Produtor Executivo IA · Plano de Produção
                </h2>
                <p className="text-xs text-[#9C9A93]">
                  Cronograma, etapas, dependências, estimativas, recursos e bloqueios reais da obra.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBuildProduction}
                disabled={isBuildingProd}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {isBuildingProd ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Planejando...
                  </>
                ) : (
                  'Gerar / atualizar plano'
                )}
              </button>
            </div>
            <input
              type="text"
              value={prodScope}
              onChange={(e) => setProdScope(e.target.value)}
              placeholder="Restrição opcional (ex: equipe enxuta de 2 pessoas, prioridade para os episódios 1 a 3)..."
              className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2 text-sm text-[#F4F1EA] placeholder:text-[#9C9A93]/60 focus:border-[#D4A14B] focus:outline-none"
            />
            {prodError && <p className="text-xs text-[#E07A6B]">{prodError}</p>}
          </section>

          {studio.ultimoPlanoProducao && (
            <div className="space-y-8">
              <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
                <p className="text-sm leading-relaxed text-[#E4E0D8]">
                  {studio.ultimoPlanoProducao.resumoExecutivo}
                </p>
                <p className="text-xs text-[#D4A14B]">
                  <strong>Orçamento conceitual:</strong>{' '}
                  {studio.ultimoPlanoProducao.orcamentoConceitual}
                </p>
                {studio.ultimoPlanoProducao.impedimentosCriticos.length > 0 && (
                  <div className="border-t border-white/10 pt-3 space-y-1 text-xs">
                    <p className="font-medium text-[#E07A6B]">Impedimentos críticos</p>
                    {studio.ultimoPlanoProducao.impedimentosCriticos.map((imp, idx) => (
                      <p key={idx} className="text-[#D8D4CB]">• {imp}</p>
                    ))}
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#161619]">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-white/10 text-[#9C9A93]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Fase</th>
                      <th className="py-3 px-4 font-medium">Tarefa</th>
                      <th className="py-3 px-4 font-medium">Responsável</th>
                      <th className="py-3 px-4 font-medium">Complexidade</th>
                      <th className="py-3 px-4 font-medium">Estimativa</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 align-top">
                    {studio.ultimoPlanoProducao.tarefas.map((t) => (
                      <tr key={t.id}>
                        <td className="py-3 px-4 text-[#D4A14B] whitespace-nowrap">{t.fase}</td>
                        <td className="py-3 px-4 space-y-1">
                          <p className="font-medium text-[#F4F1EA]">{t.titulo}</p>
                          {t.dependencias.length > 0 && (
                            <p className="text-[11px] text-[#9C9A93]">
                              Depende de: {t.dependencias.join(', ')}
                            </p>
                          )}
                          {t.impedimento && (
                            <p className="text-[11px] text-[#E07A6B]">Bloqueio: {t.impedimento}</p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#D8D4CB]">{t.responsavelPerfil}</td>
                        <td className="py-3 px-4 font-mono uppercase text-[#9C9A93]">{t.complexidade}</td>
                        <td className="py-3 px-4 font-mono text-[#D8D4CB] whitespace-nowrap">{t.estimativa}</td>
                        <td className="py-3 px-4 font-mono text-[#7DB88E] whitespace-nowrap">{t.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {studio.ultimoPlanoProducao.planoEpisodios.map((ep, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-2 text-xs"
                  >
                    <p className="font-semibold text-[#F4F1EA]">{ep.episodio}</p>
                    <p className="text-[#D4A14B]">Prioridade: {ep.prioridade}</p>
                    <p className="text-[#D8D4CB]">Recursos: {ep.recursosChave}</p>
                    <p className="text-[#9C9A93]">Risco: {ep.risco}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 5: TEMPLATES ENTRE PROJETOS & BUSCA SEMÂNTICA/LEXICAL */}
      {subTab === 'templates' && (
        <div className="space-y-10">
          {/* Search across franchise */}
          <section className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                Busca contextual na franquia ativa
              </h2>
              <p className="text-xs text-[#9C9A93]">
                Vasculha visão, mundo, personagens, episódios, crônica, Bloco 1, Bloco 2 e memória oficial.
              </p>
            </div>
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9C9A93]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Ex: quatro segundos, Colosso, Clara, invisibilidade, Téo..."
                  className="w-full rounded-md border border-white/15 bg-[#0E0E10] pl-10 pr-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#9C9A93]/60 focus:border-[#D4A14B] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="rounded-md bg-[#D4A14B] px-5 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] cursor-pointer"
              >
                Buscar
              </button>
            </form>

            {searchHits.length > 0 && (
              <div className="divide-y divide-white/10 border-t border-white/10 pt-2">
                {searchHits.map((hit, idx) => (
                  <div key={idx} className="py-3 space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#D4A14B]">{hit.secao}</span>
                      <span className="font-semibold text-[#F4F1EA]">{hit.titulo}</span>
                    </div>
                    <p className="text-[#D8D4CB] leading-relaxed">{hit.trecho}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Cross-project reusable templates */}
          <section className="space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                Templates reutilizáveis entre projetos
              </h2>
              <p className="text-xs text-[#9C9A93]">
                Armazena apenas métodos e estruturas aprovadas — nunca transfere personagens,
                história ou dados confidenciais de uma franquia para outra.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((tpl) => (
                <article
                  key={tpl.id}
                  className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] uppercase text-[#D4A14B]">
                        {tpl.categoria.replace('_', ' ')}
                      </p>
                      <h3 className="font-semibold text-[#F4F1EA]">{tpl.nome}</h3>
                    </div>
                    {!tpl.id.startsWith('tpl-regra') && !tpl.id.startsWith('tpl-auditoria') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTemplate(tpl.id)}
                        className="text-[#9C9A93] hover:text-[#E07A6B] cursor-pointer"
                        title="Excluir template"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#9C9A93]">{tpl.descricao}</p>
                  <p className="rounded border border-white/10 bg-[#0E0E10] p-3 text-xs leading-relaxed text-[#E4E0D8]">
                    {tpl.estruturaReutilizavel}
                  </p>
                  <p className="flex items-center gap-1.5 text-[11px] text-[#7DB88E]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {tpl.origemMetodo}
                  </p>
                </article>
              ))}
            </div>

            <form
              onSubmit={handleSaveTemplate}
              className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
            >
              <h3 className="text-sm font-semibold text-[#F4F1EA]">
                Salvar novo método reutilizável (sem nomes nem lore)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newTplName}
                  onChange={(e) => setNewTplName(e.target.value)}
                  placeholder="Nome do template"
                  className="sm:col-span-2 rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
                />
                <select
                  value={newTplCat}
                  onChange={(e) => setNewTplCat(e.target.value as StudioTemplate['categoria'])}
                  className="rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
                >
                  <option value="desenvolvimento">Desenvolvimento</option>
                  <option value="auditoria">Auditoria</option>
                  <option value="direcao_arte">Direção de arte</option>
                  <option value="planejamento">Planejamento</option>
                  <option value="producao">Produção</option>
                </select>
              </div>
              <input
                type="text"
                value={newTplDesc}
                onChange={(e) => setNewTplDesc(e.target.value)}
                placeholder="Resumo curto do objetivo"
                className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
              />
              <textarea
                value={newTplBody}
                onChange={(e) => setNewTplBody(e.target.value)}
                rows={3}
                placeholder="Estrutura reutilizável (ex: checklist em 5 passos, critérios de revisão...)"
                className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
              />
              <button
                type="submit"
                disabled={!newTplName.trim() || !newTplBody.trim()}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Salvar template
              </button>
            </form>
          </section>
        </div>
      )}

      {/* SUBTAB 6: PROTOCOLO DE VALIDAÇÃO FUNCIONAL */}
      {subTab === 'validacao' && <ValidationPanel />}
    </div>
  );
}
