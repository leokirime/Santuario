import { useEffect, useRef, type ReactNode } from 'react'

/** Dimensões do palco de referência: as mesmas dos concepts aprovados. */
export const LARGURA_DO_PALCO = 1672
export const ALTURA_DO_PALCO = 941

/**
 * Palco de composição. As telas são desenhadas em coordenadas fixas de 1672 × 941 (os concepts) e o
 * palco inteiro é ampliado ou reduzido, centralizado, para caber na janela sem distorção, do mesmo
 * modo que as imagens do portal usam `object-fit: contain`. O que sobra da janela é só fundo.
 */
export function Palco({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const palco = ref.current
    if (!palco) return
    const ajustar = () => {
      const escala = Math.min(innerWidth / LARGURA_DO_PALCO, innerHeight / ALTURA_DO_PALCO)
      palco.style.setProperty('--escala', String(escala))
      palco.style.setProperty('--dx', `${(innerWidth - LARGURA_DO_PALCO * escala) / 2}px`)
      palco.style.setProperty('--dy', `${(innerHeight - ALTURA_DO_PALCO * escala) / 2}px`)
    }
    ajustar()
    addEventListener('resize', ajustar)
    return () => removeEventListener('resize', ajustar)
  }, [])

  return (
    <div ref={ref} className="palco">
      {children}
    </div>
  )
}
