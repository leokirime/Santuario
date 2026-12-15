import type { ReactNode } from 'react'
import { EstadoProvisorio } from './EstadoProvisorio'

interface Props {
  rotulo: string
  children?: ReactNode
}

/** Contêiner de listas das telas. Sem itens, exibe o estado provisório (nunca itens de exemplo). */
export function ContainerDeLista({ rotulo, children }: Props) {
  return (
    <ul className="lista" aria-label={rotulo}>
      {children ?? (
        <li className="lista__vazia">
          <EstadoProvisorio />
        </li>
      )}
    </ul>
  )
}
