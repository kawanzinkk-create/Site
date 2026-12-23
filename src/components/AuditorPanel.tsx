import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AuditCategory,
  AuditFinding,
  AuditReport,
  AuditSeverity,
  FranchiseBible,
} from '../types';
import { downloadMarkdownFile } from '../utils/exportMarkdown';
import { optionalAuthFetch } from '../lib/firebase';
import { createSnapshot, ensureStudioState } from '../utils/studioVersioning';
import { GovernanceBadge } from './GovernanceBadge';

interface AuditorPanelProps {
  bible: FranchiseBible;
  onUpdateBible: (updated: FranchiseBible) => void;
}

type AuditMode = 'franquia' | 'externo';
type StatusFilter = 'todos' | AuditSeverity | 'abertos' | 'resolvidos';

const FOCUS_OPTIONS: Array<{ id: AuditCategory; label: string; desc: string }> = [
  { id: 'contradicao', label: 'Contradições', desc: 'Regras vs cenas em choque' },
  { id: 'furo', label: 'Furos de plot', desc: 'Causalidade e escala' },
  { id: 'cronologia', label: 'Cronologia & nomes', desc: 'Datas, rótulos e lacunas' },
  { id: 'linguagem', label: 'Linguagem & público', desc: 'Ritmo, clareza e voz' },
  { id: 'generico', label: 'Anti-genérico', desc: 'Clichês e soluções fáceis' },
];

const SEVERITY_ORDER: Record<AuditSeverity, number> = {
  critico: 0,
  medio: 1,
  linguagem: 2,
};

const SEVERITY_META: Record<AuditSeverity, { label: string; textClass: string; borderClass: string }> = {
  critico: {
    label: 'Crítico',
    textClass: 'text-[#E07A6B]',
    borderClass: 'border-[#E07A6B]/40',
  },
  medio: {
    label: 'Médio',
    textClass: 'text-[#D4A14B]',
    borderClass: 'border-[#D4A14B]/40',
  },
  linguagem: {
    label: 'Linguagem',
    textClass: 'text-[#7DB3D4]',
    borderClass: 'border-[#7DB3D4]/40',
  },
};

const CATEGORY_LABELS: Record<AuditCategory, string> = {
  contradicao: 'Contradição',
  furo: 'Furo de plot',
  cronologia: 'Cronologia & nomes',
  linguagem: 'Linguagem',
  generico: 'Genérico',
};

const PILLAR_LABELS: Record<string, string> = {
  mundo: '01. Mundo',
  personagens: '02. Personagens',
  trajes: '03. Trajes & Merch',
  cores: '04. Cores & Luz',
  episodios: '05. Episódios 9:16',
  som: '06. Som',
  prompts: '07. Prompts',
  cronica: 'Crônica',
  externo: 'Texto externo',
};

const SUPPORTED_AUTO_FIX_TARGETS = new Set([
  'mundo',
  'personagens',
  'trajes',
  'cores',
  'episodios',
  'som',
  'prompts',
  'cronica',
  'externo',
]);

function reportToMarkdown(report: AuditReport, title: string): string {
  const lines: string[] = [
    `# Relatório de Auditoria IA — ${title}`,
    `Modo: ${report.modo === 'externo' ? 'Texto / Roteiro Externo' : 'Franquia Ativa'}`,
    `Gerado em: ${new Date(report.geradoEm).toLocaleString('pt-BR')}`,
    '',
    '## Resumo Executivo',
    report.resumoExecutivo,
    '',
    '## Diagnóstico de Linguagem e Público',
    report.diagnosticoLinguagem,
    '',
    '## Pontos Fortes Preservados',
    ...report.pontosFortes.map((p) => `- ${p}`),
    '',
    '## Achados por Gravidade',
    '',
  ];

  const sorted = [...report.achados].sort(
    (a, b) => SEVERITY_ORDER[a.gravidade] - SEVERITY_ORDER[b.gravidade]
  );

  sorted.forEach((f, idx) => {
    lines.push(
      `### ${idx + 1}. [${SEVERITY_META[f.gravidade].label.toUpperCase()} · ${CATEGORY_LABELS[f.categoria]}] ${f.titulo}`,
      `- **Status:** ${f.status === 'aplicado' ? 'Correção aplicada' : f.status === 'dispensado' ? 'Dispensado' : 'Aberto'}`,
      `- **Onde aparece:** ${f.ondeAparece}`,
      `- **Alvo:** ${PILLAR_LABELS[f.alvoCampo || ''] || f.alvoCampo || 'Não especificado'}`,
      ...(f.trechosEmConflito.length > 0
        ? ['- **Trechos em conflito:**', ...f.trechosEmConflito.map((t) => `  - "${t}"`)]
        : []),
      `- **Explicação:** ${f.explicacao}`,
      `- **Sugestão de correção:** ${f.sugestaoCorrecao}`,
      ''
    );
  });

  return lines.join('\n');
}

export function AuditorPanel({ bible, onUpdateBible }: AuditorPanelProps) {
  const [mode, setMode] = useState<AuditMode>('franquia');
  const [focuses, setFocuses] = useState<AuditCategory[]>([
    'contradicao',
    'furo',
    'cronologia',
    'linguagem',
    'generico',
  ]);
  const [externalText, setExternalText] = useState('');
  const [compareWithCanon, setCompareWithCanon] = useState(true);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifications, setVerifications] = useState<
    Record<string, { aprovado: boolean; regressaoDetectada: boolean; parecerDetalhado: string }>
  >({});
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [externalReport, setExternalReport] = useState<AuditReport | null>(null);
  const [externalModified, setExternalModified] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeReport: AuditReport | null =
    mode === 'externo'
      ? externalReport
      : bible.ultimaAuditoria?.modo === 'franquia'
        ? bible.ultimaAuditoria
        : null;

  const sortedFindings = useMemo(() => {
    if (!activeReport) return [];
    return [...activeReport.achados].sort((a, b) => {
      const sevDiff = SEVERITY_ORDER[a.gravidade] - SEVERITY_ORDER[b.gravidade];
      if (sevDiff !== 0) return sevDiff;
      if (a.status === 'aberto' && b.status !== 'aberto') return -1;
      if (a.status !== 'aberto' && b.status === 'aberto') return 1;
      return 0;
    });
  }, [activeReport]);

  const counts = useMemo(() => {
    const list = activeReport?.achados || [];
    return {
      total: list.length,
      critico: list.filter((f) => f.gravidade === 'critico').length,
      medio: list.filter((f) => f.gravidade === 'medio').length,
      linguagem: list.filter((f) => f.gravidade === 'linguagem').length,
      abertos: list.filter((f) => f.status === 'aberto').length,
      aplicados: list.filter((f) => f.status === 'aplicado').length,
    };
  }, [activeReport]);

  const filteredFindings = useMemo(() => {
    if (statusFilter === 'todos') return sortedFindings;
    if (statusFilter === 'abertos') return sortedFindings.filter((f) => f.status === 'aberto');
    if (statusFilter === 'resolvidos') return sortedFindings.filter((f) => f.status !== 'aberto');
    return sortedFindings.filter((f) => f.gravidade === statusFilter);
  }, [sortedFindings, statusFilter]);

  const toggleFocus = (id: AuditCategory) => {
    setFocuses((prev) => {
      if (prev.includes(id)) {
        return prev.length === 1 ? prev : prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setExternalText(content);
      setUploadedFileName(file.name);
      setExternalModified(false);
      setAuditError(null);
    };
    reader.onerror = () => {
      setAuditError('Não foi possível ler o arquivo selecionado.');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleCopy = (text: string, token: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 1800);
  };

  const handleVerifyFix = async (
    finding: AuditFinding,
    execMode: 'local' | 'hibrido' = 'local'
  ) => {
    if (verifyingId) return;
    setVerifyingId(finding.id);
    setAuditError(null);
    try {
      const targetContent =
        finding.alvoCampo && finding.alvoCampo !== 'externo'
          ? JSON.stringify(bible[finding.alvoCampo as keyof FranchiseBible] ?? {}).slice(0, 7500)
          : externalText.slice(0, 7500);
      const res = await fetch('/api/studio/verify-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bible,
          originalIssue: `${finding.titulo} — ${finding.explicacao}`,
          beforeText: finding.trechosEmConflito.join('\n'),
          afterText: targetContent,
          mode: execMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha na 2ª verificação independente.');
      setVerifications((prev) => ({
        ...prev,
        [finding.id]: {
          aprovado: Boolean(data.verification?.aprovado),
          regressaoDetectada: Boolean(data.verification?.regressaoDetectada),
          parecerDetalhado: String(data.verification?.parecerDetalhado || ''),
        },
      }));
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Erro ao executar 2ª verificação.');
    } finally {
      setVerifyingId(null);
    }
  };

  const updateReport = (nextReport: AuditReport, updatedBibleFields?: Partial<FranchiseBible>) => {
    if (mode === 'externo') {
      setExternalReport(nextReport);
      return;
    }
    onUpdateBible({
      ...bible,
      ...updatedBibleFields,
      ultimaAuditoria: nextReport,
      atualizadoEm: new Date().toISOString(),
    });
  };

  const handleRunAudit = async (modeExec: 'local' | 'hibrido' = 'local') => {
    if (isAuditing) return;
    if (mode === 'externo' && externalText.trim().length < 20) {
      setAuditError('Cole ou carregue um texto com pelo menos algumas frases para iniciar a auditoria.');
      return;
    }

    setIsAuditing(true);
    setAuditError(null);
    setActionNotice(null);
    setStatusFilter('todos');

    try {
      const referenceCanon =
        mode === 'externo' && compareWithCanon
          ? {
              tituloDaFranquia: bible.tituloDaFranquia,
              regraFundamental: bible.mundo.regraFundamental,
              limiteInquebravel: bible.mundo.limiteInquebravel,
              artefatoCentral: bible.mundo.artefatoCentral,
              personagens: bible.personagens.map((p) => ({ nome: p.nome, papel: p.papel })),
              regrasFechadas: bible.canonBloco1
                ? {
                    regrasSemRosto: bible.canonBloco1.regrasSemRosto,
                    invisibilidadeAnalogica: bible.canonBloco1.invisibilidadeAnalogica,
                    nanotecnologiaCaio: bible.canonBloco1.nanotecnologiaCaio,
                    regraEmocoesCaio: bible.canonBloco1.regraEmocoesCaio,
                    limitesDeMaya: bible.canonBloco1.limitesDeMaya,
                  }
                : undefined,
              dossie18: bible.canonBloco2
                ? {
                    relacaoCaioHenrique: bible.canonBloco2.relacaoCaioHenrique,
                    regrasColossos: bible.canonBloco2.regrasColossos,
                    linhaTemporal: bible.canonBloco2.linhaTemporal,
                    hierarquiaCanon: bible.canonBloco2.hierarquiaCanon,
                  }
                : undefined,
            }
          : undefined;

      const response = await fetch('/api/audit-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          modeExec,
          bible: mode === 'franquia' ? bible : undefined,
          externalText: mode === 'externo' ? externalText : undefined,
          focuses,
          referenceCanon,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Não foi possível concluir a auditoria.');
      }

      const report = data.report as AuditReport;
      if (mode === 'externo') {
        setExternalReport(report);
      } else {
        onUpdateBible({
          ...bible,
          ultimaAuditoria: report,
          atualizadoEm: new Date().toISOString(),
        });
      }
      if (data.modeNotice) {
        setActionNotice(data.modeNotice);
      } else if (data.executionMode === 'local') {
        setActionNotice('Auditoria concluída pelo Motor Determinístico Local (0s).');
      }
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Erro ao executar a auditoria.');
    } finally {
      setIsAuditing(false);
    }
  };

  const handleApplyFix = async (
    finding: AuditFinding,
    modeExec: 'local' | 'hibrido' = 'local'
  ) => {
    if (!activeReport || applyingId) return;
    setApplyingId(finding.id);
    setAuditError(null);
    setActionNotice(null);

    try {
      const response = await optionalAuthFetch('/api/apply-audit-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: activeReport.modo,
          modeExec,
          bible: activeReport.modo === 'franquia' ? bible : undefined,
          externalText: activeReport.modo === 'externo' ? externalText : undefined,
          finding,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const msg =
          typeof data?.error === 'string'
            ? data.error
            : data?.error?.message || 'Não foi possível aplicar esta correção automaticamente.';
        throw new Error(msg);
      }

      const nextAchados = activeReport.achados.map((item) =>
        item.id === finding.id ? { ...item, status: 'aplicado' as const } : item
      );
      const nextReport: AuditReport = { ...activeReport, achados: nextAchados };

      if (data.mode === 'externo') {
        setExternalText(data.textoCorrigido);
        setExternalModified(true);
        setExternalReport(nextReport);
        setActionNotice(
          data.modeNotice || `Correção aplicada no texto externo: "${finding.titulo}".`
        );
      } else {
        const pillarKey = data.pillar as keyof FranchiseBible;
        const studio = ensureStudioState(bible);
        const snap = createSnapshot({
          autor: data.executionMode === 'ia' ? 'Auditor IA' : 'Auditor Motor Local',
          agenteId: 'auditor_independente',
          alvo: String(data.pillar),
          resumoMudanca: `Correção de auditoria: ${finding.titulo}`,
          conteudoAnterior: JSON.stringify(bible[pillarKey] ?? {}, null, 2),
          conteudoNovo: JSON.stringify(data.data ?? {}, null, 2),
          aprovacao: 'pendente',
        });
        updateReport(nextReport, {
          [pillarKey]: data.data,
          studio: {
            ...studio,
            versoes: [snap, ...studio.versoes].slice(0, 40),
          },
        } as Partial<FranchiseBible>);
        setActionNotice(
          `Correção aplicada em ${PILLAR_LABELS[data.pillar] || data.pillar}: "${finding.titulo}"${data.modeNotice ? ` (${data.modeNotice})` : ''}.`
        );
      }
      setTimeout(() => setActionNotice(null), 6000);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Erro ao aplicar correção.');
    } finally {
      setApplyingId(null);
    }
  };

  const handleDismiss = (findingId: string) => {
    if (!activeReport) return;
    const nextReport: AuditReport = {
      ...activeReport,
      achados: activeReport.achados.map((item) =>
        item.id === findingId ? { ...item, status: 'dispensado' } : item
      ),
    };
    updateReport(nextReport);
  };

  const handleExportReport = () => {
    if (!activeReport) return;
    const slug = bible.tituloDaFranquia
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    downloadMarkdownFile(
      `${slug}-auditoria-${activeReport.modo}.md`,
      reportToMarkdown(activeReport, bible.tituloDaFranquia)
    );
  };

  const handleDownloadFixedExternal = () => {
    const baseName = uploadedFileName
      ? uploadedFileName.replace(/\.(md|txt)$/i, '')
      : 'roteiro-auditado';
    downloadMarkdownFile(`${baseName}-corrigido.md`, externalText);
  };

  return (
    <div className="space-y-10">
      {/* Header & Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium text-[#D4A14B]">Auditor IA · Continuidade & Voz</p>
            <GovernanceBadge
              state={
                ensureStudioState(bible).governanca?.records.find(
                  (r) => r.department === 'validacao'
                )?.state || 'EM_REVISAO'
              }
              compact
            />
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
            Verifique furos, contradições e linguagem genérica
          </h2>
          <p className="text-sm leading-relaxed text-[#9C9A93]">
            Audite a franquia inteira ou cole qualquer roteiro externo para receber achados
            ordenados por gravidade — com correção cirúrgica em um clique.
          </p>
        </div>

        <div
          className="inline-flex rounded-md border border-white/15 bg-[#161619] p-1 self-start lg:self-auto shrink-0"
          role="tablist"
          aria-label="Modo de auditoria"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'franquia'}
            onClick={() => {
              setMode('franquia');
              setAuditError(null);
              setStatusFilter('todos');
            }}
            className={`rounded px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'franquia'
                ? 'bg-[#D4A14B] text-[#0E0E10]'
                : 'text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            Franquia ativa
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'externo'}
            onClick={() => {
              setMode('externo');
              setAuditError(null);
              setStatusFilter('todos');
            }}
            className={`rounded px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'externo'
                ? 'bg-[#D4A14B] text-[#0E0E10]'
                : 'text-[#9C9A93] hover:text-[#F4F1EA]'
            }`}
          >
            Texto externo
          </button>
        </div>
      </div>

      {/* Controls Box */}
      <section className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-6">
        {mode === 'franquia' ? (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="space-y-1">
              <p className="text-xs text-[#9C9A93]">Escopo da varredura completa</p>
              <p className="text-sm text-[#F4F1EA]">
                Analisa <strong className="font-semibold">{bible.tituloDaFranquia}</strong> —
                Mundo, Regras (1–13), Personagens, Trajes, Cores,{' '}
                <span className="tabular-nums">{bible.episodios.length}</span> Episódios, Som e
                Crônica.
              </p>
            </div>
            {bible.ultimaAuditoria?.modo === 'franquia' && (
              <p className="text-xs text-[#9C9A93] font-mono tabular-nums shrink-0">
                Última análise:{' '}
                {new Date(bible.ultimaAuditoria.geradoEm).toLocaleDateString('pt-BR')}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4 border-b border-white/10 pb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="external-audit-input" className="text-xs font-medium text-[#D8D4CB]">
                Cole um roteiro, cena, capítulo ou documento externo
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".md,.txt,text/plain,text/markdown"
                  onChange={handleUploadFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#0E0E10] px-3 py-1.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] transition-colors cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Carregar .md / .txt
                </button>
                {externalText.trim().length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleCopy(externalText, 'ext-copy')}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#0E0E10] px-3 py-1.5 text-xs text-[#D8D4CB] hover:border-[#D4A14B] hover:text-[#D4A14B] transition-colors cursor-pointer"
                    >
                      {copiedToken === 'ext-copy' ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {externalModified ? 'Copiar texto corrigido' : 'Copiar texto'}
                        </>
                      )}
                    </button>
                    {externalModified && (
                      <button
                        type="button"
                        onClick={handleDownloadFixedExternal}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#D4A14B]/50 bg-[#D4A14B]/10 px-3 py-1.5 text-xs font-medium text-[#D4A14B] hover:bg-[#D4A14B]/20 transition-colors cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Baixar .md corrigido
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            <textarea
              id="external-audit-input"
              value={externalText}
              onChange={(e) => setExternalText(e.target.value)}
              rows={9}
              placeholder="Cole aqui qualquer trecho, roteiro ou episódio para verificar contradições, furos de lógica, linguagem para o público e vícios genéricos..."
              className="w-full rounded-md border border-white/15 bg-[#0E0E10] p-4 font-mono text-xs leading-relaxed text-[#F4F1EA] placeholder:text-[#9C9A93]/55 focus:border-[#D4A14B] focus:outline-none resize-y"
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <label className="inline-flex items-center gap-2.5 text-[#D8D4CB] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={compareWithCanon}
                  onChange={(e) => setCompareWithCanon(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#D4A14B] rounded cursor-pointer"
                />
                <span>
                  Confrontar também com as regras de <strong className="font-medium text-[#F4F1EA]">{bible.tituloDaFranquia}</strong>
                </span>
              </label>

              <span className="font-mono tabular-nums text-[#9C9A93]">
                {uploadedFileName ? `${uploadedFileName} · ` : ''}
                {externalText.length.toLocaleString('pt-BR')} caracteres
                {externalModified ? ' · Modificado' : ''}
              </span>
            </div>
          </div>
        )}

        {/* Focus Filters */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-[#9C9A93]">Focos desta auditoria</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {FOCUS_OPTIONS.map((opt) => {
              const active = focuses.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleFocus(opt.id)}
                  className={`flex flex-col items-start rounded-md border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#D4A14B]/70 bg-[#D4A14B]/10 text-[#F4F1EA]'
                      : 'border-white/10 bg-[#0E0E10] text-[#9C9A93] hover:border-white/25 hover:text-[#D8D4CB]'
                  }`}
                >
                  <span className="text-xs font-medium">{opt.label}</span>
                  <span className="text-[11px] text-[#9C9A93] mt-0.5">{opt.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <p className="text-xs text-[#9C9A93]">
            Cada achado cita os trechos exatos em conflito e oferece aplicação direta sem reescrever
            o restante.
          </p>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isAuditing || (mode === 'externo' && externalText.trim().length < 20)}
              onClick={() => handleRunAudit('local')}
              className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2.5 text-sm font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {isAuditing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Auditando roteiro...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Auditar Agora (Motor Local · 0s)
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isAuditing || (mode === 'externo' && externalText.trim().length < 20)}
              onClick={() => handleRunAudit('hibrido')}
              className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2.5 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Auditar com IA (Opcional)
            </button>
          </div>
        </div>

        {auditError && (
          <div className="rounded-md border border-[#E07A6B]/40 bg-[#E07A6B]/10 px-4 py-3 text-xs text-[#F4CFC9]">
            {auditError}
          </div>
        )}
        {actionNotice && (
          <div className="rounded-md border border-[#D4A14B]/40 bg-[#D4A14B]/10 px-4 py-3 text-xs text-[#F4F1EA]">
            {actionNotice}
          </div>
        )}
      </section>

      {/* Report Output */}
      {!activeReport ? (
        <div className="rounded-lg border border-dashed border-white/15 bg-[#161619]/40 p-10 text-center space-y-2">
          <FileText className="h-6 w-6 text-[#9C9A93] mx-auto" />
          <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">
            Nenhuma auditoria executada neste modo ainda
          </h3>
          <p className="text-sm text-[#9C9A93] max-w-md mx-auto">
            {mode === 'franquia'
              ? 'Clique em "Executar auditoria" para verificar se a versão atual da sua franquia tem alguma brecha residual.'
              : 'Cole ou carregue um roteiro acima e clique em "Executar auditoria" para inspecionar coerência e linguagem.'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-y border-white/10 py-6">
            <div>
              <p className="text-xs text-[#9C9A93]">Achados totais</p>
              <p className="font-display text-3xl font-semibold text-[#F4F1EA] tabular-nums mt-1">
                {counts.total}
              </p>
              <p className="text-xs text-[#9C9A93] tabular-nums mt-0.5">
                {counts.abertos} abertos · {counts.aplicados} aplicados
              </p>
            </div>
            <div>
              <p className="text-xs text-[#E07A6B]">Crítico</p>
              <p className="font-display text-3xl font-semibold text-[#E07A6B] tabular-nums mt-1">
                {counts.critico}
              </p>
              <p className="text-xs text-[#9C9A93] mt-0.5">Contradição ou furo grave</p>
            </div>
            <div>
              <p className="text-xs text-[#D4A14B]">Médio</p>
              <p className="font-display text-3xl font-semibold text-[#D4A14B] tabular-nums mt-1">
                {counts.medio}
              </p>
              <p className="text-xs text-[#9C9A93] mt-0.5">Ajuste lógico ou cronologia</p>
            </div>
            <div>
              <p className="text-xs text-[#7DB3D4]">Linguagem</p>
              <p className="font-display text-3xl font-semibold text-[#7DB3D4] tabular-nums mt-1">
                {counts.linguagem}
              </p>
              <p className="text-xs text-[#9C9A93] mt-0.5">Ritmo, voz e anti-genérico</p>
            </div>
          </div>

          {/* Executive Summary + Language Diagnosis + Strengths */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#D4A14B]">Resumo executivo</h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">
                {activeReport.resumoExecutivo}
              </p>
            </article>
            <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-2">
              <h3 className="text-xs font-medium text-[#7DB3D4]">
                Diagnóstico de linguagem para o público
              </h3>
              <p className="text-sm leading-relaxed text-[#E4E0D8]">
                {activeReport.diagnosticoLinguagem}
              </p>
            </article>
            <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-3">
              <h3 className="text-xs font-medium text-[#9C9A93]">Pontos fortes preservados</h3>
              <ul className="space-y-2 text-xs leading-relaxed text-[#D8D4CB]">
                {activeReport.pontosFortes.map((p, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="font-mono text-[#D4A14B] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          {/* Filter + Export Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'critico', label: 'Crítico' },
                  { id: 'medio', label: 'Médio' },
                  { id: 'linguagem', label: 'Linguagem' },
                  { id: 'abertos', label: 'Abertos' },
                  { id: 'resolvidos', label: 'Resolvidos' },
                ] as Array<{ id: StatusFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-[#F4F1EA] text-[#0E0E10]'
                      : 'text-[#9C9A93] hover:bg-white/5 hover:text-[#F4F1EA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex items-center gap-2 self-start sm:self-auto rounded-md border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#F4F1EA] hover:border-[#D4A14B] hover:text-[#D4A14B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar relatório .md
            </button>
          </div>

          {/* Findings List */}
          {filteredFindings.length === 0 ? (
            <p className="text-sm text-[#9C9A93] py-6 text-center">
              Nenhum achado corresponde ao filtro selecionado.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredFindings.map((finding, idx) => {
                const sev = SEVERITY_META[finding.gravidade];
                const isApplying = applyingId === finding.id;
                const canAutoFix =
                  finding.status === 'aberto' &&
                  SUPPORTED_AUTO_FIX_TARGETS.has(
                    activeReport.modo === 'externo' ? 'externo' : finding.alvoCampo || ''
                  );

                return (
                  <article
                    key={finding.id}
                    className={`rounded-lg border bg-[#161619] p-6 space-y-4 transition-opacity ${
                      finding.status === 'dispensado'
                        ? 'border-white/5 opacity-60'
                        : finding.status === 'aplicado'
                          ? 'border-[#D4A14B]/35'
                          : 'border-white/10'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-white/10 pb-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="font-mono tabular-nums text-[#9C9A93]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className={`font-semibold inline-flex items-center gap-1 ${sev.textClass}`}>
                            {finding.gravidade === 'critico' && (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            )}
                            {sev.label}
                          </span>
                          <span aria-hidden="true" className="text-[#9C9A93]">
                            ·
                          </span>
                          <span className="text-[#D8D4CB]">
                            {CATEGORY_LABELS[finding.categoria]}
                          </span>
                          <span aria-hidden="true" className="text-[#9C9A93]">
                            ·
                          </span>
                          <span className="text-[#9C9A93]">{finding.ondeAparece}</span>
                          {finding.alvoCampo && (
                            <>
                              <span aria-hidden="true" className="text-[#9C9A93]">
                                ·
                              </span>
                              <span className="font-mono text-[#9C9A93]">
                                {PILLAR_LABELS[finding.alvoCampo] || finding.alvoCampo}
                              </span>
                            </>
                          )}
                        </div>
                        <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                          {finding.titulo}
                        </h4>
                      </div>

                      {finding.status === 'aplicado' && (
                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4A14B]">
                            <Check className="h-3.5 w-3.5" />
                            Correção aplicada
                          </span>
                          <button
                            type="button"
                            disabled={verifyingId === finding.id}
                            onClick={() => handleVerifyFix(finding, 'local')}
                            className="inline-flex items-center gap-1.5 rounded border border-white/20 px-2.5 py-1 text-[11px] text-[#F4F1EA] hover:border-[#7DB88E] hover:text-[#7DB88E] disabled:opacity-50 cursor-pointer"
                          >
                            {verifyingId === finding.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <ShieldCheck className="h-3 w-3" />
                            )}
                            2ª verificação (Motor Local · 0s)
                          </button>
                          <button
                            type="button"
                            disabled={verifyingId === finding.id}
                            onClick={() => handleVerifyFix(finding, 'hibrido')}
                            className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1 text-[11px] text-[#9C9A93] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer"
                          >
                            2ª verif. IA
                          </button>
                        </div>
                      )}
                      {finding.status === 'dispensado' && (
                        <span className="text-xs text-[#9C9A93] shrink-0">Dispensado</span>
                      )}
                    </div>

                    {verifications[finding.id] && (
                      <div
                        className={`rounded border px-4 py-3 text-xs space-y-1 ${
                          verifications[finding.id].aprovado
                            ? 'border-[#7DB88E]/40 bg-[#142018] text-[#D8F0DF]'
                            : 'border-[#E07A6B]/40 bg-[#261614] text-[#F4CFC9]'
                        }`}
                      >
                        <p className="font-semibold">
                          Auditor Independente:{' '}
                          {verifications[finding.id].aprovado
                            ? 'Correção verificada sem regressões'
                            : 'Atenção — possível pendência ou regressão'}
                        </p>
                        <p className="leading-relaxed">
                          {verifications[finding.id].parecerDetalhado}
                        </p>
                      </div>
                    )}

                    {finding.trechosEmConflito.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs text-[#9C9A93]">Trechos em conflito</p>
                        <div className="space-y-2">
                          {finding.trechosEmConflito.map((excerpt, eIdx) => (
                            <blockquote
                              key={eIdx}
                              className={`rounded border ${sev.borderClass} bg-[#0E0E10] px-4 py-2.5 text-xs leading-relaxed text-[#E4E0D8] font-mono`}
                            >
                              "{excerpt}"
                            </blockquote>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                      <div className="space-y-1">
                        <p className="text-xs text-[#9C9A93]">Por que isso é um problema</p>
                        <p className="leading-relaxed text-[#D8D4CB]">{finding.explicacao}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-[#D4A14B]">Sugestão de correção</p>
                        <p className="leading-relaxed text-[#F4F1EA]">
                          {finding.sugestaoCorrecao}
                        </p>
                      </div>
                    </div>

                    {finding.status === 'aberto' && (
                      <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                        {canAutoFix && (
                          <>
                            <button
                              type="button"
                              disabled={Boolean(applyingId)}
                              onClick={() => handleApplyFix(finding, 'local')}
                              className="inline-flex items-center gap-2 rounded-md bg-[#D4A14B] px-4 py-2 text-xs font-semibold text-[#0E0E10] transition-colors hover:bg-[#E1B262] disabled:opacity-50 cursor-pointer"
                            >
                              {isApplying ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Aplicando...
                                </>
                              ) : (
                                <>
                                  <Wand2 className="h-3.5 w-3.5" />
                                  Aplicar (Motor Local · 0s)
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(applyingId)}
                              onClick={() => handleApplyFix(finding, 'hibrido')}
                              className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3 py-2 text-xs font-medium text-[#E4E0D8] hover:border-[#D4A14B] hover:text-[#D4A14B] disabled:opacity-50 cursor-pointer"
                            >
                              Aplicar com IA
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopy(finding.sugestaoCorrecao, `sug-${finding.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#E4E0D8] hover:border-[#D4A14B] hover:text-[#D4A14B] transition-colors cursor-pointer"
                        >
                          {copiedToken === `sug-${finding.id}` ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Sugestão copiada
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copiar sugestão
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismiss(finding.id)}
                          className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs text-[#9C9A93] hover:text-[#F4F1EA] transition-colors cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          Dispensar
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
