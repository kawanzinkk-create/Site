import { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  RefreshCw,
  ShieldCheck,
  MessageSquare,
  Zap,
  Copy,
  Check,
  AlertTriangle,
  ArrowRight,
  Square,
} from 'lucide-react';
import type { FranchiseBible } from '../types';
import { createSnapshot } from '../utils/studioVersioning';

interface AgentsWhatsAppLiveRoomProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
}

interface PatchDiffView {
  id: string;
  titulo: string;
  alvo: string;
  categoria: string;
  conteudoAnterior: string;
  conteudoNovo: string;
  changed: boolean;
  status: 'applied' | 'skipped_locked' | 'unchanged' | 'error';
  reason?: string;
}

interface SseEventPayload {
  id: string;
  timestamp: string;
  step: 'start' | 'read' | 'detect' | 'patch' | 'recheck' | 'complete' | 'no_changes' | 'error';
  senderName: string;
  senderRole: string;
  action: string;
  message: string;
  progress: number;
  executionMode: 'local';
  data?: {
    changed?: boolean;
    diff?: PatchDiffView;
    diffs?: PatchDiffView[];
    bible?: FranchiseBible;
    summary?: {
      issuesBeforeCount: number;
      issuesAfterCount: number;
      sweepProposalsCount: number;
      appliedCount: number;
      skippedCount: number;
      errorCount: number;
    };
  };
}

interface ChatMessage {
  id: string;
  senderName: string;
  senderRole: string;
  avatarBg: string;
  text: string;
  timestamp: string;
  type: 'agent' | 'user' | 'system' | 'success' | 'error';
  diff?: PatchDiffView;
}

const AGENT_PROFILES = [
  { name: 'Orquestrador Local · Cânone', role: 'Motor Determinístico SSE', bg: 'bg-[#D4A14B]' },
  { name: 'Showrunner Local', role: 'Leitura Real do Estado', bg: 'bg-[#D4A14B]' },
  { name: 'Especialista em Continuidade', role: 'Central de Integridade + Varredura', bg: 'bg-[#E07A6B]' },
  { name: 'Roteirista Local', role: 'Patch Cirúrgico Real', bg: 'bg-[#7DB88E]' },
  { name: 'Guardião de Governança', role: 'Travas & Segurança', bg: 'bg-[#9B5DE5]' },
  { name: 'Auditor Independente Local', role: 'Releitura e Comparação Real', bg: 'bg-[#3A7CA5]' },
];

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe contexts
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function formatIsoTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function avatarColorForStep(step: SseEventPayload['step']): string {
  switch (step) {
    case 'read':
      return 'bg-[#D4A14B]';
    case 'detect':
      return 'bg-[#E07A6B]';
    case 'patch':
      return 'bg-[#7DB88E]';
    case 'recheck':
      return 'bg-[#3A7CA5]';
    case 'complete':
      return 'bg-[#7DB88E]';
    case 'error':
      return 'bg-[#E05C5C]';
    default:
      return 'bg-[#9C9A93]';
  }
}

export function AgentsWhatsAppLiveRoom({ bible, onUpdateBible }: AgentsWhatsAppLiveRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreamRunning, setIsStreamRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStepLabel, setCurrentStepLabel] = useState('');
  const [streamError, setStreamError] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<'idle' | 'changed' | 'no_changes' | 'error'>('idle');
  const [diffs, setDiffs] = useState<PatchDiffView[]>([]);
  const [lastSummary, setLastSummary] = useState<{
    issuesBeforeCount: number;
    issuesAfterCount: number;
    sweepProposalsCount: number;
    appliedCount: number;
    skippedCount: number;
    errorCount: number;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const latestIntegrityReport = bible.studio?.centralIntegridade?.ultimoRelatorio;
  const openAlertsLabel = latestIntegrityReport
    ? `${latestIntegrityReport.problemasEncontrados?.length ?? 0} alerta(s) na Central`
    : 'sem dados da Central';
  const versionsCount = bible.studio?.versoes?.length ?? 0;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
    }
  };

  const handleCopyConversation = () => {
    const transcript = messages
      .map((m) => `[${m.timestamp}] ${m.senderName} (${m.senderRole}):\n${m.text}`)
      .join('\n\n');
    void handleCopy('chat-all', transcript || 'Nenhuma mensagem recebida do servidor ainda.');
  };

  const stopLiveCycle = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreamRunning(false);
    setStreamError('Conexão SSE encerrada pelo usuário antes do fim do ciclo.');
    setLastOutcome('error');
  };

  const runLiveCycle = async (instruction?: string) => {
    if (isStreamRunning) return;
    setIsStreamRunning(true);
    setStreamError(null);
    setProgress(0);
    setCurrentStepLabel('Abrindo stream SSE com /api/v1/agents/live-cycle...');
    setDiffs([]);
    setLastSummary(null);
    setLastOutcome('idle');

    const controller = new AbortController();
    abortRef.current = controller;

    let receivedTerminalEvent = false;
    let workingDiffs: PatchDiffView[] = [];

    try {
      const response = await fetch('/api/v1/agents/live-cycle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          bible,
          instruction: instruction?.trim() || undefined,
          applyPatches: true,
          maxPatches: 5,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errText = `Falha HTTP ${response.status} ao iniciar o stream SSE.`;
        try {
          const errJson = (await response.json()) as { error?: { message?: string } | string };
          if (typeof errJson.error === 'string') errText = errJson.error;
          else if (errJson.error?.message) errText = errJson.error.message;
        } catch {
          // keep default HTTP status message
        }
        throw new Error(errText);
      }

      if (!response.body) {
        throw new Error('O servidor não retornou um stream SSE legível (response.body ausente).');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const dataLines = frame
            .split('\n')
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());
          if (dataLines.length === 0) continue;

          const rawJson = dataLines.join('\n');
          let evt: SseEventPayload;
          try {
            evt = JSON.parse(rawJson) as SseEventPayload;
          } catch {
            continue;
          }

          setProgress(evt.progress);
          setCurrentStepLabel(evt.message);

          if (evt.data?.diff) {
            workingDiffs = [...workingDiffs, evt.data.diff];
            setDiffs(workingDiffs);
          }

          const msgType: ChatMessage['type'] =
            evt.step === 'error'
              ? 'error'
              : evt.step === 'complete'
                ? 'success'
                : evt.step === 'patch' && evt.data?.diff?.changed
                  ? 'agent'
                  : 'system';

          setMessages((prev) => [
            ...prev,
            {
              id: evt.id,
              senderName: evt.senderName,
              senderRole: evt.senderRole,
              avatarBg: avatarColorForStep(evt.step),
              text: evt.message,
              timestamp: formatIsoTime(evt.timestamp),
              type: msgType,
              diff: evt.data?.diff,
            },
          ]);

          if (evt.step === 'complete') {
            receivedTerminalEvent = true;
            setLastOutcome('changed');
            if (evt.data?.summary) setLastSummary(evt.data.summary);
            if (Array.isArray(evt.data?.diffs)) setDiffs(evt.data.diffs);

            if (evt.data?.bible) {
              const appliedDiffs = (evt.data.diffs || []).filter(
                (d) => d.changed && d.conteudoAnterior !== d.conteudoNovo
              );
              const firstDiff = appliedDiffs[0];
              const nextBible = evt.data.bible;
              const studio = nextBible.studio || {
                memoria: [],
                versoes: [],
                travas: [],
                alertasImpacto: [],
                referenciasVisuais: [],
                ultimasAnalisesAgentes: [],
                analisesPersonagens: [],
                simulacoesPersonagens: [],
                relatoriosVisuais: [],
                pesquisas: [],
                simulacoesPublico: [],
                automacaoAgentes: {},
                historicoSalas: [],
              };

              if (firstDiff) {
                const snap = createSnapshot({
                  autor: 'Ciclo Real SSE (Motor Local)',
                  alvo: firstDiff.alvo,
                  resumoMudanca: `Ciclo real SSE aplicou ${appliedDiffs.length} patch(es) verificado(s).`,
                  conteudoAnterior: firstDiff.conteudoAnterior,
                  conteudoNovo: firstDiff.conteudoNovo,
                  aprovacao: 'aprovada',
                });
                onUpdateBible({
                  ...nextBible,
                  atualizadoEm: new Date().toISOString(),
                  studio: {
                    ...studio,
                    versoes: [snap, ...(studio.versoes || [])].slice(0, 40),
                  },
                });
              } else {
                onUpdateBible(nextBible);
              }
            }
          } else if (evt.step === 'no_changes') {
            receivedTerminalEvent = true;
            setLastOutcome('no_changes');
            if (evt.data?.summary) setLastSummary(evt.data.summary);
            if (Array.isArray(evt.data?.diffs)) setDiffs(evt.data.diffs);
          } else if (evt.step === 'error') {
            receivedTerminalEvent = true;
            setLastOutcome('error');
            setStreamError(evt.message);
          }
        }
      }

      if (!receivedTerminalEvent) {
        const msg = 'O stream SSE foi desconectado antes do servidor enviar o evento final.';
        setStreamError(msg);
        setLastOutcome('error');
        setMessages((prev) => [
          ...prev,
          {
            id: `disc-${Date.now()}`,
            senderName: 'Cliente SSE',
            senderRole: 'Desconexão',
            avatarBg: 'bg-[#E05C5C]',
            text: msg,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            type: 'error',
          },
        ]);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        const msg =
          err instanceof Error
            ? `Erro na conexão SSE: ${err.message}`
            : 'Erro desconhecido ao conectar com o servidor SSE.';
        setStreamError(msg);
        setLastOutcome('error');
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            senderName: 'Cliente SSE',
            senderRole: 'Erro de Conexão',
            avatarBg: 'bg-[#E05C5C]',
            text: msg,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            type: 'error',
          },
        ]);
      }
    } finally {
      abortRef.current = null;
      setIsStreamRunning(false);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const userText = inputMessage.trim();
    if (!userText || isStreamRunning) return;

    setMessages((prev) => [
      ...prev,
      {
        id: `usr-${Date.now()}`,
        senderName: 'Criador / Showrunner',
        senderRole: 'Diretriz Enviada ao Servidor',
        avatarBg: 'bg-[#636A70]',
        text: userText,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        type: 'user',
      },
    ]);
    setInputMessage('');
    void runLiveCycle(userText);
  };

  const realChangesCount = diffs.filter(
    (d) => d.changed && d.conteudoAnterior !== d.conteudoNovo
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 py-6 space-y-6">
      <div className="rounded-2xl border border-[#D4A14B]/30 bg-gradient-to-r from-[#161619] via-[#1E1B16] to-[#161619] p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4A14B]/20 px-3 py-1 text-xs font-mono text-[#D4A14B] font-medium border border-[#D4A14B]/40">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isStreamRunning ? 'bg-[#7DB88E] animate-pulse' : 'bg-[#9C9A93]'
                  }`}
                />
                {isStreamRunning ? 'Stream SSE ativo' : 'Stream SSE pronto'}
              </span>
              <span className="inline-flex items-center rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-mono text-[#D8D4CB]">
                {openAlertsLabel}
              </span>
              <span className="inline-flex items-center rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-mono text-[#D8D4CB]">
                {versionsCount > 0 ? `${versionsCount} versão(ões) salva(s)` : 'sem versões salvas'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F4F1EA]">
              Sala ao Vivo dos Agentes (SSE Real)
            </h1>
            <p className="text-sm text-[#9C9A93] max-w-3xl">
              Conecta diretamente em <code className="font-mono text-[#D4A14B]">POST /api/v1/agents/live-cycle</code>: lê o projeto ativo, detecta alertas reais, aplica patches cirúrgicos com trava autoritativa, relê o estado e mostra o diff exato entre <code className="font-mono">conteudoAnterior</code> e <code className="font-mono">conteudoNovo</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isStreamRunning ? (
              <button
                type="button"
                onClick={stopLiveCycle}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E05C5C]/50 bg-[#E05C5C]/15 px-5 py-3 font-display text-sm font-semibold text-[#F4F1EA] hover:bg-[#E05C5C]/25 cursor-pointer"
              >
                <Square className="h-4 w-4 fill-current" />
                <span>Interromper stream</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void runLiveCycle()}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#D4A14B] to-[#C86D3B] px-6 py-3 font-display text-sm font-semibold text-[#0E0E10] shadow-lg hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Zap className="h-5 w-5 fill-[#0E0E10]" />
                <span>Executar ciclo real (SSE)</span>
              </button>
            )}
          </div>
        </div>

        {(isStreamRunning || currentStepLabel) && (
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between gap-4 text-xs font-mono text-[#D4A14B]">
              <span className="flex items-center gap-2 truncate">
                {isStreamRunning && <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />}
                <span className="truncate">{currentStepLabel}</span>
              </span>
              <span className="shrink-0">{progress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-black/40 overflow-hidden border border-[#D4A14B]/30">
              <div
                className="h-full bg-gradient-to-r from-[#D4A14B] to-[#7DB88E] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {streamError && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#E05C5C]/50 bg-[#E05C5C]/10 px-4 py-3 text-xs text-[#F5B7B1]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#E05C5C]" />
            <span>{streamError}</span>
          </div>
        )}

        {lastOutcome === 'no_changes' && !streamError && (
          <div className="mt-4 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-xs text-[#D8D4CB]">
            Resultado honesto: nenhuma mudança real foi produzida neste ciclo (conteudoAnterior === conteudoNovo ou nenhuma proposta aplicável).
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div className="lg:col-span-1 rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4 shadow-lg">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold text-[#F4F1EA] flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#D4A14B]" />
              <span>Etapas do Servidor ({AGENT_PROFILES.length})</span>
            </h2>
          </div>
          <p className="text-xs text-[#9C9A93]">
            Cada mensagem exibida ao lado vem exclusivamente dos eventos SSE emitidos pelo backend.
          </p>

          <div className="space-y-3 pt-2">
            {AGENT_PROFILES.map((ag) => (
              <div
                key={ag.name}
                className="flex items-start gap-3 rounded-xl bg-white/5 p-3 border border-white/5"
              >
                <div
                  className={`h-8 w-8 rounded-full ${ag.bg} flex items-center justify-center text-xs font-bold text-[#0E0E10] shrink-0`}
                >
                  {ag.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4F1EA] truncate">{ag.name}</p>
                  <p className="text-[11px] text-[#9C9A93] leading-relaxed">{ag.role}</p>
                </div>
              </div>
            ))}
          </div>

          {lastSummary && (
            <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-1 text-[11px] font-mono text-[#D8D4CB]">
              <div className="text-[#D4A14B]">Resumo real do último ciclo</div>
              <div>Alertas: {lastSummary.issuesBeforeCount} → {lastSummary.issuesAfterCount}</div>
              <div>Propostas: {lastSummary.sweepProposalsCount}</div>
              <div>Alterados: {lastSummary.appliedCount}</div>
              <div>Bloqueados: {lastSummary.skippedCount}</div>
              <div>Erros: {lastSummary.errorCount}</div>
            </div>
          )}
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-white/10 bg-[#121215] flex flex-col h-[620px] shadow-xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#16161A] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-[#D4A14B]/20 border border-[#D4A14B]/40 flex items-center justify-center text-[#D4A14B]">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-display font-semibold text-[#F4F1EA]">
                  Feed SSE · {bible.tituloDaFranquia}
                </h3>
                <p className="text-xs text-[#9C9A93] font-mono">
                  {isStreamRunning
                    ? 'recebendo eventos em tempo real'
                    : lastOutcome === 'changed'
                      ? `${realChangesCount} alteração(ões) real(is) registrada(s)`
                      : lastOutcome === 'no_changes'
                        ? 'último ciclo sem alterações'
                        : lastOutcome === 'error'
                          ? 'último ciclo com erro'
                          : 'aguardando execução'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCopyConversation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-mono text-[#F4F1EA] hover:border-[#D4A14B]/60 hover:bg-white/10 transition-colors cursor-pointer"
              >
                {copiedKey === 'chat-all' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#7DB88E]" />
                    <span className="text-[#7DB88E]">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#D4A14B]" />
                    <span>Copiar log</span>
                  </>
                )}
              </button>
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-[#9C9A93]">
                <ShieldCheck className="h-4 w-4 text-[#D4A14B]" />
                <span>{realChangesCount > 0 ? `${realChangesCount} alterado(s)` : '0 alterado'}</span>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#0E0E10]/80">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-sm text-[#9C9A93] space-y-2">
                <MessageSquare className="h-8 w-8 text-white/20" />
                <p>Nenhum evento SSE recebido ainda.</p>
                <p className="text-xs max-w-md">
                  Clique em <strong className="text-[#F4F1EA]">Executar ciclo real (SSE)</strong> ou envie uma diretriz abaixo para disparar a leitura, detecção, patch e releitura no servidor.
                </p>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.type === 'user';
                const isSuccess = m.type === 'success';
                const isError = m.type === 'error';
                const isSystem = m.type === 'system';

                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
                  >
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-[11px] font-semibold text-[#9C9A93]">
                        {m.senderName}{' '}
                        <span className="font-normal text-white/40">({m.senderRole})</span>
                      </span>
                      <span className="text-[10px] font-mono text-white/30">{m.timestamp}</span>
                    </div>

                    <div
                      className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-md ${
                        isUser
                          ? 'bg-[#D4A14B] text-[#0E0E10] rounded-tr-none font-medium'
                          : isError
                            ? 'bg-[#E05C5C]/15 border border-[#E05C5C]/40 text-[#F5B7B1] rounded-tl-none font-mono text-xs'
                            : isSuccess
                              ? 'bg-[#7DB88E]/20 border border-[#7DB88E]/40 text-[#7DB88E] rounded-tl-none font-mono text-xs'
                              : isSystem
                                ? 'bg-white/5 border border-white/10 text-[#D8D4CB] rounded-tl-none font-mono text-xs'
                                : 'bg-[#1E1E24] border border-white/10 text-[#F4F1EA] rounded-tl-none'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopy(m.id, `[${m.timestamp}] ${m.senderName}: ${m.text}`)}
                      className="inline-flex items-center gap-1 px-1 text-[10px] font-mono text-white/40 hover:text-[#D4A14B] transition-colors cursor-pointer"
                    >
                      {copiedKey === m.id ? (
                        <>
                          <Check className="h-3 w-3 text-[#7DB88E]" />
                          <span className="text-[#7DB88E]">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="border-t border-white/10 bg-[#16161A] p-4 flex items-center gap-3"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={isStreamRunning}
              placeholder="Envie uma diretriz real ao ciclo SSE (ex: Verificar continuidade pós-Pulso)..."
              className="flex-1 rounded-xl border border-white/10 bg-[#0E0E10] px-4 py-3 text-sm text-[#F4F1EA] placeholder-[#9C9A93] focus:border-[#D4A14B] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || isStreamRunning}
              className="inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl bg-[#D4A14B] text-[#0E0E10] hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
        </div>
      </div>

      {diffs.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#121215] p-6 space-y-4">
          <h2 className="text-base font-display font-semibold text-[#F4F1EA]">
            Comparação Real de Patches ({realChangesCount} alterado(s) de {diffs.length})
          </h2>
          <div className="space-y-4">
            {diffs.map((d) => {
              const isActuallyChanged = d.changed && d.conteudoAnterior !== d.conteudoNovo;
              return (
                <div
                  key={d.id}
                  className="rounded-xl border border-white/10 bg-[#0E0E10] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-[#F4F1EA]">
                      {d.titulo} <span className="text-xs font-mono text-[#9C9A93]">· {d.alvo}</span>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-mono ${
                        isActuallyChanged
                          ? 'bg-[#7DB88E]/20 text-[#7DB88E] border border-[#7DB88E]/40'
                          : d.status === 'error'
                            ? 'bg-[#E05C5C]/20 text-[#F5B7B1] border border-[#E05C5C]/40'
                            : 'bg-white/5 text-[#9C9A93] border border-white/10'
                      }`}
                    >
                      {isActuallyChanged
                        ? 'alterado'
                        : d.status === 'skipped_locked'
                          ? 'bloqueado por trava'
                          : d.status === 'error'
                            ? 'erro'
                            : 'inalterado'}
                    </span>
                  </div>
                  {d.reason && <p className="text-xs text-[#9C9A93]">{d.reason}</p>}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 space-y-1">
                      <div className="text-[#9C9A93]">conteudoAnterior</div>
                      <pre className="whitespace-pre-wrap text-[#D8D4CB]">{d.conteudoAnterior}</pre>
                    </div>
                    <div className="rounded-lg border border-[#7DB88E]/25 bg-[#7DB88E]/[0.04] p-3 space-y-1">
                      <div className="text-[#7DB88E] flex items-center gap-1">
                        <ArrowRight className="h-3 w-3" />
                        <span>conteudoNovo</span>
                      </div>
                      <pre className="whitespace-pre-wrap text-[#F4F1EA]">{d.conteudoNovo}</pre>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
