import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileSearch,
  FlaskConical,
  GitBranch,
  History,
  Layers,
  Loader2,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { FranchiseBible } from '../types';
import {
  CENTRAL_MODULES_META,
  type CanonChangeHistoryEntry,
  type CentralAuditReport,
  type CentralAuditStatus,
  type CentralIntegridadeState,
  type CentralModuleId,
  type GroupedCauseReport,
} from '../utils/centralIntegridadeTypes';
import {
  createInitialCentralIntegridadeState,
  parseEpisodeDurationSeconds,
} from '../utils/centralIntegridadeSeed';
import {
  runCentralIntegridadeAudit,
  type IntegritySimulationScenario,
} from '../utils/centralIntegridadeEngine';
import { ULTIMA_TELA_BIBLE } from '../data/ultimaTelaBible';
import { badgeToneClasses, computeIntegrityBadge } from '../utils/statusBadges';

interface CentralDeIntegridadePanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
}

type CentralSubTab = 'modulos' | 'causas' | 'simulador' | 'registro';

const STATUS_META: Record<
  CentralAuditStatus,
  { label: string; textClass: string; borderClass: string; bgClass: string }
> = {
  APROVADO: {
    label: 'APROVADO',
    textClass: 'text-[#7DB88E]',
    borderClass: 'border-[#7DB88E]/40',
    bgClass: 'bg-[#7DB88E]/10',
  },
  REVISAO_NECESSARIA: {
    label: 'REVISÃO NECESSÁRIA',
    textClass: 'text-[#D4A14B]',
    borderClass: 'border-[#D4A14B]/40',
    bgClass: 'bg-[#D4A14B]/10',
  },
  REPROVADO: {
    label: 'REPROVADO',
    textClass: 'text-[#E07A6B]',
    borderClass: 'border-[#E07A6B]/40',
    bgClass: 'bg-[#E07A6B]/10',
  },
  NAO_VERIFICADO: {
    label: 'NÃO VERIFICADO',
    textClass: 'text-[#9C9A93]',
    borderClass: 'border-white/20',
    bgClass: 'bg-white/[0.04]',
  },
};

const ACCEPTANCE_EXAMPLE_SCRIPT = `Episódio 2 — Rascunho de Teste
Na chuva forte, Maya projetou uma lembrança e manipulou 7 pessoas ao mesmo tempo a 20 metros de distância, lendo a mente do comandante sem encostar em ninguém.
O tenente ligou o wi-fi e o gps portátil do celular comum achado na mochila para enviar coordenadas à cidade.
Mais tarde na entrada, o Colosso saltou sobre o muro e atravessou a Ponte Velha de 18 toneladas sem dano nenhum. O Téo assumiu o comando do Colosso e dominou o combate imediatamente sem nenhum treino.
O ferimento que Caio sofreu no ombro desapareceu sem cicatriz no dia seguinte.

Episódio 5 — Rascunho de Teste
Novamente, Maya controlou 8 pessoas a 25 metros na praça, enquanto Caio usou a Trama com 20 kg sem nenhum custo físico ou atraso.
Em pânico absoluto, nenhuma placa recuou e Téo repetiu manobras de combate no Colosso de 24 toneladas sem desgaste de bateria.`;

function formatIsoPtBr(iso?: string): string {
  if (!iso) return 'Não executado';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return iso;
  }
}

export function CentralDeIntegridadePanel({
  bible,
  onUpdateBible,
}: CentralDeIntegridadePanelProps) {
  const initialCentral: CentralIntegridadeState = useMemo(
    () =>
      bible.studio?.centralIntegridade?.registroMestre
        ? bible.studio.centralIntegridade
        : createInitialCentralIntegridadeState(bible),
    [bible]
  );

  const [subTab, setSubTab] = useState<CentralSubTab>('modulos');
  const [selectedModuleId, setSelectedModuleId] = useState<CentralModuleId>('pulso_tecnologia');
  const [isAuditing, setIsAuditing] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isEnrichingAi, setIsEnrichingAi] = useState(false);
  const [showFull13Report, setShowFull13Report] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Simulator state
  const [simScriptText, setSimScriptText] = useState('');
  const [simResultReport, setSimResultReport] = useState<CentralAuditReport | null>(null);
  const [simQuickTargets, setSimQuickTargets] = useState<number>(6);
  const [simQuickDist, setSimQuickDist] = useState<number>(12);
  const [simQuickBridgeCapacity, setSimQuickBridgeCapacity] = useState<number>(24);
  const [simQuickTeoHours, setSimQuickTeoHours] = useState<number>(18);

  // Human decision inputs per cause group
  const [humanAuthor, setHumanAuthor] = useState('Criador (Validação Humana)');
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [savingDecisionId, setSavingDecisionId] = useState<string | null>(null);

  // Registry accordion
  const [regSection, setRegSection] = useState<
    'tech' | 'henrique' | 'poderes' | 'colossos' | 'crono' | 'comunidades' | 'arcos' | 'pilares' | 'historico'
  >('tech');

  const currentReport = initialCentral.ultimoRelatorio ?? null;
  const currentStatus: CentralAuditStatus = currentReport?.resultadoFinal ?? 'NAO_VERIFICADO';
  const statusStyle = STATUS_META[currentStatus];

  // Hydrate persisted server ledger on mount (non-destructive merge)
  useEffect(() => {
    let active = true;
    fetch(`/api/v1/integrity/${encodeURIComponent(bible.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const serverReports: CentralAuditReport[] = Array.isArray(data.historicoRelatorios)
          ? data.historicoRelatorios
          : [];
        const serverChanges: CanonChangeHistoryEntry[] = Array.isArray(data.historicoAlteracoes)
          ? data.historicoAlteracoes
          : [];

        const hasNewerServerReport =
          serverReports.length > 0 &&
          (!initialCentral.ultimoRelatorio ||
            Date.parse(serverReports[0].dataAnalise) >
              Date.parse(initialCentral.ultimoRelatorio.dataAnalise));

        if (hasNewerServerReport || serverChanges.length > (initialCentral.historicoAlteracoes?.length || 0)) {
          onUpdateBible({
            ...bible,
            studio: {
              ...(bible.studio || {
                memoria: [],
                versoes: [],
                travas: [],
                alertasImpacto: [],
                referenciasVisuais: [],
                historicoSalas: [],
                ultimasAnalisesAgentes: [],
                analisesPersonagens: [],
                simulacoesPersonagens: [],
                relatoriosVisuais: [],
                pesquisas: [],
                simulacoesPublico: [],
                automacaoAgentes: {
                  showrunner: 'sugestao_automatica',
                  continuidade: 'sugestao_automatica',
                  editor_literario: 'sugestao_automatica',
                  auditor_independente: 'exige_autorizacao',
                  pesquisador: 'exige_autorizacao',
                },
              }),
              centralIntegridade: {
                ...initialCentral,
                ultimoRelatorio: hasNewerServerReport ? serverReports[0] : initialCentral.ultimoRelatorio,
                historicoRelatorios:
                  serverReports.length > 0 ? serverReports : initialCentral.historicoRelatorios,
                historicoAlteracoes:
                  serverChanges.length > 0 ? serverChanges : initialCentral.historicoAlteracoes,
              },
            },
          });
        }
      })
      .catch(() => {
        // Offline / preview fallback silently keeps local studio state
      });
    return () => {
      active = false;
    };
    // Only run on project id switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bible.id]);

  // Detect whether episodes in this cached bible still carry legacy 50-60s duration
  const hasLegacyShortEpisodes = useMemo(() => {
    if (bible.id !== ULTIMA_TELA_BIBLE.id) return false;
    return (bible.episodios || []).some((ep) => {
      const secs = parseEpisodeDurationSeconds(ep.duracaoEstimada);
      return secs > 0 && secs < 150;
    });
  }, [bible.id, bible.episodios]);

  const handleUpgradeEpisodesTo3Min = () => {
    const now = new Date().toISOString();
    const updatedPrompts = (bible.prompts || []).map((p) => {
      const seedPrompt = ULTIMA_TELA_BIBLE.prompts.find((sp) => sp.id === p.id);
      return p.id === 'roteiro' && seedPrompt ? seedPrompt : p;
    });
    const nextRegistry = {
      ...initialCentral.registroMestre,
      episodiosPadrao: createInitialCentralIntegridadeState({
        ...bible,
        episodios: ULTIMA_TELA_BIBLE.episodios,
      }).registroMestre.episodiosPadrao,
    };

    const nextChange: CanonChangeHistoryEntry = {
      id: `chg-ep3min-${Date.now()}`,
      moduloOrigem: 'episodios_ritmo',
      campoOuRegra: 'episodios (Temporada 1 completa)',
      valorAnterior: 'Episódios em 50–60s',
      novoValor: 'Todos os 6 episódios reescritos para 3 min (180s) com 5 cenas cada',
      motivo: 'Alinhamento aprovado pelo criador à regra oficial de 3 minutos (Parte 3 §11).',
      responsavel: humanAuthor || 'Criador',
      data: now,
      aprovacao: 'aprovada_humano',
      documentosAfetados: ['Episódios 01–06', 'Prompt Mestre de Roteiro', 'Storyboard Kling AI Ep. 01'],
    };

    const updatedBible: FranchiseBible = {
      ...bible,
      atualizadoEm: now,
      episodios: ULTIMA_TELA_BIBLE.episodios,
      prompts: updatedPrompts,
      studio: {
        ...bible.studio!,
        centralIntegridade: {
          ...initialCentral,
          registroMestre: nextRegistry,
          historicoAlteracoes: [nextChange, ...(initialCentral.historicoAlteracoes || [])],
        },
      },
    };
    onUpdateBible(updatedBible);
    setFeedbackMsg(
      'Episódios 01–06 sincronizados para o padrão oficial de 3 minutos (180s). Clique em "Auditar Cânone Completo" para revalidar.'
    );
    setErrorMsg(null);
  };

  const commitReportToBible = (
    report: CentralAuditReport,
    serverHistory?: CentralAuditReport[],
    serverChanges?: CanonChangeHistoryEntry[]
  ) => {
    const nextHistory = serverHistory?.length
      ? serverHistory
      : [report, ...(initialCentral.historicoRelatorios || []).filter((r) => r.reportId !== report.reportId)].slice(0, 20);

    onUpdateBible({
      ...bible,
      atualizadoEm: new Date().toISOString(),
      studio: {
        ...bible.studio!,
        centralIntegridade: {
          ...initialCentral,
          ultimoRelatorio: report,
          historicoRelatorios: nextHistory,
          historicoAlteracoes: serverChanges?.length
            ? serverChanges
            : initialCentral.historicoAlteracoes,
        },
      },
    });
  };

  const handleRunFullAudit = async () => {
    setIsAuditing(true);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch('/api/v1/integrity/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          registroMestre: initialCentral.registroMestre,
          persistir: true,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          report: CentralAuditReport;
          historicoRelatorios?: CentralAuditReport[];
          historicoAlteracoes?: CanonChangeHistoryEntry[];
        };
        commitReportToBible(data.report, data.historicoRelatorios, data.historicoAlteracoes);
        setFeedbackMsg(
          `Auditoria determinística dos 12 módulos concluída e gravada (${data.report.problemasEncontrados.length} ocorrência(s)).`
        );
      } else {
        throw new Error('Falha no endpoint de auditoria');
      }
    } catch {
      const localReport = runCentralIntegridadeAudit({
        bible,
        registroMestre: initialCentral.registroMestre,
      });
      commitReportToBible(localReport);
      setFeedbackMsg(
        `Auditoria local dos 12 módulos executada (${localReport.problemasEncontrados.length} ocorrência(s)).`
      );
    } finally {
      setIsAuditing(false);
    }
  };

  const handleRunSimulation = async (overrideText?: string) => {
    setIsSimulating(true);
    setErrorMsg(null);
    const textToUse = overrideText ?? simScriptText;
    const scenario: IntegritySimulationScenario = {
      alvoTitulo: 'Simulação na Central de Integridade',
      textoRoteiro: textToUse.trim() ? textToUse : undefined,
      poderTeste:
        simQuickTargets !== 6 || simQuickDist !== 12
          ? {
              personagem: 'Maya',
              pessoasAfetadas: simQuickTargets,
              distanciaMetros: simQuickDist,
            }
          : undefined,
      colossoTeste:
        simQuickBridgeCapacity < 24 || simQuickTeoHours < 4
          ? {
              massaToneladas: 24,
              capacidadePonteToneladas: simQuickBridgeCapacity,
              acao: 'atravessar_ponte',
              piloto: 'Téo Amaral',
              horasTreinoPiloto: simQuickTeoHours,
            }
          : undefined,
    };

    try {
      const res = await fetch('/api/v1/integrity/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          registroMestre: initialCentral.registroMestre,
          scenario,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { report: CentralAuditReport };
        setSimResultReport(data.report);
      } else {
        throw new Error('Simulação via API falhou');
      }
    } catch {
      const localSim = runCentralIntegridadeAudit({
        bible,
        registroMestre: initialCentral.registroMestre,
        scenario,
      });
      setSimResultReport(localSim);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleEnrichWithAi = async () => {
    if (!currentReport) return;
    setIsEnrichingAi(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/integrity/ai-enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          report: currentReport,
          focoPergunta:
            'Resuma interpretações dramáticas úteis separando claramente fatos do Registro Mestre e sugestões opcionais.',
        }),
      });
      const data = (await res.json()) as {
        analiseIaOpcional?: CentralAuditReport['analiseIaOpcional'];
      };
      if (data.analiseIaOpcional) {
        const updatedReport: CentralAuditReport = {
          ...currentReport,
          analiseIaOpcional: data.analiseIaOpcional,
        };
        commitReportToBible(updatedReport);
      }
    } catch {
      setErrorMsg('Não foi possível consultar o aprofundamento opcional por IA neste momento.');
    } finally {
      setIsEnrichingAi(false);
    }
  };

  const handleHumanDecision = async (
    group: GroupedCauseReport,
    decisao: 'aprovada' | 'revisao_solicitada' | 'rejeitada'
  ) => {
    if (!currentReport) return;
    const motivo = (decisionNotes[group.causaId] || '').trim();
    if (motivo.length < 4) {
      setErrorMsg('Regra 3 & 7: informe um motivo curto (mín. 4 caracteres) antes de registrar decisão humana.');
      return;
    }

    setSavingDecisionId(group.causaId);
    setErrorMsg(null);
    const now = new Date().toISOString();

    const changePayload: CanonChangeHistoryEntry = {
      id: `chg-${Date.now()}`,
      moduloOrigem: group.moduloOrigem,
      campoOuRegra: group.tituloCentral,
      valorAnterior: `Status aberto (${group.ocorrenciasIds.length} ocorrência(s) em ${group.episodiosAfetados.join(', ')})`,
      novoValor: `${decisao.toUpperCase()} — ${group.solucaoEstruturalCentral}`,
      motivo,
      responsavel: humanAuthor.trim() || 'Criador',
      data: now,
      aprovacao:
        decisao === 'aprovada'
          ? 'aprovada_humano'
          : decisao === 'rejeitada'
            ? 'rejeitada'
            : 'proposta_pendente',
      documentosAfetados: group.cenasPosterioresAfetadas.length
        ? group.cenasPosterioresAfetadas
        : group.episodiosAfetados,
    };

    try {
      const res = await fetch('/api/v1/integrity/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: bible.id,
          reportId: currentReport.reportId,
          causaId: group.causaId,
          decisao,
          actorType: 'humano',
          responsavel: changePayload.responsavel,
          motivo,
          campoOuRegra: changePayload.campoOuRegra,
          valorAnterior: changePayload.valorAnterior,
          novoValor: changePayload.novoValor,
          documentosAfetados: changePayload.documentosAfetados,
          moduloOrigem: group.moduloOrigem,
        }),
      });

      const updatedGroups = currentReport.gruposCausaCentral.map((g) =>
        g.causaId === group.causaId
          ? {
              ...g,
              decisaoHumana: decisao,
              observacaoHumana: motivo,
              decididoEm: now,
              decididoPor: changePayload.responsavel,
            }
          : g
      );
      const updatedReport: CentralAuditReport = {
        ...currentReport,
        gruposCausaCentral: updatedGroups,
        decisaoHumana: {
          status:
            decisao === 'aprovada'
              ? 'aprovado'
              : decisao === 'rejeitada'
                ? 'rejeitado'
                : 'revisao_solicitada',
          responsavel: changePayload.responsavel,
          motivo,
          data: now,
        },
      };

      let serverHistory = initialCentral.historicoRelatorios;
      let serverChanges = [changePayload, ...(initialCentral.historicoAlteracoes || [])];

      if (res.ok) {
        const data = (await res.json()) as {
          state?: {
            historicoRelatorios?: CentralAuditReport[];
            historicoAlteracoes?: CanonChangeHistoryEntry[];
          };
        };
        if (data.state?.historicoRelatorios) serverHistory = data.state.historicoRelatorios;
        if (data.state?.historicoAlteracoes) serverChanges = data.state.historicoAlteracoes;
      }

      commitReportToBible(updatedReport, serverHistory, serverChanges);
      setFeedbackMsg(`Decisão humana (${decisao}) gravada no Histórico de Alterações.`);
    } catch {
      setErrorMsg('Falha ao gravar decisão no servidor.');
    } finally {
      setSavingDecisionId(null);
    }
  };

  const selectedModuleSummary = currentReport?.resultadosModulos.find(
    (m) => m.moduloId === selectedModuleId
  );
  const selectedModuleFindings =
    currentReport?.problemasEncontrados.filter((f) => f.moduloId === selectedModuleId) || [];

  return (
    <div className="space-y-8">
      {/* Header & Veredito Determinístico */}
      <section className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4A14B]">
              Central de Integridade Narrativa · 12 Módulos Determinísticos
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
              Registro Mestre, Verificação Cruzada & Simulação
            </h2>
            <p className="text-sm leading-relaxed text-[#9C9A93]">
              Regras físicas, limitações de poderes, cronologia, continuidade visual e episódios de 3
              minutos auditados em código antes de aprovar roteiros ou animações. Nenhuma regra é
              alterada sem decisão humana.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-3 shrink-0">
            <div
              className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-mono font-semibold ${statusStyle.borderClass} ${statusStyle.bgClass} ${statusStyle.textClass}`}
            >
              {currentStatus === 'APROVADO' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : currentStatus === 'REPROVADO' ? (
                <ShieldAlert className="h-4 w-4" />
              ) : currentStatus === 'REVISAO_NECESSARIA' ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <Clock className="h-4 w-4" />
              )}
              <span>STATUS OFICIAL: {currentReport ? statusStyle.label : 'sem dados'}</span>
            </div>
            {(() => {
              const badge = computeIntegrityBadge(bible);
              return (
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-mono ${badgeToneClasses(badge.tone)}`}
                >
                  {badge.label}
                </span>
              );
            })()}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunFullAudit}
                disabled={isAuditing}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {isAuditing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>Auditar Cânone Completo</span>
              </button>

              <button
                type="button"
                onClick={handleEnrichWithAi}
                disabled={!currentReport || isEnrichingAi}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#D8D4CB] transition-colors hover:border-[#D4A14B] hover:text-[#F4F1EA] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                {isEnrichingAi ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[#D4A14B]" />
                )}
                <span>Aprofundar com IA (Opcional)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px rounded-md border border-white/10 bg-white/10 overflow-hidden">
          <div className="bg-[#0E0E10] p-4 space-y-1">
            <p className="text-[11px] font-mono text-[#9C9A93]">Módulos auditados</p>
            <p className="font-display text-2xl font-semibold tabular-nums text-[#F4F1EA]">
              {currentReport ? currentReport.resultadosModulos.length : 'sem dados'}
            </p>
          </div>
          <div className="bg-[#0E0E10] p-4 space-y-1">
            <p className="text-[11px] font-mono text-[#9C9A93]">Achados abertos</p>
            <p
              className={`font-display text-2xl font-semibold tabular-nums ${
                (currentReport?.problemasEncontrados.length || 0) > 0
                  ? 'text-[#D4A14B]'
                  : 'text-[#F4F1EA]'
              }`}
            >
              {currentReport ? currentReport.problemasEncontrados.length : '—'}
            </p>
          </div>
          <div className="bg-[#0E0E10] p-4 space-y-1">
            <p className="text-[11px] font-mono text-[#9C9A93]">Causas centrais</p>
            <p className="font-display text-2xl font-semibold tabular-nums text-[#F4F1EA]">
              {currentReport ? currentReport.gruposCausaCentral.length : '—'}
            </p>
          </div>
          <div className="bg-[#0E0E10] p-4 space-y-1">
            <p className="text-[11px] font-mono text-[#9C9A93]">Última verificação</p>
            <p className="text-xs font-mono tabular-nums text-[#D8D4CB] pt-1">
              {currentReport ? formatIsoPtBr(currentReport.dataAnalise) : 'NÃO VERIFICADO'}
            </p>
          </div>
        </div>

        {/* Non-destructive 3-min upgrade banner for returning browsers with cached 54s episodes */}
        {hasLegacyShortEpisodes && (
          <div className="rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#F4F1EA]">
                Episódios salvos no navegador ainda estão com duração antiga (50–60s)
              </p>
              <p className="text-xs text-[#D8D4CB] leading-relaxed">
                O padrão oficial da Parte 3 §11 é ~3 minutos (180s). Para não apagar nada sem sua
                ordem, clique ao lado para sincronizar os 6 episódios oficiais reescritos para 3 min.
              </p>
            </div>
            <button
              type="button"
              onClick={handleUpgradeEpisodesTo3Min}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] cursor-pointer whitespace-nowrap"
            >
              Atualizar episódios para 3 min (seed oficial)
            </button>
          </div>
        )}

        {feedbackMsg && (
          <div className="rounded-md border border-[#7DB88E]/40 bg-[#7DB88E]/10 px-4 py-2.5 text-xs text-[#DDF0E2]">
            {feedbackMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-md border border-[#E07A6B]/40 bg-[#E07A6B]/10 px-4 py-2.5 text-xs text-[#F4CFC9]">
            {errorMsg}
          </div>
        )}

        {/* AI Optional Output (strictly separated per Regra 6) */}
        {currentReport?.analiseIaOpcional &&
          (currentReport.analiseIaOpcional.executada || currentReport.analiseIaOpcional.erro) && (
            <div className="rounded-md border border-white/15 bg-[#0E0E10] p-4 space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D4A14B]">
                Análise Interpretativa Opcional (IA) · Separada dos Fatos
              </p>
              <p className="text-xs text-[#9C9A93]">
                {currentReport.analiseIaOpcional.avisoSeparacaoFatos}
              </p>
              {currentReport.analiseIaOpcional.erro && (
                <p className="text-xs text-[#E07A6B]">{currentReport.analiseIaOpcional.erro}</p>
              )}
              {currentReport.analiseIaOpcional.observacoesInterpretativas && (
                <p className="text-sm leading-relaxed text-[#E4E0D8]">
                  {currentReport.analiseIaOpcional.observacoesInterpretativas}
                </p>
              )}
              {currentReport.analiseIaOpcional.sugestoesReescrita &&
                currentReport.analiseIaOpcional.sugestoesReescrita.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1 text-xs text-[#D8D4CB]">
                    {currentReport.analiseIaOpcional.sugestoesReescrita.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                )}
            </div>
          )}
      </section>

      {/* Navigation Strip */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { id: 'modulos' as const, label: 'Visão Geral & 12 Módulos', Icon: Layers },
          {
            id: 'causas' as const,
            label: `Contradições & Causa Central (${currentReport?.gruposCausaCentral.length || 0})`,
            Icon: GitBranch,
          },
          { id: 'simulador' as const, label: 'Simulador / Testar Cena', Icon: FlaskConical },
          {
            id: 'registro' as const,
            label: `Registro Mestre & Histórico (${initialCentral.historicoAlteracoes?.length || 0})`,
            Icon: History,
          },
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#D4A14B] text-[#0E0E10] font-semibold'
                  : 'border border-white/10 bg-[#161619] text-[#D8D4CB] hover:border-[#D4A14B]/50'
              }`}
            >
              <tab.Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBTAB 1: 12 MÓDULOS */}
      {subTab === 'modulos' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {CENTRAL_MODULES_META.map((meta) => {
              const summary = currentReport?.resultadosModulos.find((r) => r.moduloId === meta.id);
              const modStatus: CentralAuditStatus = summary?.status ?? 'NAO_VERIFICADO';
              const st = STATUS_META[modStatus];
              const isSelected = selectedModuleId === meta.id;

              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => setSelectedModuleId(meta.id)}
                  className={`flex flex-col justify-between gap-3 rounded-lg border p-5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#D4A14B] bg-[#1C1C20]'
                      : 'border-white/10 bg-[#161619] hover:border-white/25'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] tabular-nums text-[#9C9A93]">
                        MÓDULO {String(meta.numero).padStart(2, '0')} · {meta.grupo}
                      </span>
                      <span className={`font-mono text-[10px] font-semibold ${st.textClass}`}>
                        {st.label}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                      {meta.nome}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#9C9A93]">
                      {summary ? summary.resumo : meta.resumo}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] font-mono tabular-nums text-[#D8D4CB]">
                    <span>
                      {summary ? `${summary.verificacoesExecutadas} verificações` : 'Aguardando execução'}
                    </span>
                    <span
                      className={
                        summary && summary.problemasDetectados > 0 ? 'text-[#E07A6B]' : 'text-[#9C9A93]'
                      }
                    >
                      {summary ? `${summary.problemasDetectados} alerta(s)` : '—'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Module Details */}
          <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4A14B]">
                  Detalhes do Módulo Selecionado
                </p>
                <h3 className="font-display text-xl font-semibold text-[#F4F1EA] mt-1">
                  {CENTRAL_MODULES_META.find((m) => m.id === selectedModuleId)?.nome}
                </h3>
              </div>
              {selectedModuleSummary && (
                <span
                  className={`font-mono text-xs font-semibold ${STATUS_META[selectedModuleSummary.status].textClass}`}
                >
                  {STATUS_META[selectedModuleSummary.status].label}
                </span>
              )}
            </div>

            {!currentReport ? (
              <p className="text-sm text-[#9C9A93]">
                Estado atual: <strong className="text-[#F4F1EA]">NÃO VERIFICADO</strong>. Clique em
                "Auditar Cânone Completo" acima para rodar todas as regras determinísticas em código.
              </p>
            ) : (
              <div className="space-y-4">
                {selectedModuleSummary?.evidenciasConsulta &&
                  selectedModuleSummary.evidenciasConsulta.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-[#9C9A93]">
                        Entidades auditadas no Registro Mestre
                      </p>
                      <p className="text-xs leading-relaxed text-[#D8D4CB]">
                        {selectedModuleSummary.evidenciasConsulta.join(' · ')}
                      </p>
                    </div>
                  )}

                {selectedModuleFindings.length === 0 ? (
                  <p className="text-sm text-[#7DB88E]">
                    Nenhuma inconsistência detectada por este módulo na última auditoria.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedModuleFindings.map((f) => (
                      <div
                        key={f.id}
                        className="rounded-md border border-white/10 bg-[#0E0E10] p-4 space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#F4F1EA]">{f.regraViolada}</span>
                          <span className="font-mono text-[#D4A14B] uppercase">{f.gravidade}</span>
                        </div>
                        <p className="text-[#D8D4CB]">
                          <strong className="text-[#9C9A93]">Origem vs Conflito:</strong>{' '}
                          {f.ondeOriginal} → {f.ondeConflitante}
                        </p>
                        <p className="text-[#D8D4CB]">
                          <strong className="text-[#9C9A93]">Evidência:</strong> {f.evidencia}
                        </p>
                        <p className="text-[#9C9A93]">{f.explicacaoContradicao}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: CONTRADIÇÕES, CAUSA CENTRAL & RELATÓRIO 13 CAMPOS */}
      {subTab === 'causas' && (
        <div className="space-y-6">
          {!currentReport ? (
            <div className="rounded-lg border border-white/10 bg-[#161619] p-10 text-center space-y-3">
              <FileSearch className="h-7 w-7 text-[#9C9A93] mx-auto" />
              <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Nenhuma auditoria executada ainda
              </h3>
              <p className="text-sm text-[#9C9A93] max-w-md mx-auto">
                Execute "Auditar Cânone Completo" para agrupar achados pela causa raiz e liberar as
                decisões humanas.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#161619] p-4">
                <div className="flex items-center gap-3">
                  <label className="text-xs text-[#9C9A93] whitespace-nowrap" htmlFor="human-author">
                    Responsável humano:
                  </label>
                  <input
                    id="human-author"
                    type="text"
                    value={humanAuthor}
                    onChange={(e) => setHumanAuthor(e.target.value)}
                    className="rounded border border-white/15 bg-[#0E0E10] px-3 py-1.5 text-xs text-[#F4F1EA] focus:border-[#D4A14B] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowFull13Report((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4A14B] hover:text-[#E1B262] cursor-pointer"
                >
                  <span>Relatório Oficial Completo (13 Campos)</span>
                  {showFull13Report ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>

              {showFull13Report && (
                <div className="rounded-lg border border-white/15 bg-[#161619] p-6 space-y-3 text-xs">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4A14B]">
                    Estrutura Obrigatória de Relatório (§14.5)
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[#D8D4CB]">
                    <div>
                      <strong className="text-[#9C9A93]">1. Documento:</strong>{' '}
                      {currentReport.identificacaoDocumento}
                    </div>
                    <div>
                      <strong className="text-[#9C9A93]">2. Versão analisada:</strong> v
                      {currentReport.versaoAnalisada}
                    </div>
                    <div>
                      <strong className="text-[#9C9A93]">3. Data:</strong>{' '}
                      {formatIsoPtBr(currentReport.dataAnalise)}
                    </div>
                    <div>
                      <strong className="text-[#9C9A93]">4. Entrada utilizada:</strong>{' '}
                      {currentReport.entradaUtilizadaResumo}
                    </div>
                    <div>
                      <strong className="text-[#9C9A93]">5. Módulos utilizados:</strong>{' '}
                      {currentReport.modulosUtilizados.length} módulo(s)
                    </div>
                    <div>
                      <strong className="text-[#9C9A93]">6–7. Problemas / Gravidade geral:</strong>{' '}
                      {currentReport.problemasEncontrados.length} ocorrência(s) ·{' '}
                      {currentReport.gravidadeGeral}
                    </div>
                    <div className="md:col-span-2">
                      <strong className="text-[#9C9A93]">8. Regras relacionadas:</strong>{' '}
                      {currentReport.regrasRelacionadas.join(' · ') || 'Nenhuma violação ativa'}
                    </div>
                    <div className="md:col-span-2">
                      <strong className="text-[#9C9A93]">9. Evidências:</strong>{' '}
                      {currentReport.evidenciasContradicao.join(' | ') || 'Nenhuma'}
                    </div>
                    <div className="md:col-span-2">
                      <strong className="text-[#9C9A93]">10. Consequências:</strong>{' '}
                      {currentReport.consequenciasNarrativa.join(' · ') || 'Nenhuma'}
                    </div>
                    <div className="md:col-span-2">
                      <strong className="text-[#9C9A93]">11. Soluções recomendadas:</strong>{' '}
                      {currentReport.solucoesRecomendadas.join(' · ') || 'Nenhuma'}
                    </div>
                    <div>
                      <strong className="text-[#9C9A93]">12. Dependências afetadas:</strong>{' '}
                      {currentReport.dependenciasAfetadas.join(', ') || 'Nenhuma'}
                    </div>
                    <div>
                      <strong className="text-[#9C9A93]">13. Decisão humana / Resultado:</strong>{' '}
                      {currentReport.decisaoHumana.status} · {currentReport.resultadoFinal}
                    </div>
                  </div>
                </div>
              )}

              {currentReport.gruposCausaCentral.length === 0 ? (
                <div className="rounded-lg border border-[#7DB88E]/30 bg-[#161619] p-8 text-center space-y-2">
                  <CheckCircle2 className="h-7 w-7 text-[#7DB88E] mx-auto" />
                  <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                    Zero contradições abertas
                  </h3>
                  <p className="text-sm text-[#9C9A93]">
                    Todos os 12 módulos determinísticos passaram sem inconsistências ou lacunas críticas.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {currentReport.gruposCausaCentral.map((g) => (
                    <article
                      key={g.causaId}
                      className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                            <span className="text-[#D4A14B] uppercase">Causa: {g.causaChave}</span>
                            <span className="text-[#9C9A93]">·</span>
                            <span className="text-[#D8D4CB] tabular-nums">
                              {g.ocorrenciasIds.length} ocorrência(s) agrupada(s)
                            </span>
                            <span className="text-[#9C9A93]">·</span>
                            <span className="text-[#E07A6B] uppercase">Gravidade: {g.gravidade}</span>
                          </div>
                          <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                            {g.tituloCentral}
                          </h3>
                        </div>

                        <span className="font-mono text-xs text-[#D4A14B] shrink-0">
                          Decisão: {g.decisaoHumana.toUpperCase()}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                        <div>
                          <p className="font-medium text-[#9C9A93]">Episódios / Áreas afetadas</p>
                          <p className="text-[#F4F1EA] mt-0.5">{g.episodiosAfetados.join(', ')}</p>
                        </div>
                        <div>
                          <p className="font-medium text-[#9C9A93]">Dependências posteriores (§15)</p>
                          <p className="text-[#D8D4CB] mt-0.5">
                            {g.cenasPosterioresAfetadas.join(', ') || 'Sem cascata externa'}
                          </p>
                        </div>
                        <div className="md:col-span-2">
                          <p className="font-medium text-[#D4A14B]">Solução estrutural única recomendada</p>
                          <p className="text-[#E4E0D8] mt-0.5">{g.solucaoEstruturalCentral}</p>
                        </div>
                      </div>

                      {/* Human governance action box */}
                      <div className="border-t border-white/10 pt-4 space-y-3">
                        <input
                          type="text"
                          value={decisionNotes[g.causaId] || ''}
                          onChange={(e) =>
                            setDecisionNotes((prev) => ({ ...prev, [g.causaId]: e.target.value }))
                          }
                          placeholder="Justificativa humana obrigatória para aprovar, pedir revisão ou rejeitar..."
                          className="w-full rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA] placeholder:text-[#636A70] focus:border-[#D4A14B] focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={savingDecisionId === g.causaId}
                            onClick={() => handleHumanDecision(g, 'aprovada')}
                            className="rounded bg-[#2F4838] px-3 py-1.5 text-xs font-medium text-[#F4F1EA] hover:bg-[#3A5A46] cursor-pointer"
                          >
                            Aprovar alteração
                          </button>
                          <button
                            type="button"
                            disabled={savingDecisionId === g.causaId}
                            onClick={() => handleHumanDecision(g, 'revisao_solicitada')}
                            className="rounded border border-[#D4A14B]/40 px-3 py-1.5 text-xs font-medium text-[#D4A14B] hover:bg-[#D4A14B]/10 cursor-pointer"
                          >
                            Solicitar revisão
                          </button>
                          <button
                            type="button"
                            disabled={savingDecisionId === g.causaId}
                            onClick={() => handleHumanDecision(g, 'rejeitada')}
                            className="rounded border border-[#E07A6B]/40 px-3 py-1.5 text-xs font-medium text-[#E07A6B] hover:bg-[#E07A6B]/10 cursor-pointer"
                          >
                            Rejeitar proposta
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* SUBTAB 3: SIMULADOR / TESTAR CENA */}
      {subTab === 'simulador' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                  Simulador de Rascunho & Limites Físicos
                </h3>
                <p className="text-xs text-[#9C9A93] mt-1">
                  Testa roteiros ou cenários hipotéticos contra o Registro Mestre sem alterar nada no
                  cânone oficial.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSimScriptText(ACCEPTANCE_EXAMPLE_SCRIPT);
                  handleRunSimulation(ACCEPTANCE_EXAMPLE_SCRIPT);
                }}
                className="rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 px-3.5 py-2 text-xs font-medium text-[#D4A14B] hover:bg-[#D4A14B]/20 cursor-pointer whitespace-nowrap"
              >
                Carregar Exemplo de Teste Obrigatório (§19)
              </button>
            </div>

            <textarea
              rows={7}
              value={simScriptText}
              onChange={(e) => setSimScriptText(e.target.value)}
              placeholder="Cole aqui qualquer cena ou roteiro novo para verificar contra Pulso Branco, poderes, Colossos, cronologia, ferimentos e causalidade..."
              className="w-full rounded-md border border-white/15 bg-[#0E0E10] p-4 text-sm text-[#F4F1EA] placeholder:text-[#636A70] focus:border-[#D4A14B] focus:outline-none"
            />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <label className="space-y-1">
                <span className="text-[#9C9A93]">Alvos de Maya (máx. 6)</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={simQuickTargets}
                  onChange={(e) => setSimQuickTargets(Number(e.target.value) || 1)}
                  className="w-full rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-[#F4F1EA] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9C9A93]">Distância de Maya (máx. 12m)</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={simQuickDist}
                  onChange={(e) => setSimQuickDist(Number(e.target.value) || 1)}
                  className="w-full rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-[#F4F1EA] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9C9A93]">Carga da Ponte (Colosso = 24t)</span>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={simQuickBridgeCapacity}
                  onChange={(e) => setSimQuickBridgeCapacity(Number(e.target.value) || 18)}
                  className="w-full rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-[#F4F1EA] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#9C9A93]">Horas de treino do Téo (mín. 4h)</span>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={simQuickTeoHours}
                  onChange={(e) => setSimQuickTeoHours(Number(e.target.value) || 0)}
                  className="w-full rounded border border-white/15 bg-[#0E0E10] px-3 py-2 text-[#F4F1EA] tabular-nums"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={isSimulating}
                onClick={() => handleRunSimulation()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] cursor-pointer"
              >
                {isSimulating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                <span>Simular Cenário nos 12 Módulos</span>
              </button>
            </div>
          </div>

          {simResultReport && (
            <div className="rounded-lg border border-white/15 bg-[#161619] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <h4 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Resultado da Simulação · {simResultReport.gruposCausaCentral.length} causa(s) raiz(es)
                </h4>
                <span
                  className={`font-mono text-xs font-semibold ${STATUS_META[simResultReport.resultadoFinal].textClass}`}
                >
                  {STATUS_META[simResultReport.resultadoFinal].label}
                </span>
              </div>

              {simResultReport.gruposCausaCentral.map((g) => (
                <div
                  key={g.causaId}
                  className="rounded-md border border-[#E07A6B]/30 bg-[#0E0E10] p-4 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F4F1EA]">{g.tituloCentral}</span>
                    <span className="font-mono text-[#E07A6B] uppercase">
                      {g.ocorrenciasIds.length}x · {g.gravidade}
                    </span>
                  </div>
                  <p className="text-[#9C9A93]">
                    Afeta: {g.episodiosAfetados.join(', ')} · Cascata: {g.cenasPosterioresAfetadas.join(', ')}
                  </p>
                  <p className="text-[#D8D4CB]">{g.solucaoEstruturalCentral}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: REGISTRO MESTRE & HISTÓRICO */}
      {subTab === 'registro' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'tech' as const, label: 'Equipamentos & Pulso (9)' },
              { id: 'henrique' as const, label: 'Conhecimento & Filosofia' },
              { id: 'poderes' as const, label: '4 Poderes Oficiais' },
              { id: 'colossos' as const, label: 'Colossos, Ponte & Téo' },
              { id: 'crono' as const, label: 'Cronologia & Ferimentos' },
              { id: 'comunidades' as const, label: '5 Comunidades & Secundários' },
              { id: 'arcos' as const, label: 'Arcos T1–T3 & Originalidade' },
              { id: 'pilares' as const, label: '13 Pilares & 10 Regras' },
              { id: 'historico' as const, label: 'Histórico de Alterações' },
            ].map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setRegSection(sec.id)}
                className={`rounded px-3 py-1.5 text-xs cursor-pointer ${
                  regSection === sec.id
                    ? 'bg-[#D4A14B] text-[#0E0E10] font-semibold'
                    : 'border border-white/10 bg-[#161619] text-[#D8D4CB] hover:border-[#D4A14B]/40'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-xs">
            {regSection === 'tech' && (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Tecnologias e Exceções Autorizadas Pós-Pulso
                </h3>
                {initialCentral.registroMestre.tecnologiasPulso.equipamentos.map((eq) => (
                  <div key={eq.id} className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-semibold text-[#F4F1EA]">{eq.nome}</span>
                      <span className="font-mono text-[#D4A14B]">
                        {eq.categoria} · {eq.estado}
                      </span>
                    </div>
                    <p className="text-[#D8D4CB]">Energia: {eq.fonteEnergia}</p>
                    <p className="text-[#9C9A93]">Limitações: {eq.limitacoes}</p>
                  </div>
                ))}
              </div>
            )}

            {regSection === 'henrique' && (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Classificação do Conhecimento de Henrique & Decisões Filosóficas
                </h3>
                {initialCentral.registroMestre.torreConhecimento.itensConhecimentoHenrique.map((item) => (
                  <div key={item.id} className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-[#F4F1EA]">{item.fato}</span>
                      <span className="font-mono uppercase text-[#D4A14B]">{item.classificacao}</span>
                    </div>
                    <p className="text-[#D8D4CB]">Origem verificável: {item.origemVerificavel}</p>
                    <p className="text-[#9C9A93]">
                      Infra: {item.infraestruturaComunicacao} · Momento: {item.momentoDescoberta}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {regSection === 'poderes' && (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Fichas Determinísticas dos 4 Poderes
                </h3>
                {initialCentral.registroMestre.poderesOficiais.map((p) => (
                  <div key={p.id} className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-[#F4F1EA]">
                        {p.usuario} — {p.nome}
                      </span>
                      <span className="font-mono text-[#D4A14B]">
                        {p.massaMalhaKg ? `${p.massaMalhaKg}kg / ${p.massaFechoGramas}g` : null}
                        {p.alcanceMaxMetros ? `Máx. ${p.alcanceMaxMetros}m` : null}
                        {p.maxPessoasAfetadas ? ` · ${p.maxPessoasAfetadas} alvos` : null}
                      </span>
                    </div>
                    <p className="text-[#D8D4CB]">{p.funcionamento}</p>
                    <p className="text-[#E07A6B]">Proibições: {p.proibicoesAbsolutas.join(' · ')}</p>
                  </div>
                ))}
              </div>
            )}

            {regSection === 'colossos' && (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Colossos (9m / 24t / 6h / 4h), Pontes & Treinamento de Téo
                </h3>
                <div className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-2 text-[#D8D4CB]">
                  <p>
                    <strong className="text-[#D4A14B]">Treino de Téo:</strong>{' '}
                    {initialCentral.registroMestre.combateEColossos.aprendizadoTeo.treinamento} (
                    {initialCentral.registroMestre.combateEColossos.aprendizadoTeo.tempoNecessarioHoras}h)
                  </p>
                  <p>
                    <strong className="text-[#9C9A93]">Pontes registradas:</strong>{' '}
                    {initialCentral.registroMestre.combateEColossos.estruturasEPontes
                      .map((b) => `${b.nome} (${b.capacidadeCargaToneladas}t)`)
                      .join(' · ')}
                  </p>
                </div>
              </div>
            )}

            {regSection === 'crono' && (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Linha do Tempo, Locais & Recuperação de Ferimentos
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {initialCentral.registroMestre.cronologiaGeografia.eventos.map((ev) => (
                    <div key={ev.id} className="rounded border border-white/10 bg-[#0E0E10] p-3">
                      <p className="font-mono text-[#D4A14B]">
                        Dia {ev.diaReferencia} {ev.horario ? `· ${ev.horario}` : ''}
                      </p>
                      <p className="font-semibold text-[#F4F1EA]">{ev.titulo}</p>
                      <p className="text-[#9C9A93]">{ev.local}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 pt-2">
                  <p className="font-medium text-[#D4A14B]">Ferimentos e recuperação mínima</p>
                  {initialCentral.registroMestre.inventarioVisual.ferimentos.map((fer) => (
                    <div key={fer.id} className="rounded border border-white/10 bg-[#0E0E10] p-3 text-[#D8D4CB]">
                      <strong>{fer.personagem}:</strong> {fer.ferimento} (Ep. {fer.episodioInicio} / Dia{' '}
                      {fer.diaInicio} · mín. {fer.recuperacaoMinimaDias} dias)
                    </div>
                  ))}
                </div>
              </div>
            )}

            {regSection === 'comunidades' && (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  5 Comunidades Autônomas & 6 Secundários
                </h3>
                {initialCentral.registroMestre.elencoComunidades.comunidades.map((c) => (
                  <div key={c.id} className="rounded border border-white/10 bg-[#0E0E10] p-3 space-y-1">
                    <p className="font-semibold text-[#F4F1EA]">{c.nome}</p>
                    <p className="text-[#D8D4CB]">Objetivos: {c.objetivos}</p>
                    <p className="text-[#9C9A93]">Conflitos internos: {c.conflitosInternos}</p>
                  </div>
                ))}
              </div>
            )}

            {regSection === 'arcos' && (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Arcos T1–T3 (Lacunas Abertas Declaradas) & Originalidade
                </h3>
                {initialCentral.registroMestre.arcosTemporadas.map((arc) => (
                  <div key={arc.id} className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-1.5">
                    <p className="font-mono text-[#D4A14B]">{arc.temporada}</p>
                    <p className="font-semibold text-[#F4F1EA]">{arc.titulo}</p>
                    <p className="text-[#D8D4CB]">Cadeia: {arc.cadeiaPreparacao.join(' → ')}</p>
                    {arc.lacunasPendentes.length > 0 && (
                      <p className="text-[#D4A14B]">
                        Lacunas abertas (aguardando decisão humana): {arc.lacunasPendentes.join(' · ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {regSection === 'pilares' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#F4F1EA] mb-2">
                    13 Pilares Consolidados do Cânone
                  </h3>
                  <ol className="list-decimal pl-5 space-y-1 text-[#D8D4CB]">
                    {initialCentral.registroMestre.pilaresConsolidados.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ol>
                </div>
                <div className="border-t border-white/10 pt-4">
                  <h3 className="font-display text-lg font-semibold text-[#F4F1EA] mb-2">
                    10 Regras de Governança (§18)
                  </h3>
                  <ol className="list-decimal pl-5 space-y-1 text-[#9C9A93]">
                    {initialCentral.registroMestre.regrasGovernanca.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            {regSection === 'historico' && (
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Histórico Rastreável de Alterações no Cânone (§17)
                </h3>
                {!initialCentral.historicoAlteracoes?.length ? (
                  <p className="text-[#9C9A93]">Nenhuma alteração registrada após a criação inicial.</p>
                ) : (
                  initialCentral.historicoAlteracoes.map((chg) => (
                    <div key={chg.id} className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-1">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-semibold text-[#F4F1EA]">{chg.campoOuRegra}</span>
                        <span className="font-mono text-[#7DB88E] uppercase">{chg.aprovacao}</span>
                      </div>
                      <p className="text-[#9C9A93]">
                        De: "{chg.valorAnterior}" → Para: "{chg.novoValor}"
                      </p>
                      <p className="text-[#D8D4CB]">Motivo: {chg.motivo}</p>
                      <p className="font-mono text-[11px] text-[#9C9A93]">
                        {chg.responsavel} · {formatIsoPtBr(chg.data)} · Afeta:{' '}
                        {chg.documentosAfetados.join(', ')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
