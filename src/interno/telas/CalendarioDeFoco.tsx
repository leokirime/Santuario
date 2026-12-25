import { useState } from 'react'
import { dataDe, formatarData, formatarDuracao } from '../../dominio/datas.ts'
import { duracaoDaSessao, foiInterrompida, resumoDoDia, sessaoAberta, totaisPorDia, type ParteDoDia } from '../../dominio/sessoes.ts'
import type { Data } from '../../dominio/tipos.ts'
import { Botao } from '../componentes/Botao'
import { Painel } from '../componentes/Painel'
import { useDados } from '../dados/contexto.ts'
import { useAgora } from '../dados/useAgora.ts'

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const aoMeioDia = (data: Data) => new Date(`${data}T12:00:00`)
const hora = (instante: number) => new Date(instante).toLocaleTimeString('pt-BR')
/** Na célula não cabem os segundos, salvo quando são tudo o que há. */
const naCelula = (ms: number) => formatarDuracao(ms >= 60_000 ? ms - (ms % 60_000) : ms)
const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** Calendário mensal do tempo de foco e detalhamento do dia selecionado. */
export function CalendarioDeFoco() {
  const { dados, execucao, batimento } = useDados()
  const aberta = sessaoAberta(dados)
  const agora = useAgora(aberta !== null && !foiInterrompida(aberta, execucao))
  const referencia = { execucao, batimento, agora }
  const [mes, setMes] = useState(() => dataDe(new Date()).slice(0, 7))
  const [dia, setDia] = useState(() => dataDe(new Date()))

  const totais = totaisPorDia(dados, referencia)
  const [ano, numero] = mes.split('-').map(Number) as [number, number]
  const vazios = new Date(ano, numero - 1, 1).getDay()
  const dias = Array.from({ length: new Date(ano, numero, 0).getDate() }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`)
  const mudarMes = (passo: number) => setMes(dataDe(new Date(ano, numero - 1 + passo, 1)).slice(0, 7))

  const resumo = resumoDoDia(dados, dia, referencia)
  const porSessao = new Map<string, ParteDoDia[]>()
  for (const parte of resumo.partes) porSessao.set(parte.sessao.id, [...(porSessao.get(parte.sessao.id) ?? []), parte])
  const quantas = resumo.missoes.length

  return (
    <>
      <Painel titulo="Calendário de Foco" icone="calendario" posicao={{ x: 275, y: 214, largura: 830, altura: 678 }}>
        <div className="calendario__mes">
          <Botao aria-label="Mês anterior" icone="seta-esquerda" onClick={() => mudarMes(-1)} />
          <strong data-mes={mes}>{maiuscula(new Date(ano, numero - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))}</strong>
          <Botao aria-label="Próximo mês" icone="seta-direita" onClick={() => mudarMes(1)} />
        </div>
        <div className="calendario">
          {SEMANA.map((nome) => (
            <span key={nome} className="calendario__semana">
              {nome}
            </span>
          ))}
          {Array.from({ length: vazios }, (_, i) => (
            <span key={`vazio-${i}`} />
          ))}
          {dias.map((data) => {
            const total = totais.get(data) ?? 0
            return (
              <button
                key={data}
                type="button"
                className="calendario__dia"
                data-dia={data}
                aria-pressed={data === dia}
                aria-label={`${formatarData(data)}: ${total ? formatarDuracao(total) : 'sem foco registrado'}`}
                onClick={() => setDia(data)}
              >
                <small>{Number(data.slice(8))}</small>
                {total > 0 && <strong>{naCelula(total)}</strong>}
              </button>
            )
          })}
        </div>
      </Painel>
      <Painel
        titulo={maiuscula(aoMeioDia(dia).toLocaleDateString('pt-BR', { weekday: 'long' }))}
        icone="cronometro"
        posicao={{ x: 1125, y: 214, largura: 521, altura: 678 }}
      >
        <div className="detalhe-do-dia">
          <p>
            {formatarData(dia)} · tempo total de foco: <strong>{formatarDuracao(resumo.totalMs)}</strong>
          </p>
          <p>
            {quantas} {quantas === 1 ? 'missão distinta' : 'missões distintas'}
          </p>
          <ul className="itens" aria-label="Missões do dia">
            {resumo.missoes.map((m) => (
              <li key={m.missaoId} className="registro">
                <span>
                  <strong>{m.missao}</strong> — {formatarDuracao(m.ms)} <small>{m.projeto}</small>
                </span>
                {m.etapas.map((e) => (
                  <small key={e.etapaId}>
                    {e.etapa}: {formatarDuracao(e.ms)}
                  </small>
                ))}
              </li>
            ))}
          </ul>
          {porSessao.size > 0 && (
            <details>
              <summary>Sessões e trechos em ordem cronológica</summary>
              <ul className="itens" aria-label="Sessões do dia">
                {[...porSessao.values()].map((partes) => {
                  const { sessao } = partes[0]!
                  const realizado = duracaoDaSessao(sessao, referencia)
                  const excedente = Math.max(0, realizado - sessao.planejadaMs)
                  return (
                    <li key={sessao.id} className="registro">
                      <time dateTime={sessao.inicio}>{new Date(sessao.inicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time>
                      <span>
                        Planejado {formatarDuracao(sessao.planejadaMs)} · realizado {formatarDuracao(realizado)}
                        {excedente > 0 && ` · excedente ${formatarDuracao(excedente)}`}
                        {sessao.situacao === 'ativa' && (foiInterrompida(sessao, execucao) ? ' · aguardando restauração' : ' · em andamento')}
                        {sessao.situacao === 'interrompida' && ' · interrompida'}
                      </span>
                      {partes.map((p) => (
                        <small key={`${p.trecho.id}-${p.de}`}>
                          {hora(p.de)}–{hora(p.ate)} · {p.trecho.missao} · {p.trecho.etapa} · {formatarDuracao(p.ate - p.de)}
                        </small>
                      ))}
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </div>
      </Painel>
    </>
  )
}
