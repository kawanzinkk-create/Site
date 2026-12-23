import { useState } from 'react';
import { BookOpen, Check, Copy, Download, Loader2, PenLine } from 'lucide-react';
import type { ChronicleSection, CommunityChapter, FranchiseBible } from '../types';
import { optionalAuthFetch } from '../lib/firebase';
import { createSnapshot, ensureStudioState } from '../utils/studioVersioning';
import { downloadMarkdownFile } from '../utils/exportMarkdown';

interface ChroniclePanelProps {
  bible: FranchiseBible;
  onUpdateBible: (
    updated: FranchiseBible,
    opts?: { skipCloudSave?: boolean; serverVersion?: number }
  ) => void;
}

const DEFAULT_COMMUNITY_BLUEPRINTS: CommunityChapter[] = [
  {
    id: 'indigenas',
    numero: '01',
    comunidade: 'Povos Indígenas & Originários',
    titulo: 'Os Guardiões da Raiz Antiga',
    epigrafe: 'Quando as máquinas silenciam, resta ouvir quem sempre soube conversar com a terra.',
    feridaReal:
      'Territórios e memórias silenciados por séculos de pressa, lucro e descaso.',
    apoioEForca:
      'Sabedoria coletiva da natureza, cuidado com a água, alimentos, cura e orientação espacial.',
    papelNaHistoria:
      'Tornam-se mestres e protetores essenciais na travessia do mundo sem tecnologia.',
  },
  {
    id: 'lgbt',
    numero: '02',
    comunidade: 'Comunidade LGBT+',
    titulo: 'A Casa das Lanternas Abertas',
    epigrafe: 'Quem aprendeu a amar sem permissão sabe como manter uma casa quente no inverno.',
    feridaReal:
      'Rejeição, insegurança construída por padrões externos e a dor antiga de precisar se esconder.',
    apoioEForca:
      'Famílias escolhidas, acolhimento incondicional, arte, cuidado mútuo e espaços seguros.',
    papelNaHistoria:
      'Resistem à uniformização fria e acolhem quem retorna ferido dos conflitos.',
  },
  {
    id: 'negras-perifericas',
    numero: '03',
    comunidade: 'Comunidades Negras & Periféricas',
    titulo: 'O Quintal de Ferro e Pão',
    epigrafe: 'Quem sempre criou beleza com pouco é quem ensina o mundo novo a ficar de pé.',
    feridaReal:
      'Injustiças estruturais, exaustão e desigualdade herdadas da era do dinheiro e das aparências.',
    apoioEForca:
      'Mutirões, engenho artesanal, cozinha compartilhada, música e laços fortes de vizinhança.',
    papelNaHistoria:
      'Erguem a base física e moral da reconstrução com solidariedade concreta.',
  },
  {
    id: 'idosos-pcd',
    numero: '04',
    comunidade: 'Idosos, Pessoas com Deficiência & Outras Minorias',
    titulo: 'A Roda dos Passos Calmos',
    epigrafe: 'Sem a pressa das telas, cada memória e cada corpo ganham o seu verdadeiro valor.',
    feridaReal:
      'Descarte social e invisibilidade em uma época obcecada por produtividade e perfeição estética.',
    apoioEForca:
      'Ofícios manuais esquecidos, escuta paciente, acessibilidade criada em conjunto e estratégia.',
    papelNaHistoria:
      'Preservam a memória do que importa e desenham formas de sobrevivência mais humanas.',
  },
];

const MAX_CHARS = 5000;

export function ChroniclePanel({ bible, onUpdateBible }: ChroniclePanelProps) {
  const [selectedId, setSelectedId] = useState<string>('geral');
  const [instruction, setInstruction] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const chronicle: ChronicleSection | undefined = bible.cronica;
  const chapters: CommunityChapter[] =
    chronicle?.capitulosComunidades && chronicle.capitulosComunidades.length > 0
      ? chronicle.capitulosComunidades
      : DEFAULT_COMMUNITY_BLUEPRINTS;

  const isGeneral = selectedId === 'geral';
  const activeCommunity = isGeneral ? undefined : chapters.find((c) => c.id === selectedId);

  const activeTitle = isGeneral
    ? chronicle?.geral.titulo || `Crônica de ${bible.tituloDaFranquia}`
    : activeCommunity?.titulo || '';
  const activeEpigraph = isGeneral
    ? chronicle?.geral.epigrafe || ''
    : activeCommunity?.epigrafe || '';
  const activeText = isGeneral ? chronicle?.geral.texto || '' : activeCommunity?.texto || '';
  const charCount = activeText.length;

  const paragraphs = activeText
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDownloadCurrent = () => {
    if (!activeText) return;
    const slug = activeTitle
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    const content = `# ${activeTitle}\n> ${activeEpigraph}\n\n${activeText}\n`;
    downloadMarkdownFile(`${slug}.md`, content);
  };

  const handleGenerate = async (
    customInstruction?: string,
    execMode: 'local' | 'hibrido' = 'local'
  ) => {
    if (isGenerating) return;
    const studio = ensureStudioState(bible);
    const cronicaGov = studio.governanca?.records.find(
      (r) => r.targetId === `cronica:${selectedId}` || r.targetId === 'pilar:cronica'
    );
    if (
      studio.travas.includes('cronica') ||
      cronicaGov?.state === 'APROVADO' ||
      cronicaGov?.state === 'EM_REVISAO'
    ) {
      setError(
        cronicaGov
          ? `Crônica (${selectedId}) protegida no estado ${cronicaGov.state}. Abra nova versão em Rascunho em Memória & Versões antes de reescrever por IA.`
          : 'O pilar Crônica está travado em Memória & Versões. Destrave antes de reescrever por IA.'
      );
      return;
    }

    setIsGenerating(true);
    setError(null);
    setNotice(null);

    try {
      const response = await optionalAuthFetch('/api/generate-chronicle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          chapterId: selectedId,
          communityMeta: activeCommunity,
          instruction: customInstruction?.trim() || '',
          mode: execMode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        const msg =
          typeof data?.error === 'string'
            ? data.error
            : data?.error?.message || 'Não foi possível escrever esta crônica agora.';
        throw new Error(msg);
      }

      const prevChronicle = JSON.stringify(bible.cronica ?? {}, null, 2);
      const nextChronicle: ChronicleSection = {
        geral: chronicle?.geral || {
          titulo: `Crônica de ${bible.tituloDaFranquia}`,
          epigrafe: '',
          texto: '',
          atualizadoEm: data.atualizadoEm,
        },
        capitulosComunidades: chapters.map((c) => ({ ...c })),
      };

      if (isGeneral) {
        nextChronicle.geral = {
          titulo: data.titulo || nextChronicle.geral.titulo,
          epigrafe: data.epigrafe || nextChronicle.geral.epigrafe,
          texto: data.texto,
          atualizadoEm: data.atualizadoEm,
        };
      } else {
        nextChronicle.capitulosComunidades = nextChronicle.capitulosComunidades.map((cap) =>
          cap.id === selectedId
            ? {
                ...cap,
                titulo: data.titulo || cap.titulo,
                epigrafe: data.epigrafe || cap.epigrafe,
                texto: data.texto,
                atualizadoEm: data.atualizadoEm,
              }
            : cap
        );
      }

      const snap = createSnapshot({
        autor: data.executionMode === 'ia' ? 'Escritor Literário IA' : 'Motor Literário Local',
        agenteId: 'editor_literario',
        alvo: 'cronica',
        resumoMudanca: `Atualizou crônica (${selectedId}): ${customInstruction?.trim() || activeTitle}`,
        conteudoAnterior: prevChronicle,
        conteudoNovo: JSON.stringify(nextChronicle, null, 2),
        aprovacao: 'pendente',
      });

      onUpdateBible({
        ...bible,
        cronica: nextChronicle,
        studio: {
          ...studio,
          versoes: [snap, ...studio.versoes].slice(0, 40),
        },
        atualizadoEm: new Date().toISOString(),
      });
      setInstruction('');
      if (data.modeNotice) {
        setNotice(data.modeNotice);
      } else if (data.executionMode === 'local') {
        setNotice('Crônica escrita pelo Motor Local com snapshot salvo em Memória & Versões.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar a crônica literária.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#D4A14B]">
            Crônica Literária · Voz de Fogueira
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
            A alma humana da história, até 5.000 caracteres
          </h2>
          <p className="text-sm leading-relaxed text-[#9C9A93]">
            Leia o prólogo completo ou escolha um dos capítulos dedicados às comunidades. Cada
            texto respeita o teto de 5.000 caracteres com prosa calorosa inspirada em{' '}
            <em className="text-[#D8D4CB]">Senhor dos Anéis</em>.
          </p>
        </div>

        {activeText && (
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-xs tabular-nums text-[#9C9A93] whitespace-nowrap">
              {charCount.toLocaleString('pt-BR')} / {MAX_CHARS.toLocaleString('pt-BR')} caracteres
            </span>
            <button
              type="button"
              onClick={() => handleCopy(`${activeTitle}\n\n${activeText}`, selectedId)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-2 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedId === selectedId ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadCurrent}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-2 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#D4A14B] hover:text-[#D4A14B] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar .md
            </button>
          </div>
        )}
      </div>

      {/* Selector: Prólogo + 4 Capítulos das Comunidades */}
      <div
        className="flex items-center gap-1 overflow-x-auto border-b border-white/10 pb-3"
        role="tablist"
        aria-label="Capítulos da crônica"
      >
        <button
          type="button"
          role="tab"
          aria-selected={isGeneral}
          onClick={() => {
            setSelectedId('geral');
            setError(null);
          }}
          className={`rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isGeneral
              ? 'bg-[#D4A14B] text-[#0E0E10]'
              : 'text-[#9C9A93] hover:bg-white/5 hover:text-[#F4F1EA]'
          }`}
        >
          Crônica Geral
        </button>

        {chapters.map((cap) => {
          const isSelected = selectedId === cap.id;
          return (
            <button
              key={cap.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedId(cap.id);
                setError(null);
              }}
              className={`rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-[#D4A14B] text-[#0E0E10]'
                  : 'text-[#9C9A93] hover:bg-white/5 hover:text-[#F4F1EA]'
              }`}
            >
              {cap.numero}. {cap.comunidade}
            </button>
          );
        })}
      </div>

      {/* Community Blueprint Summary (only on community chapters) */}
      {activeCommunity && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-white/10 pb-8 text-sm">
          <div className="space-y-1.5">
            <h3 className="text-xs font-medium text-[#D4A14B]">Ferida real honrada</h3>
            <p className="leading-relaxed text-[#E4E0D8]">{activeCommunity.feridaReal}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-medium text-[#D4A14B]">Apoio e força coletiva</h3>
            <p className="leading-relaxed text-[#E4E0D8]">{activeCommunity.apoioEForca}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-medium text-[#D4A14B]">Papel na resistência</h3>
            <p className="leading-relaxed text-[#E4E0D8]">{activeCommunity.papelNaHistoria}</p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-[#E07A6B]/40 bg-[#E07A6B]/10 px-4 py-3 text-sm text-[#F4CFC9]"
        >
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-md border border-[#7DB88E]/40 bg-[#142018] px-4 py-2.5 text-xs text-[#D8F0DF]">
          {notice}
        </div>
      )}

      {/* Book Reading Canvas */}
      {activeText ? (
        <article className="rounded-lg border border-white/10 bg-[#161619] px-6 py-10 sm:px-14 sm:py-14">
          <div className="mx-auto max-w-[65ch] space-y-8">
            <header className="space-y-3 border-b border-white/10 pb-7 text-center">
              <p className="text-xs font-medium text-[#D4A14B]">
                {isGeneral
                  ? bible.tituloDaFranquia
                  : `Capítulo ${activeCommunity?.numero} · ${activeCommunity?.comunidade}`}
              </p>
              <h3 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-[#F4F1EA]">
                {activeTitle}
              </h3>
              {activeEpigraph && (
                <p className="font-display text-base italic text-[#9C9A93] max-w-lg mx-auto">
                  {activeEpigraph}
                </p>
              )}
            </header>

            <div className="space-y-6 font-display text-[17px] sm:text-[18px] leading-[1.85] text-[#EDE9E0]">
              {paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#D4A14B]'
                      : ''
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </article>
      ) : (
        <div className="rounded-lg border border-white/10 bg-[#161619] px-6 py-14 text-center space-y-5">
          <BookOpen className="mx-auto h-7 w-7 text-[#D4A14B]" />
          <div className="mx-auto max-w-xl space-y-2">
            <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
              {isGeneral ? activeTitle : `${activeCommunity?.titulo}`}
            </h3>
            <p className="text-sm leading-relaxed text-[#9C9A93]">
              {isGeneral
                ? 'Esta franquia ainda não possui uma crônica literária escrita. Gere agora um prólogo poético completo à beira da fogueira (até 5.000 caracteres).'
                : `Este capítulo já está estruturado acima. Clique abaixo para escrever a crônica literária dedicada à comunidade ${activeCommunity?.comunidade} (até 5.000 caracteres).`}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => handleGenerate(undefined, 'local')}
              className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2.5 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Escrevendo à beira da fogueira...
                </>
              ) : (
                <>
                  <PenLine className="h-4 w-4" />
                  Escrever (Motor Local · 0s)
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => handleGenerate(undefined, 'hibrido')}
              className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Escrever com IA (Opcional)
            </button>
          </div>
        </div>
      )}

      {/* Generator / Rewriter Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleGenerate(instruction, 'local');
        }}
        className="rounded-lg border border-white/10 bg-[#161619] p-5 sm:p-6 space-y-4"
      >
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[#F4F1EA]">
            {activeText
              ? 'Reescrever ou aprofundar este texto (até 5.000 caracteres)'
              : 'Ou direcione a cena antes de escrever'}
          </h3>
          <p className="text-xs text-[#9C9A93]">
            O limite de 5.000 caracteres é travado no servidor e preserva o tom poético e humano.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            disabled={isGenerating}
            placeholder={
              isGeneral
                ? 'Ex: Aprofunde o cotidiano de cozinhar no frio e o momento em que o dinheiro perde valor.'
                : `Ex: Conte uma cena emocionante de acolhimento na noite chuvosa com a comunidade ${activeCommunity?.comunidade}.`
            }
            className="flex-1 rounded-md border border-white/15 bg-[#0E0E10] px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#9C9A93]/60 focus:border-[#D4A14B] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2.5 text-xs font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Escrevendo...
              </>
            ) : (
              'Motor Local (0s)'
            )}
          </button>
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => handleGenerate(instruction, 'hibrido')}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {activeText ? 'Reescrever com IA (Opcional)' : 'Gerar com IA (Opcional)'}
          </button>
        </div>
      </form>
    </div>
  );
}
