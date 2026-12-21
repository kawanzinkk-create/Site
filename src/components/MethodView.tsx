import { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { BEFORE_AFTER_COMPARISON, HERO_STUDIO_IMAGE, METHOD_LAYERS } from '../data/exampleBible';

interface MethodViewProps {
  onStartStudio: () => void;
}

export function MethodView({ onStartStudio }: MethodViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 space-y-16">
      {/* Opening Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-sm text-[#D4A14B] tracking-wide">
            Por que a IA entrega roteiros genéricos
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.08] text-[#F4F1EA]">
            Uma palavra solta sequestra toda a inteligência do modelo.
          </h1>
          <p className="text-base leading-relaxed text-[#9C9A93] max-w-xl">
            Quando você escreve apenas que "as cores são importantes", o modelo interpreta essa
            frase como 80% do objetivo e ignora custo de poder, ferida emocional, silhueta
            vendável, ritmo de TikTok e direção de lente. O resultado parece raso não por falta de
            criatividade sua, mas por falta de uma arquitetura que distribua o mesmo peso para
            todas as camadas de uma obra-prima.
          </p>
          <div>
            <button
              type="button"
              onClick={onStartStudio}
              className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] cursor-pointer whitespace-nowrap"
            >
              Testar no Estúdio
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-lg border border-white/10 bg-[#161619]">
          <img
            src={HERO_STUDIO_IMAGE}
            alt="Mesa de direção com amostras de cores em carmesim, latão e azul-cobalto, compasso e esboços de figurino"
            referrerPolicy="no-referrer"
            className="h-full min-h-[280px] w-full object-cover"
          />
        </div>
      </section>

      {/* Before vs After Comparator */}
      <section className="space-y-8 border-t border-white/10 pt-14">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
            Antes e depois na prática
          </h2>
          <p className="text-sm leading-relaxed text-[#9C9A93]">
            Compare um pedido comum que deixa 5.000 decisões implícitas com o mesmo pensamento
            travado nas 7 camadas do Cânone.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Amateur side */}
          <div className="flex flex-col rounded-lg border border-white/10 bg-[#161619] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs text-[#9C9A93]">Sem estrutura</p>
                <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                  Prompt Amador
                </h3>
              </div>
              <span className="text-xs font-mono text-[#E07A6B]">Hiper-focado</span>
            </div>

            <blockquote className="text-sm leading-relaxed text-[#D8D4CB] italic">
              "{BEFORE_AFTER_COMPARISON.amateurPrompt}"
            </blockquote>

            <div className="space-y-3 pt-2 mt-auto">
              <p className="text-xs font-medium text-[#9C9A93]">O que costuma dar errado</p>
              <ul className="space-y-2.5 text-sm leading-relaxed text-[#9C9A93]">
                {BEFORE_AFTER_COMPARISON.amateurFailures.map((fail) => (
                  <li key={fail} className="border-t border-white/5 pt-2.5">
                    {fail}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Architect side */}
          <div className="flex flex-col rounded-lg border border-[#D4A14B]/40 bg-[#161619] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs text-[#D4A14B]">Estrutura travada</p>
                <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                  Arquitetura Cânone (7 Camadas)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(BEFORE_AFTER_COMPARISON.architectPrompt, 'after')}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedKey === 'after' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar modelo
                  </>
                )}
              </button>
            </div>

            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#EAE6DC] bg-[#0E0E10] rounded-md border border-white/10 p-4">
              {BEFORE_AFTER_COMPARISON.architectPrompt}
            </pre>

            <div className="space-y-3 pt-2 mt-auto">
              <p className="text-xs font-medium text-[#D4A14B]">Por que o resultado salta de nível</p>
              <ul className="space-y-2.5 text-sm leading-relaxed text-[#D8D4CB]">
                {BEFORE_AFTER_COMPARISON.architectWins.map((win) => (
                  <li key={win} className="border-t border-white/5 pt-2.5">
                    {win}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* The 7 Layers Editorial List */}
      <section className="space-y-8 border-t border-white/10 pt-14">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
            As 7 camadas que o Cânone preenche por você
          </h2>
          <p className="text-sm leading-relaxed text-[#9C9A93]">
            Você só precisa trazer uma ideia curta. O servidor lê sua intenção e injeta
            automaticamente todas estas camadas em equilíbrio antes de devolver a bíblia e os
            prompts finais.
          </p>
        </div>

        <div className="divide-y divide-white/10 border-y border-white/10">
          {METHOD_LAYERS.map((layer) => (
            <div
              key={layer.numero}
              className="grid grid-cols-1 md:grid-cols-12 gap-6 py-6 items-start"
            >
              <div className="md:col-span-3 flex items-baseline gap-3">
                <span className="font-mono text-xs tabular-nums text-[#D4A14B]">{layer.numero}</span>
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">{layer.nome}</h3>
              </div>
              <div className="md:col-span-3 text-sm leading-relaxed text-[#F4F1EA]">
                {layer.perguntaQueResponde}
              </div>
              <div className="md:col-span-3 text-sm leading-relaxed text-[#9C9A93]">
                {layer.seVoceEsquecer}
              </div>
              <div className="md:col-span-3 text-sm leading-relaxed text-[#D8D4CB]">
                {layer.exemploPratico}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
