import { useEffect, useState } from 'react';
import { Check, Loader2, MessageSquareText, RotateCcw, X } from 'lucide-react';
import type { FranchiseBible, WritersRoomSession } from '../types';
import {
  createSnapshot,
  ensureStudioState,
  revertVersionSnapshot,
} from '../utils/studioVersioning';
import { GovernanceBadge } from './GovernanceBadge';

interface WritersRoomPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
}

export function WritersRoomPanel({ bible, onUpdateBible }: WritersRoomPanelProps) {
  const studio = ensureStudioState(bible);
  const defaultTitle = bible.episodios[0]
    ? `Ep. ${bible.episodios[0].numero} — ${bible.episodios[0].titulo}`
    : 'Cena em revisão';

  const [alvoTitulo, setAlvoTitulo] = useState(
    studio.ultimaCenaRestaurada?.titulo || defaultTitle
  );
  const [cenaOriginal, setCenaOriginal] = useState(() => {
    if (studio.ultimaCenaRestaurada?.texto) {
      return studio.ultimaCenaRestaurada.texto;
    }
    if (studio.cenasLivresSalvas?.[defaultTitle]) {
      return studio.cenasLivresSalvas[defaultTitle];
    }
    const ep = bible.episodios[0];
    if (!ep) return '';
    const cenas = (ep.cenasDramaticas || [])
      .map((c) => `${c.cena} (${c.localEMomento}): ${c.acaoEProgressao} Diálogo: ${c.dialogoChave}`)
      .join('\n\n');
    return cenas || `${ep.ganchoInicial}\n${ep.conflitoCentral}\n${ep.microVirada}\n${ep.cliffhangerFinal}`;
  });
  const [objetivo, setObjetivo] = useState(
    'Elevar subtexto, tensão humana e clareza visual mantendo total respeito ao cânone.'
  );
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (studio.ultimaCenaRestaurada) {
      setAlvoTitulo(studio.ultimaCenaRestaurada.titulo);
      setCenaOriginal(studio.ultimaCenaRestaurada.texto);
      setNotice(
        `Versão original de "${studio.ultimaCenaRestaurada.titulo}" restaurada automaticamente.`
      );
    }
  }, [studio.ultimaCenaRestaurada?.restauradaEm]);

  const loadEpisode = (epNum: number) => {
    const ep = bible.episodios.find((e) => e.numero === epNum);
    if (!ep) return;
    const title = `Ep. ${ep.numero} — ${ep.titulo}`;
    setAlvoTitulo(title);
    if (studio.cenasLivresSalvas?.[title]) {
      setCenaOriginal(studio.cenasLivresSalvas[title]);
      return;
    }
    const cenas = (ep.cenasDramaticas || [])
      .map((c) => `${c.cena} (${c.localEMomento}): ${c.acaoEProgressao} Diálogo: ${c.dialogoChave}`)
      .join('\n\n');
    setCenaOriginal(
      cenas || `${ep.ganchoInicial}\n${ep.conflitoCentral}\n${ep.microVirada}\n${ep.cliffhangerFinal}`
    );
  };

  const handleRunRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cenaOriginal.trim().length < 20 || isRunning) return;
    setIsRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/studio/writers-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          alvoTitulo: alvoTitulo.trim(),
          cenaOriginal: cenaOriginal.trim(),
          objetivo: objetivo.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro na Sala de Roteiristas.');
      const session = data.session as WritersRoomSession;
      onUpdateBible({
        ...bible,
        studio: {
          ...studio,
          ultimaSalaRoteiristas: session,
          historicoSalas: [session, ...studio.historicoSalas].slice(0, 10),
        },
        atualizadoEm: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao executar debate.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleDecision = (session: WritersRoomSession, status: 'aprovada' | 'rejeitada') => {
    const updatedSession: WritersRoomSession = { ...session, status };
    const nextVersions =
      status === 'aprovada'
        ? [
            createSnapshot({
              autor: 'Sala de Roteiristas IA (aprovada pelo criador)',
              agenteId: 'showrunner',
              alvo: session.alvoTitulo,
              alvoTipo: 'cena_livre',
              sessionId: session.id,
              resumoMudanca: `Revisão aprovada após debate de ${session.criticas.length} especialistas + Showrunner.`,
              conteudoAnterior: session.cenaOriginal,
              conteudoNovo: session.versaoSintetizada,
              aprovacao: 'aprovada',
            }),
            ...studio.versoes,
          ].slice(0, 40)
        : studio.versoes;

    const nextCenasLivres =
      status === 'aprovada'
        ? {
            ...(studio.cenasLivresSalvas || {}),
            [session.alvoTitulo]: session.versaoSintetizada,
          }
        : studio.cenasLivresSalvas;

    if (status === 'aprovada') {
      setCenaOriginal(session.versaoSintetizada);
      setNotice('Versão aprimorada aplicada e salva; texto original preservado para restauração a qualquer momento.');
    }

    onUpdateBible({
      ...bible,
      studio: {
        ...studio,
        ultimaSalaRoteiristas: updatedSession,
        historicoSalas: studio.historicoSalas.map((s) => (s.id === session.id ? updatedSession : s)),
        versoes: nextVersions,
        cenasLivresSalvas: nextCenasLivres,
      },
      atualizadoEm: new Date().toISOString(),
    });
  };

  const handleDirectRevert = (session: WritersRoomSession) => {
    const snap = studio.versoes.find(
      (v) => v.sessionId === session.id || (v.alvoTipo === 'cena_livre' && v.alvo === session.alvoTitulo && v.aprovacao === 'aprovada')
    );
    if (snap) {
      const result = revertVersionSnapshot(bible, snap.id);
      if (result.ok) {
        onUpdateBible(result.bible);
        setAlvoTitulo(session.alvoTitulo);
        setCenaOriginal(session.cenaOriginal);
        setNotice(result.message);
        return;
      }
    }
    const updatedSession: WritersRoomSession = { ...session, status: 'revertida' };
    onUpdateBible({
      ...bible,
      studio: {
        ...studio,
        ultimaSalaRoteiristas: updatedSession,
        historicoSalas: studio.historicoSalas.map((s) => (s.id === session.id ? updatedSession : s)),
        cenasLivresSalvas: {
          ...(studio.cenasLivresSalvas || {}),
          [session.alvoTitulo]: session.cenaOriginal,
        },
        ultimaCenaRestaurada: {
          titulo: session.alvoTitulo,
          texto: session.cenaOriginal,
          restauradaEm: new Date().toISOString(),
        },
      },
      atualizadoEm: new Date().toISOString(),
    });
    setAlvoTitulo(session.alvoTitulo);
    setCenaOriginal(session.cenaOriginal);
    setNotice(`Cena original de "${session.alvoTitulo}" restaurada no editor.`);
  };

  const activeSession = studio.ultimaSalaRoteiristas;

  return (
    <div className="space-y-8">
      <div className="space-y-2 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-medium text-[#D4A14B]">Sala de Roteiristas IA</p>
          {activeSession && (
            <GovernanceBadge
              state={
                studio.governanca?.records.find((r) => r.targetId === `room:${activeSession.id}`)
                  ?.state ||
                (activeSession.status === 'rejeitada'
                  ? 'REJEITADO'
                  : activeSession.status === 'revertida'
                    ? 'SUBSTITUIDO'
                    : activeSession.status === 'aprovada'
                      ? 'EM_REVISAO'
                      : 'PROPOSTA')
              }
              compact
            />
          )}
        </div>
        <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
          Debate real entre 5 especialistas antes de aprovar qualquer cena
        </h2>
        <p className="text-sm text-[#9C9A93]">
          Psicólogo, Continuidade, Diretor Cinematográfico e Auditor Independente criticam em
          paralelo. O Showrunner sintetiza uma nova versão preservando conflitos reais para você
          comparar lado a lado e decidir.
        </p>
      </div>

      <form
        onSubmit={handleRunRoom}
        className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#9C9A93] mr-1">Carregar episódio:</span>
          {bible.episodios.map((ep) => (
            <button
              key={ep.numero}
              type="button"
              onClick={() => loadEpisode(ep.numero)}
              className="rounded border border-white/15 bg-[#0E0E10] px-2.5 py-1 text-xs text-[#D8D4CB] hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer"
            >
              Ep. {String(ep.numero).padStart(2, '0')}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={alvoTitulo}
          onChange={(e) => setAlvoTitulo(e.target.value)}
          placeholder="Título da cena"
          className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2 text-sm text-[#F4F1EA]"
        />

        <textarea
          value={cenaOriginal}
          onChange={(e) => setCenaOriginal(e.target.value)}
          rows={6}
          placeholder="Cole aqui a cena, diálogo ou rascunho de episódio..."
          className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-3 text-sm leading-relaxed text-[#F4F1EA]"
        />

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={objetivo}
            onChange={(e) => setObjetivo(e.target.value)}
            placeholder="Objetivo dramático da revisão"
            className="flex-1 rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2 text-sm text-[#F4F1EA]"
          />
          <button
            type="submit"
            disabled={isRunning || cenaOriginal.trim().length < 20}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Agentes debatendo...
              </>
            ) : (
              <>
                <MessageSquareText className="h-4 w-4" />
                Abrir sala de debate
              </>
            )}
          </button>
        </div>

        {error && <p className="text-xs text-[#E07A6B]">{error}</p>}
        {notice && <p className="text-xs text-[#7DB88E]">{notice}</p>}
      </form>

      {activeSession && (
        <div className="space-y-6">
          {/* 4 parallel critiques */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeSession.criticas.map((crit) => (
              <article
                key={crit.agentId}
                className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-3 text-xs"
              >
                <div className="border-b border-white/10 pb-2">
                  <h3 className="font-semibold text-[#F4F1EA]">{crit.agentName}</h3>
                  <p className="text-[#D4A14B]">{crit.foco}</p>
                </div>
                <div>
                  <p className="text-[#7DB88E] font-medium mb-1">Funciona bem:</p>
                  <ul className="space-y-1 text-[#D8D4CB]">
                    {crit.pontosFortes.map((p, i) => (
                      <li key={i}>• {p}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[#E07A6B] font-medium mb-1">Críticas diretas:</p>
                  <ul className="space-y-1 text-[#D8D4CB]">
                    {crit.criticas.map((c, i) => (
                      <li key={i}>• {c}</li>
                    ))}
                  </ul>
                </div>
                {crit.conflitoComOutroAgente && (
                  <p className="rounded bg-[#0E0E10] border border-white/10 p-2.5 text-[#9C9A93]">
                    <strong className="text-[#D4A14B]">Tensão com outra área:</strong>{' '}
                    {crit.conflitoComOutroAgente}
                  </p>
                )}
                <p className="text-[#F4F1EA]">
                  <strong>Sugestão:</strong> {crit.sugestaoDireta}
                </p>
              </article>
            ))}
          </div>

          {/* Side-by-side comparison */}
          <section className="rounded-lg border border-[#D4A14B]/40 bg-[#161619] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-medium text-[#D4A14B]">
                  Síntese do Showrunner IA · Comparação lado a lado
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                  {activeSession.alvoTitulo}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeSession.status === 'pendente' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDecision(activeSession, 'aprovada')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#D4A14B] px-3.5 py-2 text-xs font-semibold text-[#0E0E10] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Aprovar & salvar versão
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(activeSession, 'rejeitada')}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3.5 py-2 text-xs text-[#D8D4CB] hover:border-[#E07A6B] hover:text-[#E07A6B] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Rejeitar
                    </button>
                  </>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`font-mono text-xs uppercase ${
                        activeSession.status === 'aprovada'
                          ? 'text-[#7DB88E]'
                          : activeSession.status === 'revertida'
                            ? 'text-[#D4A14B]'
                            : 'text-[#E07A6B]'
                      }`}
                    >
                      {activeSession.status === 'aprovada'
                        ? 'Aprovada e aplicada'
                        : activeSession.status === 'revertida'
                          ? 'Original restaurada'
                          : 'Rejeitada'}
                    </span>
                    {activeSession.status === 'aprovada' && (
                      <button
                        type="button"
                        onClick={() => handleDirectRevert(activeSession)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-xs text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restaurar cena original
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#9C9A93]">Versão original</p>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#D8D4CB] rounded-md border border-white/10 bg-[#0E0E10] p-4 max-h-[380px] overflow-y-auto">
                  {activeSession.cenaOriginal}
                </pre>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#D4A14B]">Versão aprimorada pelo conselho</p>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#F4F1EA] rounded-md border border-[#D4A14B]/40 bg-[#0E0E10] p-4 max-h-[380px] overflow-y-auto">
                  {activeSession.versaoSintetizada}
                </pre>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-white/10 pt-4 text-xs">
              <div className="space-y-1">
                <p className="font-medium text-[#7DB88E]">Melhorias aplicadas</p>
                {activeSession.resumoMelhorias.map((m, i) => (
                  <p key={i} className="text-[#D8D4CB]">• {m}</p>
                ))}
              </div>
              <div className="space-y-1">
                <p className="font-medium text-[#F4F1EA]">Decisões preservadas</p>
                {activeSession.decisoesPreservadas.map((d, i) => (
                  <p key={i} className="text-[#D8D4CB]">• {d}</p>
                ))}
              </div>
              <div className="space-y-1">
                <p className="font-medium text-[#D4A14B]">Divergências para você decidir</p>
                {activeSession.divergenciasAbertas.map((dv, i) => (
                  <p key={i} className="text-[#9C9A93]">• {dv}</p>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
