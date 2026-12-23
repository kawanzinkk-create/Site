export type CentralAuditStatus =
  | 'APROVADO'
  | 'REVISAO_NECESSARIA'
  | 'REPROVADO'
  | 'NAO_VERIFICADO';

export type CentralModuleId =
  | 'pulso_tecnologia'
  | 'torre_conhecimento'
  | 'validacao_poderes'
  | 'combate_colossos'
  | 'cronologia_geografia'
  | 'causalidade_teo'
  | 'motivacao_henrique'
  | 'elenco_faccoes'
  | 'continuidade_visual'
  | 'episodios_ritmo'
  | 'arcos_temporadas'
  | 'originalidade_mercado';

export interface CentralModuleMeta {
  id: CentralModuleId;
  numero: number;
  nome: string;
  grupo: 'Mundo & Tech' | 'Poderes & Combate' | 'História & Elenco' | 'Produção & Futuro';
  resumo: string;
}

export const CENTRAL_MODULES_META: CentralModuleMeta[] = [
  {
    id: 'pulso_tecnologia',
    numero: 1,
    nome: 'Simulador de Regras Tech & Pulso Branco',
    grupo: 'Mundo & Tech',
    resumo: 'Verifica destruição, sobrevivência, fonte de energia e exceções pós-Pulso.',
  },
  {
    id: 'torre_conhecimento',
    numero: 2,
    nome: 'Auditor de Tech, Comunicação & Conhecimento',
    grupo: 'Mundo & Tech',
    resumo: 'Impede onisciência de Henrique e classifica origem de cada informação.',
  },
  {
    id: 'validacao_poderes',
    numero: 3,
    nome: 'Motor de Validação de Poderes',
    grupo: 'Poderes & Combate',
    resumo: 'Valida limites de massa, alcance, alvos, emoções e custos de Caio, Lina, Davi e Maya.',
  },
  {
    id: 'combate_colossos',
    numero: 4,
    nome: 'Simulador de Combate & Integridade Estrutural',
    grupo: 'Poderes & Combate',
    resumo: 'Checa física de Colossos (9m/24t/6h/4h), pontes, treino de Téo e separação conceitual.',
  },
  {
    id: 'cronologia_geografia',
    numero: 5,
    nome: 'Motor de Cronologia & Geografia',
    grupo: 'História & Elenco',
    resumo: 'Audita datas (Dia 0, 94, 96, 99–103, 106–109, 110, 112), distâncias e passagem do tempo.',
  },
  {
    id: 'causalidade_teo',
    numero: 6,
    nome: 'Auditor de Causalidade & Arcos (Téo)',
    grupo: 'História & Elenco',
    resumo: 'Garante preparação gradual da traição e rastreia pistas anteriores e reações.',
  },
  {
    id: 'motivacao_henrique',
    numero: 7,
    nome: 'Auditor de Motivação & Filosofia (Henrique)',
    grupo: 'História & Elenco',
    resumo: 'Diferencia contradição dramática intencional de erro de continuidade.',
  },
  {
    id: 'elenco_faccoes',
    numero: 8,
    nome: 'Registro de Elenco, Facções & Representação',
    grupo: 'História & Elenco',
    resumo: 'Audita autonomia das 5 comunidades e coerência de personagens secundários.',
  },
  {
    id: 'continuidade_visual',
    numero: 9,
    nome: 'Continuidade Visual & Inventário de Assets',
    grupo: 'Produção & Futuro',
    resumo: 'Rastreia rosto, figurino, sujeira, ferimentos, objetos e referências travadas.',
  },
  {
    id: 'episodios_ritmo',
    numero: 10,
    nome: 'Validador de Episódios & Ritmo (3 min / 9:16)',
    grupo: 'Produção & Futuro',
    resumo: 'Verifica duração oficial (~3 min), atos, tomadas e ausência de enchimento.',
  },
  {
    id: 'arcos_temporadas',
    numero: 11,
    nome: 'Planejador de Arcos & Dependências (T1–T3)',
    grupo: 'Produção & Futuro',
    resumo: 'Mapeia cadeias de preparação e destaca lacunas sem inventar fatos.',
  },
  {
    id: 'originalidade_mercado',
    numero: 12,
    nome: 'Auditor de Originalidade & Mercado',
    grupo: 'Produção & Futuro',
    resumo: 'Separa convenções de gênero, inspirações e identidade exclusiva de A Última Tela.',
  },
];

// 1. Equipamentos e Regras pós-Pulso
export type TechConservationState = 'destruido' | 'danificado' | 'parcial' | 'preservado';

export interface TechEquipmentRecord {
  id: string;
  nome: string;
  categoria:
    | 'eletronico_civil'
    | 'comunicacao'
    | 'energia'
    | 'veiculo'
    | 'industrial'
    | 'medico'
    | 'armazenamento'
    | 'sensor'
    | 'automatizado';
  origem: string;
  estado: TechConservationState;
  fonteEnergia: string;
  formaFuncionamento: string;
  limitacoes: string;
  historicoUtilizacao: string[];
  excecaoAutorizada: boolean;
  justificativaExcecao?: string;
}

// 2. Conhecimento de Henrique & Torre-Semente
export type KnowledgeClassification =
  | 'confirmado'
  | 'recebido'
  | 'inferido'
  | 'suspeita'
  | 'desconhecido';

export interface HenriqueKnowledgeRecord {
  id: string;
  fato: string;
  classificacao: KnowledgeClassification;
  origemVerificavel: string;
  infraestruturaComunicacao: string;
  alcanceSistema: string;
  dependeEnergia: boolean;
  sobreviveuPulso: boolean;
  desatualizado: boolean;
  momentoDescoberta: string;
  episodioReferencia?: number;
}

// 3. Poderes determinísticos
export interface PowerEmotionalRule {
  estado: string;
  consequenciaEspecifica: string;
  atrasoSeg?: number;
  retracaoSeg?: number;
}

export interface OfficialPowerSpec {
  id: 'caio_trama' | 'lina_ressonancia' | 'davi_fusao' | 'maya_miragem';
  nome: string;
  usuario: string;
  funcionamento: string;
  alcanceMaxMetros?: number;
  maxPessoasAfetadas?: number;
  massaMalhaKg?: number;
  massaFechoGramas?: number;
  exigeContatoFisico: boolean;
  exigeMemoriaAncorada?: boolean;
  condicoesAtivacao: string[];
  regrasEmocionais?: PowerEmotionalRule[];
  materiaisCompativeis?: string[];
  materiaisIncompativeis?: string[];
  limitacoes: string[];
  custosFisicosMentais: string[];
  tempoRecuperacao: string;
  possiveisFalhas: string[];
  evolucaoPermitida: string;
  situacoesNaoFunciona: string[];
  proibicoesAbsolutas: string[];
}

// 4. Colossos, Estruturas e Téo
export interface BridgeStructureSpec {
  id: string;
  nome: string;
  capacidadeCargaToneladas: number;
  estadoConservacao: string;
  suportaColosso24t: boolean;
  consequenciaImpacto: string;
}

export interface TeoTrainingLog {
  experienciaAnterior: string;
  treinamento: string;
  erros: string[];
  melhorias: string[];
  limitacoes: string[];
  conhecimentoAdquirido: string[];
  tempoNecessarioHoras: number;
}

// 5. Cronologia & Geografia
export interface TimelineEventSpec {
  id: string;
  diaReferencia: number | string;
  horario?: string;
  titulo: string;
  episodio?: number;
  personagensEnvolvidos: string[];
  local: string;
  consequenciaVegetalAmbiental: string;
}

export interface GeoLocationSpec {
  id: string;
  nome: string;
  descricao: string;
  posicaoMapa: string;
  distanciaDaPonteKm: number;
  tempoDeslocamentoPeHoras: number;
  condicoesAcesso: string;
  caracteristicasAmbientais: string;
  relacoesComLocais: string[];
  historicoAcontecimentos: string[];
}

// 6. Causalidade Téo
export interface CausalBeatSpec {
  id: string;
  etapa: string;
  dia: string;
  episodio: number;
  sinalObservavel: string;
  coerenciaPersonalidade: string;
  reacaoOutros: string;
}

// 7. Henrique Motivação & Filosofia
export interface HenriqueDecisionSpec {
  id: string;
  episodioOuMarco: string;
  decisao: string;
  alinhamentoFilosofico: string;
  classificacaoContradicao:
    | 'coerente'
    | 'contradicao_dramatica_intencional'
    | 'nova_informacao'
    | 'pressao_externa'
    | 'erro_continuidade';
  justificativa: string;
}

// 8. Comunidades & Secundários
export interface CommunityRegistryRecord {
  id: string;
  nome: string;
  identidade: string;
  origem: string;
  historia: string;
  objetivos: string;
  valores: string;
  recursos: string;
  limitacoes: string;
  organizacao: string;
  relacoesOutrosGrupos: string;
  conflitosInternos: string;
  relacaoProtagonistas: string;
  consequenciasDecisoes: string;
}

export interface SecondaryCharacterRecord {
  id: string;
  nome: string;
  funcao: string;
  motivacao: string;
  personalidade: string;
  relacoes: string;
  historico: string;
  conhecimentos: string;
  estadoAtual: string;
  destinoNarrativo: string;
}

// 9. Continuidade Visual & Assets
export interface VisualAssetCharacterSpec {
  nome: string;
  rosto: string;
  corpo: string;
  proporcoes: string;
  cabelo: string;
  olhos: string;
  marcasFisicas: string;
  figurino: string;
  acessorios: string;
  paletaHex: string[];
  postura: string;
  expressoesCaracteristicas: string;
  referenciaTravada: boolean;
}

export interface VisualAssetCostumeSpec {
  id: string;
  identificacao: string;
  materiais: string;
  cores: string;
  estadoConservacao: string;
  danos: string;
  sujeira: string;
  rasgos: string;
  alteracoesAutorizadas: string;
}

export interface VisualAssetObjectSpec {
  id: string;
  nome: string;
  dimensoesAproximadas: string;
  materiais: string;
  cor: string;
  estadoConservacao: string;
  personagemResponsavel: string;
  localizacaoAtual: string;
  historicoUtilizacao: string[];
}

export interface VisualAssetEnvironmentSpec {
  id: string;
  nome: string;
  arquitetura: string;
  materiais: string;
  iluminacao: string;
  paletaHex: string[];
  geografia: string;
  elementosFixos: string[];
  alteracoesDuranteNarrativa: string[];
}

export interface InjuryStateRecord {
  id: string;
  personagem: string;
  ferimento: string;
  episodioInicio: number;
  diaInicio: number;
  recuperacaoMinimaDias: number;
  permanente: boolean;
  estadoAtual: string;
}

// 10. Episódios & Ritmo
export interface EpisodeTimingSpec {
  numero: number;
  titulo: string;
  duracaoAlvoSeg: number;
  duracaoAtualSeg: number;
  qtdCenas: number;
  formato: '9:16 Vertical';
  aberturaDespertaInteresse: boolean;
  conflitoIdentificavel: boolean;
  possuiDesenvolvimento: boolean;
  possuiConsequencia: boolean;
  encerramentoJustificaContinuidade: boolean;
}

// 11. Arcos T1-T3
export interface NarrativeArcPlanRecord {
  id: string;
  temporada: 'T1' | 'T2' | 'T3';
  titulo: string;
  inicio: string;
  desenvolvimento: string;
  consequencias: string;
  resolucaoNecessaria: string;
  misteriosAbertos: string[];
  perguntasSemResposta: string[];
  cadeiaPreparacao: string[];
  lacunasPendentes: string[];
}

// 12. Originalidade
export interface OriginalityComparisonRecord {
  id: string;
  dimensao: string;
  classificacao:
    | 'convencao_genero'
    | 'inspiracao_reconhecivel'
    | 'semelhanca_estrutural'
    | 'risco_excessivo'
    | 'identidade_propria';
  referenciaExterna: string;
  diferencaPropria: string;
  riscoCriativoOuJuridico: string;
}

export interface MasterCanonRegistry {
  versaoCanone: number;
  atualizadoEm: string;
  pilaresConsolidados: string[];
  regrasGovernanca: string[];
  tecnologiasPulso: {
    regrasGerais: string[];
    equipamentos: TechEquipmentRecord[];
  };
  torreConhecimento: {
    regrasLimite: string[];
    itensConhecimentoHenrique: HenriqueKnowledgeRecord[];
  };
  poderesOficiais: OfficialPowerSpec[];
  combateEColossos: {
    alturaColossoM: number;
    massaColossoToneladas: number;
    autonomiaHoras: number;
    manutencaoHoras: number;
    categoriasSeparadas: {
      colossos: string;
      polidos: string;
      pilotos: string;
      cultoDaTela: string;
    };
    estruturasEPontes: BridgeStructureSpec[];
    aprendizadoTeo: TeoTrainingLog;
  };
  cronologiaGeografia: {
    datasOficiaisReferencia: Array<number | string>;
    eventos: TimelineEventSpec[];
    locais: GeoLocationSpec[];
    regrasAmbientais: string[];
  };
  causalidadeTeo: {
    exigePreparacaoPrev: boolean;
    sinais: CausalBeatSpec[];
  };
  filosofiaHenrique: {
    crencas: string[];
    objetivos: string[];
    medos: string[];
    contradicoesInternas: string[];
    justificativas: string[];
    limitesMorais: string[];
    relacaoTorre: string;
    relacaoHumanidade: string;
    transformacoesIdeologicas: string[];
    decisoes: HenriqueDecisionSpec[];
  };
  elencoComunidades: {
    comunidades: CommunityRegistryRecord[];
    secundarios: SecondaryCharacterRecord[];
  };
  inventarioVisual: {
    personagens: VisualAssetCharacterSpec[];
    figurinos: VisualAssetCostumeSpec[];
    objetos: VisualAssetObjectSpec[];
    ambientes: VisualAssetEnvironmentSpec[];
    ferimentos: InjuryStateRecord[];
  };
  episodiosPadrao: {
    duracaoOficialSeg: number;
    toleranciaMinSeg: number;
    toleranciaMaxSeg: number;
    formato: string;
    episodios: EpisodeTimingSpec[];
  };
  arcosTemporadas: NarrativeArcPlanRecord[];
  originalidade: OriginalityComparisonRecord[];
}

export type FindingSeverityLevel = 'alta' | 'media' | 'baixa';

export interface CentralFinding {
  id: string;
  moduloId: CentralModuleId;
  moduloNome: string;
  status: Exclude<CentralAuditStatus, 'APROVADO'>;
  gravidade: FindingSeverityLevel;
  causaChave: string;
  ondeOriginal: string;
  ondeConflitante: string;
  personagemOuEntidade?: string;
  episodiosAfetados: string[];
  regraViolada: string;
  regraOficialTexto: string;
  evidencia: string;
  explicacaoContradicao: string;
  consequenciaNarrativa: string;
  cenasPosterioresAfetadas: string[];
  alternativasCorrecao: string[];
}

export interface GroupedCauseReport {
  causaId: string;
  causaChave: string;
  tituloCentral: string;
  gravidade: FindingSeverityLevel;
  moduloOrigem: CentralModuleId;
  ocorrenciasIds: string[];
  episodiosAfetados: string[];
  regraRelacionada: string;
  solucaoEstruturalCentral: string;
  cenasPosterioresAfetadas: string[];
  decisaoHumana: 'pendente' | 'aprovada' | 'revisao_solicitada' | 'rejeitada';
  observacaoHumana?: string;
  decididoEm?: string;
  decididoPor?: string;
}

export interface ModuleExecutionSummary {
  moduloId: CentralModuleId;
  numero: number;
  nome: string;
  grupo: CentralModuleMeta['grupo'];
  status: CentralAuditStatus;
  verificacoesExecutadas: number;
  problemasDetectados: number;
  naoVerificados: number;
  resumo: string;
  evidenciasConsulta: string[];
}

export interface CentralAuditReport {
  reportId: string;
  identificacaoDocumento: string;
  versaoAnalisada: number;
  dataAnalise: string;
  entradaUtilizadaResumo: string;
  modulosUtilizados: CentralModuleId[];
  resultadosModulos: ModuleExecutionSummary[];
  problemasEncontrados: CentralFinding[];
  gruposCausaCentral: GroupedCauseReport[];
  gravidadeGeral: FindingSeverityLevel | 'nenhuma';
  regrasRelacionadas: string[];
  evidenciasContradicao: string[];
  consequenciasNarrativa: string[];
  solucoesRecomendadas: string[];
  dependenciasAfetadas: string[];
  decisaoHumana: {
    status: 'aguardando_aprovacao' | 'aprovado' | 'revisao_solicitada' | 'rejeitado';
    responsavel?: string;
    motivo?: string;
    data?: string;
  };
  resultadoFinal: CentralAuditStatus;
  analiseIaOpcional?: {
    executada: boolean;
    executadaEm?: string;
    modeloUtilizado?: string;
    avisoSeparacaoFatos: string;
    observacoesInterpretativas?: string;
    sugestoesReescrita?: string[];
    erro?: string;
  };
}

export interface CanonChangeHistoryEntry {
  id: string;
  moduloOrigem: CentralModuleId | 'registro_mestre';
  campoOuRegra: string;
  valorAnterior: string;
  novoValor: string;
  motivo: string;
  responsavel: string;
  data: string;
  aprovacao: 'aprovada_humano' | 'proposta_pendente' | 'rejeitada';
  documentosAfetados: string[];
}

export interface CentralIntegridadeState {
  registroMestre: MasterCanonRegistry;
  ultimoRelatorio?: CentralAuditReport;
  historicoRelatorios: CentralAuditReport[];
  historicoAlteracoes: CanonChangeHistoryEntry[];
}
