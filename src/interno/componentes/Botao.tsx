import type { ButtonHTMLAttributes } from 'react'
import { Icone, type NomeDoIcone } from './Icone'

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** primario: gradiente azul-violeta; secundario: contorno; discreto: só o ícone/rótulo. */
  variante?: 'primario' | 'secundario' | 'discreto'
  icone?: NomeDoIcone
}

/**
 * Botão do Santuário. As ações contextuais das telas ainda não existem, então aparecem
 * desativadas (aria-disabled + title), nunca como controles que "parecem" funcionar.
 */
export function Botao({ variante = 'secundario', icone, children, type = 'button', ...resto }: Props) {
  return (
    <button type={type} className={`botao botao--${variante}`} {...resto}>
      {icone && <Icone nome={icone} />}
      {children}
    </button>
  )
}

/** Marca uma ação como ainda indisponível nesta etapa. */
export const INDISPONIVEL = { disabled: true, title: 'Disponível em uma etapa futura' } as const
