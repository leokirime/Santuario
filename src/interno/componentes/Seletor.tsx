import type { SelectHTMLAttributes } from 'react'
import { Icone, type NomeDoIcone } from './Icone'

export interface OpcaoDoSeletor {
  valor: string
  rotulo: string
}

interface Props extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'children'> {
  rotulo: string
  opcoes: readonly OpcaoDoSeletor[]
  icone?: NomeDoIcone
}

/** Seletor nativo estilizado: mantém teclado e leitores de tela sem código extra. */
export function Seletor({ rotulo, opcoes, icone, ...resto }: Props) {
  return (
    <label className="seletor">
      {icone && <Icone nome={icone} className="seletor__icone" />}
      <select className="seletor__lista" aria-label={rotulo} {...resto}>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
      <Icone nome="seta-baixo" className="seletor__seta" />
    </label>
  )
}
