import type { FranchiseBible } from '../types';

export function bibleToMarkdown(bible: FranchiseBible): string {
  const lines: string[] = [
    `# ${bible.tituloDaFranquia}`,
    `> ${bible.subtitulo}`,
    '',
    `**Semente Original:** ${bible.sementeOriginal}`,
    '',
    '---',
    '',
    '## Visão Geral',
    `- **Logline:** ${bible.logline}`,
    `- **Promessa Emocional:** ${bible.promessaEmocional}`,
    `- **Conflito Filosófico:** ${bible.conflitoFilosofico}`,
    `- **Público-Alvo:** ${bible.publicoAlvo}`,
    `- **Comparativos de Mercado:** ${bible.comparativosDeMercado}`,
    `- **Diferencial Anti-Genérico:** ${bible.diferencialAntiGenerico}`,
    '',
    '## O Que Você Não Disse, Mas Foi Completado',
    ...bible.pontosCegosPreenchidos.map(
      (item, i) =>
        `${i + 1}. **${item.dimensao}**\n   - Você disse: ${item.voceDisse}\n   - Cânone completou: ${item.canonCompletou}\n   - Por que importa: ${item.porQueImporta}`
    ),
    '',
    `## 01. Mundo & Mitologia — ${bible.mundo.nomeDoMundo}`,
    `- **Regra Fundamental:** ${bible.mundo.regraFundamental}`,
    `- **Custo do Poder:** ${bible.mundo.custoDoPoder}`,
    `- **Limite Inquebrável:** ${bible.mundo.limiteInquebravel}`,
    `- **História Oculta:** ${bible.mundo.historiaOculta}`,
    `- **Artefato Central:** ${bible.mundo.artefatoCentral}`,
    `- **Tabu Social:** ${bible.mundo.tabuSocial}`,
    '',
    '### Facções',
    ...bible.mundo.faccoes.map(
      (f) => `- **${f.nome}**: ${f.filosofia} | Símbolo: ${f.simboloVisual} | Tensão: ${f.tensaoComHeroi}`
    ),
    '',
    '### Arco de 3 Temporadas',
    ...bible.mundo.arcoTresTemporadas.map((a, i) => `${i + 1}. ${a}`),
    '',
    '## 02. Personagens',
    ...bible.personagens.flatMap((p) => [
      `### ${p.nome} (${p.papel} · ${p.arquetipo})`,
      `- **Cor assinatura:** ${p.corAssinaturaNome} (${p.corAssinaturaHex})`,
      `- **Ferida emocional:** ${p.feridaEmocional}`,
      `- **Desejo consciente vs necessidade inconsciente:** ${p.desejoConsciente} / ${p.necessidadeInconsciente}`,
      `- **Falha fatal:** ${p.falhaFatal}`,
      `- **Arco:** ${p.arcoDeTransformacao}`,
      `- **Gesto/tique visual:** ${p.gestoOuTiqueVisual}`,
      `- **Química com elenco:** ${p.quimicaComElenco}`,
      '',
    ]),
    '## 03. Trajes & Merchandising',
    `- **Silhueta a 50 metros:** ${bible.trajes.silhuetaCinquentaMetros}`,
    `- **Emblema icônico:** ${bible.trajes.emblemaIconico}`,
    `- **Materiais & texturas:** ${bible.trajes.paletaDeMateriais}`,
    `- **Assinatura cromática do traje:** ${bible.trajes.assinaturaDeCorDoTraje}`,
    '',
    '### Evolução do Traje',
    ...bible.trajes.evolucaoDeTraje.map(
      (e) => `- **${e.estagio}** (${e.momentoDaHistoria}): ${e.descricaoVisual} | Materiais: ${e.materiaisETexturas}`
    ),
    '',
    '### Produtos Vendáveis',
    ...bible.trajes.produtosVendaveis.map(
      (m) => `- **${m.produto}** (${m.categoria}): ${m.detalheDesejavel} | Público: ${m.publicoComprador}`
    ),
    '',
    '## 04. Cores & Cinematografia',
    `- **Tese cromática:** ${bible.cores.teseCromatica}`,
    `- **Contraste herói vs vilão:** ${bible.cores.contrasteHeroiVsVilao}`,
    `- **Evolução na temporada:** ${bible.cores.evolucaoCromaticaTemporada}`,
    `- **Iluminação e lentes:** ${bible.cores.iluminacaoELentes}`,
    `- **Composição vertical 9:16:** ${bible.cores.regraDeComposicaoVertical}`,
    '',
    '### Paleta 60-30-10',
    ...bible.cores.paleta.map(
      (c) => `- **${c.nome}** \`${c.hex}\` (${c.proporcao}) — ${c.papelEmocional} | Uso: ${c.ondeAparece}`
    ),
    '',
    '## 05. Temporada TikTok (9:16)',
    ...bible.episodios.flatMap((ep) => {
      const epLines = [
        `### Episódio ${ep.numero}: ${ep.titulo} (${ep.duracaoEstimada})`,
        `- **Gancho (0–1,5s):** ${ep.ganchoInicial}`,
        `- **Conflito:** ${ep.conflitoCentral}`,
        `- **Micro-virada:** ${ep.microVirada}`,
        `- **Cliffhanger:** ${ep.cliffhangerFinal}`,
        `- **Câmera:** ${ep.direcaoDeCamera}`,
        `- **Pergunta para comentários:** ${ep.perguntaParaComentarios}`,
      ];
      if (ep.cenasDramaticas && ep.cenasDramaticas.length > 0) {
        epLines.push('', '**Estrutura Dramática (Cenas):**');
        ep.cenasDramaticas.forEach((s) => {
          epLines.push(
            `- **${s.cena}** (${s.localEMomento}): ${s.acaoEProgressao} | *Diálogo:* ${s.dialogoChave} | *Consequência:* ${s.consequencia}`
          );
        });
      }
      if (ep.roteiroDecupado && ep.roteiroDecupado.length > 0) {
        epLines.push('', '**Roteiro Decupado:**');
        ep.roteiroDecupado.forEach((b) => {
          epLines.push(
            `- \`${b.tempo}\` | **Plano:** ${b.planoECamera} | **Ação/Cor:** ${b.acaoECor} | **Áudio:** ${b.audioESfx} | **Fala:** "${b.falaOuNarracao}"`
          );
        });
      }
      epLines.push('');
      return epLines;
    }),
    '## 06. Identidade Sonora',
    `- **Tema principal:** ${bible.som.temaMusicalPrincipal}`,
    `- **Instrumentação:** ${bible.som.instrumentacaoAssinatura}`,
    `- **Assinatura do poder:** ${bible.som.assinaturaSonoraDoPoder}`,
    `- **Uso do silêncio:** ${bible.som.usoDoSilencio}`,
    `- **Direção de voz:** ${bible.som.direcaoDeVozENarracao}`,
    '',
  ];

  if (bible.cronica) {
    lines.push(
      '## Crônica Literária (Voz de Fogueira · Até 5.000 caracteres)',
      `### ${bible.cronica.geral.titulo}`,
      `> ${bible.cronica.geral.epigrafe}`,
      '',
      bible.cronica.geral.texto,
      ''
    );

    if (bible.cronica.capitulosComunidades.length > 0) {
      lines.push('### Capítulos das Comunidades');
      bible.cronica.capitulosComunidades.forEach((cap) => {
        lines.push(
          '',
          `#### ${cap.numero}. ${cap.titulo} — ${cap.comunidade}`,
          `> ${cap.epigrafe}`,
          `- **Ferida real:** ${cap.feridaReal}`,
          `- **Apoio e força:** ${cap.apoioEForca}`,
          `- **Papel na história:** ${cap.papelNaHistoria}`,
          ''
        );
        if (cap.texto) {
          lines.push(cap.texto, '');
        }
      });
    }
  }

  if (bible.canonBloco1) {
    const c = bible.canonBloco1;
    lines.push(
      '## Regras Fechadas — Bloco 1 (Itens 1 a 13)',
      '### 01. Matriz do Sem-Rosto',
      `- **Controla:** ${c.regrasSemRosto.controla}`,
      `- **Rastreia:** ${c.regrasSemRosto.rastreia}`,
      `- **Fabrica:** ${c.regrasSemRosto.fabrica}`,
      `- **Influência psicológica:** ${c.regrasSemRosto.influenciaPsicologica}`,
      '',
      '### 02. O Dia Zero (Pulso Branco)',
      `- **Mecanismo único:** ${c.diaZero.mecanismoUnico}`,
      `- **Aviões e veículos:** ${c.diaZero.avioesEVeiculos}`,
      `- **Hospitais e infra:** ${c.diaZero.hospitaisEInfra}`,
      `- **Usinas e armas:** ${c.diaZero.usinasEArmas}`,
      `- **Abastecimento e dinheiro:** ${c.diaZero.abastecimentoEDinheiro}`,
      '',
      '### 03. Regra Real da Invisibilidade Analógica',
      `- **Não controla:** ${c.invisibilidadeAnalogica.oqueNaoControla}`,
      `- **Ainda detecta:** ${c.invisibilidadeAnalogica.oqueAindaDetecta}`,
      `- **Como se esconder:** ${c.invisibilidadeAnalogica.comoAHumanidadeSeEsconde}`,
      '',
      '### 04. Origem do Núcleo de Âmbar-Ferro',
      `- **Propósito:** ${c.origemNucleo.criadoresEProposito}`,
      `- **Por que na estação:** ${c.origemNucleo.porQueNaEstacao}`,
      `- **Por que escolheu os quatro:** ${c.origemNucleo.porQueEscolheuOsQuatro}`,
      '',
      '### 05. Personalidades Cotidianas (Os 5 Amigos Fora do Trauma)',
      ...c.personalidadesCotidianas.map(
        (p) =>
          `- **${p.nome}** (${p.papelCurto}) | Humor: ${p.temperamentoEHumor} | Hábitos: ${p.interessesEHabitos} | Visão: ${p.opiniaoSobreOMundo} | Defeito: ${p.defeitoCotidiano} | Conflito: ${p.comoLidaComConflito}`
      ),
      '',
      '### 06. Caio & Téo Antes da Traição',
      ...c.historiaCaioETeo.map((h) => `- ${h}`),
      '',
      `### 07. Competência de Téo — ${c.competenciaDeTeo.titulo}`,
      ...c.competenciaDeTeo.habilidades.map((h) => `- ${h}`),
      `- **Por que é indispensável:** ${c.competenciaDeTeo.porQueEIndispensavel}`,
      '',
      '### 08. Limites de Maya',
      `- **O que faz:** ${c.limitesDeMaya.oQueFaz}`,
      `- **Quem percebe:** ${c.limitesDeMaya.quemPercebe}`,
      `- **Quais memórias:** ${c.limitesDeMaya.quaisMemorias}`,
      `- **O que nunca faz:** ${c.limitesDeMaya.oQueNuncaFaz}`,
      '',
      `### 09. Biografia do Sem-Rosto (${c.biografiaSemRosto.nomeOriginal})`,
      `- **Passado:** ${c.biografiaSemRosto.passado}`,
      `- **Perda decisiva:** ${c.biografiaSemRosto.perdaDecisiva}`,
      `- **Decisões justificáveis:** ${c.biografiaSemRosto.decisoesJustificaveis}`,
      `- **Ponto de ruptura:** ${c.biografiaSemRosto.pontoDeRuptura}`,
      '',
      '### 10. Fichas Técnicas dos Poderes',
      ...c.fichasPoderes.map(
        (p) =>
          `- **${p.personagem} (${p.poder})** | Alcance: ${p.alcance} | Duração: ${p.duracao} | Ativação: ${p.ativacao} | Recuperação: ${p.recuperacao} | Excesso: ${p.usoExcessivo}`
      ),
      '',
      '### 11. Nanotecnologia de Caio (A Trama)',
      `- **Massa fixa:** ${c.nanotecnologiaCaio.massaECapacidade}`,
      `- **Proteção:** ${c.nanotecnologiaCaio.oQueProtege}`,
      `- **Materiais:** ${c.nanotecnologiaCaio.materiaisCompativeis}`,
      `- **Expansão:** ${c.nanotecnologiaCaio.expansaoMaxima}`,
      `- **Evolução:** ${c.nanotecnologiaCaio.evolucao}`,
      '',
      '### 12. Fusão Estrutural de Davi',
      `- **Compatíveis:** ${c.fusaoDavi.materiaisCompativeis}`,
      `- **Incompatíveis:** ${c.fusaoDavi.materiaisIncompativeis}`,
      `- **Condições:** ${c.fusaoDavi.condicoesFisicas}`,
      `- **Limite de massa:** ${c.fusaoDavi.limiteDeMassa}`,
      '',
      '### 13. Emoções vs A Trama (Caio)',
      ...c.regraEmocoesCaio.map((r) => `- **${r.estado}:** ${r.efeitoRealNaTrama}`),
      ''
    );
  }

  if (bible.canonBloco2) {
    const d = bible.canonBloco2;
    lines.push(
      '## Bloco 2 — Dossiê Completo (18 Diretrizes)',
      '### 01. Ligação Pessoal Caio ↔ Henrique',
      `- **Passado:** ${d.relacaoCaioHenrique.vinculoNoPassado}`,
      `- **O que Henrique sabe:** ${d.relacaoCaioHenrique.oQueHenriqueSabeDeCaio}`,
      `- **Argumento perigoso:** ${d.relacaoCaioHenrique.argumentoPerigoso}`,
      `- **Espelho moral:** ${d.relacaoCaioHenrique.espelhoMoral}`,
      '',
      '### 02. Ruptura Gradual de Téo',
      ...d.rupturaGradualTeo.map((r) => `- **${r.etapa}** (${r.momento}): ${r.gatilhoConcreto} — *${r.pesoInterno}*`),
      '',
      '### 03. Consequências Reais do Apagão',
      ...d.consequenciasApagao.map((s) => `- **${s.sistema}:** ${s.comoFunciona} | Conflito: ${s.conflitoCotidiano}`),
      '',
      '### 04. Lógica dos Quatro Módulos',
      `- **Por que 4:** ${d.logicaQuatroModulos.porQueApenasQuatro}`,
      `- **Por que 4s atrás:** ${d.logicaQuatroModulos.porQueTeoChegouQuatroSegundosTarde}`,
      `- **Por que não há 5º módulo:** ${d.logicaQuatroModulos.porQueNaoHaQuintoModulo}`,
      '',
      '### 09. Ficha Operacional dos Colossos',
      `- **Dimensões:** ${d.regrasColossos.dimensoesEPeso}`,
      `- **Mobilidade:** ${d.regrasColossos.mobilidade}`,
      `- **Autonomia:** ${d.regrasColossos.autonomia}`,
      `- **Manutenção:** ${d.regrasColossos.manutencao}`,
      `- **Vulnerabilidades:** ${d.regrasColossos.vulnerabilidades}`,
      `- **Custo:** ${d.regrasColossos.custoDeOperacao}`,
      '',
      '### 10. Linha Temporal Oficial',
      ...d.linhaTemporal.map((t) => `- **${t.marco}** (${t.periodo}): ${t.evento}`),
      '',
      '### 12. Identidade das 5 Comunidades',
      ...d.comunidades.map((com) => `- **${com.nome}**: ${com.costumes} | Arquitetura: ${com.arquitetura} | Economia: ${com.economia} | Conflito: ${com.conflitoInterno}`),
      '',
      '### 15. Destino dos Personagens (T1 → T3)',
      ...d.destinosPersonagens.map((dp) => `- **${dp.nome}**: ${dp.decisaoIrreversivel} | Perda: ${dp.perdaOuCusto} | Final T3: ${dp.destinoFinalT3}`),
      '',
      '### 17. Hierarquia Oficial de Informações',
      ...d.hierarquiaCanon.map((h) => `- **[${h.nivel.toUpperCase()}] ${h.regra}:** ${h.detalhe}`),
      '',
      '### 18. Encerramento da Temporada 3 & Sacrifício da Trama',
      `- **T1:** ${d.encerramentoT3.preparacaoEmocionalT1}`,
      `- **T2:** ${d.encerramentoT3.preparacaoT2}`,
      `- **Ato final:** ${d.encerramentoT3.atoFinalDaTrama}`,
      `- **Resolução:** ${d.encerramentoT3.resolucaoFilosoficaEPessoal}`,
      ''
    );
  }

  lines.push(
    '## 07. Prompts Mestres (Anti-Genéricos)',
    ...bible.prompts.flatMap((pr) => [
      `### ${pr.titulo} (${pr.ferramentaIdeal})`,
      `**Objetivo:** ${pr.objetivo}`,
      `**Erros bloqueados:** ${pr.errosBloqueados}`,
      '',
      '```text',
      pr.promptCompleto,
      '```',
      '',
    ])
  );

  if (bible.ultimaAuditoria) {
    const a = bible.ultimaAuditoria;
    lines.push(
      '## Auditoria IA — Última Verificação',
      `- **Modo:** ${a.modo === 'externo' ? 'Texto externo' : 'Franquia ativa'}`,
      `- **Gerada em:** ${new Date(a.geradoEm).toLocaleString('pt-BR')}`,
      `- **Resumo executivo:** ${a.resumoExecutivo}`,
      `- **Diagnóstico de linguagem:** ${a.diagnosticoLinguagem}`,
      '',
      ...a.achados.map(
        (f, i) =>
          `${i + 1}. **[${f.gravidade.toUpperCase()} · ${f.status}]** ${f.titulo} (${f.ondeAparece}) — ${f.sugestaoCorrecao}`
      ),
      ''
    );
  }

  if (bible.studio) {
    const s = bible.studio;
    if (s.memoria.length > 0) {
      lines.push(
        '## Memória Oficial da Franquia',
        ...s.memoria.map((m) => `- **[${m.status.toUpperCase()} · ${m.categoria}] ${m.titulo}:** ${m.conteudo}`),
        ''
      );
    }
    if (s.pesquisas.length > 0) {
      lines.push(
        '## Pesquisas Factuais Verificadas',
        ...s.pesquisas.map(
          (p) =>
            `- **${p.consulta}:** ${p.sintese} (${p.fontesWeb.map((f) => f.url).join(', ')})`
        ),
        ''
      );
    }
    if (s.ultimoPlanoProducao) {
      lines.push(
        '## Plano Executivo de Produção',
        s.ultimoPlanoProducao.resumoExecutivo,
        ...s.ultimoPlanoProducao.tarefas.map(
          (t) => `- [${t.status}] **${t.fase} — ${t.titulo}** (${t.estimativa}, ${t.complexidade})`
        ),
        ''
      );
    }
  }

  return lines.join('\n');
}

export function downloadMarkdownFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
