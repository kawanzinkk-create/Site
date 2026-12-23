import type { CanonBlock2Suite } from '../types';

export const ULTIMA_TELA_CANON_BLOCO_2: CanonBlock2Suite = {
  // 01. Ligação pessoal e dramática entre Caio e Henrique
  relacaoCaioHenrique: {
    vinculoNoPassado:
      'Mesma noite descrita no Bloco 1 §09 (seis anos antes do Dia Zero): a mãe de Caio (Márcia Nogueira) era técnica de enfermagem no plantão noturno da mesma ala hospitalar onde Clara, filha de Henrique, morreu durante o apagão de rede. Enquanto Márcia dobrava turnos tentando manter respiradores no manual, Caio — então com 14 anos — esperava no corredor frio com os olhos presos à tela do celular para não ouvir o choro atrás da cortina. Henrique reparou nele naquela madrugada e, semanas depois, indicou Márcia para testar o equipamento inicial do Projeto Contrapeso (que já existia havia dois anos e fora reorientado pelo luto após a morte de Clara).',
    oQueHenriqueSabeDeCaio:
      'Henrique não conhece Caio apenas como "portador da Trama": ele guarda a lembrança daquele garoto encolhido no corredor que preferiu deslizar o dedo no vidro a entrar para segurar a mão da própria mãe exausta. Também sabe do relatório clínico da mãe de Caio sobre suas crises de ansiedade e dependência de validação digital.',
    argumentoPerigoso:
      '"Você me chama de monstro por oferecer um abrigo sem dor, Caio? Eu vi você escolher uma tela na noite em que a minha filha morreu e a sua mãe não aguentava mais ficar de pé. Nós dois só fugimos do mesmo jeito — a diferença é que eu parei de fingir que gostava do corredor."',
    espelhoMoral:
      'Enquanto Henrique transformou o luto em anestesia coletiva para nunca mais sentir falta de ninguém, Caio precisa encarar a culpa silenciosa daquela madrugada para finalmente estar presente no mundo real sem esconder o rosto nem a própria fraqueza.',
  },

  // 02. Ruptura gradual de Téo (6 etapas construídas emocionalmente)
  rupturaGradualTeo: [
    {
      etapa: '01 · O silêncio da estação',
      momento: 'Dia 94 · Ep. 1',
      gatilhoConcreto:
        'Téo ficou quatro segundos para trás segurando a corda para puxar Lina de um trilho solto. Quando chega à caixa, não há módulo para ele — e Caio evita olhar em seus olhos no retorno.',
      pesoInterno: 'Não é inveja imediata: é o desconforto de virar "aquele que ficou de fora" sem ninguém saber como tocar no assunto.',
    },
    {
      etapa: '02 · A piada que não ri mais',
      momento: 'Dia 96 · Ep. 2',
      gatilhoConcreto:
        'Após acertar a junta hidráulica do Polido com a flecha de madeira, os sobreviventes comentam empolgados sobre a Trama e a Escuta de Lina; Davi faz uma brincadeira carinhosa chamando Téo de "nosso apoio de retaguarda".',
      pesoInterno: 'Téo ri por educação, mas passa a guardar a mágoa de ouvir sua coragem tratada como detalhe de apoio.',
    },
    {
      etapa: '03 · Crédito deslocado',
      momento: 'Dias 98–101 · Ep. 3',
      gatilhoConcreto:
        'O desenho de reforço estrutural da Ponte Velha saiu da prancheta de Téo, mas a comunidade agradece publicamente a "muralha de Davi". Quando Téo tenta alertar sobre falhas no portão sul, é interrompido por uma discussão urgente sobre o prisioneiro Polido.',
      pesoInterno: 'Nasce o ressentimento silencioso: ser indispensável nos bastidores deixou de bastar quando os outros quatro ganharam voz própria.',
    },
    {
      etapa: '04 · O primeiro sussurro na madeira',
      momento: 'Dia 103 · Final do Ep. 3',
      gatilhoConcreto:
        'Cansado, com febre baixa e ignorado na roda noturna, Téo tira o celular trincado do forro duplo do casaco técnico e acopla atrás dele a ponte de diodo e bobina do seu rádio de galena. O circuito passivo capta a portadora de baixa potência da Torre — sem inicializar sistema operacional, GPS nem bateria — apenas alimentando o backlight azul fraco e o alto-falante onde a voz gravada de Henrique o chama pelo nome e elogia o cálculo da ponte.',
      pesoInterno: 'A tentação não é poder nem luxo — é finalmente ser enxergado por inteiro por alguém que leu seu trabalho.',
    },
    {
      etapa: '05 · O afastamento em carne viva',
      momento: 'Dias 105–108 · Ep. 4',
      gatilhoConcreto:
        'Durante a negociação com os Errantes, Caio retira o fecho de bronze diante de todos e vira herói moral de novo. Téo discute com Caio em voz baixa à noite ("você nunca pergunta como eu estou, só pede o próximo mapa") e sente culpa ao perceber que não consegue apagar o aparelho.',
      pesoInterno: 'Divide-se entre o amor real aos quatro amigos e a certeza amarga de que dentro da Ponte ele só vai continuar encolhendo.',
    },
    {
      etapa: '06 · A negociação antes da cabine',
      momento: 'Dias 109–110 · Pré-Ep. 5',
      gatilhoConcreto:
        'Téo dobra seu casaco verde-musgo sobre a fogueira apagada — sinal de que não pretende matar ninguém — e encontra emissários da Torre. Ele só aceita pilotar o Colosso sob promessa expressa de Henrique de negociar a rendição pacífica sem massacrar a Ponte.',
      pesoInterno: 'Sua traição é uma escolha humana trágica e iludida: acreditar que pode controlar a força do Sem-Rosto para proteger os amigos que não souberam ouvi-lo.',
    },
  ],

  // 03. Consequências reais do apagão (8 sistemas cotidianos)
  consequenciasApagao: [
    {
      sistema: 'Alimentação',
      comoFunciona:
        'As redes refrigeradas apodreceram nos primeiros 12 dias. No Dia 94, sobrevivem graças a hortas de ciclo curto (feijão, couve, abóbora, mandioca), estoque seco racionado, salga de carne e troca de excedentes com os Lavradores do Sul.',
      conflitoCotidiano: 'Um inverno úmido ou praga local ameaça semanas de fome; o peso das colheitas define quem vota nas assembleias.',
    },
    {
      sistema: 'Água potável',
      comoFunciona:
        'Sem bombas elétricas, os reservatórios altos esvaziaram rápido. Usam captação de chuva em lonas inclinadas, cisternas subterrâneas e filtragem lenta em barris de areia, carvão vegetal e fervura em fogão de barro.',
      conflitoCotidiano: 'Acesso a lenha seca para ferver água vira disputa tão séria quanto comida em dias de chuva contínua.',
    },
    {
      sistema: 'Saneamento',
      comoFunciona:
        'Esgotos pressurizados pararam; bairros altos viraram armadilhas de contaminação. As comunidades organizadas isolam fossas secas com cinza de madeira, mantêm lavadouros longe dos rios de beber e proíbem acampamentos sem escala de limpeza.',
      conflitoCotidiano: 'Quem se recusa a cumprir a rotina sanitária é penalizado ou expulso da ponte para evitar surtos.',
    },
    {
      sistema: 'Medicamentos',
      comoFunciona:
        'Insulina, anestésicos e antibióticos de farmácia acabaram ou venceram rápido — virou moeda de vida ou morte. Ervas medicinais ensinadas por povos originários e idosos aliviam febres e ferimentos leves, mas não substituem cirurgia complexa.',
      conflitoCotidiano: 'É justamente a promessa de remédios estéreis e insulina refrigerada que leva pessoas honestas a baterem na porta da Torre.',
    },
    {
      sistema: 'Doenças',
      comoFunciona:
        'Infecções simples por corte, pneumonia de inverno, diarreia por água mal fervida e dentes inflamados voltam a matar. A Casa das Lanternas Abertas mantém quarentena em anexo separado com máscaras de pano cozido.',
      conflitoCotidiano: 'Medo de contágio gera atritos reais entre o acolhimento e a autopreservação nos portões.',
    },
    {
      sistema: 'Transporte',
      comoFunciona:
        'Avenidas estão travadas por carros modernos imóveis. Mobilidade real acontece a pé, por bicicletas consertadas (oficina de Téo e periferia), carroças leves e balsas de cabo nos rios. Raros veículos antigos a carburador servem apenas como ambulância estratégica.',
      conflitoCotidiano: 'Um trajeto que levava 20 minutos agora custa um dia inteiro de chuva e risco de emboscada.',
    },
    {
      sistema: 'Segurança',
      comoFunciona:
        'Rondas de vigia (como a Ronda das Lanternas) usam turnos curtos de 3 horas, apitos de madeira, sinais táteis/manuais da Roda dos Passos Calmos e arcos ou ferramentas pesadas. Armas de fogo mecânicas existem, mas munição é contada a dedo.',
      conflitoCotidiano: 'O risco cotidiano mais comum não são monstros: são furtos noturnos, desespero e abuso de autoridade nos portões.',
    },
    {
      sistema: 'Organização comunitária',
      comoFunciona:
        'Dinheiro morreu em duas semanas. A Ponte opera por conselhos semanais de representantes de trabalho (horta, lenha, vigia, cuidado, oficina), livro-caixa em papel e troca direta garantida por palavra e reputação.',
      conflitoCotidiano: 'Quem controla a dispensa ou o registro de trocas acumula poder silencioso — criando injustiças novas mesmo sem bancos.',
    },
  ],

  // 04. Lógica estrita dos quatro módulos
  logicaQuatroModulos: {
    porQueApenasQuatro:
      'O Projeto Contrapeso foi desenhado por Henrique para o protocolo padrão de esquadrão urbano de resgate em desabamento: exatamente 4 operacionais de ponta — 1 contenção térmica/impacto (Caio), 1 escuta sísmica para vítimas soterradas (Lina), 1 estabilização ultrassônica de vigas (Davi) e 1 apaziguamento sensorial para choque agudo (Maya). O 5º integrante da equipe real seria sempre o coordenador externo de logística e mapa (o exato papel que Téo já cumpria), sem vaga prevista para interface corporal. Os 4 módulos calibram-se por proximidade imediata no instante em que a caixa é aberta.',
    porQueTeoChegouQuatroSegundosTarde:
      'Na descida à estação técnica alagada, um trilho cedido prendeu a perna da bota de Lina. Enquanto os outros três correram em instinto para segurar a caixa metálica que tombava na água, Téo ficou exatamente quatro segundos atrás iluminando a viga e puxando Lina para fora. Sua ferida é dupla e reforçada: nunca houve um 5º módulo previsto para a logística — e, mesmo que a ordem de proximidade tivesse mudado, ele abriu mão da própria corrida para salvar Lina.',
    porQueNaoHaQuintoModulo:
      'Não existe quinto módulo para fabricar nem recuperar: (1) a matriz de sinterização a frio do Núcleo se autodestrói no instante em que os quatro receptáculos selam sua calibração biométrica por proximidade, impedindo clonagem; (2) o par liga ferro-cobre + resina âmbar só forma ponte neural uma única vez sob choque de estresse; e (3) Henrique abandonou os moldes sobressalentes no incêndio deliberado do laboratório antigo antes de transferir toda sua infraestrutura para a Torre-Semente.',
  },

  // 05. Os quatro protagonistas além dos poderes
  protagonistasAlemDosPoderes: [
    {
      nome: 'Caio Nogueira',
      desejoSemPoder: 'Fazer as pazes com a memória da mãe e descobrir se consegue ficar em um cômodo difícil sem fugir.',
      contradicao: 'Prega coragem de encarar a verdade de rosto aberto, mas esconde dos amigos o tamanho do próprio medo e sua ligação passada com o hospital de Clara.',
      decisaoIndividual: 'No Ep. 4, tira o fecho de bronze diante dos Errantes mesmo contra o conselho de Davi; no Ep. 6, escolhe avançar desarmado até Téo mesmo perdendo a leitura térmica.',
    },
    {
      nome: 'Lina Duarte',
      desejoSemPoder: 'Parar de ser apenas "a que avisa do perigo" e ter direito a errar, descansar e ser escutada sobre sentimentos.',
      contradicao: 'Despreza a falsidade social de antes, mas mente sempre que o zumbido no ouvido piora para não atrasar a patrulha.',
      decisaoIndividual: 'Recusa abandonar um sobrevivente ferido que retarda a fuga no Ep. 2 e, no Ep. 5, é a primeira a confrontar Caio por deixar Téo se isolar sem ninguém bater na porta dele.',
    },
    {
      nome: 'Davi Peixoto',
      desejoSemPoder: 'Provar a si mesmo que não é mais o rapaz que apostava dinheiro da família — deixando algo em pé que dure mais que ele.',
      contradicao: 'Acolhe todo mundo com risada e ensopado quente, mas julga rápido demais quem vacila ou pensa em aceitar a oferta da Torre.',
      decisaoIndividual: 'Na votação da Ponte, vota contra abrigar o Polido capturado — criando um racha moral real com Maya até precisar trabalhar ao lado de desertores na T2.',
    },
    {
      nome: 'Maya Telles',
      desejoSemPoder: 'Gostar do próprio rosto real refletido numa bacia de água fria sem desejar o filtro de antes.',
      contradicao: 'Fala sobre cura e acolhimento, mas às vezes se esconde nas lembranças felizes dos outros para não encarar o vazio de nunca se sentir suficiente sozinha.',
      decisaoIndividual: 'Esconde a dúvida do Polido capturado para salvá-lo de expulsão no Ep. 3 e exige que a Casa das Lanternas Abertas mantenha portas abertas até para quem vestiu branco.',
    },
  ],

  // 06. Amizade cotidiana dos cinco antes do teste extremo
  momentosCotidianosCinco: [
    {
      titulo: 'O café de cevada queimada',
      quando: 'Antes da queda · e recriado no Dia 95',
      cena: 'Téo insiste que torrar cevada em lata de tinta "tem gosto de coisa séria"; Davi faz careta toda manhã e bebe duas canecas mesmo assim só para não perder a aposta de quem aguenta mais quente.',
      oQueProva: 'Eles se provocam com intimidade velha — não são desconhecidos unidos só pelo perigo.',
    },
    {
      titulo: 'A lista dos três nomes idiotas',
      quando: 'Dia 88 (antes do Núcleo)',
      cena: 'Em noites de chuva, os cinco escolhem nomes ridículos para as ruas vazias (ex: "Avenida do Semáforo Morto"). Lina sempre ganha porque nunca ri quando fala a pior bobagem.',
      oQueProva: 'Sobrevivência também tem humor seco e rituais pequenos que mantêm o juízo inteiro.',
    },
    {
      titulo: 'A costura do botão solto',
      quando: 'Dia 91',
      cena: 'Maya remenda a manga rasgada do casaco de Téo com linha terracota torta enquanto ele ensina Caio a dar nó de carga em corda de cânhamo.',
      oQueProva: 'Cuidado físico concreto antecede qualquer discurso sobre irmandade.',
    },
    {
      titulo: 'A briga pelo último pedaço de sabão',
      quando: 'Dia 99',
      cena: 'Davi e Lina discutem sério porque um usou água morna demais lavando o caldeirão; dez minutos depois ambos estão rindo quietos tentando consertar a bica de zinco.',
      oQueProva: 'Atritos cotidianos são humanos e resolvíveis — contrastando com o rancor silencioso que Téo começa a guardar.',
    },
    {
      titulo: 'A fita de bicicleta de 5 anos atrás',
      quando: 'Lembrança partilhada (Ep. 4)',
      cena: 'Caio guarda no bolso o mesmo pino de corrente enferrujado da primeira bicicleta que consertou com Téo na garagem do tio.',
      oQueProva: 'Quando Caio avança até o Colosso no Ep. 6, o vínculo está provado em cena desde cedo.',
    },
  ],

  // 07. Sem divisão moral simplista
  complexidadeMoral: {
    bonsNoCulto: [
      {
        nome: 'Beatriz Sampaio (ex-enfermeira)',
        motivo: 'Atravessou para a Torre porque seu irmão caçula precisava de insulina e suporte respiratório contínuo que a Ponte não conseguia fabricar.',
        gestoHumano: 'Vaza secretamente lotes de antibiótico vencido-mas-estável — conservados em bolsa térmica da câmara refrigerada geotérmica da Torre — na linha de suprimento próxima à mata para que crianças da Ponte sobrevivam ao inverno.',
      },
      {
        nome: 'Sérgio Mendes (Polido da vanguarda)',
        motivo: 'Perdeu a esposa na primeira semana pós-Pulso e só aceitou o exoesqueleto porque não conseguia dormir sem acordar sufocado de luto.',
        gestoHumano: 'No Ep. 5, desvia o disparo do braço hidráulico para o chão ao ver uma mãe segurando uma criança atrás da barreira de madeira.',
      },
      {
        nome: 'Jovens recrutados do abrigo norte',
        motivo: 'Muitos nunca quiseram "guerra": apenas tinham medo real do frio, da fome e de agressões sofridas em acampamentos caóticos fora da Torre.',
        gestoHumano: 'Cuidam de estufas internas e escrevem cartas anônimas em papel que nunca chegam a Henrique.',
      },
    ],
    crueisEntreHumanos: [
      {
        nome: 'Valdemar Braga (encarregado do depósito da Ponte)',
        onde: 'Base da Ponte',
        atitude: 'Esconde latas extras de alimento e dois frascos de antitérmico para trocar por favores, silêncio e influência nas decisões da ronda.',
      },
      {
        nome: 'Bárbara Luz (líder de patrulha radical)',
        onde: 'Base da Ponte / Fronteira',
        atitude: 'Defende expulsar idosos lentos e prender qualquer desertor da Torre "por precaução", usando o medo do inimigo para concentrar comando.',
      },
      {
        nome: 'Grupo de saqueadores do Viaduto Seco',
        onde: 'Estrada sul',
        atitude: 'Humanos 100% analógicos que cobram pedágio abusivo de famílias a pé, provando que desligar o celular não apaga a crueldade humana.',
      },
    ],
  },

  // 08. Motivação e contradições de Henrique Lacerda
  motivacaoHenrique: {
    marcaDeClaraNasDecisoes:
      'Henrique ainda guarda a gravação de áudio de 19 segundos da voz de Clara rindo — o único arquivo pessoal que nunca apaga dos servidores centrais. Ele nunca permite que um Colosso bombardeie um abrigo infantil primeiro e exige que todo recrutado receba prato quente antes do juramento.',
    justificativaInternaPulso:
      'Depois de passar anos vendo planos de redundância hospitalar serem engavetados por lucro, Henrique fez um cálculo brutal: se o sistema continuasse rodando, mataria mais pessoas por negligência, desespero e vazio nas próximas décadas do que o choque único do Pulso Branco. Para ele, a tragédia dos primeiros 15 dias foi um preço finito e terrível por um silêncio definitivo.',
    contradicaoFatal:
      'Para provar que não havia mais crueldade no mundo, ele precisou construir a própria crueldade em forma de torre estéril — e, à medida que sua consciência acoplada erode memórias, ele começa a lembrar dos argumentos de Clara, mas esquece aos poucos o timbre exato do riso dela.',
    porQueSeAproximaDeTeo:
      'Téo não é só uma peça tática: em silêncio, Henrique projeta no engenheiro ignorado o mesmo respeito que gostaria que o mundo tivesse dado ao próprio trabalho antes de Clara morrer.',
  },

  // 09. Regras concretas dos Colossos
  regrasColossos: {
    dimensoesEPeso: '9 metros de altura (~3 andares), 24 toneladas em operação, chassi estrutural revestido por placas de cerâmica composta de porcelana branca com cabine peitoral blindada para 1 piloto.',
    mobilidade:
      'Caminha entre 8 e 14 km/h em asfalto ou terreno firme; reduz para menos de 4 km/h em subidas íngremes e corre risco real de afundar ou travar os tornozelos em lama profunda, escombros soltos ou pontes sem reforço.',
    autonomia:
      'Até 6 horas de marcha/combate intenso por carga térmica (célula trocável de energia geotérmica armazenada apenas na Torre). Sem logística de recarga em campo, um Colosso fica inoperante se for afastado da linha de apoio.',
    resistencia:
      'Cerâmica composta inerte repele flechas de madeira, balas leves e é quimicamente incompatível com a Fusão Estrutural de Davi — além de alta densidade que faz cada passo reverberar até 1,2 km pelo solo para Lina.',
    manutencao:
      'Exige rampa nivelada, guindaste mecânico, 2 técnicos especializados e 4 horas de resfriamento/recalibragem após cada operação pesada. Não pode ser reparado no meio da mata.',
    vulnerabilidades:
      'Juntas hidráulicas expostas atrás dos joelhos, cotovelos e nuca; choque térmico súbito (água fria + calor concentrado) trinca as placas de porcelana; e peso excessivo o torna vulnerável ao colapso estrutural calculado do piso.',
    custoDeOperacao:
      'Cada mobilização consome grande parte da energia de reserva e exige meses de sinterização de cerâmica nova. Por isso, na Temporada 1, Henrique desloca apenas 1 Colosso escoltado por 6 Polidos — nunca um exército de gigantes.',
  },

  // 10. Linha temporal oficial
  linhaTemporal: [
    { marco: '-8 anos', periodo: 'Antes do Dia Zero', evento: 'Henrique Lacerda lidera o início do Projeto Contrapeso (4 interfaces biométricas de resgate urbano).' },
    { marco: '-6 anos', periodo: 'Antes do Dia Zero', evento: 'Colapso elétrico hospitalar causa a morte de Clara (9 anos). Mesma noite do Bloco 1 §09: Márcia (mãe de Caio) trabalha no plantão; Caio (14) espera no corredor preso ao celular. O luto reorienta o Projeto Contrapeso já existente para resgate sem rede elétrica.' },
    { marco: '-5 anos', periodo: 'Antes do Dia Zero', evento: 'Investidores cancelam o Contrapeso por falta de retorno financeiro. Henrique esconde o protótipo na estação técnica desativada do metrô.' },
    { marco: '-2 anos', periodo: 'Antes do Dia Zero', evento: 'Henrique sequestra o controle da Torre-Semente (projeto climático), inicia o revestimento em cerâmica branca e sela deliberadamente a caixa do Contrapeso em chumbo.' },
    { marco: 'Dia Zero', periodo: 'Terça-feira, 21h14', evento: 'Disparo do Pulso Branco. Microcircuitos civis queimam em menos de 40 segundos no planeta inteiro.' },
    { marco: 'Dias 1–15', periodo: 'Fase de Luto Global', evento: 'Quedas aéreas, colapso de UTIs sem gerador manual, pânico e perdas em massa.' },
    { marco: 'Dias 16–45', periodo: 'Fim do Dinheiro', evento: 'Saldos digitais evaporam, papel-moeda perde lastro; surgem trocas diretas, hortas de emergência e primeiros grupos de bairro.' },
    { marco: 'Dias 46–93', periodo: 'Os Três Meses', evento: 'Os cinco amigos sobrevivem juntos graças aos mapas, consertos de bicicleta e rádio de galena rudimentar de Téo.' },
    { marco: 'Dia 94', periodo: 'Sexta-feira · Ep. 1', evento: 'Descoberta do Núcleo de Âmbar-Ferro na estação alagada. Téo fica 4s atrás ajudando Lina. Primeiro pulso indutivo da Torre acorda os motores de vibração.' },
    { marco: 'Dias 95–108', periodo: 'Eps. 2–4', evento: 'Encontro com o batedor Polido, construção da Base da Ponte na antiga Ponte Velha, adoção do nome Os Despertos da Ponte, acordo com os Errantes e saída noturna de Téo.' },
    { marco: 'Dias 109–112', periodo: 'Eps. 5–6', evento: 'Avanço de 1 Colosso (9 m) + 6 Polidos, hesitação dominó via Maya, duelo na chuva, rachadura do fecho de bronze-obsidiana e mobilização dos hangares auxiliares da Torre.' },
  ],

  // 11. Evolução funcional, visual e narrativa dos trajes
  evolucaoFuncionalTrajes: [
    {
      estagio: 'Casaco I · Oficina',
      mudancaFuncional: 'A Trama protege apenas punhos e antebraços com resposta lenta; sem reforço térmico nem redistribuição de ombros.',
      mudancaVisual: 'Lona verde-musgo desgastada, painel de lã terracota costurado à mão, fendas estreitas por onde a malha cobre-grafite emerge.',
      gatilhoNarrativo: 'Improviso pós-descoberta (Eps. 1–2): Caio ainda depende totalmente de instinto e do apoio direto de Téo.',
      custoOuSacrificio: 'Qualquer golpe lateral no tronco ou ombro ainda machuca de verdade; retrai por 3s no pânico agudo.',
    },
    {
      estagio: 'Casaco II · Ponte',
      mudancaFuncional: 'Ombros articulados completos em colmeia hexagonal permitem absorver quedas e impactos frontais melhores, mais forro interno de lã para o inverno.',
      mudancaVisual: 'Ombreiras foscas bem definidas, alça diagonal de couro reforçada segurando o fecho-gatilho de bronze-obsidiana (~180 g) e costuras aparentes feitas na comunidade.',
      gatilhoNarrativo: 'Construção coletiva (Eps. 3–5): costurado na Casa das Lanternas Abertas e calibrado por Davi e Téo antes da ruptura.',
      custoOuSacrificio: 'Mais pesado para correr; exige pausa de 20 min após 12 min contínuos em combate para dissipar calor nos antebraços.',
    },
    {
      estagio: 'Casaco III · Égide',
      mudancaFuncional: 'Realoca a massa traseira dos ombros e da parte superior das costas para formar um escudo frontal articulado no tórax e antebraços — mesmos 1,4 kg físicos.',
      mudancaVisual: 'Frente fortemente escamada em cobre-grafite fosco, costas visivelmente nuas apenas em lona encerada e rosto totalmente descoberto.',
      gatilhoNarrativo: 'Clímax contra o Colosso (Ep. 6): nasce da necessidade de avançar de frente sem matar Téo lá dentro, mesmo depois do fecho rachar.',
      custoOuSacrificio: 'Vulnerabilidade total nas costas e perda de velocidade fina/leitura térmica após a trinca no fecho-gatilho.',
    },
  ],

  // 12. Identidade própria das 5 comunidades
  comunidades: [
    {
      nome: 'Base da Ponte (Os Despertos da Ponte)',
      costumes: 'Roda diária de fogueira ao pôr do sol, livro-caixa em voz alta às sextas e Ronda das Lanternas nos portões.',
      arquitetura: 'Abrigos de madeira e lona encerada apoiados entre os arcos da antiga Ponte Velha, com passarelas inferiores e fornos de barro.',
      economia: 'Oficina mecânica, ferraria de Davi, captação de chuva e intermediação de trocas entre serra e cidade.',
      conflitoInterno: 'Tensão entre a ala acolhedora e os pragmáticos duros (como Valdemar e Bárbara) que controlam racionamento e vigia.',
      identidadeVisual: 'Verde-musgo, terracota, cobre fosco e círculo aberto pintado em ocre nos pilares.',
    },
    {
      nome: 'Casa das Lanternas Abertas',
      costumes: 'Lanterna de óleo acesa na janela toda noite indicando porta segura; recepção de desertores com sopa quente e escuta antes de qualquer pergunta.',
      arquitetura: 'Antigo casarão do centro adaptado com rampas de madeira (junto à Roda dos Passos Calmos), ateliê de costura comunitária e anexo separado de quarentena.',
      economia: 'Confecção de casacos de inverno, remendos, cuidados de saúde básica, música ao vivo e mediação de conflitos familiares.',
      conflitoInterno: 'Exaustão de recursos e resistência de vizinhos conservadores por acolher ex-Polidos arrependidos.',
      identidadeVisual: 'Luz âmbar de vidro colorido, tecidos remendados coloridos e fachadas preservadas sem símbolos militares.',
    },
    {
      nome: 'Os Lavradores do Sul',
      costumes: 'Calendário guiado por lua e chuva, pacto de nunca negociar sementes puras por armas e hospitalidade condicionada a um turno de roça.',
      arquitetura: 'Galpões de alvenaria ventilada, moinhos de água manuais e estufas de lona translúcida reaproveitada.',
      economia: 'Principal polo agrícola da região (grãos, tubérculos, óleos vegetais e conserva salgada).',
      conflitoInterno: 'Parte das famílias teme se aproximar da Ponte por achar que os dons do Núcleo atraem o Colosso para as plantações.',
      identidadeVisual: 'Linho cru, palha seca, barro ocre e chapéus largos marcados por fita vermelha escura.',
    },
    {
      nome: 'Os Escaladores de Vidro',
      costumes: 'Votos silenciosos antes de descer fachadas; mapas desenhados a giz nos andares superiores e troca rápida via tirolesas de cabo.',
      arquitetura: 'Plataformas suspensas nos últimos andares de arranha-céus secos, pontes de corda entre torres e cisternas nos telhados.',
      economia: 'Resgate de peças mecânicas, vidros, tecidos técnicos, cobre solto e vigia aérea da região.',
      conflitoInterno: 'Desprezam quem vive no térreo como lento e cobram taxas altas por medicamentos raros resgatados em prédios antigos.',
      identidadeVisual: 'Cinza-grafite, cintas de escalada amarelas desbotadas e luvas de couro costuradas com reforço.',
    },
    {
      nome: 'Os Errantes de Pedra',
      costumes: 'Proibição severa de eletrônica e implantes, fogueiras cobertas em covas de barro e julgamento por prova física (como pousar o fecho no chão).',
      arquitetura: 'Acampamentos móveis camuflados sob copa fechada com tendas de lona molhada, paliçadas baixas de tronco e trilhas sem rastro.',
      economia: 'Caça controlada, plantas medicinais, arcos artesanais, cordoaria de fibra natural e guiagem por mata.',
      conflitoInterno: 'Geração mais jovem debate se recusar toda aliança com a Ponte não vai condená-los ao isolamento diante da Torre.',
      identidadeVisual: 'Lã escura, casca de árvore, couro cru e três riscos paralelos queimados em madeira.',
    },
  ],

  // 13. A Última Tela como contradição central
  significadoUltimaTela: {
    papelDramatico:
      'O celular trincado escondido por Téo no forro duplo do casaco técnico é o único aparelho de consumo mantido aceso por Henrique dentro da Base da Ponte — não por acaso, mas como ponte direta com o coração mais solitário do grupo.',
    contradicaoCentral:
      'A humanidade da Ponte jura odiar as telas e recolhe aparelhos para derreter, mas ainda esconde uma única tela no forro quente do casaco na esperança de ser ouvida, elogiada e aliviada da dor. "A Última Tela" não é o inimigo — é o espelho da nossa recusa em ficar sozinhos no escuro.',
    evolucaoDoObjeto:
      'T1: tentação secreta de Téo e ponte com Henrique -> T2: prova de culpa e arma de comunicação usada pelos Despertos para ler sinais falsos -> T3: desligada fisicamente por Téo ao lado de Caio no instante em que escolhem continuar sem garantias.',
  },

  // 15. Destinos planejados (T1 → T3)
  destinosPersonagens: [
    {
      nome: 'Caio Nogueira',
      decisaoIrreversivel: 'Na T3, desliga permanentemente o protocolo central da Trama junto com a câmara de Henrique — abrindo mão da própria vantagem física para que nenhum poder semelhante reste para um novo tirano.',
      perdaOuCusto: 'Carrega cicatriz permanente no ombro e perde para sempre a nanomalha.',
      reconciliacao: 'Encara a memória de Márcia e de Clara sem fugir; faz paz real com Téo ao voltar a ser apenas dois amigos consertando coisas juntos.',
      destinoFinalT3: 'Sobrevive como construtor e mensageiro comum entre a Ponte e os Lavradores do Sul, de rosto aberto e sem emblema de herói.',
    },
    {
      nome: 'Téo Amaral',
      decisaoIrreversivel: 'Após sair da cabine do Colosso no fim da T1, confessa publicamente sua traição na Ponte e entrega o celular trincado como prova — perdendo o posto de confiança por meses antes de reconquistá-lo.',
      perdaOuCusto: 'Convive com o peso irreversível de ter quase destruído o próprio lar e fica com a mão direita marcada pela trinca do visor.',
      reconciliacao: 'Na T3, é o único capaz de abrir o acesso mecânico subterrâneo da Torre-Semente, salvando Caio e desligando "a última tela" com as próprias mãos.',
      destinoFinalT3: 'Sobrevive como engenheiro-chefe das rotas entre as comunidades — finalmente respeitado sem precisar de armadura.',
    },
    {
      nome: 'Lina Duarte',
      decisaoIrreversivel: 'Na T2, realiza uma leitura sísmica prolongada além do limite para avisar a evacuação dos Lavradores do Sul durante um deslizamento provocado pela Torre.',
      perdaOuCusto: 'Sofre perda auditiva permanente no ouvido esquerdo — aprendendo a usar a linguagem tátil da Roda dos Passos Calmos no dia a dia.',
      reconciliacao: 'Perdoa a si mesma por não conseguir ouvir tudo e descansa de verdade quando o módulo se apaga na T3.',
      destinoFinalT3: 'Lidera as escolas de leitura de solo e navegação natural junto aos anciãos originários.',
    },
    {
      nome: 'Davi Peixoto',
      decisaoIrreversivel: 'Na defesa da Base da Ponte na T2, segura uma viga em colapso até quase necrosar os dedos para permitir a retirada de desertores Polidos que ele antes recusava acolher.',
      perdaOuCusto: 'Fica com mobilidade reduzida permanente em dois dedos da mão esquerda — aposentando a fusão forçada.',
      reconciliacao: 'Supera o ódio pelos recrutados da Torre ao trabalhar lado a lado com Sérgio e Beatriz.',
      destinoFinalT3: 'Ganha o respeito que sempre buscou construindo a nova rede de pontes e moinhos reais — desta vez sem culpa do passado.',
    },
    {
      nome: 'Maya Telles',
      decisaoIrreversivel: 'Na T3, já fisicamente dentro da câmara central a menos de 12 metros do corpo biológico imóvel de Henrique, usa sua última projeção para oferecer a ele não uma ilusão, mas a memória real de Caio ouvindo sua mãe — permitindo que Henrique enxergue o custo de sua obsessão.',
      perdaOuCusto: 'Fica com sensibilidade severa à luz forte por meses após a sobrecarga final.',
      reconciliacao: 'Deixa de fugir para memórias antigas e constrói uma relação sincera e imperfeita no presente dentro da Casa das Lanternas Abertas.',
      destinoFinalT3: 'Torna-se cuidadora, narradora e guardiã da memória oral das comunidades.',
    },
    {
      nome: 'Henrique Lacerda (O Sem-Rosto)',
      decisaoIrreversivel: 'Ao perceber na T3 que sua consciência acoplada já perdeu quase todas as lembranças reais do riso de Clara, escolhe interromper o protocolo de retaliação dos drones em vez de queimar a Ponte.',
      perdaOuCusto: 'Seu corpo debilitado não sobrevive à desconexão total da câmara central.',
      reconciliacao: 'Pede perdão apenas uma vez — não ao mundo, mas a Caio — antes que a Torre apague seu halo azul-vidro.',
      destinoFinalT3: 'Morre como humano pela primeira vez em anos, ouvindo o vento real entrar pela janela aberta.',
    },
  ],

  // 17. Hierarquia oficial de informações
  hierarquiaCanon: [
    {
      nivel: 'inquebravel',
      regra: 'Sem controle biológico / sem magia mental',
      detalhe: 'Henrique só comanda microcircuitos na frequência do Pulso Branco; madeira, lã, pedra e carne humana nunca são hackeadas nem hipnotizadas.',
    },
    {
      nivel: 'inquebravel',
      regra: 'Conservação de massa e custo fisiológico',
      detalhe: 'A Trama tem exatamente 1,4 kg (antebraços/ombros); o fecho (~180 g) é apenas gatilho. Todos os 4 dons têm limite quantitativo e penalidade física.',
    },
    {
      nivel: 'definitivo',
      regra: 'Linha temporal oficial & ligação Caio–Henrique',
      detalhe: 'Pulso Branco no Dia Zero, descoberta do Núcleo no Dia 94, mágoa gradual de Téo e ligação hospitalar Márcia/Clara/Caio/Henrique.',
    },
    {
      nivel: 'definitivo',
      regra: 'Regras dos Colossos e hierarquia da Torre',
      detalhe: 'Colosso = mecha 9 m / 24 t / 6 h autonomia / 1 unidade na T1; Polido = exoesqueleto de infantaria; Culto da Tela = civis.',
    },
    {
      nivel: 'planejado',
      regra: 'Arcos completos de T2 e T3 (sujeitos a ajuste fino de ritmo)',
      detalhe: 'Alianças com Lavradores do Sul e Escaladores de Vidro, perda auditiva parcial de Lina, dedos marcados de Davi e desligamento final da Trama e da câmara central.',
    },
    {
      nivel: 'aberto',
      regra: 'Expansões futuras ainda NÃO aprovadas como cânone',
      detalhe: 'Existência de outras Torres fora do continente, destino de cidades costeiras, origem detalhada da família de Beatriz e possíveis romances específicos entre protagonistas.',
    },
  ],

  // 18. Encerramento da Temporada 3 & preparação do sacrifício da Trama
  encerramentoT3: {
    preparacaoEmocionalT1:
      'Desde o Ep. 1, a Trama é apresentada como muleta dupla: salva vidas, mas também empurra Caio para a solidão de achar que precisa carregar todo mundo sozinho e agrava a rachadura com Téo.',
    preparacaoT2:
      'Na T2, os outros módulos começam a cobrar preço permanente (audição de Lina, mãos de Davi, luz para Maya). Caio percebe que enquanto depender do metal para ser corajoso, nunca saberá quem é sem ele — assim como os Polidos dependem do capacete.',
    atoFinalDaTrama:
      'Na câmara central da Torre-Semente, o desligamento definitivo da frequência que mantém Henrique acoplado exige sobrecarga reversa nos 4 módulos do Projeto Contrapeso. Não existe "atalho" para manter o poder e apagar o inimigo.',
    resolucaoFilosoficaEPessoal:
      'Ao desligar a Trama ao lado de Téo — que desliga o celular trincado no mesmo gesto —, Caio prova a Henrique que a humanidade consegue ficar na sala fria sem fugir para uma tela nem se esconder atrás de uma armadura. Henrique morre ouvindo o vento entrar; o conflito filosófico e pessoal fecha no mesmo respiro.',
  },
};
