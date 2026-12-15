import type { CSSProperties, ReactNode } from 'react'
import { Icone, type NomeDoIcone } from './Icone'

/** Retângulo em pixels do palco de referência (1672 × 941). */
export interface Posicao {
  x: number
  y: number
  largura: number
  altura: number
}

export function estiloDe(posicao?: Posicao): CSSProperties | undefined {
  if (!posicao) return undefined
  return { position: 'absolute', left: posicao.x, top: posicao.y, width: posicao.largura, height: posicao.altura }
}

interface Props {
  titulo?: string
  icone?: NomeDoIcone
  posicao?: Posicao
  /** Painel em destaque (borda luminosa), como o item ativo dos concepts. */
  destaque?: boolean
  /** Ações alinhadas ao título (ex.: "Ver Agenda Completa"). */
  acoes?: ReactNode
  /** Rótulo acessível da região, quando não há título visível. */
  rotulo?: string
  children?: ReactNode
}

/** Painel de vidro azul: a unidade básica de composição das telas. */
export function Painel({ titulo, icone, posicao, destaque, acoes, rotulo, children }: Props) {
  return (
    <section
      className={`painel${destaque ? ' painel--destaque' : ''}`}
      style={estiloDe(posicao)}
      aria-label={titulo ?? rotulo}
    >
      {(titulo || acoes) && (
        <header className="painel__cabecalho">
          {icone && <Icone nome={icone} className="painel__icone" />}
          {titulo && <h2 className="painel__titulo">{titulo}</h2>}
          {acoes && <div className="painel__acoes">{acoes}</div>}
        </header>
      )}
      <div className="painel__corpo">{children}</div>
    </section>
  )
}
