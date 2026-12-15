/** Ramos de louro dourados que ladeiam títulos (Visão Geral e Missões). */
/** Curva do talo (Bézier cúbica): sobe pelo lado de fora e fecha em direção ao título. */
const TALO: [number, number][] = [[29, 57], [9, 50], [3, 28], [15, 3]]

function pontoETangente(t: number) {
  const [p0, p1, p2, p3] = TALO
  const u = 1 - t
  const x = u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0]
  const y = u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0])
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])
  return { x, y, angulo: (Math.atan2(dy, dx) * 180) / Math.PI }
}

/** Pares de folhas ao longo do talo, de baixo para cima, e uma folha na ponta. */
const FOLHAS = (() => {
  const lista: { x: number; y: number; angulo: number; rx: number; ry: number }[] = []
  for (let i = 0; i < 6; i++) {
    const t = 0.1 + i * 0.15
    const { x, y, angulo } = pontoETangente(t)
    const rx = 8.4 - i * 0.55
    const ry = 3.3 - i * 0.15
    for (const lado of [-1, 1]) {
      const a = angulo + lado * 42
      const rad = (a * Math.PI) / 180
      lista.push({ x: x + Math.cos(rad) * rx, y: y + Math.sin(rad) * rx, angulo: a, rx, ry })
    }
  }
  const ponta = pontoETangente(0.96)
  const rad = (ponta.angulo * Math.PI) / 180
  lista.push({ x: ponta.x + Math.cos(rad) * 5, y: ponta.y + Math.sin(rad) * 5, angulo: ponta.angulo, rx: 5.4, ry: 2.4 })
  return lista
})()

function Ramo({ espelhado }: { espelhado?: boolean }) {
  const [p0, p1, p2, p3] = TALO
  return (
    <svg
      className={`louros__ramo${espelhado ? ' louros__ramo--espelhado' : ''}`}
      viewBox="0 0 40 60"
      aria-hidden="true"
      focusable="false"
    >
      <path d={`M${p0} C${p1} ${p2} ${p3}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      {FOLHAS.map((l, i) => (
        <ellipse key={i} cx={l.x} cy={l.y} rx={l.rx} ry={l.ry} fill="currentColor" transform={`rotate(${l.angulo} ${l.x} ${l.y})`} />
      ))}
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
