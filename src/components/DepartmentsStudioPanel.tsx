import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Layers,
  Loader2,
  MapPin,
  Scissors,
  Search,
  Shirt,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  DepartmentDiscipline,
  DesignResearchPacket,
  FranchiseBible,
  FullCastMember,
  HairStyleProfile,
  WardrobeCategory,
} from '../types';
import {
  ENVIRONMENT_CATALOG_FULL,
  FULL_CAST_CATALOG,
  HAIR_CATALOG_GLOBAL,
  WARDROBE_CATALOG_FULL,
} from '../data/ultimaTelaDepartments';
import { ensureStudioState } from '../utils/studioVersioning';
import { badgeToneClasses, computeDepartmentsBadge } from '../utils/statusBadges';

export type DepartmentSubTab = 'elenco' | 'cabelo' | 'trajes' | 'ambiente' | 'pipeline';

interface DepartmentsStudioPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
  initialSubTab?: DepartmentSubTab;
}

const SUBTABS: Array<{ id: DepartmentSubTab; label: string; Icon: typeof Users }> = [
  { id: 'elenco', label: 'Todos os Personagens (16)', Icon: Users },
  { id: 'cabelo', label: 'Depto. de Cabelo (12)', Icon: Scissors },
  { id: 'trajes', label: 'Depto. de Trajes (15)', Icon: Shirt },
  { id: 'ambiente', label: 'Depto. de Ambiente (8)', Icon: MapPin },
  { id: 'pipeline', label: 'Pesquisa → Design IA', Icon: Sparkles },
];

const CAST_CAT_LABELS: Record<'todos' | FullCastMember['categoria'], string> = {
  todos: 'Todos (16)',
  protagonista: 'Protagonistas (5)',
  antagonista: 'Antagonista (1)',
  aliado_comunidade: 'Comunidades & Aliados (5)',
  culto_desertores: 'Culto & Desertores (2)',
  civil_antagonico: 'Civis & Oposição',
  memoria_nucleo: 'Núcleo & Memória (3)',
};

const HAIR_TEXTURE_FILTERS: Array<'Todos' | HairStyleProfile['curvaturaTextura']> = [
  'Todos',
  '1A-1C Liso',
  '2A-2C Ondulado',
  '3A-3C Cacheado',
  '4A-4C Crespo',
  'Grisalho / Misto',
];

const WARDROBE_CAT_LABELS: Record<'todos' | WardrobeCategory, string> = {
  todos: 'Todos os Trajes (15)',
  padronizado_comunidade: 'Padronizados de Comunidade',
  casual_familiar: 'Casuais & Família',
  rasgado_remendado: 'Rasgados & Remendados',
  heroico_evolucao: 'Heroicos I–III (Protagonistas)',
  torre_antagonista: 'Torre & Culto dos Polidos',
};

const PIPELINE_DEPT_LABELS: Array<{
  id: Exclude<DepartmentDiscipline, 'incoerencia'>;
  label: string;
  placeholder: string;
}> = [
  {
    id: 'trajes',
    label: 'Departamento de Trajes',
    placeholder: 'Ex: Roupas padronizadas dos Barqueiros do Rio para chuva intensa sem plástico novo.',
  },
  {
    id: 'cabelo',
    label: 'Departamento de Cabelo Global',
    placeholder: 'Ex: Penteados práticos com tranças e argolas de osso para escaladoras no vento do viaduto.',
  },
  {
    id: 'ambiente',
    label: 'Departamento de Ambiente & Clima',
    placeholder: 'Ex: Estufa hidropônica improvisada dentro de vagão de metrô com luz natural e hera.',
  },
  {
    id: 'design',
    label: 'Direção de Design Geral',
    placeholder: 'Ex: Identidade visual dos estandartes tecidos à mão das 5 comunidades.',
  },
  {
    id: 'tecnologia',
    label: 'Tecnologia Pós-Pulso',
    placeholder: 'Ex: Como funciona um telégrafo mecânico de polias ou lanterna a óleo de soja sem bateria.',
  },
  {
    id: 'som',
    label: 'Som & Paisagem Acústica',
    placeholder: 'Ex: Acústica real de metal enferrujado e gotejamento dentro de estação alagada.',
  },
  {
    id: 'personagens',
    label: 'Psicologia & Elenco Secundário',
    placeholder: 'Ex: Gestos e postura corporal de jovens que cresceram 3 meses sem celular.',
  },
];

export function DepartmentsStudioPanel({
  bible,
  onUpdateBible,
  initialSubTab = 'elenco',
}: DepartmentsStudioPanelProps) {
  const [subTab, setSubTab] = useState<DepartmentSubTab>(initialSubTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filters
  const [castFilter, setCastFilter] = useState<'todos' | FullCastMember['categoria']>('todos');
  const [castSearch, setCastSearch] = useState('');
  const [hairFilter, setHairFilter] = useState<'Todos' | HairStyleProfile['curvaturaTextura']>('Todos');
  const [wardrobeFilter, setWardrobeFilter] = useState<'todos' | WardrobeCategory>('todos');

  // Chained AI Research -> Design state
  const [pipelineDept, setPipelineDept] =
    useState<Exclude<DepartmentDiscipline, 'incoerencia'>>('trajes');
  const [pipelinePedido, setPipelinePedido] = useState('');
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  const studio = ensureStudioState(bible);
  const savedPackets = studio.pesquisasDesign || [];

  const hairMap = useMemo(
    () => new Map(HAIR_CATALOG_GLOBAL.map((h) => [h.id, h])),
    []
  );
  const wardrobeMap = useMemo(
    () => new Map(WARDROBE_CATALOG_FULL.map((w) => [w.id, w])),
    []
  );

  const filteredCast = useMemo(() => {
    const q = castSearch.trim().toLowerCase();
    return FULL_CAST_CATALOG.filter((m) => {
      if (castFilter !== 'todos' && m.categoria !== castFilter) return false;
      if (!q) return true;
      return (
        m.nome.toLowerCase().includes(q) ||
        m.comunidadeOuAfiliacao.toLowerCase().includes(q) ||
        m.papelNarrativo.toLowerCase().includes(q) ||
        m.tracosFisicosERosto.toLowerCase().includes(q)
      );
    });
  }, [castFilter, castSearch]);

  const filteredHair = useMemo(() => {
    if (hairFilter === 'Todos') return HAIR_CATALOG_GLOBAL;
    return HAIR_CATALOG_GLOBAL.filter((h) => h.curvaturaTextura === hairFilter);
  }, [hairFilter]);

  const filteredWardrobe = useMemo(() => {
    if (wardrobeFilter === 'todos') return WARDROBE_CATALOG_FULL;
    return WARDROBE_CATALOG_FULL.filter((w) => w.categoria === wardrobeFilter);
  }, [wardrobeFilter]);

  const handleCopy = (text: string, token: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(token);
    setTimeout(() => setCopiedId((prev) => (prev === token ? null : prev)), 2000);
  };

  const handleRunPipeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pipelinePedido.trim().length < 5) return;
    setPipelineLoading(true);
    setPipelineError(null);
    try {
      const resp = await fetch('/api/v1/departments/research-to-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          departamento: pipelineDept,
          pedido: pipelinePedido.trim(),
        }),
      });
      const payload = await resp.json();
      if (!resp.ok) {
        throw new Error(payload?.error?.message || payload?.error || 'Falha no pipeline Pesquisa → Design.');
      }
      const packet = payload.packet as DesignResearchPacket;
      const nextStudio = ensureStudioState(bible);
      nextStudio.pesquisasDesign = [packet, ...(nextStudio.pesquisasDesign || [])].slice(0, 30);
      onUpdateBible({
        ...bible,
        atualizadoEm: new Date().toISOString(),
        studio: nextStudio,
      });
      setPipelinePedido('');
    } catch (err) {
      setPipelineError(err instanceof Error ? err.message : 'Erro ao executar cadeia Pesquisa → Design.');
    } finally {
      setPipelineLoading(false);
    }
  };

  const activePlaceholder =
    PIPELINE_DEPT_LABELS.find((d) => d.id === pipelineDept)?.placeholder ||
    'Descreva o elemento visual ou técnico que deseja pesquisar e especificar...';

  return (
    <div className="space-y-8">
      <div className="space-y-2 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-medium text-[#D4A14B]">Departamentos Criativos & Referências</p>
          {(() => {
            const badge = computeDepartmentsBadge(bible);
            return (
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-mono ${badgeToneClasses(badge.tone)}`}
              >
                {badge.label}
              </span>
            );
          })()}
        </div>
        <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
          Elenco Completo, Cabelos Globais, Trajes, Ambientes & Design IA
        </h2>
        <p className="text-sm leading-relaxed text-[#9C9A93]">
          Tudo que faltava além dos 2 trajes principais: todos os 16 personagens nomeados, 12 texturas reais de cabelo humano (1A a 4C + grisalho), roupas padronizadas de comunidade, casuais de família, roupas rasgadas e o pipeline real onde o Pesquisador IA busca na web e o Designer IA conclui com revisão.
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        {SUBTABS.map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-[#D4A14B] bg-[#D4A14B]/15 text-[#F4F1EA]'
                  : 'border-white/10 bg-[#161619] text-[#9C9A93] hover:text-[#F4F1EA] hover:border-white/25'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#D4A14B]" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBTAB 1: TODOS OS PERSONAGENS (16) */}
      {subTab === 'elenco' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CAST_CAT_LABELS) as Array<'todos' | FullCastMember['categoria']>).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCastFilter(cat)}
                  className={`rounded border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                    castFilter === cat
                      ? 'border-[#D4A14B] bg-[#D4A14B] text-[#0E0E10] font-semibold'
                      : 'border-white/10 bg-[#161619] text-[#D8D4CB] hover:border-white/25'
                  }`}
                >
                  {CAST_CAT_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="h-3.5 w-3.5 text-[#9C9A93] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={castSearch}
                onChange={(e) => setCastSearch(e.target.value)}
                placeholder="Buscar nome, comunidade ou função..."
                className="w-full rounded-md border border-white/15 bg-[#0E0E10] pl-8 pr-3 py-2 text-xs text-[#F4F1EA] placeholder:text-[#9C9A93]/70 focus:border-[#D4A14B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredCast.map((member) => {
              const hair = hairMap.get(member.cabeloId);
              const linkedWardrobes = member.trajeIds
                .map((id) => wardrobeMap.get(id))
                .filter(Boolean);
              return (
                <article
                  key={member.id}
                  className="rounded-lg border border-white/10 bg-[#161619] overflow-hidden flex flex-col"
                >
                  <div className="h-1 w-full" style={{ backgroundColor: member.corAssinaturaHex }} />
                  <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                      <div className="space-y-1">
                        <p className="text-[11px] font-mono text-[#D4A14B]">
                          {member.comunidadeOuAfiliacao} · {member.idadeAparente}
                        </p>
                        <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                          {member.nome}
                        </h3>
                        <p className="text-xs text-[#9C9A93]">{member.papelNarrativo}</p>
                      </div>
                      <span className="font-mono text-[11px] text-[#D8D4CB] border border-white/10 rounded px-2 py-1 shrink-0">
                        {member.corAssinaturaHex}
                      </span>
                    </div>

                    <dl className="space-y-2.5 text-xs flex-1">
                      <div>
                        <dt className="text-[#9C9A93]">Rosto & traços travados</dt>
                        <dd className="text-[#E4E0D8] leading-relaxed">{member.tracosFisicosERosto}</dd>
                      </div>
                      <div>
                        <dt className="text-[#9C9A93]">Motivação / Ferida</dt>
                        <dd className="text-[#D8D4CB] leading-relaxed">{member.feridaOuMotivacao}</dd>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="rounded border border-white/10 bg-[#0E0E10] p-2.5">
                          <dt className="text-[11px] text-[#D4A14B]">Cabelo vinculado</dt>
                          <dd className="text-[#F4F1EA] mt-0.5">
                            {hair ? `${hair.nomeEstilo} (${hair.curvaturaTextura})` : member.cabeloId}
                          </dd>
                        </div>
                        <div className="rounded border border-white/10 bg-[#0E0E10] p-2.5">
                          <dt className="text-[11px] text-[#D4A14B]">Aparições & Estado</dt>
                          <dd className="text-[#E4E0D8] mt-0.5">
                            {member.apareceNosEpisodios.join(', ')} · {member.estadoCronologico}
                          </dd>
                        </div>
                      </div>
                      <div>
                        <dt className="text-[#9C9A93]">Trajes vinculados</dt>
                        <dd className="text-[#E4E0D8]">
                          {linkedWardrobes.length > 0
                            ? linkedWardrobes.map((w) => w!.nome).join(' · ')
                            : 'Sem traje vinculado'}
                        </dd>
                      </div>
                    </dl>

                    <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] text-[#9C9A93] truncate">
                        {member.promptVisualLock2D}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(member.promptVisualLock2D, `cast-${member.id}`)}
                        className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1.5 text-[11px] text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer shrink-0"
                      >
                        {copiedId === `cast-${member.id}` ? (
                          <>
                            <Check className="h-3 w-3 text-[#7DB88E]" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copiar Lock 2D
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 2: DEPARTAMENTO DE CABELO GLOBAL */}
      {subTab === 'cabelo' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-1.5">
            {HAIR_TEXTURE_FILTERS.map((tex) => (
              <button
                key={tex}
                type="button"
                onClick={() => setHairFilter(tex)}
                className={`rounded border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                  hairFilter === tex
                    ? 'border-[#D4A14B] bg-[#D4A14B] text-[#0E0E10] font-semibold'
                    : 'border-white/10 bg-[#161619] text-[#D8D4CB] hover:border-white/25'
                }`}
              >
                {tex}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredHair.map((hair) => (
              <article
                key={hair.id}
                className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <p className="font-mono text-[11px] text-[#D4A14B]">{hair.curvaturaTextura}</p>
                    <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                      {hair.nomeEstilo}
                    </h3>
                    <p className="text-xs text-[#9C9A93]">{hair.origemHumanaEComunidade}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {hair.paletaTomHex.map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="h-5 w-5 rounded border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-[#9C9A93]">Quem usa</dt>
                    <dd className="text-[#F4F1EA]">{hair.personagensAssociados.join(', ')}</dd>
                  </div>
                  <div>
                    <dt className="text-[#9C9A93]">Manutenção pós-Pulso (sem energia elétrica)</dt>
                    <dd className="text-[#D8D4CB] leading-relaxed">{hair.manutencaoPosPulso}</dd>
                  </div>
                  <div>
                    <dt className="text-[#9C9A93]">Reação à neblina, chuva e fogo</dt>
                    <dd className="text-[#D8D4CB] leading-relaxed">{hair.efeitoClimaEUmidade}</dd>
                  </div>
                  <div>
                    <dt className="text-[#9C9A93]">Função cultural ou tática</dt>
                    <dd className="text-[#E4E0D8] leading-relaxed">{hair.significadoCulturalOuTatico}</dd>
                  </div>
                </dl>

                <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] text-[#9C9A93] truncate">
                    {hair.promptKling2D}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(hair.promptKling2D, `hair-${hair.id}`)}
                    className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1.5 text-[11px] text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer shrink-0"
                  >
                    {copiedId === `hair-${hair.id}` ? (
                      <>
                        <Check className="h-3 w-3 text-[#7DB88E]" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Prompt 2D
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: DEPARTAMENTO DE TRAJES (15) */}
      {subTab === 'trajes' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(WARDROBE_CAT_LABELS) as Array<'todos' | WardrobeCategory>).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setWardrobeFilter(cat)}
                className={`rounded border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                  wardrobeFilter === cat
                    ? 'border-[#D4A14B] bg-[#D4A14B] text-[#0E0E10] font-semibold'
                    : 'border-white/10 bg-[#161619] text-[#D8D4CB] hover:border-white/25'
                }`}
              >
                {WARDROBE_CAT_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredWardrobe.map((item) => (
              <article
                key={item.id}
                className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <p className="font-mono text-[11px] text-[#D4A14B]">
                      {WARDROBE_CAT_LABELS[item.categoria]} · {item.comunidadeOuUso}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                      {item.nome}
                    </h3>
                    <p className="text-xs text-[#9C9A93]">Veste: {item.quemVeste.join(', ')}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.paletaHex.map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="h-5 w-5 rounded border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-[#9C9A93]">Materiais e construção</dt>
                    <dd className="text-[#E4E0D8] leading-relaxed">{item.aparenciaEMateriais}</dd>
                  </div>
                  <div>
                    <dt className="text-[#9C9A93]">Desgaste, rasgos e remendos</dt>
                    <dd className="text-[#D8D4CB] leading-relaxed">{item.desgasteERemendos}</dd>
                  </div>
                  <div>
                    <dt className="text-[#9C9A93]">Clima & funcionalidade em cena</dt>
                    <dd className="text-[#D8D4CB] leading-relaxed">{item.climaEFuncionalidade}</dd>
                  </div>
                  <div className="rounded border border-[#D4A14B]/30 bg-[#0E0E10] p-2.5">
                    <dt className="text-[11px] text-[#D4A14B]">Regra obrigatória de continuidade</dt>
                    <dd className="text-[#F4F1EA] mt-0.5 leading-relaxed">{item.regraContinuidade}</dd>
                  </div>
                </dl>

                <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] text-[#9C9A93] truncate">
                    {item.promptKling2D}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.promptKling2D, `ward-${item.id}`)}
                    className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1.5 text-[11px] text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer shrink-0"
                  >
                    {copiedId === `ward-${item.id}` ? (
                      <>
                        <Check className="h-3 w-3 text-[#7DB88E]" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Prompt 2D
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 4: DEPARTAMENTO DE AMBIENTE & CLIMA */}
      {subTab === 'ambiente' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {ENVIRONMENT_CATALOG_FULL.map((env) => (
            <article
              key={env.id}
              className="rounded-lg border border-white/10 bg-[#161619] p-5 space-y-3.5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p className="font-mono text-[11px] text-[#D4A14B]">
                    {env.episodiosRelacionados.join(', ')}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">{env.nome}</h3>
                  <p className="text-xs text-[#9C9A93]">{env.climaUmidadeTemperatura}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {env.iluminacaoEPaletaHex.map((hex) => (
                    <span
                      key={hex}
                      title={hex}
                      className="h-5 w-5 rounded border border-white/20"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <dl className="space-y-2 text-xs">
                <div>
                  <dt className="text-[#9C9A93]">Arquitetura & materiais</dt>
                  <dd className="text-[#E4E0D8] leading-relaxed">{env.arquiteturaEMateriais}</dd>
                </div>
                <div>
                  <dt className="text-[#9C9A93]">Flora, hera & retomada natural</dt>
                  <dd className="text-[#D8D4CB] leading-relaxed">{env.floraHeraERetomada}</dd>
                </div>
                <div>
                  <dt className="text-[#9C9A93]">Camada acústica e silêncios</dt>
                  <dd className="text-[#D8D4CB] leading-relaxed">{env.acusticaESilencio}</dd>
                </div>
                <div>
                  <dt className="text-[#D4A14B]">Enquadramento vertical 9:16</dt>
                  <dd className="text-[#F4F1EA] leading-relaxed">{env.regraTercoInferior9x16}</dd>
                </div>
                <div className="rounded border border-[#E07A6B]/30 bg-[#0E0E10] p-2.5">
                  <dt className="text-[11px] text-[#E07A6B]">Proibido neste cenário</dt>
                  <dd className="text-[#F4CFC9] mt-0.5">{env.elementosProibidos.join(' · ')}</dd>
                </div>
              </dl>

              <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[#9C9A93] truncate">
                  {env.promptCenario2D}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(env.promptCenario2D, `env-${env.id}`)}
                  className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1.5 text-[11px] text-[#F4F1EA] hover:border-[#D4A14B] cursor-pointer shrink-0"
                >
                  {copiedId === `env-${env.id}` ? (
                    <>
                      <Check className="h-3 w-3 text-[#7DB88E]" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Prompt 2D
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* SUBTAB 5: PIPELINE PESQUISA -> DESIGN -> REVISAO -> CONCLUSAO */}
      {subTab === 'pipeline' && (
        <div className="space-y-8">
          <form
            onSubmit={handleRunPipeline}
            className="rounded-lg border border-[#D4A14B]/40 bg-[#161619] p-6 space-y-5"
          >
            <div className="space-y-1">
              <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Cadeia Real: Pesquisador Web IA → Especialista de Design → Revisão Final
              </h3>
              <p className="text-xs leading-relaxed text-[#9C9A93]">
                1) O Pesquisador IA consulta o Google Search Grounding por fatos reais, tecidos, texturas capilares ou engenharia. 2) O departamento escolhido lê apenas as fontes verificadas. 3) Continuidade + Diversidade aprovam e geram o prompt 2D travado.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-[#D8D4CB] font-medium">Departamento solicitante</label>
                <select
                  value={pipelineDept}
                  onChange={(e) =>
                    setPipelineDept(e.target.value as Exclude<DepartmentDiscipline, 'incoerencia'>)
                  }
                  disabled={pipelineLoading}
                  className="w-full rounded-md border border-white/15 bg-[#0E0E10] px-3 py-2.5 text-xs text-[#F4F1EA] focus:border-[#D4A14B] focus:outline-none"
                >
                  {PIPELINE_DEPT_LABELS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs text-[#D8D4CB] font-medium">
                  Pedido criativo ou dúvida técnica para pesquisar e projetar
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={pipelinePedido}
                    onChange={(e) => setPipelinePedido(e.target.value)}
                    disabled={pipelineLoading}
                    placeholder={activePlaceholder}
                    className="flex-1 rounded-md border border-white/15 bg-[#0E0E10] px-3.5 py-2.5 text-xs text-[#F4F1EA] placeholder:text-[#9C9A93]/70 focus:border-[#D4A14B] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={pipelineLoading || pipelinePedido.trim().length < 5}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#D4A14B] px-5 py-2.5 text-xs font-semibold text-[#0E0E10] hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {pipelineLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Pesquisando & Revisando...
                      </>
                    ) : (
                      <>
                        <Layers className="h-3.5 w-3.5" />
                        Executar Pipeline IA
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {pipelineError && (
              <div className="rounded border border-[#E07A6B]/40 bg-[#E07A6B]/10 p-3 text-xs text-[#F4CFC9]">
                {pipelineError}
              </div>
            )}
          </form>

          {savedPackets.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#161619] p-6 text-center text-xs text-[#9C9A93]">
              Nenhuma cadeia Pesquisa → Design executada ainda. Envie um pedido acima para registrar referências reais e prompts aprovados neste projeto.
            </div>
          ) : (
            <div className="space-y-6">
              {savedPackets.map((pkt) => (
                <article
                  key={pkt.id}
                  className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4A14B]">
                        {pkt.departamento} · {new Date(pkt.criadoEm).toLocaleString('pt-BR')}
                      </span>
                      <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                        {pkt.temaPesquisa}
                      </h4>
                      <p className="text-xs text-[#9C9A93]">Pedido: "{pkt.pedido}"</p>
                    </div>
                    <span
                      className={`font-mono text-xs px-2.5 py-1 rounded border shrink-0 ${
                        pkt.revisaoFinal?.aprovadoPorContinuidadeEDiversidade
                          ? 'border-[#7DB88E]/40 bg-[#7DB88E]/10 text-[#7DB88E]'
                          : pkt.revisaoFinal
                            ? 'border-[#D4A14B]/40 bg-[#D4A14B]/10 text-[#D4A14B]'
                            : 'border-white/15 bg-white/5 text-[#9C9A93]'
                      }`}
                    >
                      {pkt.revisaoFinal?.aprovadoPorContinuidadeEDiversidade
                        ? 'APROVADO · CONTINUIDADE & DIVERSIDADE'
                        : pkt.revisaoFinal
                          ? 'EM REVISÃO TÉCNICA'
                          : 'sem dados'}
                    </span>
                  </div>

                  {/* 3-step Chain */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                    {/* Stage 1: Research */}
                    <div className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-3">
                      <p className="font-mono text-[11px] text-[#7DB3D4] flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5" />
                        1. Pesquisa Verificada ({pkt.pesquisaVerificada.groundingAtivo ? 'Web Ativa' : 'Síntese Factual'})
                      </p>
                      <p className="text-[#E4E0D8] leading-relaxed">{pkt.pesquisaVerificada.sintese}</p>
                      {pkt.pesquisaVerificada.fatosReais.length > 0 && (
                        <ul className="space-y-2 border-t border-white/10 pt-2">
                          {pkt.pesquisaVerificada.fatosReais.slice(0, 4).map((f, i) => (
                            <li key={i} className="text-[#D8D4CB] leading-relaxed">
                              <strong className="text-[#F4F1EA]">Fato:</strong> {f.fato}{' '}
                              <span className="text-[#9C9A93]">({f.fonte})</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {pkt.pesquisaVerificada.fontesWeb.length > 0 && (
                        <div className="border-t border-white/10 pt-2 space-y-1">
                          <p className="text-[11px] text-[#9C9A93]">Fontes reais indexadas:</p>
                          {pkt.pesquisaVerificada.fontesWeb.slice(0, 4).map((s) => (
                            <a
                              key={s.url}
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block truncate text-[11px] text-[#7DB3D4] hover:underline"
                            >
                              {s.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Stage 2: Design */}
                    <div className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-3">
                      <p className="font-mono text-[11px] text-[#D4A14B]">
                        2. Decisão de Design & Especificação
                      </p>
                      <p className="text-[#F4F1EA] font-medium leading-relaxed">
                        {pkt.parecerDesign.decisaoEstetica}
                      </p>
                      <p className="text-[#D8D4CB] leading-relaxed">
                        {pkt.parecerDesign.especificacaoDetalhada}
                      </p>
                      <p className="text-[#9C9A93] leading-relaxed border-t border-white/10 pt-2">
                        Paleta & Cânone: {pkt.parecerDesign.coerenciaComPaletaECanone}
                      </p>
                    </div>

                    {/* Stage 3: Final Review + Prompt */}
                    <div className="rounded border border-white/10 bg-[#0E0E10] p-4 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <p className="font-mono text-[11px] text-[#7DB88E]">
                          3. Conclusão & Prompt 2D Travado
                        </p>
                        <p className="text-[#E4E0D8] leading-relaxed">
                          {pkt.revisaoFinal.conclusaoExecutiva}
                        </p>
                        {pkt.parecerDesign.alertasEvitados.length > 0 && (
                          <p className="text-[11px] text-[#9C9A93]">
                            Erros bloqueados: {pkt.parecerDesign.alertasEvitados.join(' · ')}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2 border-t border-white/10 pt-2">
                        <pre className="whitespace-pre-wrap font-mono text-[11px] text-[#F4F1EA] bg-[#161619] rounded p-2.5 border border-white/10">
                          {pkt.revisaoFinal.promptPronto2D}
                        </pre>
                        <button
                          type="button"
                          onClick={() => handleCopy(pkt.revisaoFinal.promptPronto2D, `pkt-${pkt.id}`)}
                          className="inline-flex items-center gap-1.5 rounded bg-[#F4F1EA] px-3 py-1.5 text-[11px] font-semibold text-[#0E0E10] hover:bg-[#D4A14B] cursor-pointer"
                        >
                          {copiedId === `pkt-${pkt.id}` ? (
                            <>
                              <Check className="h-3 w-3" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copiar Prompt Aprovado
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
