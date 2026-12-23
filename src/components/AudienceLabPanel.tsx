import { useState } from 'react';
import { AlertCircle, Loader2, Users } from 'lucide-react';
import type { AudienceSimulationReport, FranchiseBible } from '../types';
import { ensureStudioState } from '../utils/studioVersioning';

interface AudienceLabPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
}

export function AudienceLabPanel({ bible, onUpdateBible }: AudienceLabPanelProps) {
  const studio = ensureStudioState(bible);
  const [alvo, setAlvo] = useState(
    bible.episodios[0] ? `Ep. ${bible.episodios[0].numero} — ${bible.episodios[0].titulo}` : 'Temporada 1'
  );
  const [textoAlvo, setTextoAlvo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleRun = async (
    e?: React.FormEvent,
    execMode: 'local' | 'hibrido' = 'local'
  ) => {
    e?.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/studio/audience-lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          alvo: alvo.trim(),
          textoAlvo: textoAlvo.trim() || undefined,
          mode: execMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao simular público.');
      const sim = data.simulation as AudienceSimulationReport;
      onUpdateBible({
        ...bible,
        studio: {
          ...studio,
          simulacoesPublico: [sim, ...studio.simulacoesPublico].slice(0, 10),
        },
        atualizadoEm: new Date().toISOString(),
      });
      if (data.modeNotice) {
        setNotice(data.modeNotice);
      } else if (data.executionMode === 'local') {
        setNotice('Simulação qualitativa concluída pelo Motor Local (0s).');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na simulação.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-medium text-[#D4A14B]">Laboratório de Público e Experiência Emocional</p>
        <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
          Simulação de reação por perfil de espectador
        </h2>
        <div className="flex items-start gap-2.5 rounded-md border border-[#D4A14B]/35 bg-[#D4A14B]/10 p-3.5 text-xs text-[#F4F1EA]">
          <AlertCircle className="h-4 w-4 text-[#D4A14B] shrink-0 mt-0.5" />
          <p>
            <strong>Aviso importante:</strong> estas análises são simulações qualitativas geradas
            por motor estrutural ou IA com base em perfis hipotéticos — elas não representam
            pesquisas estatísticas nem testes com público real.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => handleRun(e, 'local')}
        className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
      >
        <input
          type="text"
          value={alvo}
          onChange={(e) => setAlvo(e.target.value)}
          placeholder="Ex: Episódios 1 a 3, ou Crônica Geral"
          className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2 text-sm text-[#F4F1EA]"
        />
        <textarea
          value={textoAlvo}
          onChange={(e) => setTextoAlvo(e.target.value)}
          rows={4}
          placeholder="Cole um trecho específico para testar (ou deixe em branco para simular os 3 primeiros episódios da bíblia ativa)..."
          className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-3 text-sm text-[#F4F1EA]"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Simulando perfis...
              </>
            ) : (
              <>
                <Users className="h-4 w-4" />
                Simular Público (Motor Local · 0s)
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleRun(undefined, 'hibrido')}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer"
          >
            Simular com IA (Opcional)
          </button>
        </div>
        {error && <p className="text-xs text-[#E07A6B]">{error}</p>}
        {notice && <p className="text-xs text-[#7DB88E]">{notice}</p>}
      </form>

      <div className="space-y-6">
        {studio.simulacoesPublico.map((sim) => (
          <article key={sim.id} className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
            <div className="border-b border-white/10 pb-3">
              <p className="text-xs text-[#D4A14B]">{sim.alvo}</p>
              <p className="text-[11px] text-[#9C9A93] mt-0.5">{sim.avisoSimulacao}</p>
            </div>
            <p className="text-sm text-[#E4E0D8] leading-relaxed">{sim.sinteseGeral}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sim.perfis.map((p, idx) => (
                <div key={idx} className="rounded-md border border-white/10 bg-[#0E0E10] p-4 space-y-2 text-xs">
                  <h3 className="font-semibold text-[#F4F1EA]">{p.perfil}</h3>
                  <p className="text-[#D8D4CB]"><strong className="text-[#D4A14B]">Gancho:</strong> {p.ganchoCuriosidade}</p>
                  <p className="text-[#D8D4CB]"><strong className="text-[#E07A6B]">Risco de abandono:</strong> {p.riscoDeAbandono}</p>
                  <p className="text-[#D8D4CB]"><strong className="text-[#7DB88E]">Apego:</strong> {p.apegoPersonagens}</p>
                  <p className="text-[#D8D4CB]"><strong className="text-[#F4F1EA]">Emoção:</strong> {p.emocaoPrincipal}</p>
                  <p className="text-[#9C9A93]"><strong>Clareza:</strong> {p.clarezaEEntendimento}</p>
                  <p className="text-[#9C9A93]"><strong>Vontade de seguir:</strong> {p.vontadeDeVerProximo}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-white/10 pt-4 text-xs">
              <div className="space-y-1">
                <p className="font-medium text-[#E07A6B]">Pontos onde o interesse cai</p>
                {sim.pontosDeQueda.map((q, i) => <p key={i} className="text-[#D8D4CB]">• {q}</p>)}
              </div>
              <div className="space-y-1">
                <p className="font-medium text-[#7DB88E]">Ajustes sugeridos</p>
                {sim.ajustesSugeridos.map((a, i) => <p key={i} className="text-[#D8D4CB]">• {a}</p>)}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
