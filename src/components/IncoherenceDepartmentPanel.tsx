import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import type {
  FranchiseBible,
  IncoherencePatchProposal,
  IncoherenceSweepReport,
} from '../types';
import { optionalAuthFetch } from '../lib/firebase';
import { runCentralIntegridadeAudit } from '../utils/centralIntegridadeEngine';
import { createInitialMasterCanonRegistry } from '../utils/centralIntegridadeSeed';
import { ensureStudioState } from '../utils/studioVersioning';

interface IncoherenceDepartmentPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
  onOpenCentral12Modules?: () => void;
}

export function IncoherenceDepartmentPanel({
  bible,
  onUpdateBible,
  onOpenCentral12Modules,
}: IncoherenceDepartmentPanelProps) {
  const [focoExtra, setFocoExtra] = useState('');
  const [isSweeping, setIsSweeping] = useState(false);
  const [sweepError, setSweepError] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [patchFeedback, setPatchFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [useSecondPass, setUseSecondPass] = useState(true);

  const studio = ensureStudioState(bible);
  const registroMestre =
    studio.centralIntegridade?.registroMestre || createInitialMasterCanonRegistry(bible);

  // Instant zero-latency deterministic audit across all 12 canonical modules + 6 episodes
  const liveDetAudit = useMemo(
    () => runCentralIntegridadeAudit({ bible, registroMestre }),
    [bible, registroMestre]
  );

  const highCount = liveDetAudit.problemasEncontrados.filter((c) => c.gravidade === 'alta').length;
  const medCount = liveDetAudit.problemasEncontrados.filter((c) => c.gravidade === 'media').length;
  const lowCount = liveDetAudit.problemasEncontrados.filter((c) => c.gravidade === 'baixa').length;
  const liveScore = Math.max(0, Math.round(100 - highCount * 20 - medCount * 8 - lowCount * 2));

  const sweepHistory = studio.varredurasIncoerencia || [];
  const latestSweep = sweepHistory[0];

  const handleRunSweep = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSweeping(true);
    setSweepError(null);
    setPatchFeedback(null);
    try {
      const resp = await optionalAuthFetch('/api/v1/departments/incoherence-sweep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          focoExtra: focoExtra.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data?.error?.message || data?.error || 'Falha ao varrer roteiro pelo Departamento da Incoerência.'
        );
      }

      const report = data.report as IncoherenceSweepReport;
      const nextStudio = ensureStudioState(bible);
      nextStudio.varredurasIncoerencia = [
        report,
        ...(nextStudio.varredurasIncoerencia || []),
      ].slice(0, 20);

      onUpdateBible({
        ...bible,
        atualizadoEm: new Date().toISOString(),
        studio: nextStudio,
      });
    } catch (err) {
      setSweepError(err instanceof Error ? err.message : 'Erro na varredura do roteiro.');
    } finally {
      setIsSweeping(false);
    }
  };

  const handleApplyPatch = async (proposal: IncoherencePatchProposal) => {
    setApplyingId(proposal.id);
    setPatchFeedback(null);
    try {
      const resp = await optionalAuthFetch('/api/v1/departments/apply-patch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          proposal,
          autor: 'Departamento da Incoerência (Correção Cirúrgica)',
          executarSegundaChecagem: useSecondPass,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data?.error?.message || data?.error || 'Não foi possível aplicar a correção cirúrgica.'
        );
      }

      onUpdateBible(data.bible as FranchiseBible);
      const afterProblems = (data.auditAfter?.problemasEncontrados || []) as Array<{ gravidade: string }>;
      const scoreAfter = data.auditAfter
        ? Math.max(
            0,
            Math.round(
              100 -
                afterProblems.filter((p) => p.gravidade === 'alta').length * 20 -
                afterProblems.filter((p) => p.gravidade === 'media').length * 8 -
                afterProblems.filter((p) => p.gravidade === 'baixa').length * 2
            )
          )
        : liveScore;
      const secondPassNote = data.secondPass?.parecer
        ? ` · 2ª checagem (${data.secondPass.aprovado ? 'APROVADA' : 'ATENÇÃO'}): ${data.secondPass.parecer}`
        : '';

      setPatchFeedback({
        type: 'ok',
        text: `Correção "${proposal.titulo}" aplicada cirurgicamente. Score determinístico atual: ${scoreAfter}/100${secondPassNote}`,
      });
    } catch (err) {
      setPatchFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao aplicar correção.',
      });
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-medium text-[#D4A14B]">
            Departamento Principal · Blindagem de Roteiro
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
            Departamento da Incoerência (Zero Contradições)
          </h2>
          <p className="text-sm leading-relaxed text-[#9C9A93]">
            Lê o Cânone inteiro (Bloco 1, Bloco 2, os 6 Episódios de 3 min, Storyboard Ep. 1, Trajes, Cabelo e Ambientes), cruza distâncias/datas/tecnologia pós-Pulso e propõe correções cirúrgicas com aplicação imediata e re-auditoria automática.
          </p>
        </div>

        {onOpenCentral12Modules && (
          <button
            type="button"
            onClick={onOpenCentral12Modules}
            className="rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#D8D4CB] hover:border-[#D4A14B] hover:text-[#F4F1EA] cursor-pointer whitespace-nowrap shrink-0"
          >
            Abrir Central de 12 Módulos →
          </button>
        )}
      </div>

      {/* Live Deterministic Shield Banner */}
      <div
        className={`rounded-lg border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${
          highCount === 0 && medCount === 0
            ? 'border-[#7DB88E]/40 bg-[#7DB88E]/10'
            : highCount > 0
              ? 'border-[#E07A6B]/40 bg-[#E07A6B]/10'
              : 'border-[#D4A14B]/40 bg-[#D4A14B]/10'
        }`}
      >
        <div className="flex items-start gap-4">
          {highCount === 0 && medCount === 0 ? (
            <ShieldCheck className="h-7 w-7 text-[#7DB88E] shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="h-7 w-7 text-[#E07A6B] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#D8D4CB]">
              Motor Determinístico em Tempo Real · 12 Módulos + 6 Episódios
            </p>
            <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
              {highCount === 0 && medCount === 0
                ? `Blindagem Determinística Ativa — Score ${liveScore}/100 (0 incoerências críticas/médias)`
                : `${highCount} falha(s) crítica(s) e ${medCount} média(s) detectadas — Score ${liveScore}/100`}
            </h3>
            <p className="text-xs text-[#D8D4CB] leading-relaxed">
              Regras blindadas no código: pino há 5 anos, Lina 350 m / 1,2 km apenas para Colosso 24T, toque tátil de Maya (&lt;12 m), luva direita inteira em couro na Lina, 4 módulos na caixa de chumbo, Clara −6 anos com Márcia no mesmo corredor e fecho em modo manual.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-6 text-center">
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F1EA]">
              {liveScore}%
            </p>
            <p className="text-[11px] text-[#9C9A93]">Integridade</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#E07A6B]">
              {highCount}
            </p>
            <p className="text-[11px] text-[#9C9A93]">Críticas</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#D4A14B]">
              {medCount}
            </p>
            <p className="text-[11px] text-[#9C9A93]">Médias</p>
          </div>
        </div>
      </div>

      {/* Deterministic Findings List (only when alerts exist) */}
      {liveDetAudit.problemasEncontrados.length > 0 && (
        <div className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#F4F1EA] flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#D4A14B]" />
            Alertas do Motor Determinístico ({liveDetAudit.problemasEncontrados.length})
          </h3>
          <div className="space-y-2">
            {liveDetAudit.problemasEncontrados.map((c) => (
              <div
                key={c.id}
                className="rounded border border-white/10 bg-[#0E0E10] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#F4F1EA]">{c.regraViolada}</span>
                  <span className="font-mono text-[11px] uppercase text-[#D4A14B]">
                    {c.gravidade} · {c.moduloId}
                  </span>
                </div>
                <p className="text-[#9C9A93]">{c.evidencia}</p>
                <p className="text-[#D8D4CB]">
                  Correção: {c.alternativasCorrecao[0] || c.explicacaoContradicao}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Whole-Script Reader & Script Doctor Controls */}
      <form
        onSubmit={handleRunSweep}
        className="rounded-lg border border-[#D4A14B]/40 bg-[#161619] p-6 space-y-4"
      >
        <div className="space-y-1">
          <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
            Varredura Profunda do Roteiro Inteiro por Agentes IA
          </h3>
          <p className="text-xs text-[#9C9A93] leading-relaxed">
            Os agentes leem todos os 6 episódios, Bloco 1/2, Storyboard do Ep. 1 e regras de figurino/cabelo para caçar qualquer contradição sutil ou ambiguidade entre cenas e devolver patches cirúrgicos aplicáveis em 1 clique.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={focoExtra}
            onChange={(e) => setFocoExtra(e.target.value)}
            disabled={isSweeping}
            placeholder="Foco opcional (ex: conferir datas da morte de Clara, distâncias da Lina no Ep. 2 e motivações de Téo no Ep. 5)..."
            className="flex-1 rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2.5 text-xs text-[#F4F1EA] placeholder:text-[#9C9A93]/70 focus:border-[#D4A14B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSweeping}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isSweeping ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Lendo roteiro inteiro...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                Varrer Roteiro Inteiro com IA + Motor
              </>
            )}
          </button>
        </div>

        {sweepError && (
          <div className="rounded border border-[#E07A6B]/40 bg-[#E07A6B]/10 p-3 text-xs text-[#F4CFC9]">
            {sweepError}
          </div>
        )}
      </form>

      {patchFeedback && (
        <div
          className={`rounded-md border px-4 py-3 text-xs ${
            patchFeedback.type === 'ok'
              ? 'border-[#7DB88E]/40 bg-[#7DB88E]/10 text-[#F4F1EA]'
              : 'border-[#E07A6B]/40 bg-[#E07A6B]/10 text-[#F4CFC9]'
          }`}
        >
          {patchFeedback.text}
        </div>
      )}

      {/* Latest AI Sweep Report */}
      {latestSweep && (
        <div className="space-y-6">
          <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-[#D4A14B]">
                  Última Varredura Completa · {new Date(latestSweep.executadoEm).toLocaleString('pt-BR')} · {latestSweep.modeloUsado}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                  Parecer Unificado do Departamento da Incoerência
                </h3>
              </div>
              <span
                className={`font-mono text-xs px-3 py-1 rounded border shrink-0 ${
                  latestSweep.statusGeral === 'BLINDADO_100'
                    ? 'border-[#7DB88E]/40 bg-[#7DB88E]/10 text-[#7DB88E]'
                    : latestSweep.statusGeral === 'CRITICO_BLOQUEADO'
                      ? 'border-[#E07A6B]/40 bg-[#E07A6B]/10 text-[#E07A6B]'
                      : 'border-[#D4A14B]/40 bg-[#D4A14B]/10 text-[#D4A14B]'
                }`}
              >
                {latestSweep.statusGeral}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#E4E0D8]">
              {latestSweep.diagnosticoCompleto}
            </p>
          </div>

          {/* 4-Agent Cross-Read Chat */}
          {latestSweep.chatAgentesIncoerencia.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-display text-lg font-semibold text-[#F4F1EA] flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#D4A14B]" />
                Consenso dos Agentes (Prova de Leitura Cruzada do Roteiro)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {latestSweep.chatAgentesIncoerencia.map((msg, idx) => (
                  <div
                    key={`${msg.agente}-${idx}`}
                    className="rounded-lg border border-white/10 bg-[#161619] p-4 space-y-2 text-xs"
                  >
                    <div className="border-b border-white/10 pb-2">
                      <p className="font-semibold text-[#F4F1EA]">{msg.agente}</p>
                      <p className="text-[11px] text-[#D4A14B]">{msg.papel}</p>
                    </div>
                    <p className="text-[#E4E0D8] leading-relaxed">{msg.veredito}</p>
                    <p className="text-[11px] text-[#9C9A93] border-t border-white/10 pt-2">
                      <strong className="text-[#D8D4CB]">Pontos verificados no texto:</strong>{' '}
                      {msg.pontosChecados}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Verified Surgical Auto-Fix Patches */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="font-display text-lg font-semibold text-[#F4F1EA]">
                Correções Cirúrgicas Propostas ({latestSweep.propostasCorrecao.length})
              </h4>
              <label className="inline-flex items-center gap-2 text-xs text-[#D8D4CB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useSecondPass}
                  onChange={(e) => setUseSecondPass(e.target.checked)}
                  className="accent-[#D4A14B]"
                />
                <span>Validar com 2ª checagem do Auditor IA após aplicar</span>
              </label>
            </div>

            {latestSweep.propostasCorrecao.length === 0 ? (
              <div className="rounded-lg border border-[#7DB88E]/40 bg-[#7DB88E]/10 p-5 flex items-center gap-3 text-xs text-[#F4F1EA]">
                <CheckCircle2 className="h-5 w-5 text-[#7DB88E] shrink-0" />
                <span>
                  Nenhuma contradição pendente encontrada na leitura completa desta versão do roteiro. Tudo validado!
                </span>
              </div>
            ) : (
              <div className="space-y-4">
                {latestSweep.propostasCorrecao.map((prop) => {
                  const isApplying = applyingId === prop.id;
                  return (
                    <article
                      key={prop.id}
                      className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                        <div className="space-y-1">
                          <p className="font-mono text-[11px] text-[#D4A14B]">
                            {prop.episodioOuAlvo} · {prop.categoria} · gravidade {prop.gravidade}
                          </p>
                          <h5 className="font-display text-lg font-semibold text-[#F4F1EA]">
                            {prop.titulo}
                          </h5>
                        </div>

                        {prop.aplicada ? (
                          <span className="inline-flex items-center gap-1.5 rounded border border-[#7DB88E]/40 bg-[#7DB88E]/10 px-3 py-1.5 text-xs font-medium text-[#7DB88E] shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Aplicada
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleApplyPatch(prop)}
                            disabled={isApplying}
                            className="inline-flex items-center gap-2 rounded bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer shrink-0"
                          >
                            {isApplying ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Aplicando & Re-Auditando...
                              </>
                            ) : (
                              <>
                                <Wand2 className="h-3.5 w-3.5" />
                                Aplicar Correção & Re-Auditar
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <p className="text-xs text-[#9C9A93]">
                        <strong className="text-[#D8D4CB]">Regra protegida:</strong> {prop.regraCanonicaViolada}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="rounded border border-[#E07A6B]/30 bg-[#0E0E10] p-3.5 space-y-1">
                          <p className="font-mono text-[10px] uppercase text-[#E07A6B]">Antes (evidência literal)</p>
                          <p className="text-[#F4CFC9] leading-relaxed">{prop.evidenciaTextoAntes}</p>
                        </div>
                        <div className="rounded border border-[#7DB88E]/30 bg-[#0E0E10] p-3.5 space-y-1">
                          <p className="font-mono text-[10px] uppercase text-[#7DB88E]">Depois proposto</p>
                          <p className="text-[#E4E0D8] leading-relaxed">{prop.textoCorrigidoProposto}</p>
                        </div>
                      </div>

                      {prop.impactoEmOutrasCenas && (
                        <p className="text-[11px] text-[#9C9A93]">
                          Impacto cruzado verificado: {prop.impactoEmOutrasCenas}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
