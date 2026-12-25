import { createContext, useContext } from 'react'
import type { Batimento } from '../../dominio/sessoes.ts'
import type { Dados } from '../../dominio/tipos.ts'

export type Comando = (dados: Dados, agora: Date) => Dados

export interface Repositorio {
  dados: Dados
  /** Instante usado nas telas; avança sozinho para os indicadores acompanharem a virada do dia. */
  agora: Date
  execucao: string
  batimento: Batimento | null
  /** Aplica uma regra e grava. Devolve `null` se deu certo ou a mensagem do impedimento. */
  executar: (comando: Comando) => Promise<string | null>
}

export const ContextoDeDados = createContext<Repositorio | null>(null)

export function useDados(): Repositorio {
  const repositorio = useContext(ContextoDeDados)
  if (!repositorio) throw new Error('useDados fora do ProvedorDeDados')
  return repositorio
}
