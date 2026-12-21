import type { FranchiseBible } from '../types';

export interface FranchiseExportPackage {
  formato: 'canone-franchise-package';
  versaoSchema: 1;
  exportadoEm: string;
  biblia: FranchiseBible;
  integridade: {
    totalPersonagens: number;
    totalEpisodios: number;
    totalMemorias: number;
    totalVersoes: number;
    totalTravas: number;
    totalReferenciasVisuais: number;
    totalPesquisas: number;
    possuiCrônica: boolean;
    possuiBloco1: boolean;
    possuiBloco2: boolean;
  };
}

export function buildFranchiseExportPackage(bible: FranchiseBible): FranchiseExportPackage {
  return {
    formato: 'canone-franchise-package',
    versaoSchema: 1,
    exportadoEm: new Date().toISOString(),
    biblia: bible,
    integridade: {
      totalPersonagens: bible.personagens?.length ?? 0,
      totalEpisodios: bible.episodios?.length ?? 0,
      totalMemorias: bible.studio?.memoria?.length ?? 0,
      totalVersoes: bible.studio?.versoes?.length ?? 0,
      totalTravas: bible.studio?.travas?.length ?? 0,
      totalReferenciasVisuais: bible.studio?.referenciasVisuais?.length ?? 0,
      totalPesquisas: bible.studio?.pesquisas?.length ?? 0,
      possuiCrônica: Boolean(bible.cronica?.geral?.texto),
      possuiBloco1: Boolean(bible.canonBloco1),
      possuiBloco2: Boolean(bible.canonBloco2),
    },
  };
}

export function downloadFranchiseJson(bible: FranchiseBible): void {
  const pkg = buildFranchiseExportPackage(bible);
  const slug = bible.tituloDaFranquia
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-');
  const blob = new Blob([JSON.stringify(pkg, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug}-canone-completo.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseAndValidateFranchiseImport(rawJson: string): {
  ok: boolean;
  bible?: FranchiseBible;
  error?: string;
  warnings: string[];
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<FranchiseExportPackage> | FranchiseBible;
    const candidate =
      parsed && typeof parsed === 'object' && 'formato' in parsed && parsed.formato === 'canone-franchise-package'
        ? (parsed as FranchiseExportPackage).biblia
        : (parsed as FranchiseBible);

    if (!candidate || typeof candidate !== 'object') {
      return { ok: false, error: 'Arquivo JSON inválido: objeto da franquia ausente.', warnings: [] };
    }
    if (!candidate.tituloDaFranquia || !candidate.mundo || !Array.isArray(candidate.personagens) || !Array.isArray(candidate.episodios)) {
      return {
        ok: false,
        error: 'Estrutura incompleta: título, mundo, personagens e episódios são obrigatórios.',
        warnings: [],
      };
    }

    const warnings: string[] = [];
    if ('integridade' in parsed && parsed.integridade) {
      const check = parsed.integridade;
      if ((candidate.personagens?.length ?? 0) !== check.totalPersonagens) {
        warnings.push('Quantidade de personagens difere do manifesto de exportação.');
      }
      if ((candidate.episodios?.length ?? 0) !== check.totalEpisodios) {
        warnings.push('Quantidade de episódios difere do manifesto de exportação.');
      }
      if ((candidate.studio?.memoria?.length ?? 0) !== check.totalMemorias) {
        warnings.push('Quantidade de memórias difere do manifesto de exportação.');
      }
    }

    return {
      ok: true,
      bible: {
        ...candidate,
        id: candidate.id || `importado-${Date.now()}`,
        atualizadoEm: new Date().toISOString(),
      },
      warnings,
    };
  } catch {
    return { ok: false, error: 'Não foi possível ler o JSON. Verifique se o arquivo está íntegro.', warnings: [] };
  }
}
