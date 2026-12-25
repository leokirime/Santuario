import { useEffect, useState } from 'react'

/**
 * Instante atual, redesenhando a cada segundo enquanto `ativo`. Serve só para exibir: as durações
 * são calculadas pelos instantes gravados, então atrasos do temporizador não acumulam erro.
 */
export function useAgora(ativo: boolean): Date {
  const [, setSegundo] = useState(0)
  useEffect(() => {
    if (!ativo) return
    const relogio = setInterval(() => setSegundo(Math.floor(Date.now() / 1000)), 200)
    return () => clearInterval(relogio)
  }, [ativo])
  return new Date()
}
