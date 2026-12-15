/** Ramos de louro dourados que ladeiam títulos (Visão Geral e Missões). */
function Ramo({ espelhado }: { espelhado?: boolean }) {
  const folhas = Array.from({ length: 7 }, (_, i) => i)
  return (
    <svg
      className={`louros__ramo${espelhado ? ' louros__ramo--espelhado' : ''}`}
      viewBox="0 0 40 60"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M30 56C14 48 8 30 12 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      {folhas.map((i) => {
        const t = i / 6
        const x = 29 - 18 * Math.sin(t * 1.35)
        const y = 53 - 45 * t
        return <ellipse key={i} cx={x - 6} cy={y} rx="7" ry="3.1" fill="currentColor" transform={`rotate(${-35 - 38 * t} ${x - 6} ${y})`} />
      })}
    </svg>
  )
}

/** Um ramo de louro; o da direita é o espelho do da esquerda. */
export function Louros({ lado = 'esquerda' }: { lado?: 'esquerda' | 'direita' }) {
  return (
    <span className="louros" aria-hidden="true">
      <Ramo espelhado={lado === 'direita'} />
    </span>
  )
}
