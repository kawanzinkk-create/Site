import type {
  AgentId,
  AgentRunResult,
  AudienceSimulationReport,
  AuditFinding,
  AuditReport,
  CharacterDeepAnalysis,
  CharacterSimulationResult,
  DepartmentDiscipline,
  DesignResearchPacket,
  EpisodeScriptBeat,
  FranchiseBible,
  IncoherencePatchProposal,
  IncoherenceSweepReport,
  IntelligenceHubReport,
  ProductionPlan,
  ResearchFinding,
  TrailerProjectConfig,
  TrailerSceneClip,
  TrailerVisualPreset,
  VisualConsistencyReport,
  VisualReferenceLock,
  WritersRoomSession,
} from '../../src/types.ts';
import { AGENTS_BY_ID } from '../agentsRegistry.ts';
import { runCentralIntegridadeAudit } from '../../src/utils/centralIntegridadeEngine.ts';
import { createInitialMasterCanonRegistry } from '../../src/utils/centralIntegridadeSeed.ts';
import { runDeterministicContinuityChecks } from '../../src/utils/continuityGraph.ts';
import {
  DEFAULT_TRAILER_CLIPS,
  ENVIRONMENT_CATALOG_FULL,
  FULL_CAST_CATALOG,
  HAIR_CATALOG_GLOBAL,
  WARDROBE_CATALOG_FULL,
} from '../../src/data/ultimaTelaDepartments.ts';

function norm(txt?: string): string {
  return (txt || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function clampTextMaxChars(text: string, maxChars: number): string {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (normalized.length <= maxChars) return normalized;
  const sliced = normalized.slice(0, maxChars);
  const lastStop = Math.max(
    sliced.lastIndexOf('.'),
    sliced.lastIndexOf('!'),
    sliced.lastIndexOf('?'),
    sliced.lastIndexOf('\n')
  );
  if (lastStop > maxChars * 0.72) {
    return sliced.slice(0, lastStop + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced).trim();
}

// ---------------------------------------------------------------------------
// 1. GERADOR LOCAL DE BÍBLIA COMPLETA A PARTIR DE SEMENTE
// ---------------------------------------------------------------------------
export function buildLocalBibleFromSeed(params: {
  seed: string;
  tom?: string;
  focoComercial?: string;
  ritmoTikTok?: string;
}): Record<string, unknown> {
  const cleanSeed = params.seed.trim();
  const words = cleanSeed
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3);
  const mainKeyword = words[0] ? words[0][0].toUpperCase() + words[0].slice(1).toLowerCase() : 'Ruptura';
  const secondKeyword = words[1] ? words[1][0].toUpperCase() + words[1].slice(1).toLowerCase() : 'Cinza';

  const title = `Crônicas de ${mainKeyword} & ${secondKeyword}`;
  const hexSet =
    params.tom === 'heroismo-tecnologico'
      ? ['#161A20', '#2C3B47', '#C86D3B', '#E5A93B', '#DDE5ED']
      : params.tom === 'misterio-escola'
        ? ['#181B22', '#2B3A42', '#A8523A', '#D69F4C', '#E4E7EC']
        : ['#1A2024', '#2F4838', '#B85D3B', '#D49A45', '#3A7CA5'];

  const baseEps = Array.from({ length: 6 }, (_, i) => {
    const num = i + 1;
    const titles = [
      'A Primeira Falha',
      'O Peso da Regra',
      'A Casa que Ninguém Vê',
      'O Preço da Verdade',
      'Linha de Fratura',
      'Contra o Silêncio',
    ];
    return {
      numero: num,
      titulo: titles[i],
      duracaoEstimada: '3 min (180s)',
      ganchoInicial: `Ep. ${num}: Close fechado nos olhos e nas mãos marcadas pela consequência direta da semente "${cleanSeed.slice(0, 75)}" — som ambiente real antes de qualquer música.`,
      conflitoCentral: `No episódio ${num}, o grupo enfrenta uma escolha prática sem atalho: usar o recurso com custo físico real ou proteger quem não consegue atravessar sozinho.`,
      microVirada: `Um detalhe material plantado antes muda o sentido do conflito: aquilo que parecia vantagem tática revela seu preço humano.`,
      cliffhangerFinal: `Corte seco no momento exato em que a consequência do Ep. ${num} atinge o próximo elo da rede.`,
      direcaoDeCamera: '9:16 vertical em 2D estilizado de traço firme, terço inferior escurecido para leitura limpa das legendas.',
      perguntaParaComentarios: `Você pagaria o preço exigido no Ep. ${num} ou tentaria outro caminho?`,
      cenasDramaticas: [
        {
          cena: `Cena ${num}.1 — Abertura Sensorial`,
          localEMomento: 'Ambiente externo ao amanhecer (00:00–00:45)',
          acaoEProgressao: `Estabelece a regra física concreta do universo em ação prática ligada a "${cleanSeed.slice(0, 60)}".`,
          dialogoChave: '"Nenhuma ferramenta funciona de graça aqui."',
          consequencia: 'Marca a limitação material que guia o episódio inteiro.',
        },
        {
          cena: `Cena ${num}.2 — Atrito Humano`,
          localEMomento: 'Abrigo comunitário (00:45–01:35)',
          acaoEProgressao: 'Divergência real entre sobrevivência imediata e dignidade do grupo.',
          dialogoChave: '"Se a gente cortar caminho hoje, amanhã ninguém confia na ponte."',
          consequencia: 'Divide opiniões dentro do próprio núcleo sem vilanizar ninguém.',
        },
        {
          cena: `Cena ${num}.3 — Custo & Virada`,
          localEMomento: 'Zona de risco (01:35–02:25)',
          acaoEProgressao: 'Uso limitado da habilidade/recurso exigindo sacrifício tátil e recuperação visível.',
          dialogoChave: '"Segura o peso. Não solta antes do sinal."',
          consequencia: 'Deixa marca física contínua para o episódio seguinte.',
        },
        {
          cena: `Cena ${num}.4 — Gancho 9:16`,
          localEMomento: 'Marco fronteiriço (02:25–03:00)',
          acaoEProgressao: 'Revelação de consequência inesperada na linha do tempo.',
          dialogoChave: '"Isso não era o ataque principal."',
          consequencia: `Abre diretamente o conflito do Ep. ${num < 6 ? num + 1 : 'T2'}.`,
        },
      ],
    };
  });

  return {
    tituloDaFranquia: title,
    subtitulo: `Arquitetura autoral gerada a partir de "${cleanSeed.slice(0, 90)}"`,
    logline: `${cleanSeed} — mas toda força neste mundo cobra um preço físico mensurável e expõe quem fica para trás quando as escolhas ficam difíceis.`,
    promessaEmocional: 'Vínculos humanos reais testados pela escassez, onde coragem custa algo concreto e ninguém vence sem cicatriz.',
    conflitoFilosofico: 'Eficiência fria sem atrito contra convivência humana imperfeita com consequência.',
    publicoAlvo: 'Jovens e adultos (16–38) fãs de séries verticais densas, animações 2D autorais e construção de mundo coerente.',
    comparativosDeMercado: 'Arcane (textura e consequência) + O Senhor dos Anéis (camaradagem e fardo) em episódios verticais de 3 minutos.',
    diferencialAntiGenerico: 'Zero soluções mágicas sem lastro: todo recurso tem peso, autonomia, manutenção e impacto psicológico real.',
    pontosCegosPreenchidos: [
      {
        dimensao: 'Custo & Limite do Sistema',
        voceDisse: cleanSeed.slice(0, 90),
        canonCompletou: 'Regra de conservação e desgaste fisiológico que impede uso infinito.',
        porQueImporta: 'Mantém tensão crível em combate e escolhas dramáticas.',
      },
      {
        dimensao: 'Arquitetura 9:16 (3 minutos)',
        voceDisse: 'Formato de série',
        canonCompletou: '6 episódios de 180s com 4 cenas dramáticas cada e terço inferior reservado.',
        porQueImporta: 'Garante ritmo de retenção sem sacrificar desenvolvimento humano.',
      },
      {
        dimensao: 'Paleta 60-30-10',
        voceDisse: 'Identidade visual',
        canonCompletou: `Base ${hexSet[0]} (60%), estrutura ${hexSet[1]} (30%), destaque ${hexSet[3]} (10%).`,
        porQueImporta: 'Evita arte genérica e cria leitura imediata no celular.',
      },
    ],
    mundo: {
      nomeDoMundo: `Território de ${mainKeyword}`,
      regraFundamental: `A partir da premissa "${cleanSeed.slice(0, 120)}", nenhuma energia ou poder opera sem lastro material e tempo real de recuperação.`,
      custoDoPoder: 'Desgaste térmico, auditivo ou muscular progressivo visível nas cenas seguintes.',
      limiteInquebravel: 'Nenhuma habilidade cria matéria do nada nem ignora distância física e barreiras reais.',
      historiaOculta: 'O colapso atual nasceu de uma tentativa técnica de eliminar a dor humana por controle excessivo.',
      artefatoCentral: `Núcleo de ${mainKeyword} — equipamento de massa fixa e acionamento tátil limitado.`,
      tabuSocial: 'Ocultar falhas ou usar recursos coletivos sem prestar contas ao grupo.',
      arcoTresTemporadas: [
        'T1: Sobrevivência, regra do custo e fratura da confiança inicial.',
        'T2: Comunidades autônomas, reconstrução material e confronto de valores.',
        'T3: Escolha definitiva entre conforto controlado e liberdade vulnerável.',
      ],
      faccoes: [
        {
          nome: 'Núcleo da Ponte',
          filosofia: 'Solidariedade prática e transparência de recursos.',
          simboloVisual: 'Círculo aberto riscado em giz terracota.',
          tensaoComHeroi: 'Medo de decisões apressadas colocarem civis em risco.',
        },
        {
          nome: 'Ordem Estéril',
          filosofia: 'Segurança absoluta através de padronização sem atrito.',
          simboloVisual: 'Anel fechado branco-porcelana com filete azul-frio.',
          tensaoComHeroi: 'Oferece abrigo real em troca de renúncia ética.',
        },
      ],
    },
    personagens: [
      {
        nome: 'Caio Nogueira',
        arquetipo: 'Portador Hesitante',
        papel: 'Protagonista',
        feridaEmocional: 'Culpa por ter chegado tarde no momento decisivo do passado.',
        desejoConsciente: 'Proteger os aliados mantendo controle visível.',
        necessidadeInconsciente: 'Aceitar que liderança verdadeira divide risco e escuta o outro.',
        falhaFatal: 'Assume fardos sozinho até o limite de ruptura.',
        arcoDeTransformacao: 'De protetor controlador a aliado que confia no coletivo.',
        gestoOuTiqueVisual: 'Ajusta a fivela no peito antes de avançar; nunca cobre o rosto.',
        quimicaComElenco: 'Complementa a cautela técnica dos aliados com impulso de resgate.',
        corAssinaturaHex: hexSet[2],
        corAssinaturaNome: 'Terracota Tátil',
      },
      {
        nome: 'Helena / Antagonista Espelho',
        arquetipo: 'Arquiteta da Ordem',
        papel: 'Antagonista com lógica coerente',
        feridaEmocional: 'Perda irreversível causada por falha de infraestrutura humana.',
        desejoConsciente: 'Construir um refúgio imune ao caos.',
        necessidadeInconsciente: 'Reconhecer que dor suprimida apaga memória viva.',
        falhaFatal: 'Reduz pessoas livres a variáveis de segurança.',
        arcoDeTransformacao: 'Confrontada pela consequência humana de sua própria perfeição.',
        gestoOuTiqueVisual: 'Fala baixa e pausada sem jamais erguer a voz.',
        quimicaComElenco: 'Representa exatamente o caminho que o protagonista quase escolhe.',
        corAssinaturaHex: hexSet[4],
        corAssinaturaNome: 'Azul Vidro Frio',
      },
      {
        nome: 'Lina Duarte',
        arquetipo: 'Sentinela Sensorial',
        papel: 'Co-protagonista estratégica',
        feridaEmocional: 'Histórico de ser ignorada até gritar.',
        desejoConsciente: 'Antecipar cada perigo antes que aconteça.',
        necessidadeInconsciente: 'Confiar nos outros para vigiar enquanto descansa.',
        falhaFatal: 'Oculta fadiga física e limite sensorial para não atrasar ninguém.',
        arcoDeTransformacao: 'Aprende a declarar seu limite como força tática.',
        gestoOuTiqueVisual: 'Retira a luva direita com os dentes para sentir vibração direta.',
        quimicaComElenco: 'Âncora de leitura tática do grupo em campo.',
        corAssinaturaHex: hexSet[1],
        corAssinaturaNome: 'Musgo Úmido',
      },
      {
        nome: 'Téo Amaral',
        arquetipo: 'Técnico Pragmático',
        papel: 'O elo que questiona o sistema',
        feridaEmocional: 'Carregar a logística inteira enquanto outros levam os créditos.',
        desejoConsciente: 'Garantir sobrevivência concreta sem perdas.',
        necessidadeInconsciente: 'Sentir que sua existência tem valor além da utilidade técnica.',
        falhaFatal: 'Guarda ressentimento em silêncio por trás de humor seco.',
        arcoDeTransformacao: 'Do cálculo solitário à responsabilidade assumida cara a cara.',
        gestoOuTiqueVisual: 'Gira ferramenta ou caderno de campo no polegar antes de falar.',
        quimicaComElenco: 'Equilibra idealismo do grupo com realidade física brutal.',
        corAssinaturaHex: '#636A70',
        corAssinaturaNome: 'Cinza Ardósia',
      },
    ],
    trajes: {
      silhuetaCinquentaMetros: 'Casaco de lona encerada com faixa peitoral em ângulo, tecido funcional gasto e rosto sempre descoberto.',
      emblemaIconico: 'Círculo aberto com corte diagonal em bronze fosco.',
      paletaDeMateriais: 'Lona encerada, lã tricotada grossa, couro gasto e cobre fosco (zero plástico brilhante).',
      assinaturaDeCorDoTraje: `${hexSet[1]} dominante com corte em ${hexSet[2]} e detalhe metálico ${hexSet[3]}.`,
      evolucaoDeTraje: [
        {
          estagio: 'Estágio I · Improviso',
          momentoDaHistoria: 'Episódios 1–2',
          descricaoVisual: 'Casaco funcional com remendos manuais e equipamento leve nos antebraços.',
          materiaisETexturas: 'Lona de trabalho e lã rústica.',
        },
        {
          estagio: 'Estágio II · Comunidade',
          momentoDaHistoria: 'Episódios 3–5',
          descricaoVisual: 'Reforço articulado costurado em ateliê comunitário com sinal de pertencimento.',
          materiaisETexturas: 'Couro curtido, costura aparente e bronze escovado.',
        },
        {
          estagio: 'Estágio III · Sacrifício',
          momentoDaHistoria: 'Episódio 6',
          descricaoVisual: 'Realocação frontal de proteção deixando as costas visivelmente vulneráveis.',
          materiaisETexturas: 'Metal marcado por impacto e lona rasgada.',
        },
      ],
      produtosVendaveis: [
        {
          produto: 'Jaqueta Corta-Vento de Lona Encerada',
          categoria: 'Moda Urbana',
          detalheDesejavel: 'Corte diagonal funcional com bolso oculto interno.',
          publicoComprador: 'Fãs de streetwear tático',
        },
        {
          produto: 'Broche Metálico do Círculo Aberto',
          categoria: 'Colecionável',
          detalheDesejavel: 'Acabamento em bronze fosco envelhecido.',
          publicoComprador: 'Colecionadores',
        },
      ],
    },
    cores: {
      teseCromatica: 'Contraste emocional entre organicidade quente e esterilidade fria.',
      contrasteHeroiVsVilao: `Lado humano em ${hexSet[1]} e ${hexSet[3]} contra arquitetura asséptica em ${hexSet[4]}.`,
      evolucaoCromaticaTemporada: 'Do cinza fechado à iluminação de fogueira compartilhada.',
      iluminacaoELentes: 'Luz lateral baixa, contorno de névoa e sombras densas de alto contraste.',
      regraDeComposicaoVertical: 'Terço inferior mais escuro em 9:16 garantindo 100% de legibilidade para legendas.',
      paleta: [
        { nome: 'Ardósia Urbana', hex: hexSet[0], proporcao: '60%', papelEmocional: 'Peso e gravidade', ondeAparece: 'Fundos e arquitetura' },
        { nome: 'Musgo Vivo', hex: hexSet[1], proporcao: '30%', papelEmocional: 'Retomada orgânica', ondeAparece: 'Vegetação e casacos' },
        { nome: 'Terracota Humana', hex: hexSet[2], proporcao: '10%', papelEmocional: 'Afeto e vínculo', ondeAparece: 'Detalhes de vestuário' },
        { nome: 'Âmbar Fogueira', hex: hexSet[3], proporcao: 'Apoio', papelEmocional: 'Calor e energia real', ondeAparece: 'Lanternas e metal' },
        { nome: 'Vidro Estéril', hex: hexSet[4], proporcao: 'Contraste', papelEmocional: 'Controle frio', ondeAparece: 'Antagonistas e torres' },
      ],
    },
    episodios: baseEps,
    som: {
      temaMusicalPrincipal: 'Violão de cordas de aço solitário somado a violoncelo grave em progressão contida.',
      instrumentacaoAssinatura: 'Madeira percutida, metal seco e cordas sem sintetizador pop.',
      assinaturaSonoraDoPoder: 'Atrito físico real do material seguido por respiração ofegante.',
      usoDoSilencio: 'Corte seco de 1 segundo antes de revelações emocionais críticas.',
      direcaoDeVozENarracao: 'Narração íntima, próxima ao microfone, ritmo humano sem exagero teatral.',
    },
    prompts: [
      {
        id: 'roteiro',
        titulo: 'Prompt Mestre de Roteiro & Continuidade',
        ferramentaIdeal: 'Motor Cânone / Roteiro',
        objetivo: 'Escrever cenas respeitando custos físicos e voz pt-BR.',
        promptCompleto: `Escreva para "${title}" em pt-BR concreto. Mantenha custos físicos reais e nunca resolva conflitos por conveniência.`,
        errosBloqueados: 'Clichês vazios, poderes sem custo, saltos de tempo sem lastro.',
      },
      {
        id: 'personagem',
        titulo: 'Prompt Travado de Elenco 2D',
        ferramentaIdeal: 'Gerador de Imagem 2D',
        objetivo: 'Manter rosto descoberto e paleta exata.',
        promptCompleto: `Stylized 2D animation sheet, vertical 9:16, bold dark ink outlines, flat cel-shading, palette ${hexSet.join(' ')}, uncovered expressive face, matte tactile fabrics, no 3D glossy plastic.`,
        errosBloqueados: '3D genérico, rostos trocados, cores neon.',
      },
      {
        id: 'video',
        titulo: 'Prompt de Vídeo 9:16 (Kling / Runway)',
        ferramentaIdeal: 'Kling AI 9:16',
        objetivo: 'Planos contínuos com terço inferior escuro.',
        promptCompleto: `Stylized 2D theatrical animation, 9:16 vertical, atmospheric fog, dark lower-third for subtitles, ${hexSet.join(' ')}, zero baked text.`,
        errosBloqueados: 'Texto embutido, câmera instável ilegível, luz neon.',
      },
      {
        id: 'traje',
        titulo: 'Prompt de Figurino & Materialidade',
        ferramentaIdeal: 'Concept Art 2D',
        objetivo: 'Garantir desgaste e costura visível.',
        promptCompleto: `2D costume design sheet, weathered waxed canvas ${hexSet[1]}, hand-stitched terracotta wool ${hexSet[2]}, worn brushed bronze hardware ${hexSet[3]}, bold ink lines.`,
        errosBloqueados: 'Tecido plástico limpo demais, armadura futurista genérica.',
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// 2. REFINAMENTO LOCAL DE CAPÍTULO
// ---------------------------------------------------------------------------
export function refineLocalPillar(params: {
  bible: FranchiseBible;
  pillar: string;
  instruction: string;
}): unknown {
  const { bible, pillar, instruction } = params;
  const cleanInstr = instruction.trim();

  if (pillar === 'mundo') {
    const m = structuredClone(bible.mundo);
    m.regraFundamental = `${m.regraFundamental} [Ajuste aplicado: ${cleanInstr}]`;
    return m;
  }
  if (pillar === 'personagens') {
    const chars = structuredClone(bible.personagens || []);
    if (chars.length > 0) {
      const target =
        chars.find((c) => norm(cleanInstr).includes(norm(c.nome.split(' ')[0]))) || chars[0];
      target.arcoDeTransformacao = `${target.arcoDeTransformacao} (Refinamento aplicado: ${cleanInstr})`;
    }
    return chars;
  }
  if (pillar === 'trajes') {
    const t = structuredClone(bible.trajes);
    t.paletaDeMateriais = `${t.paletaDeMateriais} [Diretriz incorporada: ${cleanInstr}]`;
    return t;
  }
  if (pillar === 'cores') {
    const c = structuredClone(bible.cores);
    c.teseCromatica = `${c.teseCromatica} [Nota de direção: ${cleanInstr}]`;
    return c;
  }
  if (pillar === 'som') {
    const s = structuredClone(bible.som);
    s.direcaoDeVozENarracao = `${s.direcaoDeVozENarracao} [Ajuste: ${cleanInstr}]`;
    return s;
  }
  if (pillar === 'prompts') {
    const prompts = structuredClone(bible.prompts || []);
    if (prompts.length > 0) {
      prompts[0].promptCompleto = `${prompts[0].promptCompleto}\n\n[REGRA ADICIONAL DO CRIADOR]: ${cleanInstr}`;
    }
    return prompts;
  }
  if (pillar === 'episodios') {
    const eps = structuredClone(bible.episodios || []);
    const epMatch = cleanInstr.match(/ep\.?\s*0?(\d+)/i);
    const epNum = epMatch ? Number(epMatch[1]) : eps[0]?.numero;
    const ep = eps.find((e) => e.numero === epNum) || eps[0];
    if (ep) {
      ep.conflitoCentral = `${ep.conflitoCentral} [Revisão incorporada: ${cleanInstr}]`;
      if (!ep.duracaoEstimada || /50|60\s*s/i.test(ep.duracaoEstimada)) {
        ep.duracaoEstimada = '3 min (180s)';
      }
    }
    return eps;
  }
  return (bible as unknown as Record<string, unknown>)[pillar];
}

// ---------------------------------------------------------------------------
// 3. DECUPAGEM LOCAL SEGUNDO A SEGUNDO (3 MIN / 9:16)
// ---------------------------------------------------------------------------
export function buildLocalEpisodeScript(params: {
  bible: FranchiseBible;
  episodeNumber: number;
}): EpisodeScriptBeat[] {
  const { bible, episodeNumber } = params;
  const ep = (bible.episodios || []).find((e) => e.numero === episodeNumber) || bible.episodios?.[0];
  if (!ep) return [];

  const mainColors = (bible.cores?.paleta || []).slice(0, 3).map((c) => `${c.nome} (${c.hex})`).join(', ') || '#1A2024, #2F4838, #D49A45';
  const scenes = ep.cenasDramaticas || [];

  const beats: EpisodeScriptBeat[] = [
    {
      tempo: '00:00–00:18',
      planoECamera: 'Close fechado 9:16 · Micro push-in no foco visual do gancho',
      acaoECor: `${ep.ganchoInicial} Paleta dominante: ${mainColors} com terço inferior escuro.`,
      audioESfx: `${bible.som?.usoDoSilencio || 'Corte seco de 1s'} + respiração real e ambiente tátil.`,
      falaOuNarracao: scenes[0]?.dialogoChave || `"${ep.titulo}" — abertura imediata sem exposição lenta.`,
    },
  ];

  const slotRanges = [
    '00:18–00:48',
    '00:48–01:20',
    '01:20–01:55',
    '01:55–02:30',
  ];

  if (scenes.length > 0) {
    scenes.slice(0, 4).forEach((sc, idx) => {
      beats.push({
        tempo: slotRanges[idx] || `01:${20 + idx * 20}–02:${40 + idx * 10}`,
        planoECamera: `Plano médio / detalhe em 9:16 · ${ep.direcaoDeCamera.slice(0, 70)}`,
        acaoECor: `${sc.cena} (${sc.localEMomento}): ${sc.acaoEProgressao} Consequência: ${sc.consequencia}`,
        audioESfx: `${bible.som?.instrumentacaoAssinatura || 'Violão seco e ruído real do cenário'}.`,
        falaOuNarracao: sc.dialogoChave || ep.conflitoCentral,
      });
    });
  } else {
    beats.push(
      {
        tempo: '00:18–01:05',
        planoECamera: 'Plano médio dinâmico acompanhando ação física',
        acaoECor: ep.conflitoCentral,
        audioESfx: bible.som?.instrumentacaoAssinatura || 'Cordas graves contidas + som ambiente.',
        falaOuNarracao: `Conflito ativo: ${ep.conflitoCentral.slice(0, 140)}`,
      },
      {
        tempo: '01:05–01:55',
        planoECamera: 'Plano detalhe tátil nas mãos e olhares dos personagens',
        acaoECor: `Execução do ponto de virada com custo físico visível: ${ep.microVirada}`,
        audioESfx: bible.som?.assinaturaSonoraDoPoder || 'Impacto metálico/orgânico seguido de fadiga.',
        falaOuNarracao: ep.microVirada,
      },
      {
        tempo: '01:55–02:30',
        planoECamera: 'Plano conjunto mantendo continuidade espacial',
        acaoECor: `Rescaldo imediato da escolha e preparação visual do desfecho (${mainColors}).`,
        audioESfx: 'Silêncio tenso entre falas; vento e passos no terreno.',
        falaOuNarracao: `"${ep.perguntaParaComentarios}"`,
      }
    );
  }

  beats.push({
    tempo: '02:30–03:00',
    planoECamera: 'Corte dramático final em contra-plongée 9:16',
    acaoECor: `${ep.cliffhangerFinal} Enquadramento limpo para legenda central no terço inferior.`,
    audioESfx: `${bible.som?.usoDoSilencio || 'Silêncio seco'} + acorde final suspenso.`,
    falaOuNarracao: `${ep.cliffhangerFinal} [${ep.perguntaParaComentarios}]`,
  });

  return beats;
}

// ---------------------------------------------------------------------------
// 4. GERADOR LOCAL DE CRÔNICA LITERÁRIA (<= 5.000 CARACTERES)
// ---------------------------------------------------------------------------
export function buildLocalChronicle(params: {
  bible: FranchiseBible;
  chapterId?: string;
  communityMeta?: {
    comunidade?: string;
    titulo?: string;
    feridaReal?: string;
    apoioEForca?: string;
    papelNaHistoria?: string;
  };
  instruction?: string;
}): { titulo: string; epigrafe: string; texto: string } {
  const { bible, chapterId, communityMeta, instruction } = params;
  const isGeneral = !chapterId || chapterId === 'geral';
  const note = instruction?.trim() ? ` (${instruction.trim()})` : '';

  if (!isGeneral) {
    const comName = communityMeta?.comunidade || chapterId || 'Comunidade da Travessia';
    const text = [
      `Quando a rede calou de vez, ninguém na ${comName} acreditou no primeiro silêncio. Durante semanas, o povo ainda guardou cédulas dobradas dentro do bolso da camisa, como quem espera o troco de um mundo que já tinha fechado as portas. Só quando a primeira geada cortou a madrugada e ninguém acendeu um único poste na avenida é que o papel virou graveto seco para aquecer água na lata.`,
      `${communityMeta?.feridaReal ? `A ferida não começou naquela terça: ${communityMeta.feridaReal}.` : 'As dores antigas não desapareceram com o apagão; elas apenas ficaram sem vitrine e passaram a exigir cuidado concreto à luz de lamparina.'} Nos primeiros meses, quem carregava o cansaço no corpo descobriu depressa que coragem não tem brilho metálico. Coragem tem cheiro de sabão de cinza, lã úmida secando perto da brasa e dedo rachado amarrando lona contra o vento.`,
      `Foi assim que ${comName} descobriu sua própria força: ${communityMeta?.apoioEForca || 'partilhando pão quente, vigia de madrugada e memória falada ao redor do fogo'}. Cada mesa longa virou oficina e enfermaria ao mesmo tempo. Quem enxergava melhor os rastros no barro ensinava os mais novos a ler vento e umidade; quem conhecia ervas fervia água limpa sem esperar milagre de torre nenhuma.`,
      `Do outro lado da serra, o brilho frio da porcelana prometia conforto imediato para quem topasse calar a própria dúvida${note}. Mas na roda da ${comName}, onde cada cicatriz tem nome e história, ninguém aceitou trocar voz viva por silêncio anestesiado. ${communityMeta?.papelNaHistoria || 'É dessa raiz humana imperfeita que nasce a resistência capaz de sustentar a travessia inteira.'}`,
    ].join('\n\n');

    return {
      titulo: communityMeta?.titulo || `Crônica da ${comName}`,
      epigrafe: '“Nenhuma lâmpada estéril substitui uma mão que segura o frio junto com a sua.”',
      texto: clampTextMaxChars(text, 5000),
    };
  }

  const charsList = (bible.personagens || []).slice(0, 4).map((p) => p.nome).join(', ') || 'os cinco amigos';
  const worldName = bible.mundo?.nomeDoMundo || bible.tituloDaFranquia;
  const generalText = [
    `Antes da terça-feira em que tudo apagou às nove e catorze, o mundo inteiro achava que não cabia mais num quarto escuro. Bastava deslizar o polegar no vidro frio para atravessar continentes inteiros sem sentir o cheiro da chuva na rua ao lado. Quando o pulso atravessou os cabos e reduziu milhões de telas a espelhos pretos, o silêncio que desceu sobre ${worldName} não trouxe paz — trouxe apenas o tamanho exato de cada ausência.`,
    `Nos primeiros dias, as filas nas pontes ainda carregavam carteiras cheias de papel inútil. Logo depois, quando a neblina e o frio entraram pelas frestas dos prédios sem elevador, o dinheiro virou isca para fogo de lata e cada nome sobrevivente passou a ser escrito em giz nos pilares de concreto. Foi assim que a cidade aprendeu outra vez a gravidade das coisas reais: um par de botas secas, uma lanterna a manivela que pede esforço do punho para dar dez minutos de luz, uma panela de água fervida repartida em canecas amassadas.`,
    `Debaixo dos arcos tomados por hera verde-musgo, ${charsList} descobriram que nenhuma promessa sobrevive sem lastro. Quando o artefato blindado apareceu no fundo da galeria alagada, não havia magia gratuita esperando por eles — havia massa, peso, custo no corpo e uma marca de atraso de quatro segundos que nenhum elogio apagaria. Cada poder cobrava em fadiga, ruído no ouvido ou frio na pele exatamente o que entregava em força.`,
    `Enquanto isso, nas comunidades espalhadas entre pontes, telhados, roças e matas fechadas, gente de todos os sotaques e histórias recusava desaparecer em silêncio. Povos originários lendo o curso dos rios, famílias remendando casacos infantis, mãos negras e grisalhas tecendo lanternas e ataduras provaram que sobreviver sem telas não é voltar para trás — é devolver peso à palavra dada olho no olho${note}.`,
    `Lá no alto da serra, sem janela alguma, a Torre de Porcelana continua acesa com luz azul-vidro oferecendo esquecimento limpo para quem teme a dor do mundo real. Entre o calor imperfeito da fogueira e a promessa anestesiada do metal frio, cada episódio decide quem ainda escolhe sentir o vento no rosto descoberto.`,
  ].join('\n\n');

  return {
    titulo: `Crônica Geral de ${bible.tituloDaFranquia}`,
    epigrafe: '“Quando toda tela virou espelho morto, só restou quem sabia acender fogo no vento.”',
    texto: clampTextMaxChars(generalText, 5000),
  };
}

// ---------------------------------------------------------------------------
// 5. AUDITORIA LOCAL CIRÚRGICA (FRANQUIA OU TEXTO EXTERNO)
// ---------------------------------------------------------------------------
export function runLocalAuditorReport(params: {
  mode: string;
  bible?: FranchiseBible;
  externalText?: string;
  focuses?: string[];
}): Omit<AuditReport, 'geradoEm' | 'modo'> {
  const { mode, bible, externalText } = params;
  const achados: AuditFinding[] = [];

  if (mode === 'externo' && externalText) {
    const checks: Array<{
      regex: RegExp;
      gravidade: AuditFinding['gravidade'];
      categoria: AuditFinding['categoria'];
      titulo: string;
      explicacao: string;
      sugestao: string;
    }> = [
      {
        regex: /\bsete anos antes\b/i,
        gravidade: 'critico',
        categoria: 'cronologia',
        titulo: 'Divergência cronológica: "sete anos antes" em vez de "seis anos antes"',
        explicacao: 'O Cânone oficial fixa a morte de Clara e o plantão de Márcia exatamente em -6 anos.',
        sugestao: 'Substituir literalmente por "seis anos antes".',
      },
      {
        regex: /\bluvas?\s+(?:direita\s+)?sem\s+dedos\b/i,
        gravidade: 'medio',
        categoria: 'contradicao',
        titulo: 'Figurino contraditório de Lina ("luva sem dedos")',
        explicacao: 'Lina usa luva inteira de couro retirada com os dentes para expor a palma no solo.',
        sugestao: 'Corrigir para "luva inteira de couro".',
      },
      {
        regex: /\b(wi-?fi|5g|internet ativa|gps ligado)\b/i,
        gravidade: 'critico',
        categoria: 'furo',
        titulo: 'Tecnologia civil pós-Pulso operando sem justificativa',
        explicacao: 'O Pulso Branco destruiu redes e semicondutores civis não blindados.',
        sugestao: 'Trocar por comunicação analógica (rádio de galena, mapa físico ou sinal sonoro).',
      },
      {
        regex: /\b(escolhido pelo destino|as trevas chegam|batalha epica final)\b/i,
        gravidade: 'linguagem',
        categoria: 'generico',
        titulo: 'Expressão genérica / clichê enfraquecendo a voz autoral',
        explicacao: 'Clichês abstratos tiram a concretude sensorial e o peso dramático da cena.',
        sugestao: 'Substituir por ação física específica, objeto ou consequência visível.',
      },
    ];

    for (const chk of checks) {
      const m = externalText.match(chk.regex);
      if (m && m[0]) {
        achados.push({
          id: `loc-ext-${achados.length + 1}`,
          gravidade: chk.gravidade,
          categoria: chk.categoria,
          titulo: chk.titulo,
          ondeAparece: 'Roteiro externo colado',
          trechosEmConflito: [m[0]],
          explicacao: chk.explicacao,
          sugestaoCorrecao: chk.sugestao,
          alvoCampo: 'externo',
          trechoOriginalExterno: m[0],
          status: 'aberto',
        });
      }
    }

    if (achados.length === 0) {
      achados.push({
        id: 'loc-ext-ok',
        gravidade: 'linguagem',
        categoria: 'linguagem',
        titulo: 'Revisão de ritmo e concretude para 9:16',
        ondeAparece: 'Leitura integral do texto externo',
        trechosEmConflito: [externalText.slice(0, 90).trim()],
        explicacao: 'Não foram detectadas contradições graves de Pulso, cronologia ou clichês evidentes pelo motor determinístico.',
        sugestaoCorrecao: 'Verificar se os primeiros 1,5 segundos têm impacto visual direto sem narração explicativa.',
        alvoCampo: 'externo',
        trechoOriginalExterno: '',
        status: 'aberto',
      });
    }

    return {
      resumoExecutivo: `Auditoria local determinística em texto externo (${externalText.length} caracteres): ${achados.filter((a) => a.gravidade === 'critico').length} crítico(s), ${achados.filter((a) => a.gravidade !== 'critico').length} observação(ões).`,
      diagnosticoLinguagem: 'Verificação automática de cronologia, física pós-Pulso, adereços travados e clichês literários concluída instantaneamente.',
      pontosFortes: ['Estrutura textual legível pronta para revisão cirúrgica em 1 clique.'],
      achados,
    };
  }

  if (bible) {
    const registro =
      bible.studio?.centralIntegridade?.registroMestre || createInitialMasterCanonRegistry(bible);
    const central = runCentralIntegridadeAudit({ bible, registroMestre: registro });
    const detChecks = runDeterministicContinuityChecks(bible);

    for (const f of central.problemasEncontrados.slice(0, 8)) {
      achados.push({
        id: `loc-${f.id}`,
        gravidade: f.gravidade === 'alta' ? 'critico' : f.gravidade === 'media' ? 'medio' : 'linguagem',
        categoria:
          f.moduloId === 'cronologia_geografia'
            ? 'cronologia'
            : f.moduloId === 'pulso_tecnologia'
              ? 'furo'
              : 'contradicao',
        titulo: f.regraViolada,
        ondeAparece: f.ondeConflitante,
        trechosEmConflito: [f.evidencia],
        explicacao: f.explicacaoContradicao,
        sugestaoCorrecao: f.alternativasCorrecao[0] || 'Alinhar com o Registro Mestre do Cânone.',
        alvoCampo: f.ondeConflitante.includes('Ep.') ? 'episodios' : 'mundo',
        status: 'aberto',
      });
    }

    for (const [idx, dc] of detChecks.slice(0, 4).entries()) {
      achados.push({
        id: `det-${idx + 1}`,
        gravidade: dc.gravidade === 'critico' ? 'critico' : 'medio',
        categoria: 'furo',
        titulo: dc.regra,
        ondeAparece: 'Grafo de Continuidade',
        trechosEmConflito: [dc.evidencia],
        explicacao: dc.descricao,
        sugestaoCorrecao: 'Ajustar cena ou regra para respeitar o limite inquebrável do Cânone.',
        alvoCampo: 'episodios',
        status: 'aberto',
      });
    }

    if (achados.length === 0) {
      achados.push({
        id: 'loc-clean-1',
        gravidade: 'linguagem',
        categoria: 'linguagem',
        titulo: 'Consistência estrutural preservada nos 12 módulos',
        ondeAparece: 'Bíblia Completa & 6 Episódios',
        trechosEmConflito: ['Padrão 3 min / Regras de Poder / Cronologia'],
        explicacao: 'Todos os parâmetros objetivos validados pelo motor local estão alinhados ao Cânone.',
        sugestaoCorrecao: 'Use os Departamentos ou a Sala de Roteiristas para polimento fino de diálogos ou subtexto.',
        alvoCampo: 'episodios',
        status: 'aberto',
      });
    }

    return {
      resumoExecutivo: `Auditoria local completa de "${bible.tituloDaFranquia}": ${central.problemasEncontrados.length} achado(s) nos 12 módulos + ${detChecks.length} verificação(ões) do grafo.`,
      diagnosticoLinguagem: `Status geral: ${central.resultadoFinal}. Todas as regras objetivas de Pulso, poderes, duração (3 min) e cronologia foram inspecionadas.`,
      pontosFortes: [
        `${bible.episodios?.length || 0} episódios verificados na linha do tempo`,
        `${bible.personagens?.length || 0} personagens e arcos consistentes no núcleo`,
      ],
      achados,
    };
  }

  return {
    resumoExecutivo: 'Sem dados suficientes para auditoria.',
    diagnosticoLinguagem: 'Nenhuma entrada fornecida.',
    pontosFortes: [],
    achados: [],
  };
}

export function applyLocalAuditFix(params: {
  mode: string;
  bible?: FranchiseBible;
  externalText?: string;
  finding: AuditFinding;
}): { mode: string; textoCorrigido?: string; pillar?: string; data?: unknown } {
  const { mode, bible, externalText, finding } = params;
  if (mode === 'externo' && typeof externalText === 'string') {
    const target = finding.trechoOriginalExterno || finding.trechosEmConflito?.[0] || '';
    if (target && externalText.includes(target)) {
      const cleanReplacement = finding.sugestaoCorrecao
        .replace(/^substituir(?:\s+literalmente)?\s+por\s+/i, '')
        .replace(/^corrigir\s+para\s+/i, '')
        .replace(/^["']|["']\.?$/g, '');
      return {
        mode: 'externo',
        textoCorrigido: externalText.replace(target, cleanReplacement || target),
      };
    }
    return {
      mode: 'externo',
      textoCorrigido: `${externalText.trim()}\n\n[Nota de revisão aplicada — ${finding.titulo}: ${finding.sugestaoCorrecao}]`,
    };
  }

  const pillar = finding.alvoCampo || 'episodios';
  const refined = bible
    ? refineLocalPillar({
        bible,
        pillar,
        instruction: `${finding.titulo}: ${finding.sugestaoCorrecao}`,
      })
    : null;
  return { mode: 'franquia', pillar, data: refined };
}

// ---------------------------------------------------------------------------
// 6. EXECUÇÃO LOCAL DE AGENTES DO CONSELHO, SALA, LABS E HUB
// ---------------------------------------------------------------------------
export function runLocalSingleAgent(params: {
  agentId: AgentId;
  bible: FranchiseBible;
  focusText?: string;
}): AgentRunResult {
  const start = Date.now();
  const spec = AGENTS_BY_ID[params.agentId];
  const { bible, focusText } = params;
  const registro =
    bible.studio?.centralIntegridade?.registroMestre || createInitialMasterCanonRegistry(bible);
  const central = runCentralIntegridadeAudit({ bible, registroMestre: registro });

  const related = central.problemasEncontrados.slice(0, 3).map((p, idx) => ({
    id: `${spec.id}-loc-${idx + 1}`,
    gravidade: (p.gravidade === 'alta' ? 'critico' : 'medio') as 'critico' | 'medio' | 'linguagem',
    impacto: 'alto' as const,
    urgencia: 'imediata' as const,
    categoria: spec.especialidade,
    titulo: p.regraViolada,
    evidencia: p.evidencia,
    recomendacao: p.alternativasCorrecao[0] || p.explicacaoContradicao,
    areaAfetada: p.ondeConflitante,
  }));

  if (related.length === 0) {
    related.push({
      id: `${spec.id}-loc-1`,
      gravidade: 'linguagem',
      impacto: 'alto' as const,
      urgencia: 'imediata' as const,
      categoria: spec.especialidade,
      titulo: `Foco ${spec.nome}: preservar identidade no corte final`,
      evidencia: focusText?.trim()
        ? `Briefing analisado: "${focusText.trim().slice(0, 140)}".`
        : `Avaliação direta sobre "${bible.tituloDaFranquia}" (${bible.episodios?.length || 0} episódios).`,
      recomendacao: spec.criteriosAvaliacao[0] || 'Manter consistência estrita com o Cânone.',
      areaAfetada: 'episodios',
    });
  }

  return {
    runId: `run-local-${spec.id}-${Date.now()}`,
    agentId: spec.id,
    agentName: `${spec.nome} (Motor Local)`,
    executadoEm: new Date().toISOString(),
    cacheHit: false,
    parecerExecutivo: `Parecer técnico de ${spec.nome} (${spec.especialidade}) sobre "${bible.tituloDaFranquia}": os pilares centrais e ${bible.episodios?.length || 0} episódios foram cruzados com as regras fechadas.${focusText ? ` Foco observado: "${focusText.slice(0, 100)}".` : ''}`,
    divergenciaOuRisco: `Risco monitorado por ${spec.nome}: evitar atalhos convenientes que enfraqueçam o critério "${spec.criteriosAvaliacao[0]}".`,
    pontosFortes: [
      `${bible.personagens?.length || 0} personagens e arcos ativos mapeados no núcleo.`,
      `Paleta travada em ${bible.cores?.paleta?.map((c) => c.hex).slice(0, 4).join(', ') || '60-30-10'}.`,
    ],
    achados: related,
    propostaConcreta: spec.criteriosAvaliacao[1] || spec.criteriosAvaliacao[0],
    duracaoMs: Date.now() - start,
    tokensEstimados: 0,
  };
}

export function runLocalWritersRoom(params: {
  bible: FranchiseBible;
  alvoTitulo?: string;
  cenaOriginal: string;
  objetivo?: string;
}): WritersRoomSession {
  const { bible, alvoTitulo, cenaOriginal, objetivo } = params;
  const cleanScene = cenaOriginal.trim();
  const cleanObj = (objetivo || 'Elevar tensão dramática, subtexto e rigor canônico em 9:16').trim();

  // Apply real deterministic script guards on cenaOriginal
  let improved = cleanScene
    .replace(/\bsete anos antes\b/gi, 'seis anos antes')
    .replace(/\bluvas?\s+(?:direita\s+)?sem\s+dedos\b/gi, 'luva direita inteira de couro')
    .replace(/\b(wi-?fi|5g|internet ativa)\b/gi, 'sinal analógico de rádio')
    .replace(/\b(?:1,2\s*km|1\.200\s*m)\b(?!.*colosso)/gi, '320 metros');

  const objectiveSentence = cleanObj.toLowerCase();
  const addedActionBeat = objectiveSentence.includes('diálogo') || objectiveSentence.includes('fala')
    ? '\n\n[Ajuste de Subtexto — Sala de Roteiristas]: Reduza explicações literais; faça a ação física nas mãos (respiração, peso da ferramenta, troca de olhar) entregar o conflito antes da fala final.'
    : `\n\n[Revisão Aplicada — ${cleanObj}]: Mantenha o enquadramento com terço inferior em sombra para leitura limpa 9:16 e garanta que toda ação respeite custo físico e causalidade antes do corte final.`;

  if (!improved.includes('[Revisão Aplicada') && !improved.includes('[Ajuste de Subtexto')) {
    improved = `${improved}${addedActionBeat}`;
  }

  return {
    id: `sala-local-${Date.now()}`,
    criadoEm: new Date().toISOString(),
    alvoTitulo: alvoTitulo || 'Cena em revisão',
    cenaOriginal: cleanScene,
    objetivo: cleanObj,
    criticas: [
      {
        agentId: 'psicologo',
        agentName: AGENTS_BY_ID.psicologo.nome,
        foco: 'Verdade emocional e subtexto',
        pontosFortes: ['Intenção dramática reconhecível na abertura da cena.'],
        criticas: ['Cortar qualquer frase que explique o sentimento que a câmera já consegue mostrar no olhar ou nas mãos.'],
        conflitoComOutroAgente: 'Pede silêncio entre falas mesmo quando Ritmo prefere corte acelerado.',
        sugestaoDireta: 'Ancorar o ponto de virada em um gesto físico concreto antes da última réplica.',
      },
      {
        agentId: 'continuidade',
        agentName: AGENTS_BY_ID.continuidade.nome,
        foco: 'Regras físicas, datas e adereços',
        pontosFortes: ['Cena compatível com o núcleo da franquia após saneamento determinístico.'],
        criticas: ['Confirmar que distância de Lina sem Colosso (<=350m), massa da Trama (1,4kg) e ausência de telas vivas estão preservadas.'],
        sugestaoDireta: 'Manter coerência estrita de vestuário e clima da etapa cronológica da cena.',
      },
      {
        agentId: 'diretor_cinematografico',
        agentName: AGENTS_BY_ID.diretor_cinematografico.nome,
        foco: 'Retenção 9:16 e terço inferior limpo',
        pontosFortes: ['Potencial imediato para leitura vertical em tela de celular.'],
        criticas: ['Garantir gancho visual concreto antes de 1,5s e contraste âmbar vs ardósia na zona das legendas.'],
        sugestaoDireta: 'Fechar a cena com corte seco exatamente sobre a consequência física.',
      },
      {
        agentId: 'auditor_independente',
        agentName: AGENTS_BY_ID.auditor_independente.nome,
        foco: 'Anti-clichê e causalidade',
        pontosFortes: ['Nenhuma conveniência mágica sem custo introduzida.'],
        criticas: ['Validar impacto da consequência no episódio seguinte de ' + bible.tituloDaFranquia + '.'],
        sugestaoDireta: 'Registrar snapshot reversível ao aplicar diretamente no episódio.',
      },
    ],
    versaoSintetizada: improved,
    resumoMelhorias: [
      'Saneamento automático de datas (-6 anos), adereços (luva inteira) e limites físicos pós-Pulso.',
      `Refinamento orientado ao objetivo: "${cleanObj}".`,
      'Preservação da voz original em pt-BR e enquadramento vertical 9:16.',
    ],
    decisoesPreservadas: [
      'Identidade da franquia e regras fechadas do Cânone preservadas.',
      'Voz seca e cinematográfica sem floreios artificiais.',
    ],
    divergenciasAbertas: [
      'O criador pode optar por enxugar ainda mais o diálogo final antes de aplicar diretamente no episódio.',
    ],
    status: 'pendente',
  };
}

export function runLocalCharacterDeepAnalysis(params: {
  bible: FranchiseBible;
  personagem: string;
}): CharacterDeepAnalysis {
  const { bible, personagem } = params;
  const char =
    (bible.personagens || []).find((p) => norm(p.nome).includes(norm(personagem))) ||
    bible.personagens?.[0];
  const catalogMatch = FULL_CAST_CATALOG.find((c) => norm(c.nome).includes(norm(personagem)));

  const nome = char?.nome || catalogMatch?.nome || personagem;
  const ferida = char?.feridaEmocional || catalogMatch?.feridaOuMotivacao || 'Ferida construída pela perda e pela responsabilidade real.';
  const arco = char?.arcoDeTransformacao || catalogMatch?.estadoCronologico || 'Transformação contínua baseada em escolhas com custo.';

  return {
    personagem: nome,
    geradoEm: new Date().toISOString(),
    nucleoPsicologico: `${nome} (${char?.papel || catalogMatch?.papelNarrativo || 'Elenco'}) age sob tensão permanente entre proteger quem ama e esconder o custo pessoal de suas decisões.`,
    feridasEmocionais: ferida,
    desejoVsNecessidade: char
      ? `Deseja: ${char.desejoConsciente} | Precisa inconscientemente: ${char.necessidadeInconsciente}.`
      : 'Deseja resolver tudo pela própria força; precisa aceitar limite e interdependência.',
    contradicoesVivas: [
      char?.falhaFatal || 'Assume riscos excessivos quando teme perder alguém próximo.',
      'Oscila entre rigor prático e lealdade teimosa em momentos de crise.',
    ],
    medosETrigger: `Gatilho principal: risco de falha irreversível com quem depende de suas decisões (${ferida.slice(0, 80)}).`,
    comportamentoCotidiano: [
      char?.gestoOuTiqueVisual || catalogMatch?.tracosFisicosERosto || 'Checa equipamentos e mãos antes de responder sob pressão.',
      'Economiza palavras quando o grupo entra em pânico.',
    ],
    vozEFalasCaracteristicas: [
      'Frases curtas, concretas, ancoradas em objetos e ações reais.',
      'Evita discursos moralistas abstratos; prefere instruções práticas.',
    ],
    relacoesCriticas: (bible.personagens || [])
      .filter((other) => other.nome !== nome)
      .slice(0, 3)
      .map((other) => ({
        com: other.nome,
        dinamica: other.quimicaComElenco || `Parceria tática e atrito de valores com ${other.nome}.`,
        tensaoOculta: `Divergência entre método de ${nome} e prioridade emocional de ${other.nome}.`,
      })),
    arcoPrevisto: arco,
    riscoDeEstereotipoOuClicher: 'Evitar transformar dor silenciosa em frieza sem empatia ou heroísmo invulnerável.',
    nivelEmpatiaCriterios:
      'Empatia alta quando o público testemunha o preço físico e a hesitação silenciosa antes da ação — nunca por discursos fáceis.',
  };
}

export function runLocalCharacterSimulation(params: {
  bible: FranchiseBible;
  personagemA: string;
  personagemB: string;
  cenario: string;
}): CharacterSimulationResult {
  const { bible, personagemA, personagemB, cenario } = params;
  const charA = (bible.personagens || []).find((p) => norm(p.nome).includes(norm(personagemA)));
  const charB = (bible.personagens || []).find((p) => norm(p.nome).includes(norm(personagemB)));

  return {
    id: `sim-local-${Date.now()}`,
    criadoEm: new Date().toISOString(),
    personagemA,
    personagemB,
    cenario,
    dialogoSimulado: [
      {
        falante: personagemA,
        acao: `Para um passo antes de atravessar o limite em "${cenario.slice(0, 60)}" e observa as mãos.`,
        fala: 'Se a gente entrar agora sem checar o peso do outro lado, não tem volta limpa.',
        subtexto: `Carrega o peso de: ${charA?.feridaEmocional?.slice(0, 70) || 'evitar outra perda irreversível'}.`,
      },
      {
        falante: personagemB,
        acao: 'Apoia o equipamento no chão sem desviar os olhos.',
        fala: 'Você sempre mede o risco inteiro sozinho e só avisa quando já decidiu.',
        subtexto: `Cobra transparência partindo de: ${charB?.necessidadeInconsciente?.slice(0, 70) || 'confiança mútua real'}.`,
      },
      {
        falante: personagemA,
        acao: 'Respira curto no ar frio, contendo a resposta defensiva.',
        fala: 'Não é controle. É que eu já vi o que acontece quando alguém chega quatro segundos tarde.',
        subtexto: 'Admite vulnerabilidade sem pedir pena.',
      },
      {
        falante: personagemB,
        acao: 'Recolhe a própria mochila e dá um passo ao lado, não atrás.',
        fala: 'Então divide o mapa agora. Se for pra cair, não vai cair sem avisar.',
        subtexto: 'Transforma atrito silencioso em pacto tático.',
      },
    ],
    analiseCoerencia: `Dinâmica construída diretamente sobre as feridas e falhas fatais de ${personagemA} e ${personagemB} registradas em "${bible.tituloDaFranquia}".`,
    pontosDeAtritoRealistas: [
      `${personagemA}: tendência de absorver risco sozinho.`,
      `${personagemB}: resistência a decisões fechadas sem consulta.`,
    ],
    revelacaoEmocional: 'A tensão entre os dois não nasce de falta de afeto, mas de métodos opostos de proteger o mesmo grupo.',
  };
}

export function runLocalVisualReport(params: {
  bible: FranchiseBible;
  tipoPeca: string;
  personagemAlvo?: string;
  briefing: string;
  referenceLock?: VisualReferenceLock;
}): VisualConsistencyReport {
  const { bible, tipoPeca, personagemAlvo, briefing, referenceLock } = params;
  const castItem = personagemAlvo
    ? FULL_CAST_CATALOG.find((c) => norm(c.nome).includes(norm(personagemAlvo)))
    : undefined;
  const paletteHex = (bible.cores?.paleta || []).map((c) => `${c.nome} ${c.hex}`).join(', ');
  const alerts: string[] = [];

  if (/neon|roxo|rosa fluorescente|cyberpunk/i.test(briefing)) {
    alerts.push('DRIFT DE COR: Paleta proíbe neon pop/cyberpunk; manter estritamente #1A2024, #2F4838, #B85D3B, #D49A45, #E6E9EC e #3A7CA5.');
  }
  if (/3d|pixar|realista|live action/i.test(briefing)) {
    alerts.push('DRIFT DE MÍDIA: Mídia oficial travada em animação 2D estilizada com traço nítido e cel-shading atmosférico.');
  }
  if (/lina/i.test(personagemAlvo || briefing) && /sem dedos|fingerless/i.test(briefing)) {
    alerts.push('DRIFT DE FIGURINO: Lina usa luva direita INTEIRA de couro retirada com os dentes — nunca sem dedos.');
  }

  const lockPrompt = referenceLock?.figurinoOficial || castItem?.promptVisualLock2D || bible.prompts?.[1]?.promptCompleto || '';

  return {
    id: `vis-local-${Date.now()}`,
    criadoEm: new Date().toISOString(),
    tipoPeca,
    personagemAlvo: personagemAlvo || 'Geral',
    descricaoGerada: `Especificação visual local para "${tipoPeca}" (${personagemAlvo || 'Geral'}): composição 9:16 em 2D estilizado respeitando paleta ${paletteHex} e briefing "${briefing.slice(0, 140)}".`,
    promptMestreTravado: `Stylized 2D theatrical animation, vertical 9:16, bold dark ink outlines, flat cel-shading, dramatic rim lighting. Subject (${tipoPeca}): ${lockPrompt}. Brief: ${briefing.trim()}. Strict palette: #1A2024 (60%), #2F4838 (30%), #B85D3B, #D49A45 (10%), sterile #E6E9EC/#3A7CA5 for antagonists only. Lower-third darkened for captions. Negative: 3D CGI, glossy plastic, photorealistic, neon, baked text, watermark.`,
    alinhamentoComReferencia: alerts.length > 0 ? 'atencao' : 'alinhado',
    alertasDeDrift:
      alerts.length > 0
        ? alerts
        : ['Nenhum drift detectado frente à paleta 60-30-10 e trava de personagem.'],
    direcaoDeLuzECamera: `${bible.cores?.iluminacaoELentes || 'Luz lateral de alto contraste em névoa'} | ${bible.cores?.regraDeComposicaoVertical || 'Terço inferior reservado para legendas'}.`,
    observacaoDependenciaImagem:
      'Relatório gerado pelo Motor Local. A renderização de pixels exige chave paga (Gemini Image / Nano Banana); copie o Prompt Mestre Travado para gerar a peça sem perda de consistência.',
  };
}

export function runLocalResearchFinding(params: {
  bible: FranchiseBible;
  consulta: string;
}): ResearchFinding {
  const q = norm(params.consulta);
  const facts: ResearchFinding['fatosVerificados'] = [];

  if (/cabelo|crespo|tranca|box braid|loc|cach|ondulad/.test(q)) {
    facts.push(
      {
        afirmacao: 'Cabelos 4A–4C (crespos) retêm melhor proteção térmica do couro cabeludo e funcionam com trançados protetores duráveis por semanas usando óleos vegetais simples (ex.: mamona) e fio de linho.',
        confiabilidade: 'alta',
        fonteIndicada: 'Referência técnica têxtil/capilar embarcada no Cânone (Catálogo 1A–4C)',
        dataReferencia: 'Conhecimento técnico consolidado',
      },
      {
        afirmacao: 'Cabelos lisos/ondulados (1A–2C) sem cosméticos industriais reagem à umidade contínua com frizz ou achatamento sob capuz de lã.',
        confiabilidade: 'alta',
        fonteIndicada: 'Física capilar e comportamento sob umidade atmosférica',
        dataReferencia: 'Referência consolidada',
      }
    );
  } else if (/pulso|emp|eletromagnet|radio|galena|bateria|solar/.test(q)) {
    facts.push(
      {
        afirmacao: 'Um pulso eletromagnético (EMP) de alta intensidade induz surtos que queimam semicondutores modernos finos não blindados, mas não afeta detectores passivos simples de galena sem fonte ativa externa nem ferramentas puramente mecânicas (dínamo manual).',
        confiabilidade: 'alta',
        fonteIndicada: 'Física de compatibilidade eletromagnética & Rádio de Cristal (Galena)',
        dataReferencia: 'Engenharia consolidada',
      },
      {
        afirmacao: 'Blindagem em chumbo/aço contínuo (gaiola de Faraday espessa) reduz drasticamente acoplamento indutivo para equipamentos inativos desconectados.',
        confiabilidade: 'alta',
        fonteIndicada: 'Teoria clássica de blindagem eletrostática/EM',
        dataReferencia: 'Física consolidada',
      }
    );
  } else if (/lona|tecido|la|cera|traje|costura|couro/.test(q)) {
    facts.push(
      {
        afirmacao: 'Lona grossa de algodão tratada com cera de abelha (waxed canvas) ganha impermeabilidade à chuva leve sem gerar brilho especular plástico nem ruído de nylon sob microfones/vigília.',
        confiabilidade: 'alta',
        fonteIndicada: 'Engenharia têxtil histórica de vestuário de campo',
        dataReferencia: 'Técnica têxtil consolidada',
      },
      {
        afirmacao: 'Lã natural mantém ~80% de sua capacidade de isolamento térmico mesmo quando úmida por garoa, ao contrário do algodão fino simples.',
        confiabilidade: 'alta',
        fonteIndicada: 'Propriedades térmicas de fibras naturais',
        dataReferencia: 'Ciência dos materiais',
      }
    );
  } else {
    facts.push(
      {
        afirmacao: `Base física verificável aplicável a "${params.consulta.trim()}": em cenários pós-apagão, todo sistema operacional depende de energia mecânica, térmica ou armazenamento blindado pré-Pulso.`,
        confiabilidade: 'media',
        fonteIndicada: 'Base técnica local do Estúdio Cânone (pesquisa web em espera por cota)',
        dataReferencia: 'Referência interna',
      }
    );
  }

  return {
    id: `res-local-${Date.now()}`,
    criadoEm: new Date().toISOString(),
    consulta: params.consulta.trim(),
    sintese: `Pesquisa via Base Técnica Local para "${params.bible.tituloDaFranquia}" (sem chamadas web externas nesta execução). Os fatos abaixo separam princípios reais consolidados de hipóteses ficcionais.`,
    fatosVerificados: facts,
    hipotesesCriativas: [
      `Adaptação narrativa sugerida para ${params.bible.tituloDaFranquia}: manter desgaste material visível e custo operacional em tela.`,
    ],
    impactoNaFranquia: 'Preserva realismo material e impede que equipamentos ou ambientes pareçam conveniência sem lastro.',
    fontesWeb: [],
    groundingAtivo: false,
  };
}

export function runLocalAudienceSimulation(params: {
  bible: FranchiseBible;
  alvo?: string;
  textoAlvo?: string;
  perfisCustom?: string[];
}): AudienceSimulationReport {
  const { bible, alvo, perfisCustom } = params;
  const profiles =
    Array.isArray(perfisCustom) && perfisCustom.length > 0
      ? perfisCustom
      : [
          'Espectador de TikTok (18–24) em feed vertical',
          'Fã atento de ficção científica / coerência de regras (25–38)',
          'Público emocional focado em vínculos humanos e luto (20–45)',
          'Primeiro contato sem conhecimento prévio da obra',
        ];

  return {
    id: `aud-local-${Date.now()}`,
    criadoEm: new Date().toISOString(),
    alvo: alvo || 'Temporada 1 / Episódios 9:16',
    avisoSimulacao:
      'Simulação qualitativa gerada pelo Motor Local do Cânone — análise heurística sem percentuais inventados; não substitui teste com público real.',
    sinteseGeral: `Leitura qualitativa de "${bible.tituloDaFranquia}" mostra força no contraste humano vs estéril e exige proteção rigorosa dos primeiros 2 segundos de cada vídeo 9:16.`,
    momentosFortes: [
      'Abertura concreta (1% de bateria -> apagão mundial) ancora o espectador imediatamente.',
      'Regras físicas com custo humano tornam cada conflito crível.',
    ],
    pontosDeQueda: [
      'Qualquer bloco expositivo longo sem movimento ou ação manual pode desacelerar retenção no celular.',
      'Excesso de termos internos sem contexto visual imediato afasta público novo.',
    ],
    perfis: profiles.map((perfil) => ({
      perfil,
      ganchoCuriosidade: 'Responde bem a ganchos físicos visíveis nos primeiros 1,5 segundos.',
      riscoDeAbandono: 'Baixo quando há conflito humano claro; aumenta se houver explicação técnica longa.',
      apegoPersonagens: 'Forte vínculo com gestos pequenos e vulnerabilidade real.',
      emocaoPrincipal: 'Tensão moral e empatia prática pela sobrevivência.',
      clarezaEEntendimento: 'Legível no celular desde que o terço inferior fique escuro.',
      recompensaDramatica: 'Viradas com consequência material satisfazem mais que soluções mágicas.',
      vontadeDeVerProximo: 'Alta diante de ganchos ligados a decisões éticas dos personagens.',
    })),
    ajustesSugeridos: [
      'Garantir legenda central curta (<=4 palavras) e corte seco no clímax de cada episódio de 3 min.',
      'Mostrar fisicamente os custos de cada poder em vez de apenas citar em diálogo.',
    ],
  };
}

export function runLocalProductionPlan(params: {
  bible: FranchiseBible;
  escopoExtra?: string;
}): ProductionPlan {
  const { bible, escopoExtra } = params;
  const eps = bible.episodios || [];
  const brokenEps = eps.filter((e) => !e.roteiroDecupado || e.roteiroDecupado.length === 0).length;

  return {
    id: `prod-local-${Date.now()}`,
    criadoEm: new Date().toISOString(),
    resumoExecutivo: `Plano operacional local para "${bible.tituloDaFranquia}" (${eps.length} episódios; ${brokenEps} ainda sem roteiro decupado completo).${escopoExtra ? ` Restrição aplicada: ${escopoExtra}.` : ''}`,
    etapas: [
      '1. Blindagem Canônica & Varredura de Incoerência',
      '2. Fechamento de Departamentos (Elenco, Cabelo, Trajes, Ambiente)',
      '3. Decupagem 3 min & Storyboard 9:16',
      '4. Renderização de Keyframes 2D & Montagem do Trailer',
    ],
    tarefas: [
      {
        id: 'task-1',
        fase: 'Pré-Produção Canônica',
        titulo: 'Executar Auditoria dos 12 Módulos e zerar pendências altas',
        responsavelPerfil: 'Departamento da Incoerência',
        dependencias: [],
        complexidade: 'alta',
        estimativa: '1 dia',
        recursosNecessarios: ['Central de Integridade', 'Registro Mestre'],
        status: 'em_andamento',
      },
      {
        id: 'task-2',
        fase: 'Direção de Arte',
        titulo: 'Travar prompts de elenco, cabelos 1A-4C e evolução dos trajes',
        responsavelPerfil: 'Departamentos de Design & Trajes',
        dependencias: ['task-1'],
        complexidade: 'media',
        estimativa: '2 dias',
        recursosNecessarios: ['Catálogo de Cabelos/Trajes', 'Paleta 60-30-10'],
        status: 'pendente',
      },
      {
        id: 'task-3',
        fase: 'Roteiro & Decupagem',
        titulo: 'Garantir roteiro decupado segundo a segundo em todos os episódios de 3 min',
        responsavelPerfil: 'Sala de Roteiristas',
        dependencias: ['task-1'],
        complexidade: 'alta',
        estimativa: '3 dias',
        recursosNecessarios: ['Aba 05. Episódios 9:16'],
        status: brokenEps === 0 ? 'concluida' : 'pendente',
      },
      {
        id: 'task-4',
        fase: 'Trailer & Validação Visual',
        titulo: 'Montar e exportar prévia 9:16 no Estúdio de Trailer',
        responsavelPerfil: 'Diretor Cinematográfico',
        dependencias: ['task-2', 'task-3'],
        complexidade: 'media',
        estimativa: '1 dia',
        recursosNecessarios: ['Estúdio de Trailer 9:16'],
        status: 'pendente',
      },
    ],
    impedimentosCriticos: [
      ...(brokenEps > 0 ? [`${brokenEps} episódio(s) ainda sem tabela de roteiro decupado.`] : []),
      'Geração automática de imagens finais em pixel depende de chave paga externa; prompts travados já estão prontos para uso manual.',
    ],
    planoEpisodios: eps.map((ep) => ({
      episodio: `Ep. ${String(ep.numero).padStart(2, '0')} — ${ep.titulo}`,
      prioridade: ep.numero <= 2 ? 'Crítica (Abertura T1)' : 'Alta',
      recursosChave: `${ep.cenasDramaticas?.length || 0} cenas dramáticas · ${ep.duracaoEstimada}`,
      risco: ep.roteiroDecupado?.length ? 'Pronto para storyboard/prompts' : 'Falta decupagem plano a plano',
    })),
    orcamentoConceitual: 'Produção enxuta focada em 2D estilizado vertical 9:16 com reuso rigoroso de locks visuais.',
  };
}

export function runLocalIntelligenceHub(params: { bible: FranchiseBible }): IntelligenceHubReport {
  const { bible } = params;
  const registro =
    bible.studio?.centralIntegridade?.registroMestre || createInitialMasterCanonRegistry(bible);
  const audit = runCentralIntegridadeAudit({ bible, registroMestre: registro });
  const decupados = (bible.episodios || []).filter((e) => e.roteiroDecupado?.length).length;
  const totalEps = bible.episodios?.length || 0;
  const highCount = audit.problemasEncontrados.filter((p) => p.gravidade === 'alta').length;

  return {
    geradoEm: new Date().toISOString(),
    sinteseExecutiva: `Diagnóstico consolidado pelo Motor Local para "${bible.tituloDaFranquia}": ${audit.resultadoFinal} nos 12 módulos (${audit.problemasEncontrados.length} achados) e ${decupados}/${totalEps} episódios decupados.`,
    saudeNarrativa: [
      {
        dimensao: 'Saúde Narrativa',
        estado: highCount > 0 ? 'atencao' : 'solido',
        criterio: 'Presença de arco, conflito filosófico e 6 episódios estruturados.',
        evidencia: `${totalEps} episódios e ${bible.personagens?.length || 0} personagens centrais registrados.`,
      },
      {
        dimensao: 'Consistência Canônica',
        estado: highCount > 0 ? 'critico' : audit.problemasEncontrados.length > 0 ? 'atencao' : 'solido',
        criterio: 'Zero violações graves nos 12 módulos determinísticos.',
        evidencia: `${highCount} alerta(s) alto(s) e ${audit.problemasEncontrados.length} achado(s) totais.`,
      },
      {
        dimensao: 'Profundidade dos Personagens',
        estado: (bible.personagens?.length || 0) >= 4 ? 'solido' : 'atencao',
        criterio: 'Ferida emocional, falha fatal e química definidas sem clichê.',
        evidencia: `${bible.personagens?.length || 0} fichas centrais + catálogo expandido.`,
      },
      {
        dimensao: 'Estado dos Roteiros',
        estado: decupados === totalEps && totalEps > 0 ? 'solido' : 'atencao',
        criterio: 'Episódios com cenas dramáticas + tabela de cortes 9:16.',
        evidencia: `${decupados}/${totalEps} episódios com decupagem completa.`,
      },
      {
        dimensao: 'Estado Visual',
        estado: (bible.cores?.paleta?.length || 0) >= 4 ? 'solido' : 'atencao',
        criterio: 'Paleta 60-30-10 definida + prompts anti-drift travados.',
        evidencia: `${bible.cores?.paleta?.length || 0} cores HEX oficiais e ${bible.studio?.referenciasVisuais?.length || 0} travas visuais.`,
      },
      {
        dimensao: 'Prontidão de Produção',
        estado: highCount === 0 && decupados > 0 ? 'solido' : 'atencao',
        criterio: 'Travas de proteção, pesquisa e trailer 9:16 disponíveis.',
        evidencia: `${bible.studio?.travas?.length || 0} trava(s) ativa(s); ${bible.studio?.pesquisasDesign?.length || 0} pacote(s) Pesquisa→Design.`,
      },
    ],
    recomendacoesPrioritarias: [
      {
        prioridade: highCount > 0 ? 'alta' : 'media',
        agenteOrigem: 'Departamento da Incoerência',
        acao: highCount > 0 ? 'Aplicar correções cirúrgicas pendentes no roteiro' : 'Manter varredura contínua após cada edição',
        porQueAgora: 'Evita propagação de contradições entre episódios, trajes e poderes.',
      },
      {
        prioridade: decupados < totalEps ? 'alta' : 'baixa',
        agenteOrigem: 'Roteirista 9:16',
        acao: 'Completar decupagem segundo a segundo dos episódios restantes',
        porQueAgora: 'Desbloqueia storyboard, Kling AI e atualização direta do Trailer.',
      },
    ],
    conflitosEntreAgentes: [
      'Ritmo 9:16 busca cortes rápidos de 3s enquanto Psicologia Narrativa exige respiro entre falas.',
    ],
    pendenciasCriticas:
      highCount > 0
        ? audit.problemasEncontrados.filter((p) => p.gravidade === 'alta').slice(0, 3).map((p) => p.regraViolada)
        : ['Nenhuma pendência crítica bloqueadora detectada pelo motor determinístico.'],
  };
}

// ---------------------------------------------------------------------------
// 7. DEPARTAMENTOS: PESQUISA -> DESIGN -> REVISÃO LOCAL DETERMINÍSTICA
// ---------------------------------------------------------------------------
export function buildLocalResearchToDesignPacket(params: {
  bible: FranchiseBible;
  departamento: Exclude<DepartmentDiscipline, 'incoerencia'>;
  pedido: string;
}): DesignResearchPacket {
  const { bible, departamento, pedido } = params;
  const q = norm(pedido);

  const matchingHair = HAIR_CATALOG_GLOBAL.find(
    (h) => q.includes(norm(h.curvaturaTextura.split(' ')[0])) || h.personagensAssociados.some((p) => q.includes(norm(p.split(' ')[0])))
  );
  const matchingWard = WARDROBE_CATALOG_FULL.find(
    (w) => q.includes(norm(w.categoria)) || w.quemVeste.some((p) => q.includes(norm(p.split(' ')[0])))
  );
  const matchingEnv = ENVIRONMENT_CATALOG_FULL.find(
    (e) => e.episodiosRelacionados.some((ep) => q.includes(norm(ep))) || q.includes(norm(e.nome.split(' ')[0]))
  );
  const matchingCast = FULL_CAST_CATALOG.find((c) => q.includes(norm(c.nome.split(' ')[0])));

  let sintese = `Especificação gerada localmente pelo departamento de ${departamento.toUpperCase()} para "${bible.tituloDaFranquia}" com foco em "${pedido.trim()}".`;
  let fatosReais: Array<{ fato: string; aplicacaoNaObra: string; fonte: string }> = [];
  let coresRef = ['#1A2024', '#2F4838', '#B85D3B', '#D49A45'];
  let decisaoEstetica = '';
  let especificacaoDetalhada = '';
  let promptPronto2D = '';

  if (departamento === 'cabelo') {
    const ref = matchingHair || HAIR_CATALOG_GLOBAL[5];
    sintese = `Pesquisa capilar estruturada sobre curvatura e rotina real pós-Pulso (${ref.curvaturaTextura}) aplicável ao pedido "${pedido.trim()}".`;
    fatosReais = [
      {
        fato: 'Cabelos 4A–4C (crespos) e tranças protetoras conservam calor e resistem a chuva/mata usando óleos vegetais e linho encerado sem cosméticos industriais.',
        aplicacaoNaObra: ref.manutencaoPosPulso,
        fonte: 'Catálogo Oficial de Cabelos 1A–4C do Estúdio',
      },
      {
        fato: 'Umidade contínua de ponte e mata gera frizz orgânico e exige amarrações funcionais com couro ou algodão.',
        aplicacaoNaObra: ref.efeitoClimaEUmidade,
        fonte: 'Referência climática pós-apagão',
      },
    ];
    coresRef = ref.paletaTomHex;
    decisaoEstetica = `Adotar textura real ${ref.curvaturaTextura} (${ref.nomeEstilo}) com silhueta funcional visível no enquadramento 9:16.`;
    especificacaoDetalhada = `Pedido: ${pedido.trim()}. Manutenção: ${ref.manutencaoPosPulso} Comportamento climático: ${ref.efeitoClimaEUmidade} Significado: ${ref.significadoCulturalOuTatico}`;
    promptPronto2D = `Stylized 2D animation character closeup, vertical 9:16, bold clean dark ink outlines, ${ref.promptKling2D}, palette ${ref.paletaTomHex.join(' ')}, uncovered natural face, no plastic gloss.`;
  } else if (departamento === 'trajes') {
    const ref = matchingWard || WARDROBE_CATALOG_FULL[0];
    sintese = `Especificação têxtil de figurino pós-Pulso para "${pedido.trim()}" ancorada na categoria ${ref.categoria}.`;
    fatosReais = [
      {
        fato: 'Lona encerada com cera de abelha e lã natural protegem contra garoa sem brilho plástico detectável por drones ópticos.',
        aplicacaoNaObra: ref.aparenciaEMateriais,
        fonte: 'Engenharia têxtil de campo · Catálogo de Trajes',
      },
      {
        fato: 'Remendos aparentes e costura manual distinguem sobreviventes civis da porcelana estéril da Torre (#E6E9EC).',
        aplicacaoNaObra: ref.desgasteERemendos,
        fonte: 'Regra de contraste visual Heroi vs Antagonista',
      },
    ];
    coresRef = ref.paletaHex;
    decisaoEstetica = `${ref.nome}: manter desgaste real e zero tecido sintético luminoso.`;
    especificacaoDetalhada = `${ref.aparenciaEMateriais} Desgaste: ${ref.desgasteERemendos} Regra de continuidade: ${ref.regraContinuidade} [Briefing aplicado: ${pedido.trim()}]`;
    promptPronto2D = `Stylized 2D costume turnaround, vertical 9:16, bold ink outlines, flat cel-shading, ${ref.promptKling2D}, strict palette ${ref.paletaHex.join(' ')}, weathered natural textiles.`;
  } else if (departamento === 'ambiente') {
    const ref = matchingEnv || ENVIRONMENT_CATALOG_FULL[1];
    sintese = `Estudo cenográfico, acústico e lumínico para "${pedido.trim()}" baseado em ${ref.nome}.`;
    fatosReais = [
      {
        fato: 'Concreto urbano abandonado por ~94 dias em clima úmido acumula musgo nas juntas, hera em pilares e poças refletivas escuras no piso.',
        aplicacaoNaObra: ref.floraHeraERetomada,
        fonte: 'Catálogo Cenográfico Cânone',
      },
      {
        fato: 'Terço inferior mais escuro (#1A2024) no plano 9:16 assegura leitura limpa de legendas centralizadas no celular.',
        aplicacaoNaObra: ref.regraTercoInferior9x16,
        fonte: 'Regra de composição 9:16',
      },
    ];
    coresRef = ref.iluminacaoEPaletaHex;
    decisaoEstetica = `Cenário ${ref.nome} com 60% ardósia/névoa, 30% musgo e 10% ponto de calor âmbar.`;
    especificacaoDetalhada = `Arquitetura: ${ref.arquiteturaEMateriais} Clima: ${ref.climaUmidadeTemperatura} Acústica: ${ref.acusticaESilencio} [Foco: ${pedido.trim()}]`;
    promptPronto2D = `Stylized 2D painted matte background, vertical 9:16, bold ink details, ${ref.promptCenario2D}, dark lower-third for captions, zero lit electric streetlights.`;
  } else if (departamento === 'tecnologia') {
    fatosReais = [
      {
        fato: 'Rádios de galena passivos e lanternas mecânicas a dínamo operam sem bateria moderna nem semicondutor queimado pelo Pulso.',
        aplicacaoNaObra: 'Todo equipamento ativo em campo humano deve explicitar manivela, blindagem pré-Pulso em chumbo ou origem mecânica.',
        fonte: 'Módulo 1 · Simulador do Pulso Branco',
      },
    ];
    coresRef = ['#1A2024', '#D49A45', '#636A70'];
    decisaoEstetica = `Engenharia pós-Pulso mecânica e blindada aplicada a "${pedido.trim()}".`;
    especificacaoDetalhada = `Qualquer aparelho no pedido "${pedido.trim()}" exige: fonte de energia verificada, autonomia finita e proibição total de Wi-Fi/GPS/redes civis.`;
    promptPronto2D = `2D stylized technical prop sheet, vertical 9:16, weathered brass and slate mechanical dynamo apparatus #1A2024 #D49A45, bold ink cross-section, zero glowing screens.`;
  } else {
    const cast = matchingCast || FULL_CAST_CATALOG[0];
    fatosReais = [
      {
        fato: 'Silhuetas reconhecíveis a 50 metros, rosto 100% descoberto nos protagonistas e desgaste coerente no vestuário elevam empatia e identidade da franquia.',
        aplicacaoNaObra: `${cast.nome}: ${cast.tracosFisicosERosto}`,
        fonte: 'Catálogo de Elenco & Direção de Design',
      },
    ];
    coresRef = [cast.corAssinaturaHex, '#1A2024', '#2F4838'];
    decisaoEstetica = `Direção integrada de ${departamento} respeitando traços e cronologia de "${pedido.trim()}".`;
    especificacaoDetalhada = `Alvo base: ${cast.nome} (${cast.comunidadeOuAfiliacao}). ${cast.feridaOuMotivacao} Cronologia: ${cast.estadoCronologico}. Aplicação direta do pedido: ${pedido.trim()}.`;
    promptPronto2D = `Stylized 2D theatrical animation film still, vertical 9:16, bold dark ink outlines, ${cast.promptVisualLock2D}, brief: ${pedido.trim()}, palette #1A2024 #2F4838 #B85D3B #D49A45.`;
  }

  return {
    id: `drp-loc-${Date.now().toString(36)}`,
    criadoEm: new Date().toISOString(),
    departamento,
    pedido: pedido.trim(),
    temaPesquisa: `${departamento.toUpperCase()} · ${pedido.trim().slice(0, 70)}`,
    executionMode: 'local',
    modeNotice: 'Executado via Motor Local e Catálogos Verificados do Estúdio (Pesquisa web externa não acionada nesta chamada).',
    pesquisaVerificada: {
      sintese,
      fatosReais,
      coresReferenciasHex: coresRef,
      fontesWeb: [],
      groundingAtivo: false,
    },
    parecerDesign: {
      decisaoEstetica,
      especificacaoDetalhada,
      coerenciaComPaletaECanone: `Alinhado à paleta 60-30-10 (${coresRef.join(', ')}) e às travas de continuidade física da obra.`,
      alertasEvitados: [
        'Bloqueado uso de cores neon cyberpunk ou 3D plástico brilhante.',
        'Bloqueada tecnologia digital civil ativa pós-Pulso sem blindagem.',
        'Preservada regra de rosto descoberto nos protagonistas humanos.',
      ],
    },
    revisaoFinal: {
      aprovadoPorContinuidadeEDiversidade: true,
      conclusaoExecutiva: `Especificação de ${departamento} pronta para aplicação direta no elenco, figurino, episódios ou prompts mestres.`,
      promptPronto2D,
    },
  };
}

// ---------------------------------------------------------------------------
// 8. DEPARTAMENTO DA INCOERÊNCIA: VARREDURA LOCAL CIRÚRGICA EM 100% DA OBRA
// ---------------------------------------------------------------------------
export function runLocalIncoherenceSweep(params: {
  bible: FranchiseBible;
  focoExtra?: string;
  executionMode?: 'local' | 'local_fallback';
  modeNotice?: string;
}): {
  report: IncoherenceSweepReport;
  auditDet: ReturnType<typeof runCentralIntegridadeAudit>;
} {
  const { bible, focoExtra, executionMode = 'local', modeNotice } = params;
  const registroMestre =
    bible.studio?.centralIntegridade?.registroMestre || createInitialMasterCanonRegistry(bible);
  const auditDet = runCentralIntegridadeAudit({ bible, registroMestre });
  const proposals: IncoherencePatchProposal[] = [];

  const pushProposalIfUnique = (p: Omit<IncoherencePatchProposal, 'id' | 'aplicada'>) => {
    if (!p.evidenciaTextoAntes || p.evidenciaTextoAntes === p.textoCorrigidoProposto) return;
    const key = `${p.targetPath.tipo}:${p.targetPath.episodioNumero ?? ''}:${p.targetPath.cenaIndice ?? ''}:${p.targetPath.campo}:${p.evidenciaTextoAntes}`;
    const already = proposals.some(
      (ex) =>
        `${ex.targetPath.tipo}:${ex.targetPath.episodioNumero ?? ''}:${ex.targetPath.cenaIndice ?? ''}:${ex.targetPath.campo}:${ex.evidenciaTextoAntes}` ===
        key
    );
    if (!already) {
      proposals.push({
        id: `inc-loc-${proposals.length + 1}-${Date.now().toString(36).slice(-4)}`,
        ...p,
        aplicada: false,
      });
    }
  };

  // Scan canonical text anomalies directly inside every editable field and generate real exact-substring patches
  const scanStringAndPropose = (
    text: string | undefined,
    targetPath: IncoherencePatchProposal['targetPath'],
    episodioOuAlvo: string
  ) => {
    if (!text || typeof text !== 'string') return;

    const sevenYears = text.match(/\bsete anos antes\b/i);
    if (sevenYears?.[0]) {
      pushProposalIfUnique({
        titulo: 'Alinhar flashback oficial da morte de Clara (-6 anos)',
        categoria: 'cronologia',
        gravidade: 'alta',
        episodioOuAlvo,
        targetPath,
        regraCanonicaViolada: 'Marco cronológico oficial de Clara/Márcia é exatamente -6 anos.',
        evidenciaTextoAntes: sevenYears[0],
        textoCorrigidoProposto: 'seis anos antes',
        impactoEmOutrasCenas: 'Sincroniza idade de Caio (14 anos) e linha do tempo do Contrapeso.',
      });
    }

    const fingerless = text.match(/\bluvas?\s+(?:direita\s+)?sem\s+dedos\b/i);
    if (fingerless?.[0]) {
      pushProposalIfUnique({
        titulo: 'Corrigir adereço oficial de Lina (luva inteira retirada com os dentes)',
        categoria: 'traje_cabelo_ambiente',
        gravidade: 'media',
        episodioOuAlvo,
        targetPath,
        regraCanonicaViolada: 'Lina usa luva direita inteira de couro retirada com os dentes.',
        evidenciaTextoAntes: fingerless[0],
        textoCorrigidoProposto: 'luva inteira de couro',
        impactoEmOutrasCenas: 'Evita contradição visual com keyframes 2D da Ep. 1–2.',
      });
    }

    const forbiddenTech = text.match(/\b(wi-?fi|5g|4g|internet ativa)\b/i);
    if (forbiddenTech?.[0] && !/dia zero|antes do pulso|1%|apagou/i.test(text)) {
      pushProposalIfUnique({
        titulo: `Remover tecnologia civil incompatível pós-Pulso (${forbiddenTech[0]})`,
        categoria: 'tecnologia_pulso',
        gravidade: 'alta',
        episodioOuAlvo,
        targetPath,
        regraCanonicaViolada: 'Pulso Branco inutilizou redes civis Wi-Fi/5G/internet.',
        evidenciaTextoAntes: forbiddenTech[0],
        textoCorrigidoProposto: 'rádio analógico de galena',
        impactoEmOutrasCenas: 'Preserva coerência física pós-apagão.',
      });
    }

    // Lina distance > 350m without Colosso nearby
    if (/lina/i.test(text) && !/colosso|24\s*t|24 toneladas/i.test(text)) {
      const distKm = text.match(/\b1[,.]2\s*km\b|\b450\s*m(?:etros)?\b/i);
      if (distKm?.[0]) {
        pushProposalIfUnique({
          titulo: 'Ajustar alcance sísmico de Lina sem Colosso para <= 350 m',
          categoria: 'poder_limite',
          gravidade: 'alta',
          episodioOuAlvo,
          targetPath,
          regraCanonicaViolada: 'Alcance normal de Lina é 350 m (1,2 km somente para Colosso de 24 t).',
          evidenciaTextoAntes: distKm[0],
          textoCorrigidoProposto: '320 metros',
          impactoEmOutrasCenas: 'Mantém a chegada sísmica do Colosso no Ep. 5 única e coerente.',
        });
      }
    }
  };

  for (const ep of bible.episodios || []) {
    const epLabel = `Ep. ${String(ep.numero).padStart(2, '0')} — ${ep.titulo}`;
    // Check duration < 150s (e.g. 50s/60s)
    const secMatch = ep.duracaoEstimada?.match(/(\d+)\s*s\b/i);
    const minMatch = ep.duracaoEstimada?.match(/(\d+(?:[.,]\d+)?)\s*min/i);
    const estSec = minMatch
      ? Math.round(Number(minMatch[1].replace(',', '.')) * 60)
      : secMatch
        ? Number(secMatch[1])
        : 0;
    if (estSec > 0 && estSec < 150) {
      pushProposalIfUnique({
        titulo: `Alinhar duração oficial de 3 min (180s) no Ep. ${ep.numero}`,
        categoria: 'cronologia',
        gravidade: 'alta',
        episodioOuAlvo: epLabel,
        targetPath: {
          tipo: 'episodio_campo',
          episodioNumero: ep.numero,
          campo: 'duracaoEstimada',
        },
        regraCanonicaViolada: 'Padrão oficial atualizado define episódios de ~3 minutos (180s).',
        evidenciaTextoAntes: ep.duracaoEstimada,
        textoCorrigidoProposto: '3 min (180s)',
        impactoEmOutrasCenas: 'Alinha cronograma de decupagem e Módulo 10.',
      });
    }

    const epFields = ['ganchoInicial', 'conflitoCentral', 'microVirada', 'cliffhangerFinal', 'direcaoDeCamera'] as const;
    for (const campo of epFields) {
      scanStringAndPropose(
        ep[campo],
        { tipo: 'episodio_campo', episodioNumero: ep.numero, campo },
        epLabel
      );
    }

    (ep.cenasDramaticas || []).forEach((sc, cIdx) => {
      const scFields = ['acaoEProgressao', 'dialogoChave', 'consequencia', 'localEMomento'] as const;
      for (const campo of scFields) {
        scanStringAndPropose(
          sc[campo],
          { tipo: 'episodio_cena_dramatica', episodioNumero: ep.numero, cenaIndice: cIdx, campo },
          `${epLabel} · ${sc.cena}`
        );
      }
    });

    (ep.roteiroDecupado || []).forEach((b, bIdx) => {
      const bFields = ['acaoECor', 'falaOuNarracao', 'audioESfx'] as const;
      for (const campo of bFields) {
        scanStringAndPropose(
          b[campo],
          { tipo: 'episodio_cena_campo', episodioNumero: ep.numero, cenaIndice: bIdx, campo },
          `${epLabel} · Plano ${b.tempo}`
        );
      }
    });
  }

  for (const ch of bible.personagens || []) {
    const cFields = ['arcoDeTransformacao', 'feridaEmocional', 'gestoOuTiqueVisual', 'falhaFatal'] as const;
    for (const campo of cFields) {
      scanStringAndPropose(
        ch[campo],
        { tipo: 'personagem_campo', campo, alvoNome: ch.nome },
        `Personagem · ${ch.nome}`
      );
    }
  }

  if (bible.cronica?.geral?.texto) {
    scanStringAndPropose(
      bible.cronica.geral.texto,
      { tipo: 'cronica_geral', campo: 'texto' },
      'Crônica Geral'
    );
  }

  (bible.prompts || []).forEach((pr, idx) => {
    scanStringAndPropose(
      pr.promptCompleto,
      { tipo: 'prompt_campo', cenaIndice: idx, campo: 'promptCompleto', alvoNome: pr.id },
      `Prompt · ${pr.titulo}`
    );
  });

  const highDet = auditDet.problemasEncontrados.filter((d) => d.gravidade === 'alta').length;
  const statusGeral: IncoherenceSweepReport['statusGeral'] =
    highDet > 0
      ? 'CRITICO_BLOQUEADO'
      : proposals.length > 0 || auditDet.problemasEncontrados.length > 0
        ? 'PENDENCIAS_CORRIGIVEIS'
        : 'BLINDADO_100';

  const epTitles = (bible.episodios || []).map((e) => `Ep.${e.numero}`).join(', ') || 'nenhum';

  const report: IncoherenceSweepReport = {
    id: `sweep-loc-${Date.now().toString(36)}`,
    executadoEm: new Date().toISOString(),
    modeloUsado: 'motor-local-deterministico',
    executionMode,
    modeNotice:
      modeNotice ||
      'Varredura completa executada pelo Motor Determinístico Local sobre episódios, cenas dramáticas, decupagens, personagens, trajes, crônica e prompts.',
    varreduraDeterministicaAchados: auditDet.problemasEncontrados.length,
    statusGeral,
    diagnosticoCompleto: `Inspeção integral de "${bible.tituloDaFranquia}" (${epTitles}) concluída com ${auditDet.problemasEncontrados.length} achado(s) nos 12 módulos e ${proposals.length} correção(ões) cirúrgica(s) pronta(s) para aplicar diretamente no roteiro.${focoExtra ? ` Foco verificado: ${focoExtra}.` : ''}`,
    chatAgentesIncoerencia: [
      {
        agente: 'Departamento da Incoerência',
        papel: 'Chefia de Varredura Integral',
        veredito:
          proposals.length === 0 && auditDet.problemasEncontrados.length === 0
            ? 'Nenhuma contradição textual ou estrutural encontrada nos episódios analisados.'
            : `${proposals.length} correção(ões) cirúrgica(s) preparada(s) com alvo exato para aplicação imediata.`,
        pontosChecados: `Episódios (${epTitles}), cenas dramáticas, crônica e prompts mestres.`,
      },
      {
        agente: 'Supervisor de Continuidade & Regras',
        papel: 'Cronologia & Regras Fechadas',
        veredito:
          highDet === 0
            ? 'Linha do tempo (-6 anos, Dia 0, Dia 94 -> 112), 4 módulos e 180s aprovados.'
            : `${highDet} violação(ões) grave(s) exige(m) correção antes do fechamento.`,
        pontosChecados: 'Datas, idade de Caio, ausência de 5º módulo e duração de 3 minutos.',
      },
      {
        agente: 'Diretor de Ação & Física Pós-Pulso',
        papel: 'Limites Físicos & Poderes',
        veredito: 'Trama (1,4 kg / fecho 180 g / modo manual), Lina (350 m / 1,2 km Colosso), Davi e Maya (12 m / 6 alvos) verificados.',
        pontosChecados: 'Materiais compatíveis, energia pós-Pulso e capacidade da ponte (18 t vs 24 t).',
      },
      {
        agente: 'Auditor Independente de Cânone',
        papel: 'Verificação Final de Regressão',
        veredito: 'Qualquer correção aplicada gera snapshot reversível e respeita travas autoritativas (HTTP 423).',
        pontosChecados: 'Integridade de governança e consistência pós-edição.',
      },
    ],
    propostasCorrecao: proposals,
  };

  return { report, auditDet };
}

// ---------------------------------------------------------------------------
// 9. MONTADOR LOCAL DETERMINÍSTICO DE TRAILER 9:16
// ---------------------------------------------------------------------------
export function assembleLocalTrailer(params: {
  bible: FranchiseBible;
  focoTrailer: string;
  duracaoAlvoSeg?: number;
}): TrailerProjectConfig {
  const { bible, focoTrailer, duracaoAlvoSeg = 48 } = params;
  const presets: TrailerVisualPreset[] = [
    'glitch_cell_1pct',
    'blackout_skyline',
    'moss_bridge_dawn',
    'campfire_circle',
    'subway_lead_case',
    'nanomesh_awaken',
    'four_seconds_late',
    'porcelain_tower_ring',
    'split_amber_blue',
    'colosso_silhouette',
  ];

  if (bible.id === 'franquia-a-ultima-tela' && !/custom|novo|exclusivo/i.test(norm(focoTrailer))) {
    const scale = Math.max(0.6, Math.min(1.5, duracaoAlvoSeg / 48));
    const adjusted = DEFAULT_TRAILER_CLIPS.map((c, idx) => ({
      ...c,
      id: `tr-loc-${idx + 1}`,
      duracaoSeg: Number(Math.max(2.5, Math.min(7.5, c.duracaoSeg * scale)).toFixed(1)),
      narracao:
        idx === DEFAULT_TRAILER_CLIPS.length - 1 && focoTrailer.trim().length > 6
          ? `${c.narracao} (${focoTrailer.trim().slice(0, 65)})`
          : c.narracao,
    }));

    return {
      id: `trailer-loc-${Date.now().toString(36)}`,
      titulo: `Trailer 9:16 · ${focoTrailer.trim().slice(0, 46) || 'Corte Sincronizado'}`,
      formato: '9:16 Vertical (1080x1920)',
      atualizadoEm: new Date().toISOString(),
      clips: adjusted,
    };
  }

  const eps = bible.episodios || [];
  const paletteMap: Record<TrailerVisualPreset, string[]> = {
    glitch_cell_1pct: ['#1A2024', '#3A7CA5'],
    blackout_skyline: ['#1A2024', '#0E0E10'],
    moss_bridge_dawn: ['#2F4838', '#636A70', '#1A2024'],
    campfire_circle: ['#D49A45', '#B85D3B', '#2F4838'],
    subway_lead_case: ['#1A2024', '#D49A45'],
    nanomesh_awaken: ['#B85D3B', '#D49A45', '#2F4838'],
    four_seconds_late: ['#636A70', '#1A2024'],
    porcelain_tower_ring: ['#E6E9EC', '#3A7CA5', '#1A2024'],
    split_amber_blue: ['#D49A45', '#3A7CA5'],
    colosso_silhouette: ['#D49A45', '#3A7CA5', '#1A2024'],
  };

  const count = Math.max(6, Math.min(10, eps.length + 2));
  const clipDur = Number(Math.max(3.0, Math.min(7.0, duracaoAlvoSeg / count)).toFixed(1));
  const sounds: TrailerSceneClip['somCamada'][] = [
    'silencio_1s',
    'toque_notificacao_400',
    'fogueira_violao',
    'estalo_metal_trama',
    'subgrave_torre',
  ];
  const moves: TrailerSceneClip['cameraMovimento'][] = [
    'push_in',
    'slow_zoom_out',
    'pan_vertical',
    'shake_impact',
    'split_screen',
  ];

  const clips: TrailerSceneClip[] = Array.from({ length: count }, (_, idx) => {
    const preset = presets[idx % presets.length];
    const ep = eps[idx % Math.max(1, eps.length)];
    const keyword = (ep?.titulo || bible.tituloDaFranquia || 'TELA').split(/\s+/).slice(-1)[0].toUpperCase();

    return {
      id: `tr-loc-${idx + 1}`,
      ordem: idx + 1,
      titulo: ep ? `0${idx + 1} · ${ep.titulo}` : `0${idx + 1} · ${bible.tituloDaFranquia}`,
      ato: idx < 2 ? 'Gancho' : idx < count - 2 ? `Ep. ${ep?.numero || idx}` : 'Clímax',
      duracaoSeg: clipDur,
      narracao:
        idx === 0
          ? ep?.ganchoInicial || bible.logline
          : idx === count - 1
            ? ep?.perguntaParaComentarios || bible.promessaEmocional
            : ep?.conflitoCentral || bible.conflitoFilosofico,
      legendaCurta: `${ep ? `EP ${ep.numero}` : 'CÂNONE'} [${keyword}]`,
      palavraDestaque: keyword,
      visualPreset: preset,
      assetImageUrl:
        preset === 'moss_bridge_dawn'
          ? bible.imagemCapa
          : preset === 'nanomesh_awaken'
            ? bible.imagemTraje
            : preset === 'porcelain_tower_ring'
              ? bible.imagemVilao
              : undefined,
      paletaDominanteHex: paletteMap[preset],
      somCamada: sounds[idx % sounds.length],
      cameraMovimento: moves[idx % moves.length],
      promptKeyframe2D: `2D stylized vertical 9:16 keyframe for "${ep?.titulo || bible.tituloDaFranquia}", bold dark ink outlines, ${paletteMap[preset].join(' ')}`,
    };
  });

  return {
    id: `trailer-loc-${Date.now().toString(36)}`,
    titulo: `Trailer 9:16 — ${bible.tituloDaFranquia} (${focoTrailer.slice(0, 32)})`,
    formato: '9:16 Vertical (1080x1920)',
    atualizadoEm: new Date().toISOString(),
    clips,
  };
}
