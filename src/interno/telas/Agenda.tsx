import { useState } from 'react'
import * as agenda from '../../dominio/agenda.ts'
import { ROTULO_DA_SITUACAO } from '../../dominio/calculos.ts'
import { prazosEmDestaque } from '../../dominio/consultas.ts'
import { dataDe, formatarData, formatarDuracao, semanaDe, somarDias } from '../../dominio/datas.ts'
import { Abas } from '../componentes/Abas'
import { Botao, INDISPONIVEL } from '../componentes/Botao'
import { CartaoDeIndicador } from '../componentes/CartaoDeIndicador'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Painel } from '../componentes/Painel'
import { Seletor } from '../componentes/Seletor'
import { Selo } from '../componentes/Selo'
import { useDados } from '../dados/contexto.ts'
import { DialogoCompromisso, DialogoMetas } from '../dialogos/agenda'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

/** Planejado e realizado por projeto. A diferença não gera cobrança nem passa adiante. */
function Semana({ inicio, rotulo }: { inicio: string; rotulo: string }) {
  const { dados, agora, execucao, batimento } = useDados()
  const linhas = agenda.resumoDaSemana(dados, inicio, { execucao, batimento, agora })
  if (!linhas.length) return <p className="vazio">Sem metas nem tempo registrado.</p>
  return (
    <ul className="itens" aria-label={rotulo}>
      {linhas.map((l) => (
        <li key={l.projetoId}>
          <span>{l.projeto}</span>
          <small>
            {l.planejadoMs === null ? 'sem meta' : `planejado ${formatarDuracao(l.planejadoMs)}`} · realizado {formatarDuracao(l.realizadoMs)}
          </small>
        </li>
      ))}
    </ul>
  )
}

/** Agenda (concept "Agenda"): semana de domingo a sábado, compromissos, prazos e metas. */
export function Agenda() {
  const { dados, agora, executar } = useDados()
  const [dialogo, setDialogo] = useState<'compromisso' | 'metas' | null>(null)
  const hoje = dataDe(agora)
  const semana = semanaDe(agora)
  const prazos = [
    ...dados.projetos.filter((p) => !p.concluidoEm).map((p) => ({ id: p.id, prazo: p.prazo, nome: `Projeto ${p.nome}` })),
    ...dados.projetos.flatMap((p) => p.missoes.filter((m) => !m.concluidaEm).map((m) => ({ id: m.id, prazo: m.prazo, nome: `Missão ${m.nome}` }))),
  ]
  const destaques = prazosEmDestaque(dados, agora)
  const planejada = agenda.semanaPlanejada(dados, semana[0]!)
  const domingo = agora.getDay() === 0
  return (
    <>
      <CabecalhoDaPagina
        variante="compacto"
        icone="calendario"
        titulo="Agenda"
        descricao="Organize compromissos, sessões e blocos de foco do seu dia."
      />
      <CartaoDeIndicador icone="calendario" rotulo="Eventos de Hoje" posicao={{ x: 234, y: 160, largura: 256, altura: 70 }} />
      <CartaoDeIndicador icone="confirmado" rotulo="Sessões Planejadas" posicao={{ x: 508, y: 160, largura: 252, altura: 70 }} />
      <CartaoDeIndicador icone="cronometro" rotulo="Tempo Reservado" tom="violeta" posicao={{ x: 777, y: 160, largura: 266, altura: 70 }} />
      <CartaoDeIndicador icone="ampulheta" rotulo="Próxima Sessão" tom="ouro" posicao={{ x: 1060, y: 160, largura: 275, altura: 70 }} />
      <Painel titulo="Mini-calendário" icone="calendario" posicao={{ x: 1362, y: 84, largura: 293, altura: 134 }}>
        <EstadoProvisorio texto="Mini-calendário ainda não implementado" />
      </Painel>

      <div className="barra-de-controles" style={{ left: 234, top: 250, width: 1421, height: 38 }}>
        <Botao variante="secundario" icone="seta-esquerda" aria-label="Semana anterior" {...INDISPONIVEL} />
        <Botao variante="secundario" icone="seta-direita" aria-label="Próxima semana" {...INDISPONIVEL} />
        <Seletor rotulo="Semana exibida" opcoes={[{ valor: 'atual', rotulo: 'Semana atual' }]} disabled />
        <span className="barra-de-controles__espaco" />
        <Abas
          rotulo="Modo de exibição da agenda"
          abas={[
            { id: 'semana', rotulo: 'Semana', icone: 'grade' },
            { id: 'lista', rotulo: 'Lista', icone: 'lista' },
            { id: 'mes', rotulo: 'Mês', icone: 'calendario' },
          ]}
        />
        <span className="barra-de-controles__espaco" />
        <Botao variante="primario" icone="mais" onClick={() => setDialogo('compromisso')}>
          Novo Evento
        </Botao>
      </div>

      <Painel rotulo="Calendário semanal" posicao={{ x: 234, y: 305, largura: 1054, altura: 425 }}>
        <div className="semana">
          {semana.map((data, i) => (
            <section key={data} aria-label={formatarData(data)}>
              <h3>
                {data === hoje ? 'Hoje' : DIAS[i]} <small>{formatarData(data).slice(0, 5)}</small>
              </h3>
              <p className="semana__marca">
                {agenda.feriadoNacional(data) ? `Feriado: ${agenda.feriadoNacional(data)}` : agenda.temCLT(dados, data) ? `CLT ${agenda.HORARIO_CLT}` : agenda.diaUtil(data) ? 'Folga' : ''}
              </p>
              <ul className="itens">
                {dados.agenda.compromissos
                  .filter((x) => x.data === data)
                  .map((x) => (
                    <li key={x.id}>
                      <span>{x.nome}</span>
                      <Botao variante="discreto" aria-label={`Excluir compromisso ${x.nome}`} onClick={() => void executar((d) => agenda.excluirCompromisso(d, x.id))}>
                        ✕
                      </Botao>
                    </li>
                  ))}
                {prazos
                  .filter((x) => x.prazo === data)
                  .map((x) => (
                    <li key={x.id} className="semana__prazo">
                      {x.nome}
                    </li>
                  ))}
              </ul>
              {agenda.diaUtil(data) && !agenda.feriadoNacional(data) && (
                <button
                  type="button"
                  className="semana__folga"
                  aria-pressed={dados.agenda.folgas.includes(data)}
                  aria-label={`Folga em ${formatarData(data)}`}
                  onClick={() => void executar((d, instante) => agenda.alternarFolga(d, data, instante))}
                >
                  Folga
                </button>
              )}
            </section>
          ))}
        </div>
      </Painel>
      {domingo ? (
        <Painel titulo="Revisão da semana anterior" icone="calendario" posicao={{ x: 1303, y: 305, largura: 352, altura: 430 }}>
          <Semana inicio={somarDias(semana[0]!, -7)} rotulo="Revisão da semana anterior" />
        </Painel>
      ) : (
        <Painel titulo="Detalhes do evento" icone="calendario" posicao={{ x: 1303, y: 305, largura: 352, altura: 430 }}>
          <EstadoProvisorio texto="Selecione um evento (ainda não implementado)" />
        </Painel>
      )}
      <Painel titulo="Prazos em destaque" icone="calendario" posicao={{ x: 236, y: 752, largura: 630, altura: 160 }}>
        {destaques.length ? (
          <ul className="itens" aria-label="Prazos em destaque">
            {destaques.map((i) => (
              <li key={i.id}>
                <span>
                  {i.tipo === 'projeto' ? 'Projeto' : 'Missão'} {i.nome} · {formatarData(i.prazo)}
                </span>
                <Selo situacao={i.situacao} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="vazio">{ROTULO_DA_SITUACAO['no-prazo']}: nada vencendo ou atrasado.</p>
        )}
      </Painel>
      <Painel
        titulo="Planejamento da Semana"
        icone="alvo"
        posicao={{ x: 887, y: 752, largura: 770, altura: 160 }}
        acoes={
          !planejada.confirmadaEm && (
            <div className="detalhes__acoes">
              {agenda.podeDefinirMetas(dados, agora) && <Botao onClick={() => setDialogo('metas')}>Definir metas</Botao>}
              <Botao aria-pressed={planejada.livre} onClick={() => void executar((d, instante) => agenda.marcarSemanaLivre(d, !planejada.livre, instante))}>
                Semana livre
              </Botao>
            </div>
          )
        }
      >
        <p className="vazio">
          {planejada.confirmadaEm
            ? 'Metas confirmadas, fixas nesta semana.'
            : planejada.livre
              ? 'Semana livre.'
              : domingo
                ? 'Defina hoje as metas desta semana.'
                : 'Sem metas nesta semana. As metas são definidas no domingo.'}
        </p>
        <Semana inicio={semana[0]!} rotulo="Planejado e realizado" />
      </Painel>
      {dialogo === 'compromisso' && <DialogoCompromisso aoFechar={() => setDialogo(null)} />}
      {dialogo === 'metas' && <DialogoMetas aoFechar={() => setDialogo(null)} />}
    </>
  )
}
