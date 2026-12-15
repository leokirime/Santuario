import type { ReactNode } from 'react'
import { Icone, type NomeDoIcone } from '../componentes/Icone'
import { Louros } from '../componentes/Louros'
import { AvisosEPerfil } from './AvisosEPerfil'

interface Props {
  icone: NomeDoIcone
  titulo: string
  descricao?: string
  /**
   * padrao: ícone, divisor e título à esquerda (Projetos, Histórico); compacto: o mesmo, menor
   * (Agenda, Sessões, Configurações); centralizado: título com louros no centro (Missões).
   */
  variante?: 'padrao' | 'compacto' | 'centralizado'
  /** Área de ações contextuais da tela, à direita. */
  acoes?: ReactNode
  /** O concept de Missões não mostra sino e avatar. */
  mostrarAvisos?: boolean
}

export function CabecalhoDaPagina({ icone, titulo, descricao, variante = 'padrao', acoes, mostrarAvisos = true }: Props) {
  return (
    <header className={`cabecalho cabecalho--${variante}`}>
      {variante === 'centralizado' ? (
        <div className="cabecalho__centro">
          <h1 className="cabecalho__titulo">
            <Louros />
            {titulo}
            <Louros lado="direita" />
          </h1>
          {descricao && <p className="cabecalho__descricao">{descricao}</p>}
        </div>
      ) : (
        <>
          <Icone nome={icone} className="cabecalho__icone" />
          <span className="cabecalho__divisor" aria-hidden="true" />
          <div className="cabecalho__texto">
            <h1 className="cabecalho__titulo">{titulo}</h1>
            {descricao && <p className="cabecalho__descricao">{descricao}</p>}
          </div>
        </>
      )}
      {mostrarAvisos && <AvisosEPerfil />}
      {acoes && <div className="cabecalho__acoes">{acoes}</div>}
    </header>
  )
}
