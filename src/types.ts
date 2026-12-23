import type { GovernanceRecord, GovernanceTransitionLog } from './utils/governance';
import type { CentralIntegridadeState } from './utils/centralIntegridadeTypes';

export type TonePreset =
  | 'fantasia-epica'
  | 'misterio-escola'
  | 'heroismo-tecnologico'
  | 'drama-sombrio';

export type CommercialFocus =
  | 'colecionaveis'
  | 'moda-cosplay'
  | 'franquia-audiovisual'
  | 'livro-serie';

export type TikTokRhythm =
  | 'gancho-cliffhanger'
  | 'revelacao-cinematografica'
  | 'lore-em-camadas';

export type PillarKey =
  | 'visao'
  | 'cronica'
  | 'canon'
  | 'integridade'
  | 'incoerencia'
  | 'auditor'
  | 'mundo'
  | 'personagens'
  | 'trajes'
  | 'cores'
  | 'episodios'
  | 'som'
  | 'prompts'
  | 'departamentos'
  | 'trailer'
  | 'sala'
  | 'lab_personagens'
  | 'lab_visual'
  | 'memoria'
  | 'publico';

export interface BlindSpotItem {
  dimensao: string;
  voceDisse: string;
  canonCompletou: string;
  porQueImporta: string;
}

export interface WorldFaction {
  nome: string;
  filosofia: string;
  simboloVisual: string;
  tensaoComHeroi: string;
}

export interface WorldArchitecture {
  nomeDoMundo: string;
  regraFundamental: string;
  custoDoPoder: string;
  limiteInquebravel: string;
  historiaOculta: string;
  artefatoCentral: string;
  tabuSocial: string;
  arcoTresTemporadas: string[];
  faccoes: WorldFaction[];
}

export interface CharacterProfile {
  nome: string;
  arquetipo: string;
  papel: string;
  feridaEmocional: string;
  desejoConsciente: string;
  necessidadeInconsciente: string;
  falhaFatal: string;
  arcoDeTransformacao: string;
  gestoOuTiqueVisual: string;
  quimicaComElenco: string;
  corAssinaturaHex: string;
  corAssinaturaNome: string;
}

export interface CostumeStage {
  estagio: string;
  momentoDaHistoria: string;
  descricaoVisual: string;
  materiaisETexturas: string;
}

export interface MerchItem {
  produto: string;
  categoria: string;
  detalheDesejavel: string;
  publicoComprador: string;
}

export interface CostumeAndMerch {
  silhuetaCinquentaMetros: string;
  emblemaIconico: string;
  paletaDeMateriais: string;
  assinaturaDeCorDoTraje: string;
  evolucaoDeTraje: CostumeStage[];
  produtosVendaveis: MerchItem[];
}

export interface ColorSwatch {
  nome: string;
  hex: string;
  proporcao: '60%' | '30%' | '10%' | 'Apoio';
  papelEmocional: string;
  ondeAparece: string;
}

export interface ColorAndCinematography {
  teseCromatica: string;
  contrasteHeroiVsVilao: string;
  evolucaoCromaticaTemporada: string;
  iluminacaoELentes: string;
  regraDeComposicaoVertical: string;
  paleta: ColorSwatch[];
}

export interface EpisodeScriptBeat {
  tempo: string;
  planoECamera: string;
  acaoECor: string;
  audioESfx: string;
  falaOuNarracao: string;
}

export interface EpisodeSceneBeat {
  cena: string;
  localEMomento: string;
  acaoEProgressao: string;
  dialogoChave: string;
  consequencia: string;
}

export interface TikTokEpisode {
  numero: number;
  titulo: string;
  duracaoEstimada: string;
  ganchoInicial: string;
  conflitoCentral: string;
  microVirada: string;
  cliffhangerFinal: string;
  direcaoDeCamera: string;
  perguntaParaComentarios: string;
  cenasDramaticas?: EpisodeSceneBeat[];
  roteiroDecupado?: EpisodeScriptBeat[];
}

export interface SoundIdentity {
  temaMusicalPrincipal: string;
  instrumentacaoAssinatura: string;
  assinaturaSonoraDoPoder: string;
  usoDoSilencio: string;
  direcaoDeVozENarracao: string;
}

export interface MasterPromptItem {
  id: 'roteiro' | 'personagem' | 'video' | 'traje';
  titulo: string;
  ferramentaIdeal: string;
  objetivo: string;
  promptCompleto: string;
  errosBloqueados: string;
}

export interface ChronicleEntry {
  titulo: string;
  epigrafe: string;
  texto: string;
  atualizadoEm: string;
}

export interface CommunityChapter {
  id: string;
  numero: string;
  comunidade: string;
  titulo: string;
  epigrafe: string;
  feridaReal: string;
  apoioEForca: string;
  papelNaHistoria: string;
  texto?: string;
  atualizadoEm?: string;
}

export interface ChronicleSection {
  geral: ChronicleEntry;
  capitulosComunidades: CommunityChapter[];
}

export interface PowerSpecSheet {
  personagem: string;
  poder: string;
  alcance: string;
  duracao: string;
  intensidade: string;
  ativacao: string;
  recuperacao: string;
  materiaisELimites: string;
  usoExcessivo: string;
}

export interface CharacterEverydayProfile {
  nome: string;
  papelCurto: string;
  temperamentoEHumor: string;
  interessesEHabitos: string;
  opiniaoSobreOMundo: string;
  defeitoCotidiano: string;
  comoLidaComConflito: string;
}

export interface CanonBlock1Suite {
  regrasSemRosto: {
    controla: string;
    rastreia: string;
    fabrica: string;
    influenciaPsicologica: string;
  };
  diaZero: {
    mecanismoUnico: string;
    avioesEVeiculos: string;
    hospitaisEInfra: string;
    usinasEArmas: string;
    abastecimentoEDinheiro: string;
  };
  invisibilidadeAnalogica: {
    oqueNaoControla: string;
    oqueAindaDetecta: string;
    comoAHumanidadeSeEsconde: string;
  };
  origemNucleo: {
    criadoresEProposito: string;
    porQueNaEstacao: string;
    porQueEscolheuOsQuatro: string;
  };
  personalidadesCotidianas: CharacterEverydayProfile[];
  historiaCaioETeo: string[];
  competenciaDeTeo: {
    titulo: string;
    habilidades: string[];
    porQueEIndispensavel: string;
  };
  limitesDeMaya: {
    oQueFaz: string;
    quemPercebe: string;
    quaisMemorias: string;
    oQueNuncaFaz: string;
  };
  biografiaSemRosto: {
    nomeOriginal: string;
    passado: string;
    perdaDecisiva: string;
    decisoesJustificaveis: string;
    pontoDeRuptura: string;
  };
  fichasPoderes: PowerSpecSheet[];
  nanotecnologiaCaio: {
    massaECapacidade: string;
    oQueProtege: string;
    materiaisCompativeis: string;
    expansaoMaxima: string;
    evolucao: string;
  };
  fusaoDavi: {
    materiaisCompativeis: string;
    materiaisIncompativeis: string;
    condicoesFisicas: string;
    limiteDeMassa: string;
  };
  regraEmocoesCaio: Array<{ estado: string; efeitoRealNaTrama: string }>;
}

export type CanonTier = 'inquebravel' | 'definitivo' | 'planejado' | 'aberto';

export interface CanonBlock2Suite {
  // 01. Ligação pessoal Caio ↔ Henrique
  relacaoCaioHenrique: {
    vinculoNoPassado: string;
    oQueHenriqueSabeDeCaio: string;
    argumentoPerigoso: string;
    espelhoMoral: string;
  };
  // 02. Ruptura gradual de Téo
  rupturaGradualTeo: Array<{
    etapa: string;
    momento: string;
    gatilhoConcreto: string;
    pesoInterno: string;
  }>;
  // 03. Consequências reais do apagão
  consequenciasApagao: Array<{
    sistema: string;
    comoFunciona: string;
    conflitoCotidiano: string;
  }>;
  // 04. Lógica dos 4 módulos
  logicaQuatroModulos: {
    porQueApenasQuatro: string;
    porQueTeoChegouQuatroSegundosTarde: string;
    porQueNaoHaQuintoModulo: string;
  };
  // 05. Os 4 protagonistas além dos poderes
  protagonistasAlemDosPoderes: Array<{
    nome: string;
    desejoSemPoder: string;
    contradicao: string;
    decisaoIndividual: string;
  }>;
  // 06. Amizade cotidiana dos cinco
  momentosCotidianosCinco: Array<{
    titulo: string;
    quando: string;
    cena: string;
    oQueProva: string;
  }>;
  // 07. Complexidade moral (sem bem vs mal simplista)
  complexidadeMoral: {
    bonsNoCulto: Array<{ nome: string; motivo: string; gestoHumano: string }>;
    crueisEntreHumanos: Array<{ nome: string; onde: string; atitude: string }>;
  };
  // 08. Profundidade de Henrique e a perda de Clara
  motivacaoHenrique: {
    marcaDeClaraNasDecisoes: string;
    justificativaInternaPulso: string;
    contradicaoFatal: string;
    porQueSeAproximaDeTeo: string;
  };
  // 09. Regras concretas dos Colossos
  regrasColossos: {
    dimensoesEPeso: string;
    mobilidade: string;
    autonomia: string;
    resistencia: string;
    manutencao: string;
    vulnerabilidades: string;
    custoDeOperacao: string;
  };
  // 10. Linha temporal oficial
  linhaTemporal: Array<{
    marco: string;
    periodo: string;
    evento: string;
  }>;
  // 11. Evolução funcional dos Casacos I, II e III
  evolucaoFuncionalTrajes: Array<{
    estagio: string;
    mudancaFuncional: string;
    mudancaVisual: string;
    gatilhoNarrativo: string;
    custoOuSacrificio: string;
  }>;
  // 12. Identidade das 5 comunidades
  comunidades: Array<{
    nome: string;
    costumes: string;
    arquitetura: string;
    economia: string;
    conflitoInterno: string;
    identidadeVisual: string;
  }>;
  // 13. A Última Tela como contradição central
  significadoUltimaTela: {
    papelDramatico: string;
    contradicaoCentral: string;
    evolucaoDoObjeto: string;
  };
  // 15. Destino dos personagens (T1 → T3)
  destinosPersonagens: Array<{
    nome: string;
    decisaoIrreversivel: string;
    perdaOuCusto: string;
    reconciliacao: string;
    destinoFinalT3: string;
  }>;
  // 17. Hierarquia de informações
  hierarquiaCanon: Array<{
    nivel: CanonTier;
    regra: string;
    detalhe: string;
  }>;
  // 18. Encerramento da T3 e preparação do sacrifício da Trama
  encerramentoT3: {
    preparacaoEmocionalT1: string;
    preparacaoT2: string;
    atoFinalDaTrama: string;
    resolucaoFilosoficaEPessoal: string;
  };
}

export type AuditSeverity = 'critico' | 'medio' | 'linguagem';
export type AuditCategory = 'contradicao' | 'furo' | 'cronologia' | 'linguagem' | 'generico';

export interface AuditFinding {
  id: string;
  gravidade: AuditSeverity;
  categoria: AuditCategory;
  titulo: string;
  ondeAparece: string;
  trechosEmConflito: string[];
  explicacao: string;
  sugestaoCorrecao: string;
  alvoCampo?: 'mundo' | 'personagens' | 'trajes' | 'cores' | 'episodios' | 'som' | 'prompts' | 'cronica' | 'externo';
  trechoOriginalExterno?: string;
  status: 'aberto' | 'aplicado' | 'dispensado';
}

export interface AuditReport {
  geradoEm: string;
  modo: 'franquia' | 'externo';
  resumoExecutivo: string;
  diagnosticoLinguagem: string;
  pontosFortes: string[];
  achados: AuditFinding[];
}

export interface FranchiseBible {
  id: string;
  criadoEm: string;
  atualizadoEm: string;
  sementeOriginal: string;
  tom: TonePreset;
  focoComercial: CommercialFocus;
  ritmoTikTok: TikTokRhythm;
  tituloDaFranquia: string;
  subtitulo: string;
  logline: string;
  promessaEmocional: string;
  conflitoFilosofico: string;
  publicoAlvo: string;
  comparativosDeMercado: string;
  diferencialAntiGenerico: string;
  imagemCapa?: string;
  imagemTraje?: string;
  imagemVilao?: string;
  pontosCegosPreenchidos: BlindSpotItem[];
  mundo: WorldArchitecture;
  personagens: CharacterProfile[];
  trajes: CostumeAndMerch;
  cores: ColorAndCinematography;
  episodios: TikTokEpisode[];
  som: SoundIdentity;
  prompts: MasterPromptItem[];
  cronica?: ChronicleSection;
  canonBloco1?: CanonBlock1Suite;
  canonBloco2?: CanonBlock2Suite;
  ultimaAuditoria?: AuditReport;
  studio?: FranchiseStudioState;
}

export interface SeedSuggestion {
  label: string;
  seed: string;
  tom: TonePreset;
  foco: CommercialFocus;
  ritmo: TikTokRhythm;
}

// ===== EVOLUÇÃO DEFINITIVA DO CÂNONE: ESTÚDIO INTELIGENTE =====

export type AgentId =
  | 'showrunner'
  | 'roteirista'
  | 'editor_literario'
  | 'continuidade'
  | 'psicologo'
  | 'diretor_cinematografico'
  | 'diretor_arte'
  | 'design_diretor'
  | 'dept_cabelo'
  | 'dept_trajes'
  | 'dept_ambiente'
  | 'dept_incoerencia'
  | 'acao'
  | 'worldbuilding'
  | 'diversidade'
  | 'produtor'
  | 'comercial'
  | 'pesquisador'
  | 'auditor_independente';

export type AutomationMode = 'manual' | 'sugestao_automatica' | 'exige_autorizacao';

export interface AgentProfile {
  id: AgentId;
  nome: string;
  especialidade: string;
  missao: string;
  criteriosAvaliacao: string[];
  escopoContexto: string;
  modoPadrao: AutomationMode;
  ferramentaExterna?: string;
}

export type FindingImpact = 'alto' | 'medio' | 'baixo';
export type FindingUrgency = 'imediata' | 'proxima_revisao' | 'opcional';

export interface AgentFinding {
  id: string;
  gravidade: AuditSeverity;
  impacto: FindingImpact;
  urgencia: FindingUrgency;
  categoria: string;
  titulo: string;
  evidencia: string;
  recomendacao: string;
  areaAfetada: string;
  verificadoSegundaEtapa?: boolean;
  notaVerificacao?: string;
}

export interface AgentRunResult {
  runId: string;
  agentId: AgentId;
  agentName: string;
  executadoEm: string;
  cacheHit: boolean;
  parecerExecutivo: string;
  divergenciaOuRisco: string;
  pontosFortes: string[];
  achados: AgentFinding[];
  propostaConcreta: string;
  duracaoMs: number;
  tokensEstimados: number;
  verificacaoIndependente?: {
    aprovado: boolean;
    parecerAuditor: string;
    regressaoDetectada: boolean;
    verificadoEm: string;
  };
}

export type MemoryStatus = 'confirmado' | 'hipotese' | 'proposta' | 'indefinido';
export type MemoryCategory =
  | 'personagem'
  | 'relacao'
  | 'cronologia'
  | 'local'
  | 'regra_fisica_tech'
  | 'poder_limite'
  | 'traje_evolucao'
  | 'evento_chave'
  | 'segredo'
  | 'pista_plantada'
  | 'reviravolta_planejada'
  | 'destino'
  | 'decisao_aprovada'
  | 'decisao_rejeitada';

export interface FranchiseMemoryEntry {
  id: string;
  categoria: MemoryCategory;
  titulo: string;
  conteudo: string;
  status: MemoryStatus;
  origem: string;
  atualizadoEm: string;
  relacionados?: string[];
  impactoSeAlterado?: string;
}

export interface VersionSnapshot {
  id: string;
  criadoEm: string;
  autor: string;
  agenteId?: AgentId;
  alvo: string;
  alvoTipo?: 'pilar' | 'cena_livre';
  sessionId?: string;
  resumoMudanca: string;
  conteudoAnterior: string;
  conteudoNovo: string;
  aprovacao: 'pendente' | 'aprovada' | 'revertida';
}

export interface RippleAlert {
  id: string;
  criadoEm: string;
  origemAlteracao: string;
  areasImpactadas: string[];
  explicacao: string;
  severidade: 'critico' | 'medio' | 'baixo';
  resolvido: boolean;
}

export interface WritersRoomCritique {
  agentId: AgentId;
  agentName: string;
  foco: string;
  pontosFortes: string[];
  criticas: string[];
  conflitoComOutroAgente?: string;
  sugestaoDireta: string;
}

export interface WritersRoomSession {
  id: string;
  criadoEm: string;
  alvoTitulo: string;
  cenaOriginal: string;
  objetivo: string;
  criticas: WritersRoomCritique[];
  versaoSintetizada: string;
  resumoMelhorias: string[];
  decisoesPreservadas: string[];
  divergenciasAbertas: string[];
  status: 'pendente' | 'aprovada' | 'rejeitada' | 'revertida';
}

export interface CharacterDeepAnalysis {
  personagem: string;
  geradoEm: string;
  nucleoPsicologico: string;
  feridasEmocionais: string;
  desejoVsNecessidade: string;
  contradicoesVivas: string[];
  medosETrigger: string;
  comportamentoCotidiano: string[];
  vozEFalasCaracteristicas: string[];
  relacoesCriticas: Array<{ com: string; dinamica: string; tensaoOculta: string }>;
  arcoPrevisto: string;
  riscoDeEstereotipoOuClicher: string;
  nivelEmpatiaCriterios: string;
}

export interface CharacterSimulationResult {
  id: string;
  criadoEm: string;
  personagemA: string;
  personagemB: string;
  cenario: string;
  dialogoSimulado: Array<{ falante: string; fala: string; subtexto: string; acao: string }>;
  analiseCoerencia: string;
  pontosDeAtritoRealistas: string[];
  revelacaoEmocional: string;
}

export interface VisualReferenceLock {
  id: string;
  personagem: string;
  rostoIdentidade: string;
  idadeAparente: string;
  cabelo: string;
  proporcoesCorpo: string;
  figurinoOficial: string;
  paletaHex: string[];
  regrasProibidas: string[];
  aprovadoEm: string;
  travado: boolean;
}

export interface VisualConsistencyReport {
  id: string;
  criadoEm: string;
  tipoPeca: string;
  personagemAlvo: string;
  descricaoGerada: string;
  promptMestreTravado: string;
  alinhamentoComReferencia: 'alinhado' | 'atencao' | 'divergente';
  alertasDeDrift: string[];
  direcaoDeLuzECamera: string;
  observacaoDependenciaImagem: string;
}

export interface ResearchSource {
  title: string;
  url: string;
}

export interface ResearchFinding {
  id: string;
  criadoEm: string;
  consulta: string;
  sintese: string;
  fatosVerificados: Array<{
    afirmacao: string;
    confiabilidade: 'alta' | 'media' | 'baixa';
    fonteIndicada: string;
    dataReferencia: string;
  }>;
  hipotesesCriativas: string[];
  impactoNaFranquia: string;
  fontesWeb: ResearchSource[];
  groundingAtivo: boolean;
}

export interface AudienceProfileFeedback {
  perfil: string;
  ganchoCuriosidade: string;
  riscoDeAbandono: string;
  apegoPersonagens: string;
  emocaoPrincipal: string;
  clarezaEEntendimento: string;
  recompensaDramatica: string;
  vontadeDeVerProximo: string;
}

export interface AudienceSimulationReport {
  id: string;
  criadoEm: string;
  alvo: string;
  avisoSimulacao: string;
  sinteseGeral: string;
  momentosFortes: string[];
  pontosDeQueda: string[];
  perfis: AudienceProfileFeedback[];
  ajustesSugeridos: string[];
}

export interface ProductionTask {
  id: string;
  fase: string;
  titulo: string;
  responsavelPerfil: string;
  dependencias: string[];
  complexidade: 'baixa' | 'media' | 'alta' | 'critica';
  estimativa: string;
  recursosNecessarios: string[];
  status: 'pendente' | 'em_andamento' | 'bloqueada' | 'concluida';
  impedimento?: string;
}

export interface ProductionPlan {
  id: string;
  criadoEm: string;
  resumoExecutivo: string;
  etapas: string[];
  tarefas: ProductionTask[];
  impedimentosCriticos: string[];
  planoEpisodios: Array<{ episodio: string; prioridade: string; recursosChave: string; risco: string }>;
  orcamentoConceitual: string;
}

export interface IntelligenceHubReport {
  geradoEm: string;
  sinteseExecutiva: string;
  saudeNarrativa: Array<{
    dimensao: string;
    estado: 'solido' | 'atencao' | 'critico';
    criterio: string;
    evidencia: string;
  }>;
  recomendacoesPrioritarias: Array<{
    prioridade: 'alta' | 'media' | 'baixa';
    agenteOrigem: string;
    acao: string;
    porQueAgora: string;
  }>;
  conflitosEntreAgentes: string[];
  pendenciasCriticas: string[];
}

export interface StudioTemplate {
  id: string;
  nome: string;
  categoria: 'desenvolvimento' | 'auditoria' | 'direcao_arte' | 'planejamento' | 'producao';
  descricao: string;
  estruturaReutilizavel: string;
  criadoEm: string;
  origemMetodo: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  franchiseId?: string;
  tipo: 'agente' | 'auditoria' | 'memoria' | 'versao' | 'pesquisa' | 'producao' | 'template' | 'sistema';
  autor: string;
  descricao: string;
}

export interface ApiUsageStats {
  totalChamadas: number;
  cacheHits: number;
  erros: number;
  retries: number;
  tokensEstimadosTotal: number;
  ultimaChamadaEm?: string;
  porAgente: Record<string, number>;
}

export interface FranchiseStudioState {
  memoria: FranchiseMemoryEntry[];
  versoes: VersionSnapshot[];
  travas: string[];
  alertasImpacto: RippleAlert[];
  referenciasVisuais: VisualReferenceLock[];
  ultimoHub?: IntelligenceHubReport;
  ultimoPlanoProducao?: ProductionPlan;
  ultimaSalaRoteiristas?: WritersRoomSession;
  historicoSalas: WritersRoomSession[];
  ultimasAnalisesAgentes: AgentRunResult[];
  analisesPersonagens: CharacterDeepAnalysis[];
  simulacoesPersonagens: CharacterSimulationResult[];
  relatoriosVisuais: VisualConsistencyReport[];
  pesquisas: ResearchFinding[];
  simulacoesPublico: AudienceSimulationReport[];
  automacaoAgentes: Partial<Record<AgentId, AutomationMode>>;
  cenasLivresSalvas?: Record<string, string>;
  ultimaCenaRestaurada?: {
    titulo: string;
    texto: string;
    restauradaEm: string;
  };
  governanca?: {
    records: GovernanceRecord[];
    transitions: GovernanceTransitionLog[];
  };
  centralIntegridade?: CentralIntegridadeState;
  pesquisasDesign?: DesignResearchPacket[];
  varredurasIncoerencia?: IncoherenceSweepReport[];
  trailerProjeto?: TrailerProjectConfig;
}

// ===== PROTOCOLO OBRIGATÓRIO DE VALIDAÇÃO FUNCIONAL =====

export type ValidationStatus =
  | 'aprovada'
  | 'reprovada'
  | 'parcial'
  | 'bloqueada_externa'
  | 'nao_testada';

export type ValidationCategory =
  | 'individual'
  | 'agente_real'
  | 'memoria'
  | 'integracao'
  | 'correcao_auto'
  | 'seguranca'
  | 'desempenho'
  | 'portabilidade'
  | 'dependencia_externa';

export interface ValidationTestResult {
  id: string;
  categoria: ValidationCategory;
  nome: string;
  status: ValidationStatus;
  criterioObjetivo: string;
  executadoEm: string;
  versao: string;
  duracaoMs?: number;
  evidencia: string;
  falhaEncontrada?: string;
}

export interface IndependentFinalAudit {
  geradoEm: string;
  versao: string;
  vereditoHonesto: string;
  aprovadas: string[];
  reprovadas: string[];
  parciais: string[];
  falhasCriticas: string[];
  dependenciasExternas: string[];
  limitacoesTecnicas: string[];
  planoCorrecao: string[];
}

export interface ValidationSuiteRun {
  runId: string;
  versao: string;
  executadoEm: string;
  modo: 'rapida' | 'agentes' | 'completa';
  resumo: {
    aprovada: number;
    reprovada: number;
    parcial: number;
    bloqueada_externa: number;
    nao_testada: number;
  };
  resultados: ValidationTestResult[];
  auditoriaFinal?: IndependentFinalAudit;
}

// ===== ESTÚDIO MULTI-DEPARTAMENTOS, INCOERÊNCIA ZERO & TRAILER 9:16 =====

export type DepartmentDiscipline =
  | 'design'
  | 'cabelo'
  | 'trajes'
  | 'ambiente'
  | 'personagens'
  | 'som'
  | 'tecnologia'
  | 'incoerencia';

export interface FullCastMember {
  id: string;
  nome: string;
  idadeAparente: string;
  categoria: 'protagonista' | 'antagonista' | 'aliado_comunidade' | 'culto_desertores' | 'civil_antagonico' | 'memoria_nucleo';
  comunidadeOuAfiliacao: string;
  papelNarrativo: string;
  apareceNosEpisodios: string[];
  cabeloId: string;
  trajeIds: string[];
  tracosFisicosERosto: string;
  feridaOuMotivacao: string;
  estadoCronologico: string;
  corAssinaturaHex: string;
  promptVisualLock2D: string;
}

export interface HairStyleProfile {
  id: string;
  nomeEstilo: string;
  curvaturaTextura: '1A-1C Liso' | '2A-2C Ondulado' | '3A-3C Cacheado' | '4A-4C Crespo' | 'Grisalho / Misto';
  origemHumanaEComunidade: string;
  personagensAssociados: string[];
  manutencaoPosPulso: string;
  efeitoClimaEUmidade: string;
  significadoCulturalOuTatico: string;
  paletaTomHex: string[];
  promptKling2D: string;
}

export type WardrobeCategory =
  | 'padronizado_comunidade'
  | 'casual_familiar'
  | 'rasgado_remendado'
  | 'heroico_evolucao'
  | 'torre_antagonista';

export interface WardrobeSpecItem {
  id: string;
  nome: string;
  categoria: WardrobeCategory;
  comunidadeOuUso: string;
  quemVeste: string[];
  aparenciaEMateriais: string;
  desgasteERemendos: string;
  climaEFuncionalidade: string;
  paletaHex: string[];
  regraContinuidade: string;
  promptKling2D: string;
}

export interface EnvironmentSpecItem {
  id: string;
  nome: string;
  episodiosRelacionados: string[];
  climaUmidadeTemperatura: string;
  iluminacaoEPaletaHex: string[];
  arquiteturaEMateriais: string;
  floraHeraERetomada: string;
  acusticaESilencio: string;
  regraTercoInferior9x16: string;
  elementosProibidos: string[];
  promptCenario2D: string;
}

export interface DesignResearchPacket {
  id: string;
  criadoEm: string;
  departamento: Exclude<DepartmentDiscipline, 'incoerencia'>;
  pedido: string;
  temaPesquisa: string;
  executionMode?: string;
  modeNotice?: string;
  pesquisaVerificada: {
    sintese: string;
    fatosReais: Array<{ fato: string; aplicacaoNaObra: string; fonte: string }>;
    coresReferenciasHex: string[];
    fontesWeb: ResearchSource[];
    groundingAtivo: boolean;
  };
  parecerDesign: {
    decisaoEstetica: string;
    especificacaoDetalhada: string;
    coerenciaComPaletaECanone: string;
    alertasEvitados: string[];
  };
  revisaoFinal: {
    aprovadoPorContinuidadeEDiversidade: boolean;
    conclusaoExecutiva: string;
    promptPronto2D: string;
  };
}

export interface IncoherencePatchProposal {
  id: string;
  titulo: string;
  categoria: 'cronologia' | 'poder_limite' | 'tecnologia_pulso' | 'personagem' | 'traje_cabelo_ambiente' | 'tom_pov';
  gravidade: 'alta' | 'media' | 'baixa';
  episodioOuAlvo: string;
  targetPath: {
    tipo: 'episodio_campo' | 'episodio_cena_campo' | 'mundo_campo' | 'personagem_campo' | 'traje_campo' | 'episodio_cena_dramatica' | 'cronica_geral' | 'prompt_campo';
    episodioNumero?: number;
    cenaIndice?: number;
    campo: string;
    alvoNome?: string;
  };
  regraCanonicaViolada: string;
  evidenciaTextoAntes: string;
  textoCorrigidoProposto: string;
  impactoEmOutrasCenas: string;
  aplicada?: boolean;
  aplicadaEm?: string;
}

export interface IncoherenceSweepReport {
  id: string;
  executadoEm: string;
  modeloUsado: string;
  executionMode?: string;
  modeNotice?: string;
  varreduraDeterministicaAchados: number;
  statusGeral: 'BLINDADO_100' | 'PENDENCIAS_CORRIGIVEIS' | 'CRITICO_BLOQUEADO';
  diagnosticoCompleto: string;
  chatAgentesIncoerencia: Array<{
    agente: string;
    papel: string;
    veredito: string;
    pontosChecados: string;
  }>;
  propostasCorrecao: IncoherencePatchProposal[];
}

export type TrailerVisualPreset =
  | 'glitch_cell_1pct'
  | 'blackout_skyline'
  | 'moss_bridge_dawn'
  | 'campfire_circle'
  | 'subway_lead_case'
  | 'nanomesh_awaken'
  | 'four_seconds_late'
  | 'porcelain_tower_ring'
  | 'split_amber_blue'
  | 'colosso_silhouette';

export interface TrailerSceneClip {
  id: string;
  ordem: number;
  titulo: string;
  ato: string;
  duracaoSeg: number;
  narracao: string;
  legendaCurta: string;
  palavraDestaque: string;
  visualPreset: TrailerVisualPreset;
  assetImageUrl?: string;
  paletaDominanteHex: string[];
  somCamada: 'silencio_1s' | 'fogueira_violao' | 'subgrave_torre' | 'estalo_metal_trama' | 'toque_notificacao_400';
  cameraMovimento: 'push_in' | 'pan_vertical' | 'split_screen' | 'shake_impact' | 'slow_zoom_out';
  promptKeyframe2D: string;
}

export interface TrailerProjectConfig {
  id: string;
  titulo: string;
  formato: '9:16 Vertical (1080x1920)';
  atualizadoEm: string;
  clips: TrailerSceneClip[];
}

