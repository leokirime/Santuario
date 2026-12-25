import { dataDe, diasEntre } from './datas.ts'
import { PROGRESSO_DO_STATUS, type Dados, type Missao, type Projeto } from './tipos.ts'

/** Multiplicador da missão: prioridade 0 (a maior) vale 6; prioridade 5 vale 1. */
export const multiplicador = (prioridade: number) => 6 - prioridade

/** Soma de (peso × progresso interno / 100). Os multiplicadores não entram aqui. */
export function progressoDaMissao(missao: Missao): number {
  return missao.etapas.reduce((soma, e) => soma + (e.peso * PROGRESSO_DO_STATUS[e.status]) / 100, 0)
}

export const missaoConcluida = (m: Missao) => m.concluidaEm !== null

/** Média ponderada pelos multiplicadores de prioridade; `null` se a lista for vazia. */
export function mediaPonderada(missoes: readonly Missao[]): number | null {
  const pesos = missoes.reduce((s, m) => s + multiplicador(m.prioridade), 0)
  if (pesos === 0) return null
  return missoes.reduce((s, m) => s + progressoDaMissao(m) * multiplicador(m.prioridade), 0) / pesos
}

/** Progresso do projeto: todas as missões, inclusive as concluídas. */
export const progressoDoProjeto = (p: Projeto) => mediaPonderada(p.missoes) ?? 0

export const todasAsMissoes = (dados: Dados) => dados.projetos.flatMap((p) => p.missoes.map((m) => ({ projeto: p, missao: m })))

/** Progresso geral: somente as missões pendentes. */
export function progressoGeral(dados: Dados): number | null {
  return mediaPonderada(todasAsMissoes(dados).map((x) => x.missao).filter((m) => !missaoConcluida(m)))
}

/** Arredonda para baixo, para nunca mostrar 100% em algo incompleto. */
export const percentual = (valor: number) => `${Math.floor(valor + 1e-9)}%`

export const exibirMissao = (m: Missao) => (missaoConcluida(m) ? 'Concluída' : percentual(progressoDaMissao(m)))
export const exibirProjeto = (p: Projeto) => (p.concluidoEm ? 'Concluído' : percentual(progressoDoProjeto(p)))

/** Prioridade (0 primeiro) e, no empate, a ordem definida pelo usuário. O status não interfere. */
export function ordenar<T extends { prioridade: number; ordem: number }>(itens: readonly T[]): T[] {
  return [...itens].sort((a, b) => a.prioridade - b.prioridade || a.ordem - b.ordem)
}

export type Situacao = 'concluido' | 'no-prazo' | 'proximo' | 'hoje' | 'vencido' | 'backlog' | 'atrasado' | 'critico'

export const ROTULO_DA_SITUACAO: Record<Situacao, string> = {
  concluido: 'Concluído',
  'no-prazo': 'No prazo',
  proximo: 'Prazo próximo',
  hoje: 'Vence hoje',
  vencido: 'Prazo vencido',
  backlog: 'Backlog',
  atrasado: 'Atrasado',
  critico: 'Atraso crítico',
}

/** Antecedência do destaque de vencimento, em dias corridos. */
export const DIAS_DE_DESTAQUE = 5

/** Missões não têm tolerância de backlog: passou o prazo, está vencido. */
export function situacaoDaMissao(m: Missao, agora: Date): Situacao {
  if (m.concluidaEm) return 'concluido'
  const dias = diasEntre(dataDe(agora), m.prazo)
  if (dias < 0) return 'vencido'
  if (dias === 0) return 'hoje'
  return dias <= DIAS_DE_DESTAQUE ? 'proximo' : 'no-prazo'
}

/**
 * Projetos: 1º dia após o prazo é backlog, 2º é atraso (último dia aceitável), do 3º em diante é
 * crítico. Com bloqueio ativo, conta a partir do prazo perdido, mesmo que o projeto seja reagendado.
 */
export function situacaoDoProjeto(p: Projeto, agora: Date): Situacao {
  if (p.concluidoEm) return 'concluido'
  const hoje = dataDe(agora)
  const perdido = p.bloqueio?.prazo ?? (p.prazo < hoje ? p.prazo : null)
  if (perdido) {
    const atraso = diasEntre(perdido, hoje)
    return atraso <= 1 ? 'backlog' : atraso === 2 ? 'atrasado' : 'critico'
  }
  const dias = diasEntre(hoje, p.prazo)
  if (dias === 0) return 'hoje'
  return dias <= DIAS_DE_DESTAQUE ? 'proximo' : 'no-prazo'
}
