import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { ValidationStatus, ValidationSuiteRun } from '../types';

const STATUS_META: Record<
  ValidationStatus,
  { label: string; colorClass: string; icon: typeof CheckCircle2 }
> = {
  aprovada: { label: 'Aprovada', colorClass: 'text-[#7DB88E]', icon: CheckCircle2 },
  reprovada: { label: 'Reprovada', colorClass: 'text-[#E07A6B]', icon: XCircle },
  parcial: { label: 'Parcialmente implementada', colorClass: 'text-[#D4A14B]', icon: AlertTriangle },
  bloqueada_externa: {
    label: 'Bloqueada por dependência externa',
    colorClass: 'text-[#7DB3D4]',
    icon: ShieldAlert,
  },
  nao_testada: { label: 'Não testada', colorClass: 'text-[#9C9A93]', icon: Clock },
};

export function ValidationPanel() {
  const [runs, setRuns] = useState<ValidationSuiteRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState<'rapida' | 'agentes' | 'completa' | 'audit' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/studio/validation/history');
      if (!res.ok) return;
      const data = await res.json();
      const loaded = (data.runs || []) as ValidationSuiteRun[];
      setRuns(loaded);
      if (loaded.length > 0 && !selectedRunId) {
        setSelectedRunId(loaded[0].runId);
      }
    } catch {
      // ignore initial offline error
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleRunSuite = async (modo: 'rapida' | 'agentes' | 'completa') => {
    if (isRunning) return;
    setIsRunning(modo);
    setError(null);
    try {
      const res = await fetch('/api/studio/validation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao executar suíte de validação.');
      const run = data.run as ValidationSuiteRun;
      setRuns((prev) => [run, ...prev].slice(0, 20));
      setSelectedRunId(run.runId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao executar testes.');
    } finally {
      setIsRunning(null);
    }
  };

  const handleFinalAudit = async () => {
    if (isRunning) return;
    setIsRunning('audit');
    setError(null);
    try {
      const res = await fetch('/api/studio/validation/final-audit', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha na auditoria independente.');
      await loadHistory();
      if (data.run?.runId) setSelectedRunId(data.run.runId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro na auditoria final.');
    } finally {
      setIsRunning(null);
    }
  };

  const activeRun = runs.find((r) => r.runId === selectedRunId) || runs[0] || null;

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
        <div className="space-y-1.5 max-w-3xl">
          <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Painel de Validação Funcional e Regressão
          </h2>
          <p className="text-xs leading-relaxed text-[#9C9A93]">
            Executa testes reais e reproduzíveis usando uma franquia sintética com erros plantados
            (Projeto Sonda). Nenhuma funcionalidade aparece como aprovada sem teste executado e
            evidência registrada.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={Boolean(isRunning)}
            onClick={() => handleRunSuite('rapida')}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer"
          >
            {isRunning === 'rapida' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Suíte rápida (integridade, travas, JSON, escala)
          </button>

          <button
            type="button"
            disabled={Boolean(isRunning)}
            onClick={() => handleRunSuite('agentes')}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer"
          >
            {isRunning === 'agentes' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Testes reais dos agentes (IA + busca web)
          </button>

          <button
            type="button"
            disabled={Boolean(isRunning)}
            onClick={() => handleRunSuite('completa')}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer"
          >
            {isRunning === 'completa' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            Executar regressão completa
          </button>

          <button
            type="button"
            disabled={Boolean(isRunning)}
            onClick={handleFinalAudit}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-md border border-[#D4A14B]/50 px-4 py-2 text-xs font-medium text-[#D4A14B] hover:bg-[#D4A14B]/10 disabled:opacity-50 cursor-pointer"
          >
            {isRunning === 'audit' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldAlert className="h-3.5 w-3.5" />}
            Auditoria final independente
          </button>
        </div>

        {error && <p className="text-xs text-[#E07A6B]">{error}</p>}
      </section>

      {!activeRun ? (
        <div className="rounded-lg border border-white/10 bg-[#161619] p-10 text-center space-y-2">
          <Clock className="h-6 w-6 text-[#9C9A93] mx-auto" />
          <p className="text-sm font-medium text-[#F4F1EA]">Status atual: Não testado</p>
          <p className="text-xs text-[#9C9A93] max-w-md mx-auto">
            Execute uma das suítes acima para registrar evidências reais, latências medidas e
            eventuais falhas encontradas.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* History switcher + KPI strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <span className="text-[#7DB88E]">{activeRun.resumo.aprovada} aprovadas</span>
              <span className="text-[#E07A6B]">{activeRun.resumo.reprovada} reprovadas</span>
              <span className="text-[#D4A14B]">{activeRun.resumo.parcial} parciais</span>
              <span className="text-[#7DB3D4]">{activeRun.resumo.bloqueada_externa} bloq. externas</span>
              <span className="text-[#9C9A93]">{activeRun.resumo.nao_testada} não testadas</span>
            </div>

            {runs.length > 1 && (
              <select
                value={activeRun.runId}
                onChange={(e) => setSelectedRunId(e.target.value)}
                className="rounded border border-white/15 bg-[#161619] px-3 py-1.5 text-xs text-[#F4F1EA]"
              >
                {runs.map((r) => (
                  <option key={r.runId} value={r.runId}>
                    {new Date(r.executadoEm).toLocaleString('pt-BR')} · {r.modo} · v{r.versao}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Detailed test table */}
          <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-[#161619]">
            {activeRun.resultados.map((res) => {
              const meta = STATUS_META[res.status];
              const Icon = meta.icon;
              return (
                <div key={res.id} className="p-5 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-4 w-4 shrink-0 ${meta.colorClass}`} />
                      <span className={`font-semibold ${meta.colorClass}`}>{meta.label}</span>
                      <span className="text-[#9C9A93]">· {res.categoria}</span>
                      <span className="font-mono text-[11px] text-[#9C9A93]">v{res.versao}</span>
                    </div>
                    <div className="font-mono tabular-nums text-[11px] text-[#9C9A93]">
                      {res.duracaoMs !== undefined ? `${res.duracaoMs}ms · ` : ''}
                      {new Date(res.executadoEm).toLocaleString('pt-BR')}
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-[#F4F1EA]">{res.nome}</p>
                  <p className="text-[#9C9A93]">
                    <strong className="text-[#D8D4CB] font-medium">Critério:</strong> {res.criterioObjetivo}
                  </p>
                  <p className="rounded border border-white/10 bg-[#0E0E10] p-3 font-mono text-[11px] leading-relaxed text-[#E4E0D8]">
                    {res.evidencia}
                  </p>
                  {res.falhaEncontrada && (
                    <p className="text-[#E07A6B]">
                      <strong>Falha encontrada:</strong> {res.falhaEncontrada}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Independent Final Audit Report */}
          {activeRun.auditoriaFinal && (
            <section className="rounded-lg border border-[#D4A14B]/40 bg-[#161619] p-6 space-y-5 text-xs">
              <div className="border-b border-white/10 pb-3">
                <p className="font-mono text-[11px] uppercase text-[#D4A14B]">
                  Auditoria Final Independente · v{activeRun.auditoriaFinal.versao}
                </p>
                <p className="text-sm text-[#F4F1EA] leading-relaxed mt-1.5">
                  {activeRun.auditoriaFinal.vereditoHonesto}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <p className="font-medium text-[#7DB88E]">Aprovadas</p>
                  {activeRun.auditoriaFinal.aprovadas.map((item, i) => (
                    <p key={i} className="text-[#D8D4CB]">• {item}</p>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <p className="font-medium text-[#D4A14B]">Parcialmente concluídas</p>
                  {activeRun.auditoriaFinal.parciais.map((item, i) => (
                    <p key={i} className="text-[#D8D4CB]">• {item}</p>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <p className="font-medium text-[#E07A6B]">Reprovadas / Falhas críticas</p>
                  {[...activeRun.auditoriaFinal.reprovadas, ...activeRun.auditoriaFinal.falhasCriticas].length === 0 ? (
                    <p className="text-[#9C9A93]">Nenhuma falha crítica registrada nesta rodada.</p>
                  ) : (
                    [...activeRun.auditoriaFinal.reprovadas, ...activeRun.auditoriaFinal.falhasCriticas].map((item, i) => (
                      <p key={i} className="text-[#F4CFC9]">• {item}</p>
                    ))
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="font-medium text-[#7DB3D4]">Dependências externas & limitações</p>
                  {[...activeRun.auditoriaFinal.dependenciasExternas, ...activeRun.auditoriaFinal.limitacoesTecnicas].map((item, i) => (
                    <p key={i} className="text-[#D8D4CB]">• {item}</p>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-1.5">
                <p className="font-medium text-[#F4F1EA]">Plano objetivo de correção / evolução</p>
                {activeRun.auditoriaFinal.planoCorrecao.map((step, i) => (
                  <p key={i} className="text-[#D4A14B]">
                    {i + 1}. {step}
                  </p>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
