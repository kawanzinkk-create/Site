import type { FranchiseBible } from '../types';

export interface ContinuityNode {
  id: string;
  tipo: 'personagem' | 'episodio' | 'regra' | 'traje' | 'faccao' | 'memoria';
  nome: string;
}

export interface ContinuityEdge {
  id: string;
  origemTipo: ContinuityNode['tipo'];
  origemNome: string;
  relacao: string;
  destinoTipo: ContinuityNode['tipo'];
  destinoNome: string;
  evidencia: string;
}

export interface DeterministicFinding {
  regra: string;
  gravidade: 'critico' | 'medio';
  descricao: string;
  evidencia: string;
}

function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function buildContinuityGraph(bible: FranchiseBible): {
  nodes: ContinuityNode[];
  edges: ContinuityEdge[];
} {
  const nodes: ContinuityNode[] = [];
  const edges: ContinuityEdge[] = [];

  if (bible.mundo?.nomeDoMundo) {
    nodes.push({ id: 'regra-central', tipo: 'regra', nome: bible.mundo.regraFundamental });
    (bible.mundo.faccoes || []).forEach((f, idx) => {
      nodes.push({ id: `faccao-${idx}`, tipo: 'faccao', nome: f.nome });
      edges.push({
        id: `edge-fac-${idx}`,
        origemTipo: 'faccao',
        origemNome: f.nome,
        relacao: 'opera_sob_regra',
        destinoTipo: 'regra',
        destinoNome: bible.mundo.nomeDoMundo,
        evidencia: f.filosofia,
      });
    });
  }

  (bible.personagens || []).forEach((p, idx) => {
    nodes.push({ id: `char-${idx}`, tipo: 'personagem', nome: p.nome });
    if (bible.trajes) {
      edges.push({
        id: `edge-traje-${idx}`,
        origemTipo: 'personagem',
        origemNome: p.nome,
        relacao: 'usa_paleta',
        destinoTipo: 'traje',
        destinoNome: p.corAssinaturaHex || bible.trajes.assinaturaDeCorDoTraje,
        evidencia: p.corAssinaturaNome,
      });
    }
  });

  if (bible.trajes) {
    nodes.push({ id: 'traje-principal', tipo: 'traje', nome: bible.trajes.emblemaIconico || 'Traje Oficial' });
  }

  (bible.episodios || []).forEach((ep) => {
    const epTitle = `Ep. ${ep.numero} — ${ep.titulo}`;
    nodes.push({ id: `ep-${ep.numero}`, tipo: 'episodio', nome: epTitle });
    const fullEpText = normalizeText(
      [
        ep.ganchoInicial,
        ep.conflitoCentral,
        ep.microVirada,
        ep.cliffhangerFinal,
        ...(ep.cenasDramaticas || []).map((c) => `${c.acaoEProgressao} ${c.dialogoChave}`),
      ].join(' ')
    );

    (bible.personagens || []).forEach((p) => {
      const firstName = normalizeText(p.nome.split(' ')[0] || p.nome);
      if (firstName.length >= 2 && fullEpText.includes(firstName)) {
        edges.push({
          id: `edge-ep-${ep.numero}-${p.nome}`,
          origemTipo: 'personagem',
          origemNome: p.nome,
          relacao: 'participa_de',
          destinoTipo: 'episodio',
          destinoNome: epTitle,
          evidencia: `Citado no Episódio ${ep.numero}`,
        });
      }
    });
  });

  (bible.studio?.memoria || []).forEach((m) => {
    nodes.push({ id: m.id, tipo: 'memoria', nome: m.titulo });
  });

  return { nodes, edges };
}

export function analyzeImpactForTarget(bible: FranchiseBible, targetArea: string): string[] {
  const graph = buildContinuityGraph(bible);
  const impacts = new Set<string>();

  if (targetArea === 'mundo') {
    impacts.add('Limites físicos, custo do poder e regras inquebráveis');
    impacts.add('Evolução dos trajes e compatibilidade de materiais');
    graph.edges
      .filter((e) => e.destinoTipo === 'episodio')
      .slice(0, 6)
      .forEach((e) => impacts.add(e.destinoNome));
  } else if (targetArea === 'personagens') {
    graph.edges
      .filter((e) => e.origemTipo === 'personagem')
      .slice(0, 8)
      .forEach((e) => impacts.add(`${e.origemNome} → ${e.destinoNome}`));
  } else if (targetArea === 'trajes' || targetArea === 'cores') {
    impacts.add('Referências visuais travadas e prompts de imagem/vídeo');
    impacts.add('Paleta 60-30-10 e identidade de facções');
  } else {
    impacts.add(`Revisão cruzada com ${graph.nodes.length} nós do grafo narrativo`);
  }

  return Array.from(impacts);
}

/**
 * Deterministic structural continuity & rule integrity assertions (no LLM guesswork).
 */
export function runDeterministicContinuityChecks(bible: FranchiseBible): DeterministicFinding[] {
  const findings: DeterministicFinding[] = [];
  const episodes = [...(bible.episodios || [])].sort((a, b) => a.numero - b.numero);

  // 1. Forbidden digital/Wi-Fi violation against immutable world limit or confirmed memory
  const worldLimit = normalizeText(
    `${bible.mundo?.regraFundamental || ''} ${bible.mundo?.limiteInquebravel || ''} ${(bible.studio?.memoria || [])
      .filter((m) => m.status === 'confirmado')
      .map((m) => m.conteudo)
      .join(' ')}`
  );
  const forbidsDigital =
    worldLimit.includes('impossivel transmitir sinal digital') ||
    worldLimit.includes('nenhum circuito digital') ||
    worldLimit.includes('nenhum sinal wi-fi') ||
    worldLimit.includes('sem sinal digital');

  if (forbidsDigital) {
    for (const ep of episodes) {
      const epRaw = `${ep.ganchoInicial} ${ep.conflitoCentral} ${ep.microVirada} ${ep.cliffhangerFinal}`;
      const epNorm = normalizeText(epRaw);
      if (epNorm.includes('wi-fi') || epNorm.includes('wifi') || epNorm.includes('sinal digital')) {
        findings.push({
          regra: 'limite_inquebravel_mundo',
          gravidade: 'critico',
          descricao: `Episódio ${ep.numero} ("${ep.titulo}") viola o limite inquebrável anti-digital do mundo.`,
          evidencia: epRaw.slice(0, 200),
        });
      }
    }
  }

  // 2. Deterministic impossible age jump check across consecutive episodes for same character
  const charNames = (bible.personagens || [])
    .map((p) => (p.nome || '').trim().split(/\s+/)[0])
    .filter((n) => n.length >= 2);
  const charFirstAge = new Map<string, { age: number; ep: number; rawName: string }>();

  for (const ep of episodes) {
    const epRaw = [
      ep.ganchoInicial,
      ep.conflitoCentral,
      ep.microVirada,
      ep.cliffhangerFinal,
      ...(ep.cenasDramaticas || []).map((c) => `${c.acaoEProgressao} ${c.dialogoChave}`),
    ].join(' ');
    const epNorm = normalizeText(epRaw);
    const shortGapMention = epNorm.includes('dois meses') || epNorm.includes('dias depois');

    for (const rawName of charNames) {
      const normName = normalizeText(rawName);
      const safeName = normName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`\\b${safeName}\\b[^.!?]{0,28}?\\b(\\d{1,2})\\s+anos\\b`, 'g');
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(epNorm)) !== null) {
        const age = Number(match[1]);
        const prev = charFirstAge.get(normName);
        if (!prev) {
          charFirstAge.set(normName, { age, ep: ep.numero, rawName });
        } else if (shortGapMention && Math.abs(age - prev.age) >= 2) {
          findings.push({
            regra: 'consistencia_etaria_cronologica',
            gravidade: 'critico',
            descricao: `Salto etário incompatível para "${prev.rawName}": ${prev.age} anos no Ep. ${prev.ep} para ${age} anos no Ep. ${ep.numero} em intervalo curto.`,
            evidencia: `Ep.${prev.ep}=${prev.age} anos -> Ep.${ep.numero}=${age} anos`,
          });
        }
      }
    }
  }

  // 3. Visual lock vs character signature color drift check
  for (const lock of bible.studio?.referenciasVisuais || []) {
    const char = (bible.personagens || []).find(
      (p) => normalizeText(p.nome) === normalizeText(lock.personagem)
    );
    if (char && char.corAssinaturaHex && Array.isArray(lock.paletaHex) && lock.paletaHex.length > 0) {
      const hasSigColor = lock.paletaHex.some(
        (hex) => hex.toLowerCase() === char.corAssinaturaHex.toLowerCase()
      );
      if (!hasSigColor) {
        findings.push({
          regra: 'consistencia_paleta_visual',
          gravidade: 'medio',
          descricao: `A trava visual de "${lock.personagem}" não inclui a cor assinatura oficial (${char.corAssinaturaHex}).`,
          evidencia: `Paleta travada: ${lock.paletaHex.join(', ')}`,
        });
      }
    }
  }

  // 4. Deterministic governance obsolescence check: active episodes must not rely on REJEITADO/SUBSTITUIDO records
  const closedObsolete = (bible.studio?.governanca?.records || []).filter(
    (r) => r.state === 'REJEITADO' || r.state === 'SUBSTITUIDO'
  );
  for (const obs of closedObsolete) {
    const cleanTitle = obs.title
      .replace(/^[^:]+:\s*/, '')
      .replace(/\(.*?\)/g, '')
      .trim();
    const normTitle = normalizeText(cleanTitle);
    if (normTitle.length < 6) continue;
    for (const ep of episodes) {
      const epRaw = `${ep.ganchoInicial} ${ep.conflitoCentral} ${ep.microVirada} ${ep.cliffhangerFinal}`;
      if (normalizeText(epRaw).includes(normTitle)) {
        findings.push({
          regra: 'referencia_registro_obsoleto',
          gravidade: 'critico',
          descricao: `Episódio ${ep.numero} ("${ep.titulo}") referencia "${cleanTitle}", cujo estado de governança é ${obs.state}.`,
          evidencia: obs.replacedById
            ? `Registro ${obs.state} (substituído por ${obs.replacedById}): ${obs.justification}`
            : `Registro ${obs.state}: ${obs.justification}`,
        });
      }
    }
  }

  return findings;
}
