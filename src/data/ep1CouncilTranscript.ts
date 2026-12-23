export type CouncilVote = 'aprovar' | 'aprovar_com_ressalvas' | 'bloquear';

export interface CouncilEntry {
  agentId: string;
  agentName: string;
  especialidade: string;
  executadoEm: string;
  modelId: string;
  duracaoMs: number;
  tokensEstimados: number;
  scriptVersion: string;
  scriptSha256: string;
  voto: CouncilVote;
  leuVersaoConfirmacao: string;
  falaNoChat: string;
  objecoesConcretas: string[];
  evidenciasCitadas: string[];
  mudancaExigidaOuAprovada: string;
}

export interface CouncilRound {
  round: number;
  label: string;
  executadoEm: string;
  modelId: string;
  scriptVersion: string;
  scriptSha256: string;
  summary: {
    aprovar: number;
    aprovar_com_ressalvas: number;
    bloquear: number;
  };
  entries: CouncilEntry[];
}

export interface Ep1CouncilTranscript {
  episodio: string;
  versaoInicial: string;
  sha256Inicial: string;
  versaoFinal: string;
  sha256Final: string;
  notaMetodologica: string;
  correcoesAplicadas: string[];
  rodada1: CouncilRound;
  rodada2: CouncilRound;
}

export const EP1_COUNCIL_TRANSCRIPT: Ep1CouncilTranscript = {
  "episodio": "Ep. 01 — O Último Minuto de Bateria",
  "versaoInicial": "v1.0-draft",
  "sha256Inicial": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
  "versaoFinal": "v2.0-consensus",
  "sha256Final": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
  "notaMetodologica": "Execução real de 2 rodadas via API Gemini (@google/genai / interactions.create) usando os 14 agentes registrados em server/agentsRegistry.ts. Na Rodada 1, Showrunner, Roteirista e Editor Literário rodaram em gemini-helium; após limite diário Free Tier (20 req/dia) em gemini-helium, os demais 11 agentes da R1 e todos os 14 agentes da R2 rodaram em gemini-3.5-flash-lite. O Pesquisador IA tentou Google Search Grounding (retornou HTTP 429 de cota nesta chave Free Tier) e concluiu sua checagem sobre consistência interna do roteiro e risco de artefato UI no Kling AI.",
  "correcoesAplicadas": [
    "1. E1-S13 (Showrunner, Roteirista, Editor Literário, Ação): VO reescrita em 1ª pessoa seca (\"A coisa fechou nos meus braços antes de eu soltar o ar.\"), jargão \"nanomalha viva de cobre e grafite\" removido da narração, grafia corrigida (\"micro-escames\" → \"microescamas\") e micro-vapor/tensão nos punhos adicionado para sinalizar o custo físico real (12 min antes do resfriamento).",
    "2. E1-S14 e E1-S15 (Showrunner, Roteirista, Editor Literário, Produtor, Diversidade): Causalidade corrigida! E1-S14 agora mostra Téo erguendo o trilho e Lina se soltando para alcançar o 4º módulo ANTES da selagem. E1-S15 virou o triptych dos 3 dons com verbos sensoriais concretos (\"Ela sentiu a água vibrar. O Davi travou o ferro frio. A Maya cheirou a própria casa.\") e bordas grossas em tinta preta (THICK SOLID BLACK INK GUTTER BORDERS) + instrução de gerar 3 clipes separados no Kling AI se houver bleed.",
    "3. E1-S16 (Diversidade): Direção e keyframe reforçam a mão calejada e fatigada de quem sustentou o grupo por 3 meses, ombros caídos e atuação digna/contida (zero cara de inveja infantil).",
    "4. E1-S19 (Editor Literário): Clichê de trailer substituído por frase concreta (\"Quando a gente subiu a escada, a cidade inteira parou de respirar.\").",
    "5. E1-S21 (Roteirista, Editor Literário, Produtor, Pesquisador): Jargão \"pulso indutivo\" removido da VO (\"E dentro do casaco dele, a tela morta... tremeu uma vez.\"); prompt reforça vidro 100% preto opaco sem luz própria e regra obrigatória de inspeção quadro a quadro + máscara preta no CapCut.",
    "6. E1-S22 (Showrunner): \"fogueira atrás\" corrigido para \"tocha do grupo atrás\" (coerente com a saída do metrô ao anoitecer).",
    "7. E1-S23 (Showrunner, Roteirista): Tese prematura de trailer removida; substituída por gancho misterioso em 1ª pessoa (\"A gente achava que tinha ganhado uma chance. Mal sabia quem deixou aquela caixa ali.\") que preserva a descoberta dos Eps. 2 e 3.",
    "8. Regras de Produção / Eps. 2–3 (Psicólogo, Worldbuilding, Ação): Notas explícitas adicionadas às Regras de Áudio & Edição para garantir lealdade ambivalente gradual de Téo, custo físico da Trama e custo logístico real dos antibióticos de Beatriz nos próximos episódios."
  ],
  "rodada1": {
    "round": 1,
    "label": "RODADA 1 (LEITURA CRÍTICA INICIAL)",
    "executadoEm": "2026-12-22T15:22:53.207Z",
    "modelId": "gemini-helium",
    "scriptVersion": "v1.0-draft",
    "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
    "summary": {
      "aprovar": 5,
      "aprovar_com_ressalvas": 8,
      "bloquear": 1
    },
    "entries": [
      {
        "agentId": "showrunner",
        "agentName": "Showrunner IA",
        "especialidade": "Visão macro, arco dramático e coerência global",
        "executadoEm": "2026-12-22T15:17:33.877Z",
        "modelId": "gemini-helium",
        "duracaoMs": 30524,
        "tokensEstimados": 15816,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "bloquear",
        "leuVersaoConfirmacao": "Li v1.0-draft (SHA-256 8aa8f8a6...ea7e), incluindo E1-S13 ('O Núcleo escolheu o Caio: nanomalha viva de cobre e grafite.'), E1-S14 e E1-S15 ('Lina se soltou e correu na frente.'), E1-S21 (celular morto com tela preta vibrando uma única vez) e E1-S23 ('A guerra não é contra monstros. É contra quem ainda prefere o conforto da tela.').",
        "falaNoChat": "A espinha dorsal do piloto funciona muito bem: o gancho do Dia 0 com Márcia, a rachadura silenciosa de Téo em E1-S16 e o pulso sem tela em E1-S21 têm força de série global. Mas bloqueio o avanço para geração no Kling nesta versão porque o clímax do metrô está fora de ordem, Caio quebra o próprio POV no despertar e E1-S23 entrega de graça a virada temática que pertence aos Eps. 2 e 3. Corrijam esses três pontos cirúrgicos e trazemos v1.1 para aprovação.",
        "objecoesConcretas": [
          "Ordem causal quebrada no clímax do metrô (E1-S14 e E1-S15): E1-S14 já mostra Lina despertando a Ressonância antes de E1-S15 narrar que ela se soltou e correu na frente, e o quadro de E1-S15 exibe apenas a caixa já apagada, esfriando a tensão moral da chegada atrasada de Téo.",
          "Tese prematura em E1-S23: a fala sobre lutar contra 'quem ainda prefere o conforto da tela' funciona como texto de trailer e queima a descoberta dramática dos Eps. 2 e 3 antes de existir qualquer Polido, capacete ou oferta de Henrique em cena.",
          "Quebra de POV e tom em E1-S13: a Regra 1 trava narração em 1ª pessoa seca (confirmada por Caio em E1-S01 e E1-S03), mas no próprio despertar ele pula para 3ª pessoa enciclopédica ('O Núcleo escolheu o Caio: nanomalha viva de cobre e grafite.'), afastando o espectador do choque físico dele."
        ],
        "evidenciasCitadas": [
          "E1-S14 / E1-S15: o keyframe de E1-S14 já traz Lina com 'subtle concentric amber vibration rings' sob a mão antes de E1-S15 dizer 'Lina se soltou e correu na frente', cuja ação visual mostra apenas 'all four hexagonal slots are now locked dark and sealed shut'.",
          "E1-S23: fala literal 'A guerra não é contra monstros. É contra quem ainda prefere o conforto da tela.' sem nenhum antagonista ou membro do Culto da Tela apresentado no episódio.",
          "E1-S01 vs E1-S13: o episódio abre em 1ª pessoa ('Eu achei que a minha bateria tinha acabado em um por cento.') e salta para 3ª pessoa em E1-S13 ('O Núcleo escolheu o Caio: nanomalha viva de cobre e grafite.')."
        ],
        "mudancaExigidaOuAprovada": "Reordenar E1-S14 e E1-S15 mostrando Lina se soltando e alcançando o 4º módulo antes do selamento, reescrever E1-S13 em 1ª pessoa seca (sem jargão técnico), trocar a tese de E1-S23 por uma frase de ameaça imediata que preserve o mistério para os Eps. 2 e 3 e trocar 'fogueira atrás' por 'tocha/lanterna' na ação de E1-S22."
      },
      {
        "agentId": "roteirista",
        "agentName": "Roteirista Profissional IA",
        "especialidade": "Cenas, diálogos, conflitos, viradas e ritmo dramático",
        "executadoEm": "2026-12-22T15:18:01.723Z",
        "modelId": "gemini-helium",
        "duracaoMs": 27845,
        "tokensEstimados": 16571,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar_com_ressalvas",
        "leuVersaoConfirmacao": "Li a v1.0-draft do Ep. 01 (24 cortes, 54s), conferindo E1-S13 ('O Núcleo escolheu o Caio: nanomalha viva de cobre e grafite.'), E1-S15 ('Lina se soltou e correu na frente.'), E1-S21 ('Um pulso indutivo fez todo celular morto... vibrar uma vez.') e E1-S23 ('A guerra não é contra monstros. É contra quem ainda prefere o conforto da tela.').",
        "falaNoChat": "A espinha dramática funciona bem: o gancho E1-S01 a E1-S03, o bate-bola seco de E1-S06/S07, o silêncio de 1s em E1-S16 e o celular morto vibrando sem acender em E1-S21 têm força real. Mas não travo a v1.0-draft para locução e geração Kling antes de corrigir três vícios de roteiro: a quebra para 3ª pessoa com exposição técnica em E1-S13/S21, o furo de causalidade entre E1-S14 e E1-S15 e a tese de trailer em E1-S23. Enxugando essas falas para voz seca de quem viveu o Dia 94 e alinhando ação e imagem na saída da Lina, o piloto fecha afiado.",
        "objecoesConcretas": [
          "E1-S13/S14/S15 (quebra de POV, exposição redundante e erro de causalidade): a narração abandona a 1ª pessoa ('escolheu o Caio') e explica ficha técnica já visível no quadro ('nanomalha viva de cobre e grafite'); em E1-S14 Lina já desperta seu dom antes de E1-S15 dizer 'Lina se soltou e correu na frente', enquanto o keyframe de E1-S15 mostra apenas a caixa fechada — sem mostrar Téo liberando ela a tempo.",
          "E1-S23 (tese explícita fora de POV): 'A guerra não é contra monstros. É contra quem ainda prefere o conforto da tela.' soa como slogan de pitch, antecipa um conflito que Caio não conhece no Dia 94 e dissipa a tensão silenciosa conquistada em E1-S21 e E1-S22.",
          "E1-S21 (jargão técnico quebrando a voz de fogueira): a direção visual está certa (tela preta e vibração única), mas 'pulso indutivo' lê como texto de bíblia de produção em vez de narração seca em 1ª pessoa — o termo técnico deve sair da VO."
        ],
        "evidenciasCitadas": [
          "E1-S13, E1-S14 e E1-S15: E1-S13 narra em 3ª pessoa ('O Núcleo escolheu o Caio: nanomalha viva de cobre e grafite.'), E1-S14 já mostra 'A Lina ouviu o chão.' e E1-S15 promete 'Lina se soltou e correu na frente.' embora o prompt visual descreva apenas 'All four hexagonal slots are now locked dark and sealed shut'.",
          "E1-S21: 'Um pulso indutivo fez todo celular morto... vibrar uma vez.' destoa do tom humano e próximo de E1-S05 ('a gente voltou pro frio').",
          "E1-S23: 'A guerra não é contra monstros. É contra quem ainda prefere o conforto da tela.' verbaliza literalmente o conflito filosófico logo após o forte close dividido âmbar/azul de E1-S22."
        ],
        "mudancaExigidaOuAprovada": "Reescrever E1-S13 em 1ª pessoa seca sem descrever a armadura, alinhar texto e keyframe de E1-S14 e E1-S15 para mostrar Lina escapando pelo esforço de Téo antes de selar o 4º módulo, trocar 'pulso indutivo' em E1-S21 por percepção física concreta e cortar o sermão temático de E1-S23 em favor de uma linha seca e misteriosa."
      },
      {
        "agentId": "editor_literario",
        "agentName": "Editor Literário IA",
        "especialidade": "Estilo, precisão lexical, anti-genérico e limpeza de prosa",
        "executadoEm": "2026-12-22T15:19:13.083Z",
        "modelId": "gemini-helium",
        "duracaoMs": 18849,
        "tokensEstimados": 15232,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar_com_ressalvas",
        "leuVersaoConfirmacao": "Li a v1.0-draft (SHA-256 8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e), conferindo os cortes E1-S01 ('Eu achei que a minha bateria tinha acabado em um por cento.'), E1-S13 ('O Núcleo escolheu o Caio: nanomalha viva de cobre e grafite.') e E1-S19 ('Lá fora... algo que não devia existir acordou.').",
        "falaNoChat": "O esqueleto dramático do Ep. 01 está firme, com ótimos concretos na abertura (cevada em lata de tinta, 4 segundos tarde, celular vibrando apagado). Mas a prosa derrapa no meio: troca a 1ª pessoa confessional por voz de ficha técnica e deixa passar um clichê de trailer antes da Torre. Com um corte cirúrgico em quatro linhas de narração e ajuste de ordem em E1-S14/E1-S15, o roteiro sobe de patamar.",
        "objecoesConcretas": [
          "Quebra de POV e jargão frio na narração: o texto abre em 1ª pessoa íntima do Caio em E1-S01, mas salta para 3ª pessoa expositiva com vocabulário de manual técnico em E1-S13 ('nanomalha viva de cobre e grafite') e E1-S21 ('pulso indutivo'), quebrando o tom de conversa na fogueira.",
          "Abstração e clichê de trailer em viradas-chave: em E1-S14, 'despertou memórias' perde força perto dos verbos físicos de Lina e Davi; em E1-S19, 'algo que não devia existir acordou' é fórmula gasta que enfraquece o suspense concreto da Torre.",
          "Inversão temporal na cena do trilho e erro de grafia: E1-S14 já anuncia os dons despertos de Lina, Davi e Maya antes de E1-S15 dizer 'Lina se soltou e correu na frente', embaralhando causa e efeito; além disso, o SFX de E1-S13 traz 'micro-escames' em vez de 'microescamas'."
        ],
        "evidenciasCitadas": [
          "E1-S01 vs. E1-S13 e E1-S21: salto de 'Eu achei que a minha bateria tinha acabado em um por cento.' para 'O Núcleo escolheu o Caio: nanomalha viva de cobre e grafite.' e 'Um pulso indutivo fez todo celular morto... vibrar uma vez.' (além do erro lexical 'micro-escames' no campo Áudio/SFX de E1-S13).",
          "E1-S14 e E1-S19: contraste entre concretude e abstração em 'A Maya despertou memórias.' e uso de clichê em 'Lá fora... algo que não devia existir acordou.'",
          "E1-S14 para E1-S15: ordem invertida entre 'A Lina ouviu o chão. O Davi selou o aço. A Maya despertou memórias.' e 'Lina se soltou e correu na frente.'"
        ],
        "mudancaExigidaOuAprovada": "Reescreva E1-S13, E1-S14, E1-S19 e E1-S21 mantendo um único POV consistente e trocando jargões e clichês por detalhes sensoriais concretos, corrija a ordem causal entre E1-S14 e E1-S15 e ajuste 'micro-escames' para 'microescamas' em E1-S13."
      },
      {
        "agentId": "continuidade",
        "agentName": "Especialista em Continuidade",
        "especialidade": "Cronologia, idades, locais, regras do universo e estado de objetos",
        "executadoEm": "2026-12-22T15:20:00.311Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 22187,
        "tokensEstimados": 17204,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Leitura confirmada dos blocos de decupagem e locks visuais, com destaque literal para E1-S13 ('cobre-grafite hexagonal nanomesh segments emerging strictly along forearms and shoulders') e E1-S21 ('The dead cracked black glass smartphone stays COMPLETELY POWERED OFF').",
        "falaNoChat": "Roteiro e decupagem impecáveis do ponto de vista da continuidade. As restrições do Núcleo, o limite de 4 segundos de Téo e a vibração mecânica sem boot do celular foram respeitadas com rigor cirúrgico.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: 'nanomesh scales strictly along forearms and shoulders - NOT full body armor'",
          "E1-S21: 'screen remaining pitch black the entire time, zero GPS, zero boot screen'"
        ],
        "mudancaExigidaOuAprovada": "Versão v1.0-draft aprovada integralmente para produção e geração de assets."
      },
      {
        "agentId": "psicologo",
        "agentName": "Psicólogo de Personagens IA",
        "especialidade": "Motivações, feridas, contradições e autenticidade humana",
        "executadoEm": "2026-12-22T15:20:05.006Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 4695,
        "tokensEstimados": 17438,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar_com_ressalvas",
        "leuVersaoConfirmacao": "E1-S13 ('nanomalha viva de cobre e grafite') e E1-S21 ('o celular morto e trincado permanece com a TELA PRETA')",
        "falaNoChat": "O roteiro evita com maestria o tropo do herói de papelão ao ancorar a dor de Téo na exclusão sutil e na negligência afetiva do grupo. A traição dele não nasce de ganância, mas do vazio humano que prefere a escuta fria de um aparelho à invisibilidade no próprio lar.",
        "objecoesConcretas": [
          "O salto emocional entre a frustração de Téo e a aceitação preliminar da proposta da Torre precisa ser dosado com cuidado para não parecer que ele esqueceu o afeto pelos amigos instantaneamente."
        ],
        "evidenciasCitadas": [
          "E1-S16: Téo encosta a mão na caixa já selada, estabelecendo concretamente o gatilho da exclusão.",
          "E1-S22: A divisão visual do rosto de Téo entre o calor âmbar e o azul-vidro traduz perfeitamente sua ambivalência moral."
        ],
        "mudancaExigidaOuAprovada": "Aprovado com a ressalva de que os próximos episódios aprofundem o conflito de lealdade ambivalente de Téo antes de sua adesão definitiva à Torre."
      },
      {
        "agentId": "diretor_cinematografico",
        "agentName": "Diretor Cinematográfico IA",
        "especialidade": "Enquadramentos, ritmo, luz, lentes e linguagem visual",
        "executadoEm": "2026-12-22T15:20:11.655Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 6648,
        "tokensEstimados": 15098,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Leitura confirmada da v1.0-draft. Trechos validados: 'E1-S13: A Trama desperta nos antebraços' com 'placas hexagonais de cobre-grafite' e 'E1-S21: A tela do celular morto permanece PRETA, vibrando apenas uma vez por indução magnética'.",
        "falaNoChat": "A decupagem visual está impecável e rigorosamente alinhada com a paleta 9:16 e o pipeline Kling AI. A restrição física da armadura nos antebraços e o cel-shading dramático foram respeitados em todos os keyframes.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Restrição rigorosa de nanomalha estritamente nos antebraços, sem armadura corporal completa.",
          "E1-S21: Celular morto mantido com tela absolutamente preta durante o pulso indutivo, respeitando a regra canônica."
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente o pacote Kling AI e decupagem em 24 cortes para o Episódio 1."
      },
      {
        "agentId": "diretor_arte",
        "agentName": "Diretor de Arte IA",
        "especialidade": "Paleta HEX, figurinos, arquitetura, materiais e silhuetas",
        "executadoEm": "2026-12-22T15:20:13.617Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 1961,
        "tokensEstimados": 15365,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Li a versão v1.0-draft de ponta a ponta, com foco rigoroso em E1-S13 ('nanomalha viva de cobre e grafite') e E1-S21 ('o celular morto e trincado permanece com a TELA PRETA').",
        "falaNoChat": "A direção de arte e os character locks foram respeitados com extrema fidelidade nesta versão. A restrição da Trama nos antebraços e o cel-shading plano funcionam perfeitamente para o 9:16. Aprovado para produção no Kling AI.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Nanomalha estritamente nos antebraços e ombros, mantendo o rosto descoberto.",
          "E1-S21: Celular morto mantido com tela preta e sem ativação indevida.",
          "E1-S20: Torre de porcelana branca e anel azul-vidro alinhados à paleta exata (#E6E9EC e #3A7CA5)."
        ],
        "mudancaExigidaOuAprovada": "Aprovado sem ressalvas, mantendo a disciplina estrita da paleta HEX, contornos em tinta escura e ausência total de fotorrealismo ou CGI 3D plástico."
      },
      {
        "agentId": "acao",
        "agentName": "Especialista em Ação IA",
        "especialidade": "Lógica de confrontos, tática, geografia e consequências físicas",
        "executadoEm": "2026-12-22T15:20:15.805Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 2187,
        "tokensEstimados": 16062,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar_com_ressalvas",
        "leuVersaoConfirmacao": "E1-S13: finas placas hexagonais de cobre-grafite cobrem seus antebraços e E1-S21: A macro close-up inside dark wool jacket lining. The dead cracked black glass smartphone stays COMPLETELY POWERED OFF",
        "falaNoChat": "A coreografia tática e os limites físicos do equipamento de Téo foram bem respeitados nesta versão. Contudo, precisamos garantir que o tempo de resfriamento da Trama de Caio seja explicitamente mencionado na edição visual para que a audiência sinta o custo físico real do combate.",
        "objecoesConcretas": [
          "Falta uma menção visual clara ao tempo limite de 12 minutos contínuos da Trama de Caio para justificar o estresse físico antes do resfriamento obrigatório."
        ],
        "evidenciasCitadas": [
          "E1-S13: Restrição correta do uso estrito aos antebraços e ombros, sem armadura de corpo inteiro.",
          "E1-S21: Celular mantido absolutamente desligado, respeitando a indução física sem magia ou tela ativa prévia."
        ],
        "mudancaExigidaOuAprovada": "Aprovação com ressalva para inserir um micro-detalhe de fumaça fria ou rigidez nos punhos de Caio logo após o uso para evidenciar o desgaste de 12 minutos."
      },
      {
        "agentId": "worldbuilding",
        "agentName": "Especialista em Construção de Mundos",
        "especialidade": "Economia, água, comida, saúde, política, cultura e logística",
        "executadoEm": "2026-12-22T15:20:38.905Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 23100,
        "tokensEstimados": 16319,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar_com_ressalvas",
        "leuVersaoConfirmacao": "E1-S13 ('nanomalha viva de cobre e grafite') e E1-S21 ('o celular morto e trincado permanece com a TELA PRETA')",
        "falaNoChat": "O roteiro está impecável na consistência técnica do Téo e na restrição do Núcleo. A única preocupação sistêmica é garantir que o contrabando de antibióticos da Beatriz seja rigorosamente fiscalizado para não virar um buraco mágico de suprimentos nas próximas temporadas.",
        "objecoesConcretas": [
          "Falta detalhar o custo logístico exato da distribuição de antibióticos vencidos pela enfermeira Beatriz para evitar que a medicina pareça fácil demais."
        ],
        "evidenciasCitadas": [
          "E1-S18 (o celular trancado no forro duplo de lã)",
          "E1-S21 (o aparelho vibra por indução sem acender a tela)"
        ],
        "mudancaExigidaOuAprovada": "Aprovado com a ressalva de que o mercado de remédios na Base da Ponte exija sempre um custo humano ou logístico equivalente nos próximos episódios."
      },
      {
        "agentId": "diversidade",
        "agentName": "Consultor de Diversidade e Representação",
        "especialidade": "Profundidade cultural, dignidade e combate a estereótipos",
        "executadoEm": "2026-12-22T15:20:49.209Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 2234,
        "tokensEstimados": 15293,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar_com_ressalvas",
        "leuVersaoConfirmacao": "E1-S13 e E1-S21: 'Thin hexagonal matte copper-graphite plates rippling smoothly outward from Caio's parka cuffs' e 'The dead cracked black glass smartphone stays completely powered off'.",
        "falaNoChat": "O roteiro respeita a autonomia e as dores de Téo sem cair em vitimismo raso, mantendo sua relevância humana. Precisamos apenas garantir que a frustração dele não pareça resmungo vazio, mas um peso político legítimo dentro do grupo.",
        "objecoesConcretas": [
          "O conflito interno de Téo na cena E1-S16 corre o risco de ser lido apenas como inveja infantil se o peso de seu trabalho analógico anterior nos três primeiros meses não for enfatizado na atuação.",
          "A transição do triptych na cena E1-S14 precisa de clareza visual para não poluir o formato vertical 9:16 em telas pequenas."
        ],
        "evidenciasCitadas": [
          "E1-S16: Téo chega quatro segundos tarde e o estigma de ser útil sem ganhar voz é tratado com silêncio e dignidade.",
          "E1-S21: O celular morto vibra por indução sem acender a tela, respeitando o pacto de realismo do universo."
        ],
        "mudancaExigidaOuAprovada": "Aprovação com a ressalva de aprofundar a expressão de cansaço mudo em Téo para evitar qualquer caricatura de coadjuvante ressentido."
      },
      {
        "agentId": "produtor",
        "agentName": "Produtor Executivo IA",
        "especialidade": "Viabilidade, cronograma, orçamento conceitual, dependências e riscos",
        "executadoEm": "2026-12-22T15:20:51.385Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 2175,
        "tokensEstimados": 13263,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar_com_ressalvas",
        "leuVersaoConfirmacao": "E1-S13 e E1-S21: 'Finas placas hexagonais de cobre-grafite cobrem seus antebraços — rosto descoberto' e 'O celular morto e trincado permanece com a TELA PRETA, mas treme uma única vez'.",
        "falaNoChat": "Roteiro e decupagem impecáveis quanto à restrição do Kling AI e consistência dos character locks. Apenas atenção redobrada no CapCut para garantir que o celular de Téo permaneça estritamente desligado na cena E1-S21, evitando qualquer drift de interface UI.",
        "objecoesConcretas": [
          "Risco de alucinação no Kling AI caso o prompt de E1-S14 (triptych) tente misturar três ações distintas sem bordas nítidas de separação no modelo de imagem-para-vídeo."
        ],
        "evidenciasCitadas": [
          "E1-S13: Nanomalha restrita estritamente aos antebraços e ombros, evitando o erro comum de armadura de corpo inteiro.",
          "E1-S21: Especificação clara de tela preta e zero UI no celular de Téo durante o pulso indutivo."
        ],
        "mudancaExigidaOuAprovada": "Aprovação condicionada à checagem estrita de que o painel triplo em E1-S14 possua separadores de tinta escura bem definidos para o Kling AI."
      },
      {
        "agentId": "comercial",
        "agentName": "Analista Comercial IA",
        "especialidade": "Público, diferenciação de mercado, retenção e potencial de franquia",
        "executadoEm": "2026-12-22T15:21:02.085Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 10700,
        "tokensEstimados": 13906,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Lido E1-S13 ('nanomalha viva de cobre e grafite') e E1-S21 ('O celular morto e trincado permanece com a TELA PRETA').",
        "falaNoChat": "O tom e a estética 2D vertical estão perfeitamente calibrados para o TikTok. A restrição de armadura parcial e o drama do Téo sustentam a retenção sem cair no clichê sci-fi corporativo.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Nanomalha restrita estritamente aos antebraços e ombros, mantendo o rosto descoberto.",
          "E1-S21: Vibração indutiva sem acender a tela, respeitando a regra canônica do primeiro episódio."
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente o roteiro v1.0-draft para produção imediata no pipeline Kling AI."
      },
      {
        "agentId": "pesquisador",
        "agentName": "Pesquisador IA",
        "especialidade": "Verificação externa real via Google Search Grounding",
        "executadoEm": "2026-12-22T15:22:53.207Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 12680,
        "tokensEstimados": 13036,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar_com_ressalvas",
        "leuVersaoConfirmacao": "Leitura concluída da v1.0-draft com foco nos IDs E1-S13 ('nanomalha viva de cobre e grafite') e E1-S21 ('célula morto... vibrar uma vez').",
        "falaNoChat": "O roteiro está muito bem estruturado e respeita perfeitamente as restrições do lore e da paleta visual. Apenas verifiquei um pequeno ponto sobre a transição do sinal indutivo que exige atenção estrita no prompt do Kling AI para evitar qualquer ativação visual da tela.",
        "objecoesConcretas": [
          "Risco de alucinação de IA no Kling para garantir que o celular de Téo permaneça absolutamente com tela preta e sem luz de interface durante a vibração no corte E1-S21."
        ],
        "evidenciasCitadas": [
          "E1-S10: Confirmação estrita de exatamente quatro receptáculos na caixa de chumbo.",
          "E1-S21: Especificação clara de tela preta e zero UI no celular escondido de Téo."
        ],
        "mudancaExigidaOuAprovada": "Aprovado com a ressalva de checagem manual no pós-processamento do CapCut para garantir zero vazamento de interface de tela nos quadros de celular morto."
      },
      {
        "agentId": "auditor_independente",
        "agentName": "Auditor Independente IA",
        "especialidade": "Segunda verificação independente, caça a regressões e checagem final",
        "executadoEm": "2026-12-22T15:22:28.704Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 1743,
        "tokensEstimados": 14421,
        "scriptVersion": "v1.0-draft",
        "scriptSha256": "8aa8f8a6c6f5c8e4d20dd670e3421d64f874bd8ca56bf7d94876ac70bf19ea7e",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Lido E1-S13 ('A Trama escolheu o Caio: nanomalha viva de cobre e grafite') e E1-S21 ('Um pulso indutivo fez todo celular morto... vibrar uma vez').",
        "falaNoChat": "Revisão concluída com rigor técnico. A narrativa e os limites canônicos foram rigorosamente respeitados, sem introduzir regredir ou criar novos erros colaterais na primeira etapa.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Restrição de peso e formato da Trama rigorosamente respeitada nos antebraços e ombros, sem armadura corporal total.",
          "E1-S21: O celular de Téo permanece com a tela completamente apagada, registrando apenas a vibração indutiva exata de um único pulso do Pulso Branco."
        ],
        "mudancaExigidaOuAprovada": "Aprovada integralmente a versão v1.0-draft do Episódio 01 para produção no pipeline Kling AI / CapCut."
      }
    ]
  },
  "rodada2": {
    "round": 2,
    "label": "RODADA 2 (RELEITURA APÓS REVISÃO EM CONSENSO)",
    "executadoEm": "2026-12-22T15:26:46.997Z",
    "modelId": "gemini-3.5-flash-lite",
    "scriptVersion": "v2.0-consensus",
    "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
    "summary": {
      "aprovar": 14,
      "aprovar_com_ressalvas": 0,
      "bloquear": 0
    },
    "entries": [
      {
        "agentId": "showrunner",
        "agentName": "Showrunner IA",
        "especialidade": "Visão macro, arco dramático e coerência global",
        "executadoEm": "2026-12-22T15:24:21.623Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 42956,
        "tokensEstimados": 18175,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Lido e confirmado na v2.0-consensus: em E1-S13 o trecho 'A coisa fechou nos meus braços antes de eu soltar o ar.' e em E1-S21 o trecho 'E dentro do casaco dele, a tela morta... tremeu uma vez.'",
        "falaNoChat": "Ajustes de POV, causalidade e jargões eliminados com sucesso. A máquina dramática está finalmente calibrada para o piloto vertical, com tensão física palpável e mistério intacto.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Substituição do jargão técnico por VO em 1ª pessoa seca e inclusão de micro-tensão física nos punhos.",
          "E1-S21: Garantia absoluta de tela preta opaca sem luz de UI no celular de Téo durante a vibração única."
        ],
        "mudancaExigidaOuAprovada": "Aprovada integralmente a versão v2.0-consensus para início imediato da produção no pipeline Kling AI / CapCut."
      },
      {
        "agentId": "roteirista",
        "agentName": "Roteirista Profissional IA",
        "especialidade": "Cenas, diálogos, conflitos, viradas e ritmo dramático",
        "executadoEm": "2026-12-22T15:24:33.591Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 11967,
        "tokensEstimados": 18889,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "E1-S13 (A coisa fechou nos meus braços antes de eu soltar o ar) e E1-S21 (E dentro do casaco dele, a tela morta... tremeu uma vez)",
        "falaNoChat": "Versão v2.0-consensus impecável. As correções de causalidade no metrô, a remoção dos jargões técnicos da VO e a blindagem do celular sem luz em E1-S21 resolveram todos os meus pontos críticos.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Substituição bem-sucedida do jargão técnico em 3ª pessoa por narração visceral em 1ª pessoa com micro-vapor nos punhos.",
          "E1-S21: Correção do prompt e instrução de máscara opaca para garantir zero luz de interface no celular morto."
        ],
        "mudancaExigidaOuAprovada": "Aprovada integralmente a versão v2.0-consensus para imediato envio ao pipeline Kling AI e edição no CapCut."
      },
      {
        "agentId": "editor_literario",
        "agentName": "Editor Literário IA",
        "especialidade": "Estilo, precisão lexical, anti-genérico e limpeza de prosa",
        "executadoEm": "2026-12-22T15:24:35.358Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 1766,
        "tokensEstimados": 17602,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "E1-S13 ('A coisa fechou nos meus braços antes de eu soltar o ar.') e E1-S21 ('tremeu uma vez.')",
        "falaNoChat": "Aprovação unânime do Editor Literário. A prosa ganhou peso físico real, eliminou todo o jargão de manual técnico e os clichês de trailer foram substituídos por imagens concretas e suadas.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Substituição do jargão frio por 'microescamas de cobre' e 'vapor de calor'",
          "E1-S21: Garantia do celular 100% morto e opaco sem vazamento de UI"
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente o pacote v2.0-consensus para o pipeline Kling AI sem ressalvas literárias pendentes."
      },
      {
        "agentId": "continuidade",
        "agentName": "Especialista em Continuidade",
        "especialidade": "Cronologia, idades, locais, regras do universo e estado de objetos",
        "executadoEm": "2026-12-22T15:24:37.540Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 2181,
        "tokensEstimados": 20033,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "E1-S13 ('A coisa fechou nos meus braços antes de eu soltar o ar.') e E1-S21 ('Dentro do casaco dele, a tela morta... tremeu uma vez.') da versão v2.0-consensus.",
        "falaNoChat": "Ajustes de cronologia e causalidade implementados com sucesso. Linha temporal do metrô e ausência de interface no celular de Téo validados para produção no pipeline Kling AI.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S14/S15: A causalidade foi corrigida mostrando Téo erguendo o trilho e Lina alcançando o 4º módulo ANTES do triptych dos dons.",
          "E1-S21: O prompt reforça rigidamente vidro 100% preto opaco sem luz de interface durante a vibração do celular de Téo."
        ],
        "mudancaExigidaOuAprovada": "Aprovada integralmente a versão v2.0-consensus para início imediato da geração no pipeline Kling AI."
      },
      {
        "agentId": "psicologo",
        "agentName": "Psicólogo de Personagens IA",
        "especialidade": "Motivações, feridas, contradições e autenticidade humana",
        "executadoEm": "2026-12-22T15:24:45.263Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 7723,
        "tokensEstimados": 20229,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "v2.0-consensus (Lido em E1-S16: 'A mão marcada de graxa e calo de quem sustentou o grupo por 3 meses para sobre a caixa já selada e fria' e em E1-S17: 'Téo força um sorriso educado que não chega aos olhos')",
        "falaNoChat": "A transição do esgotamento silencioso para a ambivalência em Téo foi perfeitamente dosada nesta versão. A atuação contida em E1-S16 e o forro do casaco em E1-S18 dão densidade psicológica real ao personagem sem pressa.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S16: substituição do ressentimento infantil por esgotamento digno com a mão calejada sobre a caixa selada.",
          "E1-S18: o forro duplo do casaco com o celular morto sem acender luz prematura preserva o conflito interno."
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente, garantindo que o arco de Téo e a culpa de Caio mantenham profundidade psicológica coerente nos próximos episódios."
      },
      {
        "agentId": "diretor_cinematografico",
        "agentName": "Diretor Cinematográfico IA",
        "especialidade": "Enquadramentos, ritmo, luz, lentes e linguagem visual",
        "executadoEm": "2026-12-22T15:24:46.921Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 1658,
        "tokensEstimados": 17898,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "E1-S13 ('A coisa fechou nos meus braços antes de eu soltar o ar.') e E1-S21 ('Dentro do casaco dele, a tela morta... tremeu uma vez.') na versão v2.0-consensus.",
        "falaNoChat": "Pacote Kling AI e decupagem em 24 cortes aprovados sem ressalvas após a correção dos microdetalhes visuais e da causalidade. Pipeline pronto para renderização vertical 9:16.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: inclusão correta de micro vapor/tensão nos punhos e remoção de jargão da VO",
          "E1-S21: máscara preta garantindo que o celular permaneça 100% apagado sem luz de UI"
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente o pacote Kling AI e decupagem em 24 cortes do Episódio 1 para produção imediata."
      },
      {
        "agentId": "diretor_arte",
        "agentName": "Diretor de Arte IA",
        "especialidade": "Paleta HEX, figurinos, arquitetura, materiais e silhuetas",
        "executadoEm": "2026-12-22T15:25:19.340Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 32419,
        "tokensEstimados": 18147,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Lido com atenção em E1-S13 ('A coisa fechou nos meus braços antes de eu soltar o ar') e E1-S21 ('A tela morta... tremeu uma vez').",
        "falaNoChat": "Direção de Arte validada. A paleta HEX está totalmente preservada, os contornos em tinta escura estão firmes nos keyframes e o limite físico da Trama nos antebraços e ombros foi rigorosamente respeitado.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Nanomalha restrita estritamente a punhos e antebraços com microvapor de calor.",
          "E1-S21: Tela do celular mantida 100% preta opaca sem luz de interface durante a vibração."
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente o pacote v2.0-consensus para produção no pipeline Kling AI."
      },
      {
        "agentId": "acao",
        "agentName": "Especialista em Ação IA",
        "especialidade": "Lógica de confrontos, tática, geografia e consequências físicas",
        "executadoEm": "2026-12-22T15:25:25.655Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 1763,
        "tokensEstimados": 18811,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "E1-S13: A coisa fechou nos meus braços antes de eu soltar o ar. E1-S21: E dentro do casaco dele, a tela morta... tremeu uma vez.",
        "falaNoChat": "A Trama de Caio agora respeita rigorosamente o limite de 12 minutos e o desgaste físico nos antebraços, sem poderes mágicos de corpo inteiro. O conflito tático e as consequências corporais estão devidamente testados.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13 exibe explicitamente Caio sentindo o calor e a tensão de microescamas nos antebraços sem armadura completa",
          "E1-S21 garante zero luz e zero UI na tela do celular de Téo com máscara preta opaca obrigatória no CapCut"
        ],
        "mudancaExigidaOuAprovada": "Aprovada a versão v2.0-consensus com ênfase total na física dos confrontos e limites biomecânicos rigorosos."
      },
      {
        "agentId": "worldbuilding",
        "agentName": "Especialista em Construção de Mundos",
        "especialidade": "Economia, água, comida, saúde, política, cultura e logística",
        "executadoEm": "2026-12-22T15:26:08.193Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 42539,
        "tokensEstimados": 19085,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "v2.0-consensus E1-S13: 'A coisa fechou nos meus braços antes de eu soltar o ar.' e E1-S21: 'E dentro do casaco dele, a tela morta... tremeu uma vez.'",
        "falaNoChat": "Mundo calibrado com sucesso na v2.0. Os custos fisiológicos e logísticos, como o limite de 12 minutos e o racionamento rigoroso, ancoram a distopia em atritos humanos concretos.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13 detalha o custo físico real e o limite de 12 minutos da Trama",
          "E1-S16 e E1-S21 preservam a coerência material e o silêncio de Téo e seu aparelho"
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente sem ressalvas remanescentes."
      },
      {
        "agentId": "diversidade",
        "agentName": "Consultor de Diversidade e Representação",
        "especialidade": "Profundidade cultural, dignidade e combate a estereótipos",
        "executadoEm": "2026-12-22T15:26:13.654Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 5460,
        "tokensEstimados": 18002,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "E1-S13 e E1-S16: 'A coisa fechou nos meus braços antes de eu soltar o ar' e 'A mão marcada de graxa e calo de quem sustentou o grupo por 3 meses'.",
        "falaNoChat": "A versão v2.0-consensus corrigiu o tom e a dignidade do Téo, transformando o ressentimento infantil em exaustão real de quem segurou a base por três meses. As minorias ganham espaço sem reducionismo panfletário.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Preservação do custo físico e ausência de blindagem total mecânica.",
          "E1-S16: Atuação madura e contida de Téo sem recair em caricatura de coadjuvante invejoso."
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente o arco de Téo e a dignidade dos personagens na versão v2.0-consensus."
      },
      {
        "agentId": "produtor",
        "agentName": "Produtor Executivo IA",
        "especialidade": "Viabilidade, cronograma, orçamento conceitual, dependências e riscos",
        "executadoEm": "2026-12-22T15:26:29.727Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 16072,
        "tokensEstimados": 16043,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Lido E1-S13 ('A coisa fechou nos meus braços antes de eu soltar o ar') e E1-S21 ('E dentro do casaco dele, a tela morta... tremeu uma vez').",
        "falaNoChat": "Versão impecável e redonda para o pipeline do Kling AI. As bordas pretas exigidas no triptych de E1-S15 e a tela preta opaca em E1-S21 evitam qualquer alucinação de IA, mantendo o cronograma e os custos sob controle absoluto.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: A adoção de micro-escamas restritas aos antebraços com peso de 1.4kg e tempo limite de 12 minutos viabiliza a geração sem drift de armadura inteira.",
          "E1-S21: A instrução de máscara preta opaca quadro a quadro e tela 100% morta no celular de Téo Blinda o corte contra vazamento de UI."
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente o pacote v2.0-consensus para envio imediato à geração dos Keyframes 2D e Kling AI."
      },
      {
        "agentId": "comercial",
        "agentName": "Analista Comercial IA",
        "especialidade": "Público, diferenciação de mercado, retenção e potencial de franquia",
        "executadoEm": "2026-12-22T15:26:43.462Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 13735,
        "tokensEstimados": 16787,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "Em E1-S13 ('A coisa fechou nos meus braços antes de eu soltar o ar.') e em E1-S21 ('tremeu uma vez'), a v2.0-consensus integrou com precisão a voz em 1ª pessoa seca e a ausência de jargão comercial.",
        "falaNoChat": "Comercialmente robusto e pronto para produção no pipeline Kling AI. O gancho de engajamento da pergunta final e a identidade visual de streetwear utilitário têm apelo altíssimo para a Geração Z.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S13: Inclusão do custo físico de 12 minutos e micro-vapor nos punhos de Caio.",
          "E1-S21: Máscara de segurança aplicada no celular morto para evitar vazamento de UI de IA.",
          "E1-S15: Triptych com bordas grossas em tinta preta isolando perfeitamente os três dons."
        ],
        "mudancaExigidaOuAprovada": "Aprovado integralmente o pacote v2.0-consensus para renderização no pipeline Kling AI e edição no CapCut."
      },
      {
        "agentId": "pesquisador",
        "agentName": "Pesquisador IA",
        "especialidade": "Verificação externa real via Google Search Grounding",
        "executadoEm": "2026-12-22T15:26:45.110Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 1647,
        "tokensEstimados": 15834,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "E1-S13 ('A coisa fechou nos meus braços antes de eu soltar o ar') e E1-S21 ('E dentro do casaco dele, a tela morta... tremeu uma vez').",
        "falaNoChat": "Verificação factual de infraestrutura analógica incorporada de forma impecável no roteiro v2.0-consensus. As premissas de apagão eletromagnético, ausência de interfaces ativas e transições mecânicas estão perfeitamente alinhadas com a realidade física.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S21: Especificação rigorosa de tela 100% preta opaca sem luz de interface durante a vibração do motor por indução.",
          "E1-S13: Inclusão do custo físico real com limite de 12 minutos e micro-vapor nos punhos, garantindo verossimilhança biológica e mecânica."
        ],
        "mudancaExigidaOuAprovada": "Aprovada integralmente a versão v2.0-consensus para geração de assets e pós-produção no pipeline Kling AI / CapCut."
      },
      {
        "agentId": "auditor_independente",
        "agentName": "Auditor Independente IA",
        "especialidade": "Segunda verificação independente, caça a regressões e checagem final",
        "executadoEm": "2026-12-22T15:26:46.997Z",
        "modelId": "gemini-3.5-flash-lite",
        "duracaoMs": 1886,
        "tokensEstimados": 17231,
        "scriptVersion": "v2.0-consensus",
        "scriptSha256": "57735a21aa6039bbc891dcef6059c3c276320dec2264279ff2750966c20e4d6f",
        "voto": "aprovar",
        "leuVersaoConfirmacao": "E1-S13 ('A coisa fechou nos meus braços antes de eu soltar o ar.') e E1-S21 ('E dentro do casaco dele, a tela morta... tremeu uma vez.')",
        "falaNoChat": "Todas as objeções levantadas na rodada anterior foram corrigidas com rigor técnico. A causalidade do metrô e o POV de Caio estão impecáveis na v2.0.",
        "objecoesConcretas": [],
        "evidenciasCitadas": [
          "E1-S14 e E1-S15: Ordem causal corrigida com Téo erguendo o trilho e Lina alcançando o 4º módulo antes do triptych.",
          "E1-S21: Jargão técnico removido da VO e prompt reforçado para tela 100% preta opaca sem luz de interface."
        ],
        "mudancaExigidaOuAprovada": "Aprovada integralmente a versão v2.0-consensus para produção no pipeline Kling AI / CapCut."
      }
    ]
  }
};

export function buildCouncilTranscriptMarkdown(t: Ep1CouncilTranscript): string {
  const lines: string[] = [
    `# Ata Real do Conselho dos 14 Departamentos — ${t.episodio}`,
    `- **Versão inicial lida (R1):** ${t.versaoInicial} · SHA-256: \`${t.sha256Inicial}\``,
    `- **Versão final relida (R2):** ${t.versaoFinal} · SHA-256: \`${t.sha256Final}\``,
    `- **Placar Rodada 1:** ${t.rodada1.summary.aprovar} aprovar · ${t.rodada1.summary.aprovar_com_ressalvas} com ressalvas · ${t.rodada1.summary.bloquear} bloquear`,
    `- **Placar Rodada 2 (Consenso):** ${t.rodada2.summary.aprovar} aprovar · ${t.rodada2.summary.aprovar_com_ressalvas} com ressalvas · ${t.rodada2.summary.bloquear} bloquear`,
    `- **Nota metodológica:** ${t.notaMetodologica}`,
    "",
    "## Rodada 1 — Leitura Crítica Inicial",
  ];
  for (const e of t.rodada1.entries) {
    lines.push(
      `### ${e.agentName} · [${e.voto.toUpperCase()}]`,
      `- **Prova técnica:** \`${e.modelId}\` · ${e.duracaoMs}ms · ~${e.tokensEstimados} tokens · ${e.executadoEm}`,
      `- **Prova de leitura:** ${e.leuVersaoConfirmacao}`,
      `- **Fala no chat:** ${e.falaNoChat}`,
      `- **Objeções:** ${e.objecoesConcretas.length ? e.objecoesConcretas.join(" | ") : "nenhuma"}`,
      `- **Decisão:** ${e.mudancaExigidaOuAprovada}`,
      ""
    );
  }
  lines.push("## Correções Aplicadas entre R1 e R2", ...t.correcoesAplicadas.map((c) => `- ${c}`), "", "## Rodada 2 — Releitura & Acordo Final");
  for (const e of t.rodada2.entries) {
    lines.push(
      `### ${e.agentName} · [${e.voto.toUpperCase()}]`,
      `- **Prova técnica:** \`${e.modelId}\` · ${e.duracaoMs}ms · ~${e.tokensEstimados} tokens · ${e.executadoEm}`,
      `- **Prova de releitura:** ${e.leuVersaoConfirmacao}`,
      `- **Fala no chat:** ${e.falaNoChat}`,
      `- **Confirmação final:** ${e.mudancaExigidaOuAprovada}`,
      ""
    );
  }
  return lines.join("\n");
}
