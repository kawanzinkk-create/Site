import { useState } from 'react';
import { Loader2, Wand2, X } from 'lucide-react';
import { SEED_SUGGESTIONS } from '../data/exampleBible';
import type { CommercialFocus, TikTokRhythm, TonePreset } from '../types';

interface SeedComposerProps {
  onGenerate: (params: {
    seed: string;
    tom: TonePreset;
    focoComercial: CommercialFocus;
    ritmoTikTok: TikTokRhythm;
  }) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  onClose?: () => void;
  showClose?: boolean;
}

const TONE_OPTIONS: { id: TonePreset; label: string }[] = [
  { id: 'fantasia-epica', label: 'Fantasia Épica' },
  { id: 'misterio-escola', label: 'Mistério & Escola' },
  { id: 'heroismo-tecnologico', label: 'Heroísmo Tecnológico' },
  { id: 'drama-sombrio', label: 'Drama Sombrio' },
];

const FOCUS_OPTIONS: { id: CommercialFocus; label: string }[] = [
  { id: 'colecionaveis', label: 'Colecionáveis & Figures' },
  { id: 'moda-cosplay', label: 'Moda & Cosplay' },
  { id: 'franquia-audiovisual', label: 'Série & Universo' },
  { id: 'livro-serie', label: 'Livro + Viralização' },
];

const RHYTHM_OPTIONS: { id: TikTokRhythm; label: string }[] = [
  { id: 'gancho-cliffhanger', label: 'Gancho 1,5s + Cliffhanger' },
  { id: 'revelacao-cinematografica', label: 'Revelação Cinematográfica' },
  { id: 'lore-em-camadas', label: 'Lore em Camadas' },
];

export function SeedComposer({
  onGenerate,
  isLoading,
  error,
  onClose,
  showClose = false,
}: SeedComposerProps) {
  const [seed, setSeed] = useState('');
  const [tom, setTom] = useState<TonePreset>('fantasia-epica');
  const [focoComercial, setFocoComercial] = useState<CommercialFocus>('colecionaveis');
  const [ritmoTikTok, setRitmoTikTok] = useState<TikTokRhythm>('gancho-cliffhanger');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seed.trim() || isLoading) return;
    await onGenerate({ seed: seed.trim(), tom, focoComercial, ritmoTikTok });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-white/15 bg-[#161619] p-6 sm:p-8 space-y-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-[#D4A14B]">
            Expansor Automático de Contexto
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
            Escreva só uma frase. O Cânone completa as outras 5.000 palavras.
          </h2>
          <p className="text-sm leading-relaxed text-[#9C9A93]">
            Mesmo se você citar apenas um detalhe — como cores, um traje ou uma emoção — o motor
            distribui o mesmo rigor para mundo, personagens, merchandising, paleta 60-30-10, 6
            episódios de TikTok e 4 prompts prontos.
          </p>
        </div>

        {showClose && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar criador"
            className="rounded-md p-2 text-[#9C9A93] hover:bg-white/5 hover:text-[#F4F1EA] cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Textarea */}
      <div className="space-y-3">
        <label htmlFor="seed-input" className="block text-xs font-medium text-[#D8D4CB]">
          Sua ideia inicial (pode ser curta e informal)
        </label>
        <textarea
          id="seed-input"
          rows={3}
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
          disabled={isLoading}
          placeholder="Ex: As cores são importantes. Quero um garoto ferreiro que descobre uma armadura viva em um império de vidro e precisa desafiar o próprio irmão."
          className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-4 py-3 text-sm leading-relaxed text-[#F4F1EA] placeholder:text-[#9C9A93]/60 focus:border-[#D4A14B] focus:outline-none disabled:opacity-60"
        />

        {/* Quick examples */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="text-[#9C9A93]">Exemplos rápidos:</span>
          {SEED_SUGGESTIONS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setSeed(item.seed);
                setTom(item.tom);
                setFocoComercial(item.foco);
                setRitmoTikTok(item.ritmo);
              }}
              className="text-[#D4A14B] hover:underline cursor-pointer disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Direction Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-white/10 pt-5">
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#9C9A93]">Tom da franquia</span>
          <div className="flex flex-wrap gap-1.5">
            {TONE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isLoading}
                onClick={() => setTom(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tom === opt.id
                    ? 'bg-[#D4A14B] text-[#0E0E10]'
                    : 'bg-[#0E0E10] text-[#9C9A93] border border-white/10 hover:text-[#F4F1EA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#9C9A93]">Foco comercial</span>
          <div className="flex flex-wrap gap-1.5">
            {FOCUS_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isLoading}
                onClick={() => setFocoComercial(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  focoComercial === opt.id
                    ? 'bg-[#D4A14B] text-[#0E0E10]'
                    : 'bg-[#0E0E10] text-[#9C9A93] border border-white/10 hover:text-[#F4F1EA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#9C9A93]">Ritmo no TikTok</span>
          <div className="flex flex-wrap gap-1.5">
            {RHYTHM_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isLoading}
                onClick={() => setRitmoTikTok(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  ritmoTikTok === opt.id
                    ? 'bg-[#D4A14B] text-[#0E0E10]'
                    : 'bg-[#0E0E10] text-[#9C9A93] border border-white/10 hover:text-[#F4F1EA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-[#E07A6B]/40 bg-[#E07A6B]/10 px-4 py-3 text-sm text-[#F4CFC9]"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10 pt-5">
        <p className="text-xs text-[#9C9A93]">
          Gera 8 módulos completos em português com pontos cegos mapeados e prompts prontos para
          copiar.
        </p>
        <button
          type="submit"
          disabled={isLoading || seed.trim().length < 5}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Construindo bíblia...
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" />
              Expandir em Bíblia Completa
            </>
          )}
        </button>
      </div>
    </form>
  );
}
