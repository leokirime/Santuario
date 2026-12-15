import { Icone, type NomeDoIcone } from './Icone'
import { estiloDe, type Posicao } from './Painel'

interface Props {
  icone: NomeDoIcone
  rotulo: string
  /** Sem valor real ainda: o traço indica ausência de dado, nunca um número inventado. */
  valor?: string
  tom?: 'ciano' | 'violeta' | 'ouro'
  posicao?: Posicao
}

/** Cartão de indicador do topo de Agenda, Projetos, Sessões e Histórico. */
export function CartaoDeIndicador({ icone, rotulo, valor = '—', tom = 'ciano', posicao }: Props) {
  return (
    <div className={`indicador indicador--${tom}`} style={estiloDe(posicao)}>
      <Icone nome={icone} className="indicador__icone" />
      <div className="indicador__texto">
        <span className="indicador__valor">{valor}</span>
        <span className="indicador__rotulo">{rotulo}</span>
      </div>
    </div>
  )
}
