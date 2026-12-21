import type { CanonBlock2Suite, CanonTier } from '../types';

interface CanonDossierPanelProps {
  dossier: CanonBlock2Suite;
}

const TIER_META: Record<CanonTier, { label: string; textClass: string; borderClass: string }> = {
  inquebravel: {
    label: 'Regra inquebrável',
    textClass: 'text-[#E07A6B]',
    borderClass: 'border-[#E07A6B]/40',
  },
  definitivo: {
    label: 'Cânone definitivo',
    textClass: 'text-[#D4A14B]',
    borderClass: 'border-[#D4A14B]/40',
  },
  planejado: {
    label: 'Planejado (T2–T3)',
    textClass: 'text-[#7DB3D4]',
    borderClass: 'border-[#7DB3D4]/40',
  },
  aberto: {
    label: 'Aberto (não aprovado)',
    textClass: 'text-[#9C9A93]',
    borderClass: 'border-white/20',
  },
};

export function CanonDossierPanel({ dossier }: CanonDossierPanelProps) {
  return (
    <div className="space-y-14">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-medium text-[#D4A14B]">
          Bloco 2 · Aprofundamento Canônico (18 Diretrizes)
        </p>
        <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
          Dramaturgia, mundo habitável, destinos e hierarquia oficial
        </h2>
        <p className="text-sm leading-relaxed text-[#9C9A93]">
          Sem adicionar novos poderes, facções ou equipamentos: cada camada abaixo aprofunda o que
          já existe com consequência humana, limite físico e coerência até a terceira temporada.
        </p>
      </div>

      {/* SEÇÃO 1: RELAÇÕES, RUPTURA & NÚCLEO */}
      <section className="space-y-8 border-t border-white/10 pt-10">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#D4A14B]">Diretrizes 01, 02, 04, 08 & 13</p>
          <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Feridas pessoais, a ruptura de Téo e A Última Tela
          </h3>
        </div>

        {/* 01 & 08: Caio ↔ Henrique & Motivação de Henrique */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">01</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Ligação pessoal Caio ↔ Henrique
              </h4>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[#D4A14B]">Vínculo no passado</p>
                <p className="leading-relaxed text-[#E4E0D8]">
                  {dossier.relacaoCaioHenrique.vinculoNoPassado}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9C9A93]">O que Henrique sabe de Caio</p>
                <p className="leading-relaxed text-[#D8D4CB]">
                  {dossier.relacaoCaioHenrique.oQueHenriqueSabeDeCaio}
                </p>
              </div>
              <blockquote className="rounded border border-[#7DB3D4]/30 bg-[#0E0E10] px-4 py-3 text-xs italic leading-relaxed text-[#F4F1EA]">
                {dossier.relacaoCaioHenrique.argumentoPerigoso}
              </blockquote>
              <p className="text-xs leading-relaxed text-[#9C9A93] border-t border-white/10 pt-3">
                {dossier.relacaoCaioHenrique.espelhoMoral}
              </p>
            </div>
          </article>

          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">08</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Clara nas decisões e contradições de Henrique
              </h4>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[#7DB3D4]">Marca de Clara</p>
                <p className="leading-relaxed text-[#E4E0D8]">
                  {dossier.motivacaoHenrique.marcaDeClaraNasDecisoes}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9C9A93]">Como ele justificou o Pulso Branco</p>
                <p className="leading-relaxed text-[#D8D4CB]">
                  {dossier.motivacaoHenrique.justificativaInternaPulso}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#E07A6B]">Contradição fatal</p>
                <p className="leading-relaxed text-[#E4E0D8]">
                  {dossier.motivacaoHenrique.contradicaoFatal}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[#9C9A93] border-t border-white/10 pt-3">
                {dossier.motivacaoHenrique.porQueSeAproximaDeTeo}
              </p>
            </div>
          </article>
        </div>

        {/* 02: Ruptura gradual de Téo */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">02</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Escada gradual da ruptura de Téo (6 etapas)
            </h4>
          </div>
          <div className="divide-y divide-white/10 border-t border-white/10">
            {dossier.rupturaGradualTeo.map((step) => (
              <div
                key={step.etapa}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 py-4 text-sm items-start"
              >
                <div className="md:col-span-3 space-y-0.5">
                  <p className="font-semibold text-[#F4F1EA]">{step.etapa}</p>
                  <p className="font-mono text-xs text-[#D4A14B]">{step.momento}</p>
                </div>
                <div className="md:col-span-5 text-[#E4E0D8] leading-relaxed">
                  {step.gatilhoConcreto}
                </div>
                <div className="md:col-span-4 text-xs text-[#9C9A93] leading-relaxed">
                  {step.pesoInterno}
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* 04 & 13: Lógica dos 4 módulos + Significado de A Última Tela */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">04</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Lógica fechada dos quatro módulos
              </h4>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[#D4A14B]">Por que existem apenas 4</p>
                <p className="leading-relaxed text-[#E4E0D8]">
                  {dossier.logicaQuatroModulos.porQueApenasQuatro}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#D4A14B]">Por que Téo ficou 4 segundos atrás</p>
                <p className="leading-relaxed text-[#E4E0D8]">
                  {dossier.logicaQuatroModulos.porQueTeoChegouQuatroSegundosTarde}
                </p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-xs text-[#9C9A93]">Por que não há 5º módulo</p>
                <p className="leading-relaxed text-[#D8D4CB]">
                  {dossier.logicaQuatroModulos.porQueNaoHaQuintoModulo}
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">13</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Por que a obra se chama A Última Tela
              </h4>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[#D4A14B]">Papel dramático do celular de Téo</p>
                <p className="leading-relaxed text-[#E4E0D8]">
                  {dossier.significadoUltimaTela.papelDramatico}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#D4A14B]">Contradição central</p>
                <p className="leading-relaxed text-[#F4F1EA]">
                  {dossier.significadoUltimaTela.contradicaoCentral}
                </p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-xs text-[#9C9A93]">Evolução nas 3 temporadas</p>
                <p className="leading-relaxed text-[#D8D4CB]">
                  {dossier.significadoUltimaTela.evolucaoDoObjeto}
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* SEÇÃO 2: PERSONAGENS, AMIZADE & COMPLEXIDADE MORAL */}
      <section className="space-y-8 border-t border-white/10 pt-10">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#D4A14B]">Diretrizes 05, 06 & 07</p>
          <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Os cinco além dos poderes e a zona cinzenta moral
          </h3>
        </div>

        {/* 05 */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">05</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Os quatro portadores além de suas habilidades
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {dossier.protagonistasAlemDosPoderes.map((p) => (
              <div key={p.nome} className="space-y-2 border-t border-white/10 pt-4 text-sm">
                <h5 className="font-semibold text-[#F4F1EA]">{p.nome}</h5>
                <p className="text-xs text-[#D8D4CB] leading-relaxed">
                  <strong className="text-[#D4A14B] font-medium">Desejo sem poder:</strong>{' '}
                  {p.desejoSemPoder}
                </p>
                <p className="text-xs text-[#D8D4CB] leading-relaxed">
                  <strong className="text-[#F4F1EA] font-medium">Contradição:</strong>{' '}
                  {p.contradicao}
                </p>
                <p className="text-xs text-[#9C9A93] leading-relaxed">
                  <strong className="text-[#F4F1EA] font-medium">Decisão individual:</strong>{' '}
                  {p.decisaoIndividual}
                </p>
              </div>
            ))}
          </div>
        </article>

        {/* 06 */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">06</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Intimidade cotidiana dos cinco amigos antes da ruptura
            </h4>
          </div>
          <div className="divide-y divide-white/10 border-t border-white/10">
            {dossier.momentosCotidianosCinco.map((m) => (
              <div
                key={m.titulo}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 py-4 text-sm items-start"
              >
                <div className="md:col-span-3 space-y-0.5">
                  <p className="font-semibold text-[#F4F1EA]">{m.titulo}</p>
                  <p className="font-mono text-xs text-[#D4A14B]">{m.quando}</p>
                </div>
                <p className="md:col-span-6 text-[#E4E0D8] leading-relaxed">{m.cena}</p>
                <p className="md:col-span-3 text-xs text-[#9C9A93] leading-relaxed">{m.oQueProva}</p>
              </div>
            ))}
          </div>
        </article>

        {/* 07 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">07 · Lado da Torre</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Pessoas boas dentro do Culto da Tela
              </h4>
            </div>
            <div className="space-y-4 text-sm">
              {dossier.complexidadeMoral.bonsNoCulto.map((p) => (
                <div key={p.nome} className="space-y-1 border-t border-white/10 pt-3 first:border-0 first:pt-0">
                  <p className="font-semibold text-[#7DB3D4]">{p.nome}</p>
                  <p className="text-xs text-[#D8D4CB] leading-relaxed">{p.motivo}</p>
                  <p className="text-xs text-[#F4F1EA] leading-relaxed">{p.gestoHumano}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">07 · Lado Humano</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Pessoas cruéis ou duras fora da Torre
              </h4>
            </div>
            <div className="space-y-4 text-sm">
              {dossier.complexidadeMoral.crueisEntreHumanos.map((p) => (
                <div key={p.nome} className="space-y-1 border-t border-white/10 pt-3 first:border-0 first:pt-0">
                  <p className="font-semibold text-[#E07A6B]">
                    {p.nome}{' '}
                    <span className="font-normal text-xs text-[#9C9A93]">· {p.onde}</span>
                  </p>
                  <p className="text-xs text-[#E4E0D8] leading-relaxed">{p.atitude}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* SEÇÃO 3: MUNDO HABITÁVEL, COLOSSOS, CRONOLOGIA & COMUNIDADES */}
      <section className="space-y-8 border-t border-white/10 pt-10">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#D4A14B]">Diretrizes 03, 09, 10, 11 & 12</p>
          <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Sobrevivência real, engenharia dos Colossos e linha temporal oficial
          </h3>
        </div>

        {/* 03: Consequências reais do apagão */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">03</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Como o mundo continua funcionando sem eletrônica
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
            {dossier.consequenciasApagao.map((s) => (
              <div key={s.sistema} className="space-y-1.5 border-t border-white/10 pt-3">
                <p className="font-semibold text-sm text-[#D4A14B]">{s.sistema}</p>
                <p className="leading-relaxed text-[#E4E0D8]">{s.comoFunciona}</p>
                <p className="leading-relaxed text-[#9C9A93]">{s.conflitoCotidiano}</p>
              </div>
            ))}
          </div>
        </article>

        {/* 09: Regras concretas dos Colossos */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">09</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Ficha operacional dos Colossos (por que são ameaçadores, mas não invencíveis)
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
            <div className="border-t border-white/10 pt-3 space-y-1">
              <p className="text-[#7DB3D4] font-medium">Dimensões & peso</p>
              <p className="text-[#E4E0D8] leading-relaxed">{dossier.regrasColossos.dimensoesEPeso}</p>
            </div>
            <div className="border-t border-white/10 pt-3 space-y-1">
              <p className="text-[#7DB3D4] font-medium">Mobilidade</p>
              <p className="text-[#E4E0D8] leading-relaxed">{dossier.regrasColossos.mobilidade}</p>
            </div>
            <div className="border-t border-white/10 pt-3 space-y-1">
              <p className="text-[#7DB3D4] font-medium">Autonomia energética</p>
              <p className="text-[#E4E0D8] leading-relaxed">{dossier.regrasColossos.autonomia}</p>
            </div>
            <div className="border-t border-white/10 pt-3 space-y-1">
              <p className="text-[#7DB3D4] font-medium">Resistência</p>
              <p className="text-[#E4E0D8] leading-relaxed">{dossier.regrasColossos.resistencia}</p>
            </div>
            <div className="border-t border-white/10 pt-3 space-y-1">
              <p className="text-[#7DB3D4] font-medium">Manutenção exigida</p>
              <p className="text-[#E4E0D8] leading-relaxed">{dossier.regrasColossos.manutencao}</p>
            </div>
            <div className="border-t border-white/10 pt-3 space-y-1">
              <p className="text-[#E07A6B] font-medium">Vulnerabilidades & custo</p>
              <p className="text-[#E4E0D8] leading-relaxed">
                {dossier.regrasColossos.vulnerabilidades} {dossier.regrasColossos.custoDeOperacao}
              </p>
            </div>
          </div>
        </article>

        {/* 10: Linha temporal oficial */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">10</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Linha temporal oficial (-8 anos até o Dia 112)
            </h4>
          </div>
          <div className="divide-y divide-white/10 border-t border-white/10">
            {dossier.linhaTemporal.map((item) => (
              <div
                key={item.marco}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 py-3 text-sm items-baseline"
              >
                <span className="md:col-span-2 font-mono text-xs tabular-nums text-[#D4A14B]">
                  {item.marco}
                </span>
                <span className="md:col-span-3 text-xs text-[#9C9A93]">{item.periodo}</span>
                <span className="md:col-span-7 text-xs leading-relaxed text-[#E4E0D8]">
                  {item.evento}
                </span>
              </div>
            ))}
          </div>
        </article>

        {/* 11: Evolução funcional dos Casacos I, II e III */}
        <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#161619]">
          <div className="p-6 pb-3 space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">11</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Evolução funcional, visual e narrativa (Casacos I, II e III)
            </h4>
          </div>
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-y border-white/10 text-[#9C9A93]">
              <tr>
                <th className="py-3 px-4 font-medium">Estágio</th>
                <th className="py-3 px-4 font-medium">Mudança funcional</th>
                <th className="py-3 px-4 font-medium">Mudança visual</th>
                <th className="py-3 px-4 font-medium">Gatilho narrativo</th>
                <th className="py-3 px-4 font-medium">Custo / sacrifício</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 align-top">
              {dossier.evolucaoFuncionalTrajes.map((s) => (
                <tr key={s.estagio}>
                  <td className="py-4 px-4 font-semibold text-[#D4A14B] whitespace-nowrap">
                    {s.estagio}
                  </td>
                  <td className="py-4 px-4 text-[#E4E0D8] leading-relaxed">{s.mudancaFuncional}</td>
                  <td className="py-4 px-4 text-[#D8D4CB] leading-relaxed">{s.mudancaVisual}</td>
                  <td className="py-4 px-4 text-[#D8D4CB] leading-relaxed">{s.gatilhoNarrativo}</td>
                  <td className="py-4 px-4 text-[#E07A6B] leading-relaxed">{s.custoOuSacrificio}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 12: Identidade das 5 comunidades */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">12</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Identidade própria das 5 comunidades humanas
            </h4>
          </div>
          <div className="divide-y divide-white/10 border-t border-white/10">
            {dossier.comunidades.map((com) => (
              <div key={com.nome} className="py-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h5 className="font-display text-lg font-semibold text-[#F4F1EA]">{com.nome}</h5>
                  <span className="font-mono text-[#D4A14B]">{com.identidadeVisual}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 leading-relaxed">
                  <div>
                    <p className="text-[#9C9A93] mb-0.5">Costumes</p>
                    <p className="text-[#E4E0D8]">{com.costumes}</p>
                  </div>
                  <div>
                    <p className="text-[#9C9A93] mb-0.5">Arquitetura</p>
                    <p className="text-[#E4E0D8]">{com.arquitetura}</p>
                  </div>
                  <div>
                    <p className="text-[#9C9A93] mb-0.5">Economia</p>
                    <p className="text-[#E4E0D8]">{com.economia}</p>
                  </div>
                  <div>
                    <p className="text-[#E07A6B] mb-0.5">Conflito interno</p>
                    <p className="text-[#D8D4CB]">{com.conflitoInterno}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* SEÇÃO 4: DESTINOS T1–T3, HIERARQUIA & SACRIFÍCIO FINAL */}
      <section className="space-y-8 border-t border-white/10 pt-10">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#D4A14B]">Diretrizes 15, 16, 17 & 18</p>
          <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Destinos finais, hierarquia de cânone e o sacrifício da Trama
          </h3>
        </div>

        {/* 15: Destinos */}
        <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#161619]">
          <div className="p-6 pb-3 space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">15</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Destino dos seis personagens principais (T1 → T3)
            </h4>
          </div>
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-y border-white/10 text-[#9C9A93]">
              <tr>
                <th className="py-3 px-4 font-medium">Personagem</th>
                <th className="py-3 px-4 font-medium">Decisão irreversível</th>
                <th className="py-3 px-4 font-medium">Perda / custo</th>
                <th className="py-3 px-4 font-medium">Reconciliação</th>
                <th className="py-3 px-4 font-medium">Final na T3</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 align-top">
              {dossier.destinosPersonagens.map((d) => (
                <tr key={d.nome}>
                  <td className="py-4 px-4 font-semibold text-[#F4F1EA] whitespace-nowrap">
                    {d.nome}
                  </td>
                  <td className="py-4 px-4 text-[#E4E0D8] leading-relaxed">
                    {d.decisaoIrreversivel}
                  </td>
                  <td className="py-4 px-4 text-[#E07A6B] leading-relaxed">{d.perdaOuCusto}</td>
                  <td className="py-4 px-4 text-[#D8D4CB] leading-relaxed">{d.reconciliacao}</td>
                  <td className="py-4 px-4 text-[#D4A14B] leading-relaxed">{d.destinoFinalT3}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 17 & 18 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">17</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Hierarquia oficial de informações
              </h4>
            </div>
            <div className="space-y-3">
              {dossier.hierarquiaCanon.map((h) => {
                const meta = TIER_META[h.nivel];
                return (
                  <div
                    key={h.regra}
                    className={`rounded border ${meta.borderClass} bg-[#0E0E10] p-3.5 space-y-1`}
                  >
                    <p className={`text-[11px] font-semibold uppercase tracking-wide ${meta.textClass}`}>
                      {meta.label}
                    </p>
                    <p className="text-xs font-medium text-[#F4F1EA]">{h.regra}</p>
                    <p className="text-xs text-[#9C9A93] leading-relaxed">{h.detalhe}</p>
                  </div>
                );
              })}
            </div>
          </article>

          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">18</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Encerramento da Temporada 3 e o sacrifício da Trama
              </h4>
            </div>
            <div className="space-y-3.5 text-xs leading-relaxed">
              <div className="border-t border-white/10 pt-3">
                <p className="text-[#D4A14B] font-medium mb-1">Preparação emocional (T1)</p>
                <p className="text-[#E4E0D8]">{dossier.encerramentoT3.preparacaoEmocionalT1}</p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-[#D4A14B] font-medium mb-1">Preparação estrutural (T2)</p>
                <p className="text-[#E4E0D8]">{dossier.encerramentoT3.preparacaoT2}</p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-[#E07A6B] font-medium mb-1">Ato final irreversível</p>
                <p className="text-[#E4E0D8]">{dossier.encerramentoT3.atoFinalDaTrama}</p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-[#F4F1EA] font-medium mb-1">Resolução filosófica e pessoal</p>
                <p className="text-[#F4F1EA]">
                  {dossier.encerramentoT3.resolucaoFilosoficaEPessoal}
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
