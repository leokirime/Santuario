import { useState } from 'react'
import { Icone, type NomeDoIcone } from './Icone'

export interface DefinicaoDeAba {
  id: string
  rotulo: string
  icone?: NomeDoIcone
}

interface Props {
  abas: readonly DefinicaoDeAba[]
  /** Aba selecionada ao montar (padrão: a primeira). */
  inicial?: string
  rotulo: string
  /** Chamado ao trocar de aba (o conteúdo de cada aba pertence às telas, em blocos futuros). */
  aoTrocar?: (id: string) => void
}

/** Barra de abas acessível (setas esquerda/direita). O painel de cada aba é responsabilidade da tela. */
export function Abas({ abas, inicial, rotulo, aoTrocar }: Props) {
  const [ativa, setAtiva] = useState(inicial ?? abas[0]?.id)

  const escolher = (id: string) => {
    setAtiva(id)
    aoTrocar?.(id)
  }

  return (
    <div
      className="abas"
      role="tablist"
      aria-label={rotulo}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        const i = abas.findIndex((a) => a.id === ativa)
        const alvo = abas[(i + (e.key === 'ArrowRight' ? 1 : abas.length - 1)) % abas.length]
        if (!alvo) return
        e.preventDefault()
        escolher(alvo.id)
        e.currentTarget.querySelector<HTMLElement>(`[data-aba="${alvo.id}"]`)?.focus()
      }}
    >
      {abas.map((aba) => (
        <button
          key={aba.id}
          type="button"
          role="tab"
          data-aba={aba.id}
          aria-selected={aba.id === ativa}
          tabIndex={aba.id === ativa ? 0 : -1}
          className={`abas__aba${aba.id === ativa ? ' abas__aba--ativa' : ''}`}
          onClick={() => escolher(aba.id)}
        >
          {aba.icone && <Icone nome={aba.icone} />}
          {aba.rotulo}
        </button>
      ))}
    </div>
  )
}
