import { situacaoDoBloqueio } from './bloqueio.ts'
import { ordenar, situacaoDaMissao, situacaoDoProjeto, todasAsMissoes, type Situacao } from './calculos.ts'
import type { Dados, Data } from './tipos.ts'

export interface ItemComPrazo {
  id: string
  tipo: 'projeto' | 'missao'
  nome: string
  projeto: string
  prazo: Data
  situacao: Situacao
}

/** Pendências com prazo próximo, para hoje ou atrasadas, da data mais antiga para a mais nova. */
export function prazosEmDestaque(dados: Dados, agora: Date): ItemComPrazo[] {
  const projetos: ItemComPrazo[] = dados.projetos
    .filter((p) => !p.concluidoEm)
    .map((p) => ({ id: p.id, tipo: 'projeto', nome: p.nome, projeto: p.nome, prazo: p.prazo, situacao: situacaoDoProjeto(p, agora) }))
  const missoes: ItemComPrazo[] = todasAsMissoes(dados)
    .filter((x) => !x.missao.concluidaEm)
    .map(({ projeto, missao }) => ({
      id: missao.id,
      tipo: 'missao',
      nome: missao.nome,
      projeto: projeto.nome,
      prazo: missao.prazo,
      situacao: situacaoDaMissao(missao, agora),
    }))
  return [...projetos, ...missoes].filter((i) => i.situacao !== 'no-prazo').sort((a, b) => a.prazo.localeCompare(b.prazo))
}

/** Missões pendentes na ordem de prioridade, com o projeto de cada uma. */
export function missoesPendentes(dados: Dados) {
  const pendentes = todasAsMissoes(dados).filter((x) => !x.missao.concluidaEm)
  return ordenar(pendentes.map((x) => ({ ...x, prioridade: x.missao.prioridade, ordem: x.missao.ordem })))
}

export function pendencias(dados: Dados) {
  const ordenadas = missoesPendentes(dados)
  return {
    naoIniciadas: ordenadas.filter((x) => !x.missao.iniciadaEm),
    emAndamento: ordenadas.filter((x) => x.missao.iniciadaEm),
    projetos: dados.projetos.filter((p) => !p.concluidoEm),
    bloqueio: situacaoDoBloqueio(dados),
    totalDeMissoes: todasAsMissoes(dados).length,
  }
}

/** Resumo inicial: apresentado uma única vez por sessão do Windows. */
export function resumoInicial(dados: Dados, agora: Date) {
  const itens = prazosEmDestaque(dados, agora)
  const resumo = {
    proximos: itens.filter((i) => i.situacao === 'proximo'),
    hoje: itens.filter((i) => i.situacao === 'hoje'),
    atrasados: itens.filter((i) => ['vencido', 'backlog', 'atrasado', 'critico'].includes(i.situacao)),
    bloqueio: situacaoDoBloqueio(dados),
  }
  const vazio = !resumo.proximos.length && !resumo.hoje.length && !resumo.atrasados.length && !resumo.bloqueio.ativo
  return { ...resumo, vazio }
}
