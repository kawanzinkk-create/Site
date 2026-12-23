import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  CloudOff,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { User } from '../lib/firebase';

export type AppView = 'inicio' | 'estudio' | 'inteligencia' | 'projetos' | 'prompts' | 'metodo' | 'agentes_chat';
export type CloudSaveStatus = 'local_draft' | 'saving' | 'saved_cloud' | 'conflict' | 'error';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewFranchise: () => void;
  onOpenSettings: () => void;
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  saveStatus: CloudSaveStatus;
  onManualSync?: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'inicio', label: 'Início' },
  { id: 'estudio', label: 'Estúdio' },
  { id: 'inteligencia', label: 'Inteligência' },
  { id: 'projetos', label: 'Projetos' },
  { id: 'prompts', label: 'Prompts' },
  { id: 'metodo', label: 'Método' },
  { id: 'agentes_chat', label: 'Chat & Agentes (WhatsApp)' },
];

const SAVE_STATUS_META: Record<
  CloudSaveStatus,
  { label: string; colorClass: string; Icon: typeof Cloud }
> = {
  local_draft: { label: 'Local', colorClass: 'text-[#9C9A93]', Icon: CloudOff },
  saving: { label: 'Salvando…', colorClass: 'text-[#D4A14B]', Icon: Loader2 },
  saved_cloud: { label: 'Nuvem', colorClass: 'text-[#7DB88E]', Icon: Cloud },
  conflict: { label: 'Conflito', colorClass: 'text-[#E07A6B]', Icon: AlertTriangle },
  error: { label: 'Erro', colorClass: 'text-[#E07A6B]', Icon: AlertTriangle },
};

export function Header({
  activeView,
  onNavigate,
  onNewFranchise,
  onOpenSettings,
  user,
  authReady,
  authBusy,
  onSignIn,
  onSignOut,
  saveStatus,
  onManualSync,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const statusInfo = SAVE_STATUS_META[saveStatus];
  const StatusIcon = statusInfo.Icon;

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleSelectNav = (view: AppView) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0E0E10]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[58px] lg:h-[64px] max-w-7xl items-center justify-between gap-2 sm:gap-5 px-3 sm:px-6">
          {/* Left: mobile menu toggle + wordmark */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu de navegação"
              aria-expanded={mobileMenuOpen}
              className="inline-flex lg:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#D8D4CB] hover:bg-white/5 hover:text-[#F4F1EA] cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => handleSelectNav('inicio')}
              className="inline-flex min-h-[44px] items-center gap-2 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="text-[#D4A14B]" aria-hidden="true">◆</span>
              <span>Cânone</span>
            </button>
          </div>

          {/* Center: Desktop single-line navigation */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#F4F1EA] after:absolute after:inset-x-0 after:-bottom-[13px] after:h-[2px] after:bg-[#D4A14B]'
                      : 'text-[#9C9A93] hover:text-[#F4F1EA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Sync status, Settings, Auth, Primary CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={user ? onManualSync : onOpenSettings}
              disabled={saveStatus === 'saving'}
              title={
                user
                  ? 'Sincronizar projeto ativo com a nuvem'
                  : 'Armazenamento local — abrir configurações de conta'
              }
              className={`hidden xl:inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/10 bg-[#161619] px-2.5 text-[11px] font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:border-white/25 ${statusInfo.colorClass}`}
            >
              <StatusIcon className={`h-3.5 w-3.5 ${saveStatus === 'saving' ? 'animate-spin' : ''}`} />
              <span>{statusInfo.label}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Abrir configurações do ambiente"
              title="Configurações"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-white/10 bg-[#161619] text-[#D8D4CB] hover:border-[#D4A14B] hover:text-[#F4F1EA] transition-colors cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            {authReady && (
              user ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={authBusy}
                  title={`Conectado como ${user.email || 'usuário'} · Sair`}
                  className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-white/15 bg-[#161619] px-3 text-xs text-[#D8D4CB] hover:border-[#D4A14B] hover:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span className="max-w-[110px] truncate">{user.displayName || user.email}</span>
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authBusy}
                  className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-white/15 bg-[#161619] px-3 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {authBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogIn className="h-3.5 w-3.5" />
                  )}
                  <span>Entrar</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onNewFranchise}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[#D4A14B] px-3 sm:px-4 text-xs sm:text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span className="sm:hidden">Novo</span>
              <span className="hidden sm:inline">Novo projeto</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-over navigation drawer (keeps sticky top bar <= 58px on 360px+) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu principal"
        >
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-black/75 backdrop-blur-[2px] cursor-pointer"
          />

          <div className="relative z-10 flex h-full w-[min(300px,86vw)] flex-col border-r border-white/12 bg-[#161619] text-[#F4F1EA]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="inline-flex items-center gap-2 font-display text-xl font-semibold text-[#F4F1EA]">
                <span className="text-[#D4A14B]" aria-hidden="true">◆</span>
                Cânone
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#9C9A93] hover:bg-white/5 hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1" aria-label="Seções do ecossistema">
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex w-full min-h-[48px] items-center justify-between rounded-md px-3 text-left text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#D4A14B]/12 text-[#D4A14B]'
                        : 'text-[#D8D4CB] hover:bg-white/5 hover:text-[#F4F1EA]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#D4A14B]" aria-hidden="true" />}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-white/10 p-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenSettings();
                }}
                className="flex w-full min-h-[44px] items-center justify-between rounded-md border border-white/12 px-3 text-xs font-medium text-[#D8D4CB] hover:border-[#D4A14B] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  Configurações
                </span>
                <span className={`inline-flex items-center gap-1 font-mono text-[10px] ${statusInfo.colorClass}`}>
                  <StatusIcon className={`h-3 w-3 ${saveStatus === 'saving' ? 'animate-spin' : ''}`} />
                  {statusInfo.label}
                </span>
              </button>

              {authReady && (
                user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignOut();
                    }}
                    disabled={authBusy}
                    className="flex w-full min-h-[44px] items-center justify-between rounded-md border border-white/12 px-3 text-xs text-[#D8D4CB] hover:border-[#D4A14B] cursor-pointer"
                  >
                    <span className="truncate max-w-[190px]">{user.displayName || user.email}</span>
                    <LogOut className="h-4 w-4 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignIn();
                    }}
                    disabled={authBusy}
                    className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#D4A14B]/45 bg-[#D4A14B]/10 px-3 text-xs font-medium text-[#F4F1EA] cursor-pointer"
                  >
                    {authBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                    Entrar com Google
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
