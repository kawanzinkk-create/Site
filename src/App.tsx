import { useEffect, useState } from 'react';
import { Header, type AppView } from './components/Header';
import { SeedComposer } from './components/SeedComposer';
import { BibleWorkspace } from './components/BibleWorkspace';
import { MethodView } from './components/MethodView';
import { ProjectsView } from './components/ProjectsView';
import { PromptsView } from './components/PromptsView';
import { IntelligenceHubView } from './components/IntelligenceHubView';
import { EXAMPLE_BIBLE } from './data/exampleBible';
import { ULTIMA_TELA_BIBLE } from './data/ultimaTelaBible';
import type { CommercialFocus, FranchiseBible, PillarKey, TikTokRhythm, TonePreset } from './types';

const STORAGE_KEY = 'canone_franquias_v6';

function loadSavedProjects(): FranchiseBible[] {
  const defaults = [ULTIMA_TELA_BIBLE, EXAMPLE_BIBLE];
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('canone_franquias_v5') ||
      localStorage.getItem('canone_franquias_v4') ||
      localStorage.getItem('canone_franquias_v3') ||
      localStorage.getItem('canone_franquias_v2') ||
      localStorage.getItem('canone_franquias_v1');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as FranchiseBible[];
    if (!Array.isArray(parsed) || parsed.length === 0) return defaults;
    const hydrated = parsed.map((proj) => {
      if (proj.id !== ULTIMA_TELA_BIBLE.id) return proj;
      const savedScripts = new Map<number, FranchiseBible['episodios'][number]['roteiroDecupado']>();
      (proj.episodios || []).forEach((ep) => {
        if (ep.roteiroDecupado && ep.roteiroDecupado.length > 0) {
          savedScripts.set(ep.numero, ep.roteiroDecupado);
        }
      });
      return {
        ...proj,
        logline: ULTIMA_TELA_BIBLE.logline,
        diferencialAntiGenerico: ULTIMA_TELA_BIBLE.diferencialAntiGenerico,
        pontosCegosPreenchidos: ULTIMA_TELA_BIBLE.pontosCegosPreenchidos,
        mundo: ULTIMA_TELA_BIBLE.mundo,
        personagens: ULTIMA_TELA_BIBLE.personagens,
        trajes: ULTIMA_TELA_BIBLE.trajes,
        episodios: ULTIMA_TELA_BIBLE.episodios.map((ep) => ({
          ...ep,
          roteiroDecupado: savedScripts.get(ep.numero) ?? ep.roteiroDecupado,
        })),
        prompts: ULTIMA_TELA_BIBLE.prompts,
        cronica: ULTIMA_TELA_BIBLE.cronica,
        canonBloco1: ULTIMA_TELA_BIBLE.canonBloco1,
        canonBloco2: ULTIMA_TELA_BIBLE.canonBloco2,
        ultimaAuditoria: proj.ultimaAuditoria,
        studio: proj.studio,
      };
    });
    const hasUltimaTela = hydrated.some((p) => p.id === ULTIMA_TELA_BIBLE.id);
    return hasUltimaTela ? hydrated : [ULTIMA_TELA_BIBLE, ...hydrated];
  } catch {
    return defaults;
  }
}

export default function App() {
  const [projects, setProjects] = useState<FranchiseBible[]>(() => loadSavedProjects());
  const [activeId, setActiveId] = useState<string>(ULTIMA_TELA_BIBLE.id);
  const [activeView, setActiveView] = useState<AppView>('estudio');
  const [requestedTab, setRequestedTab] = useState<PillarKey | null>(null);
  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const activeBible = projects.find((p) => p.id === activeId) || projects[0] || EXAMPLE_BIBLE;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [projects]);

  const handleGenerateBible = async (params: {
    seed: string;
    tom: TonePreset;
    focoComercial: CommercialFocus;
    ritmoTikTok: TikTokRhythm;
  }) => {
    setIsGenerating(true);
    setGenerateError(null);

    try {
      const response = await fetch('/api/generate-bible', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao gerar a bíblia da franquia.');
      }

      const newBible = data.bible as FranchiseBible;
      setProjects((prev) => [newBible, ...prev]);
      setActiveId(newBible.id);
      setActiveView('estudio');
      setComposerOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Erro inesperado ao consultar a IA.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateBible = (updated: FranchiseBible) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDuplicateProject = (bible: FranchiseBible) => {
    const now = new Date().toISOString();
    const copy: FranchiseBible = {
      ...bible,
      id: `franquia-${Date.now()}`,
      tituloDaFranquia: `${bible.tituloDaFranquia} (Cópia)`,
      criadoEm: now,
      atualizadoEm: now,
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveId(copy.id);
  };

  const handleImportProject = (imported: FranchiseBible) => {
    const idExists = projects.some((p) => p.id === imported.id);
    const safeProject: FranchiseBible = idExists
      ? {
          ...imported,
          id: `${imported.id}-import-${Date.now()}`,
          tituloDaFranquia: `${imported.tituloDaFranquia} (Importada)`,
        }
      : imported;
    setProjects((prev) => [safeProject, ...prev]);
    setActiveId(safeProject.id);
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length === 0) return [EXAMPLE_BIBLE];
      if (activeId === id) setActiveId(next[0].id);
      return next;
    });
  };

  const openNewComposer = () => {
    setGenerateError(null);
    setComposerOpen(true);
    setActiveView('estudio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#F4F1EA] flex flex-col">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          setComposerOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNewFranchise={openNewComposer}
      />

      <main className="flex-1">
        {activeView === 'estudio' && (
          <div className="mx-auto max-w-7xl px-6 py-10 space-y-10">
            {composerOpen && (
              <SeedComposer
                onGenerate={handleGenerateBible}
                isLoading={isGenerating}
                error={generateError}
                showClose
                onClose={() => setComposerOpen(false)}
              />
            )}

            <BibleWorkspace
              bible={activeBible}
              onUpdateBible={handleUpdateBible}
              onOpenComposer={openNewComposer}
              requestedTab={requestedTab}
              onClearRequestedTab={() => setRequestedTab(null)}
            />
          </div>
        )}

        {activeView === 'inteligencia' && (
          <IntelligenceHubView
            bible={activeBible}
            onUpdateBible={handleUpdateBible}
            onOpenWorkspaceTab={(tab) => {
              setRequestedTab(tab as PillarKey);
              setActiveView('estudio');
              setComposerOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'metodo' && <MethodView onStartStudio={openNewComposer} />}

        {activeView === 'projetos' && (
          <ProjectsView
            projects={projects}
            activeId={activeBible.id}
            onSelectProject={(bible) => {
              setActiveId(bible.id);
              setActiveView('estudio');
              setComposerOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onImportProject={handleImportProject}
            onNewFranchise={openNewComposer}
          />
        )}

        {activeView === 'prompts' && (
          <PromptsView
            bible={activeBible}
            onGoToStudio={() => {
              setActiveView('estudio');
              setComposerOpen(false);
            }}
          />
        )}
      </main>

      <footer className="border-t border-white/10 py-6 mt-12">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9C9A93]">
          <p>Cânone · Estúdio de arquitetura narrativa e engenharia de prompts</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveView('metodo')}
              className="hover:text-[#F4F1EA] transition-colors cursor-pointer"
            >
              Guia das 7 Camadas
            </button>
            <button
              type="button"
              onClick={openNewComposer}
              className="hover:text-[#F4F1EA] transition-colors cursor-pointer"
            >
              Nova Franquia
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
