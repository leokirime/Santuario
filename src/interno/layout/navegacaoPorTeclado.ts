import type { KeyboardEvent } from 'react'

/**
 * Setas, Home e End movem o foco entre os itens de navegação (botões dentro do `nav`).
 * Enter e Espaço continuam ativando o botão focado, como em qualquer botão.
 */
export function moverFocoComSetas(e: KeyboardEvent<HTMLElement>) {
  const teclas = ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End']
  if (!teclas.includes(e.key)) return
  const itens = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-tela]'))
  const atual = itens.indexOf(document.activeElement as HTMLButtonElement)
  if (itens.length === 0) return
  let alvo = atual
  if (e.key === 'Home') alvo = 0
  else if (e.key === 'End') alvo = itens.length - 1
  else alvo = Math.min(itens.length - 1, Math.max(0, atual + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1)))
  e.preventDefault()
  itens[alvo]?.focus()
}
