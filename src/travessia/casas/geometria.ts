/** Construtor de malhas: triângulos soltos com posição, normal, uv e material. */
export type V3 = readonly [number, number, number]

/** Materiais tratados pelo sombreador (ver motor.ts). */
export const MAT = {
  marmore: 0,
  pedra: 1,
  ouro: 2,
  piso: 3,
  degrau: 4,
  rocha: 5,
  friso: 6,
  estandarte: 7,
  emblemaOrigem: 8,
  emblemaDestino: 9,
  teto: 10,
  luz: 11,
  cipreste: 12,
  veu: 13,
} as const
export type Material = (typeof MAT)[keyof typeof MAT]

export const FLOATS_POR_VERTICE = 9

const menos = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const produto = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unitario = (a: V3): V3 => {
  const n = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / n, a[1] / n, a[2] / n]
}

export class Malha {
  readonly dados: number[] = []

  get vertices() {
    return this.dados.length / FLOATS_POR_VERTICE
  }

  vertice(p: V3, n: V3, u: number, v: number, mat: Material) {
    this.dados.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, mat)
  }

  triangulo(a: V3, b: V3, c: V3, mat: Material) {
    const n = unitario(produto(menos(b, a), menos(c, a)))
    for (const p of [a, b, c]) this.vertice(p, n, p[0], p[1], mat)
  }

  /** Quadrilátero a-b-c-d (anti-horário visto de frente), com uv opcional nos quatro cantos. */
  quad(a: V3, b: V3, c: V3, d: V3, mat: Material, uv?: readonly [number, number, number, number]) {
    const n = unitario(produto(menos(b, a), menos(c, a)))
    const [u0, v0, u1, v1] = uv ?? [0, 0, Math.hypot(...menos(b, a)), Math.hypot(...menos(d, a))]
    this.vertice(a, n, u0, v0, mat)
    this.vertice(b, n, u1, v0, mat)
    this.vertice(c, n, u1, v1, mat)
    this.vertice(a, n, u0, v0, mat)
    this.vertice(c, n, u1, v1, mat)
    this.vertice(d, n, u0, v1, mat)
  }

  /** Painel voltado para a câmera (+z), de x0..x1 e y0..y1, com a textura inteira. */
  painel(x0: number, y0: number, x1: number, y1: number, z: number, mat: Material, repeticoes = 1) {
    this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], mat, [0, 0, repeticoes, 1])
  }

  caixa(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: Material) {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], mat)
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], mat)
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], mat)
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], mat)
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], mat)
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], mat)
  }

  /**
   * Superfície de revolução: `perfil` é uma lista de [raio, altura]. `relevo` multiplica o raio
   * conforme o ângulo (caneluras, folhas).
   */
  torno(cx: number, y0: number, cz: number, perfil: readonly (readonly [number, number])[], lados: number, mat: Material, relevo?: (angulo: number, altura: number) => number) {
    const ponto = (i: number, j: number): V3 => {
      const a = (i / lados) * Math.PI * 2
      const [r, h] = perfil[j]!
      const raio = r * (relevo ? relevo(a, h) : 1)
      return [cx + Math.cos(a) * raio, y0 + h, cz + Math.sin(a) * raio]
    }
    const normal = (i: number, j: number): V3 => {
      const antes = Math.max(0, j - 1)
      const depois = Math.min(perfil.length - 1, j + 1)
      return unitario(produto(menos(ponto(i, depois), ponto(i, antes)), menos(ponto(i + 1, j), ponto(i - 1, j))))
    }
    for (let j = 0; j < perfil.length - 1; j++) {
      for (let i = 0; i < lados; i++) {
        const cantos = [
          [i, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i, j],
          [i + 1, j + 1],
          [i + 1, j],
        ] as const
        for (const [a, b] of cantos) this.vertice(ponto(a, b), normal(a, b), (a / lados) * 6, ponto(a, b)[1], mat)
      }
    }
  }

  /** Superfície em grade, a partir de uma função (u, v) → ponto (rochas). */
  grade(colunas: number, linhas: number, ponto: (u: number, v: number) => V3, mat: Material) {
    for (let j = 0; j < linhas; j++) {
      for (let i = 0; i < colunas; i++) {
        const a = ponto(i / colunas, j / linhas)
        const b = ponto((i + 1) / colunas, j / linhas)
        const c = ponto((i + 1) / colunas, (j + 1) / linhas)
        const d = ponto(i / colunas, (j + 1) / linhas)
        this.triangulo(a, b, c, mat)
        this.triangulo(a, c, d, mat)
      }
    }
  }

  /** Anel fino (esfera armilar), num plano inclinado. */
  anel(centro: V3, raio: number, espessura: number, rx: number, ry: number, mat: Material) {
    const girar = (p: V3): V3 => {
      const [x, y, z] = p
      const y1 = y * Math.cos(rx) - z * Math.sin(rx)
      const z1 = y * Math.sin(rx) + z * Math.cos(rx)
      return [centro[0] + x * Math.cos(ry) + z1 * Math.sin(ry), centro[1] + y1, centro[2] - x * Math.sin(ry) + z1 * Math.cos(ry)]
    }
    const ponto = (u: number, v: number) => {
      const a = u * Math.PI * 2
      const b = v * Math.PI * 2
      const r = raio + Math.cos(b) * espessura
      return girar([Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * espessura])
    }
    this.grade(28, 6, ponto, mat)
  }
}

/** Coluna canelada com base e capitel dourados sobre pedestal. Altura total = `altura`. */
export function coluna(m: Malha, cx: number, y: number, cz: number, raio: number, altura: number) {
  const pedestal = altura * 0.155
  const l = raio * 1.38
  m.caixa(cx - l, y, cz - l, cx + l, y + pedestal, cz + l, MAT.pedra)
  m.caixa(cx - l * 1.06, y + pedestal - 0.05, cz - l * 1.06, cx + l * 1.06, y + pedestal, cz + l * 1.06, MAT.pedra)
  m.torno(cx, y + pedestal, cz, [[raio * 1.34, 0], [raio * 1.34, 0.07], [raio * 1.14, 0.11], [raio * 1.24, 0.19], [raio * 1.04, 0.24]], 32, MAT.ouro)
  const fuste = altura - pedestal - 0.24 - altura * 0.14
  const canelura = (a: number) => 1 - 0.085 * Math.sqrt(Math.abs(Math.sin(a * 9)))
  m.torno(cx, y + pedestal + 0.24, cz, [[raio, 0], [raio * 0.97, fuste * 0.4], [raio * 0.86, fuste]], 90, MAT.marmore, canelura)
  const topo = y + pedestal + 0.24 + fuste
  const h = altura * 0.14
  const folhas = (a: number, alturaLocal: number) => 1 + 0.16 * Math.abs(Math.sin(a * 8 + (alturaLocal > h * 0.5 ? 1.57 : 0))) * Math.min(1, alturaLocal / h + 0.2)
  m.torno(cx, topo, cz, [[raio * 0.96, 0], [raio * 0.9, h * 0.08], [raio * 1.0, h * 0.35], [raio * 0.96, h * 0.5], [raio * 1.18, h * 0.72], [raio * 1.34, h * 0.86], [raio * 1.1, h * 0.88]], 64, MAT.ouro, folhas)
  m.caixa(cx - raio * 1.45, topo + h * 0.86, cz - raio * 1.45, cx + raio * 1.45, topo + h, cz + raio * 1.45, MAT.ouro)
}
