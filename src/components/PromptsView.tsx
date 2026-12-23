import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { FranchiseBible } from '../types';
import { bibleToMarkdown, downloadMarkdownFile } from '../utils/exportMarkdown';
import { badgeToneClasses, computePromptsBadge } from '../utils/statusBadges';

interface PromptsViewProps {
  bible: FranchiseBible;
  onGoToStudio: () => void;
}

export function PromptsView({ bible, onGoToStudio }: PromptsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(bible.prompts[0]?.id || 'roteiro');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activePrompt = bible.prompts.find((p) => p.id === selectedId) || bible.prompts[0];

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCopyAll = () => {
    const bundle = bible.prompts
      .map((p) => `=== ${p.titulo.toUpperCase()} (${p.ferramentaIdeal}) ===\n${p.promptCompleto}`)
      .join('\n\n');
    handleCopy(bundle, 'all');
  };

  const handleDownloadAll = () => {
    const slug = bible.tituloDaFranquia
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    downloadMarkdownFile(`${slug}-biblia-canone.md`, bibleToMarkdown(bible));
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-[#9C9A93]">
            <span>Franquia ativa</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onGoToStudio}
              className="text-[#D4A14B] hover:underline cursor-pointer"
            >
              {bible.tituloDaFranquia}
            </button>
            {(() => {
              const badge = computePromptsBadge(bible);
              return (
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-mono ${badgeToneClasses(badge.tone)}`}
                >
                  {badge.label}
                </span>
              );
            })()}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
            Prompts Mestres Anti-Genéricos
          </h1>
          <p className="text-sm leading-relaxed text-[#9C9A93]">
            Cada prompt já carrega as 7 camadas travadas — regras do mundo, paleta HEX, materiais
            do traje, lentes e lista de proibições — prontos para colar em ferramentas de texto,
            imagem ou vídeo.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-2 rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-[#F4F1EA] transition-colors hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedId === 'all' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiedId === 'all' ? 'Todos copiados' : 'Copiar pacote'}
          </button>
          <button
            type="button"
            onClick={handleDownloadAll}
            className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            Exportar .md
          </button>
        </div>
      </div>

      {/* Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#161619] p-1 border border-white/10">
        {bible.prompts.map((item) => {
          const isSelected = activePrompt?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-[#D4A14B] text-[#0E0E10]'
                  : 'text-[#9C9A93] hover:text-[#F4F1EA]'
              }`}
            >
              {item.titulo}
            </button>
          );
        })}
      </div>

      {/* Active Prompt Detail */}
      {activePrompt && (
        <div className="rounded-lg border border-white/10 bg-[#161619] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-[#9C9A93]">
                <span>Ferramenta recomendada</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#D4A14B]">{activePrompt.ferramentaIdeal}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                {activePrompt.titulo}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(activePrompt.promptCompleto, activePrompt.id)}
              className="inline-flex items-center gap-2 rounded-md bg-[#F4F1EA] px-4 py-2 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedId === activePrompt.id ? (
                <>
                  <Check className="h-4 w-4" />
                  Prompt copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copiar prompt
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#9C9A93]">Objetivo</p>
              <p className="leading-relaxed text-[#F4F1EA]">{activePrompt.objetivo}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#9C9A93]">Vícios bloqueados</p>
              <p className="leading-relaxed text-[#D8D4CB]">{activePrompt.errosBloqueados}</p>
            </div>
          </div>

          <pre className="whitespace-pre-wrap font-mono text-xs sm:text-[13px] leading-relaxed text-[#F4F1EA] bg-[#0E0E10] rounded-md border border-white/10 p-5 overflow-x-auto">
            {activePrompt.promptCompleto}
          </pre>
        </div>
      )}
    </div>
  );
}
