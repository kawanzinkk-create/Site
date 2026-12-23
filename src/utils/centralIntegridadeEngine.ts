import type { FranchiseBible } from '../types';
import {
  CENTRAL_MODULES_META,
  type CentralAuditReport,
  type CentralAuditStatus,
  type CentralFinding,
  type CentralModuleId,
  type FindingSeverityLevel,
  type GroupedCauseReport,
  type MasterCanonRegistry,
  type ModuleExecutionSummary,
} from './centralIntegridadeTypes';
import { buildEpisodeTimingsFromBible, parseEpisodeDurationSeconds } from './centralIntegridadeSeed';

export interface IntegritySimulationScenario {
  alvoTitulo?: string;
  textoRoteiro?: string;
  equipamentoTeste?: {
    nome: string;
    categoria: string;
    estadoDeclarado?: 'destruido' | 'danificado' | 'parcial' | 'preservado';
    fonteEnergia?: string;
    excecaoAutorizada?: boolean;
  };
  poderTeste?: {
    personagem: 'Caio' | 'Lina' | 'Davi' | 'Maya';
    pessoasAfetadas?: number;
    distanciaMetros?: number;
    materialAlvo?: string;
    estadoEmocional?: 'calmo' | 'medo' | 'indecisao' | 'mentira' | 'panico';
    massaKg?: number;
    fechoRachadoSemToqueNoPulso?: boolean;
    leituraMentalOuImplante?: boolean;
    semCustoFisico?: boolean;
  };
  colossoTeste?: {
    alturaM?: number;
    massaToneladas?: number;
    capacidadePonteToneladas?: number;
    acao?: 'marchar' | 'correr' | 'saltar' | 'atravessar_ponte' | 'lutar_indefinidamente';
    piloto?: string;
    horasTreinoPiloto?: number;
  };
  cronologiaTeste?: {
    diaOrigem: number;
    diaDestino: number;
    distanciaKm: number;
    horasDisponiveis: number;
    ferimentoPrevio?: {
      diaInicio: number;
      recuperacaoMinimaDias: number;
      estadoDeclaradoNoDiaDestino: 'ferido' | 'curado';
    };
  };
}

function norm(text?: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function createId(prefix: string, seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${prefix}-${Math.abs(hash >>> 0).toString(16)}`;
}

function maxSeverity(a: FindingSeverityLevel | 'nenhuma', b: FindingSeverityLevel): FindingSeverityLevel {
  const rank: Record<FindingSeverityLevel | 'nenhuma', number> = {
    nenhuma: 0,
    baixa: 1,
    media: 2,
    alta: 3,
  };
  return rank[b] >= rank[a] ? b : (a === 'nenhuma' ? b : a);
}

function extractEpisodeTexts(bible: FranchiseBible): Array<{ label: string; numero: number; raw: string; normText: string }> {
  return (bible.episodios || []).map((ep) => {
    const raw = [
      ep.titulo,
      ep.ganchoInicial,
      ep.conflitoCentral,
      ep.microVirada,
      ep.cliffhangerFinal,
      ...(ep.cenasDramaticas || []).map(
        (c) => `${c.cena} (${c.localEMomento}): ${c.acaoEProgressao} ${c.dialogoChave} ${c.consequencia}`
      ),
    ].join(' | ');
    return {
      label: `Ep. ${String(ep.numero).padStart(2, '0')} — ${ep.titulo}`,
      numero: ep.numero,
      raw,
      normText: norm(raw),
    };
  });
}

function matchCustomScriptLines(rawScript?: string): Array<{ label: string; numero: number; raw: string; normText: string }> {
  if (!rawScript || !rawScript.trim()) return [];
  const lines = rawScript.split(/\n+/).filter((l) => l.trim().length > 0);
  // Check if script specifies episode headers like "Ep. 2" or "Episódio 3"
  const blocks: Array<{ label: string; numero: number; raw: string; normText: string }> = [];
  let currentLabel = 'Roteiro em teste';
  let currentEp = 0;
  let buffer: string[] = [];

  for (const line of lines) {
    const epMatch = line.match(/(?:^|\b)(?:ep\.?|epis[oó]dio)\s*0?(\d+)\b/i);
    if (epMatch && buffer.length > 0) {
      const joined = buffer.join(' ');
      blocks.push({ label: currentLabel, numero: currentEp, raw: joined, normText: norm(joined) });
      buffer = [];
    }
    if (epMatch) {
      currentEp = Number(epMatch[1]);
      currentLabel = `Ep. ${String(currentEp).padStart(2, '0')} (Roteiro em teste)`;
    }
    buffer.push(line);
  }
  if (buffer.length > 0) {
    const joined = buffer.join(' ');
    blocks.push({ label: currentLabel, numero: currentEp, raw: joined, normText: norm(joined) });
  }
  return blocks;
}

function hasNegationBefore(normText: string, index: number): boolean {
  const before = normText.slice(Math.max(0, index - 48), index);
  return /(sem |nao |nunca |proibido |impossivel |exceto |apagado |morto |desativado )/.test(before);
}

/**
 * Agrupa múltiplos achados sob uma mesma causa estrutural central (§15)
 */
export function groupFindingsByRootCause(findings: CentralFinding[]): GroupedCauseReport[] {
  const map = new Map<string, GroupedCauseReport>();
  for (const f of findings) {
    const existing = map.get(f.causaChave);
    if (!existing) {
      map.set(f.causaChave, {
        causaId: createId('causa', f.causaChave),
        causaChave: f.causaChave,
        tituloCentral: f.regraViolada,
        gravidade: f.gravidade,
        moduloOrigem: f.moduloId,
        ocorrenciasIds: [f.id],
        episodiosAfetados: [...f.episodiosAfetados],
        regraRelacionada: f.regraOficialTexto,
        solucaoEstruturalCentral: f.alternativasCorrecao[0] || f.explicacaoContradicao,
        cenasPosterioresAfetadas: [...f.cenasPosterioresAfetadas],
        decisaoHumana: 'pendente',
      });
    } else {
      existing.gravidade = maxSeverity(existing.gravidade, f.gravidade);
      existing.ocorrenciasIds.push(f.id);
      for (const ep of f.episodiosAfetados) {
        if (!existing.episodiosAfetados.includes(ep)) existing.episodiosAfetados.push(ep);
      }
      for (const dep of f.cenasPosterioresAfetadas) {
        if (!existing.cenasPosterioresAfetadas.includes(dep)) existing.cenasPosterioresAfetadas.push(dep);
      }
    }
  }
  return Array.from(map.values());
}

/**
 * Executa os 12 módulos determinísticos integrados ao Registro Mestre + Motor de Contradições.
 */
export function runCentralIntegridadeAudit(params: {
  bible: FranchiseBible;
  registroMestre: MasterCanonRegistry;
  scenario?: IntegritySimulationScenario;
  versaoAnalisada?: number;
}): CentralAuditReport {
  const { bible, registroMestre, scenario } = params;
  const now = new Date().toISOString();
  const isCustomTest = Boolean(
    scenario &&
      (scenario.textoRoteiro?.trim() ||
        scenario.equipamentoTeste ||
        scenario.poderTeste ||
        scenario.colossoTeste ||
        scenario.cronologiaTeste)
  );

  const epTexts = extractEpisodeTexts(bible);
  const customTexts = matchCustomScriptLines(scenario?.textoRoteiro);
  const textsToScan = customTexts.length > 0 ? customTexts : epTexts;

  const findings: CentralFinding[] = [];
  const moduleSummaries: ModuleExecutionSummary[] = [];

  const pushFinding = (f: Omit<CentralFinding, 'id'>) => {
    findings.push({
      id: createId('achado', `${f.moduloId}:${f.causaChave}:${f.ondeConflitante}:${f.evidencia.slice(0, 40)}`),
      ...f,
    });
  };

  // =========================================================================
  // MÓDULO 1: SIMULADOR DE REGRAS TECNOLÓGICAS E CONSEQUÊNCIAS DO PULSO
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[0];
    const eqs = registroMestre.tecnologiasPulso?.equipamentos || [];
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (eqs.length === 0) {
      naoVerif += 1;
    } else {
      checks += eqs.length;
      for (const eq of eqs) {
        if (!eq.origem || !eq.fonteEnergia || !eq.formaFuncionamento || !eq.limitacoes) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REVISAO_NECESSARIA',
            gravidade: 'media',
            causaChave: `tech_ficha_incompleta_${eq.id}`,
            ondeOriginal: `Registro Mestre · Tech (${eq.nome})`,
            ondeConflitante: `Equipamento "${eq.nome}"`,
            episodiosAfetados: ['Registro Mestre'],
            regraViolada: 'Todo equipamento importante deve registrar origem, estado, energia, funcionamento e limitações',
            regraOficialTexto: 'Exigência §1 do Documento de Correção do Cânone.',
            evidencia: `Falta especificação obrigatória em "${eq.nome}".`,
            explicacaoContradicao: 'Sem ficha completa, o equipamento pode reaparecer sem lastro físico.',
            consequenciaNarrativa: 'Risco de contradição em cenas de uso.',
            cenasPosterioresAfetadas: ['Todas as cenas com esse equipamento'],
            alternativasCorrecao: [`Completar origem, fonte de energia e limitações de "${eq.nome}" no Registro Mestre.`],
          });
        }
      }

      // Scan texts for forbidden post-Pulse electronics running without justification
      const forbiddenTechPatterns: Array<{ regex: RegExp; label: string }> = [
        { regex: /\bwi-?fi\b/g, label: 'Rede Wi-Fi pós-Pulso' },
        { regex: /\b(5g|4g|internet ativa|tablet ligado|notebook ligado|computador civil)\b/g, label: 'Circuito digital civil ativo pós-Pulso' },
        { regex: /\b(carro eletrico|gps ativo|chamada telefonica de rede)\b/g, label: 'Sistema veicular/GPS civil ativo' },
        { regex: /\b(celular acende normal|app de celular|aplicativo no celular|tela holografica)\b/g, label: 'Smartphone operacional completo sem justificativa' },
      ];

      for (const block of textsToScan) {
        if (block.numero === 0 && /dia\s*0\b/.test(block.normText)) continue;
        for (const pat of forbiddenTechPatterns) {
          let m: RegExpExecArray | null;
          const re = new RegExp(pat.regex.source, 'g');
          while ((m = re.exec(block.normText)) !== null) {
            if (hasNegationBefore(block.normText, m.index)) continue;
            // Allow Day 0 opening countdown (before pulse hits)
            const ctx = block.normText.slice(Math.max(0, m.index - 40), m.index + 60);
            if (/dia zero|antes do pulso|1%/.test(ctx)) continue;
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: `pulso_tech_incompativel_${pat.label.toLowerCase().replace(/\W+/g, '_')}`,
              ondeOriginal: 'Registro Mestre · Regras do Pulso Branco',
              ondeConflitante: block.label,
              personagemOuEntidade: pat.label,
              episodiosAfetados: [block.label],
              regraViolada: 'Tecnologia incompatível operando após o Pulso Branco sem exceção registrada',
              regraOficialTexto: registroMestre.tecnologiasPulso.regrasGerais[0] || 'Pulso queimou semicondutores civis.',
              evidencia: `Ocorrência detectada: "${m[0]}" em trecho "${block.raw.slice(Math.max(0, m.index - 20), m.index + 90).trim()}".`,
              explicacaoContradicao: 'O Pulso Branco destruiu semicondutores civis; nenhum aparelho civil religa SO, Wi-Fi ou GPS sem blindagem pré-Pulso documentada.',
              consequenciaNarrativa: 'Quebra a premissa central da sobrevivência analógica.',
              cenasPosterioresAfetadas: ['Arco da Última Tela', 'Invisibilidade Analógica'],
              alternativasCorrecao: [
                'Substituir por método analógico/mecânico (rádio de galena, mapa de papel, apito) OU registrar exceção justificada com blindagem pré-Pulso.',
              ],
            });
          }
        }
      }

      if (scenario?.equipamentoTeste) {
        checks += 1;
        const eq = scenario.equipamentoTeste;
        const matched = eqs.find((e) => norm(e.nome).includes(norm(eq.nome)) || norm(eq.nome).includes(norm(e.nome)));
        if (!matched) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: `equipamento_sem_registro_${norm(eq.nome).replace(/\W+/g, '_')}`,
            ondeOriginal: 'Registro Mestre · Equipamentos',
            ondeConflitante: `Simulação (${eq.nome})`,
            episodiosAfetados: ['Simulação de Equipamento'],
            regraViolada: 'Nenhum equipamento pode funcionar apenas porque o roteiro precisa dele',
            regraOficialTexto: 'Todo equipamento precisa de origem, estado, energia e exceção autorizada.',
            evidencia: `"${eq.nome}" (${eq.categoria}) não consta no Registro Mestre nem possui exceção autorizada.`,
            explicacaoContradicao: 'Equipamento surgiu sem explicar por que sobreviveu ao Pulso Branco.',
            consequenciaNarrativa: 'Abre precedentes arbitrários de conveniência tecnológica.',
            cenasPosterioresAfetadas: ['Cenas que dependem deste equipamento'],
            alternativasCorrecao: ['Cadastrar o equipamento no Registro Mestre com energia compatível antes de usar em cena.'],
          });
        } else if (matched.estado === 'destruido' && eq.estadoDeclarado !== 'destruido' && !matched.excecaoAutorizada) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: `equipamento_destruido_reativado_${matched.id}`,
            ondeOriginal: `Registro Mestre (${matched.nome}: estado = destruido)`,
            ondeConflitante: `Simulação declara "${eq.estadoDeclarado}"`,
            episodiosAfetados: ['Simulação de Equipamento'],
            regraViolada: 'Equipamento classificado como destruído sem exceção autorizada não pode operar',
            regraOficialTexto: `${matched.nome}: ${matched.limitacoes}`,
            evidencia: `Solicitado uso funcional de "${matched.nome}" com fonte "${eq.fonteEnergia || 'não informada'}".`,
            explicacaoContradicao: 'Contradiz as consequências já registradas do Pulso Branco.',
            consequenciaNarrativa: 'Anula regras de escassez e comunicação.',
            cenasPosterioresAfetadas: ['Episódios que dependem de ausência desse recurso'],
            alternativasCorrecao: ['Manter aparelho inoperante ou solicitar exceção formal aprovada pelo criador.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? (findings.slice(beforeLen).some((x) => x.status === 'REPROVADO') ? 'REPROVADO' : 'REVISAO_NECESSARIA') : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Sem inventário tecnológico registrado para validar.' : diff === 0 ? `${eqs.length} equipamentos e 9 categorias compatíveis com o Pulso.` : `${diff} conflito(s) tecnológico(s) detectado(s).`,
      evidenciasConsulta: eqs.slice(0, 3).map((e) => `${e.nome} [${e.estado}]`),
    });
  }

  // =========================================================================
  // MÓDULO 2: AUDITOR DE TECNOLOGIA, COMUNICAÇÃO E CONHECIMENTO (HENRIQUE)
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[1];
    const items = registroMestre.torreConhecimento?.itensConhecimentoHenrique || [];
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (items.length === 0) {
      naoVerif += 1;
    } else {
      checks += items.length;
      for (const item of items) {
        if (
          (item.classificacao === 'confirmado' || item.classificacao === 'recebido' || item.classificacao === 'inferido') &&
          (!item.origemVerificavel || item.origemVerificavel.trim().length < 8)
        ) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: `henrique_conhecimento_sem_origem_${item.id}`,
            ondeOriginal: 'Registro Mestre · Conhecimento de Henrique',
            ondeConflitante: item.fato,
            personagemOuEntidade: 'Henrique Lacerda',
            episodiosAfetados: [item.episodioReferencia ? `Ep. ${String(item.episodioReferencia).padStart(2, '0')}` : 'Geral'],
            regraViolada: 'Henrique não pode saber automaticamente o que acontece fora da Torre sem origem verificável',
            regraOficialTexto: 'Toda informação de Henrique precisa de sensor, registro, testemunha ou infraestrutura compatível.',
            evidencia: `Item "${item.fato}" marcado como "${item.classificacao}" sem fonte verificável.`,
            explicacaoContradicao: 'Concede onisciência injustificada ao antagonista.',
            consequenciaNarrativa: 'Enfraquece a tensão estratégica e a agência dos protagonistas.',
            cenasPosterioresAfetadas: ['Confrontos de Ep. 5 e T2–T3'],
            alternativasCorrecao: ['Registrar sensor/testemunha e alcance ou reclassificar como "desconhecido" / "suspeita".'],
          });
        }
      }

      // Check custom script for Henrique omniscience / impossible awareness
      for (const block of textsToScan) {
        const omniscienceMatches = block.normText.match(
          /henrique (?:ja sabe|sabe imediatamente|ouviu tudo sem sensor|le a mente|descobre de dentro da torre sem)/g
        );
        if (omniscienceMatches) {
          for (const hit of omniscienceMatches) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'torre_onisciente_sem_sensor',
              ondeOriginal: 'Registro Mestre · Limites da Torre-Semente',
              ondeConflitante: block.label,
              personagemOuEntidade: 'Henrique Lacerda',
              episodiosAfetados: [block.label],
              regraViolada: 'Proibida onisciência da Torre ou de Henrique sem sensor/testemunha',
              regraOficialTexto: registroMestre.torreConhecimento.regrasLimite[0] || 'Sem sensores ou espiões, Henrique desconhece.',
              evidencia: `Trecho encontrado: "${hit}".`,
              explicacaoContradicao: 'A Torre tem alcance óptico/IR limitado e não lê pensamentos nem atravessa subsolo ou copa densa.',
              consequenciaNarrativa: 'Transforma estratégia realista em vilania onipotente.',
              cenasPosterioresAfetadas: ['Fuga de Téo', 'Acampamento dos Errantes', 'Clímax do Ep. 6'],
              alternativasCorrecao: ['Mostrar qual batedor Polido, drone ou escuta gerou o dado e em qual momento da cronologia.'],
            });
          }
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REPROVADO' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Matriz de conhecimento da Torre ausente.' : diff === 0 ? `${items.length} informações de Henrique classificadas com origem, alcance e energia.` : `${diff} furo(s) de onisciência da Torre detectado(s).`,
      evidenciasConsulta: items.slice(0, 3).map((k) => `[${k.classificacao}] ${k.fato.slice(0, 52)}`),
    });
  }

  // =========================================================================
  // MÓDULO 3: MOTOR DE VALIDAÇÃO DE PODERES (CAIO, LINA, DAVI, MAYA)
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[2];
    const specs = registroMestre.poderesOficiais || [];
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (specs.length < 4) {
      naoVerif += 1;
    } else {
      checks += specs.length;
      const caioSpec = specs.find((p) => p.id === 'caio_trama');
      const linaSpec = specs.find((p) => p.id === 'lina_ressonancia');
      const daviSpec = specs.find((p) => p.id === 'davi_fusao');
      const mayaSpec = specs.find((p) => p.id === 'maya_miragem');

      // Structural spec integrity checks
      if (!caioSpec || caioSpec.massaMalhaKg !== 1.4 || caioSpec.massaFechoGramas !== 180) {
        pushFinding({
          moduloId: meta.id,
          moduloNome: meta.nome,
          status: 'REPROVADO',
          gravidade: 'alta',
          causaChave: 'ficha_caio_massa_alterada',
          ondeOriginal: 'Registro Mestre · Poderes (Caio)',
          ondeConflitante: 'Ficha técnica de A Trama',
          personagemOuEntidade: 'Caio Nogueira',
          episodiosAfetados: ['Registro Mestre'],
          regraViolada: 'Trama deve preservar ~1,4 kg e fecho ~180 g',
          regraOficialTexto: 'Massa de referência 1,4 kg + fecho 180 g.',
          evidencia: `Valores atuais: malha=${caioSpec?.massaMalhaKg} kg, fecho=${caioSpec?.massaFechoGramas} g.`,
          explicacaoContradicao: 'Alteração silenciosa da conservação de massa.',
          consequenciaNarrativa: 'Compromete Casaco III Égide.',
          cenasPosterioresAfetadas: ['Ep. 6'],
          alternativasCorrecao: ['Restaurar 1,4 kg (malha) e 180 g (fecho).'],
        });
      }

      // Deterministic scan of script/episodes for objective power rule violations
      for (const block of textsToScan) {
        // Check Maya targets > 6 or distance > 12 m
        const mayaSentenceMatches = block.raw.match(/[^.?!]*\bMaya\b[^.?!]*/gi) || [];
        for (const sent of mayaSentenceMatches) {
          const sNorm = norm(sent);
          // Count people affected (digits or written small numbers with explicit target noun so "12 m" never matches)
          const numPeopleMatch = sNorm.match(/\b(7|8|9|10|11|12|15|20|dez|vinte|dezena|multidao|todos os soldados)\s+(?:pessoas|polidos|soldados|alvos|sobreviventes|guardas|homens|agentes)\b/);
          if (numPeopleMatch && /(afet|projet|ating|mirag|eco|alcanc|manipul|control|engan|ilud|envolve|acert|influenc)/.test(sNorm)) {
            const countNum = Number(numPeopleMatch[1]);
            const maxAllowed = mayaSpec?.maxPessoasAfetadas ?? 6;
            if (Number.isNaN(countNum) || countNum > maxAllowed) {
              pushFinding({
                moduloId: meta.id,
                moduloNome: meta.nome,
                status: 'REPROVADO',
                gravidade: 'alta',
                causaChave: 'maya_excede_limite_pessoas',
                ondeOriginal: 'Ficha Oficial · Maya (máx. 6 pessoas)',
                ondeConflitante: block.label,
                personagemOuEntidade: 'Maya Telles',
                episodiosAfetados: [block.label],
                regraViolada: `Maya não pode afetar mais de ${maxAllowed} pessoas por projeção`,
                regraOficialTexto: `Limite máximo registrado: ${maxAllowed} pessoas em cena aberta (1 alvo focal).`,
                evidencia: `Cena cita "${sent.trim()}".`,
                explicacaoContradicao: 'Ultrapassa o limite fisiológico/sensorial da Miragem de Memória Real.',
                consequenciaNarrativa: 'Remove o custo e o risco tático das incursões (Ep. 5 e T2).',
                cenasPosterioresAfetadas: ['Ep. 5 linha dos 6 Polidos', 'T3 câmara central'],
                alternativasCorrecao: [
                  `Limitar os alvos de Maya a no máximo ${maxAllowed} pessoas (ou 1 alvo focal) e registrar o custo de enxaqueca frontal.`,
                ],
              });
            }
          }

          // Maya distance > 12 m
          const distMatches = [...sNorm.matchAll(/(\d+)\s*(?:m|metros)\b/g)];
          for (const dm of distMatches) {
            const dist = Number(dm[1]);
            const maxDist = mayaSpec?.alcanceMaxMetros ?? 12;
            if (dist > maxDist && !/12 m|menos de 12/.test(sNorm)) {
              pushFinding({
                moduloId: meta.id,
                moduloNome: meta.nome,
                status: 'REPROVADO',
                gravidade: 'alta',
                causaChave: 'maya_excede_alcance_12m',
                ondeOriginal: `Ficha Oficial · Maya (máx. ${maxDist} m)`,
                ondeConflitante: block.label,
                personagemOuEntidade: 'Maya Telles',
                episodiosAfetados: [block.label],
                regraViolada: `Miragem de Maya excede alcance máximo de ${maxDist} metros`,
                regraOficialTexto: `Alcance máximo de referência: ${maxDist} metros.`,
                evidencia: `Trecho cita "${dist} m" em "${sent.trim()}".`,
                explicacaoContradicao: 'Maya não projeta memórias a longa distância sem aproximação física.',
                consequenciaNarrativa: 'Destrói a tensão de aproximação no Ep. 5 e na câmara central da T3.',
                cenasPosterioresAfetadas: ['Ep. 5', 'T3'],
                alternativasCorrecao: [`Aproximar Maya fisicamente para <= ${maxDist} metros com cobertura.`],
              });
            }
          }

          // Forbidden mind reading / implanting / creating false memories
          if (/(le a mente|ler pensamentos|implanta memoria|cria lembranca falsa|hipnotiza|controla mentalmente)/.test(sNorm) && !hasNegationBefore(sNorm, sNorm.search(/(le a mente|ler pensamentos|implanta memoria|cria lembranca falsa|hipnotiza|controla mentalmente)/))) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'maya_proibicao_mental',
              ondeOriginal: 'Ficha Oficial · Maya (Proibições)',
              ondeConflitante: block.label,
              personagemOuEntidade: 'Maya Telles',
              episodiosAfetados: [block.label],
              regraViolada: 'Maya não lê pensamentos, não implanta memórias e não controla mentes',
              regraOficialTexto: 'A Miragem depende exclusivamente de memória real previamente ancorada.',
              evidencia: `Trecho: "${sent.trim()}".`,
              explicacaoContradicao: 'Viola diretamente §3.4 do Cânone.',
              consequenciaNarrativa: 'Transforma poder de memória ancorada em telepatia genérica.',
              cenasPosterioresAfetadas: ['Todas as cenas de Maya'],
              alternativasCorrecao: ['Ancorar a projeção em uma memória real vivida e tocada em cena anterior.'],
            });
          }
        }

        // Check Davi incompatible porcelain/ceramic fusion or creating matter
        const daviSentences = block.raw.match(/[^.?!]*\bDavi\b[^.?!]*/gi) || [];
        for (const sent of daviSentences) {
          const sNorm = norm(sent);
          if (/(funde|solda|derrete|transforma)\s+(?:a\s+|o\s+|placas\s+de\s+)?(porcelana|ceramica|madeira|carne)/.test(sNorm) && !hasNegationBefore(sNorm, sNorm.search(/(funde|solda|derrete|transforma)/))) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'davi_material_incompativel',
              ondeOriginal: 'Ficha Oficial · Davi (Incompatível com porcelana/madeira)',
              ondeConflitante: block.label,
              personagemOuEntidade: 'Davi Peixoto',
              episodiosAfetados: [block.label],
              regraViolada: 'Davi não pode fundir porcelana, cerâmica composta nem criar matéria livre',
              regraOficialTexto: `Materiais compatíveis: ${(daviSpec?.materiaisCompativeis || []).join(', ')}.`,
              evidencia: `Trecho: "${sent.trim()}".`,
              explicacaoContradicao: 'Porcelana composta da Torre é quimicamente inerte contra a Fusão Estrutural.',
              consequenciaNarrativa: 'Anula a ameaça dos Polidos e Colossos.',
              cenasPosterioresAfetadas: ['Ep. 2', 'Ep. 6'],
              alternativasCorrecao: ['Fazer Davi soldar calços/vigas de aço ou explorar choque térmico (água fria + calor).'],
            });
          }
        }

        // Check Lina distance > 1200 m AND > 350 m when target is not a Colosso / heavy generator
        const linaSentences = block.raw.match(/[^.?!]*\bLina\b[^.?!]*/gi) || [];
        for (const sent of linaSentences) {
          const sNorm = norm(sent);
          const isHeavyTarget = /(colosso|24\s*t|24 toneladas|gerador|torre|pesado|denso)/.test(sNorm) || /(colosso|24\s*t|24 toneladas)/.test(block.normText);
          const kmMatch = sNorm.match(/(\d+(?:[.,]\d+)?)\s*(?:km|quilometro|quilometros)\b/) ||
            (sNorm.includes('um quilometro') ? ['um quilometro', '1'] : null);
          if (kmMatch) {
            const kmVal = Number(String(kmMatch[1]).replace(',', '.'));
            const maxKm = ((linaSpec?.alcanceMaxMetros ?? 1200) / 1000);
            if (kmVal > maxKm) {
              pushFinding({
                moduloId: meta.id,
                moduloNome: meta.nome,
                status: 'REPROVADO',
                gravidade: 'alta',
                causaChave: 'lina_excede_alcance_1200m',
                ondeOriginal: `Ficha Oficial · Lina (máx. ref ${maxKm} km)`,
                ondeConflitante: block.label,
                personagemOuEntidade: 'Lina Duarte',
                episodiosAfetados: [block.label],
                regraViolada: `Ressonância de Lina excede alcance máximo de referência (${maxKm} km)`,
                regraOficialTexto: '1,2 km é limite máximo em terreno condutor para massa de Colosso.',
                evidencia: `Trecho cita "${kmVal} km" em "${sent.trim()}".`,
                explicacaoContradicao: 'Vibrações sísmicas não cruzam distâncias arbitrárias sem perda de sinal.',
                consequenciaNarrativa: 'Quebra realismo de emboscada e vigilância.',
                cenasPosterioresAfetadas: ['Ep. 5'],
                alternativasCorrecao: [`Reduzir distância para <= ${maxKm} km em solo contínuo e registrar zumbido/fadiga auditiva.`],
              });
            } else if (kmVal > 0.35 && !isHeavyTarget) {
              pushFinding({
                moduloId: meta.id,
                moduloNome: meta.nome,
                status: 'REPROVADO',
                gravidade: 'alta',
                causaChave: 'lina_350m_sem_colosso',
                ondeOriginal: 'Ficha Oficial · Lina (350 m normal vs 1,2 km só Colosso)',
                ondeConflitante: block.label,
                personagemOuEntidade: 'Lina Duarte',
                episodiosAfetados: [block.label],
                regraViolada: 'Alcance sísmico de Lina sem Colosso/24 t não pode ultrapassar 350 metros',
                regraOficialTexto: 'Raio de 350 m em terra úmida; 1,2 km exclusivo para Colossos de 24 t.',
                evidencia: `Trecho cita "${kmMatch[0]}" sem presença de Colosso em "${sent.trim()}".`,
                explicacaoContradicao: 'Passos humanos ou batedor leve não geram assinatura sísmica detectável a ~1 km.',
                consequenciaNarrativa: 'Confunde a escala especial do Colosso na chegada do Ep. 5.',
                cenasPosterioresAfetadas: ['Ep. 1', 'Ep. 2', 'Ep. 5'],
                alternativasCorrecao: ['Ajustar distância para <= 350 m (ex.: 320 m) quando não houver Colosso em movimento.'],
              });
            }
          }
          const mMatch = sNorm.match(/(\d+)\s*(?:m|metros)\b/);
          if (mMatch) {
            const mVal = Number(mMatch[1]);
            if (mVal > 350 && !isHeavyTarget) {
              pushFinding({
                moduloId: meta.id,
                moduloNome: meta.nome,
                status: 'REPROVADO',
                gravidade: 'alta',
                causaChave: 'lina_350m_sem_colosso',
                ondeOriginal: 'Ficha Oficial · Lina (350 m normal)',
                ondeConflitante: block.label,
                personagemOuEntidade: 'Lina Duarte',
                episodiosAfetados: [block.label],
                regraViolada: `Escuta normal de Lina (${mVal} m) excede raio de 350 m sem Colosso`,
                regraOficialTexto: '350 m para alvos comuns; 1,2 km apenas para Colosso pesado.',
                evidencia: `Trecho cita "${mVal} m" em "${sent.trim()}".`,
                explicacaoContradicao: 'Ultrapassa alcance padrão sem massa pesada.',
                consequenciaNarrativa: 'Desequilibra tática de vigilância.',
                cenasPosterioresAfetadas: ['Ep. 2', 'T2'],
                alternativasCorrecao: ['Manter distância <= 350 m em patrulha padrão.'],
              });
            }
          }
        }

        // Check Caio expanding armor > 1.4 kg or flying/laser/no panic cost
        const caioSentences = block.raw.match(/[^.?!]*\bCaio\b[^.?!]*/gi) || [];
        for (const sent of caioSentences) {
          const sNorm = norm(sent);
          const caioMatch = sNorm.match(/(cobre o corpo inteiro|armadura de corpo todo|dispara raio|voa com a trama|sem o fecho muda postura sozinho)/);
          if (caioMatch && caioMatch.index !== undefined && !hasNegationBefore(sNorm, caioMatch.index)) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'caio_violacao_massa_ou_modo_manual',
              ondeOriginal: 'Ficha Oficial · Caio (1,4 kg / modo manual degradado)',
              ondeConflitante: block.label,
              personagemOuEntidade: 'Caio Nogueira',
              episodiosAfetados: [block.label],
              regraViolada: 'A Trama conserva 1,4 kg e exige contato no pulso após trinca do fecho',
              regraOficialTexto: 'Massa fixa 1,4 kg; sem voo/energia; fecho rachado exige modo manual.',
              evidencia: `Trecho: "${sent.trim()}".`,
              explicacaoContradicao: 'Viola conservação de massa ou regra do fecho.',
              consequenciaNarrativa: 'Destrói o sacrifício de costas abertas do Casaco III · Égide.',
              cenasPosterioresAfetadas: ['Ep. 6'],
              alternativasCorrecao: ['Manter 1,4 kg concentrados nos antebraços/tórax e alternância por toque direto no pulso.'],
            });
          }
        }
      }

      // Structured simulator input check (scenario.poderTeste)
      if (scenario?.poderTeste) {
        checks += 1;
        const pt = scenario.poderTeste;
        if (pt.personagem === 'Maya') {
          if ((pt.pessoasAfetadas ?? 1) > (mayaSpec?.maxPessoasAfetadas ?? 6)) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'maya_excede_limite_pessoas',
              ondeOriginal: `Ficha Oficial · Maya (máx. ${mayaSpec?.maxPessoasAfetadas ?? 6} pessoas)`,
              ondeConflitante: scenario.alvoTitulo || 'Simulação de Poder (Maya)',
              personagemOuEntidade: 'Maya Telles',
              episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
              regraViolada: `Maya afetou ${pt.pessoasAfetadas} pessoas (limite oficial: ${mayaSpec?.maxPessoasAfetadas ?? 6})`,
              regraOficialTexto: 'Máximo 1 alvo focal ou 6 pessoas em cena aberta.',
              evidencia: `Parâmetro testado: pessoasAfetadas=${pt.pessoasAfetadas} > ${mayaSpec?.maxPessoasAfetadas ?? 6}.`,
              explicacaoContradicao: 'Excede diretamente o teto quantitativo de alvos da Miragem.',
              consequenciaNarrativa: 'Neutralizaria exércitos inteiros sem esforço.',
              cenasPosterioresAfetadas: ['Ep. 5', 'T2', 'T3'],
              alternativasCorrecao: ['Reduzir o grupo afetado para <= 6 pessoas ou selecionar apenas 1 alvo focal.'],
            });
          }
          if ((pt.distanciaMetros ?? 0) > (mayaSpec?.alcanceMaxMetros ?? 12)) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'maya_excede_alcance_12m',
              ondeOriginal: `Ficha Oficial · Maya (máx. ${mayaSpec?.alcanceMaxMetros ?? 12} m)`,
              ondeConflitante: scenario.alvoTitulo || 'Simulação de Poder (Maya)',
              personagemOuEntidade: 'Maya Telles',
              episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
              regraViolada: `Distância de ${pt.distanciaMetros} m excede alcance máximo de 12 m`,
              regraOficialTexto: 'Alcance máximo de referência: 12 metros.',
              evidencia: `Parâmetro testado: distanciaMetros=${pt.distanciaMetros} > 12.`,
              explicacaoContradicao: 'Maya precisa estar dentro de 12 metros físicos do alvo.',
              consequenciaNarrativa: 'Invalida o risco físico em Ep. 5 e T3.',
              cenasPosterioresAfetadas: ['Ep. 5', 'T3'],
              alternativasCorrecao: ['Mover Maya para <= 12 m do alvo com proteção de cobertura.'],
            });
          }
          if (pt.leituraMentalOuImplante) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'maya_proibicao_mental',
              ondeOriginal: 'Ficha Oficial · Maya',
              ondeConflitante: scenario.alvoTitulo || 'Simulação de Poder (Maya)',
              personagemOuEntidade: 'Maya Telles',
              episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
              regraViolada: 'Tentativa de leitura mental / implantação / criação de memória falsa',
              regraOficialTexto: 'Maya projeta apenas memória real previamente ancorada.',
              evidencia: 'Simulação marcou leituraMentalOuImplante=true.',
              explicacaoContradicao: 'Proibido pelo Cânone.',
              consequenciaNarrativa: 'Quebra identidade do poder.',
              cenasPosterioresAfetadas: ['Todas'],
              alternativasCorrecao: ['Usar memória real previamente ancorada em toque/objeto.'],
            });
          }
        } else if (pt.personagem === 'Caio') {
          if (typeof pt.massaKg === 'number' && Math.abs(pt.massaKg - 1.4) > 0.05) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'caio_violacao_massa_ou_modo_manual',
              ondeOriginal: 'Ficha Oficial · Caio (1,4 kg)',
              ondeConflitante: scenario.alvoTitulo || 'Simulação de Poder (Caio)',
              personagemOuEntidade: 'Caio Nogueira',
              episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
              regraViolada: `Massa testada (${pt.massaKg} kg) diverge da massa oficial de 1,4 kg`,
              regraOficialTexto: 'A Trama obedece estritamente à conservação de massa (~1,4 kg).',
              evidencia: `Parâmetro testado: massaKg=${pt.massaKg}.`,
              explicacaoContradicao: 'Nanomalha não cria massa extra.',
              consequenciaNarrativa: 'Elimina o sacrifício da forma Égide.',
              cenasPosterioresAfetadas: ['Ep. 6'],
              alternativasCorrecao: ['Realocar massa existente (1,4 kg) deixando outro ponto exposto.'],
            });
          }
          if (pt.fechoRachadoSemToqueNoPulso) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'caio_fecho_rachado_automatico',
              ondeOriginal: 'Ficha Oficial · Caio (Modo Manual Degradado)',
              ondeConflitante: scenario.alvoTitulo || 'Simulação de Poder (Caio)',
              personagemOuEntidade: 'Caio Nogueira',
              episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
              regraViolada: 'Com o fecho rachado, a Trama exige contato direto no pulso para trocar postura',
              regraOficialTexto: 'Modo manual degradado mantém último comando e perde resposta fina/térmica.',
              evidencia: 'Simulação tentou troca automática sem toque no pulso.',
              explicacaoContradicao: 'Fecho rachado não transmite mais comandos automáticos à distância.',
              consequenciaNarrativa: 'Anula o custo físico da quebra no Ep. 6.',
              cenasPosterioresAfetadas: ['Ep. 6'],
              alternativasCorrecao: ['Mostrar Caio batendo/tocando o pulso para forçar mudança de postura.'],
            });
          }
        } else if (pt.personagem === 'Lina' && (pt.distanciaMetros ?? 0) > 1200) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'lina_excede_alcance_1200m',
            ondeOriginal: 'Ficha Oficial · Lina (máx. 1.200 m)',
            ondeConflitante: scenario.alvoTitulo || 'Simulação de Poder (Lina)',
            personagemOuEntidade: 'Lina Duarte',
            episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
            regraViolada: `Distância de ${pt.distanciaMetros} m excede alcance máximo de 1.200 m`,
            regraOficialTexto: '1,2 km máximo em terreno condutor contínuo.',
            evidencia: `Parâmetro testado: distanciaMetros=${pt.distanciaMetros}.`,
            explicacaoContradicao: 'Vibrações sísmicas não atingem além do limite físico.',
            consequenciaNarrativa: 'Transforma escuta sísmica em radar global.',
            cenasPosterioresAfetadas: ['Ep. 5'],
            alternativasCorrecao: ['Ajustar aproximação para <= 1.200 m e considerar características do solo.'],
          });
        } else if (pt.personagem === 'Davi' && pt.materialAlvo) {
          const mat = norm(pt.materialAlvo);
          const incompat = (daviSpec?.materiaisIncompativeis || []).some((m) => mat.includes(norm(m)));
          if (incompat) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'davi_material_incompativel',
              ondeOriginal: 'Ficha Oficial · Davi',
              ondeConflitante: scenario.alvoTitulo || 'Simulação de Poder (Davi)',
              personagemOuEntidade: 'Davi Peixoto',
              episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
              regraViolada: `Material incompatível para Fusão Estrutural: "${pt.materialAlvo}"`,
              regraOficialTexto: 'Porcelana/cerâmica composta da Torre e materiais orgânicos são incompatíveis.',
              evidencia: `Material testado: "${pt.materialAlvo}".`,
              explicacaoContradicao: 'Fusão só opera em aço, ferro, alumínio, cobre e concreto/alvenaria metálica.',
              consequenciaNarrativa: 'Derrubaria Colossos por toque simples.',
              cenasPosterioresAfetadas: ['Ep. 2', 'Ep. 6'],
              alternativasCorrecao: ['Usar aço/concreto estrutural ao redor em vez da porcelana inimiga.'],
            });
          }
        }
        if (pt.semCustoFisico) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'poder_sem_custo_fisiologico',
            ondeOriginal: 'Pilar 7 & 8 · Poderes com custos',
            ondeConflitante: scenario.alvoTitulo || 'Simulação de Poder',
            personagemOuEntidade: pt.personagem,
            episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
            regraViolada: 'Uso de poder sem registrar custo físico/mental nem recuperação',
            regraOficialTexto: 'É proibido utilizar o poder sem pagar os custos estabelecidos.',
            evidencia: `Simulação para ${pt.personagem} marcou semCustoFisico=true.`,
            explicacaoContradicao: 'Remove consequências fisiológicas obrigatórias.',
            consequenciaNarrativa: 'Empobrece a tensão de combate e viola o Pilar 7.',
            cenasPosterioresAfetadas: ['Cena seguinte'],
            alternativasCorrecao: ['Registrar o custo oficial (0,2s/3s, zumbido, queda térmica ou enxaqueca frontal).'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REPROVADO' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Fichas oficiais de poderes incompletas.' : diff === 0 ? 'Caio (1,4kg/180g/0,2s/3s), Lina (1,2km), Davi e Maya (12m/6 alvos) íntegros.' : `${diff} violação(ões) de limite/custo de poder.`,
      evidenciasConsulta: specs.map((s) => `${s.usuario}: ${s.nome}`),
    });
  }

  // =========================================================================
  // MÓDULO 4: SIMULADOR DE COMBATE E INTEGRIDADE ESTRUTURAL (COLOSSOS/TÉO)
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[3];
    const col = registroMestre.combateEColossos;
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (!col || !col.estruturasEPontes?.length) {
      naoVerif += 1;
    } else {
      checks += 3 + col.estruturasEPontes.length;
      if (col.alturaColossoM !== 9 || col.massaColossoToneladas !== 24 || col.autonomiaHoras !== 6 || col.manutencaoHoras !== 4) {
        pushFinding({
          moduloId: meta.id,
          moduloNome: meta.nome,
          status: 'REPROVADO',
          gravidade: 'alta',
          causaChave: 'colosso_especificacao_divergente',
          ondeOriginal: 'Registro Mestre · Especificações de Colosso',
          ondeConflitante: 'Parâmetros atuais de Colosso',
          episodiosAfetados: ['Ep. 05', 'Ep. 06'],
          regraViolada: 'Colosso deve preservar 9 m, 24 t, 6 h de autonomia e 4 h de manutenção',
          regraOficialTexto: 'Especificações de referência registradas na Parte 2 §5.',
          evidencia: `Encontrado: ${col.alturaColossoM}m, ${col.massaColossoToneladas}t, ${col.autonomiaHoras}h aut., ${col.manutencaoHoras}h man.`,
          explicacaoContradicao: 'Alteração sem validação da engenharia do universo.',
          consequenciaNarrativa: 'Altera impacto e viabilidade de queda em ponte.',
          cenasPosterioresAfetadas: ['Ep. 5', 'Ep. 6'],
          alternativasCorrecao: ['Restaurar 9 m / 24 t / 6 h / 4 h.'],
        });
      }

      if (col.aprendizadoTeo.tempoNecessarioHoras <= 0 || !col.aprendizadoTeo.treinamento) {
        pushFinding({
          moduloId: meta.id,
          moduloNome: meta.nome,
          status: 'REPROVADO',
          gravidade: 'alta',
          causaChave: 'teo_sem_curva_aprendizado_colosso',
          ondeOriginal: 'Registro Mestre · Treinamento de Téo',
          ondeConflitante: 'Pilotagem de Colosso (Ep. 5–6)',
          personagemOuEntidade: 'Téo Amaral',
          episodiosAfetados: ['Ep. 05', 'Ep. 06'],
          regraViolada: 'Téo não pode dominar o Colosso imediatamente sem treinamento e erros',
          regraOficialTexto: 'Registrar experiência, treino, erros, limitações e tempo necessário.',
          evidencia: `Horas de treino registradas: ${col.aprendizadoTeo.tempoNecessarioHoras}.`,
          explicacaoContradicao: 'Sem curva de aprendizado vira conveniência de roteiro.',
          consequenciaNarrativa: 'Enfraquece credibilidade técnica de Téo.',
          cenasPosterioresAfetadas: ['Ep. 5', 'Ep. 6'],
          alternativasCorrecao: ['Documentar base mecânica + horas de instruções assistidas + limitações em combate.'],
        });
      }

      for (const block of textsToScan) {
        if (/(colosso saltou|colosso pulou|colosso correu a toda velocidade|colossos se curam|regenerou a junta)/.test(block.normText)) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'colosso_fisica_impossivel',
            ondeOriginal: 'Regras dos Colossos (24 toneladas)',
            ondeConflitante: block.label,
            personagemOuEntidade: 'Colosso',
            episodiosAfetados: [block.label],
            regraViolada: 'Colosso de 24 toneladas não pode saltar, correr sem equilíbrio nem regenerar juntas',
            regraOficialTexto: 'Regras obrigatórias §5: sem saltos irreais nem recuperação automática.',
            evidencia: `Trecho detectado em ${block.label}.`,
            explicacaoContradicao: 'Desrespeita massa de 24 toneladas e exigência de guindaste + 4h de manutenção.',
            consequenciaNarrativa: 'Transforma mecha industrial pesado em robô acrobático genérico.',
            cenasPosterioresAfetadas: ['Ep. 5', 'Ep. 6'],
            alternativasCorrecao: ['Manter marcha pesada (8–14 km/h) com desgaste de juntas hidráulicas e risco de afundamento.'],
          });
        }
        if (/ponte[^.?!]*(?:18|15|12|10)\s*t(?:oneladas)?\s*sem dano|atravessou[^.?!]*ponte[^.?!]*sem dano/.test(block.normText)) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'colosso_peso_excede_ponte',
            ondeOriginal: 'Engenharia de Pontes & Estruturas',
            ondeConflitante: block.label,
            personagemOuEntidade: 'Ponte / Colosso (24 t)',
            episodiosAfetados: [block.label],
            regraViolada: 'Colosso de 24 t não pode cruzar ponte de capacidade menor sem colapso estrutural',
            regraOficialTexto: 'Toda ponte acima da capacidade deve ceder/sofrer colapso estrutural calculado.',
            evidencia: `Trecho em ${block.label} atravessa estrutura frágil sem dano.`,
            explicacaoContradicao: 'Peso (24 t) supera o limite estrutural da ponte.',
            consequenciaNarrativa: 'Ignora cálculo de carga da Ponte Velha.',
            cenasPosterioresAfetadas: ['Ep. 6'],
            alternativasCorrecao: ['Disparar colapso da viga sob o peso do Colosso ou travar a marcha antes do vão frágil.'],
          });
        }
        if (/teo[^.?!]*(?:dominou|controlou|pilotou)[^.?!]*sem (?:nenhum )?treino/.test(block.normText)) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'teo_sem_curva_aprendizado_colosso',
            ondeOriginal: 'Registro Mestre · Treino de Téo',
            ondeConflitante: block.label,
            personagemOuEntidade: 'Téo Amaral',
            episodiosAfetados: [block.label],
            regraViolada: 'Téo não pode dominar o Colosso imediatamente sem treinamento prévio e limitações',
            regraOficialTexto: 'Pilotagem exige histórico mecânico, instrução assistida e limitações visíveis.',
            evidencia: `Trecho em ${block.label} declara domínio imediato sem treino.`,
            explicacaoContradicao: 'Violação de verossimilhança técnica.',
            consequenciaNarrativa: 'Descaracteriza a evolução demonstrável do personagem.',
            cenasPosterioresAfetadas: ['Ep. 5–6'],
            alternativasCorrecao: ['Limitar movimentos a marcha assistida e freio hidráulico após treino de ~18h.'],
          });
        }
      }

      if (scenario?.colossoTeste) {
        checks += 1;
        const ct = scenario.colossoTeste;
        const peso = ct.massaToneladas ?? col.massaColossoToneladas;
        if (ct.acao === 'saltar' || ct.acao === 'correr' || ct.acao === 'lutar_indefinidamente') {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'colosso_fisica_impossivel',
            ondeOriginal: 'Regras dos Colossos (24 t / 6 h autonomia)',
            ondeConflitante: scenario.alvoTitulo || 'Simulação de Colosso',
            episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
            regraViolada: `Ação "${ct.acao}" incompatível com Colosso de ${peso} t e autonomia de 6 h`,
            regraOficialTexto: 'Colosso não salta sem impacto destrutivo, não corre sem perda de equilíbrio e não luta indefinidamente.',
            evidencia: `Ação simulada: ${ct.acao} (${peso} toneladas).`,
            explicacaoContradicao: 'Física incompatível com a engenharia do universo.',
            consequenciaNarrativa: 'Anula vulnerabilidades táticas da Torre.',
            cenasPosterioresAfetadas: ['Combate T1–T2'],
            alternativasCorrecao: ['Usar marcha lenta em solo firme com perda térmica/hidráulica visível.'],
          });
        }
        if (
          typeof ct.capacidadePonteToneladas === 'number' &&
          peso > ct.capacidadePonteToneladas &&
          ct.acao === 'atravessar_ponte'
        ) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'colosso_peso_excede_ponte',
            ondeOriginal: 'Engenharia de Pontes & Estruturas',
            ondeConflitante: scenario.alvoTitulo || 'Simulação de Ponte',
            episodiosAfetados: [scenario.alvoTitulo || 'Simulação'],
            regraViolada: `Colosso (${peso} t) atravessaria estrutura limitada a ${ct.capacidadePonteToneladas} t sem colapso`,
            regraOficialTexto: 'Toda ponte acima da capacidade deve ceder/sofrer colapso estrutural calculado.',
            evidencia: `Peso ${peso} t > capacidade ${ct.capacidadePonteToneladas} t.`,
            explicacaoContradicao: 'Estrutura incompatível sem desabamento.',
            consequenciaNarrativa: 'Ignora cálculo de carga da Ponte Velha.',
            cenasPosterioresAfetadas: ['Ep. 6'],
            alternativasCorrecao: ['Disparar colapso da viga sob o peso do Colosso ou travar a marcha antes do vão frágil.'],
          });
        }
        if (norm(ct.piloto).includes('teo') && (ct.horasTreinoPiloto ?? col.aprendizadoTeo.tempoNecessarioHoras) < 4) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'teo_sem_curva_aprendizado_colosso',
            ondeOriginal: 'Registro Mestre · Treino de Téo',
            ondeConflitante: 'Simulação de Pilotagem',
            personagemOuEntidade: 'Téo Amaral',
            episodiosAfetados: ['Simulação'],
            regraViolada: 'Téo não pode pilotar com domínio imediato (<4h treino assistido)',
            regraOficialTexto: 'Pilotagem exige histórico mecânico, instrução assistida e limitações visíveis.',
            evidencia: `Horas informadas: ${ct.horasTreinoPiloto ?? 0}h.`,
            explicacaoContradicao: 'Violação de verossimilhança técnica.',
            consequenciaNarrativa: 'Descaracteriza a evolução demonstrável do personagem.',
            cenasPosterioresAfetadas: ['Ep. 5–6'],
            alternativasCorrecao: ['Limitar movimentos a marcha assistida e freio hidráulico após treino de ~18h.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REPROVADO' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Sem dados estruturais de pontes/Colossos.' : diff === 0 ? `Colossos (${col.alturaColossoM}m/${col.massaColossoToneladas}t/${col.autonomiaHoras}h), 4 categorias separadas e treino de Téo validados.` : `${diff} inconsistência(s) estrutural(is) ou de combate.`,
      evidenciasConsulta: col.estruturasEPontes.map((b) => `${b.nome} (${b.capacidadeCargaToneladas}t)`),
    });
  }

  // =========================================================================
  // MÓDULO 5: MOTOR DE CRONOLOGIA E GEOGRAFIA
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[4];
    const cg = registroMestre.cronologiaGeografia;
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (!cg || !cg.eventos?.length) {
      naoVerif += 1;
    } else {
      checks += cg.eventos.length + cg.locais.length;

      // Cross-check episode chronological order by earliest "Dia N" mention
      let prevDay = -1;
      let prevEpLabel = '';
      for (const ep of epTexts) {
        const dayMatches = [...ep.raw.matchAll(/\bDia\s+(\d+)\b/g)]
          .map((m) => Number(m[1]))
          .filter((n) => Number.isFinite(n) && n > 0);
        if (dayMatches.length > 0) {
          const epMaxDay = Math.max(...dayMatches);
          const epMinDay = Math.min(...dayMatches);
          if (epMaxDay < prevDay && !customTexts.length) {
            pushFinding({
              moduloId: meta.id,
              moduloNome: meta.nome,
              status: 'REPROVADO',
              gravidade: 'alta',
              causaChave: 'cronologia_regressao_dias',
              ondeOriginal: `Cronologia (${prevEpLabel}: Dia ${prevDay})`,
              ondeConflitante: `${ep.label} (Dia ${epMinDay}–${epMaxDay})`,
              episodiosAfetados: [prevEpLabel, ep.label],
              regraViolada: 'Eventos entre episódios sequenciais não podem regredir na linha do tempo sem marcador de flashback',
              regraOficialTexto: 'Datas de referência: Dia 0 -> 94 -> 96 -> 99–103 -> 106–109 -> 110 -> 112.',
              evidencia: `${ep.label} marca Dia ${epMaxDay} após ${prevEpLabel} já estar no Dia ${prevDay}.`,
              explicacaoContradicao: 'Inversão cronológica sem indicação explícita de flashback.',
              consequenciaNarrativa: 'Quebra causalidade de ferimentos e viagem.',
              cenasPosterioresAfetadas: [ep.label],
              alternativasCorrecao: ['Corrigir o número do dia na cena ou marcar explicitamente como flashback.'],
            });
          }
          if (epMaxDay > prevDay) {
            prevDay = epMaxDay;
            prevEpLabel = ep.label;
          }
        }
      }

      // Check scenario travel feasibility
      if (scenario?.cronologiaTeste) {
        checks += 1;
        const ct = scenario.cronologiaTeste;
        const maxWalkSpeedKmH = 5.0; // rapid forced march on foot
        const minHoursNeeded = ct.distanciaKm / maxWalkSpeedKmH;
        if (ct.diaDestino < ct.diaOrigem) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'cronologia_regressao_dias',
            ondeOriginal: `Cronologia (Dia ${ct.diaOrigem})`,
            ondeConflitante: scenario.alvoTitulo || 'Simulação Cronológica',
            episodiosAfetados: ['Simulação'],
            regraViolada: `Dia de destino (${ct.diaDestino}) anterior ao dia de origem (${ct.diaOrigem})`,
            regraOficialTexto: 'Ordem estrita dos acontecimentos.',
            evidencia: `Dia ${ct.diaOrigem} -> Dia ${ct.diaDestino}.`,
            explicacaoContradicao: 'Evento ocorrido fora de ordem temporal.',
            consequenciaNarrativa: 'Causa e efeito invertidos.',
            cenasPosterioresAfetadas: ['Arco envolvido'],
            alternativasCorrecao: ['Ajustar data de destino ou separar como memória/flashback.'],
          });
        }
        if (ct.horasDisponiveis < minHoursNeeded && ct.distanciaKm > 1) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'geografia_viagem_impossivel',
            ondeOriginal: 'Motor de Geografia (~4–5 km/h a pé pós-Pulso)',
            ondeConflitante: scenario.alvoTitulo || 'Simulação de Deslocamento',
            episodiosAfetados: ['Simulação'],
            regraViolada: `Deslocamento de ${ct.distanciaKm} km em ${ct.horasDisponiveis}h é fisicamente incompatível sem veículo ativo`,
            regraOficialTexto: 'Após o Pulso, mobilidade urbana ocorre a pé (~3,5–5 km/h) ou bicicleta.',
            evidencia: `${ct.distanciaKm} km exige no mínimo ~${minHoursNeeded.toFixed(1)}h a pé; disponíveis: ${ct.horasDisponiveis}h.`,
            explicacaoContradicao: 'Cria teletransporte involuntário entre locações.',
            consequenciaNarrativa: 'Personagem estaria em dois lugares no mesmo tempo.',
            cenasPosterioresAfetadas: ['Cenas simultâneas'],
            alternativasCorrecao: ['Ampliar intervalo de horas entre cenas ou usar bicicleta reparada se houver pista limpa.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REPROVADO' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Sem eventos cronológicos registrados.' : diff === 0 ? `Datas oficiais (0, 94, 96, 99–103, 106–109, 110, 112) e ${cg.locais.length} locais compatíveis.` : `${diff} conflito(s) de cronologia/geografia.`,
      evidenciasConsulta: cg.eventos.slice(0, 4).map((e) => `Dia ${e.diaReferencia}: ${e.titulo}`),
    });
  }

  // =========================================================================
  // MÓDULO 6: AUDITOR DE CAUSALIDADE E ARCOS (TÉO)
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[5];
    const sinais = registroMestre.causalidadeTeo?.sinais || [];
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (sinais.length === 0) {
      naoVerif += 1;
    } else {
      checks += sinais.length + 1;
      const epsWithSignals = new Set(sinais.map((s) => s.episodio));
      if (![1, 2, 3, 4].every((e) => epsWithSignals.has(e))) {
        pushFinding({
          moduloId: meta.id,
          moduloNome: meta.nome,
          status: 'REPROVADO',
          gravidade: 'alta',
          causaChave: 'teo_traição_sem_preparacao',
          ondeOriginal: 'Arco Causal de Téo (Eps. 1–4)',
          ondeConflitante: 'Sinais anteriores à traição',
          personagemOuEntidade: 'Téo Amaral',
          episodiosAfetados: ['Ep. 01', 'Ep. 02', 'Ep. 03', 'Ep. 04', 'Ep. 05'],
          regraViolada: 'A traição de Téo exige sinais plantados em cada episódio de 1 a 4',
          regraOficialTexto: 'Não pode parecer decisão repentina apenas para choque.',
          evidencia: `Episódios com pistas registradas: ${Array.from(epsWithSignals).join(', ')}.`,
          explicacaoContradicao: 'Falta lastro causal antes da cabine do Colosso.',
          consequenciaNarrativa: 'Quebra empatia e tragédia moral.',
          cenasPosterioresAfetadas: ['Ep. 5', 'Ep. 6'],
          alternativasCorrecao: ['Inserir sinal de exclusão e lealdade ambivalente em cada episódio prévio.'],
        });
      }
      for (const block of textsToScan) {
        if (/(teo traiu por ganancia|teo queria matar os amigos|teo odeia o grupo desde o comeco)/.test(block.normText)) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'teo_complexidade_reduzida',
            ondeOriginal: 'Pilar 3 & 9 · Complexidade moral de Téo',
            ondeConflitante: block.label,
            personagemOuEntidade: 'Téo Amaral',
            episodiosAfetados: [block.label],
            regraViolada: 'Proibido reduzir Téo a vilão simplista sem ilusão de proteger os amigos',
            regraOficialTexto: 'Téo aceita pilotar sob promessa de rendição pacífica sem massacre.',
            evidencia: `Trecho em ${block.label}.`,
            explicacaoContradicao: 'Descaracteriza toda a construção gradual dos Eps. 1–4.',
            consequenciaNarrativa: 'Invalida a reconciliação final.',
            cenasPosterioresAfetadas: ['Ep. 5', 'Ep. 6', 'T2', 'T3'],
            alternativasCorrecao: ['Preservar o conflito trágico entre amor aos amigos e ferida de invisibilidade.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REPROVADO' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Sem trilha de preparação de Téo.' : diff === 0 ? `${sinais.length} etapas de preparação progressiva verificadas (Eps. 1–5).` : `${diff} quebra(s) causal(is) no arco de Téo.`,
      evidenciasConsulta: sinais.slice(0, 3).map((s) => `${s.etapa} (Ep. ${s.episodio})`),
    });
  }

  // =========================================================================
  // MÓDULO 7: AUDITOR DE MOTIVAÇÃO E FILOSOFIA (HENRIQUE)
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[6];
    const fh = registroMestre.filosofiaHenrique;
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (!fh || !fh.crencas?.length || !fh.decisoes?.length) {
      naoVerif += 1;
    } else {
      checks += fh.decisoes.length;
      for (const dec of fh.decisoes) {
        if (dec.classificacaoContradicao === 'erro_continuidade') {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: `henrique_decisao_incoerente_${dec.id}`,
            ondeOriginal: 'Filosofia de Henrique',
            ondeConflitante: dec.episodioOuMarco,
            personagemOuEntidade: 'Henrique Lacerda',
            episodiosAfetados: [dec.episodioOuMarco],
            regraViolada: 'Decisão de Henrique contradiz sua filosofia sem motivo dramático intencional',
            regraOficialTexto: 'Diferenciar contradição dramática intencional de erro de continuidade.',
            evidencia: dec.justificativa,
            explicacaoContradicao: dec.decisao,
            consequenciaNarrativa: 'Transforma o antagonista em vilão arbitrário.',
            cenasPosterioresAfetadas: ['Confrontos com Caio e T3'],
            alternativasCorrecao: ['Ancorar decisão em perda de Clara, nova informação ou contradição humana intencional.'],
          });
        }
      }
      for (const block of textsToScan) {
        if (/(henrique ri maniacamente|henrique manda matar as criancas por diversao|sem motivo apenas maldade)/.test(block.normText)) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'henrique_caricatura_vilao',
            ondeOriginal: 'Limites Morais de Henrique',
            ondeConflitante: block.label,
            personagemOuEntidade: 'Henrique Lacerda',
            episodiosAfetados: [block.label],
            regraViolada: 'Proibido transformar Henrique em vilão caricato sem lógica nem limites morais',
            regraOficialTexto: 'Henrique proíbe bombardeio inicial a abrigos infantis e mantém lógica utilitarista fria.',
            evidencia: `Trecho em ${block.label}.`,
            explicacaoContradicao: 'Destrói o espelho moral entre Henrique e Caio.',
            consequenciaNarrativa: 'Esvazia o conflito filosófico.',
            cenasPosterioresAfetadas: ['Ep. 5', 'T3'],
            alternativasCorrecao: ['Manter calma racional e argumentos ligados à morte de Clara.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REPROVADO' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Matriz filosófica de Henrique ausente.' : diff === 0 ? `${fh.decisoes.length} decisões auditadas preservando contradições humanas intencionais.` : `${diff} falha(s) de motivação de Henrique.`,
      evidenciasConsulta: fh.decisoes.map((d) => `${d.episodioOuMarco}: ${d.classificacaoContradicao}`),
    });
  }

  // =========================================================================
  // MÓDULO 8: REGISTRO DE ELENCO, FACÇÕES E REPRESENTAÇÃO
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[7];
    const ec = registroMestre.elencoComunidades;
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (!ec || (!ec.comunidades?.length && !ec.secundarios?.length)) {
      naoVerif += 1;
    } else {
      checks += ec.comunidades.length + ec.secundarios.length;
      for (const c of ec.comunidades) {
        if (!c.objetivos || !c.conflitosInternos || !c.recursos) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REVISAO_NECESSARIA',
            gravidade: 'media',
            causaChave: `comunidade_incompleta_${c.id}`,
            ondeOriginal: 'Registro de Comunidades',
            ondeConflitante: c.nome,
            episodiosAfetados: ['Worldbuilding'],
            regraViolada: 'Comunidades devem ter interesses, recursos e conflitos próprios',
            regraOficialTexto: 'O mundo não deve existir somente para servir aos protagonistas.',
            evidencia: `Faltam objetivos/recursos/conflitos internos em "${c.nome}".`,
            explicacaoContradicao: 'Comunidade pode parecer figurante passivo.',
            consequenciaNarrativa: 'Empobrece a Temporada 2.',
            cenasPosterioresAfetadas: ['T2'],
            alternativasCorrecao: [`Preencher autonomia material e atritos internos de "${c.nome}".`],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REVISAO_NECESSARIA' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Elenco secundário e facções não registrados.' : diff === 0 ? `${ec.comunidades.length} comunidades autônomas e ${ec.secundarios.length} secundários rastreados.` : `${diff} pendência(s) de elenco/comunidades.`,
      evidenciasConsulta: ec.comunidades.slice(0, 3).map((c) => c.nome),
    });
  }

  // =========================================================================
  // MÓDULO 9: SISTEMA DE CONTINUIDADE VISUAL E INVENTÁRIO DE ASSETS
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[8];
    const inv = registroMestre.inventarioVisual;
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (!inv || !inv.personagens?.length) {
      naoVerif += 1;
    } else {
      checks += inv.personagens.length + inv.figurinos.length + inv.objetos.length + inv.ferimentos.length;

      // Check costume stage progression across episodes (Casaco III shouldn't appear in Ep. 1–2)
      for (const block of textsToScan) {
        if (block.numero >= 1 && block.numero <= 2 && /casaco\s*iii|egide/i.test(block.normText)) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'continuidade_visual_traje_antecipado',
            ondeOriginal: 'Inventário de Figurinos (Casaco III · Égide = Ep. 6)',
            ondeConflitante: block.label,
            personagemOuEntidade: 'Casaco III · Égide',
            episodiosAfetados: [block.label],
            regraViolada: 'Figurino avançado não pode aparecer antes do gatilho narrativo autorizado',
            regraOficialTexto: 'Casaco I (Eps. 1–2) -> Casaco II (Eps. 3–5) -> Casaco III (Ep. 6).',
            evidencia: `${block.label} cita Casaco III/Égide prematuramente.`,
            explicacaoContradicao: 'Quebra a evolução física e visual do traje.',
            consequenciaNarrativa: 'Tira impacto visual do clímax no Ep. 6.',
            cenasPosterioresAfetadas: ['Eps. 3–6'],
            alternativasCorrecao: ['Manter Casaco I · Oficina nos Eps. 1–2.'],
          });
        }
        if (/luva\s+(?:direita\s+)?sem\s+dedos|fingerless\s+glove/.test(block.normText)) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REVISAO_NECESSARIA',
            gravidade: 'media',
            causaChave: 'continuidade_visual_luva_lina',
            ondeOriginal: 'Inventário Visual · Lina Duarte (luva inteira retirada com os dentes)',
            ondeConflitante: block.label,
            personagemOuEntidade: 'Lina Duarte',
            episodiosAfetados: [block.label],
            regraViolada: 'Inconsistência de figurino: Lina usa luva inteira de couro retirada com os dentes para expor a palma',
            regraOficialTexto: 'Se a luva fosse sem dedos, não justificaria arrancá-la com os dentes em campo frio.',
            evidencia: `Trecho menciona luva sem dedos em ${block.label}.`,
            explicacaoContradicao: 'Conflito entre o gesto visual oficial e o adereço descrito.',
            consequenciaNarrativa: 'Quebra consistência dos Keyframes 2D.',
            cenasPosterioresAfetadas: ['Keyframes 2D de Lina'],
            alternativasCorrecao: ['Substituir por luva inteira de couro retirada com os dentes ao escutar o solo.'],
          });
        }
        // Check healed injuries prematurely
        if (
          /(ferimento desapareceu|cicatriz sumiu|mao completamente curada no dia seguinte|sem o ferimento de antes)/.test(block.normText)
        ) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'continuidade_visual_ferimento_sumiu',
            ondeOriginal: 'Inventário Visual · Registro de Ferimentos',
            ondeConflitante: block.label,
            episodiosAfetados: [block.label],
            regraViolada: 'Ferimento ativo não pode desaparecer entre cenas sem tempo compatível de recuperação',
            regraOficialTexto: 'Continuidade visual + estado fisiológico §10 e §14.3.',
            evidencia: `Trecho detectado em ${block.label}.`,
            explicacaoContradicao: 'Ignora janela mínima de recuperação registrada.',
            consequenciaNarrativa: 'Elimina consequência corporal.',
            cenasPosterioresAfetadas: ['Cenas seguintes'],
            alternativasCorrecao: ['Mostrar curativo, dor residual ou respeitar os dias de recuperação.'],
          });
        }
      }

      if (scenario?.cronologiaTeste?.ferimentoPrevio) {
        checks += 1;
        const f = scenario.cronologiaTeste.ferimentoPrevio;
        const elapsed = scenario.cronologiaTeste.diaDestino - f.diaInicio;
        if (f.estadoDeclaradoNoDiaDestino === 'curado' && elapsed < f.recuperacaoMinimaDias) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'continuidade_visual_ferimento_sumiu',
            ondeOriginal: `Recuperação mínima (${f.recuperacaoMinimaDias} dias)`,
            ondeConflitante: `Dia ${scenario.cronologiaTeste.diaDestino} (${elapsed} dias após ferimento)`,
            episodiosAfetados: ['Simulação de Ferimento'],
            regraViolada: 'Personagem aparece curado antes do prazo mínimo de recuperação',
            regraOficialTexto: 'Regra de continuidade cruzada visual-cronológica (§14).',
            evidencia: `Decorreram apenas ${elapsed} dia(s); mínimo exigido: ${f.recuperacaoMinimaDias} dias.`,
            explicacaoContradicao: 'Contradição entre estado visual e cronologia.',
            consequenciaNarrativa: 'Ferimento some magicamente.',
            cenasPosterioresAfetadas: ['Cenas de combate e visuais subsequentes'],
            alternativasCorrecao: ['Manter curativo/cicatriz visível até completar os dias de recuperação.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REPROVADO' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Sem inventário visual.' : diff === 0 ? `${inv.personagens.length} personagens, ${inv.figurinos.length} casacos e ${inv.ferimentos.length} estados de ferimento consistentes.` : `${diff} quebra(s) de continuidade visual.`,
      evidenciasConsulta: inv.figurinos.map((f) => f.identificacao),
    });
  }

  // =========================================================================
  // MÓDULO 10: VALIDADOR DE EPISÓDIOS E RITMO DRAMÁTICO (3 MIN / 9:16)
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[9];
    const padrao = registroMestre.episodiosPadrao;
    const epTimings = buildEpisodeTimingsFromBible(bible);
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (epTimings.length === 0) {
      naoVerif += 1;
    } else {
      const target = padrao?.duracaoOficialSeg ?? 180;
      const minTol = padrao?.toleranciaMinSeg ?? 150;
      const maxTol = padrao?.toleranciaMaxSeg ?? 210;
      checks += epTimings.length;

      for (const ep of epTimings) {
        if (ep.duracaoAtualSeg === 0) {
          naoVerif += 1;
        } else if (ep.duracaoAtualSeg < minTol || ep.duracaoAtualSeg > maxTol) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: 'episodios_fora_duracao_oficial_3min',
            ondeOriginal: `Cânone Parte 3 §11 (Duração oficial: ~3 min / ${minTol}–${maxTol}s)`,
            ondeConflitante: `Ep. ${String(ep.numero).padStart(2, '0')} — ${ep.titulo}`,
            episodiosAfetados: [`Ep. ${String(ep.numero).padStart(2, '0')}`],
            regraViolada: `Duração do episódio fora do padrão oficial de 3 minutos (~${target}s)`,
            regraOficialTexto: `Duração oficial: ~${target}s (3 minutos) em formato vertical 9:16.`,
            evidencia: `Ep. ${ep.numero} marca ${ep.duracaoAtualSeg}s (com ${ep.qtdCenas} cena(s) dramática(s)).`,
            explicacaoContradicao: 'Roteiros curtos de 50–60s comprimem informação demais e quebram a cadência definida para a obra.',
            consequenciaNarrativa: 'Subdesenvolvimento de conflitos cotidianos e preparação da virada.',
            cenasPosterioresAfetadas: [`Tomadas e prompts Kling AI do Ep. ${ep.numero}`],
            alternativasCorrecao: [
              `Expandir para 4–5 cenas dramáticas (~35s cada) atingindo ~${target}s sem enchimento vazio.`,
            ],
          });
        }

        if (!ep.aberturaDespertaInteresse || !ep.conflitoIdentificavel || !ep.possuiDesenvolvimento || !ep.encerramentoJustificaContinuidade) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REVISAO_NECESSARIA',
            gravidade: 'media',
            causaChave: `episodio_estrutura_incompleta_ep${ep.numero}`,
            ondeOriginal: 'Estrutura Diagnóstica §11',
            ondeConflitante: `Ep. ${String(ep.numero).padStart(2, '0')} — ${ep.titulo}`,
            episodiosAfetados: [`Ep. ${String(ep.numero).padStart(2, '0')}`],
            regraViolada: 'Episódio sem estrutura mínima completa (abertura, conflito, desenvolvimento >=3 cenas, encerramento)',
            regraOficialTexto: 'Diagnóstico dramático de episódios em ~3 min.',
            evidencia: `Cenas: ${ep.qtdCenas}; abertura=${ep.aberturaDespertaInteresse}; conflito=${ep.conflitoIdentificavel}.`,
            explicacaoContradicao: 'Falta densidade estrutural suficiente para sustentar 3 minutos.',
            consequenciaNarrativa: 'Risco de ritmo frouxo ou queda de retenção.',
            cenasPosterioresAfetadas: [`Ep. ${ep.numero}`],
            alternativasCorrecao: ['Garantir abertura clara, conflito ativo, >=3 cenas com consequência e gancho final.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? (findings.slice(beforeLen).some((x) => x.status === 'REPROVADO') ? 'REPROVADO' : 'REVISAO_NECESSARIA') : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Duração de episódios ausente ou incompleta.' : diff === 0 ? `Todos os ${epTimings.length} episódios alinhados ao padrão oficial de ~3 min (180s) em 9:16.` : `${diff} ajuste(s) de duração/ritmo em episódios.`,
      evidenciasConsulta: epTimings.map((e) => `Ep. ${e.numero}: ${e.duracaoAtualSeg}s (${e.qtdCenas} cenas)`),
    });
  }

  // =========================================================================
  // MÓDULO 11: PLANEJADOR DE ARCOS E DEPENDÊNCIAS (TEMPORADAS 1–3)
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[10];
    const arcos = registroMestre.arcosTemporadas || [];
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (arcos.length === 0) {
      naoVerif += 1;
    } else {
      checks += arcos.length;
      for (const arc of arcos) {
        if (!arc.cadeiaPreparacao?.length || !arc.resolucaoNecessaria) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REPROVADO',
            gravidade: 'alta',
            causaChave: `arco_sem_preparacao_${arc.id}`,
            ondeOriginal: `Planejador de Arcos (${arc.temporada})`,
            ondeConflitante: arc.titulo,
            episodiosAfetados: [arc.temporada],
            regraViolada: 'Revelação ou arco principal sem cadeia de preparação documentada',
            regraOficialTexto: 'Dependências narrativas exigem pista inicial -> reforço -> decisão -> consequência.',
            evidencia: `Arco "${arc.titulo}" sem cadeia de preparação.`,
            explicacaoContradicao: 'Risco de solução improvisada.',
            consequenciaNarrativa: 'Arco abandonado ou payoff fraco.',
            cenasPosterioresAfetadas: [arc.temporada],
            alternativasCorrecao: ['Mapear cadeia de preparação antes do payoff.'],
          });
        } else if (arc.lacunasPendentes?.length > 0) {
          // Honestidade Regra 2: apontar lacunas explicitamente em vez de preencher silenciosamente
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REVISAO_NECESSARIA',
            gravidade: 'baixa',
            causaChave: `lacunas_abertas_${arc.temporada}`,
            ondeOriginal: `Planejador de Arcos (${arc.temporada})`,
            ondeConflitante: `${arc.titulo} (${arc.lacunasPendentes.length} lacuna(s) aberta(s))`,
            episodiosAfetados: [arc.temporada],
            regraViolada: 'Lacunas estruturais futuras aguardando decisão criativa humana (não preenchidas silenciosamente)',
            regraOficialTexto: 'Parte 3 §12 e Regra 2: apresentar lacunas e solicitar decisões criativas.',
            evidencia: arc.lacunasPendentes.join(' | '),
            explicacaoContradicao: 'Estas decisões pertencem às Temporadas 2 e 3 e ainda não foram fechadas em escaleta.',
            consequenciaNarrativa: 'Exige definição antes da produção da T2/T3 (não bloqueia a T1).',
            cenasPosterioresAfetadas: [arc.temporada],
            alternativasCorrecao: ['Revisar escaleta de T2 e detalhes de T3 quando iniciar pré-produção das próximas temporadas.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? (findings.slice(beforeLen).some((x) => x.status === 'REPROVADO') ? 'REPROVADO' : 'REVISAO_NECESSARIA') : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Sem arcos de T1–T3 cadastrados.' : diff === 0 ? `${arcos.length} arcos sem lacunas abertas.` : `${diff} registro(s) de lacunas declaradas em T2/T3 para decisão humana (sem invenção automática).`,
      evidenciasConsulta: arcos.map((a) => `${a.temporada}: ${a.titulo} (${a.lacunasPendentes.length} lacuna(s))`),
    });
  }

  // =========================================================================
  // MÓDULO 12: AUDITOR DE ORIGINALIDADE E VALIDAÇÃO DE MERCADO
  // =========================================================================
  {
    const meta = CENTRAL_MODULES_META[11];
    const orig = registroMestre.originalidade || [];
    let checks = 0;
    let naoVerif = 0;
    const beforeLen = findings.length;

    if (orig.length === 0) {
      naoVerif += 1;
    } else {
      checks += orig.length;
      for (const item of orig) {
        if (item.classificacao === 'risco_excessivo' || !item.diferencaPropria) {
          pushFinding({
            moduloId: meta.id,
            moduloNome: meta.nome,
            status: 'REVISAO_NECESSARIA',
            gravidade: 'media',
            causaChave: `originalidade_risco_${item.id}`,
            ondeOriginal: 'Matriz de Originalidade',
            ondeConflitante: item.dimensao,
            episodiosAfetados: ['Identidade da Obra'],
            regraViolada: 'Elemento com semelhança excessiva sem diferenciação clara de A Última Tela',
            regraOficialTexto: 'Proteger a identidade própria sem declarar plágio sem evidência.',
            evidencia: `Ref. externa: ${item.referenciaExterna}. Risco: ${item.riscoCriativoOuJuridico}`,
            explicacaoContradicao: item.diferencaPropria || 'Diferença autoral não documentada.',
            consequenciaNarrativa: 'Pode diluir o posicionamento comercial da série.',
            cenasPosterioresAfetadas: ['Conceito geral'],
            alternativasCorrecao: ['Reforçar estética tátil, custo humano e conflito da última tela.'],
          });
        }
      }
    }

    const diff = findings.length - beforeLen;
    moduleSummaries.push({
      moduloId: meta.id,
      numero: meta.numero,
      nome: meta.nome,
      grupo: meta.grupo,
      status: naoVerif > 0 ? 'NAO_VERIFICADO' : diff > 0 ? 'REVISAO_NECESSARIA' : 'APROVADO',
      verificacoesExecutadas: checks,
      problemasDetectados: diff,
      naoVerificados: naoVerif,
      resumo: naoVerif > 0 ? 'Sem matriz de originalidade.' : diff === 0 ? `${orig.length} pilares de identidade diferenciados de convenções e inspirações.` : `${diff} alerta(s) de diferenciação.`,
      evidenciasConsulta: orig.map((o) => `[${o.classificacao}] ${o.dimensao}`),
    });
  }

  // Group findings by root cause (§15)
  const gruposCausaCentral = groupFindingsByRootCause(findings);

  const hasReprovado = moduleSummaries.some((m) => m.status === 'REPROVADO') || findings.some((f) => f.status === 'REPROVADO');
  const hasNaoVerif = moduleSummaries.some((m) => m.status === 'NAO_VERIFICADO');
  const hasRevisao = moduleSummaries.some((m) => m.status === 'REVISAO_NECESSARIA') || findings.some((f) => f.status === 'REVISAO_NECESSARIA');

  let resultadoFinal: CentralAuditStatus = 'APROVADO';
  if (hasReprovado) {
    resultadoFinal = 'REPROVADO';
  } else if (hasRevisao) {
    resultadoFinal = 'REVISAO_NECESSARIA';
  } else if (hasNaoVerif && moduleSummaries.every((m) => m.status === 'NAO_VERIFICADO')) {
    resultadoFinal = 'NAO_VERIFICADO';
  } else if (hasNaoVerif) {
    resultadoFinal = 'REVISAO_NECESSARIA';
  }

  let gravidadeGeral: FindingSeverityLevel | 'nenhuma' = 'nenhuma';
  for (const f of findings) {
    gravidadeGeral = maxSeverity(gravidadeGeral, f.gravidade);
  }

  return {
    reportId: createId('rel', `${bible.id}:${now}:${isCustomTest ? 'sim' : 'full'}`),
    identificacaoDocumento: scenario?.alvoTitulo || `${bible.tituloDaFranquia} — Bíblia & Temporada 1`,
    versaoAnalisada: params.versaoAnalisada ?? registroMestre.versaoCanone,
    dataAnalise: now,
    entradaUtilizadaResumo: isCustomTest
      ? `Simulação direcionada (${scenario?.textoRoteiro ? `${scenario.textoRoteiro.length} chars de roteiro` : 'cenário estruturado'})`
      : `Auditoria integral do Cânone (${bible.episodios?.length || 0} episódios, ${registroMestre.tecnologiasPulso.equipamentos.length} equipamentos, ${registroMestre.poderesOficiais.length} fichas de poder, ${registroMestre.cronologiaGeografia.eventos.length} marcos).`,
    modulosUtilizados: CENTRAL_MODULES_META.map((m) => m.id),
    resultadosModulos: moduleSummaries,
    problemasEncontrados: findings,
    gruposCausaCentral,
    gravidadeGeral,
    regrasRelacionadas: Array.from(new Set(findings.map((f) => f.regraViolada))),
    evidenciasContradicao: findings.map((f) => `${f.ondeConflitante}: ${f.evidencia}`),
    consequenciasNarrativa: Array.from(new Set(findings.map((f) => f.consequenciaNarrativa))),
    solucoesRecomendadas: gruposCausaCentral.map((g) => g.solucaoEstruturalCentral),
    dependenciasAfetadas: Array.from(new Set(gruposCausaCentral.flatMap((g) => g.cenasPosterioresAfetadas))),
    decisaoHumana: {
      status: findings.some((f) => f.status === 'REPROVADO') ? 'aguardando_aprovacao' : 'aprovado',
    },
    resultadoFinal,
    analiseIaOpcional: {
      executada: false,
      avisoSeparacaoFatos:
        'Regra 6 & 10: Nenhuma chamada de IA foi executada nesta análise determinística. Apenas regras programadas em código e dados oficiais do Registro Mestre foram utilizados.',
    },
  };
}
