import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  CloudOff,
  Download,
  FileJson,
  FileText,
  FolderKanban,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Shield,
  X,
} from 'lucide-react';
import type { User } from '../lib/firebase';
import type { FranchiseBible, PillarKey } from '../types';
import { bibleToMarkdown, downloadMarkdownFile } from '../utils/exportMarkdown';
import { downloadFranchiseJson } from '../utils/exportPortability';
import { ensureStudioState } from '../utils/studioVersioning';
import type { AppView, CloudSaveStatus } from './Header';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  saveStatus: CloudSaveStatus;
  activeBible: FranchiseBible;
  projectsCount: number;
  cloudVersion?: number;
  onManualSync: () => void;
  onNavigate: (view: AppView) => void;
  onOpenWorkspaceTab: (projectId: string, tab: PillarKey) => void;
}

const SAVE_LABELS: Record<
  CloudSaveStatus,
  { label: string; detail: string; textClass: string; Icon: typeof Cloud }
> = {
  local_draft: {
    label: 'Rascunho local',
    detail: 'Alterações gravadas apenas neste navegador até conectar sua conta Google.',
    textClass: 'text-[#D8D4CB]',
    Icon: CloudOff,
  },
  saving: {
    label: 'Salvando...',
    detail: 'Enviando revisão atual para o armazenamento em nuvem.',
    textClass: 'text-[#D4A14B]',
    Icon: Loader2,
  },
  saved_cloud: {
    label: 'Salvo na nuvem',
    detail: 'Projeto sincronizado com sua conta autenticada.',
    textClass: 'text-[#7DB88E]',
    Icon: Cloud,
  },
  conflict: {
    label: 'Conflito de revisão (409)',
    detail: 'Existe uma versão mais recente no servidor. Resolva no banner superior antes de sobrescrever.',
    textClass: 'text-[#E07A6B]',
    Icon: AlertTriangle,
  },
  error: {
    label: 'Erro ao sincronizar',
    detail: 'Não foi possível concluir a última gravação em nuvem. Os dados locais foram preservados.',
    textClass: 'text-[#E07A6B]',
    Icon: AlertTriangle,
  },
};

export function SettingsDrawer({
  open,
  onClose,
  user,
  authReady,
  authBusy,
  onSignIn,
  onSignOut,
  saveStatus,
  activeBible,
  projectsCount,
  cloudVersion,
  onManualSync,
  onNavigate,
  onOpenWorkspaceTab,
}: SettingsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const [downloadingReport, setDownloadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  if (!open) return null;

  const statusMeta = SAVE_LABELS[saveStatus];
  const StatusIcon = statusMeta.Icon;
  const studio = ensureStudioState(activeBible);
  const locksCount = studio.travas?.length || 0;

  const handleExportMarkdown = () => {
    const slug = activeBible.tituloDaFranquia
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    downloadMarkdownFile(`${slug}-biblia-canone.md`, bibleToMarkdown(activeBible));
  };

  const handleDownloadFullReport = async () => {
    setDownloadingReport(true);
    setReportError(null);
    try {
      const response = await fetch('/download/RELATORIO_COMPLETO_SITE.md');
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || `Falha HTTP ${response.status} ao baixar o relatório.`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'RELATORIO_COMPLETO_SITE.md';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setReportError(
        error instanceof Error ? error.message : 'Não foi possível baixar o relatório completo.'
      );
    } finally {
      setDownloadingReport(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="canone-settings-title"
    >
      <button
        type="button"
        aria-label="Fechar configurações"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px] cursor-pointer"
      />

      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/12 bg-[#161619] text-[#F4F1EA]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="space-y-0.5">
            <h2 id="canone-settings-title" className="font-display text-xl font-semibold text-[#F4F1EA]">
              Configurações do ambiente
            </h2>
            <p className="text-xs text-[#9C9A93]">
              Conta, sincronização, governança e portabilidade reais.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#9C9A93] hover:bg-white/5 hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/10">
          {/* Conta e autenticação */}
          <section className="px-5 py-5 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#9C9A93]">
              Conta e autenticação
            </p>
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#F4F1EA]">
                {!authReady
                  ? 'Verificando sessão…'
                  : user
                    ? user.displayName || 'Conta conectada'
                    : 'Sessão local sem conta'}
              </p>
              <p className="text-xs text-[#9C9A93] break-all">
                {user
                  ? user.email || `UID: ${user.uid}`
                  : 'Entre com Google para sincronizar projetos e travas no servidor.'}
              </p>
            </div>
            {authReady && (
              user ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={authBusy}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#D8D4CB] hover:border-[#D4A14B] hover:text-[#F4F1EA] cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sair da conta
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authBusy}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] cursor-pointer disabled:opacity-50"
                >
                  {authBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                  Entrar com Google
                </button>
              )
            )}
          </section>

          {/* Sincronização em nuvem */}
          <section className="px-5 py-5 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#9C9A93]">
              Sincronização
            </p>
            <div className="space-y-1.5">
              <div className={`inline-flex items-center gap-2 text-sm font-medium ${statusMeta.textClass}`}>
                <StatusIcon className={`h-4 w-4 ${saveStatus === 'saving' ? 'animate-spin' : ''}`} />
                <span>{statusMeta.label}</span>
              </div>
              <p className="text-xs leading-relaxed text-[#9C9A93]">{statusMeta.detail}</p>
              <dl className="pt-2 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#9C9A93]">Projeto ativo</dt>
                  <dd className="text-[#F4F1EA] font-medium truncate max-w-[200px]">
                    {activeBible.tituloDaFranquia}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#9C9A93]">Identificador</dt>
                  <dd className="font-mono text-[11px] text-[#D8D4CB] truncate max-w-[200px]">
                    {activeBible.id}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#9C9A93]">Revisão na nuvem</dt>
                  <dd className="font-mono tabular-nums text-[#D8D4CB]">
                    {typeof cloudVersion === 'number' && cloudVersion > 0
                      ? `v${cloudVersion}`
                      : 'Não sincronizado'}
                  </dd>
                </div>
              </dl>
            </div>
            <button
              type="button"
              onClick={onManualSync}
              disabled={!user || saveStatus === 'saving'}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`h-4 w-4 ${saveStatus === 'saving' ? 'animate-spin' : ''}`} />
              Sincronizar agora
            </button>
          </section>

          {/* Governança e travas */}
          <section className="px-5 py-5 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#9C9A93]">
              Governança e travas
            </p>
            <p className="text-xs leading-relaxed text-[#9C9A93]">
              {locksCount > 0 ? (
                <>
                  <span className="tabular-nums text-[#F4F1EA] font-medium">{locksCount}</span>{' '}
                  {locksCount === 1 ? 'capítulo protegido' : 'capítulos protegidos'} no projeto ativo.
                </>
              ) : (
                'Nenhum capítulo travado no projeto ativo até o momento.'
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWorkspaceTab(activeBible.id, 'memoria');
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer"
            >
              <Shield className="h-4 w-4" />
              Gerenciar travas e governança
            </button>
          </section>

          {/* Backup e portabilidade */}
          <section className="px-5 py-5 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#9C9A93]">
              Backup e portabilidade
            </p>
            <p className="text-xs leading-relaxed text-[#9C9A93]">
              <span className="tabular-nums text-[#F4F1EA] font-medium">{projectsCount}</span>{' '}
              {projectsCount === 1 ? 'projeto disponível' : 'projetos disponíveis'} neste ambiente.
              Exporte uma cópia local antes de grandes revisões.
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => downloadFranchiseJson(activeBible)}
                className="inline-flex min-h-[44px] items-center justify-between rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <FileJson className="h-4 w-4 text-[#D4A14B]" />
                  Exportar projeto ativo (.json)
                </span>
                <span className="font-mono text-[10px] text-[#9C9A93]">Completo</span>
              </button>
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="inline-flex min-h-[44px] items-center justify-between rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Download className="h-4 w-4 text-[#9C9A93]" />
                  Exportar bíblia (.md)
                </span>
                <span className="font-mono text-[10px] text-[#9C9A93]">Leitura</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadFullReport}
                disabled={downloadingReport}
                className="inline-flex min-h-[44px] items-center justify-between rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 px-4 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:bg-[#D4A14B]/15 cursor-pointer disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-2">
                  {downloadingReport ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#D4A14B]" />
                  ) : (
                    <FileText className="h-4 w-4 text-[#D4A14B]" />
                  )}
                  Baixar Relatório Completo (.md)
                </span>
                <span className="font-mono text-[10px] text-[#D4A14B]">Sistema</span>
              </button>
              {reportError && (
                <p role="alert" className="text-xs text-[#E07A6B]">
                  {reportError}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('projetos');
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/10 px-4 py-2 text-xs font-medium text-[#D8D4CB] hover:border-white/25 hover:text-[#F4F1EA] cursor-pointer"
              >
                <FolderKanban className="h-4 w-4" />
                Abrir biblioteca de projetos e importação
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
