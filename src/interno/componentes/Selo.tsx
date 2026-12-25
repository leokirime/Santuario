import { ROTULO_DA_SITUACAO, type Situacao } from '../../dominio/calculos.ts'

/** Situação do prazo; "No prazo" não recebe selo. */
export function Selo({ situacao }: { situacao: Situacao }) {
  if (situacao === 'no-prazo') return null
  return <span className={`selo selo--${situacao}`}>{ROTULO_DA_SITUACAO[situacao]}</span>
}
