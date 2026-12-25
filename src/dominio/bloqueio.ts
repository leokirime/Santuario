import { dataDe, formatarData, somarDias } from './datas.ts'
import { novoEvento } from './eventos.ts'
import type { Dados, Projeto } from './tipos.ts'

/** Projetos que hoje sustentam o bloqueio, do prazo perdido mais antigo para o mais novo. */
export function projetosBloqueadores(dados: Dados): Projeto[] {
  return dados.projetos
    .filter((p) => p.bloqueio && !p.concluidoEm)
    .sort((a, b) => a.bloqueio!.prazo.localeCompare(b.bloqueio!.prazo))
}

export interface SituacaoDoBloqueio {
  ativo: boolean
  /** Único projeto em que se pode executar trabalho; `null` sem bloqueio ou com escolha pendente. */
  autorizado: Projeto | null
  /** Projetos empatados no prazo mais antigo, quando falta a escolha manual. */
  empatados: Projeto[]
}

export function situacaoDoBloqueio(dados: Dados): SituacaoDoBloqueio {
  const lista = projetosBloqueadores(dados)
  const primeiro = lista[0]
  if (!primeiro) return { ativo: false, autorizado: null, empatados: [] }
  const empatados = lista.filter((p) => p.bloqueio!.prazo === primeiro.bloqueio!.prazo)
  if (empatados.length === 1) return { ativo: true, autorizado: primeiro, empatados: [] }
  const escolhido = empatados.find((p) => p.id === dados.escolhaDeBloqueio)
  return escolhido ? { ativo: true, autorizado: escolhido, empatados: [] } : { ativo: true, autorizado: null, empatados }
}

export function podeExecutar(dados: Dados, projetoId: string): boolean {
  const s = situacaoDoBloqueio(dados)
  return !s.ativo || s.autorizado?.id === projetoId
}

/**
 * Registra o que a passagem do tempo provocou: bloqueio de projetos com prazo perdido e atraso de
 * missões. Devolve o mesmo objeto quando nada muda.
 */
export function avaliar(dados: Dados, agora: Date): Dados {
  const hoje = dataDe(agora)
  const eventos: Dados['historico'] = []
  let mudou = false
  const projetos = dados.projetos.map((p) => {
    if (p.concluidoEm) return p
    let projeto = p
    if (!p.bloqueio && p.prazo < hoje) {
      mudou = true
      projeto = { ...projeto, bloqueio: { desde: somarDias(p.prazo, 1), prazo: p.prazo } }
      eventos.push(
        novoEvento(agora, {
          tipo: 'atraso',
          projetoId: p.id,
          titulo: `Projeto "${p.nome}" perdeu o prazo de ${formatarData(p.prazo)}: bloqueio por atraso iniciado`,
        }),
      )
    }
    let missaoMudou = false
    const missoes = projeto.missoes.map((m) => {
      if (m.concluidaEm || m.prazo >= hoje || m.atrasoRegistrado === m.prazo) return m
      mudou = missaoMudou = true
      eventos.push(
        novoEvento(agora, {
          tipo: 'atraso',
          projetoId: p.id,
          missaoId: m.id,
          titulo: `Missão "${m.nome}" perdeu o prazo de ${formatarData(m.prazo)}`,
        }),
      )
      return { ...m, atrasoRegistrado: m.prazo }
    })
    return missaoMudou ? { ...projeto, missoes } : projeto
  })
  const novo = mudou ? { ...dados, projetos, historico: [...dados.historico, ...eventos] } : dados
  // Escolha manual de um projeto que deixou de bloquear perde o efeito.
  if (novo.escolhaDeBloqueio && !projetosBloqueadores(novo).some((p) => p.id === novo.escolhaDeBloqueio)) {
    return { ...novo, escolhaDeBloqueio: null }
  }
  return novo
}
