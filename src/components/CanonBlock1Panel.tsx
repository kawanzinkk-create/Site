import type { CanonBlock1Suite } from '../types';

interface CanonBlock1PanelProps {
  canon: CanonBlock1Suite;
}

export function CanonBlock1Panel({ canon }: CanonBlock1PanelProps) {
  return (
    <div className="space-y-14">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-medium text-[#D4A14B]">
          Bloco 1 · Regras Fechadas (Itens 1 a 13)
        </p>
        <h2 className="font-display text-3xl font-semibold text-[#F4F1EA]">
          Fundação de mundo, pessoas e limites de poder
        </h2>
        <p className="text-sm leading-relaxed text-[#9C9A93]">
          Todas as 40 contradições apontadas nos relatórios de auditoria foram resolvidas com uma
          única verdade oficial. Estas regras ficam travadas nos bastidores para manter coerência
          entre crônica, episódios, trajes e prompts.
        </p>
      </div>

      {/* SEÇÃO A: ITENS 1–4 (MUNDO & MITOLOGIA) */}
      <section className="space-y-8 border-t border-white/10 pt-10">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#D4A14B]">Itens 01 – 04</p>
          <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Mundo, Dia Zero e origem do Núcleo
          </h3>
        </div>

        {/* Item 1: Sem-Rosto Matriz */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">Item 01</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Matriz exata do poder do Sem-Rosto
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#D4A14B]">O que ele controla</p>
              <p className="leading-relaxed text-[#E4E0D8]">{canon.regrasSemRosto.controla}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#D4A14B]">O que ele rastreia</p>
              <p className="leading-relaxed text-[#E4E0D8]">{canon.regrasSemRosto.rastreia}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#D4A14B]">O que ele fabrica</p>
              <p className="leading-relaxed text-[#E4E0D8]">{canon.regrasSemRosto.fabrica}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#D4A14B]">
                Influência psicológica (sem magia mental)
              </p>
              <p className="leading-relaxed text-[#E4E0D8]">
                {canon.regrasSemRosto.influenciaPsicologica}
              </p>
            </div>
          </div>
        </article>

        {/* Item 2: Dia Zero */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">Item 02</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Mecanismo e consequências globais do Dia Zero
            </h4>
          </div>
          <p className="text-sm leading-relaxed text-[#F4F1EA] border-b border-white/10 pb-4">
            {canon.diaZero.mecanismoUnico}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#9C9A93]">Aviões e veículos</p>
              <p className="leading-relaxed text-[#D8D4CB]">{canon.diaZero.avioesEVeiculos}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#9C9A93]">Hospitais e infraestrutura</p>
              <p className="leading-relaxed text-[#D8D4CB]">{canon.diaZero.hospitaisEInfra}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#9C9A93]">Usinas e armas</p>
              <p className="leading-relaxed text-[#D8D4CB]">{canon.diaZero.usinasEArmas}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#9C9A93]">Abastecimento e dinheiro</p>
              <p className="leading-relaxed text-[#D8D4CB]">
                {canon.diaZero.abastecimentoEDinheiro}
              </p>
            </div>
          </div>
        </article>

        {/* Item 3 & Item 4 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">Item 03</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Regra real da invisibilidade analógica
              </h4>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#D4A14B]">Não controla</p>
              <p className="leading-relaxed text-[#E4E0D8]">
                {canon.invisibilidadeAnalogica.oqueNaoControla}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#D4A14B]">Mas ainda detecta</p>
              <p className="leading-relaxed text-[#E4E0D8]">
                {canon.invisibilidadeAnalogica.oqueAindaDetecta}
              </p>
            </div>
            <div className="space-y-1 border-t border-white/10 pt-3">
              <p className="text-xs font-medium text-[#9C9A93]">Como se esconder de verdade</p>
              <p className="leading-relaxed text-[#D8D4CB]">
                {canon.invisibilidadeAnalogica.comoAHumanidadeSeEsconde}
              </p>
            </div>
          </article>

          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">Item 04</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Origem do Núcleo de Âmbar-Ferro
              </h4>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#D4A14B]">Propósito original</p>
              <p className="leading-relaxed text-[#E4E0D8]">
                {canon.origemNucleo.criadoresEProposito}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#D4A14B]">Por que estava na estação</p>
              <p className="leading-relaxed text-[#E4E0D8]">
                {canon.origemNucleo.porQueNaEstacao}
              </p>
            </div>
            <div className="space-y-1 border-t border-white/10 pt-3">
              <p className="text-xs font-medium text-[#9C9A93]">Por que escolheu os quatro</p>
              <p className="leading-relaxed text-[#D8D4CB]">
                {canon.origemNucleo.porQueEscolheuOsQuatro}
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* SEÇÃO B: ITENS 5–9 (PERSONAGENS & RELAÇÕES) */}
      <section className="space-y-8 border-t border-white/10 pt-10">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#D4A14B]">Itens 05 – 09</p>
          <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Personalidades cotidianas, amizade e profundidade do vilão
          </h3>
        </div>

        {/* Item 5 */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">Item 05</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Os 5 amigos fora do trauma (temperamento, humor, hábitos e conflito)
            </h4>
          </div>
          <div className="divide-y divide-white/10 border-t border-white/10">
            {canon.personalidadesCotidianas.map((p) => (
              <div
                key={p.nome}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 py-5 text-sm items-start"
              >
                <div className="md:col-span-2 space-y-0.5">
                  <p className="font-semibold text-[#F4F1EA]">{p.nome}</p>
                  <p className="text-xs text-[#9C9A93]">{p.papelCurto}</p>
                </div>
                <div className="md:col-span-3 space-y-1">
                  <p className="text-xs text-[#9C9A93]">Temperamento & humor</p>
                  <p className="text-[#E4E0D8] leading-relaxed">{p.temperamentoEHumor}</p>
                </div>
                <div className="md:col-span-3 space-y-1">
                  <p className="text-xs text-[#9C9A93]">Interesses & hábitos</p>
                  <p className="text-[#D8D4CB] leading-relaxed">{p.interessesEHabitos}</p>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <p className="text-xs text-[#9C9A93]">Defeito cotidiano</p>
                  <p className="text-[#D8D4CB] leading-relaxed">{p.defeitoCotidiano}</p>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <p className="text-xs text-[#9C9A93]">Em conflito</p>
                  <p className="text-[#D8D4CB] leading-relaxed">{p.comoLidaComConflito}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* Items 6 & 7 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">Item 06</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Caio & Téo antes da traição
              </h4>
            </div>
            <ul className="space-y-3">
              {canon.historiaCaioETeo.map((h, i) => (
                <li key={i} className="flex gap-3 border-t border-white/5 pt-3 first:border-0 first:pt-0">
                  <span className="font-mono text-xs tabular-nums text-[#D4A14B] shrink-0">
                    0{i + 1}
                  </span>
                  <span className="leading-relaxed text-[#E4E0D8]">{h}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">Item 07</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Competência real de Téo (sem poderes)
              </h4>
            </div>
            <p className="font-medium text-[#D4A14B]">{canon.competenciaDeTeo.titulo}</p>
            <ul className="space-y-2 text-[#E4E0D8]">
              {canon.competenciaDeTeo.habilidades.map((hab) => (
                <li key={hab} className="border-t border-white/5 pt-2 first:border-0 first:pt-0">
                  {hab}
                </li>
              ))}
            </ul>
            <p className="border-t border-white/10 pt-3 text-xs leading-relaxed text-[#9C9A93]">
              {canon.competenciaDeTeo.porQueEIndispensavel}
            </p>
          </article>
        </div>

        {/* Items 8 & 9 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">Item 08</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Limites exatos de Maya
              </h4>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[#D4A14B]">O que faz</p>
                <p className="leading-relaxed text-[#E4E0D8]">{canon.limitesDeMaya.oQueFaz}</p>
              </div>
              <div>
                <p className="text-xs text-[#D4A14B]">Quem percebe</p>
                <p className="leading-relaxed text-[#E4E0D8]">{canon.limitesDeMaya.quemPercebe}</p>
              </div>
              <div>
                <p className="text-xs text-[#9C9A93]">Quais memórias</p>
                <p className="leading-relaxed text-[#D8D4CB]">
                  {canon.limitesDeMaya.quaisMemorias}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9C9A93]">O que nunca faz</p>
                <p className="leading-relaxed text-[#D8D4CB]">{canon.limitesDeMaya.oQueNuncaFaz}</p>
              </div>
            </div>
          </article>

          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="font-mono text-xs text-[#9C9A93]">Item 09</p>
              <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Passado trágico do Sem-Rosto
              </h4>
            </div>
            <p className="font-medium text-[#7DB3D4]">{canon.biografiaSemRosto.nomeOriginal}</p>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[#9C9A93]">Passado humano</p>
                <p className="leading-relaxed text-[#E4E0D8]">{canon.biografiaSemRosto.passado}</p>
              </div>
              <div>
                <p className="text-xs text-[#9C9A93]">Perda decisiva</p>
                <p className="leading-relaxed text-[#E4E0D8]">
                  {canon.biografiaSemRosto.perdaDecisiva}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9C9A93]">Decisões justificáveis antes da queda</p>
                <p className="leading-relaxed text-[#D8D4CB]">
                  {canon.biografiaSemRosto.decisoesJustificaveis}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9C9A93]">Ponto de ruptura</p>
                <p className="leading-relaxed text-[#D8D4CB]">
                  {canon.biografiaSemRosto.pontoDeRuptura}
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* SEÇÃO C: ITENS 10–13 (FICHAS TÉCNICAS DE PODERES) */}
      <section className="space-y-8 border-t border-white/10 pt-10">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[#D4A14B]">Itens 10 – 13</p>
          <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            Fichas técnicas de poderes, combate e limites
          </h3>
        </div>

        {/* Item 10 */}
        <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#161619]">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-white/10 text-[#9C9A93]">
              <tr>
                <th className="py-3.5 px-4 font-medium">Personagem & Poder</th>
                <th className="py-3.5 px-4 font-medium">Alcance</th>
                <th className="py-3.5 px-4 font-medium">Duração</th>
                <th className="py-3.5 px-4 font-medium">Ativação</th>
                <th className="py-3.5 px-4 font-medium">Recuperação</th>
                <th className="py-3.5 px-4 font-medium">Uso excessivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 align-top">
              {canon.fichasPoderes.map((spec) => (
                <tr key={spec.personagem}>
                  <td className="py-4 px-4">
                    <p className="font-semibold text-[#F4F1EA]">{spec.personagem}</p>
                    <p className="text-[#D4A14B] mt-0.5">{spec.poder}</p>
                  </td>
                  <td className="py-4 px-4 text-[#E4E0D8] leading-relaxed">{spec.alcance}</td>
                  <td className="py-4 px-4 text-[#E4E0D8] leading-relaxed">{spec.duracao}</td>
                  <td className="py-4 px-4 text-[#D8D4CB] leading-relaxed">{spec.ativacao}</td>
                  <td className="py-4 px-4 text-[#D8D4CB] leading-relaxed">{spec.recuperacao}</td>
                  <td className="py-4 px-4 text-[#E07A6B] leading-relaxed">{spec.usoExcessivo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Items 11 & 12 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-3 text-sm">
            <p className="font-mono text-xs text-[#9C9A93]">Item 11</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Especificação da Nanotecnologia (Caio)
            </h4>
            <p className="text-[#E4E0D8] leading-relaxed">
              <strong className="text-[#D4A14B] font-medium">Massa fixa:</strong>{' '}
              {canon.nanotecnologiaCaio.massaECapacidade}
            </p>
            <p className="text-[#D8D4CB] leading-relaxed">
              <strong className="text-[#F4F1EA] font-medium">Proteção:</strong>{' '}
              {canon.nanotecnologiaCaio.oQueProtege}
            </p>
            <p className="text-[#D8D4CB] leading-relaxed">
              <strong className="text-[#F4F1EA] font-medium">Materiais:</strong>{' '}
              {canon.nanotecnologiaCaio.materiaisCompativeis}
            </p>
            <p className="text-[#D8D4CB] leading-relaxed">
              <strong className="text-[#F4F1EA] font-medium">Expansão:</strong>{' '}
              {canon.nanotecnologiaCaio.expansaoMaxima}
            </p>
            <p className="text-[#9C9A93] leading-relaxed border-t border-white/10 pt-3 text-xs">
              {canon.nanotecnologiaCaio.evolucao}
            </p>
          </article>

          <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-3 text-sm">
            <p className="font-mono text-xs text-[#9C9A93]">Item 12</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Especificação da Fusão Estrutural (Davi)
            </h4>
            <p className="text-[#E4E0D8] leading-relaxed">
              <strong className="text-[#D4A14B] font-medium">Compatíveis:</strong>{' '}
              {canon.fusaoDavi.materiaisCompativeis}
            </p>
            <p className="text-[#D8D4CB] leading-relaxed">
              <strong className="text-[#F4F1EA] font-medium">Incompatíveis:</strong>{' '}
              {canon.fusaoDavi.materiaisIncompativeis}
            </p>
            <p className="text-[#D8D4CB] leading-relaxed">
              <strong className="text-[#F4F1EA] font-medium">Condição física:</strong>{' '}
              {canon.fusaoDavi.condicoesFisicas}
            </p>
            <p className="text-[#9C9A93] leading-relaxed border-t border-white/10 pt-3 text-xs">
              {canon.fusaoDavi.limiteDeMassa}
            </p>
          </article>
        </div>

        {/* Item 13 */}
        <article className="rounded-lg border border-white/10 bg-[#161619] p-6 space-y-4">
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#9C9A93]">Item 13</p>
            <h4 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Relação entre a Trama de Caio e emoções reais
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
            {canon.regraEmocoesCaio.map((row) => (
              <div key={row.estado} className="space-y-1.5 border-t border-white/10 pt-3">
                <p className="font-medium text-[#D4A14B]">{row.estado}</p>
                <p className="text-xs leading-relaxed text-[#E4E0D8]">
                  {row.efeitoRealNaTrama}
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
