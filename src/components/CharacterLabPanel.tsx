import { useState } from 'react';
import { Check, Loader2, Sparkles, Users } from 'lucide-react';
import type {
  CharacterDeepAnalysis,
  CharacterSimulationResult,
  FranchiseBible,
} from '../types';
import { createSnapshot, ensureStudioState } from '../utils/studioVersioning';

interface CharacterLabPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
}

export function CharacterLabPanel({ bible, onUpdateBible }: CharacterLabPanelProps) {
  const studio = ensureStudioState(bible);
  const castNames = Array.from(
    new Set([
      ...bible.personagens.map((p) => p.nome),
      ...(bible.canonBloco1?.personalidadesCotidianas?.map((p) => p.nome) || []),
    ])
  );

  const [mode, setMode] = useState<'analise' | 'simular'>('analise');
  const [selectedChar, setSelectedChar] = useState(castNames[0] || '');
  const [charA, setCharA] = useState(castNames[0] || '');
  const [charB, setCharB] = useState(castNames[1] || castNames[0] || '');
  const [cenario, setCenario] = useState(
    'Os dois precisam dividir o último cantil de água quente enquanto discordam sobre confiar ou não em um desconhecido ferido.'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleAnalyze = async (engineMode: 'local' | 'hibrido' = 'local') => {
    if (!selectedChar || isLoading) return;
    setIsLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/studio/character-lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'analise',
          engineMode,
          bible,
          personagem: selectedChar,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao analisar personagem.');
      const analysis = data.analysis as CharacterDeepAnalysis;
      onUpdateBible({
        ...bible,
        studio: {
          ...studio,
          analisesPersonagens: [
            analysis,
            ...studio.analisesPersonagens.filter((a) => a.personagem !== analysis.personagem),
          ].slice(0, 12),
        },
        atualizadoEm: new Date().toISOString(),
      });
      if (data.modeNotice) {
        setNotice(data.modeNotice);
      } else if (data.executionMode === 'local') {
        setNotice(`Raio-X de ${analysis.personagem} concluído pelo Motor Local (0s).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na análise psicológica.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyToCharacter = (analysis: CharacterDeepAnalysis) => {
    setError(null);
    setNotice(null);
    const govRecord = studio.governanca?.records.find((r) => r.targetId === 'pilar:personagens');
    if (
      studio.travas.includes('personagens') ||
      govRecord?.state === 'APROVADO' ||
      govRecord?.state === 'EM_REVISAO'
    ) {
      setError(
        govRecord
          ? `Personagens protegidos no estado ${govRecord.state}. Mova para Rascunho em Memória & Versões para gravar alterações diretas.`
          : 'O pilar Personagens está travado em Memória & Versões. Destrave para gravar alterações diretas.'
      );
      return;
    }

    const normalizedTarget = analysis.personagem.trim().toLowerCase();
    const matchIdx = bible.personagens.findIndex(
      (p) =>
        p.nome.trim().toLowerCase() === normalizedTarget ||
        p.nome.trim().toLowerCase().includes(normalizedTarget) ||
        normalizedTarget.includes(p.nome.trim().toLowerCase())
    );

    if (matchIdx === -1) {
      setError(
        `"${analysis.personagem}" pertence ao elenco complementar/cotidiano e ainda não tem ficha principal em 02. Personagens. Use Departamentos -> Elenco para promover ou cadastrar primeiro.`
      );
      return;
    }

    const prevContent = JSON.stringify(bible.personagens, null, 2);
    const voiceSample = analysis.vozEFalasCaracteristicas[0]
      ? `Fala-assinatura: "${analysis.vozEFalasCaracteristicas[0]}"`
      : '';
    const updatedCast = bible.personagens.map((char, idx) => {
      if (idx !== matchIdx) return char;
      const nextFerida =
        analysis.feridasEmocionais && analysis.feridasEmocionais.length > 20
          ? `${char.feridaEmocional.split(' | Núcleo Lab:')[0]} | Núcleo Lab: ${analysis.nucleoPsicologico}`
          : char.feridaEmocional;
      const nextBehavior =
        analysis.comportamentoCotidiano[0] &&
        !char.gestoOuTiqueVisual.includes(analysis.comportamentoCotidiano[0])
          ? `${char.gestoOuTiqueVisual} (${analysis.comportamentoCotidiano[0]})`
          : char.gestoOuTiqueVisual;
      const nextChemistry = voiceSample
        ? `${char.quimicaComElenco.split(' | Falas Lab:')[0]} | Falas Lab: ${voiceSample}`
        : char.quimicaComElenco;
      return {
        ...char,
        feridaEmocional: nextFerida,
        gestoOuTiqueVisual: nextBehavior,
        quimicaComElenco: nextChemistry,
      };
    });

    const snap = createSnapshot({
      autor: 'Laboratório de Personagens',
      agenteId: 'psicologo',
      alvo: 'personagens',
      resumoMudanca: `Gravou núcleo psicológico e fala-assinatura em ${bible.personagens[matchIdx].nome}`,
      conteudoAnterior: prevContent,
      conteudoNovo: JSON.stringify(updatedCast, null, 2),
      aprovacao: 'pendente',
    });

    onUpdateBible({
      ...bible,
      personagens: updatedCast,
      studio: {
        ...studio,
        versoes: [snap, ...studio.versoes].slice(0, 40),
      },
      atualizadoEm: new Date().toISOString(),
    });
    setNotice(
      `Falas e núcleo psicológico gravados direto em ${bible.personagens[matchIdx].nome} (02. Personagens) com snapshot reversível.`
    );
  };

  const handleSimulate = async (engineMode: 'local' | 'hibrido' = 'local') => {
    if (!charA || !charB || cenario.trim().length < 10 || isLoading) return;
    setIsLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/studio/character-lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'simular',
          engineMode,
          bible,
          personagemA: charA,
          personagemB: charB,
          cenario: cenario.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao simular diálogo.');
      const sim = data.simulation as CharacterSimulationResult;
      onUpdateBible({
        ...bible,
        studio: {
          ...studio,
          simulacoesPersonagens: [sim, ...studio.simulacoesPersonagens].slice(0, 12),
        },
        atualizadoEm: new Date().toISOString(),
      });
      if (data.modeNotice) {
        setNotice(data.modeNotice);
      } else if (data.executionMode === 'local') {
        setNotice(`Encontro inédito ${charA} ↔ ${charB} simulado pelo Motor Local (0s).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na simulação.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#D4A14B]">Laboratório de Personagens</p>
          <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
            Psicologia profunda e simulador de encontros inéditos
          </h2>
        </div>

        <div className="inline-flex rounded-md border border-white/15 bg-[#161619] p-1 self-start">
          <button
            type="button"
            onClick={() => setMode('analise')}
            className={`rounded px-3.5 py-2 text-xs font-medium cursor-pointer ${
              mode === 'analise' ? 'bg-[#D4A14B] text-[#0E0E10]' : 'text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            Raio-X psicológico
          </button>
          <button
            type="button"
            onClick={() => setMode('simular')}
            className={`rounded px-3.5 py-2 text-xs font-medium cursor-pointer ${
              mode === 'simular' ? 'bg-[#D4A14B] text-[#0E0E10]' : 'text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            Simulador (2 personagens)
          </button>
        </div>
      </div>

      {mode === 'analise' ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-white/10 bg-[#161619] p-6 flex flex-col lg:flex-row gap-3 items-stretch lg:items-end">
            <label className="flex-1 space-y-1.5 text-xs text-[#9C9A93]">
              <span>Escolha um personagem do elenco</span>
              <select
                value={selectedChar}
                onChange={(e) => setSelectedChar(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2.5 text-sm text-[#F4F1EA]"
              >
                {castNames.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => handleAnalyze('local')}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analisando...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analisar (Motor Local · 0s)
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleAnalyze('hibrido')}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Analisar com IA (Opcional)
            </button>
          </div>
          {error && <p className="text-xs text-[#E07A6B]">{error}</p>}
          {notice && <p className="text-xs text-[#7DB88E]">{notice}</p>}

          <div className="space-y-5">
            {studio.analisesPersonagens.map((an) => (
              <article
                key={`${an.personagem}-${an.geradoEm}`}
                className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                      {an.personagem}
                    </h3>
                    <p className="text-xs text-[#D4A14B]">{an.nucleoPsicologico}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyToCharacter(an)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#7DB88E]/50 bg-[#7DB88E]/10 px-3 py-1.5 text-xs font-medium text-[#7DB88E] hover:bg-[#7DB88E]/20 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Gravar Falas & Núcleo no Personagem
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs leading-relaxed">
                  <div>
                    <p className="text-[#9C9A93] mb-1">Feridas emocionais</p>
                    <p className="text-[#E4E0D8]">{an.feridasEmocionais}</p>
                  </div>
                  <div>
                    <p className="text-[#9C9A93] mb-1">Desejo vs necessidade</p>
                    <p className="text-[#E4E0D8]">{an.desejoVsNecessidade}</p>
                  </div>
                  <div>
                    <p className="text-[#9C9A93] mb-1">Medos e gatilhos</p>
                    <p className="text-[#E4E0D8]">{an.medosETrigger}</p>
                  </div>
                  <div>
                    <p className="text-[#9C9A93] mb-1">Risco de estereótipo</p>
                    <p className="text-[#E07A6B]">{an.riscoDeEstereotipoOuClicher}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-white/10 pt-4 text-xs">
                  <div className="space-y-1">
                    <p className="font-medium text-[#D4A14B]">Contradições vivas</p>
                    {an.contradicoesVivas.map((c, i) => (
                      <p key={i} className="text-[#D8D4CB]">• {c}</p>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium text-[#D4A14B]">Comportamentos cotidianos</p>
                    {an.comportamentoCotidiano.map((c, i) => (
                      <p key={i} className="text-[#D8D4CB]">• {c}</p>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium text-[#D4A14B]">Voz & falas típicas</p>
                    {an.vozEFalasCaracteristicas.map((f, i) => (
                      <p key={i} className="italic text-[#F4F1EA]">"{f}"</p>
                    ))}
                  </div>
                </div>

                <div className="rounded border border-white/10 bg-[#0E0E10] p-4 text-xs space-y-1">
                  <p className="font-medium text-[#F4F1EA]">Critérios de empatia</p>
                  <p className="text-[#D8D4CB]">{an.nivelEmpatiaCriterios}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-xs text-[#9C9A93]">
                <span>Personagem A</span>
                <select
                  value={charA}
                  onChange={(e) => setCharA(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2 text-sm text-[#F4F1EA]"
                >
                  {castNames.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5 text-xs text-[#9C9A93]">
                <span>Personagem B</span>
                <select
                  value={charB}
                  onChange={(e) => setCharB(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2 text-sm text-[#F4F1EA]"
                >
                  {castNames.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <textarea
              value={cenario}
              onChange={(e) => setCenario(e.target.value)}
              rows={3}
              placeholder="Descreva um cenário inédito para testar como os dois reagem segundo o cânone..."
              className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2.5 text-sm text-[#F4F1EA]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSimulate('local')}
                disabled={isLoading || cenario.trim().length < 10}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Simulando encontro...
                  </>
                ) : (
                  <>
                    <Users className="h-4 w-4" />
                    Simular (Motor Local · 0s)
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleSimulate('hibrido')}
                disabled={isLoading || cenario.trim().length < 10}
                className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer"
              >
                Simular com IA (Opcional)
              </button>
            </div>
            {error && <p className="text-xs text-[#E07A6B]">{error}</p>}
            {notice && <p className="text-xs text-[#7DB88E]">{notice}</p>}
          </div>

          <div className="space-y-5">
            {studio.simulacoesPersonagens.map((sim) => (
              <article
                key={sim.id}
                className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5"
              >
                <div className="border-b border-white/10 pb-3">
                  <p className="text-xs text-[#D4A14B]">
                    {sim.personagemA} ↔ {sim.personagemB}
                  </p>
                  <p className="text-sm text-[#E4E0D8] mt-1">{sim.cenario}</p>
                </div>

                <div className="space-y-3">
                  {sim.dialogoSimulado.map((line, i) => (
                    <div
                      key={i}
                      className="rounded-md border border-white/10 bg-[#0E0E10] p-4 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#D4A14B]">{line.falante}</span>
                        <span className="text-[#9C9A93] italic">{line.acao}</span>
                      </div>
                      <p className="text-sm text-[#F4F1EA]">"{line.fala}"</p>
                      <p className="text-[#9C9A93]">Subtexto: {line.subtexto}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-white/10 pt-4 text-xs">
                  <p className="text-[#D8D4CB]">
                    <strong className="text-[#F4F1EA]">Coerência com o cânone:</strong>{' '}
                    {sim.analiseCoerencia}
                  </p>
                  <p className="text-[#D4A14B]">
                    <strong>Revelação emocional:</strong> {sim.revelacaoEmocional}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
