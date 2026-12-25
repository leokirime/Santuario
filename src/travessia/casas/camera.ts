/**
 * Linha do tempo e câmera da travessia entre Casas. Tudo é função do progresso p (0 = tela de
 * origem, 1 = tela de destino). Os instantes seguem o vídeo de referência aprovado (5 s): salão de
 * origem até 0,2; colunas e céu até 0,3; escadaria até 0,6; colunas do destino até 0,7; salão de
 * destino e chegada até 1.
 */
export const DURACAO_CASAS_MS = 5000
/** Contingência (movimento reduzido ou sem WebGL), como na travessia do portal. */
export const DURACAO_CONTINGENCIA_MS = 400

export const limitar = (v: number) => Math.min(1, Math.max(0, v))

export function fase(p: number, inicio: number, fim: number) {
  const x = limitar((p - inicio) / (fim - inicio))
  return x * x * (3 - 2 * x)
}

/** A tela real por baixo é trocada quando a travessia já a cobre por completo. */
export const PONTO_DE_TROCA = 0.12

/** [p, z, altura dos olhos, inclinação em graus]. */
const PERCURSO: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 1.9, 1.5],
  [0.06, 0, 1.9, 1.5],
  [0.2, -3.2, 1.9, 1.6],
  [0.3, -6.8, 2.2, 2],
  [0.4, -10.6, 3.3, 3.5],
  [0.5, -13.1, 3.55, 10.5],
  [0.6, -16.7, 3.6, 12],
  [0.7, -22.4, 4.15, 6.5],
  [0.8, -27.4, 4.35, 1],
  [0.9, -30, 4.25, 0],
  [1, -31, 4.2, 0],
]

/**
 * Interpolação cúbica monótona (Fritsch–Carlson): passa pelos pontos sem ultrapassá-los, para a
 * câmera nunca recuar nem dar solavanco entre um ato e outro.
 */
function interpolar(p: number, coluna: 1 | 2 | 3) {
  const x = PERCURSO.map((k) => k[0])
  const y = PERCURSO.map((k) => k[coluna])
  const n = x.length
  const d = x.slice(1).map((xi, i) => (y[i + 1]! - y[i]!) / (xi - x[i]!))
  const m = y.map((_, i) => (i === 0 ? d[0]! : i === n - 1 ? 0 : d[i - 1]! * d[i]! <= 0 ? 0 : (d[i - 1]! + d[i]!) / 2))
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i]! / d[i]!
    const b = m[i + 1]! / d[i]!
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[i] = t * a * d[i]!
      m[i + 1] = t * b * d[i]!
    }
  }
  const q = limitar(p)
  let i = 0
  while (i < n - 2 && q > x[i + 1]!) i++
  const h = x[i + 1]! - x[i]!
  const t = (q - x[i]!) / h
  const t2 = t * t
  const t3 = t2 * t
  return (
    (2 * t3 - 3 * t2 + 1) * y[i]! + (t3 - 2 * t2 + t) * h * m[i]! + (-2 * t3 + 3 * t2) * y[i + 1]! + (t3 - t2) * h * m[i + 1]!
  )
}

export interface Quadro {
  p: number
  /** Opacidade da travessia sobre a tela real: a interface some no início e volta no fim. */
  opacidade: number
  camera: { z: number; y: number; inclinacao: number }
  /** Fundo oficial da origem, que se desfaz no salão 3D. */
  origem: number
  /** Fundo oficial do destino, assentado sobre a cena na chegada. */
  destino: number
}

export function quadro(p: number): Quadro {
  const q = limitar(p)
  return {
    p: q,
    opacidade: fase(q, 0, 0.06) * (1 - fase(q, 0.9, 1)),
    camera: { z: interpolar(q, 1), y: interpolar(q, 2), inclinacao: interpolar(q, 3) },
    origem: 1 - fase(q, 0.045, 0.15),
    destino: fase(q, 0.8, 0.9),
  }
}

/** Retângulo onde a tela real mostra uma arte (inteira, centrada, sem distorção). */
export function retanguloDaArte(largura: number, altura: number, arte: { largura: number; altura: number }) {
  const escala = Math.min(largura / arte.largura, altura / arte.altura)
  const l = arte.largura * escala
  const a = arte.altura * escala
  return { x: (largura - l) / 2, y: (altura - a) / 2, largura: l, altura: a }
}

/** Matriz de vista e projeção (em colunas, como o WebGL espera). Enquadramento de 16:9 da referência. */
export function matrizDaCamera(camera: Quadro['camera'], largura: number, altura: number) {
  // Distância focal em pixels medida na referência (1280 × 720): cobre janelas mais altas ou largas.
  const focal = Math.max((altura * 772) / 720, (largura * 772) / 1280)
  const perto = 0.15
  const longe = 200
  const sx = (2 * focal) / largura
  const sy = (2 * focal) / altura
  const sz = (longe + perto) / (perto - longe)
  const tz = (2 * longe * perto) / (perto - longe)
  const rad = (camera.inclinacao * Math.PI) / 180
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  const ty = -(c * camera.y + s * camera.z)
  const tzv = s * camera.y - c * camera.z
  // Vista: translação seguida de rotação em X (olhar para cima é positivo).
  return new Float32Array([
    sx, 0, 0, 0,
    0, sy * c, sz * -s, s,
    0, sy * s, sz * c, -c,
    0, sy * ty, sz * tzv + tz, -tzv,
  ])
}
