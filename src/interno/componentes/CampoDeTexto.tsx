import type { InputHTMLAttributes } from 'react'
import { Icone, type NomeDoIcone } from './Icone'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  rotulo: string
  icone?: NomeDoIcone
}

/** Campo de entrada com rótulo acessível (o rótulo visual fica a cargo da tela, se houver). */
export function CampoDeTexto({ rotulo, icone, ...resto }: Props) {
  return (
    <label className="campo">
      {icone && <Icone nome={icone} className="campo__icone" />}
      <input className="campo__entrada" aria-label={rotulo} {...resto} />
    </label>
  )
}
