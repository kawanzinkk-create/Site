import { useRef, useState } from 'react';
import { ArrowUpRight, Copy, Download, FileJson, Search, Trash2, Upload } from 'lucide-react';
import type { FranchiseBible } from '../types';
import { bibleToMarkdown, downloadMarkdownFile } from '../utils/exportMarkdown';
import { downloadFranchiseJson, parseAndValidateFranchiseImport } from '../utils/exportPortability';
import { ensureStudioState } from '../utils/studioVersioning';
import { GovernanceBadge } from './GovernanceBadge';

interface ProjectsViewProps {
  projects: FranchiseBible[];
  activeId: string;
  onSelectProject: (bible: FranchiseBible) => void;
  onDuplicateProject: (bible: FranchiseBible) => void;
  onDeleteProject: (id: string) => void;
  onImportProject: (bible: FranchiseBible) => void;
  onNewFranchise: () => void;
}

const TONE_MAP: Record<string, string> = {
  'fantasia-epica': 'Fantasia Épica',
  'misterio-escola': 'Mistério & Escola',
  'heroismo-tecnologico': 'Heroísmo Tecnológico',
  'drama-sombrio': 'Drama Sombrio',
};

export function ProjectsView({
  projects,
  activeId,
  onSelectProject,
  onDuplicateProject,
  onDeleteProject,
  onImportProject,
  onNewFranchise,
}: ProjectsViewProps) {
  const [query, setQuery] = useState('');
  const [importNotice, setImportNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = projects.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.tituloDaFranquia.toLowerCase().includes(q) ||
      p.sementeOriginal.toLowerCase().includes(q) ||
      p.logline.toLowerCase().includes(q)
    );
  });

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  const handleExport = (bible: FranchiseBible) => {
    const slug = bible.tituloDaFranquia
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    downloadMarkdownFile(`${slug}-biblia-canone.md`, bibleToMarkdown(bible));
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseAndValidateFranchiseImport(String(reader.result || ''));
      if (!result.ok || !result.bible) {
        setImportNotice({ ok: false, msg: result.error || 'Falha ao importar JSON.' });
        return;
      }
      onImportProject(result.bible);
      setImportNotice({
        ok: true,
        msg:
          result.warnings.length > 0
            ? `Importado "${result.bible.tituloDaFranquia}" com avisos: ${result.warnings.join(' ')}`
            : `Backup "${result.bible.tituloDaFranquia}" reimportado com estrutura e relações preservadas.`,
      });
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
            Biblioteca de Franquias
          </h1>
          <p className="text-sm text-[#9C9A93]">
            Todas as bíblias ficam salvas neste navegador. Exporte em Markdown para leitura ou em
            JSON completo (memória, versões, travas e referências) para backup e reimportação.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2 text-sm font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            Reimportar .json
          </button>
          <button
            type="button"
            onClick={onNewFranchise}
            className="min-h-[44px] rounded-md bg-[#D4A14B] px-4 py-2 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] cursor-pointer whitespace-nowrap shrink-0"
          >
            Nova Franquia
          </button>
        </div>
      </div>

      {importNotice && (
        <div
          className={`rounded-md border px-4 py-3 text-xs ${
            importNotice.ok
              ? 'border-[#7DB88E]/40 bg-[#142018] text-[#D8F0DF]'
              : 'border-[#E07A6B]/40 bg-[#261614] text-[#F4CFC9]'
          }`}
        >
          {importNotice.msg}
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9C9A93]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por título, semente ou premissa"
          className="w-full rounded-md border border-white/15 bg-[#161619] py-2.5 pl-10 pr-4 text-sm text-[#F4F1EA] placeholder:text-[#9C9A93]/70 focus:border-[#D4A14B] focus:outline-none"
        />
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-white/10 bg-[#161619] p-12 text-center space-y-3">
          <p className="font-display text-xl text-[#F4F1EA]">Nenhuma franquia encontrada</p>
          <p className="text-sm text-[#9C9A93]">
            Tente outro termo ou crie uma nova bíblia a partir de uma ideia curta.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((project) => {
            const isActive = project.id === activeId;
            const ipGov = ensureStudioState(project).governanca?.records.find(
              (r) => r.targetType === 'franquia_ip'
            );
            return (
              <article
                key={project.id}
                className={`flex flex-col rounded-lg border bg-[#161619] p-6 space-y-5 transition-colors ${
                  isActive ? 'border-[#D4A14B]/60' : 'border-white/10 hover:border-white/25'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9C9A93]">
                    <span>{TONE_MAP[project.tom] || 'Franquia'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{project.episodios.length} episódios</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDate(project.atualizadoEm)}</span>
                    {ipGov && (
                      <GovernanceBadge
                        state={ipGov.state}
                        version={ipGov.version}
                        needsReview={ipGov.needsReview}
                        compact
                      />
                    )}
                    {isActive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#D4A14B]">Aberta agora</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                    {project.tituloDaFranquia}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#9C9A93] line-clamp-3">
                    {project.logline}
                  </p>
                </div>

                {/* Color Palette Strip Preview */}
                <div className="flex h-2.5 w-full overflow-hidden rounded-sm border border-white/10">
                  {project.cores.paleta.map((swatch, idx) => (
                    <div
                      key={`${swatch.hex}-${idx}`}
                      style={{ backgroundColor: swatch.hex }}
                      className="flex-1"
                      title={`${swatch.nome} (${swatch.hex})`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4 mt-auto">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D4A14B] hover:text-[#E1B262] cursor-pointer whitespace-nowrap"
                  >
                    Abrir bíblia
                    <ArrowUpRight className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => downloadFranchiseJson(project)}
                      aria-label={`Exportar backup JSON de ${project.tituloDaFranquia}`}
                      title="Exportar backup completo (.json)"
                      className="rounded-md p-2 text-[#9C9A93] transition-colors hover:bg-white/5 hover:text-[#D4A14B] cursor-pointer"
                    >
                      <FileJson className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport(project)}
                      aria-label={`Exportar Markdown de ${project.tituloDaFranquia}`}
                      title="Exportar Markdown (.md)"
                      className="rounded-md p-2 text-[#9C9A93] transition-colors hover:bg-white/5 hover:text-[#F4F1EA] cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(project)}
                      aria-label={`Duplicar ${project.tituloDaFranquia}`}
                      className="rounded-md p-2 text-[#9C9A93] transition-colors hover:bg-white/5 hover:text-[#F4F1EA] cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(project.id)}
                        aria-label={`Excluir ${project.tituloDaFranquia}`}
                        className="rounded-md p-2 text-[#9C9A93] transition-colors hover:bg-white/5 hover:text-[#E07A6B] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
