import type { FranchiseBible } from '../types';
import { ULTIMA_TELA_CHRONICLE } from './ultimaTelaChronicle';
import { ULTIMA_TELA_CANON_BLOCO_1 } from './ultimaTelaCanon';
import { ULTIMA_TELA_CANON_BLOCO_2 } from './ultimaTelaDossier';
import { EP1_KLING_STORYBOARD, toEpisodeScriptBeats } from './ep1KlingStoryboard';

export const ULTIMA_TELA_WORLD_IMAGE = '/src/assets/images/ultima_tela_world_1797879364993.jpg';
export const ULTIMA_TELA_SUIT_IMAGE = '/src/assets/images/ultima_tela_suit_1797879365764.jpg';
export const ULTIMA_TELA_VILLAIN_IMAGE = '/src/assets/images/ultima_tela_villain_armor_1797879364781.jpg';

export const ULTIMA_TELA_BIBLE: FranchiseBible = {
  id: 'franquia-a-ultima-tela',
  criadoEm: '2026-12-21T10:56:00.000Z',
  atualizadoEm: '2026-12-21T10:56:00.000Z',
  sementeOriginal:
    'As pessoas estão viciadas em celular, padrões estéticos e ganhar dinheiro. Um dia aleatório toda tecnologia some. O mundo volta à caça, frio, vento, amor e curiosidade. O protagonista e 4 amigos acham um artefato: ele recebe nanotecnologia e 3 amigos recebem poderes exclusivos. O motivo do apagão é um homem-deus que só controla tecnologia — e quem ainda quer o celular vai para o lado dele com armaduras gigantes.',
  tom: 'fantasia-epica',
  focoComercial: 'colecionaveis',
  ritmoTikTok: 'gancho-cliffhanger',
  tituloDaFranquia: 'A Última Tela',
  subtitulo: 'Quando o mundo apagou os espelhos, quem você escolheu abraçar no frio?',
  logline:
    'No Dia 94 após o Pulso Branco arrancar telas, redes e dinheiro da Terra, cinco jovens descobrem o protótipo blindado que desperta nanotecnologia orgânica em Caio (20 anos) e três dons de resgate em seus amigos — deixando Téo, o técnico indispensável do grupo, sem nenhum módulo — enquanto Henrique Lacerda (o Sem-Rosto) recruta todos que ainda preferem a anestesia confortável de uma tela à dor real de viver.',
  promessaEmocional:
    'A nostalgia aguda de voltar a olhar nos olhos de quem está ao lado na fogueira, misturada à tensão trágica de ver amigos e desconhecidos vendendo a própria alma só para não sentir frio, feiura ou solidão.',
  conflitoFilosofico:
    'Dor real que ensina a amar versus conforto artificial que apaga quem você é.',
  publicoAlvo:
    'Jovens e adultos de 15 a 34 anos cansados da exaustão digital, apaixonados por sagas de amizade profunda, trajes táticos artesanais, batalhas contra mechas gigantes e narrativas seriadas de alto impacto emocional no TikTok.',
  comparativosDeMercado:
    'Irmandade e escala de territórios de Senhor dos Anéis + dinamismo de dons únicos de Harry Potter + contraste cromático e evolução de armadura de Homem de Ferro e Capitão América.',
  diferencialAntiGenerico:
    'O vilão não escraviza as pessoas à força — ele abre a porta e oferece o celular de volta, zero insegurança e uma armadura perfeita. A maior batalha não acontece só com golpes, acontece na tentação de quem ainda tem medo de ser humano.',
  imagemCapa: ULTIMA_TELA_WORLD_IMAGE,
  imagemTraje: ULTIMA_TELA_SUIT_IMAGE,
  imagemVilao: ULTIMA_TELA_VILLAIN_IMAGE,
  cronica: ULTIMA_TELA_CHRONICLE,
  canonBloco1: ULTIMA_TELA_CANON_BLOCO_1,
  canonBloco2: ULTIMA_TELA_CANON_BLOCO_2,
  pontosCegosPreenchidos: [
    {
      dimensao: 'O papel do 4º amigo sem módulo do Núcleo',
      voceDisse: 'Grupo de 5 (protagonista + 4 amigos), mas só 4 recebem dons',
      canonCompletou:
        'Téo Amaral é o técnico de manutenção e topógrafo que sustenta o grupo nos primeiros três meses. O protocolo do Contrapeso nunca previu um 5º módulo para a logística — e, mesmo assim, Téo ficou 4 segundos atrás puxando Lina de um trilho solto. Essa ferida dupla ("não fui previsto e cheguei tarde por lealdade") vira o motor emocional mais forte da série.',
      porQueImporta: 'Transforma um detalhe do seu texto em um motor de lágrimas, debate e viralização nos comentários.',
    },
    {
      dimensao: 'Regras e custos dos 3 poderes únicos',
      voceDisse: 'Pediu "3 poderes exclusivos, não genéricos e muito úteis"',
      canonCompletou:
        'Escuta Sísmica de Solo (zumbido agudo e perda temporária da audição), Fusão Estrutural de Matéria Fria (queda térmica severa nas mãos) e Miragem de Memória Real (visão turva em túnel e enxaqueca frontal).',
      porQueImporta: 'Elimina poderes clichês (fogo/gelo/velocidade) e torna cada vitória tática e dramática.',
    },
    {
      dimensao: 'Limite real da nanotecnologia de Caio',
      voceDisse: 'Protagonista recebe nanotecnologia',
      canonCompletou:
        'A Trama (1,4 kg de cobre-grafite nos antebraços e ombros) obedece à conservação de massa e ao protocolo médico do Projeto Contrapeso: medo gera +10% de rigidez, mentira causa atraso de 0,2s e só o pânico agudo retrai as placas por 3 segundos.',
      porQueImporta: 'Impede um protagonista invencível sem bloquear emoções humanas normais de batalha.',
    },
    {
      dimensao: 'Limite real do Sem-Rosto',
      voceDisse: 'Influência dele é apenas em tecnologia',
      canonCompletou:
        'Ele controla circuitos, drones, Polidos e Colossos — NÃO hackeia madeira, lã, pedra ou armas mecânicas. Seus sensores ainda veem calor e movimento, mas seu algoritmo falha ao prever escolhas humanas irracionais de sacrifício.',
      porQueImporta: 'Cria uma guerra assimétrica inteligente sem depender de "invisibilidade mágica".',
    },
    {
      dimensao: 'Por que pessoas reais se aliam à Torre',
      voceDisse: 'Quem quer continuar viciado no celular vai para o lado dele',
      canonCompletou:
        'Existem três escalões claros: o Culto da Tela (civis recrutados), os Polidos (infantaria em exoesqueletos brancos com visor azul — divididos entre os que desejam anestesia e os que desertam) e os Pilotos de Colosso (elite dentro de mechas de 9 m).',
      porQueImporta: 'Torna o vilão assustadoramente real e faz o público comentar: "eu conheço gente que iria pro lado dele".',
    },
    {
      dimensao: 'Guerra de cores & silhuetas vendáveis',
      voceDisse: 'Novos trajes e bases marcantes',
      canonCompletou:
        'Humanidade = Verde-Musgo #2F4838 + Terracota #B85D3B + Cobre #D49A45 (texturas ásperas, costuras e suor). Culto da Tela = Porcelana #E6E9EC + Azul-Vidro #3A7CA5 (liso, frio, sem rosto).',
      porQueImporta: 'Reconhecível em 0,3 segundos no feed do TikTok e perfeito para streetwear, jaquetas e action figures.',
    },
    {
      dimensao: 'Estratégia de retenção 9:16 em 3 minutos',
      voceDisse: 'Estrutura para série vertical viral',
      canonCompletou:
        '6 episódios de ~3 minutos (180s) em 5 cenas dramáticas sem enchimento artificial: gancho 0–2s, escalada cotidiana e tática, custo fisiológico real, micro-virada e dilema humano impossível no fechamento.',
      porQueImporta: 'Permite respiração psicológica real (especialmente a erosão gradual de Téo) mantendo retenção alta no formato 9:16.',
    },
    {
      dimensao: 'Identidade sonora contrastante',
      voceDisse: 'Não mencionado',
      canonCompletou:
        'Do lado humano: vento real, estalo de lenha, respiração ofegante e violão de aço cru. Do lado do vilão: silêncio de estúdio + subgrave eletrônico frio + toque de notificação distorcido.',
      porQueImporta: 'Um simples som de notificação voltando em um mundo silencioso dá arrepio imediato na audiência.',
    },
  ],
  mundo: {
    nomeDoMundo: 'A Terra Sem Sinal (Territórios do Silêncio)',
    regraFundamental:
      'O "Pulso Branco" queimou semicondutores civis não blindados no mundo inteiro em menos de 40 segundos. Toda eletrônica ativa restante vem da Torre de Porcelana (Torre-Semente revestida em cerâmica branca) ou do Núcleo de Âmbar-Ferro (blindado deliberadamente em chumbo por Henrique antes do disparo).',
    custoDoPoder:
      'Cada dom do Núcleo tem limite quantitativo e custo fisiológico real (rigidez/protocolo de 3s no pânico, perda auditiva temporária, queda térmica severa nas mãos ou visão turva). Já os recrutados do Culto da Tela trocam autonomia por conforto e abrigo.',
    limiteInquebravel:
      'O Sem-Rosto NÃO controla nem hackeia madeira, lã, pedra ou armas mecânicas — porém seus sensores ópticos e térmicos ainda detectam calor, fumaça e movimento em campo aberto. Ele não usa hipnose mágica nem implanta memórias: transmite áudios/vídeos gravados e promessas verbais via aparelhos reativados.',
    historiaOculta:
      'Henrique Lacerda ("O Sem-Rosto" para os sobreviventes; "Homem-Deus" para o Culto da Tela) iniciou o Projeto Contrapeso 8 anos antes do Dia Zero. Dois anos depois (-6 anos), a morte da filha Clara num colapso de rede hospitalar — mesma noite em que Márcia (mãe de Caio) trabalhava no plantão — reorientou o projeto para resgate sem rede elétrica. Cancelado em -5 anos e blindado em chumbo sob o metrô em -2 anos, o protótipo foi selado quando Henrique sequestrou a Torre-Semente e acoplou a própria consciência enfraquecida aos servidores centrais para disparar o Pulso Branco — sabendo das mortes indiretas que viriam.',
    artefatoCentral:
      'O Núcleo de Âmbar-Ferro (Projeto Contrapeso): 4 módulos biométricos independentes feitos em liga ferro-cobre com resina âmbar isolante, selados em caixa de chumbo sob o metrô (-2 anos). Calibram-se por proximidade imediata ao abrir a caixa e esgotam os 4 receptáculos do protocolo — deixando Téo de fora 4 segundos depois.',
    tabuSocial:
      'Na Base da Ponte, a Ronda das Lanternas checa os portões e recolhe celulares apagados para derretimento — guardar um aparelho virou tabu por risco de contato com a Torre. Téo só conseguiu esconder seu celular trincado no forro duplo de lã do casaco técnico porque sua mochila de ferramentas não era revistada por confiança conquistada. Esse aparelho vira "a última tela" mantida acesa pela Torre.',
    arcoTresTemporadas: [
      'Temporada 1 (A Fogueira e a Torre · Dias 94–112): Descoberta do Núcleo no Dia 94, construção da Base da Ponte na antiga Ponte Velha, erosão gradual de Téo, chegada de 1 Colosso (9 m / 24 t) + 6 Polidos e revelação da ligação passada entre Caio e Henrique.',
      'Temporada 2 (Fronteiras do Frio): Alianças difíceis entre Base da Ponte, Casa das Lanternas Abertas, Lavradores do Sul, Escaladores de Vidro e Errantes de Pedra. Desertores como Beatriz e Sérgio quebram o mito do bem vs mal simples; Lina e Davi pagam preços permanentes.',
      'Temporada 3 (O Último Desligar): A invasão à câmara central da Torre-Semente exige uma escolha filosófica e pessoal: desligar definitivamente tanto a frequência de Henrique quanto os 4 módulos do Contrapeso. Téo desliga a última tela e Caio abandona a Trama para encerrar o ciclo de dependência.',
    ],
    faccoes: [
      {
        nome: 'Os Despertos da Ponte',
        filosofia: 'O mundo é duro, mas pela primeira vez estamos acordados dentro da própria pele.',
        simboloVisual: 'Círculo aberto de cobre com uma chama desenhada em ocre terracota.',
        tensaoComHeroi: 'Nome adotado a partir do Ep. 4 pela comunidade erguida na Base da Ponte (construída na antiga Ponte Velha no Ep. 3). Depositam esperança demais em Caio, tratando um jovem assustado como salvador antes da hora.',
      },
      {
        nome: 'O Culto da Tela (Polidos & Pilotos)',
        filosofia: 'Por que sangrar no frio quando abrigo quente, anestesia e um visor perfeito estão a um sim?',
        simboloVisual: 'Retângulo vertical limpo em porcelana branca com fenda azul-vidro no centro.',
        tensaoComHeroi: 'Três escalões distintos: Culto da Tela (civis recrutados), Polidos (infantaria em exoesqueletos brancos — divididos entre os que se apegam à anestesia e os que desertam para a Casa das Lanternas Abertas) e Pilotos de Colosso (elite dentro de mechas de 9 m).',
      },
      {
        nome: 'Os Errantes de Pedra',
        filosofia: 'Recusam qualquer tecnologia elétrica, digital ou implante — mas dominam madeira, arcos, forja mecânica e sobrevivência de mata.',
        simboloVisual: 'Três linhas paralelas entalhadas em madeira queimada.',
        tensaoComHeroi: 'Sabem sobreviver melhor que ninguém na selva urbana e exigem prova física de que Caio não carrega um rastro da Torre — no Ep. 4, ele precisa retirar o próprio fecho de bronze-obsidiana e pousá-lo no chão.',
      },
    ],
  },
  personagens: [
    {
      nome: 'Caio Nogueira',
      arquetipo: 'O Desperto Relutante',
      papel: 'Protagonista · Nanotecnologia Viva (A Trama)',
      feridaEmocional:
        'Carrega a culpa silenciosa de ter esperado no corredor frio do hospital, preso ao celular aos 14 anos, enquanto sua mãe Márcia dobrava turnos na noite em que Clara morreu — antes mesmo do apagão.',
      desejoConsciente:
        'Proteger seus quatro amigos e provar que finalmente consegue ficar presente em um lugar difícil sem fugir.',
      necessidadeInconsciente:
        'Entender que a nanotecnologia não é o que o torna valioso — e sim a coragem de ficar ferido por quem ama.',
      falhaFatal:
        'Tenta resolver sozinho a dor dos outros, escondendo quando o pânico agudo dispara o protocolo de retração de 3 segundos da Trama.',
      arcoDeTransformacao:
        'De um jovem que fugia da realidade em telas para o líder que aprende a lutar de olhos abertos e rosto descoberto.',
      gestoOuTiqueVisual:
        'Toca o fecho circular de bronze e obsidiana (~180 g) no peito — que atua apenas como gatilho biométrico — e respira fundo para acionar os 1,4 kg de liga cobre-grafite nos antebraços e ombros.',
      quimicaComElenco:
        'Irmão de alma de Téo (sente culpa silenciosa por ter recebido o módulo no lugar dele); depende da escuta de Lina e da calma de Davi.',
      corAssinaturaHex: '#B85D3B',
      corAssinaturaNome: 'Terracota Viva',
    },
    {
      nome: 'Lina Duarte',
      arquetipo: 'A Sentinela da Terra',
      papel: 'Amiga 1 · Ressonância de Solo (Escuta Sísmica)',
      feridaEmocional:
        'Sempre foi ignorada nas rodas antigas por ser tímida e "invisível" nas fotos; no mundo novo, é a primeira pessoa que todos procuram antes de dormir.',
      desejoConsciente:
        'Nunca mais deixar alguém do grupo ser pego de surpresa enquanto descansa.',
      necessidadeInconsciente:
        'Aprender a pedir ajuda quando o zumbido agudo e a fadiga auditiva chegam no limite.',
      falhaFatal:
        'Fica tempo demais com as mãos na terra ouvindo o perigo, acumulando crises de surdez temporária (30 min a 4 h) sem avisar.',
      arcoDeTransformacao:
        'De observadora calada para a estrategista que guia as travessias noturnas contra os Colossos de porcelana densa.',
      gestoOuTiqueVisual:
        'Ajoelha-se, tira a luva direita com os dentes e pressiona a palma nua no chão úmido antes de falar.',
      quimicaComElenco:
        'É a bússola emocional do grupo; percebe as mentiras de Téo só pela aceleração do pulso dele no piso de madeira.',
      corAssinaturaHex: '#2F4838',
      corAssinaturaNome: 'Verde-Musgo',
    },
    {
      nome: 'Davi Peixoto',
      arquetipo: 'O Construtor do Fim',
      papel: 'Amigo 2 · Fusão Estrutural de Matéria Fria',
      feridaEmocional:
        'Antes do apagão era viciado em dinheiro rápido e apostas digitais; sentia vergonha profunda por nunca ter construído nada real com as próprias mãos.',
      desejoConsciente:
        'Erguer bases inexpugnáveis e armas capazes de derrubar qualquer Colosso — mesmo sabendo que sua fusão não funciona na cerâmica inerte da Torre.',
      necessidadeInconsciente:
        'Perceber que o que ele reconstrói nos amigos importa mais do que qualquer muralha de concreto.',
      falhaFatal:
        'Excesso de teimosia: prefere deixar as próprias mãos dormentes pelo frio extremo a aceitar recuar em uma missão.',
      arcoDeTransformacao:
        'Transforma culpa por quem foi no mundo antigo em devoção prática para proteger cada casa da comunidade.',
      gestoOuTiqueVisual:
        'Esfrega rapidamente os nós dos dedos vermelhos de frio depois de travar qualquer ponte ou lâmina improvisada.',
      quimicaComElenco:
        'Vive provocando Maya com humor seco para aliviar o medo das expedições; é o primeiro a defender Caio diante dos Errantes.',
      corAssinaturaHex: '#D49A45',
      corAssinaturaNome: 'Cobre Âmbar',
    },
    {
      nome: 'Maya Telles',
      arquetipo: 'A Guardiã de Lembranças',
      papel: 'Amiga 3 · Miragem de Memória Real',
      feridaEmocional:
        'Era obcecada por filtros e validação estética; passou anos tentando apagar o próprio rosto real até o apagão devolvê-lo de repente.',
      desejoConsciente:
        'Usar suas projeções olfativas e auditivas de memórias reais (até 12 m e 6 pessoas) para alcançar pessoas seduzidas pelos áudios e telas da Torre.',
      necessidadeInconsciente:
        'Se perdoar e parar de usar lembranças antigas para evitar viver o amor que já existe na sua frente.',
      falhaFatal:
        'Empurra a própria visão até a enxaqueca frontal e visão em túnel tentando recriar para os outros a paz que ainda nega a si mesma.',
      arcoDeTransformacao:
        'Torna-se o terror psicológico da Torre: a única capaz de fazer um soldado Polido lembrar da voz real da própria mãe dentro do capacete.',
      gestoOuTiqueVisual:
        'Sempre segura uma mecha do cabelo ou aperta as pálpebras ao invocar o eco de uma memória real ancorada em toque.',
      quimicaComElenco:
        'Cria uma conexão terna com Téo — é a única que olha para ele sem pena, até perceber a sombra que está crescendo nele.',
      corAssinaturaHex: '#8C6A4A',
      corAssinaturaNome: 'Bronze Envelhecido',
    },
    {
      nome: 'Téo Amaral',
      arquetipo: 'O Humano no Limiar',
      papel: 'Amigo 4 · Técnico & Topógrafo (Sem Módulo do Núcleo)',
      feridaEmocional:
        'Sua ferida não é falta de capacidade nem simplesmente chegar 4 segundos tarde: é ter sido útil o tempo todo — mantendo o grupo vivo nos primeiros três meses com manutenção, mapas e rádio de galena — e ainda assim ficar de fora quando o Núcleo escolheu quem ganharia voz.',
      desejoConsciente:
        'Ter seu trabalho técnico reconhecido de igual para igual pelos amigos e nunca mais ser tratado como quem só fica atrás da muralha.',
      necessidadeInconsciente:
        'Aceitar que sua inteligência prática, leitura de mapas e coragem já são o alicerce da Base da Ponte antes de qualquer armadura.',
      falhaFatal:
        'Orgulho silencioso: guarda mágoa e inveja por semanas em vez de dizer em voz alta o que sente.',
      arcoDeTransformacao:
        'Passa de peça indispensável que se sente invisível para o único membro cuja decisão moral decide o destino da Ponte e da Torre.',
      gestoOuTiqueVisual:
        'Guarda secretamente no forro duplo de lã do casaco técnico um celular trincado — a "última tela" que escapou da Ronda das Lanternas.',
      quimicaComElenco:
        'Ama profundamente o grupo, mas cada aplauso da comunidade só aos dons do Núcleo abre mais um milímetro da rachadura entre eles.',
      corAssinaturaHex: '#636A70',
      corAssinaturaNome: 'Cinza-Tela Morta',
    },
    {
      nome: 'O Sem-Rosto (Henrique Lacerda)',
      arquetipo: 'O Arquiteto da Anestesia',
      papel: 'Antagonista Central · "Homem-Deus" para o Culto da Tela',
      feridaEmocional:
        'Engenheiro de 48 anos que perdeu a filha Clara numa queda de energia hospitalar; não suportou ver a indiferença das telas diante da dor real.',
      desejoConsciente:
        'Substituir a fragilidade biológica por um domínio controlado e silencioso, mesmo sabendo das mortes indiretas que o Pulso Branco causou.',
      necessidadeInconsciente:
        'Provar para si mesmo que amar sem garantias nunca valeu a pena — enquanto sua consciência acoplada aos servidores perde lentamente memórias autobiográficas.',
      falhaFatal:
        'Seu corpo imóvel depende da câmara central e seus algoritmos são incapazes de prever sacrifícios irracionais sem lógica matemática.',
      arcoDeTransformacao:
        'Não grita nem perde a compostura — sua derrota começa no instante em que um de seus Polidos decide tirar o capacete por livre vontade.',
      gestoOuTiqueVisual:
        'Nunca mostra o rosto humano: fala através de alto-falantes e visores azul-vidro enviando áudios/vídeos gravados e promessas verbais externas (nunca implanta memórias).',
      quimicaComElenco:
        'Conhece a culpa de Caio desde a noite do hospital onde Márcia trabalhava ("eu vi você escolher a tela naquele corredor") e trata Téo com o respeito silencioso que gostaria de ter recebido antes de Clara morrer.',
      corAssinaturaHex: '#3A7CA5',
      corAssinaturaNome: 'Azul-Vidro Frio',
    },
  ],
  trajes: {
    silhuetaCinquentaMetros:
      'Parka encerada verde-musgo com painéis torácicos em lã terracota, 1,4 kg de nanomalha hexagonal cobre-grafite (A Trama) guardados nos forros dos antebraços e ombros e uma faixa diagonal de couro sustentando o fecho circular de bronze e obsidiana (~180 g, apenas gatilho biométrico). Do lado inimigo: exoesqueletos Polidos em porcelana composta inerte/densa e Colossos pilotados de 9 m.',
    emblemaIconico:
      'Fecho circular de bronze envelhecido com núcleo de obsidiana (~180 g, peso à parte dos 1,4 kg da nanomalha; conjunto total ~1,58 kg) no centro do peito — gatilho biométrico e controlador de resposta (NÃO armazena a massa da malha). Se racha, a Trama entra em modo manual degradado: mantém o último comando estrutural gravado nos antebraços/ombros, exige contato direto do pulso para alternar postura e perde velocidade fina e leitura térmica.',
    paletaDeMateriais:
      'Lona pesada encerada à prova de chuva, lã terracota áspera, couro cru marcado pelo uso, 1,4 kg de nanomalha hexagonal de grafite e cobre escovado — contrastando com a cerâmica composta de porcelana branca da Torre (não condutiva contra Davi e densa o bastante para propagar vibrações para Lina).',
    assinaturaDeCorDoTraje:
      'Parado à distância: sobrevivência terrosa, calorosa e humana. No ataque: a nanomalha hexagonal cobre os punhos e a gola com ondas sutis de cobre-âmbar (#D49A45) — sem nenhum raio neon genérico.',
    evolucaoDeTraje: [
      {
        estagio: 'Casaco I · Oficina',
        momentoDaHistoria: 'Episódios 1 e 2 — O encontro com o Núcleo',
        descricaoVisual:
          'Jaqueta verde-musgo desgastada e painel de lã terracota costurado à mão, com micro-placas básicas de cobre-grafite (A Trama) emergindo dos punhos e ombros.',
        materiaisETexturas: 'Lona encerada úmida, lã felpada e filetes finos de nanomalha de cobre.',
      },
      {
        estagio: 'Casaco II · Ponte',
        momentoDaHistoria: 'Episódios 3 a 5 — Identidade de liderança',
        descricaoVisual:
          'Ombros articulados completos em colmeia hexagonal de cobre e grafite, alça de couro reforçada com o fecho-gatilho de bronze-obsidiana (~180 g) e forro térmico de lã para o inverno.',
        materiaisETexturas: 'Lona blindada resinada, lã terracota profunda, placas hexagonais foscas e costura aparente.',
      },
      {
        estagio: 'Casaco III · Égide',
        momentoDaHistoria: 'Episódio 6 — Clímax contra o primeiro Colosso (9 m)',
        descricaoVisual:
          'Mantendo exatamente os mesmos 1,4 kg de massa, o traje realoca as placas traseiras dos ombros e da parte superior das costas para formar um escudo frontal articulado no tórax e antebraços — deixando as costas visivelmente expostas como sacrifício tático e o rosto descoberto.',
        materiaisETexturas: 'Trama híbrida cobre-grafite concentrada na frente, couro curado no fogo e costas apenas em lona.',
      },
    ],
    produtosVendaveis: [
      {
        produto: 'Parka Urbana "Desperto 01"',
        categoria: 'Moda & Streetwear',
        detalheDesejavel:
          'Jaqueta utilitária real em lona verde-musgo e bolsos terracota com zíper diagonal em cobre fosco e acabamento hexagonal sutil nos ombros.',
        publicoComprador: 'Jovens e adultos que querem estilo outdoor marcante sem parecer fantasia infantil.',
      },
      {
        produto: 'Diorama Duplo 1/6: Fogueira vs Porcelana',
        categoria: 'Colecionável Premium',
        detalheDesejavel:
          'Estátuas contrastantes de Caio (casaco em tecido real com fecho iluminado âmbar) frente a frente com um soldado Polido branco impecável.',
        publicoComprador: 'Colecionadores de estatuetas cinematográficas e fãs de confronto mecha vs humano.',
      },
      {
        produto: 'Pingente Núcleo de Âmbar-Ferro',
        categoria: 'Joalheria & Acessório',
        detalheDesejavel:
          'Colar minimalista em bronze escovado com centro em pedra obsidiana preta representando o Artefato dividido.',
        publicoComprador: 'Fãs que querem usar um símbolo discreto e cheio de significado da comunidade.',
      },
      {
        produto: 'Capacete "Sem-Rosto" (Edição Colecionador)',
        categoria: 'Cosplay & Display',
        detalheDesejavel:
          'Réplica em escala real fosca em porcelana branca com visor espelhado azul-vidro e interior acolchoado.',
        publicoComprador: 'Criadores de conteúdo, eventos geek e colecionadores de capacetes icônicos.',
      },
      {
        produto: 'Caderno Analógico "Diário Sem Sinal"',
        categoria: 'Papelaria & Lifestyle',
        detalheDesejavel:
          'Caderno capa dura em lona verde-musgo sem nenhuma referência digital — com mapas da cidade tomada pela mata e páginas pautadas à mão.',
        publicoComprador: 'Público conectado à mensagem anti-vício em celular e estética de sobrevivência.',
      },
    ],
  },
  cores: {
    teseCromatica:
      'Uma guerra visual imediata entre calor orgânico e frieza cirúrgica: tudo que é vivo e humano carrega texturas de terra, musgo, lã e fogo. Tudo que pertence ao Homem-Deus é liso, estéril, branco demais e azulado como a luz de uma tela no escuro às 3h da manhã.',
    contrasteHeroiVsVilao:
      'Caio e a Humanidade vestem Verde-Musgo (#2F4838), Terracota (#B85D3B) e Cobre Âmbar (#D49A45) com rosto sempre à mostra. Os Polidos do Homem-Deus vestem Porcelana Branca (#E6E9EC) e Azul-Vidro Frio (#3A7CA5) — rostos apagados sob o brilho artificial.',
    evolucaoCromaticaTemporada:
      'Nos episódios 1 e 2, a cidade apagada é quase monocromática em neblina ardósia (#1A2024) com pequenos focos âmbar. No episódio 4, o verde-musgo e o terracota florescem com a base viva. No clímax (Ep. 6), o céu é invadido pelo clarão azul-vidro da Torre em choque direto com centenas de tochas.',
    iluminacaoELentes:
      'Animação 2D Estilizada Cinematográfica (contornos limpos em tinta escura, cel-shading plano e rim light dramático). Cenas humanas: brilho âmbar lateral tremulante de fogueira (#D49A45) e atmosfera úmida. Cenas da Torre/Culto da Tela: simetria cirúrgica, luz zenital porcelana (#E6E9EC) e halo azul-vidro frio (#3A7CA5).',
    regraDeComposicaoVertical:
      'No 9:16, coloque a neblina e os prédios cobertos de hera no terço superior, os rostos reais e o fecho de bronze no centro da tela, e reserve o terço inferior escuro para legendas limpas.',
    paleta: [
      {
        nome: 'Neblina de Concreto',
        hex: '#1A2024',
        proporcao: '60%',
        papelEmocional: 'Silêncio pós-apagão, frio real e peso monumental',
        ondeAparece: 'Céus nublados, arranha-céus silenciosos, asfalto úmido e noites sem luz elétrica.',
      },
      {
        nome: 'Verde-Musgo Vivo',
        hex: '#2F4838',
        proporcao: '30%',
        papelEmocional: 'Adaptação, cura, natureza retomando o espaço e proteção',
        ondeAparece: 'Lona das parkas, hera cobrindo prédios e abrigos na ponte.',
      },
      {
        nome: 'Terracota Humana',
        hex: '#B85D3B',
        proporcao: 'Apoio',
        papelEmocional: 'Sangue quente, coragem imperfeita e laço de amizade',
        ondeAparece: 'Painéis de lã do casaco de Caio, lenços da comunidade e pintura de sinais.',
      },
      {
        nome: 'Cobre Âmbar',
        hex: '#D49A45',
        proporcao: '10%',
        papelEmocional: 'Fogueira, presença real e despertar da nanotecnologia',
        ondeAparece: 'Chamas na ponte, nanomalha ativada e fecho circular do Artefato.',
      },
      {
        nome: 'Porcelana Branca (Torre)',
        hex: '#E6E9EC',
        proporcao: 'Apoio',
        papelEmocional: 'Perfeição estéril, anestesia emocional e cerâmica composta não condutiva',
        ondeAparece: 'Revestimento da Torre de Porcelana, armaduras dos Polidos e carapaça dos Colossos.',
      },
      {
        nome: 'Azul-Vidro (A Tela)',
        hex: '#3A7CA5',
        proporcao: 'Apoio',
        papelEmocional: 'Vício digital, perfeição fria e ameaça do Homem-Deus',
        ondeAparece: 'Visores dos capacetes Polidos, halo da Torre de Porcelana e sinais inimigos.',
      },
    ],
  },
  episodios: [
    {
      numero: 1,
      titulo: 'O Último Minuto de Bateria',
      duracaoEstimada: '3 min (180s)',
      ganchoInicial:
        'Tela preta iluminada só pelo rosto exausto de Caio rolando o feed na terça-feira à noite (21h14). O ícone de bateria cai de 1% para zero — o mundo inteiro apaga em cascata pela janela deixando apenas o reflexo vazio no vidro morto.',
      conflitoCentral:
        'Do Dia Zero até o Dia 94 após o Pulso Branco (~3 meses sem rede, sem luz e sem dinheiro), Caio e os quatro amigos sobrevivem ao frio urbano apoiados nos mapas manuais, lanterna mecânica a dínamo e liderança prática de Téo — sem perceber o quanto dependem dele.',
      microVirada:
        'Numa galeria técnica alagada do metrô, encontram a caixa de chumbo blindada propositalmente por Henrique dois anos antes: quando um trilho solto prende a bota de Lina, só Téo volta 4 segundos para salvá-la — e ao tocar o aço frio logo depois, os 4 módulos do Núcleo já despertaram em Caio, Lina, Davi e Maya.',
      cliffhangerFinal:
        'Na saída do metrô, o vento silencia por 1 segundo inteiro e a Torre de Porcelana acende seu halo azul-vidro no alto da serra. No forro duplo de lã de Téo, o celular trincado permanece 100% preto sem ligar SO nem GPS — mas seu motor vibra uma única vez por indução externa, sentida só contra o peito dele.',
      direcaoDeCamera:
        'Animação 2D estilizada vertical 9:16 em 5 atos (180s · 50 tomadas de 2,0s–4,0s): abre sufocante no vidro frio #3A7CA5, expande para a metrópole tomada por musgo #2F4838/#1A2024 e fecha no close dividido âmbar vs azul-vidro no rosto de Téo.',
      perguntaParaComentarios:
        'Se tudo apagasse hoje às 21h14, o que você realmente saberia fazer sem nenhuma tela ligada — e perdoaria amigos que esquecessem você quando ganhassem poder?',
      cenasDramaticas: [
        {
          cena: 'Cena 01 · O Apagão das 21h14 (00:00–00:34)',
          localEMomento: 'Dia Zero (terça, 21h14) até Dia 94 · Apartamento e Ponte Velha',
          acaoEProgressao: 'Caio perde a última luz da tela e olha o bilhete de plantão da mãe (Márcia) na geladeira apagada. Em três meses, notas de dinheiro viram papel de fogareiro e o musgo toma a avenida. Na manhã do Dia 94, os cinco se aquecem ao redor da fogueira sob a Ponte Velha.',
          dialogoChave: 'Caio: "Márcia? Mãe?" — depois, no Dia 94: "Noventa e quatro dias olhando na cara de verdade."',
          consequencia: 'Mostra o colapso cotidiano do dinheiro/luz antes de apresentar os heróis no frio real.',
        },
        {
          cena: 'Cena 02 · O Pilar Invisível (00:34–01:10)',
          localEMomento: 'Dia 94 · Sob a Ponte Velha até entrada do Metrô Norte',
          acaoEProgressao: 'Davi brinca com o café de cevada; Téo conserta o cubo de uma bicicleta enquanto Caio gira entre os dedos o velho pino de corrente que guarda há cinco anos desde a garagem do tio. Téo gira a lanterna mecânica a dínamo e guia o grupo pelo mapa de papel. Caio pega o mapa rápido demais sem agradecer. Lina estranha uma pegada funda e simétrica no barro perto da grade serrada do metrô.',
          dialogoChave: 'Davi: "Cevada de lata de tinta é crime." · Téo: "Chama de café e bebe que esquenta. Cinco minutos de manivela dá dez de luz."',
          consequencia: 'Estabelece a competência indispensável de Téo, a consistência pós-Pulso (dínamo) e o prenúncio da Torre.',
        },
        {
          cena: 'Cena 03 · A Caixa de Chumbo e os Quatro Segundos (01:10–01:46)',
          localEMomento: 'Dia 94 · Galeria técnica alagada do metrô',
          acaoEProgressao: 'Davi força a porta de manutenção; na plataforma seca repousa a caixa blindada em chumbo com exatamente 4 fendas âmbar. Um trilho enferrujado tomba e prende a bota de Lina. Enquanto Caio, Davi e Maya chegam à caixa, só Téo volta na água e ergue o trilho. A Trama fecha nos antebraços de Caio (1,4 kg de cobre-grafite com calor e pressão nos punhos); Lina se solta e fecha o 4º módulo; Davi e Maya despertam os dons. Quatro segundos depois, a mão suja de graxa de Téo toca o aço já frio e morto.',
          dialogoChave: 'Lina: "Téo, obrigado..." · Téo (forçando calma): "Relaxa. O importante é que ninguém se feriu."',
          consequencia: 'Funda a ferida dupla de Téo (logística não prevista + atraso por lealdade) e apresenta o peso físico real da Trama.',
        },
        {
          cena: 'Cena 04 · O Segredo no Forro de Lã (01:46–02:24)',
          localEMomento: 'Dia 94 · Subida da escadaria até a boca do metrô',
          acaoEProgressao: 'Os quatro sobem admirando os novos sentidos; Téo sobe atrás carregando a bolsa de ferramentas. Em breve lembrança da Ronda das Lanternas derretendo celulares antigos, revela-se por que Téo escondeu no forro duplo de lã um celular trincado morto (memória da família). Na saída da rua, Lina encosta a palma no meio-fio e capta um gerador profundo na serra distante — e o vento inteiro silencia por 1 segundo.',
          dialogoChave: 'Caio (em narração): "Eu olhei pro fecho no meu peito e achei que o mundo tinha sido justo."',
          consequencia: 'Dá motivação humana digna para Téo guardar o aparelho e antecipa o sinal pelo dom de Lina.',
        },
        {
          cena: 'Cena 05 · A Torre e a Última Tela (02:24–03:00)',
          localEMomento: 'Dia 94 (anoitecer) · Avenida escura frente à serra',
          acaoEProgressao: 'No topo da montanha, a Torre de Porcelana ignita seu anel azul-vidro pela primeira vez. Por indução externa à distância, o motor do celular morto de Téo vibra exatamente uma vez contra o peito — sem acender tela, SO ou GPS. Dividido entre o âmbar dos amigos atrás e o azul da Torre à frente, Téo fecha o zíper até o queixo e disfarça para voltar com o grupo.',
          dialogoChave: 'Caio: "Se tudo apagasse hoje às nove da noite... o que você sabe fazer de verdade sem nenhuma tela ligada?"',
          consequencia: 'Fecha o piloto com o conflito moral da temporada armado sem entregar os segredos de Henrique.',
        },
      ],
      roteiroDecupado: toEpisodeScriptBeats(EP1_KLING_STORYBOARD),
    },
    {
      numero: 2,
      titulo: 'A Mão no Chão',
      duracaoEstimada: '3 min (180s)',
      ganchoInicial:
        'Lina arranca a luva direita com os dentes, encosta a palma nua na lama gelada da estrada e sussurra com o ouvido zumbindo: "Eles não estão caminhando. Estão deslizando a menos de trezentos e cinquenta metros."',
      conflitoCentral:
        'Um batedor solitário Polido — todo em porcelana composta com visor azul — atravessa a neblina para mapear o entorno da Ponte. No primeiro combate real, Davi trava vigas de aço mas sua fusão falha na cerâmica inerte, enquanto Lina sofre o preço auditivo de estender a escuta sísmica por quatro minutos seguidos no limite normal de 350 m sob barro e chuva.',
      microVirada:
        'Encurralado pelo golpe do exoesqueleto e sentindo pânico agudo, Caio dispara o protocolo médico involuntário do Contrapeso: A Trama retrai por exatos 3 segundos. Quem salva o grupo da execução é Téo, cravando uma flecha de madeira e corda de aço na junta hidráulica exposta atrás do joelho do batedor.',
      cliffhangerFinal:
        'Quando o capacete branco racha e cai na lama, Maya reconhece o rosto lá dentro — um ex-colega de escola que implora pelo visor porque sem ele volta a sentir frio e vergonha — enquanto o grupo retorna à Ponte celebrando apenas a armadura brilhante de Caio.',
      direcaoDeCamera:
        'Montagem contrastada entre silêncio orgânico do barro e estalos hidráulicos frios; cortes próximos nas mãos avermelhadas de Davi, nos ouvidos sangrando/zumbindo de Lina e no arco de madeira de Téo.',
      perguntaParaComentarios:
        'Você confiaria sua vida a uma armadura que se desliga automaticamente por 3 segundos quando você entra em pânico?',
      cenasDramaticas: [
        {
          cena: 'Cena 01 · O Zumbido e a Mentira (00:00–00:36)',
          localEMomento: 'Dia 96 · Estrada de lama ao sul da Ponte',
          acaoEProgressao: 'Lina sente vibração sísmica de um batedor a cerca de 320 metros na chuva e sustenta a leitura quase por quatro minutos — escondendo a dor aguda no ouvido para não atrasar a marcha. Encontram um catador ferido na vala; Davi teme atraso sob neblina, mas Lina se recusa a deixá-lo para trás e organiza uma padiola de madeira com Téo.',
          dialogoChave: 'Lina: "Se a gente deixar ele na chuva pra andar mais rápido, já perdemos antes do batedor chegar."',
          consequencia: 'Mostra o limite auditivo da escuta de solo e o peso ético de Lina e Davi fora dos poderes.',
        },
        {
          cena: 'Cena 02 · Cerâmica Não Funde (00:36–01:12)',
          localEMomento: 'Dia 96 · Barreira de vigas na entrada da Ponte',
          acaoEProgressao: 'O batedor Polido surge da neblina sem ruído humano. Davi funde duas vigas de aço carbono numa barricada e paga com queda térmica severa nos dedos avermelhados — mas o punho de porcelana composta do Polido escorrega imune à fusão e estilhaça o muro.',
          dialogoChave: 'Davi (com os dedos dormentes de frio): "Não gruda! Esse branco não é metal, Caio!"',
          consequencia: 'Estabelece na prática que porcelana da Torre é incompatível com Fusão Estrutural.',
        },
        {
          cena: 'Cena 03 · Três Segundos Sem Armadura (01:12–01:48)',
          localEMomento: 'Dia 96 · Centro da emboscada sob garoa',
          acaoEProgressao: 'Ao tentar enganar o próprio medo, Caio sente o atraso de 0,2s na malha; quando o exoesqueleto prende Davi no chão, Caio hiperventila em pânico e o protocolo médico retrai A Trama por 3 segundos inteiros. Da laje lateral, Téo calcula a queda e dispara uma flecha de madeira no selo hidráulico exposto atrás do joelho.',
          dialogoChave: 'Caio (ofegante, braços nus no pânico): "Não responde..." · Téo: "Abaixa o ombro! Eu segurei!"',
          consequencia: 'Prova que armas de madeira vencem a cegueira tática da Torre e que Téo salvou os "poderosos".',
        },
        {
          cena: 'Cena 04 · O Rosto Debaixo do Vidro (01:48–02:24)',
          localEMomento: 'Dia 96 · Chão de barro após a captura',
          acaoEProgressao: 'Imobilizado pela junta estourada, o Polido tenta puxar o capacete de volta antes que vejam sua cicatriz antiga. Maya se ajoelha a menos de 12 metros e reconhece Rafael, ex-colega de turma que tremia de frio e pedia a "paz sem rosto" do capacete azul.',
          dialogoChave: 'Maya: "Rafa? Você foi pra lá sozinho?" · Rafael: "Lá ninguém olha pra mim quando eu falo, Maya..."',
          consequencia: 'Humaniza a infantaria inimiga e planta a empatia perigosa de Maya.',
        },
        {
          cena: 'Cena 05 · O Elogio Errado (02:24–03:00)',
          localEMomento: 'Dia 96 (anoitecer) · Retorno aos portões da Ponte',
          acaoEProgressao: 'Os moradores cercam os quatro portadores comemorando a "armadura dourada que salvou a Ponte"; Davi passa o braço pelo ombro de Téo chamando-o carinhosamente de "nosso apoio de retaguarda". Téo limpa o sangue da ponta da flecha em silêncio e guarda os elogios vazios.',
          dialogoChave: 'Morador: "Essa malha de cobre salvou todo mundo!" · Téo (baixo, para si): "Foi a madeira no joelho."',
          consequencia: 'Crava o segundo degrau da erosão emocional de Téo.',
        },
      ],
    },
    {
      numero: 3,
      titulo: 'O Preço do Calor',
      duracaoEstimada: '3 min (180s)',
      ganchoInicial:
        'Close em Maya segurando uma mecha de cabelo entre os dedos: um cheiro real de café coado e lenha antiga atravessa a cela úmida, fazendo o Polido prisioneiro recuar um passo e chorar pela primeira vez em semanas.',
      conflitoCentral:
        'Com as plantas de carga desenhadas por Téo e as soldas de Davi, a velha Ponte vira uma base fortificada — mas a escassez expõe mesquinharia humana dentro dos próprios portões (Valdemar desviando latas na dispensa) e o dilema sobre manter prisioneiros.',
      microVirada:
        'Na Casa das Lanternas Abertas, Beatriz contrabandeia frascos de insulina/antibiótico e revela que há gente decente ligada à periferia do Culto por sobrevivência, enquanto Maya enfrenta Davi e Valdemar para impedir a execução ou expulsão no frio do Polido capturado.',
      cliffhangerFinal:
        'Com febre baixa e tosse seca após ter seu alerta estrutural ignorado na Ponte, Téo abre o forro duplo de lã de madrugada e acopla uma pequena ponte de diodo e bobina de rádio de galena ao celular trincado: sem ligar SO nem GPS, a portadora da Torre acende o backlight azul fraco e traz a voz gravada de Henrique elogiando pelo nome o cálculo de carga que salvou a viga sul.',
      direcaoDeCamera:
        'Quase 95% da fotografia em âmbar quente de lareira, madeira e suor; no último ato, corte gélido para o backlight azul fraco sob o queixo exausto de Téo.',
      perguntaParaComentarios:
        'Se você trabalhasse semanas escondido para salvar um grupo que nem lê seu nome na planta, resistiria à única voz que reconhece o seu valor?',
      cenasDramaticas: [
        {
          cena: 'Cena 01 · A Prancheta e a Dispensa (00:00–00:36)',
          localEMomento: 'Dia 99 · Canteiro e depósito da Base da Ponte',
          acaoEProgressao: 'Com tosse seca pela chuva contínua, Téo apresenta o reforço da viga sul que evita colapso se um veículo pesado cruzar o vão. Valdemar empurra a prancheta para o lado, esconde duas latas extras no fundo do depósito e elogia apenas a "muralha que o Davi soldou".',
          dialogoChave: 'Téo: "A viga sul não aguenta acima de 18 toneladas sem escora." · Valdemar: "Depois a gente vê isso, garoto."',
          consequencia: 'Cria o lastro de engenharia da Ponte (18t vs 24t) e expõe a injustiça cotidiana contra Téo.',
        },
        {
          cena: 'Cena 02 · O Remédio de Beatriz (00:36–01:12)',
          localEMomento: 'Dia 100 · Anexo da Casa das Lanternas Abertas',
          acaoEProgressao: 'Helena e Beatriz chegam com bolsas térmicas de gelo geotérmico carregando insulina e antibióticos trocados longe da Torre. Beatriz conta sob voz baixa que nem todos dentro do Culto da Tela são fanáticos: mães e doentes aceitam o abrigo da Torre para não morrer de febre no barro.',
          dialogoChave: 'Beatriz: "Você acha que todo mundo lá em cima escolheu tela por vaidade, Caio? Às vezes a tela é o preço do remédio."',
          consequencia: 'Implanta a complexidade do Culto da Tela (civis reais vs exército) e justifica insumos médicos.',
        },
        {
          cena: 'Cena 03 · A Cela e a Memória (01:12–01:48)',
          localEMomento: 'Dia 101 · Cela seca sob o arco oeste',
          acaoEProgressao: 'Davi e Valdemar querem jogar Rafael no frio antes que os sinais da Torre o rastreiem. Maya entra sozinha com comida quente, encosta os dedos no pulso frio de Rafael para ancorar sua memória e recua dentro dos 12 m para devolver a ele o cheiro e o som da própria cozinha antes do apagão — pagando logo depois com visão em túnel e enxaqueca frontal.',
          dialogoChave: 'Davi: "Ele veio vestido pra matar." · Maya (segurando a têmpora): "E agora está chorando igual você chorou no mês um."',
          consequencia: 'Prova o custo físico de Maya e aprofunda a divisão ética entre os amigos.',
        },
        {
          cena: 'Cena 04 · A Solidão na Ronda (01:48–02:24)',
          localEMomento: 'Dia 102 · Viga inferior durante troca de guarda',
          acaoEProgressao: 'Com febre baixa e calafrios de gripe real, Téo revisa sozinho os cabos da ponte enquanto ouve de longe os quatro amigos rindo perto da fogueira. Ao passar pela Ronda das Lanternas, esconde no bolso uma bobina de cobre fina e um diodo retirados de um rádio sucata.',
          dialogoChave: 'Lina (de longe): "Téo, vem comer antes que esfrie!" — mas ninguém sobe até a viga para ver a mão dele tremendo.',
          consequencia: 'Dá causa material física ao circuito passivo de rádio sem inventar energia elétrica.',
        },
        {
          cena: 'Cena 05 · Reconhecimento na Madrugada (02:24–03:00)',
          localEMomento: 'Dia 103 (madrugada) · Sob o vão isolado da ponte',
          acaoEProgressao: 'Téo abre o forro de lã, acopla a ponte de diodo/bobina de rádio de galena aos pinos do celular trincado e capta a onda portadora da Torre: zero sistema operacional, zero GPS, apenas um backlight azul fraco iluminando seus olhos cansados e um áudio gravado de Henrique reconhecendo a assinatura técnica do seu cálculo estrutural.',
          dialogoChave: 'Henrique (áudio passivo): "Você calculou a diagonal exata da viga sul, Téo. Pena que lá embaixo ninguém leu seu nome."',
          consequencia: 'Consolida a tentação de Téo pelo reconhecimento intelectual e prepara o ponto de ruptura.',
        },
      ],
    },
    {
      numero: 4,
      titulo: 'O Que Ninguém Vê',
      duracaoEstimada: '3 min (180s)',
      ganchoInicial:
        'O toque agudo de notificação desacelerado ecoa por um alto-falante escondido entre as árvores — três segundos depois, dezenas de arcos de madeira dos Errantes de Pedra miram diretamente no peito de Caio e Lina.',
      conflitoCentral:
        'Com o Casaco II · Ponte costurado com retalhos das Lanternas Abertas, Caio precisa negociar passagem e água limpa com os Errantes de Pedra — uma comunidade que recusa toda tecnologia elétrica e desconfia igualmente da Torre e do metal nos braços de Caio.',
      microVirada:
        'Quando Davi prepara uma parede de aço para intimidar o cerco, Caio desengata fisicamente o fecho circular de bronze-obsidiana (~180g) do peito e o pousa no barro molhado diante de Cíntia — provando diante de todos que a Trama não toma seu corpo sem escolha humana.',
      cliffhangerFinal:
        'Na mesma noite, após uma briga áspera em que Caio mais uma vez cobra "mais um mapa" sem perceber a exaustão do amigo, Téo deixa o casaco verde-musgo dobrado sobre as cinzas frias e atravessa a linha da mata levando suas pranchetas para negociar uma rendição sem derramamento de sangue.',
      direcaoDeCamera:
        'Macro no fecho de bronze tocando a lama enquanto as escamas se recolhem; planos longos sob a chuva fina expondo a fragilidade do aço humano diante de arcos de madeira silenciados.',
      perguntaParaComentarios:
        'O Téo atravessou a mata até a Torre por egoísmo ou por uma ferida que os quatro amigos escolheram ignorar por meses?',
      cenasDramaticas: [
        {
          cena: 'Cena 01 · Cerco na Clareira (00:00–00:36)',
          localEMomento: 'Dia 106 · Fronteira norte dos Errantes de Pedra',
          acaoEProgressao: 'Caio estrea o Casaco II · Ponte costurado com lã mista e proteção no ombro. Os Errantes de Pedra cercam o grupo sem armas de fogo — só madeira, corda e pedra que nenhum sensor da Torre hackeia — após ouvirem um alto-falante isca da infantaria.',
          dialogoChave: 'Cíntia (arco retesado): "Quem anda com cobre vivo nos braços acaba chamando o mesmo olho branco que queimou nossa vila."',
          consequencia: 'Mostra o limite político dos Despertos e respeita a autonomia moral dos Errantes.',
        },
        {
          cena: 'Cena 02 · O Fecho no Barro (00:36–01:12)',
          localEMomento: 'Dia 106 · Centro da clareira sob neblina',
          acaoEProgressao: 'Contrariando Davi, Caio desafivela o fecho circular (~180g) do peito e o deixa cair na lama junto com um objeto pessoal do bolso: o pino da corrente da bicicleta de Téo. As placas de cobre-grafite retraem de imediato, expondo os ombros feridos e as costuras de linha comum.',
          dialogoChave: 'Caio: "Essa coisa não me manda. Se eu não tocar no fecho, eu sou só um cara com frio igual a você."',
          consequencia: 'Sela a trégua tática com Cíntia e prova que Caio controla A Trama.',
        },
        {
          cena: 'Cena 03 · A Voz na Bobina (01:12–01:48)',
          localEMomento: 'Dia 107 · Anexo de ferramentas da Ponte',
          acaoEProgressao: 'Enquanto os amigos celebram o acordo com os Errantes sem chamá-lo para a mesa central, Téo aciona em segredo a recepção passiva de galena pela última vez: Henrique promete poupar a Ponte inteira e seus amigos caso o Núcleo seja entregue sem combate, oferecendo a Téo uma posição como engenheiro-chefe da estrutura.',
          dialogoChave: 'Henrique (via portadora): "Você não precisa vê-los morrer na ponte. Eu garanto salvo-conduto para os quatro."',
          consequencia: 'A decisão de Téo nasce da ilusão de salvar os amigos sem sangue, jamais de vilania gratuita.',
        },
        {
          cena: 'Cena 04 · A Briga Entre Irmãos (01:48–02:24)',
          localEMomento: 'Dia 108 · Beira do fogo apagado',
          acaoEProgressao: 'Téo tenta avisar que a gripe voltou e que estão levando o limite longe demais; apressado preparando a defesa da ponte, Caio interrompe pedindo apenas mais um levantamento topográfico do vale norte. A fratura entre os dois se abre em voz baixa e dura.',
          dialogoChave: 'Téo: "Você nunca pergunta como eu estou, Caio. Só pede o próximo traço no papel."',
          consequencia: 'Consuma o rompimento afetivo na frente do espectador.',
        },
        {
          cena: 'Cena 05 · O Casaco Dobrado (02:24–03:00)',
          localEMomento: 'Amanhecer do Dia 109 · Beira da fogueira e linha da mata',
          acaoEProgressao: 'Antes de o sol nascer, Lina acorda e encontra o espaço vazio no estrado. Sobre a cinza fria repousa o casaco verde-musgo antigo de Téo dobrado com precisão. Ao longe na mata, Téo segue carregando apenas o mapa dobrado rumo aos sinais da serra.',
          dialogoChave: 'Maya (voz embargada): "Ele deixou o casaco pra dizer que não foi embora odiando a gente."',
          consequencia: 'Fecha o arco de partida preservando a dor ambígua de ambos os lados.',
        },
      ],
    },
    {
      numero: 5,
      titulo: 'A Voz do Sem-Rosto',
      duracaoEstimada: '3 min (180s)',
      ganchoInicial:
        'Um único Colosso de 9 metros (3 andares, 24 toneladas) ladeado por 6 Polidos de infantaria para em silêncio absoluto na encosta — enquanto a voz calma de Henrique Lacerda ecoa nos alto-falantes chamando Caio pelo nome completo.',
      conflitoCentral:
        'Henrique exige a entrega do Núcleo de Âmbar-Ferro antes do pôr do sol e revela a origem trágica que une os dois desde a noite em que sua filha Clara morreu no mesmo hospital onde Márcia dobrava turno. A 1,2 km, Lina sente cada passo de 24 toneladas sacudir o subsolo até o zumbido apagar sua audição.',
      microVirada:
        'Maya corre até menos de 12 metros da vanguarda e libera lembranças reais domésticas simultaneamente nos 6 Polidos da linha de frente — o máximo suportado sem colapsar. Um deles, Sérgio, reconhece uma criança escondida atrás da barreira de madeira e trava o braço hidráulico contra as ordens da retaguarda.',
      cliffhangerFinal:
        'Com a gravação da promessa de paz de Henrique ecoando dentro da cabine, o Colosso trava o freio hidráulico na beira exata da Ponte Velha (18 t de limite), abaixa o braço de porcelana e abre a escotilha sob vapor frio... revelando Téo na cadeira do piloto após 18h de treino assistido.',
      direcaoDeCamera:
        'Contra-plongée monumental para os 9 m do Colosso em confronto com as tochas humanas minúsculas; planos fechados no rosto de Sérgio dentro do visor azul e nos olhos trêmulos de Téo na escotilha.',
      perguntaParaComentarios:
        'Se você estivesse na ponte quando a escotilha abriu e viu seu melhor amigo dentro da cabine de 24 toneladas, atacaria ou tentaria conversar?',
      cenasDramaticas: [
        {
          cena: 'Cena 01 · A Vibração de 24 Toneladas (00:00–00:36)',
          localEMomento: 'Dia 110 · Estrada norte a 1,2 km da Ponte',
          acaoEProgressao: 'Lina encosta a palma no asfalto rachado no limite de seu alcance (1,2 km) e sangra um fio leve no nariz/ouvido por zumbido intenso ao identificar um passo impossível: 24 toneladas marchando em cadência lenta (não correndo nem saltando), escoltadas por 6 Polidos.',
          dialogoChave: 'Lina (cobrindo o ouvido direito): "É uma máquina de três andares. Mas ela anda devagar... tá poupando bateria pro choque."',
          consequencia: 'Mostra na prática o limite físico do Colosso (24 t, 6 h de autonomia, zero saltos) e o custo de Lina.',
        },
        {
          cena: 'Cena 02 · A Voz do Corredor (00:36–01:12)',
          localEMomento: 'Dia 110 · Vale aberto diante dos alto-falantes da vanguarda',
          acaoEProgressao: 'Henrique fala de sua câmara remota na Torre-Semente expondo em aberto a noite de 6 anos atrás: Clara morrendo num colapso de rede hospitalar no mesmo plantão de Márcia, enquanto Caio (14 anos) aguardava no corredor preso a uma tela de celular. O discurso de Henrique não vem de ódio raso, mas de luto convertido em controle absoluto.',
          dialogoChave: 'Henrique: "Eu vi você escolher o vidro no corredor na noite em que minha filha morreu, Caio. Eu só tirei o vidro da mão dos outros para não morrerem igual."',
          consequencia: 'Conecta pessoalmente protagonista e antagonista fechando a linha do tempo (-8, -6, -5, -2, Dia Zero).',
        },
        {
          cena: 'Cena 03 · As Seis Mentes e a Hesitação de Sérgio (01:12–01:48)',
          localEMomento: 'Dia 110 · Faixa de 12 metros à frente da barricada',
          acaoEProgressao: 'Quando os 6 Polidos avançam em formação, Maya dispara sua projeção máxima permitida (12 m, exatamente 6 alvos) ancorada no riso doméstico de café e chuva; sua vista fecha em túnel e a dor frontal quase a derruba. Dentro da armadura branca, Sérgio enxerga uma criança atrás das vigas de madeira, abaixa a lança cinética e bloqueia a fileira traseira.',
          dialogoChave: 'Sérgio (pelo visor arranhado): "Tem criança atrás dessa tábua... eu não vou atirar!"',
          consequencia: 'Respeita o limite rígido 12 m / 6 pessoas e cria a deserção orgânica de Sérgio.',
        },
        {
          cena: 'Cena 04 · A Promessa Dentro da Cabine (01:48–02:24)',
          localEMomento: 'Dia 110 (fim de tarde) · Interior da cabine do Colosso',
          acaoEProgressao: 'Corte rápido para dentro do cockpit: após 18h de treino assistido (marcha guiada, sem dominar combate acrobático), Téo sua frio entre alavancas de ferro e válvulas enquanto ouve a gravação da promessa de paz de Henrique ("nenhum tiro contra seus amigos"). Vendo a viga da Ponte Velha marcada com limite de 18 t que ele próprio calculou, Téo puxa o freio total antes do vão.',
          dialogoChave: 'Téo (sussurrando entre dentes): "Dezoito toneladas... eu não vou derrubar isso em cima deles."',
          consequencia: 'Prova que Téo não domina a máquina magicamente e mantém seu caráter protetor mesmo do outro lado.',
        },
        {
          cena: 'Cena 05 · O Rosto na Escotilha (02:24–03:00)',
          localEMomento: 'Dia 110 (pôr do sol) · Borda norte da Ponte Velha',
          acaoEProgressao: 'O gigante de 9 m ajoelha um joelho hidráulico na cabeceira de terra firme para aliviar carga e abre a escotilha peitoral entre jatos de vapor frio. Todo o grupo ergue tochas e arcos — e congela quando o visor interno sobe revelando Téo sem arma apontada.',
          dialogoChave: 'Téo: "Ele prometeu que ninguém sangra se vocês entregarem a caixa, Caio! Só me escuta uma vez!"',
          consequencia: 'Encerra no maior dilema afetivo e moral da temporada inteira.',
        },
      ],
    },
    {
      numero: 6,
      titulo: 'Fogo Contra Vidro',
      duracaoEstimada: '3 min (180s)',
      ganchoInicial:
        'O choque de um cabo partido na chuva racha o fecho de bronze-obsidiana (~180 g) no peito de Caio: A Trama cai imediatamente em modo manual degradado — mantém apenas o último comando estrutural gravado nos antebraços e exige toque direto no pulso para mudar de postura, sem velocidade fina nem leitura térmica.',
      conflitoCentral:
        'Quando Henrique assume o override remoto das armas do Colosso ignorando a promessa feita a Téo, Caio aciona o Casaco III · Égide (transferindo as placas das costas para o peito e deixando a retaguarda desprotegida). Com ajuda de Lina, Davi, Sérgio e dos Errantes, atacam a física real da junta de 24 toneladas usando choque térmico (fogo + água gelada) e a própria viga de 18 t.',
      microVirada:
        'Os sensores ópticos e térmicos da Torre enxergam perfeitamente o calor de Caio, seu casaco molhado e até o pino de bicicleta no bolso — o que falha é o cálculo preditivo de Henrique, incapaz de processar que Caio avançaria desarmado contra um braço de 24 t só para alcançar o amigo.',
      cliffhangerFinal:
        'Com o gigante tombado no vão que cedeu como Téo previra, o visor interno racha e Téo arranca o capacete chorando no vento real ao reencontrar o pino da corrente na mão de Caio — enquanto ao longe, no topo da serra, os hangares e painéis auxiliares da Torre-Semente saem do modo de espera e acendem um enxame de luzes azul-vidro.',
      direcaoDeCamera:
        'Ação tática sob chuva intensa destacando costas expostas, lama, baldes de água contra cerâmica quente e um único plano aéreo final revelando o despertar completo da serra.',
      perguntaParaComentarios:
        'Depois dessa batalha, você conseguiria voltar a confiar em Téo na Temporada 2 — e qual será o preço das costas abertas de Caio quando os hangares descerem a serra?',
      cenasDramaticas: [
        {
          cena: 'Cena 01 · Override e Modo Manual Degradado (00:00–00:36)',
          localEMomento: 'Dia 112 · Tempestade na cabeceira da Ponte Velha',
          acaoEProgressao: 'Quando Téo tenta recuar o Colosso, Henrique dispara um override remoto de voz calma tomando os braços externos da máquina. Ao defender Lina e Maya do estilhaço, o fecho de bronze (~180g) racha: a Trama perde velocidade fina e leitura térmica, mantendo só a última postura gravada até Caio bater no pulso para reconfigurar.',
          dialogoChave: 'Téo (pelo rádio interno desesperado): "Eu não tô mexendo o braço! Henrique, você prometeu!"',
          consequencia: 'Mostra a traição filosófica de Henrique a Téo e a degradação técnica exata do fecho.',
        },
        {
          cena: 'Cena 02 · Casaco III · Costas Abertas (00:36–01:12)',
          localEMomento: 'Dia 112 · Centro da Ponte sob chuva pesada',
          acaoEProgressao: 'Com apenas um toque direto no pulso disponível, Caio sacrifica toda a blindagem traseira puxando as placas restantes para o antebraço e peito (Casaco III · Égide). Davi e Sérgio cobrem a retaguarda exposta de Caio derrubando uma torre de madeira e usando barras de aço para desviar a linha de tiro.',
          dialogoChave: 'Davi (gritando na chuva): "Tua costa tá aberta, Caio!" · Caio: "Então não me deixa virar!"',
          consequencia: 'Materializa o sacrifício corporal da evolução III em trabalho de equipe real.',
        },
        {
          cena: 'Cena 03 · Choque Térmico e Viga de 18 Toneladas (01:12–01:48)',
          localEMomento: 'Dia 112 · Vão sul enfraquecido da Ponte',
          acaoEProgressao: 'Sem munição mágica contra cerâmica composta, os moradores e Errantes despejam óleo aceso e baldes de água gelada do rio direto na junta hidráulica aquecida do joelho direito enquanto Lina marca o ponto exato de fratura. Davi ancora as cabeceiras de aço para evitar que a ponte inteira caia; a cerâmica trinca e os 24 t rompem a viga calculada para 18 t.',
          dialogoChave: 'Lina (quase sem audição, apontando na chuva): "Joelho direito! A trinca abriu! Agora!"',
          consequencia: 'Vitória conquistada por física pura (choque térmico + limite estrutural de 18 t).',
        },
        {
          cena: 'Cena 04 · O Erro que o Radar Não Calculou (01:48–02:24)',
          localEMomento: 'Dia 112 · Cabine inclinada entre escombros úmidos',
          acaoEProgressao: 'A telemetria óptica da Torre registra 100% do calor corporal de Caio subindo pela carapaça caída, mas seu algoritmo preditivo assume ataque letal e trava os atuadores errados: Caio força a trava manual apenas para estender o velho pino da corrente de bicicleta pela fresta do visor rachado.',
          dialogoChave: 'Caio: "Eu devia ter batido na tua porta." · Téo (arrancando o visor em lágrimas): "E eu devia ter deixado aquela tela morrer."',
          consequencia: 'Fecha o conflito íntimo Caio–Téo preservando a regra do radar (vê calor, erra intenção humana).',
        },
        {
          cena: 'Cena 05 · O Despertar da Serra (02:24–03:00)',
          localEMomento: 'Madrugada do Dia 112 · Horizonte acima da Ponte caída',
          acaoEProgressao: 'Os amigos arrastam Téo ferido e exausto para o abrigo com ajuda de Sérgio e Beatriz enquanto a chuva acalma. Lá no alto da montanha, os painéis externos e hangares de drones da Torre de Porcelana abandonam o standby silencioso e acendem centenas de fendas em azul-vidro contra as nuvens.',
          dialogoChave: 'Gabriel (técnico de manutenção ao olhar a serra): "Aquilo não era o exército dele. Aquilo era só o batedor."',
          consequencia: 'Entrega a virada épica da T1 para a guerra territorial da T2 mantendo coerência total.',
        },
      ],
    },
  ],
  som: {
    temaMusicalPrincipal:
      'Dois motivos rivais: um violão de aço grave e violoncelo íntimo (que toca quando os amigos estão perto da fogueira) contra um pulso eletrônico limpo e sem alma (que surge sempre que o Homem-Deus está por perto).',
    instrumentacaoAssinatura:
      'Violoncelo seco, percussão em couro e madeira, som real de vento em ponte metálica e, para o vilão, silêncio de estúdio cortado por frequências subgraves de cristal.',
    assinaturaSonoraDoPoder:
      'Nanotecnologia de Caio: som de centenas de micro-escamas de cobre deslizando sobre tecido pesado. Poder de Lina: batimento cardíaco abafado debaixo da terra. Vilão: um toque agudo de notificação desacelerado em 400%.',
    usoDoSilencio:
      'Antes de cada revelação de tela ou entrada de armadura branca, corte 100% dos sons naturais (vento e pássaros) por 1 segundo inteiro — gerando desconforto imediato no espectador.',
    direcaoDeVozENarracao:
      'Tom de confissão sincera e próxima ao microfone, como alguém que viveu o apagão e está contando à luz da fogueira o que realmente aconteceu com a gente.',
  },
  prompts: [
    {
      id: 'roteiro',
      titulo: 'Prompt Mestre de Roteiro (A Última Tela)',
      ferramentaIdeal: 'Gemini / Claude / ChatGPT',
      objetivo: 'Criar novos episódios ou cenas mantendo os 5 amigos, o custo dos dons e o contraste humano vs digital intactos.',
      errosBloqueados: 'Bloqueia clichês genéricos de apocalipse, poderes sem limite e diálogos artificiais.',
      promptCompleto: `ATUE COMO: Showrunner e roteirista da série vertical "A Última Tela".

CONTEXTO TRAVADO:
- Premissa: No Dia 94 (sexta-feira) após o Pulso Branco (Henrique Lacerda, o Sem-Rosto / Homem-Deus) queimar microcircuitos civis, o mundo volta ao frio, caça, vento e cuidado real. Ele NÃO controla madeira, lã, pedra ou armas mecânicas, mas seus sensores ainda detectam calor e movimento — seu erro fatal é não calcular escolhas humanas irracionais.
- Cronologia oficial: Contrapeso criado em -8 anos; morte de Clara (-6 anos, mesma noite de Márcia/Caio no hospital) reorienta o projeto; cancelamento (-5 anos); selo em chumbo e sequestro da Torre-Semente (-2 anos); Dia Zero (terça 21h14); Dia 94 (sexta-feira, Ep. 1).
- Escalões inimigos e complexidade moral: Culto da Tela (civis — inclui gente boa buscando insulina/abrigo, como Beatriz), Polidos (exoesqueletos — inclui desertores e soldados com conflito como Sérgio) e Pilotos de Colosso (9 m, 24 t, 6 h autonomia, manutenção de 4 h, 1 unidade na T1). Também existem humanos cruéis fora da Torre (como Valdemar e saqueadores).
- Elenco (5 amigos + vilão):
  1. Caio: A Trama (1,4 kg cobre-grafite nos antebraços/ombros + fecho-gatilho ~180 g; se rachar, modo manual degradado mantendo o último comando estrutural, troca só por toque no pulso, sem velocidade fina/leitura térmica). Ligação passada com Henrique: sua mãe Márcia era técnica de enfermagem na ala onde Clara morreu; Caio (14) esperou no corredor preso à tela.
  2. Lina: Ressonância de Solo (palma nua; até 1,2 km para Colossos de porcelana densa; custo: zumbido e perda auditiva temporária).
  3. Davi: Fusão Estrutural de Matéria Fria (aço, ferro, alumínio, concreto; incompatível com porcelana da Torre; custo: queda térmica severa nas mãos).
  4. Maya: Miragem de Memória Real (até 12 m / 6 pessoas; só memórias reais ancoradas em toque; na T3 atua fisicamente a <12 m do corpo imóvel de Henrique; custo: visão em túnel e enxaqueca).
  5. Téo: Técnico de manutenção e topógrafo (sem módulo — ferida dupla: logística sem 5º slot + 4s atrás puxando Lina de um trilho solto). Esconde no forro duplo do casaco o celular trincado e acopla ponte de diodo/bobina do rádio de galena para captar a portadora da Torre (backlight azul fraco + voz gravada, sem ligar SO/GPS).
  6. O Sem-Rosto (Henrique Lacerda, 48 anos): corpo imóvel acoplado aos servidores da Torre-Semente (Torre de Porcelana); guarda um áudio de 19s da filha Clara; usa apenas persuasão verbal/áudios gravados, nunca implanta memórias.
- Paleta obrigatória: Neblina #1A2024 (60%), Verde-Musgo #2F4838 (30%), Terracota #B85D3B (Humanidade), Cobre Âmbar #D49A45 (10% fogo/nano), Porcelana #E6E9EC + Azul-Vidro #3A7CA5 (Culto da Tela).
- REGRA DE HIERARQUIA: Não invente novos poderes, facções ou equipamentos além do cânone travado.

TAREFA: Escreva o roteiro decupado em 5 atos dramáticos (total aproximado de 3 minutos / ~180s) de [INSIRA A CENA/EPISÓDIO], formato vertical 9:16 com cortes sincronizados.
REGRAS:
- Gancho impactante entre 00:00 e 00:02.
- Desenvolva conflito cotidiano, humano e tático sem enchimento vazio ao longo de ~180s.
- Mostre pelo menos um custo físico ou emocional real.
- Termine com um cliffhanger e uma pergunta moral aberta para os comentários.
- PROIBIDO: discursos motivacionais genéricos, neon arco-íris, vilão rindo de forma caricata, invisibilidade mágica para madeira ou poderes resolvendo tudo sem sacrifício.`,
    },
    {
      id: 'personagem',
      titulo: 'Prompt de Keyframe 2D (Herói Humano + A Trama)',
      ferramentaIdeal: 'Midjourney / Flux / Imagen / Nano Banana (Base p/ Kling AI)',
      objetivo: 'Gerar o frame estático 9:16 de Caio e dos amigos em Animação 2D Estilizada pronto para animar no Kling AI.',
      errosBloqueados: 'Bloqueia fotorrealismo 35mm, CGI 3D plástico, cyberpunk neon e cores fora da paleta.',
      promptCompleto: `Stylized 2D theatrical animation film still, vertical 9:16 composition, bold clean dark-ink outlines, flat cel-shading with dramatic rim lighting. Young Brazilian survivor-hero Caio (20yo, short dark messy hair, expressive uncovered face) standing on an overgrown misty suspension bridge at dawn after technology disappeared. He wears a rugged moss-green waxed canvas parka (#2F4838) layered with terracotta wool chest panels (#B85D3B), raw leather diagonal strap holding a small circular bronze-and-obsidian relic clasp (~180g), and compact matte-charcoal and brushed-copper hexagonal nanomesh segments (#D49A45) emerging strictly along his forearms and shoulders. Warm flickering amber campfire rim light catches his face from below while cold concrete-slate morning fog (#1A2024) drifts past ivy-covered skyscrapers behind him. Dark clean lower third for centered subtitles. --no photorealistic, 35mm live action, skin pores, 3D CGI render, glossy plastic, neon cyberpunk, text, watermark, subtitles.`,
    },
    {
      id: 'video',
      titulo: 'Prompt de Vídeo Kling AI 2D 9:16 (Fogueira vs Torre)',
      ferramentaIdeal: 'Kling AI (Image-to-Video 5s) → Corte 1,5s–2,5s no CapCut',
      objetivo: 'Animar o Keyframe 2D travado em planos verticais sincronizados com ritmo de retenção e consistência de traço.',
      errosBloqueados: 'Bloqueia morphing de rosto/mãos, drift de estilo 2D→3D, explosões falsas e texto na imagem.',
      promptCompleto: `2D stylized theatrical animation, vertical 9:16, 5 seconds. Slow deliberate push-in toward Caio standing beside a crackling wood campfire on an overgrown misty bridge (#1A2024, #2F4838, #B85D3B). Cold wind blows his parka collar and crisp stylized amber embers (#D49A45) float upward as he touches the circular bronze clasp on his chest; thin hexagonal matte copper-graphite plates smoothly unfold strictly along his forearms without flashy neon. In the distant foggy background atop a dark ridge, a smooth porcelain-white monolithic tower (#E6E9EC) silently illuminates a cold glass-blue ring halo (#3A7CA5). Consistent bold dark-ink outlines, flat cel-shading, subtle breath condensation, zero text overlay, no morphing face, no 3D CGI shift.`,
    },
    {
      id: 'traje',
      titulo: 'Prompt de Model Sheet 2D (Parka Desperto 01 · Casaco I/II/III)',
      ferramentaIdeal: 'Midjourney / Flux / Imagen / Nano Banana',
      objetivo: 'Criar turnaround 2D limpo (frente, perfil, costas) para travar consistência no Kling AI, streetwear e colecionáveis.',
      errosBloqueados: 'Bloqueia drift de figurino entre cortes, excesso de detalhes impossíveis e poluição visual.',
      promptCompleto: `Clean 2D stylized animation character wardrobe turnaround sheet (front view, side profile, back view) of the survival-nanotech parka on a minimalist flat dark-charcoal background (#161619). Bold clean dark-ink outlines, flat cel-shading, exact repeatable construction: heavy moss-green waxed canvas outer shell (#2F4838), deep terracotta wool chest and sleeve panels (#B85D3B), compact matte gunmetal and brushed-copper hexagonal nanomesh plates strictly on forearms and shoulders (#D49A45), diagonal leather chest strap with circular bronze-and-obsidian relic buckle (~180g), utilitarian cargo pockets and visible hand stitching. No photorealism, no 3D plastic shading, no text labels, no neon glow.`,
    },
  ],
};
