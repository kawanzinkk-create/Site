import type { FranchiseBible, SeedSuggestion } from '../types';

export const HERO_STUDIO_IMAGE = '/src/assets/images/hero_studio_storyboard_1797878755351.jpg';
export const EXAMPLE_COSTUME_IMAGE = '/src/assets/images/example_costume_study_1797878756503.jpg';
export const EXAMPLE_WORLD_IMAGE = '/src/assets/images/example_world_keyframe_1797878755829.jpg';

export const SEED_SUGGESTIONS: SeedSuggestion[] = [
  {
    label: 'Ferreiro & Armadura de Vidro',
    seed: 'As cores são muito importantes para o público se apegar. Quero um garoto ferreiro que encontra uma armadura viva em um império de vidro.',
    tom: 'fantasia-epica',
    foco: 'colecionaveis',
    ritmo: 'gancho-cliffhanger',
  },
  {
    label: 'Academia de Relógios Vivos',
    seed: 'Uma escola secreta dentro de uma torre de relógio onde cada aluno herda 1 minuto proibido do passado. Quero trajes super estilosos e vendáveis.',
    tom: 'misterio-escola',
    foco: 'moda-cosplay',
    ritmo: 'lore-em-camadas',
  },
  {
    label: 'Capitão de Fogo Frio',
    seed: 'Um engenheiro exilado constrói um casaco-armadura carmesim e dourado alimentado por raios engarrafados para desafiar um conselho de bilionários.',
    tom: 'heroismo-tecnologico',
    foco: 'colecionaveis',
    ritmo: 'gancho-cliffhanger',
  },
  {
    label: 'Coroa das Marés Negras',
    seed: 'Irmãos rivais disputam o único farol capaz de manter uma cidade flutuante acesa durante um inverno de 10 anos.',
    tom: 'drama-sombrio',
    foco: 'franquia-audiovisual',
    ritmo: 'revelacao-cinematografica',
  },
];

export const EXAMPLE_BIBLE: FranchiseBible = {
  id: 'exemplo-ordem-brasa-azul',
  criadoEm: '2026-12-21T10:00:00.000Z',
  atualizadoEm: '2026-12-21T10:00:00.000Z',
  sementeOriginal:
    'As cores são um elemento visual que as pessoas se apegam e isso é importante. Quero personagens que apaixonam, trajes vendáveis e história marcante em um mundo de fantasia e metal.',
  tom: 'fantasia-epica',
  focoComercial: 'colecionaveis',
  ritmoTikTok: 'gancho-cliffhanger',
  tituloDaFranquia: 'A Ordem da Brasa Azul',
  subtitulo: 'Quando o calor vira moeda, vestir carmesim é declarar guerra.',
  logline:
    'Em uma cidadela de basalto e latão suspensa sobre vales congelados, um jovem alfaiate de guerra descobre que o casaco deixado por seu pai desaparecido não protege do frio — ele absorve a memória do fogo de quem o veste.',
  promessaEmocional:
    'A sensação de pertencimento de quem herda algo maior do que si mesmo, misturada à adrenalina de ver um traje evoluir junto com a coragem do protagonista.',
  conflitoFilosofico:
    'Segurança fria controlada por poucos versus calor humano arriscado compartilhado por todos.',
  publicoAlvo:
    'Jovens adultos de 16 a 32 anos fãs de fantasia épica, design de personagens, cosplay, colecionáveis premium e séries seriadas de alta retenção no TikTok e Reels.',
  comparativosDeMercado:
    'Profundidade mítica e arquitetura de Senhor dos Anéis + mistério de herança de Harry Potter + iconografia cromática imediata de Homem de Ferro e Capitão América.',
  diferencialAntiGenerico:
    'A magia não é um raio roxo aleatório: é um pacto físico tecido em lã pesada, latão escovado e forro de seda cobalto. Cada batalha deixa marcas reais de desgaste no traje — e cada cor tem uma lei social própria.',
  imagemCapa: EXAMPLE_WORLD_IMAGE,
  imagemTraje: EXAMPLE_COSTUME_IMAGE,
  pontosCegosPreenchidos: [
    {
      dimensao: 'Custo e limite do poder',
      voceDisse: 'Não mencionado',
      canonCompletou:
        'Cada uso da Brasa Azul apaga uma memória térmica (o cheiro da chuva, o calor de um abraço) até o portador virar gelo por dentro.',
      porQueImporta: 'Sem custo real, nenhum conflito emociona e o herói parece invencível e sem graça.',
    },
    {
      dimensao: 'Ferida emocional do protagonista',
      voceDisse: 'Pediu "personagens que apaixonam"',
      canonCompletou:
        'Tomás acredita que não merece o nome do pai e só conserta trajes alheios porque tem medo de vestir a própria armadura.',
      porQueImporta: 'O público se apaixona pela vulnerabilidade humana antes de admirar o poder.',
    },
    {
      dimensao: 'Antagonista espelho',
      voceDisse: 'Não mencionado',
      canonCompletou:
        'Comandante Helga Vane acredita no mesmo ideal de proteger a cidade, mas escolhe sacrificar a memória dos pobres para manter o núcleo central aceso.',
      porQueImporta: 'Vilões que acreditam ser os heróis geram debates intermináveis nos comentários.',
    },
    {
      dimensao: 'Engenharia de silhueta e merch',
      voceDisse: 'Pediu "trajes vendáveis"',
      canonCompletou:
        'Sobretudo de lã carmesim até o joelho com ombreiras articuladas de latão, arreios de couro em X no peito e gola alta forrada em azul cobalto.',
      porQueImporta: 'Um bom traje precisa ser reconhecido na sombra a 50 metros e virar jaqueta ou action figure desejável.',
    },
    {
      dimensao: 'Sistema cromático 60-30-10',
      voceDisse: 'Disse que cores são essenciais',
      canonCompletou:
        '60% ardósia/basalto (#1C2229), 30% carmesim e couro envelhecido (#7D2228), 10% latão solar (#C9A255) e acento cobalto (#1D4C8F) reservado às revelações de magia.',
      porQueImporta: 'Impede que a IA entregue um festival aleatório de neon e garante identidade de marca imediata.',
    },
    {
      dimensao: 'Retenção vertical 9:16',
      voceDisse: 'Disse que vai postar no TikTok',
      canonCompletou:
        'Estrutura de 6 episódios com gancho visual/sonoro em 1,5s, virada aos 28s, cliffhanger no segundo final e pergunta-isca nos comentários.',
      porQueImporta: 'Cinema puro no TikTok perde 70% da audiência antes dos 3 segundos se não tiver ritmo serializado.',
    },
    {
      dimensao: 'Direção de lentes e textura',
      voceDisse: 'Não mencionado',
      canonCompletou:
        'Película 35mm, grão sutil, contraste chiaroscuro quente contra névoa fria, foco em costuras, patinas de metal e respiração condensada.',
      porQueImporta: 'Substitui o aspecto liso e plástico de "arte de IA" por acabamento de filme de cinema.',
    },
    {
      dimensao: 'Assinatura sonora (Sound Design)',
      voceDisse: 'Não mencionado',
      canonCompletou:
        'Estalo metálico de fivela + violoncelo grave quando a gola cobalto brilha + silêncio absoluto de 0,8s antes de cada golpe.',
      porQueImporta: 'No TikTok, 60% do arrepio vem do contraste entre som tátil e silêncio repentino.',
    },
  ],
  mundo: {
    nomeDoMundo: 'Cidadela de Valenforja',
    regraFundamental:
      'Toda chama acima das nuvens só sobrevive se estiver presa em uma liga chamada Latão-Cantarino, capaz de guardar calor humano e devolvê-lo em forma de energia cinética.',
    custoDoPoder:
      'Quanto mais intenso o disparo térmico da armadura, mais memórias sensoriais de afeto o portador perde. Veteranos da Ordem não lembram mais do som da risada de quem amam.',
    limiteInquebravel:
      'A Brasa Azul nunca aquece quem a usa para vingança pessoal: diante do ódio puro, o forro cobalto congela e trava as articulações do traje.',
    historiaOculta:
      'Há trezentos anos, os Sete Alfaiates não derrotaram a tempestade de inverno — eles costuraram o coração do último dragão de cinza nos sinos das torres da cidadela. Quando os sinos pararem, a montanha desce ao gelo.',
    artefatoCentral:
      'A Agulha de Valen: uma lâmina fina de latão capaz de costurar dois tecidos mágicos diferentes ou rasgar uma armadura real pela costura invisível.',
    tabuSocial:
      'Nenhuma pessoa comum tem permissão de vestir vermelho vivo acima da Ponte das Cinzas. O carmesim é licença exclusiva de quem jurou proteger as muralhas.',
    arcoTresTemporadas: [
      'Temporada 1 (A Herança do Casaco): Tomás descobre o casaco Mk.I do pai, aprende o preço da Brasa Azul e enfrenta Helga na noite da primeira queda de pressão das torres.',
      'Temporada 2 (O Sindicato das Sombras Frias): As costureiras clandestinas do vale se unem, revelam a verdade sobre os sinos e forçam Tomás a evoluir o traje para a versão de combate aéreo.',
      'Temporada 3 (A Última Costura): Os três distritos de cor se enfrentam enquanto a cidadela perde altitude; Tomás precisa escolher entre apagar a própria memória ou entregar o fogo à cidade inteira.',
    ],
    faccoes: [
      {
        nome: 'A Ordem da Brasa Azul',
        filosofia: 'O calor é sagrado e deve ser distribuído primeiro aos que não têm como pagar.',
        simboloVisual: 'Três pontos de costura em latão formando uma coroa invertida sobre lã carmesim.',
        tensaoComHeroi: 'Dividida entre manter Tomás escondido como segredo ou revelá-lo como símbolo.',
      },
      {
        nome: 'O Conselho de Basalto',
        filosofia: 'Ordem acima da compaixão: só uma elite blindada deve controlar os sinos da cidadela.',
        simboloVisual: 'Anel geométrico de ferro azulado com um fecho vertical sem fenda.',
        tensaoComHeroi: 'Considera o casaco do pai de Tomás uma relíquia ilegal e envia caçadores para confiscá-lo.',
      },
      {
        nome: 'As Teceleiras do Vale Baixo',
        filosofia: 'O conhecimento real sobre metais e tecidos pertence às mãos que costuram, não aos generais.',
        simboloVisual: 'Fio duplo de seda cobalto amarrado no pulso esquerdo.',
        tensaoComHeroi: 'Sabem reparar o traje, mas cobram a verdade sobre o desaparecimento dos antigos aprendizes.',
      },
    ],
  },
  personagens: [
    {
      nome: 'Tomás Alencar',
      arquetipo: 'O Artesão Relutante',
      papel: 'Protagonista',
      feridaEmocional:
        'Cresceu ouvindo que o pai desertou a muralha; aprendeu a consertar os casacos dos outros para nunca ser mandado à linha de frente.',
      desejoConsciente:
        'Juntar moedas suficientes para descer ao vale e viver em silêncio longe dos sinos.',
      necessidadeInconsciente:
        'Aceitar que liderar não significa não sentir medo, mas vestir a responsabilidade mesmo tremendo.',
      falhaFatal:
        'Esconde erros e dores até que a pressão estoure, afastando justamente quem tenta ajudá-lo.',
      arcoDeTransformacao:
        'Passa de um alfaiate invisível que apenas imita os pontos do pai para um líder que inventa uma nova costura capaz de unir as facções.',
      gestoOuTiqueVisual:
        'Sempre aperta a fivela diagonal do peito com dois dedos antes de mentir ou entrar em perigo.',
      quimicaComElenco:
        'Bate de frente com a disciplina seca de Mira, mas confia cegamente na intuição dela; provoca compaixão silenciosa em Helga.',
      corAssinaturaHex: '#7D2228',
      corAssinaturaNome: 'Carmesim de Lã',
    },
    {
      nome: 'Helga Vane',
      arquetipo: 'A Guardiã Implacável',
      papel: 'Antagonista Espelho',
      feridaEmocional:
        'Perdeu a irmã mais nova no inverno que apagou o Distrito Leste; decidiu que nunca mais permitirá improviso humano.',
      desejoConsciente:
        'Centralizar todos os trajes de Brasa sob comando absoluto do Conselho para impedir outra queda.',
      necessidadeInconsciente:
        'Admitir que controlar tudo até sufocar as pessoas é outra forma de destruí-las.',
      falhaFatal:
        'Incapacidade de confiar que pessoas comuns façam a escolha certa sem serem vigiadas.',
      arcoDeTransformacao:
        'De algoz fria para aliada hesitante quando descobre que o próprio Conselho causou o apagão do Distrito Leste.',
      gestoOuTiqueVisual:
        'Remove lentamente uma luva cinza-ferro antes de pronunciar qualquer sentença definitiva.',
      quimicaComElenco:
        'Vê em Tomás o espelho da jovem idealista que um dia foi; cada duelo entre eles parece uma aula cruel.',
      corAssinaturaHex: '#2C4257',
      corAssinaturaNome: 'Ardósia de Ferro',
    },
    {
      nome: 'Mira Salles',
      arquetipo: 'A Estrategista de Rua',
      papel: 'Aliada Inseparável',
      feridaEmocional:
        'Foi expulsa da forja oficial aos quinze anos por roubar retalhos de latão para aquecer a mãe doente.',
      desejoConsciente:
        'Provar que ninguém precisa do brasão da cidadela para construir uma arma lendária.',
      necessidadeInconsciente:
        'Permitir-se construir raízes e acreditar que alguém não vai abandoná-la quando o cerco fechar.',
      falhaFatal:
        'Humor afiado como escudo e impulsividade quando vê injustiça explícita.',
      arcoDeTransformacao:
        'Evolui de contrabandista solitária para engenheira-chefe das novas armaduras da Ordem.',
      gestoOuTiqueVisual:
        'Carrega três alfinetes de latão presos na gola e sempre gira um entre os dedos quando pensa em um plano.',
      quimicaComElenco:
        'É quem quebra a seriedade de Tomás com piadas secas e arrasta o herói para a ação quando ele hesita.',
      corAssinaturaHex: '#C9A255',
      corAssinaturaNome: 'Latão Solar',
    },
    {
      nome: 'Mestre Otávio Bren',
      arquetipo: 'O Relojoeiro de Segredos',
      papel: 'Mentor com Passado Oculto',
      feridaEmocional:
        'Forjou o selo original que condenou o pai de Tomás ao silêncio — e nunca contou a verdade ao garoto.',
      desejoConsciente:
        'Ensinar Tomás a sobreviver tempo suficiente para consertar os sinos sem repetir a tragédia anterior.',
      necessidadeInconsciente:
        'Pedir perdão de frente em vez de esconder a culpa atrás de enigmas.',
      falhaFatal:
        'Manipula informações achando que está poupando os mais jovens da dor.',
      arcoDeTransformacao:
        'Sacrifica seu último fragmento de memória térmica para ensinar Tomás a forjar o núcleo cobalto definitivo.',
      gestoOuTiqueVisual:
        'Antes de revelar um segredo importante, apaga o lampião da mesa e deixa apenas a brasa do cachimbo acesa.',
      quimicaComElenco:
        'Fala pouco e com peso; Mira desconfia dele desde o primeiro encontro, enquanto Tomás o defende até descobrir a carta queimada.',
      corAssinaturaHex: '#1D4C8F',
      corAssinaturaNome: 'Cobalto da Brasa',
    },
  ],
  trajes: {
    silhuetaCinquentaMetros:
      'Sobretudo acinturado até os joelhos com ombros esculturais de três placas sobrepostas em latão escovado, gola alta estruturada que emoldura o rosto no 9:16 e tiras cruzadas de couro em X atravessando o peito.',
    emblemaIconico:
      'Três chevrons finos de latão formando uma bigorna aberta com uma única gota de esmalte azul-cobalto no centro do fecho do peito.',
    paletaDeMateriais:
      'Lã pesada feltrada em carmesim fosco (absorve luz), latão envelhecido com micro-arranhões reais, couro cru encerado marrom-escuro e forro interno de seda azul-cobalto que aparece apenas no movimento.',
    assinaturaDeCorDoTraje:
      'De costas e parado: sobriedade carmesim e latão clássico. Quando corre, gira ou ativa o poder: o forro cobalto brilha por dentro das aberturas — criando efeito "wow" imediato no TikTok.',
    evolucaoDeTraje: [
      {
        estagio: 'Versão I · O Casaco de Oficina',
        momentoDaHistoria: 'Episódios 1 a 3 — O despertar improvisado',
        descricaoVisual:
          'Casaco de lã gasto com apenas a ombreira esquerda protegida por latão amassado, costura aparente feita à mão e tiras de couro assimétricas.',
        materiaisETexturas: 'Lã desbotada, latão rebitado manualmente, couro rachado e luvas de trabalho sem ponta.',
      },
      {
        estagio: 'Versão II · O Manto de Valenforja',
        momentoDaHistoria: 'Episódios 4 a 6 — Identidade pública formada',
        descricaoVisual:
          'Silhueta simétrica com ombreiras articuladas de três placas em ambos os ombros, fecho central em latão polido com núcleo cobalto e gola estruturada mais alta.',
        materiaisETexturas: 'Lã pesada carmesim profunda, latão escovado com verniz acetinado, couro curtido e seda azul-cobalto visível nos punhos.',
      },
      {
        estagio: 'Versão III · A Armadura do Sino',
        momentoDaHistoria: 'Clímax da Temporada 1 — Sacrifício e ascensão',
        descricaoVisual:
          'As placas dos ombros se expandem em colarinho de proteção articulado, fios de latão percorrem as mangas como veias luminosas e a barra do casaco é selada contra cinza e gelo.',
        materiaisETexturas: 'Lã blindada com trama metálica, placas de latão gravadas com runas de costura e núcleo cobalto emissivo.',
      },
    ],
    produtosVendaveis: [
      {
        produto: 'Casaco-Jaqueta Urbana "Valen I"',
        categoria: 'Moda & Streetwear',
        detalheDesejavel:
          'Versão vestível no dia a dia em sarja pesada carmesim, gola estruturada com forro azul-cobalto oculto e zíper diagonal em latão escovado.',
        publicoComprador: 'Jovens de 18 a 30 anos que querem roupa autoral inspirada na série sem parecer fantasia de carnaval.',
      },
      {
        produto: 'Action Figure Escala 1/6 (Articulada)',
        categoria: 'Colecionável Premium',
        detalheDesejavel:
          'Peça com capa em tecido real aramado, ombreiras magnéticas intercambiáveis (Versão I para II) e base de basalto com lanterna LED âmbar.',
        publicoComprador: 'Colecionadores de estatuetas cinematográficas e fãs de fantasia/super-heróis.',
      },
      {
        produto: 'Pingente Fecho de Peito em Latão',
        categoria: 'Joalheria & Acessório',
        detalheDesejavel:
          'Réplica minimalista do emblema dos três chevrons com pedra de vidro azul-cobalto central e corrente escurecida.',
        publicoComprador: 'Ticket acessível para fãs que querem sinalizar que conhecem a lore.',
      },
      {
        produto: 'Kit de Cosplay Modular (Ombreira + Arreio)',
        categoria: 'Cosplay Oficial',
        detalheDesejavel:
          'Peças leves em resina pintada à mão com aspecto de metal gasto e correias ajustáveis de couro sintético.',
        publicoComprador: 'Criadores de conteúdo e frequentadores de eventos geek/anime.',
      },
      {
        produto: 'Artbook & Bíblia de Costura',
        categoria: 'Publicação Física',
        detalheDesejavel:
          'Edição capa dura em linho carmesim com amostras de paleta, mapas da cidadela e esboços das três versões do traje.',
        publicoComprador: 'Fãs hardcore, ilustradores e leitores de fantasia épica.',
      },
    ],
  },
  cores: {
    teseCromatica:
      'A paleta opera na tensão quente contra frio: o aço e a pedra da cidadela são sempre frios e solenes, garantindo que cada aparição do carmesim e do latão acenda o olhar do espectador em menos de meio segundo no feed vertical.',
    contrasteHeroiVsVilao:
      'Tomás carrega Carmesim (#7D2228) e Latão Solar (#C9A255) — cores de sangue vivo, forno e coragem imperfeita. Helga veste Ardósia de Ferro (#2C4257) e branco-geada — autoridade clínica que congela o ambiente quando entra em quadro.',
    evolucaoCromaticaTemporada:
      'Nos Episódios 1 e 2, o mundo domina com 75% de cinza-azulado frio e apenas 10% de carmesim desbotado. A cada vitória moral de Tomás, o latão e o azul-cobalto ficam mais saturados até culminar em um clímax dourado-e-cobalto no Episódio 6.',
    iluminacaoELentes:
      'Lente anamórfica 35mm em planos gerais e 50mm f/1.4 em closes de rosto no TikTok; iluminação chiaroscuro lateral (key light âmbar quente de lanterna, fill light azul-neblina fria). Grão de filme orgânico e zero brilho neon artificial.',
    regraDeComposicaoVertical:
      'No 9:16, mantenha o terço superior reservado para a névoa fria e silhueta das torres, o centro exato para a gola alta e o fecho de latão no peito, e o terço inferior mais escuro para garantir leitura perfeita das legendas.',
    paleta: [
      {
        nome: 'Basalto da Cidadela',
        hex: '#1C2229',
        proporcao: '60%',
        papelEmocional: 'Peso monumental, silêncio e altitude ameaçadora',
        ondeAparece: 'Muralhas, sombras de fundo, céus de tempestade e base do enquadramento.',
      },
      {
        nome: 'Carmesim de Lã',
        hex: '#7D2228',
        proporcao: '30%',
        papelEmocional: 'Coragem tátil, herança familiar e rebeldia quente',
        ondeAparece: 'Casaco principal do herói, estandartes secretos e luz de braseiros.',
      },
      {
        nome: 'Couro de Arreio',
        hex: '#4A3122',
        proporcao: 'Apoio',
        papelEmocional: 'Realismo artesanal, desgaste e trabalho manual',
        ondeAparece: 'Correias cruzadas no peito, botas, cintos e bancadas de oficina.',
      },
      {
        nome: 'Latão Solar',
        hex: '#C9A255',
        proporcao: '10%',
        papelEmocional: 'Ícone de franquia, recompensa visual e nobreza conquistada',
        ondeAparece: 'Ombreiras articuladas, cúpulas da cidadela, fechos e lanternas.',
      },
      {
        nome: 'Cobalto da Brasa',
        hex: '#1D4C8F',
        proporcao: 'Apoio',
        papelEmocional: 'Mistério arcano, verdade oculta e contraste elétrico elegante',
        ondeAparece: 'Forro oculto do casaco, núcleo do emblema e ativação do poder.',
      },
    ],
  },
  episodios: [
    {
      numero: 1,
      titulo: 'A Cor Proibida',
      duracaoEstimada: '52s',
      ganchoInicial:
        'Close extremo em uma tesoura de latão cortando lã vermelha enquanto uma voz sussurra: "Nesta cidade, vestir vermelho acima da ponte é sentença de morte."',
      conflitoCentral:
        'Guardas do Conselho revistam a oficina de Tomás atrás de um casaco contrabandeado antes que o sino da meia-noite toque.',
      microVirada:
        'Ao tentar esconder a peça no forno frio, o forro interno azul-cobalto acende sozinho quando a mão de Tomás encosta na fivela.',
      cliffhangerFinal:
        'O casaco fecha o arreio no peito dele e Helga aparece na porta perguntando: "Quem autorizou você a vestir a cor do meu pai?"',
      direcaoDeCamera:
        'Começa macro nos fios de lã, abre em dolly lento para revelar o fundo azulado da janela e termina em plano-contraplano fechado.',
      perguntaParaComentarios:
        'Se o seu traje exigisse sacrificar uma memória para salvar quem você ama, qual memória você entregaria primeiro?',
    },
    {
      numero: 2,
      titulo: 'O Peso do Latão',
      duracaoEstimada: '48s',
      ganchoInicial:
        'Tomás cai de joelhos na neve enquanto a ombreira de latão solta vapor quente em contraste brutal com a tela cinza.',
      conflitoCentral:
        'Mira encontra Tomás ferido no telhado e exige que ele entregue o casaco — ou prove em trinta segundos que sabe sobreviver à queda.',
      microVirada:
        'Mira revela que reconhece o ponto triplo da costura: foi ela quem roubou o latão daquelas placas três anos atrás.',
      cliffhangerFinal:
        'O sino principal da cidadela falha pela primeira vez em um século e todas as lanternas douradas da muralha apagam por dois segundos.',
      direcaoDeCamera:
        'Câmera baixa acompanhando os passos no telhado coberto de névoa, corte seco para o silêncio das torres.',
      perguntaParaComentarios:
        'Você confiaria na Mira logo de cara ou acha que ela ainda está escondendo um lado?',
    },
    {
      numero: 3,
      titulo: 'A Memória do Cheiro de Chuva',
      duracaoEstimada: '55s',
      ganchoInicial:
        'Tela totalmente preta com apenas um estalo metálico de fivela. "A primeira coisa que o casaco rouba não é o seu sangue. É o que te aquece."',
      conflitoCentral:
        'Mestre Otávio revela o custo da Brasa Azul enquanto Tomás tenta ativar o núcleo para proteger o mercado do Vale Baixo.',
      microVirada:
        'Tomás vence dois caçadores sem ferir nenhum — usando o calor para congelar o chão atrás deles em vez de atacar.',
      cliffhangerFinal:
        'Ao chegar em casa, Mira pergunta se ele gosta de chuva. Tomás olha para a janela molhada e percebe que não lembra mais do cheiro.',
      direcaoDeCamera:
        'Alternância rítmica entre ação quente (carmesim/latão) e um close estático azulado no rosto de Tomás no final.',
      perguntaParaComentarios:
        'Qual foi o detalhe da costura do casaco que você reparou mudar entre o episódio 1 e o episódio 3?',
    },
    {
      numero: 4,
      titulo: 'A Segunda Placa',
      duracaoEstimada: '50s',
      ganchoInicial:
        'Montagem rápida de 3 segundos: martelo no latão, faísca dourada, fivela fechando, respiração funda.',
      conflitoCentral:
        'Mira reconstrói a ombreira direita e cria a Versão II simétrica do traje enquanto o Conselho declara toque de recolher.',
      microVirada:
        'Por dentro do forro antigo, eles encontram um mapa costurado em linha invisível apontando para a câmara abaixo do sino.',
      cliffhangerFinal:
        'Helga não vem prender Tomás. Ela entra desarmada na oficina e põe um fio duplo cobalto sobre a mesa.',
      direcaoDeCamera:
        'Movimento circular ao redor do manequim no ateliê escuro destacando o brilho acetinado das novas placas.',
      perguntaParaComentarios:
        'Qual versão do traje ficou mais icônica: a assimétrica da oficina ou a simétrica com as duas ombreiras?',
    },
    {
      numero: 5,
      titulo: 'A Mentira de Helga',
      duracaoEstimada: '58s',
      ganchoInicial:
        'Close nas mãos de Helga tirando lentamente a luva de ferro enquanto diz: "Seu pai não desertou. Ele trancou a porta por dentro."',
      conflitoCentral:
        'Um confronto verbal tenso entre os três personagens revela que o Conselho está desviando o calor dos bairros baixos há dez anos.',
      microVirada:
        'Mestre Otávio entra na cena e admite que assinou a ordem original para salvar a cidadela da queda imediata.',
      cliffhangerFinal:
        'O alarme de emergência ressoa pela primeira vez na história e as muralhas de basalto inteiras começam a tremer.',
      direcaoDeCamera:
        'Plano contínuo quase sem cortes durante a confissão, aumentando a claustrofobia com aproximação lenta.',
      perguntaParaComentarios:
        'Otávio deve ser perdoado pelo que fez para salvar a cidade ou virou vilão?',
    },
    {
      numero: 6,
      titulo: 'A Noite em que o Carmesim Acendeu',
      duracaoEstimada: '60s',
      ganchoInicial:
        'A cidadela inclinada sobre o abismo de nuvens enquanto centenas de moradores abrem janelas segurando pedaços de pano vermelho.',
      conflitoCentral:
        'Tomás precisa chegar à torre do sino antes que a liga esfrie, enfrentando o esquadrão de elite enviado para impedi-lo.',
      microVirada:
        'Ao aceitar lutar sem ódio, o forro azul-cobalto ilumina todas as costuras do traje na Versão III.',
      cliffhangerFinal:
        'O sino volta a bater dourado... mas um som de resposta grave ecoa lá debaixo das nuvens, mostrando que algo acordou.',
      direcaoDeCamera:
        'Verticalização épica: câmera sobe da multidão carmesim até um plano aberto cinematográfico da cidadela no pôr do sol.',
      perguntaParaComentarios:
        'O que você acha que respondeu ao som do sino lá embaixo das nuvens na Temporada 2?',
    },
  ],
  som: {
    temaMusicalPrincipal:
      'Um motivo melancólico e heróico de 4 notas em violoncelo solo que, quando a armadura é vestida, ganha resposta épica de trompas em tom grave.',
    instrumentacaoAssinatura:
      'Violoncelo acústico cru, percussão de metal batido em bigorna real, fole de forja e coro masculino contido (sem exagero operístico genérico).',
    assinaturaSonoraDoPoder:
      'Não é um laser eletrônico: é o som grave de tecido pesado se esticando seguido pelo clique seco de latão travando e um zumbido quente de forno aceso.',
    usoDoSilencio:
      'Corte 100% da trilha durante 0,8 segundos exatamente antes da revelação do forro cobalto ou da fala decisiva do cliffhanger.',
    direcaoDeVozENarracao:
      'Voz próxima, íntima e firme, com leve rouquidão de contador de histórias ao pé da lareira. Pausas dramáticas reais em vez de leitura apressada.',
  },
  prompts: [
    {
      id: 'roteiro',
      titulo: 'Prompt Mestre de Roteiro (Episódio)',
      ferramentaIdeal: 'Gemini / Claude / ChatGPT',
      objetivo: 'Escrever novos episódios mantendo o mesmo tom literário, ritmo de retenção e regras de mundo.',
      errosBloqueados: 'Bloqueia diálogos expositivos, protagonista invencível, clichês de "escolhido" e falta de gancho nos primeiros 1,5s.',
      promptCompleto: `ATUE COMO: Showrunner e roteirista principal da série vertical "A Ordem da Brasa Azul".

CONTEXTO TRAVADO (NÃO ALTERE):
- Mundo: Cidadela de Valenforja (basalto e latão acima de vales congelados).
- Regra e Custo: A Brasa Azul guarda calor no metal Latão-Cantarino, mas cada uso apaga uma memória sensorial de afeto do portador. Se usada com ódio puro, o forro congela.
- Tom: Profundidade mítica e humanidade de fantasia clássica (sem piadas modernas baratas nem discursos melodramáticos).
- Elenco: Tomás (alfaiate relutante, tique: aperta a fivela diagonal do peito), Helga (antagonista espelho fria, tira a luva antes de sentenciar), Mira (estrategista de rua, gira alfinetes de latão), Mestre Otávio (mentor culpado).
- Paleta visual que guia a cena: Basalto #1C2229 (60%), Carmesim #7D2228 (30%), Latão Solar #C9A255 (10%), Cobalto #1D4C8F (apenas nas ativações de magia/verdade).

TAREFA: Escreva o roteiro decupado segundo a segundo de [DESCREVA AQUI O ACONTECIMENTO], duração 50-60s, formato vertical 9:16 para TikTok.
ESTRUTURA OBRIGATÓRIA:
1. Gancho visual + frase de impacto entre 00:00 e 00:02.
2. Conflito concreto com perda ou risco real.
3. Virada emocional entre 00:25 e 00:35 ligada ao custo da memória ou à química entre os personagens.
4. Cliffhanger nos últimos 4 segundos que obrigue o espectador a ver o próximo episódio.
5. Uma pergunta orgânica de dilema moral para os comentários.

PROIBIDO: frases genéricas ("as trevas se aproximam"), narração que repete o que a imagem já mostra, ou resolver conflitos sem custo.`,
    },
    {
      id: 'personagem',
      titulo: 'Prompt de Concept Art & Consistência de Personagem',
      ferramentaIdeal: 'Midjourney / Flux / Imagen / Nano Banana',
      objetivo: 'Gerar retratos e cenas do personagem mantendo rosto, silhueta e cores idênticos em todos os episódios.',
      errosBloqueados: 'Bloqueia aspecto plástico de IA, excesso de neon ciano/magenta, armadura aleatória e cores desalinhadas.',
      promptCompleto: `Cinematic film still portrait of Tomás, a determined young artisan-hero wearing the signature crimson heavy-wool tailored coat (#7D2228) with structured high collar revealing subtle cobalt blue silk lining (#1D4C8F), articulated brushed antique-brass shoulder armor plates (#C9A255) with authentic scratches and patina, and dark weathered leather harness straps (#4A3122) crossing diagonally across the chest with a three-chevron brass clasp. Setting: dimly lit basalt-and-brass medieval-industrial citadel balcony (#1C2229) above misty frozen pine valleys at golden hour. Lighting: dramatic chiaroscuro tungsten lantern rim light on the right, cool slate-blue atmospheric fog fill on the left. Shot on 50mm anamorphic lens, f/1.8, organic 35mm film grain, visible wool weave texture, realistic skin pores, prestige cinema color grading. Vertical 9:16 composition with upper third breathing room and lower third slightly darker for subtitles. --no neon cyberpunk glow, plastic airbrushed skin, video game HUD, cartoon proportions, text, watermarks, chaotic rainbow colors.`,
    },
    {
      id: 'video',
      titulo: 'Prompt de Vídeo Cinematográfico 9:16',
      ferramentaIdeal: 'Veo / Omni / Runway / Kling',
      objetivo: 'Transformar frames ou ideias em tomadas de vídeo com movimento de câmera físico e coerência cromática.',
      errosBloqueados: 'Bloqueia câmera flutuando sem peso, movimentos acelerados falsos e mudança de cor entre takes.',
      promptCompleto: `Vertical 9:16 prestige cinema shot, 5 seconds, 24fps. Slow deliberate push-in dolly shot toward a young man standing inside a dark basalt stone workshop. He wears a deep crimson heavy wool coat (#7D2228) with brushed antique brass shoulder plates (#C9A255) and dark leather cross straps. With steady fingers he presses the central brass chest clasp; a subtle refined cobalt blue light (#1D4C8F) glows strictly beneath the wool collar lining, illuminating rising dust motes and faint cold breath condensation in the air. Warm flickering amber lantern light cuts across the crimson wool texture from camera-left while deep cool slate shadows (#1C2229) dominate the background. Realistic fabric physics, subtle handheld micro-breathing, anamorphic 35mm film grain, authentic chiaroscuro mood. No morphing armor, no flashy neon explosions, no text overlay, no exaggerated facial distortions.`,
    },
    {
      id: 'traje',
      titulo: 'Prompt de Turnaround do Traje (Merch & Cosplay)',
      ferramentaIdeal: 'Midjourney / Flux / Imagen / Nano Banana',
      objetivo: 'Produzir folha técnica do figurino em frente, lado e costas pronta para modelagem de cosplay, jaqueta ou action figure.',
      errosBloqueados: 'Bloqueia detalhes impossíveis de fabricar, assimetrias acidentais e fundo poluído.',
      promptCompleto: `Professional Hollywood film costume design turnaround sheet showing front view, side profile, and back view of the same tailored fantasy-industrial hero coat on a minimalist neutral matte dark-charcoal studio mannequin (#161619). Exact repeatable construction: knee-length deep crimson felted heavy wool coat (#7D2228) with crisp princess seams, high structured stand collar with hidden deep cobalt blue silk interior lining (#1D4C8F), three-plate articulated brushed antique brass pauldrons (#C9A255) fastened with dark waxed-leather harness straps (#4A3122) crossing in an asymmetric X across the torso, engraved three-chevron brass chest buckle. Crisp studio diffused three-point lighting revealing exact stitching lines, fabric weight, rivets, belt buckles, and subtle metal patina. Orthographic flat perspective suitable for real-world tailoring and 1/6 scale action figure production. No text labels, no watermarks, no glowing magic aura, no background clutter.`,
    },
  ],
};

export interface MethodLayer {
  numero: string;
  nome: string;
  perguntaQueResponde: string;
  seVoceEsquecer: string;
  exemploPratico: string;
}

export const METHOD_LAYERS: MethodLayer[] = [
  {
    numero: '01',
    nome: 'Contexto Macro & Tom',
    perguntaQueResponde: 'Qual é o gênero real, o nível de sofisticação e a emoção central da obra?',
    seVoceEsquecer: 'A IA escolhe o padrão médio da internet: frases melodramáticas e clima de trailer genérico.',
    exemploPratico: 'Fantasia mítica tátil inspirada em cinema 35mm, zero humor moderno barato, peso de herança familiar.',
  },
  {
    numero: '02',
    nome: 'Regra de Mundo + Custo Real',
    perguntaQueResponde: 'O que é possível aqui e qual preço o personagem paga para usar esse poder?',
    seVoceEsquecer: 'Sem custo e limite, o conflito não gera tensão e o protagonista parece um boneco invencível.',
    exemploPratico: 'Cada ativação do traje apaga uma memória térmica de afeto; usado com ódio, o forro congela.',
  },
  {
    numero: '03',
    nome: 'Arquitetura de Personagem',
    perguntaQueResponde: 'Qual é a ferida emocional, a falha fatal e o gesto visual que faz o público se apegar?',
    seVoceEsquecer: 'Saem personagens descartáveis que todo mundo esquece ao rolar o feed.',
    exemploPratico: 'Alguém que só conserta trajes dos outros porque tem medo de vestir o próprio; aperta a fivela antes de mentir.',
  },
  {
    numero: '04',
    nome: 'Silhueta & Merchandising',
    perguntaQueResponde: 'Esse traje é reconhecível na sombra a 50 metros e alguém pagaria para vesti-lo ou colecioná-lo?',
    seVoceEsquecer: 'A IA cria armaduras aleatórias cheias de linhas sem função que ninguém lembraria.',
    exemploPratico: 'Casaco de lã carmesim até o joelho + ombreiras articuladas de latão + emblema simples de três chevrons.',
  },
  {
    numero: '05',
    nome: 'Disciplina Cromática 60-30-10',
    perguntaQueResponde: 'Qual é a proporção exata das cores e o significado emocional de cada código HEX?',
    seVoceEsquecer: 'Ou a IA foca 100% na palavra "cor" e esquece a história, ou despeja neon arco-íris.',
    exemploPratico: '60% Basalto #1C2229, 30% Carmesim #7D2228, 10% Latão #C9A255, Cobalto #1D4C8F apenas na magia.',
  },
  {
    numero: '06',
    nome: 'Motor de Retenção 9:16',
    perguntaQueResponde: 'O que prende o olho em 1,5s e o que força o espectador a assistir ao próximo episódio?',
    seVoceEsquecer: 'Você tem uma história incrível que morre com 300 visualizações por começo lento.',
    exemploPratico: 'Gancho físico nos primeiros 1,5s, micro-virada aos 28s, cliffhanger nos últimos 4s e dilema moral nos comentários.',
  },
  {
    numero: '07',
    nome: 'Lista Negra Anti-Clichê',
    perguntaQueResponde: 'O que a IA está explicitamente PROIBIDA de gerar?',
    seVoceEsquecer: 'Vícios estatísticos do modelo invadem o resultado (pele de plástico, "jornada épica", "trevas chegam").',
    exemploPratico: 'Proibido: neon cyberpunk, pele airbrushed, "escolhido pelo destino", narração que descreve o óbvio.',
  },
];

export const BEFORE_AFTER_COMPARISON = {
  amateurPrompt:
    'Crie um roteiro épico pro TikTok com uma história marcante tipo Senhor dos Anéis e Harry Potter, com trajes vendáveis e cores tão boas quanto Homem de Ferro e Capitão América. As cores são um elemento visual muito importante.',
  amateurFailures: [
    'Hiper-foca em "cores" e descreve o episódio quase inteiro em adjetivos cromáticos vazios.',
    'Copia clichês óbvios ("o escolhido", "um amuleto brilhante", "as sombras estão voltando").',
    'Não define custo do poder, ferida do personagem nem química entre elenco.',
    'Não cria continuidade de episódios nem gancho de 1,5s para vídeo vertical.',
    'Entrega texto genérico impossível de virar figurino real ou coleção vendável.',
  ],
  architectPrompt: `[CAMADA 1 · CONTEXTO] Showrunner de série vertical 9:16 com tom mítico e tátil (cinema 35mm), zero clichês.
[CAMADA 2 · MUNDO & CUSTO] Valenforja: calor armazenado em latão. Custo: cada uso apaga uma memória de afeto. Limite: ódio puro congela o traje.
[CAMADA 3 · ELENCO] Tomás (ferida: medo de herdar o fracasso do pai; tique: aperta a fivela antes de mentir) vs Helga (antagonista espelho).
[CAMADA 4 · TRAJE VENDÁVEL] Casaco de lã carmesim até o joelho + ombreiras de latão de 3 placas + forro oculto cobalto + emblema de 3 chevrons.
[CAMADA 5 · PALETA 60-30-10] 60% Basalto #1C2229 · 30% Carmesim #7D2228 · 10% Latão #C9A255 · Cobalto #1D4C8F só nas revelações.
[CAMADA 6 · RITMO TIKTOK] Gancho visual em 1,5s · conflito concreto · micro-virada aos 28s · cliffhanger nos últimos 4s · pergunta moral.
[CAMADA 7 · PROIBIÇÕES] Bloquear neon, pele plástica, "jornada épica", exposição óbvia e personagens sem falha.`,
  architectWins: [
    'Equilibra cor, roteiro, personagem, figurino e retenção no mesmo peso.',
    'Usa códigos HEX e materiais reais que viram jaqueta, cosplay e action figure.',
    'Cada frase trava a estética em várias IAs diferentes (texto, imagem e vídeo).',
    'Expande automaticamente as dezenas de pilares invisíveis sem você digitar 5.000 palavras.',
  ],
};
