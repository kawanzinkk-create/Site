import { useState } from 'react';
import { Check, Copy, Loader2, Lock, Unlock } from 'lucide-react';
import type { FranchiseBible, VisualConsistencyReport, VisualReferenceLock } from '../types';
import { createSnapshot, ensureStudioState } from '../utils/studioVersioning';
import { GovernanceBadge } from './GovernanceBadge';

interface VisualLabPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
}

const PIECE_TYPES = [
  'Arte conceitual',
  'Model sheet',
  'Turnaround (frente / lado / costas)',
  'Figurino oficial',
  'Armadura / equipamento',
  'Arquitetura / cenário',
  'Criatura / máquina / Colosso',
  'Storyboard 9:16',
  'Evolução visual de temporada',
];

export function VisualLabPanel({ bible, onUpdateBible }: VisualLabPanelProps) {
  const studio = ensureStudioState(bible);
  const [tipoPeca, setTipoPeca] = useState(PIECE_TYPES[0]);
  const [personagemAlvo, setPersonagemAlvo] = useState(
    studio.referenciasVisuais[0]?.personagem || bible.personagens[0]?.nome || 'Geral'
  );
  const [briefing, setBriefing] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleLock = (lock: VisualReferenceLock) => {
    const next = studio.referenciasVisuais.map((item) =>
      item.id === lock.id
        ? { ...item, travado: !item.travado, aprovadoEm: new Date().toISOString() }
        : item
    );
    onUpdateBible({
      ...bible,
      studio: { ...studio, referenciasVisuais: next },
      atualizadoEm: new Date().toISOString(),
    });
  };

  const updateLockField = (
    id: string,
    field: keyof Pick<
      VisualReferenceLock,
      'rostoIdentidade' | 'idadeAparente' | 'cabelo' | 'proporcoesCorpo' | 'figurinoOficial'
    >,
    value: string
  ) => {
    const next = studio.referenciasVisuais.map((item) =>
      item.id === id ? { ...item, [field]: value } : item
    );
    onUpdateBible({
      ...bible,
      studio: { ...studio, referenciasVisuais: next },
      atualizadoEm: new Date().toISOString(),
    });
  };

  const handleGenerateSpec = async (
    e?: React.FormEvent,
    execMode: 'local' | 'hibrido' = 'local'
  ) => {
    e?.preventDefault();
    if (briefing.trim().length < 8 || isLoading) return;
    setIsLoading(true);
    setError(null);
    setNotice(null);
    try {
      const refLock = studio.referenciasVisuais.find((r) => r.personagem === personagemAlvo);
      const res = await fetch('/api/studio/visual-consistency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          tipoPeca,
          personagemAlvo,
          briefing: briefing.trim(),
          referenceLock: refLock,
          mode: execMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao gerar especificação visual.');
      const report = data.report as VisualConsistencyReport;
      onUpdateBible({
        ...bible,
        studio: {
          ...studio,
          relatoriosVisuais: [report, ...studio.relatoriosVisuais].slice(0, 12),
        },
        atualizadoEm: new Date().toISOString(),
      });
      setBriefing('');
      if (data.modeNotice) {
        setNotice(data.modeNotice);
      } else if (data.executionMode === 'local') {
        setNotice(`Ficha visual "${tipoPeca}" validada pelo Motor Local (0s).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro no Laboratório Visual.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyToLockedPrompt = (rep: VisualConsistencyReport) => {
    setError(null);
    setNotice(null);
    const govPrompts = studio.governanca?.records.find((r) => r.targetId === 'pilar:prompts');
    if (
      studio.travas.includes('prompts') ||
      govPrompts?.state === 'APROVADO' ||
      govPrompts?.state === 'EM_REVISAO'
    ) {
      setError(
        govPrompts
          ? `07. Prompts protegido no estado ${govPrompts.state}. Abra nova versão em Rascunho em Memória & Versões.`
          : '07. Prompts está travado em Memória & Versões. Destrave para aplicar.'
      );
      return;
    }

    const prevContent = JSON.stringify(bible.prompts, null, 2);
    const targetIsSuit = /figurino|traje|armadura/i.test(rep.tipoPeca);
    const targetIsScene = /arquitetura|cenário|cenario|storyboard/i.test(rep.tipoPeca);
    const targetIdx = bible.prompts.findIndex((p) => {
      if (targetIsSuit) return /traje|figurino/i.test(p.id + p.titulo);
      if (targetIsScene) return /cenario|cenário|cena|video|vídeo/i.test(p.id + p.titulo);
      return /personagem|visual|imagem/i.test(p.id + p.titulo);
    });
    const idxToUpdate = targetIdx >= 0 ? targetIdx : 0;
    const blockHeader = `[LAB VISUAL · ${rep.personagemAlvo} · ${rep.tipoPeca}]`;
    const nextPrompts =
      bible.prompts.length > 0
        ? bible.prompts.map((p, i) =>
            i === idxToUpdate
              ? {
                  ...p,
                  promptCompleto: `${p.promptCompleto.trim()}\n\n${blockHeader}\n${rep.promptMestreTravado}`,
                }
              : p
          )
        : [
            {
              id: 'traje' as const,
              titulo: `${rep.tipoPeca} — ${rep.personagemAlvo}`,
              ferramentaIdeal: 'Geração 2D / Kling AI',
              objetivo: rep.descricaoGerada,
              promptCompleto: `${blockHeader}\n${rep.promptMestreTravado}`,
              errosBloqueados: rep.alertasDeDrift.join(' | ') || 'Drift visual bloqueado.',
            },
          ];

    const snap = createSnapshot({
      autor: 'Laboratório Visual',
      agenteId: 'diretor_arte',
      alvo: 'prompts',
      resumoMudanca: `Aplicou prompt travado de ${rep.personagemAlvo} (${rep.tipoPeca}) em 07. Prompts`,
      conteudoAnterior: prevContent,
      conteudoNovo: JSON.stringify(nextPrompts, null, 2),
      aprovacao: 'pendente',
    });

    onUpdateBible({
      ...bible,
      prompts: nextPrompts,
      studio: {
        ...studio,
        versoes: [snap, ...studio.versoes].slice(0, 40),
      },
      atualizadoEm: new Date().toISOString(),
    });
    setNotice(
      `Prompt travado de "${rep.personagemAlvo}" aplicado direto em 07. Prompts (${nextPrompts[idxToUpdate]?.titulo || 'Master'}) com snapshot salvo.`
    );
  };

  const copyPrompt = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-10">
      <div className="space-y-2 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-medium text-[#D4A14B]">Laboratório Visual Cinematográfico</p>
          <GovernanceBadge
            state={
              studio.governanca?.records.find((r) => r.department === 'direcao_arte')?.state ||
              'RASCUNHO'
            }
            compact
          />
        </div>
        <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
          Travas oficiais de consistência visual & prompts travados
        </h2>
        <p className="text-sm text-[#9C9A93]">
          Defina e trave rosto, idade aparente, cabelo, proporções e figurino oficial de cada
          personagem antes de gerar qualquer arte. A renderização direta de novas imagens em pixel
          exige chave paga do Gemini Image / Nano Banana — aqui você gera a especificação de direção
          de arte, detecta drift e copia prompts mestres prontos.
        </p>
      </div>

      {/* Existing approved assets preview */}
      {(bible.imagemCapa || bible.imagemTraje || bible.imagemVilao) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {bible.imagemCapa && (
            <figure className="overflow-hidden rounded-lg border border-white/10 bg-[#161619]">
              <img
                src={bible.imagemCapa}
                alt="Referência de cenário"
                referrerPolicy="no-referrer"
                className="h-44 w-full object-cover"
              />
              <figcaption className="px-4 py-2 text-xs text-[#9C9A93]">
                Cenário principal salvo
              </figcaption>
            </figure>
          )}
          {bible.imagemTraje && (
            <figure className="overflow-hidden rounded-lg border border-white/10 bg-[#161619]">
              <img
                src={bible.imagemTraje}
                alt="Referência do traje principal"
                referrerPolicy="no-referrer"
                className="h-44 w-full object-cover"
              />
              <figcaption className="px-4 py-2 text-xs text-[#9C9A93]">
                Traje humano salvo
              </figcaption>
            </figure>
          )}
          {bible.imagemVilao && (
            <figure className="overflow-hidden rounded-lg border border-white/10 bg-[#161619]">
              <img
                src={bible.imagemVilao}
                alt="Referência do antagonista"
                referrerPolicy="no-referrer"
                className="h-44 w-full object-cover"
              />
              <figcaption className="px-4 py-2 text-xs text-[#9C9A93]">
                Antagonista salvo
              </figcaption>
            </figure>
          )}
        </div>
      )}

      {/* Official visual reference locks */}
      <section className="space-y-4">
        <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
          Fichas oficiais de consistência do elenco
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {studio.referenciasVisuais.map((lock) => {
            const govVis = studio.governanca?.records.find((r) => r.targetId === `vis:${lock.id}`);
            return (
            <article
              key={lock.id}
              className={`rounded-lg border p-5 space-y-3 text-xs ${
                lock.travado
                  ? 'border-[#D4A14B]/50 bg-[#191712]'
                  : 'border-white/10 bg-[#161619]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#F4F1EA]">{lock.personagem}</span>
                  {govVis && <GovernanceBadge state={govVis.state} compact />}
                  <div className="flex items-center gap-1">
                    {lock.paletaHex.slice(0, 3).map((hex, idx) => (
                      <span
                        key={`${hex}-${idx}`}
                        className="inline-block h-3 w-3 rounded-sm border border-white/20"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleLock(lock)}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    lock.travado
                      ? 'bg-[#D4A14B] text-[#0E0E10]'
                      : 'border border-white/15 text-[#D8D4CB] hover:border-[#D4A14B]'
                  }`}
                >
                  {lock.travado ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  {lock.travado ? 'Referência travada' : 'Travar referência'}
                </button>
              </div>

              <div className="space-y-2.5">
                <label className="block space-y-1 text-[#9C9A93]">
                  <span>Rosto e identidade</span>
                  <input
                    type="text"
                    value={lock.rostoIdentidade}
                    disabled={lock.travado}
                    onChange={(e) => updateLockField(lock.id, 'rostoIdentidade', e.target.value)}
                    className="w-full rounded border border-white/10 bg-[#0E0E10] px-2.5 py-1.5 text-[#F4F1EA] disabled:opacity-70"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1 text-[#9C9A93]">
                    <span>Idade aparente</span>
                    <input
                      type="text"
                      value={lock.idadeAparente}
                      disabled={lock.travado}
                      onChange={(e) => updateLockField(lock.id, 'idadeAparente', e.target.value)}
                      className="w-full rounded border border-white/10 bg-[#0E0E10] px-2.5 py-1.5 text-[#F4F1EA] disabled:opacity-70"
                    />
                  </label>
                  <label className="block space-y-1 text-[#9C9A93]">
                    <span>Cabelo</span>
                    <input
                      type="text"
                      value={lock.cabelo}
                      disabled={lock.travado}
                      onChange={(e) => updateLockField(lock.id, 'cabelo', e.target.value)}
                      className="w-full rounded border border-white/10 bg-[#0E0E10] px-2.5 py-1.5 text-[#F4F1EA] disabled:opacity-70"
                    />
                  </label>
                </div>
                <label className="block space-y-1 text-[#9C9A93]">
                  <span>Figurino oficial</span>
                  <input
                    type="text"
                    value={lock.figurinoOficial}
                    disabled={lock.travado}
                    onChange={(e) => updateLockField(lock.id, 'figurinoOficial', e.target.value)}
                    className="w-full rounded border border-white/10 bg-[#0E0E10] px-2.5 py-1.5 text-[#F4F1EA] disabled:opacity-70"
                  />
                </label>
              </div>
            </article>
            );
          })}
        </div>
      </section>

      {/* Consistency Check & Locked Prompt Generator */}
      <form
        onSubmit={(e) => handleGenerateSpec(e, 'local')}
        className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
      >
        <h3 className="text-sm font-semibold text-[#F4F1EA]">
          Planejar peça visual & checar drift contra a referência oficial
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={tipoPeca}
            onChange={(e) => setTipoPeca(e.target.value)}
            className="rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
          >
            {PIECE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={personagemAlvo}
            onChange={(e) => setPersonagemAlvo(e.target.value)}
            className="rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2 text-xs text-[#F4F1EA]"
          >
            {studio.referenciasVisuais.map((r) => (
              <option key={r.id} value={r.personagem}>
                {r.personagem} {r.travado ? '(travado)' : ''}
              </option>
            ))}
            <option value="Cenário / Arquitetura">Cenário / Arquitetura</option>
            <option value="Geral da franquia">Geral da franquia</option>
          </select>
        </div>
        <textarea
          value={briefing}
          onChange={(e) => setBriefing(e.target.value)}
          rows={3}
          placeholder="Ex: Turnaround do Casaco Estágio II sob chuva fria, mantendo costura de cobre fosco e expressão contida..."
          className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2.5 text-sm text-[#F4F1EA]"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={isLoading || briefing.trim().length < 8}
            className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Validando direção de arte...
              </>
            ) : (
              'Gerar Ficha (Motor Local · 0s)'
            )}
          </button>
          <button
            type="button"
            onClick={() => handleGenerateSpec(undefined, 'hibrido')}
            disabled={isLoading || briefing.trim().length < 8}
            className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer"
          >
            Gerar com IA (Opcional)
          </button>
        </div>
        {error && <p className="text-xs text-[#E07A6B]">{error}</p>}
        {notice && <p className="text-xs text-[#7DB88E]">{notice}</p>}
      </form>

      {/* Generated visual reports */}
      <div className="space-y-4">
        {studio.relatoriosVisuais.map((rep) => (
          <article
            key={rep.id}
            className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <p className="text-[#D4A14B]">{rep.tipoPeca} · {rep.personagemAlvo}</p>
                <p className="font-mono text-[11px] uppercase mt-0.5 text-[#7DB88E]">
                  Alinhamento: {rep.alinhamentoComReferencia}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyToLockedPrompt(rep)}
                  className="inline-flex items-center gap-1.5 rounded border border-[#7DB88E]/50 bg-[#7DB88E]/10 px-3 py-1.5 font-medium text-[#7DB88E] hover:bg-[#7DB88E]/20 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Aplicar no Prompt Travado
                </button>
                <button
                  type="button"
                  onClick={() => copyPrompt(rep.id, rep.promptMestreTravado)}
                  className="inline-flex items-center gap-1.5 rounded bg-[#F4F1EA] px-3 py-1.5 font-semibold text-[#0E0E10] hover:bg-[#D4A14B] cursor-pointer"
                >
                  {copiedId === rep.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === rep.id ? 'Copiado' : 'Copiar prompt travado'}
                </button>
              </div>
            </div>
            <p className="text-sm text-[#E4E0D8] leading-relaxed">{rep.descricaoGerada}</p>
            <p className="text-[#D8D4CB]">
              <strong className="text-[#F4F1EA]">Luz e câmera:</strong> {rep.direcaoDeLuzECamera}
            </p>
            {rep.alertasDeDrift.length > 0 && (
              <div className="space-y-1 text-[#D4A14B]">
                <p className="font-medium">Alertas de drift visual:</p>
                {rep.alertasDeDrift.map((a, i) => (
                  <p key={i}>• {a}</p>
                ))}
              </div>
            )}
            <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed bg-[#0E0E10] border border-white/10 rounded p-4 text-[#F4F1EA]">
              {rep.promptMestreTravado}
            </pre>
            <p className="text-[11px] text-[#9C9A93]">{rep.observacaoDependenciaImagem}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
