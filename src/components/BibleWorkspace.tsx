import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileJson,
  Film,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import type { EpisodeScriptBeat, FranchiseBible, PillarKey } from '../types';
import { bibleToMarkdown, downloadMarkdownFile } from '../utils/exportMarkdown';
import { downloadFranchiseJson } from '../utils/exportPortability';
import { ChroniclePanel } from './ChroniclePanel';
import { CanonBlock1Panel } from './CanonBlock1Panel';
import { CanonDossierPanel } from './CanonDossierPanel';
import { AuditorPanel } from './AuditorPanel';
import { WritersRoomPanel } from './WritersRoomPanel';
import { CharacterLabPanel } from './CharacterLabPanel';
import { VisualLabPanel } from './VisualLabPanel';
import { MemoryAndVersionsPanel } from './MemoryAndVersionsPanel';
import { AudienceLabPanel } from './AudienceLabPanel';
import { CentralDeIntegridadePanel } from './CentralDeIntegridadePanel';
import {
  DepartmentsStudioPanel,
  type DepartmentSubTab,
} from './DepartmentsStudioPanel';
import { IncoherenceDepartmentPanel } from './IncoherenceDepartmentPanel';
import { TrailerStudioPanel } from './TrailerStudioPanel';
import { ULTIMA_TELA_BIBLE } from '../data/ultimaTelaBible';
import { parseEpisodeDurationSeconds } from '../utils/centralIntegridadeSeed';
import {
  createSnapshot,
  detectLocalRippleAlerts,
  ensureStudioState,
} from '../utils/studioVersioning';
import { optionalAuthFetch } from '../lib/firebase';
import { GovernanceBadge } from './GovernanceBadge';

interface BibleWorkspaceProps {
  bible: FranchiseBible;
  onUpdateBible: (
    updated: FranchiseBible,
    opts?: { skipCloudSave?: boolean; serverVersion?: number }
  ) => void;
  onSyncLocks?: (projectId: string, lockedPillars: string[]) => Promise<{ ok: boolean; error?: string }>;
  onOpenComposer: () => void;
  requestedTab?: PillarKey | null;
  onClearRequestedTab?: () => void;
}

const CHAPTER_GROUPS: {
  id: string;
  label: string;
  items: { id: PillarKey; label: string }[];
}[] = [
  {
    id: 'historia',
    label: '1. História & Cânone',
    items: [
      { id: 'visao', label: 'Visão Geral' },
      { id: 'cronica', label: 'Crônica' },
      { id: 'canon', label: 'Regras & Dossiê' },
      { id: 'mundo', label: '01. Mundo' },
      { id: 'personagens', label: '02. Personagens' },
      { id: 'trajes', label: '03. Trajes & Merch' },
      { id: 'cores', label: '04. Cores & Luz' },
      { id: 'som', label: '06. Som' },
    ],
  },
  {
    id: 'producao',
    label: '2. Roteiro & Departamentos',
    items: [
      { id: 'episodios', label: '05. Episódios 9:16' },
      { id: 'departamentos', label: 'Departamentos & Elenco' },
      { id: 'trailer', label: 'Trailer 9:16 (Preview)' },
      { id: 'sala', label: 'Sala de Roteiristas' },
      { id: 'lab_personagens', label: 'Lab. Personagens' },
      { id: 'lab_visual', label: 'Lab. Visual' },
      { id: 'prompts', label: '07. Prompts' },
    ],
  },
  {
    id: 'controle',
    label: '3. Blindagem & Controle',
    items: [
      { id: 'incoerencia', label: 'Depto. Incoerência' },
      { id: 'integridade', label: 'Central 12 Módulos' },
      { id: 'auditor', label: 'Auditor IA' },
      { id: 'publico', label: 'Público' },
      { id: 'memoria', label: 'Memória & Versões' },
    ],
  },
];

const CHAPTER_GUIDES: Record<
  PillarKey,
  { purpose: string; nextTab: PillarKey; nextLabel: string }
> = {
  visao: {
    purpose: 'Resumo executivo da franquia: premissa, conflito central e decisões criativas já fechadas.',
    nextTab: 'canon',
    nextLabel: 'Ler Regras & Dossiê',
  },
  cronica: {
    purpose: 'Texto literário em prosa que dá o tom emocional do mundo e de cada comunidade.',
    nextTab: 'canon',
    nextLabel: 'Conferir Regras & Dossiê',
  },
  canon: {
    purpose: 'Regras inquebráveis, linha do tempo e ficha de todos os poderes (base usada pelos agentes IA).',
    nextTab: 'episodios',
    nextLabel: 'Ver Episódios 9:16',
  },
  mundo: {
    purpose: 'Regras do apagão, facções, tabus sociais e arco de 3 temporadas.',
    nextTab: 'personagens',
    nextLabel: 'Ver Personagens',
  },
  personagens: {
    purpose: 'Feridas, desejos, falhas fatais e cores-assinatura dos protagonistas e do vilão.',
    nextTab: 'trajes',
    nextLabel: 'Ver Trajes & Merch',
  },
  trajes: {
    purpose: 'Evolução visual dos casacos (I, II e III), fecho-gatilho e ideias de produtos.',
    nextTab: 'cores',
    nextLabel: 'Ver Cores & Luz',
  },
  cores: {
    purpose: 'Paleta oficial em HEX e regras de luz para manter consistência em todo vídeo 2D.',
    nextTab: 'episodios',
    nextLabel: 'Ver Episódios 9:16',
  },
  som: {
    purpose: 'Identidade sonora, silêncios estratégicos e direção de voz para narração.',
    nextTab: 'sala',
    nextLabel: 'Ir para Roteiro Kling AI',
  },
  episodios: {
    purpose: 'Estrutura completa dos 6 episódios da Temporada 1 em ~3 minutos (180s): 5 atos, ganchos e perguntas para comentários.',
    nextTab: 'incoerencia',
    nextLabel: 'Blindar no Depto. da Incoerência',
  },
  departamentos: {
    purpose: 'Todos os 16 personagens, 12 perfis de cabelo global, 15 trajes (comunidade, casuais, rasgados), 8 ambientes e pipeline Pesquisa → Design IA.',
    nextTab: 'trailer',
    nextLabel: 'Ver Trailer 9:16 no Site',
  },
  trailer: {
    purpose: 'Assista ao trailer vertical 9:16 sincronizado com áudio e legendas, ajuste planos ou baixe o vídeo .webm no navegador.',
    nextTab: 'sala',
    nextLabel: 'Copiar Roteiro Kling AI (Ep. 01)',
  },
  sala: {
    purpose: 'Pacote pronto do Ep. 01 de 3 minutos para o Kling AI (50 planos 2D), ata dos 14 departamentos e debate ao vivo.',
    nextTab: 'incoerencia',
    nextLabel: 'Conferir no Depto. da Incoerência',
  },
  lab_personagens: {
    purpose: 'Ferramenta para testar cenas de diálogo e coerência psicológica de cada personagem.',
    nextTab: 'lab_visual',
    nextLabel: 'Abrir Lab. Visual',
  },
  lab_visual: {
    purpose: 'Validação de paleta, referências visuais travadas e consistência de silhueta.',
    nextTab: 'prompts',
    nextLabel: 'Copiar Prompts Mestres',
  },
  prompts: {
    purpose: 'Prompts prontos para copiar e colar em ferramentas de texto, imagem e vídeo 2D.',
    nextTab: 'trailer',
    nextLabel: 'Pré-visualizar Trailer 9:16',
  },
  incoerencia: {
    purpose: 'Departamento principal de blindagem: lê o roteiro inteiro, aponta contradições reais e aplica correções cirúrgicas com re-auditoria.',
    nextTab: 'integridade',
    nextLabel: 'Inspecionar 12 Módulos e Registro Mestre',
  },
  integridade: {
    purpose: 'Central determinística de 12 módulos, simulador de cenas, Registro Mestre e aprovação humana do Cânone.',
    nextTab: 'auditor',
    nextLabel: 'Consultar Auditor IA',
  },
  auditor: {
    purpose: 'Revisa a bíblia inteira (sem cortes) atrás de furos de continuidade, datas ou regras.',
    nextTab: 'memoria',
    nextLabel: 'Travar em Memória & Versões',
  },
  publico: {
    purpose: 'Análise de retenção, perguntas virais e reações esperadas do público no TikTok.',
    nextTab: 'trailer',
    nextLabel: 'Testar Ritmo no Trailer 9:16',
  },
  memoria: {
    purpose: 'Histórico de versões, travas de proteção dos capítulos aprovados e restauração segura.',
    nextTab: 'sala',
    nextLabel: 'Voltar para Roteiro Kling AI',
  },
};

const REFINE_PLACEHOLDERS: Record<string, string> = {
  mundo: 'Ex: Deixe o custo do poder mais dramático e adicione uma quarta facção secreta de cartógrafos.',
  personagens: 'Ex: Faça a antagonista ser irmã do protagonista e dê mais humor ácido ao aliado.',
  trajes: 'Ex: Transforme o casaco em algo mais urbano e vestível no dia a dia com jaqueta corta-vento.',
  cores: 'Ex: Troque o latão dourado por cobre queimado e deixe a atmosfera mais noturna e chuvosa.',
  episodios: 'Ex: Torne o gancho do episódio 1 ainda mais chocante e foque mais no conflito familiar.',
  som: 'Ex: Quero uma identidade sonora mais minimalista com batimentos metálicos e pouca orquestra.',
  prompts: 'Ex: Adapte os prompts de imagem e vídeo para estética de animação 2D cinematográfica pintada à mão.',
};

export function BibleWorkspace({
  bible,
  onUpdateBible,
  onSyncLocks,
  onOpenComposer,
  requestedTab,
  onClearRequestedTab,
}: BibleWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<PillarKey>('visao');
  const [canonSubTab, setCanonSubTab] = useState<'bloco1' | 'bloco2'>('bloco2');
  const [deptSubTab, setDeptSubTab] = useState<DepartmentSubTab>('elenco');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
      onClearRequestedTab?.();
    }
  }, [requestedTab, onClearRequestedTab]);

  const studio = ensureStudioState(bible);
  const activeChapterGov = studio.governanca?.records.find(
    (r) =>
      r.targetId === `pilar:${activeTab}` ||
      (activeTab === 'canon' && r.targetType === 'bloco_canon') ||
      (activeTab === 'memoria' && r.targetType === 'trava_governanca')
  );
  const isCurrentTabLocked =
    studio.travas.includes(activeTab) ||
    activeChapterGov?.state === 'APROVADO' ||
    activeChapterGov?.state === 'EM_REVISAO';
  const isRefineableTab = ![
    'visao',
    'cronica',
    'canon',
    'integridade',
    'incoerencia',
    'departamentos',
    'trailer',
    'auditor',
    'sala',
    'lab_personagens',
    'lab_visual',
    'memoria',
    'publico',
  ].includes(activeTab);

  // Surgical refine state
  const [refineOpen, setRefineOpen] = useState(false);
  const [refineInput, setRefineInput] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);
  const [refineSuccess, setRefineSuccess] = useState<string | null>(null);

  // Episode script generation state
  const [expandedEpisode, setExpandedEpisode] = useState<number | null>(1);
  const [generatingEpisode, setGeneratingEpisode] = useState<number | null>(null);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [scriptNotice, setScriptNotice] = useState<string | null>(null);

  const handleCopy = (value: string, token: string) => {
    navigator.clipboard.writeText(value);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 1800);
  };

  const handleExport = () => {
    const slug = bible.tituloDaFranquia
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    downloadMarkdownFile(`${slug}-biblia-canone.md`, bibleToMarkdown(bible));
  };

  const handleRefinePillar = async (
    e?: React.FormEvent,
    execMode: 'local' | 'hibrido' = 'local'
  ) => {
    e?.preventDefault();
    if (!isRefineableTab || !refineInput.trim() || isRefining) return;
    if (isCurrentTabLocked) {
      setRefineError(
        activeChapterGov?.state === 'APROVADO' || activeChapterGov?.state === 'EM_REVISAO'
          ? `Este capítulo está no estado ${activeChapterGov.state} no ciclo de 7 estados. Abra nova versão em Rascunho ou conclua a revisão em Memória & Versões antes de editar por IA.`
          : 'Este capítulo está travado em Memória & Versões. Destrave manualmente antes de editar por IA.'
      );
      return;
    }

    setIsRefining(true);
    setRefineError(null);
    setRefineSuccess(null);

    try {
      const response = await optionalAuthFetch('/api/refine-pillar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          projectId: bible.id,
          pillar: activeTab,
          instruction: refineInput.trim(),
          mode: execMode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        const msg =
          typeof data?.error === 'string'
            ? data.error
            : data?.error?.message || 'Não foi possível refinar este capítulo.';
        throw new Error(msg);
      }

      const prevContent = JSON.stringify(bible[data.pillar as keyof FranchiseBible] ?? {}, null, 2);
      const nextContent = JSON.stringify(data.data ?? {}, null, 2);
      const snap = createSnapshot({
        autor:
          data.executionMode === 'ia'
            ? 'Refinamento Cirúrgico IA'
            : 'Refinamento Cirúrgico (Motor Local)',
        agenteId: 'showrunner',
        alvo: data.pillar,
        resumoMudanca: refineInput.trim(),
        conteudoAnterior: prevContent,
        conteudoNovo: nextContent,
        aprovacao: 'pendente',
      });
      const ripple = detectLocalRippleAlerts(data.pillar, refineInput.trim());

      const updated: FranchiseBible = {
        ...bible,
        [data.pillar]: data.data,
        studio: {
          ...studio,
          versoes: [snap, ...studio.versoes].slice(0, 40),
          alertasImpacto: ripple
            ? [ripple, ...studio.alertasImpacto].slice(0, 25)
            : studio.alertasImpacto,
        },
        atualizadoEm: new Date().toISOString(),
      };
      onUpdateBible(updated);
      setRefineInput('');
      setRefineOpen(false);
      setRefineSuccess(
        data.modeNotice
          ? `${data.modeNotice} Snapshot salvo em Memória & Versões.`
          : 'Capítulo atualizado com snapshot salvo em Memória & Versões e alerta de impacto registrado.'
      );
      setTimeout(() => setRefineSuccess(null), 5000);
    } catch (err) {
      setRefineError(err instanceof Error ? err.message : 'Erro ao refinar capítulo.');
    } finally {
      setIsRefining(false);
    }
  };

  const handleGenerateEpisodeScript = async (
    episodeNumber: number,
    execMode: 'local' | 'hibrido' = 'local'
  ) => {
    const epGov = studio.governanca?.records.find(
      (r) => r.targetId === `ep:${episodeNumber}` || r.targetId === 'pilar:episodios'
    );
    if (
      studio.travas.includes('episodios') ||
      epGov?.state === 'APROVADO' ||
      epGov?.state === 'EM_REVISAO'
    ) {
      setExpandedEpisode(episodeNumber);
      setScriptError(
        epGov
          ? `Episódio ${episodeNumber} protegido no estado ${epGov.state}. Mova para Rascunho com justificativa em Memória & Versões antes de gerar novo roteiro.`
          : 'O capítulo Episódios está travado em Memória & Versões. Destrave antes de gerar novo roteiro.'
      );
      return;
    }

    setGeneratingEpisode(episodeNumber);
    setScriptError(null);
    setScriptNotice(null);
    setExpandedEpisode(episodeNumber);

    try {
      const response = await optionalAuthFetch('/api/generate-episode-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bible, episodeNumber, mode: execMode }),
      });
      const data = await response.json();
      if (!response.ok) {
        const msg =
          typeof data?.error === 'string'
            ? data.error
            : data?.error?.message || 'Não foi possível gerar o roteiro deste episódio.';
        throw new Error(msg);
      }

      const prevContent = JSON.stringify(bible.episodios, null, 2);
      const beats = data.beats as EpisodeScriptBeat[];
      const updatedEpisodes = bible.episodios.map((ep) =>
        ep.numero === episodeNumber ? { ...ep, roteiroDecupado: beats } : ep
      );
      const snap = createSnapshot({
        autor: data.executionMode === 'ia' ? 'Roteirista Decupagem IA' : 'Decupagem Motor Local',
        agenteId: 'roteirista',
        alvo: 'episodios',
        resumoMudanca: `Decupagem 9:16 do Ep. ${String(episodeNumber).padStart(2, '0')} (${beats.length} batidas)`,
        conteudoAnterior: prevContent,
        conteudoNovo: JSON.stringify(updatedEpisodes, null, 2),
        aprovacao: 'pendente',
      });

      onUpdateBible({
        ...bible,
        episodios: updatedEpisodes,
        studio: {
          ...studio,
          versoes: [snap, ...studio.versoes].slice(0, 40),
        },
        atualizadoEm: new Date().toISOString(),
      });
      setScriptNotice(
        data.modeNotice ||
          `Roteiro decupado do Ep. ${String(episodeNumber).padStart(2, '0')} atualizado (${beats.length} cortes) com snapshot salvo.`
      );
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : 'Erro ao gerar roteiro.');
    } finally {
      setGeneratingEpisode(null);
    }
  };

  const handleTabChange = (tab: PillarKey) => {
    setActiveTab(tab);
    setRefineOpen(false);
    setRefineError(null);
    setRefineSuccess(null);
    setScriptError(null);
    setScriptNotice(null);
  };

  return (
    <div className="space-y-10">
      {/* Franchise Cover Banner */}
      <section className="relative overflow-hidden rounded-lg border border-white/10 bg-[#161619]">
        {bible.imagemCapa && (
          <img
            src={bible.imagemCapa}
            alt={`Cenário principal de ${bible.tituloDaFranquia}`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
        )}
        <div
          className={`relative z-10 p-6 sm:p-10 ${
            bible.imagemCapa
              ? 'bg-gradient-to-t from-[#0E0E10] via-[#0E0E10]/80 to-[#0E0E10]/45'
              : ''
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#D4A14B]">
                <span>Bíblia de Franquia</span>
                <span aria-hidden="true" className="text-[#9C9A93]">·</span>
                <span className="text-[#D8D4CB] tabular-nums">
                  {bible.pontosCegosPreenchidos.length} pontos cegos preenchidos
                </span>
                <span aria-hidden="true" className="text-[#9C9A93]">·</span>
                <span className="text-[#D8D4CB] tabular-nums">
                  {bible.episodios.length} episódios 9:16
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08] text-[#F4F1EA]">
                  {bible.tituloDaFranquia}
                </h1>
                <p className="font-display text-lg sm:text-xl italic text-[#D4A14B]">
                  {bible.subtitulo}
                </p>
              </div>

              <p className="text-sm sm:text-base leading-relaxed text-[#E4E0D8] max-w-2xl">
                {bible.logline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenComposer}
                className="rounded-md border border-white/20 bg-[#0E0E10]/70 px-4 py-2 text-sm font-medium text-[#F4F1EA] transition-colors hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
              >
                Criar outra ideia
              </button>
              <button
                type="button"
                onClick={() => downloadFranchiseJson(bible)}
                className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#0E0E10]/70 px-4 py-2 text-sm font-medium text-[#F4F1EA] transition-colors hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileJson className="h-4 w-4" />
                Backup .json
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                Exportar .md
              </button>
            </div>
          </div>

          {/* Palette preview bar */}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-xs text-[#D8D4CB]">
            <span className="text-[#9C9A93]">Paleta oficial:</span>
            {bible.cores.paleta.map((swatch, idx) => (
              <button
                key={`${swatch.hex}-${idx}`}
                type="button"
                onClick={() => handleCopy(swatch.hex, `hero-${swatch.hex}`)}
                className="inline-flex items-center gap-2 hover:text-[#D4A14B] transition-colors cursor-pointer"
                title="Copiar código HEX"
              >
                <span
                  className="inline-block h-3 w-3 rounded-sm border border-white/20"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span>{swatch.nome}</span>
                <span className="font-mono text-[#9C9A93]">
                  {copiedToken === `hero-${swatch.hex}` ? 'Copiado' : swatch.hex}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Grouped Chapter Navigation + Contextual Guide */}
      <div className="space-y-3 border-b border-white/10 pb-4">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div className="flex flex-col gap-3 min-w-0" role="tablist" aria-label="Capítulos da bíblia agrupados por etapa">
            {CHAPTER_GROUPS.map((group) => (
              <div key={group.id} className="flex flex-col sm:flex-row sm:items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9C9A93] sm:w-44 shrink-0">
                  {group.label}
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {group.items.map((chapter) => {
                    const isActive = activeTab === chapter.id;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handleTabChange(chapter.id)}
                        className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[#D4A14B] text-[#0E0E10]'
                            : 'text-[#D8D4CB] bg-white/[0.03] hover:bg-white/10 hover:text-[#F4F1EA]'
                        }`}
                      >
                        {chapter.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start xl:self-end">
            {activeChapterGov && (
            <button
              type="button"
              onClick={() => handleTabChange('memoria')}
              title="Abrir Governança de 7 Estados em Memória & Versões"
              className="cursor-pointer"
            >
              <GovernanceBadge
                state={activeChapterGov.state}
                version={activeChapterGov.version}
                approvedVersion={activeChapterGov.approvedVersion}
                needsReview={activeChapterGov.needsReview}
                compact
              />
            </button>
          )}
          {isRefineableTab && (
            <button
              type="button"
              onClick={() => setRefineOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {isCurrentTabLocked ? 'Capítulo protegido' : 'Ajustar só este capítulo'}
            </button>
          )}
          </div>
        </div>

        {/* Contextual guide for current tab */}
        {CHAPTER_GUIDES[activeTab] && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-white/10 bg-[#161619] px-4 py-2.5 text-xs">
            <p className="text-[#D8D4CB] leading-relaxed">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D4A14B] mr-2">
                Para que serve
              </span>
              {CHAPTER_GUIDES[activeTab].purpose}
            </p>
            <button
              type="button"
              onClick={() => handleTabChange(CHAPTER_GUIDES[activeTab].nextTab)}
              className="inline-flex items-center gap-1.5 font-medium text-[#D4A14B] hover:text-[#E1B262] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <span>Próximo passo: {CHAPTER_GUIDES[activeTab].nextLabel}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>

      {/* Surgical Refinement Feedback */}
      {refineSuccess && (
        <div className="rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 px-4 py-3 text-sm text-[#F4F1EA]">
          {refineSuccess}
        </div>
      )}

      {/* Surgical Refinement Drawer */}
      {refineOpen && isRefineableTab && (
        <form
          onSubmit={(e) => handleRefinePillar(e, 'local')}
          className="rounded-lg border border-[#D4A14B]/40 bg-[#161619] p-5 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[#F4F1EA]">
              Refinamento cirúrgico sem quebrar o restante da obra
            </h3>
            <p className="text-xs text-[#9C9A93]">
              A alteração abaixo modifica apenas este capítulo, mantendo 100% de coerência com os
              personagens, regras de mundo e paleta já definidos.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={refineInput}
              onChange={(e) => setRefineInput(e.target.value)}
              disabled={isRefining}
              placeholder={REFINE_PLACEHOLDERS[activeTab] || 'Descreva o ajuste desejado...'}
              className="flex-1 rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#9C9A93]/60 focus:border-[#D4A14B] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isRefining || refineInput.trim().length < 3}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2.5 text-xs font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {isRefining ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Refinando...
                </>
              ) : (
                'Aplicar (Motor Local · 0s)'
              )}
            </button>
            <button
              type="button"
              onClick={() => handleRefinePillar(undefined, 'hibrido')}
              disabled={isRefining || refineInput.trim().length < 3}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              Aplicar com IA (Opcional)
            </button>
          </div>

          {refineError && <p className="text-xs text-[#E07A6B]">{refineError}</p>}
        </form>
      )}

      {/* TAB 0: VISÃO & PONTOS CEGOS */}
      {activeTab === 'visao' && (
        <div className="space-y-12">
          {/* Original Seed */}
          <div className="rounded-lg border border-white/10 bg-[#161619] p-6 sm:p-8 space-y-3">
            <p className="text-xs font-medium text-[#9C9A93]">Semente enviada pelo criador</p>
            <p className="font-display text-xl sm:text-2xl leading-snug text-[#F4F1EA]">
              "{bible.sementeOriginal}"
            </p>
          </div>

          {/* 3 Editorial Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-y border-white/10 py-8">
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Promessa emocional</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">{bible.promessaEmocional}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Conflito filosófico</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">{bible.conflitoFilosofico}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Diferencial anti-genérico</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">
                {bible.diferencialAntiGenerico}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#9C9A93]">Público-alvo</h3>
              <p className="text-sm leading-relaxed text-[#D8D4CB]">{bible.publicoAlvo}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#9C9A93]">Comparativos de mercado</h3>
              <p className="text-sm leading-relaxed text-[#D8D4CB]">{bible.comparativosDeMercado}</p>
            </div>
          </div>

          {/* Blind Spots Matrix */}
          <section className="space-y-6 pt-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
                O que você não disse, mas o Cânone completou
              </h2>
              <p className="text-sm leading-relaxed text-[#9C9A93]">
                Esta é a prova de como uma frase curta vira uma obra inteira sem hiper-focar em uma
                única palavra.
              </p>
            </div>

            <div className="divide-y divide-white/10 border-y border-white/10">
              <div className="hidden md:grid grid-cols-12 gap-4 py-3 text-xs font-medium text-[#9C9A93]">
                <div className="col-span-3">Dimensão</div>
                <div className="col-span-2">Você disse</div>
                <div className="col-span-4">Cânone completou</div>
                <div className="col-span-3">Por que importa</div>
              </div>
              {bible.pontosCegosPreenchidos.map((item, idx) => (
                <div
                  key={`${item.dimensao}-${idx}`}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 py-5 items-start text-sm"
                >
                  <div className="md:col-span-3 font-medium text-[#F4F1EA]">
                    <span className="mr-2 font-mono text-xs tabular-nums text-[#D4A14B]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {item.dimensao}
                  </div>
                  <div className="md:col-span-2 text-[#9C9A93]">{item.voceDisse}</div>
                  <div className="md:col-span-4 leading-relaxed text-[#E4E0D8]">
                    {item.canonCompletou}
                  </div>
                  <div className="md:col-span-3 leading-relaxed text-[#9C9A93]">
                    {item.porQueImporta}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB CRÔNICA: PROSA POÉTICA & CAPÍTULOS DAS COMUNIDADES */}
      {activeTab === 'cronica' && (
        <ChroniclePanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* TAB REGRAS & DOSSIÊ (BLOCO 1: 1–13 · BLOCO 2: 18 DIRETRIZES) */}
      {activeTab === 'canon' && (
        bible.canonBloco1 || bible.canonBloco2 ? (
          <div className="space-y-8">
            {bible.canonBloco1 && bible.canonBloco2 && (
              <div className="inline-flex rounded-md border border-white/15 bg-[#161619] p-1">
                <button
                  type="button"
                  onClick={() => setCanonSubTab('bloco2')}
                  className={`rounded px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    canonSubTab === 'bloco2'
                      ? 'bg-[#D4A14B] text-[#0E0E10]'
                      : 'text-[#9C9A93] hover:text-[#F4F1EA]'
                  }`}
                >
                  Bloco 2 · Dossiê (18 diretrizes)
                </button>
                <button
                  type="button"
                  onClick={() => setCanonSubTab('bloco1')}
                  className={`rounded px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    canonSubTab === 'bloco1'
                      ? 'bg-[#D4A14B] text-[#0E0E10]'
                      : 'text-[#9C9A93] hover:text-[#F4F1EA]'
                  }`}
                >
                  Bloco 1 · Regras fechadas (1–13)
                </button>
              </div>
            )}

            {canonSubTab === 'bloco2' && bible.canonBloco2 ? (
              <CanonDossierPanel dossier={bible.canonBloco2} />
            ) : bible.canonBloco1 ? (
              <CanonBlock1Panel canon={bible.canonBloco1} />
            ) : null}
          </div>
        ) : (
          <div className="rounded-lg border border-white/10 bg-[#161619] p-10 text-center space-y-2">
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Regras detalhadas ainda não aplicadas
            </h3>
            <p className="text-sm text-[#9C9A93] max-w-lg mx-auto">
              O pacote fechado de regras (1–13) e o dossiê completo (18 diretrizes) estão ativos na
              franquia A Última Tela.
            </p>
          </div>
        )
      )}

      {/* TAB CENTRAL DE INTEGRIDADE NARRATIVA */}
      {activeTab === 'integridade' && (
        <CentralDeIntegridadePanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* TAB DEPARTAMENTO DA INCOERÊNCIA (BLINDAGEM TOTAL) */}
      {activeTab === 'incoerencia' && (
        <IncoherenceDepartmentPanel
          bible={bible}
          onUpdateBible={onUpdateBible}
          onOpenCentral12Modules={() => handleTabChange('integridade')}
        />
      )}

      {/* TAB DEPARTAMENTOS CRIATIVOS (ELENCO 16, CABELO, TRAJES, AMBIENTE, PESQUISA -> DESIGN) */}
      {activeTab === 'departamentos' && (
        <DepartmentsStudioPanel
          key={`dept-${deptSubTab}`}
          bible={bible}
          onUpdateBible={onUpdateBible}
          initialSubTab={deptSubTab}
        />
      )}

      {/* TAB ESTÚDIO DE TRAILER 9:16 */}
      {activeTab === 'trailer' && (
        <TrailerStudioPanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* TAB AUDITOR IA */}
      {activeTab === 'auditor' && (
        <AuditorPanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* TAB SALA DE ROTEIRISTAS */}
      {activeTab === 'sala' && (
        <WritersRoomPanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* TAB LAB. PERSONAGENS */}
      {activeTab === 'lab_personagens' && (
        <CharacterLabPanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* TAB LAB. VISUAL */}
      {activeTab === 'lab_visual' && (
        <VisualLabPanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* TAB MEMÓRIA & VERSÕES */}
      {activeTab === 'memoria' && (
        <MemoryAndVersionsPanel
          bible={bible}
          onUpdateBible={onUpdateBible}
          onSyncLocks={onSyncLocks}
        />
      )}

      {/* TAB PÚBLICO */}
      {activeTab === 'publico' && (
        <AudienceLabPanel bible={bible} onUpdateBible={onUpdateBible} />
      )}

      {/* TAB 1: MUNDO & MITOLOGIA */}
      {activeTab === 'mundo' && (
        <div className="space-y-12">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#D4A14B]">01. Arquitetura de Mundo</p>
            <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
              {bible.mundo.nomeDoMundo}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Regra fundamental</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">
                {bible.mundo.regraFundamental}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Custo real do poder</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">{bible.mundo.custoDoPoder}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Limite inquebrável</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">
                {bible.mundo.limiteInquebravel}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-y border-white/10 py-8">
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#9C9A93]">História oculta</h3>
              <p className="text-sm leading-relaxed text-[#D8D4CB]">{bible.mundo.historiaOculta}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#9C9A93]">Artefato central</h3>
              <p className="text-sm leading-relaxed text-[#D8D4CB]">
                {bible.mundo.artefatoCentral}
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#9C9A93]">Tabu social</h3>
              <p className="text-sm leading-relaxed text-[#D8D4CB]">{bible.mundo.tabuSocial}</p>
            </div>
          </div>

          {/* Factions */}
          <div className="space-y-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Facções em conflito
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {bible.mundo.faccoes.map((fac, idx) => (
                <article
                  key={`${fac.nome}-${idx}`}
                  className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
                >
                  <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">{fac.nome}</h4>
                  <div className="space-y-3 text-sm leading-relaxed">
                    <div>
                      <p className="text-xs text-[#9C9A93]">Filosofia</p>
                      <p className="text-[#E4E0D8]">{fac.filosofia}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#9C9A93]">Símbolo visual</p>
                      <p className="text-[#D8D4CB]">{fac.simboloVisual}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#9C9A93]">Tensão com o herói</p>
                      <p className="text-[#D8D4CB]">{fac.tensaoComHeroi}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* 3-Season Arc */}
          <div className="space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Arco planejado de 3 temporadas
            </h3>
            <div className="divide-y divide-white/10 border-y border-white/10">
              {bible.mundo.arcoTresTemporadas.map((arco, idx) => (
                <div key={idx} className="flex gap-4 py-5 items-baseline">
                  <span className="font-mono text-xs tabular-nums text-[#D4A14B] shrink-0">
                    T0{idx + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-[#E4E0D8]">{arco}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PERSONAGENS */}
      {activeTab === 'personagens' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-[#D4A14B]">02. Elenco Magnético</p>
              <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
                Personagens feitos para o público se apegar
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeptSubTab('elenco');
                handleTabChange('departamentos');
              }}
              className="rounded-md border border-[#D4A14B]/40 bg-[#161619] px-4 py-2 text-xs font-medium text-[#D4A14B] hover:bg-[#D4A14B] hover:text-[#0E0E10] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Ver elenco completo (16+) & Cabelos Globais →
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {bible.personagens.map((char, idx) => (
              <article
                key={`${char.nome}-${idx}`}
                className="overflow-hidden rounded-lg border border-white/10 bg-[#161619] flex flex-col"
              >
                <div
                  className="h-1.5 w-full"
                  style={{ backgroundColor: char.corAssinaturaHex || '#D4A14B' }}
                />
                <div className="p-6 sm:p-7 space-y-5">
                  <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9C9A93]">
                        <span className="text-[#D4A14B]">{char.papel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{char.arquetipo}</span>
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                        {char.nome}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy(char.corAssinaturaHex, `char-${idx}`)}
                      className="inline-flex items-center gap-2 text-xs font-mono text-[#D8D4CB] hover:text-[#D4A14B] cursor-pointer shrink-0"
                    >
                      <span
                        className="inline-block h-3.5 w-3.5 rounded-sm border border-white/20"
                        style={{ backgroundColor: char.corAssinaturaHex }}
                      />
                      <span>
                        {copiedToken === `char-${idx}` ? 'Copiado' : char.corAssinaturaHex}
                      </span>
                    </button>
                  </div>

                  <dl className="space-y-3.5 text-sm">
                    <div>
                      <dt className="text-xs text-[#9C9A93]">Ferida emocional</dt>
                      <dd className="leading-relaxed text-[#F4F1EA]">{char.feridaEmocional}</dd>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <dt className="text-xs text-[#9C9A93]">Desejo consciente</dt>
                        <dd className="leading-relaxed text-[#D8D4CB]">{char.desejoConsciente}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#9C9A93]">Necessidade inconsciente</dt>
                        <dd className="leading-relaxed text-[#D8D4CB]">
                          {char.necessidadeInconsciente}
                        </dd>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <dt className="text-xs text-[#9C9A93]">Falha fatal</dt>
                        <dd className="leading-relaxed text-[#D8D4CB]">{char.falhaFatal}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#9C9A93]">Gesto/tique para câmera</dt>
                        <dd className="leading-relaxed text-[#E4E0D8]">
                          {char.gestoOuTiqueVisual}
                        </dd>
                      </div>
                    </div>
                    <div>
                      <dt className="text-xs text-[#9C9A93]">Arco de transformação</dt>
                      <dd className="leading-relaxed text-[#D8D4CB]">
                        {char.arcoDeTransformacao}
                      </dd>
                    </div>
                    <div className="border-t border-white/10 pt-3">
                      <dt className="text-xs text-[#9C9A93]">Química com o elenco</dt>
                      <dd className="leading-relaxed text-[#D8D4CB]">{char.quimicaComElenco}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TRAJES & MERCHANDISING */}
      {activeTab === 'trajes' && (
        <div className="space-y-12">
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <p className="text-xs font-medium text-[#D4A14B]">03. Engenharia de Figurino</p>
                <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
                  Trajes icônicos e prontos para virar produto
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeptSubTab('trajes');
                  handleTabChange('departamentos');
                }}
                className="rounded-md border border-[#D4A14B]/40 bg-[#161619] px-4 py-2 text-xs font-medium text-[#D4A14B] hover:bg-[#D4A14B] hover:text-[#0E0E10] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Ver 15 trajes: Comunidades, Casuais e Rasgados →
              </button>
            </div>

            {bible.imagemTraje && bible.imagemVilao ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <figure className="lg:col-span-4 overflow-hidden rounded-lg border border-white/10 bg-[#161619] flex flex-col">
                  <div className="flex-1 overflow-hidden">
                    <img
                      src={bible.imagemTraje}
                      alt={`Traje principal da humanidade em ${bible.tituloDaFranquia}`}
                      referrerPolicy="no-referrer"
                      className="h-full max-h-[420px] w-full object-cover"
                    />
                  </div>
                  <figcaption className="border-t border-white/10 px-4 py-3 text-xs text-[#D8D4CB]">
                    <span className="text-[#D4A14B]">Lado Humano</span>
                    <span aria-hidden="true" className="mx-2 text-[#9C9A93]">·</span>
                    Tecido tátil, costura real e cobre fosco
                  </figcaption>
                </figure>

                <figure className="lg:col-span-4 overflow-hidden rounded-lg border border-white/10 bg-[#161619] flex flex-col">
                  <div className="flex-1 overflow-hidden">
                    <img
                      src={bible.imagemVilao}
                      alt={`Armadura do antagonista em ${bible.tituloDaFranquia}`}
                      referrerPolicy="no-referrer"
                      className="h-full max-h-[420px] w-full object-cover"
                    />
                  </div>
                  <figcaption className="border-t border-white/10 px-4 py-3 text-xs text-[#D8D4CB]">
                    <span className="text-[#7DB3D4]">Lado Inimigo</span>
                    <span aria-hidden="true" className="mx-2 text-[#9C9A93]">·</span>
                    Porcelana estéril, sem rosto e visor azul-vidro
                  </figcaption>
                </figure>

                <div className="lg:col-span-4 rounded-lg border border-white/10 bg-[#161619] p-6 flex flex-col justify-between gap-5 text-sm">
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-medium text-[#9C9A93]">
                      Silhueta reconhecível a 50 metros
                    </h3>
                    <p className="leading-relaxed text-[#F4F1EA]">
                      {bible.trajes.silhuetaCinquentaMetros}
                    </p>
                  </div>
                  <div className="space-y-1.5 border-t border-white/10 pt-4">
                    <h3 className="text-xs font-medium text-[#9C9A93]">Emblema icônico</h3>
                    <p className="leading-relaxed text-[#F4F1EA]">{bible.trajes.emblemaIconico}</p>
                  </div>
                  <div className="space-y-1.5 border-t border-white/10 pt-4">
                    <h3 className="text-xs font-medium text-[#9C9A93]">
                      Assinatura de cor em movimento
                    </h3>
                    <p className="leading-relaxed text-[#D8D4CB]">
                      {bible.trajes.assinaturaDeCorDoTraje}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div
                  className={`${
                    bible.imagemTraje ? 'lg:col-span-7' : 'lg:col-span-12'
                  } flex flex-col justify-center space-y-6`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-y border-white/10 py-6 text-sm">
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-medium text-[#9C9A93]">
                        Silhueta reconhecível a 50 metros
                      </h3>
                      <p className="leading-relaxed text-[#F4F1EA]">
                        {bible.trajes.silhuetaCinquentaMetros}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-medium text-[#9C9A93]">Emblema icônico</h3>
                      <p className="leading-relaxed text-[#F4F1EA]">{bible.trajes.emblemaIconico}</p>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-medium text-[#9C9A93]">Materiais e texturas</h3>
                      <p className="leading-relaxed text-[#D8D4CB]">
                        {bible.trajes.paletaDeMateriais}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-medium text-[#9C9A93]">
                        Assinatura de cor em movimento
                      </h3>
                      <p className="leading-relaxed text-[#D8D4CB]">
                        {bible.trajes.assinaturaDeCorDoTraje}
                      </p>
                    </div>
                  </div>
                </div>

                {bible.imagemTraje && (
                  <div className="lg:col-span-5 overflow-hidden rounded-lg border border-white/10 bg-[#161619]">
                    <img
                      src={bible.imagemTraje}
                      alt={`Estudo de figurino oficial de ${bible.tituloDaFranquia}`}
                      referrerPolicy="no-referrer"
                      className="h-full max-h-[480px] w-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}

            {bible.imagemTraje && bible.imagemVilao && (
              <div className="rounded-lg border border-white/10 bg-[#161619] p-5 text-sm">
                <span className="text-xs font-medium text-[#D4A14B] mr-2">
                  Materiais e texturas:
                </span>
                <span className="text-[#D8D4CB]">{bible.trajes.paletaDeMateriais}</span>
              </div>
            )}
          </div>

          {/* 3-stage Suit Evolution */}
          <div className="space-y-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Evolução do traje principal
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {bible.trajes.evolucaoDeTraje.map((stage, idx) => (
                <article
                  key={`${stage.estagio}-${idx}`}
                  className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[#D4A14B]">{stage.momentoDaHistoria}</p>
                    <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {stage.estagio}
                    </h4>
                  </div>
                  <p className="text-sm leading-relaxed text-[#E4E0D8]">{stage.descricaoVisual}</p>
                  <p className="border-t border-white/10 pt-3 text-xs leading-relaxed text-[#9C9A93]">
                    Materiais: {stage.materiaisETexturas}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* Merchandising Line */}
          <div className="space-y-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              Linha comercial & itens vendáveis
            </h3>
            <div className="divide-y divide-white/10 border-y border-white/10">
              {bible.trajes.produtosVendaveis.map((item, idx) => (
                <div
                  key={`${item.produto}-${idx}`}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 py-5 items-start text-sm"
                >
                  <div className="md:col-span-4 space-y-1">
                    <p className="text-xs text-[#D4A14B]">{item.categoria}</p>
                    <h4 className="font-semibold text-[#F4F1EA]">{item.produto}</h4>
                  </div>
                  <div className="md:col-span-5 leading-relaxed text-[#E4E0D8]">
                    {item.detalheDesejavel}
                  </div>
                  <div className="md:col-span-3 leading-relaxed text-[#9C9A93]">
                    {item.publicoComprador}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CORES & FOTOGRAFIA */}
      {activeTab === 'cores' && (
        <div className="space-y-12">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#D4A14B]">04. Teoria de Cor & Cinematografia</p>
            <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
              Paleta 60-30-10 com identidade de franquia
            </h2>
          </div>

          {/* Proportional Visual Strip */}
          <div className="flex h-16 w-full overflow-hidden rounded-lg border border-white/10">
            {bible.cores.paleta.map((swatch, idx) => {
              const flexWeight =
                swatch.proporcao === '60%'
                  ? 6
                  : swatch.proporcao === '30%'
                    ? 3
                    : swatch.proporcao === '10%'
                      ? 1.5
                      : 1.2;
              return (
                <button
                  key={`${swatch.hex}-${idx}`}
                  type="button"
                  onClick={() => handleCopy(swatch.hex, `bar-${idx}`)}
                  style={{ backgroundColor: swatch.hex, flexGrow: flexWeight }}
                  className="group relative flex items-end justify-start p-3 text-left transition-opacity hover:opacity-90 cursor-pointer"
                  title={`Copiar ${swatch.hex}`}
                >
                  <span className="rounded-sm bg-[#0E0E10]/70 px-1.5 py-0.5 font-mono text-[11px] text-[#F4F1EA]">
                    {copiedToken === `bar-${idx}` ? 'Copiado' : swatch.hex}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detailed Swatch Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {bible.cores.paleta.map((swatch, idx) => (
              <button
                key={`card-${swatch.hex}-${idx}`}
                type="button"
                onClick={() => handleCopy(swatch.hex, `swatch-${idx}`)}
                className="flex flex-col text-left rounded-lg border border-white/10 bg-[#161619] overflow-hidden transition-colors hover:border-[#D4A14B] cursor-pointer"
              >
                <div className="h-20 w-full" style={{ backgroundColor: swatch.hex }} />
                <div className="p-4 space-y-2 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#D4A14B]">
                      {copiedToken === `swatch-${idx}` ? 'Copiado' : swatch.hex}
                    </span>
                    <span className="font-mono tabular-nums text-[#9C9A93]">
                      {swatch.proporcao}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm text-[#F4F1EA]">{swatch.nome}</h3>
                  <p className="text-xs leading-relaxed text-[#D8D4CB]">{swatch.papelEmocional}</p>
                  <p className="text-xs leading-relaxed text-[#9C9A93] mt-auto pt-2 border-t border-white/5">
                    {swatch.ondeAparece}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Cinematography notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-white/10 pt-8 text-sm">
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Tese cromática</h3>
              <p className="leading-relaxed text-[#E4E0D8]">{bible.cores.teseCromatica}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Contraste herói vs vilão</h3>
              <p className="leading-relaxed text-[#E4E0D8]">
                {bible.cores.contrasteHeroiVsVilao}
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#9C9A93]">
                Evolução cromática da temporada
              </h3>
              <p className="leading-relaxed text-[#D8D4CB]">
                {bible.cores.evolucaoCromaticaTemporada}
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#9C9A93]">Iluminação e lentes</h3>
              <p className="leading-relaxed text-[#D8D4CB]">{bible.cores.iluminacaoELentes}</p>
            </div>
            <div className="md:col-span-2 space-y-2 rounded-lg border border-white/10 bg-[#161619] p-6">
              <h3 className="text-xs font-medium text-[#D4A14B]">
                Regra de composição vertical (9:16 no TikTok)
              </h3>
              <p className="leading-relaxed text-[#E4E0D8]">
                {bible.cores.regraDeComposicaoVertical}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: EPISÓDIOS TIKTOK */}
      {activeTab === 'episodios' && (
        <div className="space-y-8">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#D4A14B]">05. Motor de Retenção 9:16</p>
            <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
              Sequência serializada para TikTok
            </h2>
            <p className="text-sm leading-relaxed text-[#9C9A93]">
              Abra qualquer episódio para ver o gancho, a virada, o cliffhanger ou gerar o roteiro
              decupado segundo a segundo.
            </p>
          </div>

          {bible.id === ULTIMA_TELA_BIBLE.id &&
            (bible.episodios || []).some((e) => {
              const s = parseEpisodeDurationSeconds(e.duracaoEstimada);
              const raw = JSON.stringify(e);
              const hasOldCanonBug =
                (e.numero === 1 && /sete anos antes/i.test(raw)) ||
                (e.numero === 2 && /1,2 km|450 m/i.test(raw));
              return (s > 0 && s < 150) || hasOldCanonBug;
            }) && (
              <div className="rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#F4F1EA]">
                  Seus episódios salvos localmente estão desatualizados (versão curta ou com incoerências antigas já corrigidas no cânone). Sincronize agora para a versão blindada de 3 min.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBible({
                      ...bible,
                      atualizadoEm: new Date().toISOString(),
                      episodios: ULTIMA_TELA_BIBLE.episodios,
                    })
                  }
                  className="rounded bg-[#D4A14B] px-3.5 py-2 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] cursor-pointer whitespace-nowrap"
                >
                  Sincronizar episódios 3 min blindados
                </button>
              </div>
            )}

          {scriptError && (
            <div className="rounded-md border border-[#E07A6B]/40 bg-[#E07A6B]/10 px-4 py-3 text-sm text-[#F4CFC9]">
              {scriptError}
            </div>
          )}
          {scriptNotice && (
            <div className="rounded-md border border-[#7DB88E]/40 bg-[#142018] px-4 py-2.5 text-xs text-[#D8F0DF]">
              {scriptNotice}
            </div>
          )}

          <div className="space-y-4">
            {bible.episodios.map((ep) => {
              const isOpen = expandedEpisode === ep.numero;
              const isGenerating = generatingEpisode === ep.numero;
              return (
                <article
                  key={ep.numero}
                  className="rounded-lg border border-white/10 bg-[#161619] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedEpisode(isOpen ? null : ep.numero)}
                    className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline gap-4 min-w-0">
                      <span className="font-mono text-sm tabular-nums text-[#D4A14B] shrink-0">
                        Ep. {String(ep.numero).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-xl font-semibold text-[#F4F1EA] truncate">
                          {ep.titulo}
                        </h3>
                        <p className="text-xs text-[#9C9A93] tabular-nums mt-0.5">
                          Duração estimada: {ep.duracaoEstimada}
                          {ep.roteiroDecupado ? ' · Roteiro decupado pronto' : ''}
                        </p>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-5 w-5 text-[#9C9A93] shrink-0" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-[#9C9A93] shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="border-t border-white/10 p-5 sm:p-6 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-medium text-[#D4A14B]">
                            Gancho inicial (0–1,5s)
                          </h4>
                          <p className="leading-relaxed text-[#F4F1EA]">{ep.ganchoInicial}</p>
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-medium text-[#9C9A93]">Conflito central</h4>
                          <p className="leading-relaxed text-[#E4E0D8]">{ep.conflitoCentral}</p>
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-medium text-[#9C9A93]">Micro-virada</h4>
                          <p className="leading-relaxed text-[#D8D4CB]">{ep.microVirada}</p>
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-medium text-[#D4A14B]">Cliffhanger final</h4>
                          <p className="leading-relaxed text-[#F4F1EA]">{ep.cliffhangerFinal}</p>
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-medium text-[#9C9A93]">Direção de câmera</h4>
                          <p className="leading-relaxed text-[#D8D4CB]">{ep.direcaoDeCamera}</p>
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-medium text-[#9C9A93]">
                            Pergunta para comentários
                          </h4>
                          <p className="leading-relaxed text-[#D8D4CB] italic">
                            "{ep.perguntaParaComentarios}"
                          </p>
                        </div>
                      </div>

                      {/* Dramatic Scenes (Diretriz 14) */}
                      {ep.cenasDramaticas && ep.cenasDramaticas.length > 0 && (
                        <div className="space-y-3 border-t border-white/10 pt-5">
                          <h4 className="text-xs font-medium text-[#D4A14B]">
                            Estrutura dramática (cenas, diálogos e consequências)
                          </h4>
                          <div className="divide-y divide-white/10 rounded-md border border-white/10 bg-[#0E0E10]">
                            {ep.cenasDramaticas.map((scene) => (
                              <div
                                key={scene.cena}
                                className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs leading-relaxed"
                              >
                                <div className="lg:col-span-3 space-y-0.5">
                                  <p className="font-semibold text-[#F4F1EA]">{scene.cena}</p>
                                  <p className="font-mono text-[11px] text-[#9C9A93]">
                                    {scene.localEMomento}
                                  </p>
                                </div>
                                <div className="lg:col-span-4 text-[#D8D4CB]">
                                  {scene.acaoEProgressao}
                                </div>
                                <div className="lg:col-span-3 italic text-[#F4F1EA]">
                                  {scene.dialogoChave}
                                </div>
                                <div className="lg:col-span-2 text-[#9C9A93]">
                                  {scene.consequencia}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Script Generation Trigger */}
                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                        <p className="text-xs text-[#9C9A93]">
                          Decupagem pronta para gravar ou transformar em prompts de vídeo corte a
                          corte.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => handleGenerateEpisodeScript(ep.numero, 'local')}
                            className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            {isGenerating ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Gerando roteiro...
                              </>
                            ) : (
                              <>
                                <Film className="h-3.5 w-3.5" />
                                {ep.roteiroDecupado
                                  ? 'Regerar Decupagem (Motor Local · 0s)'
                                  : 'Decupar Roteiro (Motor Local · 0s)'}
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => handleGenerateEpisodeScript(ep.numero, 'hibrido')}
                            className="inline-flex items-center gap-2 rounded-md border border-white/20 px-3.5 py-2 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            Decupar com IA (Opcional)
                          </button>
                        </div>
                      </div>

                      {/* Shot-by-shot Breakdown */}
                      {ep.roteiroDecupado && ep.roteiroDecupado.length > 0 && (
                        <div className="overflow-x-auto rounded-md border border-white/10 bg-[#0E0E10]">
                          <table className="w-full min-w-[680px] text-left text-xs">
                            <thead className="border-b border-white/10 text-[#9C9A93]">
                              <tr>
                                <th className="py-3 px-4 font-medium">Tempo</th>
                                <th className="py-3 px-4 font-medium">Plano & Câmera</th>
                                <th className="py-3 px-4 font-medium">Ação & Cor</th>
                                <th className="py-3 px-4 font-medium">Áudio / SFX</th>
                                <th className="py-3 px-4 font-medium">Fala / Narração</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 align-top">
                              {ep.roteiroDecupado.map((beat, bIdx) => (
                                <tr key={`${beat.tempo}-${bIdx}`}>
                                  <td className="py-3.5 px-4 font-mono tabular-nums text-[#D4A14B] whitespace-nowrap">
                                    {beat.tempo}
                                  </td>
                                  <td className="py-3.5 px-4 text-[#D8D4CB] leading-relaxed">
                                    {beat.planoECamera}
                                  </td>
                                  <td className="py-3.5 px-4 text-[#E4E0D8] leading-relaxed">
                                    {beat.acaoECor}
                                  </td>
                                  <td className="py-3.5 px-4 text-[#9C9A93] leading-relaxed">
                                    {beat.audioESfx}
                                  </td>
                                  <td className="py-3.5 px-4 text-[#F4F1EA] leading-relaxed">
                                    {beat.falaOuNarracao}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: SOM & TRILHA */}
      {activeTab === 'som' && (
        <div className="space-y-8">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#D4A14B]">06. Identidade Sensorial</p>
            <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
              Som, silêncio e voz de narração
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Tema musical principal</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">
                {bible.som.temaMusicalPrincipal}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Instrumentação assinatura</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">
                {bible.som.instrumentacaoAssinatura}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Assinatura sonora do poder</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">
                {bible.som.assinaturaSonoraDoPoder}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Uso dramático do silêncio</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">{bible.som.usoDoSilencio}</p>
            </div>
            <div className="md:col-span-2 rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Direção de voz e narração</h3>
              <p className="text-sm leading-relaxed text-[#F4F1EA]">
                {bible.som.direcaoDeVozENarracao}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: PROMPTS MESTRES */}
      {activeTab === 'prompts' && (
        <div className="space-y-8">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#D4A14B]">07. Prompts Mestres Prontos</p>
            <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
              Copie e cole sem perder a coerência da obra
            </h2>
          </div>

          <div className="space-y-6">
            {bible.prompts.map((pr) => (
              <article
                key={pr.id}
                className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#D4A14B]">{pr.ferramentaIdeal}</p>
                    <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {pr.titulo}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(pr.promptCompleto, `prompt-${pr.id}`)}
                    className="inline-flex items-center gap-2 rounded-md bg-[#F4F1EA] px-4 py-2 text-xs font-semibold text-[#0E0E10] transition-colors hover:bg-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedToken === `prompt-${pr.id}` ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar prompt
                      </>
                    )}
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-[#9C9A93]">
                  <strong className="text-[#D8D4CB] font-medium">Objetivo:</strong> {pr.objetivo}
                  {' · '}
                  <strong className="text-[#D8D4CB] font-medium">Bloqueia:</strong>{' '}
                  {pr.errosBloqueados}
                </p>

                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#F4F1EA] bg-[#0E0E10] rounded-md border border-white/10 p-4 overflow-x-auto">
                  {pr.promptCompleto}
                </pre>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
