import { useCallback, useEffect, useRef, useState } from 'react';
import { Header, type AppView, type CloudSaveStatus } from './components/Header';
import { SeedComposer } from './components/SeedComposer';
import { BibleWorkspace } from './components/BibleWorkspace';
import { MethodView } from './components/MethodView';
import { ProjectsView } from './components/ProjectsView';
import { PromptsView } from './components/PromptsView';
import { IntelligenceHubView } from './components/IntelligenceHubView';
import { HomeView } from './components/HomeView';
import { SettingsDrawer } from './components/SettingsDrawer';
import { AgentsWhatsAppLiveRoom } from './components/AgentsWhatsAppLiveRoom';
import { EXAMPLE_BIBLE } from './data/exampleBible';
import { ULTIMA_TELA_BIBLE } from './data/ultimaTelaBible';
import {
  auth,
  authFetch,
  logOut,
  onAuthStateChanged,
  optionalAuthFetch,
  signInWithGoogle,
  type User,
} from './lib/firebase';
import { migrateAndHydrateProjects } from './utils/projectHydration';
import type { CommercialFocus, FranchiseBible, PillarKey, TikTokRhythm, TonePreset } from './types';

const STORAGE_KEY = 'canone_franquias_v6';

function extractErrorMsg(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const err = (data as { error?: unknown }).error;
  if (typeof err === 'string' && err.trim()) return err;
  if (err && typeof err === 'object' && typeof (err as { message?: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return fallback;
}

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
    const { projects } = migrateAndHydrateProjects(parsed, defaults);
    return projects;
  } catch {
    return defaults;
  }
}

export default function App() {
  const [projects, setProjects] = useState<FranchiseBible[]>(() => loadSavedProjects());
  const [activeId, setActiveId] = useState<string>(ULTIMA_TELA_BIBLE.id);
  const [activeView, setActiveView] = useState<AppView>('inicio');
  const [requestedTab, setRequestedTab] = useState<PillarKey | null>(null);
  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Firebase Auth & Cloud Sync State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<CloudSaveStatus>('local_draft');
  const [cloudVersions, setCloudVersions] = useState<Record<string, number>>({});
  const [conflictInfo, setConflictInfo] = useState<{
    projectId: string;
    serverVersion: number;
    message: string;
  } | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const cloudSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeBible = projects.find((p) => p.id === activeId) || projects[0] || EXAMPLE_BIBLE;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore browser quota errors gracefully
    }
  }, [projects]);

  const loadCloudProjects = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      setSaveStatus('saving');
      setSyncError(null);
      await authFetch('/api/v1/auth/me');
      const res = await authFetch('/api/v1/projects');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(extractErrorMsg(data, 'Falha ao carregar projetos salvos na nuvem.'));
      }

      const cloudRows = Array.isArray(data.projects)
        ? (data.projects as Array<{ id: string; version: number; bible: FranchiseBible }>)
        : [];

      const versionsMap: Record<string, number> = {};
      cloudRows.forEach((row) => {
        versionsMap[row.id] = row.version;
      });
      setCloudVersions((prev) => ({ ...prev, ...versionsMap }));

      if (cloudRows.length > 0) {
        setProjects((prevLocal) => {
          const localById = new Map(prevLocal.map((p) => [p.id, p]));
          const merged = [...prevLocal];

          for (const row of cloudRows) {
            const local = localById.get(row.id);
            if (!local) {
              merged.push(row.bible);
              continue;
            }
            const cloudTime = Date.parse(row.bible.atualizadoEm || '') || 0;
            const localTime = Date.parse(local.atualizadoEm || '') || 0;
            if (cloudTime >= localTime) {
              const idx = merged.findIndex((m) => m.id === row.id);
              if (idx >= 0) merged[idx] = row.bible;
            }
          }
          return merged;
        });
      }

      setSaveStatus('saved_cloud');
    } catch (err) {
      setSaveStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Erro ao sincronizar conta.');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadCloudProjects();
      } else {
        setSaveStatus('local_draft');
        setConflictInfo(null);
      }
    });
    return () => unsub();
  }, [loadCloudProjects]);

  const syncProjectToCloud = useCallback(
    async (bibleToSave: FranchiseBible, opts?: { forceOverwrite?: boolean; motivo?: string }) => {
      if (!auth.currentUser) {
        setSaveStatus('local_draft');
        return { ok: false, reason: 'unauthenticated' as const };
      }

      setSaveStatus('saving');
      setSyncError(null);
      const expectedVersion = opts?.forceOverwrite ? undefined : cloudVersions[bibleToSave.id];

      try {
        const res = await authFetch(`/api/v1/projects/${encodeURIComponent(bibleToSave.id)}`, {
          method: 'PUT',
          body: JSON.stringify({
            bible: bibleToSave,
            ...(typeof expectedVersion === 'number' ? { expectedVersion } : {}),
            motivo: opts?.motivo || 'Salvamento automático do estúdio',
          }),
        });
        const data = await res.json();

        if (res.status === 409) {
          const serverVersion = Number(data?.error?.details?.serverVersion || 0);
          setSaveStatus('conflict');
          setConflictInfo({
            projectId: bibleToSave.id,
            serverVersion,
            message: extractErrorMsg(
              data,
              'Existe uma revisão mais recente salva na nuvem para este projeto.'
            ),
          });
          return { ok: false, reason: 'conflict' as const };
        }

        if (!res.ok) {
          throw new Error(extractErrorMsg(data, 'Falha ao salvar projeto na nuvem.'));
        }

        const savedRow = data.project as { id: string; version: number; bible: FranchiseBible };
        setCloudVersions((prev) => ({ ...prev, [savedRow.id]: savedRow.version }));
        setConflictInfo(null);
        setSaveStatus('saved_cloud');
        return { ok: true, project: savedRow };
      } catch (err) {
        setSaveStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Erro ao salvar na nuvem.');
        return { ok: false, reason: 'error' as const };
      }
    },
    [cloudVersions]
  );

  const scheduleCloudSave = useCallback(
    (bibleToSave: FranchiseBible, motivo?: string) => {
      if (!auth.currentUser) {
        setSaveStatus('local_draft');
        return;
      }
      if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
      setSaveStatus('saving');
      cloudSyncTimerRef.current = setTimeout(() => {
        void syncProjectToCloud(bibleToSave, { motivo });
      }, 850);
    },
    [syncProjectToCloud]
  );

  const handleSignIn = async () => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Não foi possível concluir o login Google.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await logOut();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSyncLocks = async (
    projectId: string,
    lockedPillars: string[]
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!auth.currentUser) {
      return { ok: true };
    }

    try {
      let res = await authFetch(`/api/v1/projects/${encodeURIComponent(projectId)}/locks`, {
        method: 'PUT',
        body: JSON.stringify({
          lockedPillars,
          motivo: 'Alteração explícita de travas pelo criador',
        }),
      });

      if (res.status === 404) {
        const targetBible = projects.find((p) => p.id === projectId);
        if (targetBible) {
          const synced = await syncProjectToCloud(targetBible, {
            forceOverwrite: true,
            motivo: 'Registro inicial antes de aplicar trava no servidor',
          });
          if (synced.ok) {
            res = await authFetch(`/api/v1/projects/${encodeURIComponent(projectId)}/locks`, {
              method: 'PUT',
              body: JSON.stringify({
                lockedPillars,
                motivo: 'Aplicação inicial de trava no servidor',
              }),
            });
          }
        }
      }

      const data = await res.json();
      if (!res.ok) {
        const msg = extractErrorMsg(data, 'Falha ao gravar travas no servidor.');
        setSyncError(msg);
        return { ok: false, error: msg };
      }

      if (typeof data.version === 'number') {
        setCloudVersions((prev) => ({ ...prev, [projectId]: data.version }));
      }
      setSaveStatus('saved_cloud');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao atualizar travas no servidor.';
      setSyncError(msg);
      return { ok: false, error: msg };
    }
  };

  const handleGenerateBible = async (params: {
    seed: string;
    tom: TonePreset;
    focoComercial: CommercialFocus;
    ritmoTikTok: TikTokRhythm;
  }) => {
    setIsGenerating(true);
    setGenerateError(null);

    try {
      const response = await optionalAuthFetch('/api/generate-bible', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(extractErrorMsg(data, 'Erro ao gerar a bíblia da franquia.'));
      }

      const newBible = data.bible as FranchiseBible;
      setProjects((prev) => [newBible, ...prev]);
      setActiveId(newBible.id);
      setActiveView('estudio');
      setComposerOpen(false);
      scheduleCloudSave(newBible, 'Nova franquia gerada');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Erro inesperado ao consultar a IA.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateBible = (
    updated: FranchiseBible,
    opts?: { skipCloudSave?: boolean; serverVersion?: number }
  ) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (typeof opts?.serverVersion === 'number') {
      setCloudVersions((prev) => ({ ...prev, [updated.id]: opts.serverVersion! }));
      setConflictInfo((prev) => (prev?.projectId === updated.id ? null : prev));
      setSaveStatus('saved_cloud');
      setSyncError(null);
    }
    if (!opts?.skipCloudSave) {
      scheduleCloudSave(updated, 'Edição no estúdio');
    }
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
    scheduleCloudSave(copy, 'Cópia criada');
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
    scheduleCloudSave(safeProject, 'Importação JSON');
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length === 0) return [EXAMPLE_BIBLE];
      if (activeId === id) setActiveId(next[0].id);
      return next;
    });
    if (auth.currentUser) {
      void authFetch(`/api/v1/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {
        // Ignore if project was never saved in cloud
      });
    }
  };

  const openNewComposer = () => {
    setGenerateError(null);
    setComposerOpen(true);
    setActiveView('estudio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProjectTarget = (
    projectId: string,
    tab?: PillarKey,
    targetView: AppView = 'estudio'
  ) => {
    setActiveId(projectId);
    setRequestedTab(tab ?? null);
    setActiveView(targetView);
    setComposerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#F4F1EA] flex flex-col overflow-x-hidden">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          setComposerOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNewFranchise={openNewComposer}
        onOpenSettings={() => setSettingsOpen(true)}
        user={user}
        authReady={authReady}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        saveStatus={saveStatus}
        onManualSync={() => void syncProjectToCloud(activeBible, { motivo: 'Sincronização manual' })}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        authReady={authReady}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        saveStatus={saveStatus}
        activeBible={activeBible}
        projectsCount={projects.length}
        cloudVersion={cloudVersions[activeBible.id]}
        onManualSync={() => void syncProjectToCloud(activeBible, { motivo: 'Sincronização manual' })}
        onNavigate={(view) => {
          setActiveView(view);
          setComposerOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenWorkspaceTab={(projectId, tab) => openProjectTarget(projectId, tab, 'estudio')}
      />

      {/* Cloud conflict or sync alert banner */}
      {conflictInfo && (
        <div className="border-b border-[#E07A6B]/40 bg-[#261614] px-4 sm:px-6 py-3 text-xs text-[#F4CFC9]">
          <div className="mx-auto max-w-7xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p>
              <strong>Conflito de versão:</strong> {conflictInfo.message}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setConflictInfo(null);
                  void loadCloudProjects();
                }}
                className="min-h-[40px] rounded border border-white/25 px-3 py-1.5 font-medium text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer"
              >
                Recarregar versão da nuvem
              </button>
              <button
                type="button"
                onClick={() =>
                  void syncProjectToCloud(activeBible, {
                    forceOverwrite: true,
                    motivo: 'Sobrescrita consciente após conflito',
                  })
                }
                className="min-h-[40px] rounded bg-[#D4A14B] px-3 py-1.5 font-semibold text-[#0E0E10] cursor-pointer"
              >
                Manter minha versão local
              </button>
            </div>
          </div>
        </div>
      )}

      {syncError && !conflictInfo && (
        <div className="border-b border-[#E07A6B]/30 bg-[#1D1211] px-4 sm:px-6 py-2.5 text-xs text-[#F4CFC9]">
          <div className="mx-auto max-w-7xl flex items-center justify-between gap-3">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="underline hover:text-[#F4F1EA] cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'inicio' && (
          <HomeView
            projects={projects}
            activeId={activeBible.id}
            onNavigate={(view) => {
              setActiveView(view);
              setComposerOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenProject={(projectId, tab, view) =>
              openProjectTarget(projectId, tab, view ?? 'estudio')
            }
            onNewFranchise={openNewComposer}
          />
        )}

        {activeView === 'estudio' && (
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10 space-y-8 sm:space-y-10">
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
              onSyncLocks={handleSyncLocks}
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

        {activeView === 'agentes_chat' && (
          <AgentsWhatsAppLiveRoom
            bible={activeBible}
            onUpdateBible={handleUpdateBible}
          />
        )}
      </main>

      <footer className="border-t border-white/10 py-6 mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9C9A93]">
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
