// A base arquitetônica comum às sete Casas: salão de origem, caminho com escadaria e templo de
// destino. Só os emblemas mudam conforme a rota. Unidades em metros; a câmera avança para -z.
import { Malha, MAT, coluna, type V3 } from './geometria.ts'

export interface Chama {
  posicao: V3
  tamanho: number
}
export interface Luz {
  posicao: V3
  cor: V3
  alcance: number
}

const QUENTE: V3 = [1.0, 0.52, 0.18]
/** Fogo mais contido no salão de origem, que a câmera vê de perto. */
const BRASA: V3 = [0.46, 0.23, 0.08]
const FRIA: V3 = [0.38, 0.62, 1.0]

/** Escadaria entre os dois templos. */
const ESCADA = { inicio: -10, fim: -22, topo: 2.6, largura: 3.4, degraus: 27 }
/** Altura do piso da escadaria no ponto z. */
export const alturaDaEscada = (z: number) => ESCADA.topo * Math.min(1, Math.max(0, (ESCADA.inicio - z) / (ESCADA.inicio - ESCADA.fim)))

/** Ruído determinístico: a mesma cena em toda travessia. */
const aleatorio = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function ruido(x: number, y: number) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const fx = x - i
  const fy = y - j
  const u = fx * fx * (3 - 2 * fx)
  const v = fy * fy * (3 - 2 * fy)
  const a = aleatorio(i, j) + (aleatorio(i + 1, j) - aleatorio(i, j)) * u
  const b = aleatorio(i, j + 1) + (aleatorio(i + 1, j + 1) - aleatorio(i, j + 1)) * u
  return a + (b - a) * v
}

function braseiro(m: Malha, chamas: Chama[], x: number, y: number, z: number, escala: number) {
  m.torno(x, y, z, [[0.1, 0], [0.16, 0.05], [0.07, 0.12], [0.09, 0.2], [0.34, 0.3], [0.44, 0.4], [0.46, 0.43], [0.38, 0.43], [0.2, 0.36]].map(([r, h]) => [r! * escala, h! * escala] as const), 28, MAT.ouro)
  chamas.push({ posicao: [x, y + 0.4 * escala, z], tamanho: 0.8 * escala })
}

function armilar(m: Malha, x: number, y: number, z: number) {
  m.torno(x, y, z, [[0.16, 0], [0.18, 0.04], [0.04, 0.1], [0.04, 0.2]], 18, MAT.ouro)
  const c: V3 = [x, y + 0.48, z]
  m.anel(c, 0.3, 0.014, 0, 0, MAT.ouro)
  m.anel(c, 0.3, 0.014, 1.25, 0.3, MAT.ouro)
  m.anel(c, 0.27, 0.012, 0.5, 1.2, MAT.ouro)
  m.torno(x, y + 0.4, z, [[0.001, 0], [0.07, 0.03], [0.08, 0.08], [0.07, 0.13], [0.001, 0.16]], 16, MAT.marmore)
}

function livros(m: Malha, x: number, y: number, z: number) {
  for (let i = 0; i < 3; i++) m.caixa(x - 0.3 + i * 0.02, y + i * 0.09, z - 0.2, x + 0.28 - i * 0.02, y + i * 0.09 + 0.075, z + 0.2, MAT.marmore)
}

/** Salão de onde a câmera parte: colunas na saída, estandartes, braseiros e friso. */
function salaoDeOrigem(m: Malha, chamas: Chama[], luzes: Luz[]) {
  m.quad([-7, 0, 3], [7, 0, 3], [7, 0, -9.3], [-7, 0, -9.3], MAT.piso)
  m.quad([-7, 5.6, -9.3], [7, 5.6, -9.3], [7, 5.6, 3], [-7, 5.6, 3], MAT.teto)
  for (const l of [-1, 1]) {
    m.caixa(l * 7, 0, -9.3, l * 7.4, 5.6, 3, MAT.pedra)
    // Parede da frente, com a abertura central.
    m.caixa(Math.min(l * 3.05, l * 7), 0, -9.4, Math.max(l * 3.05, l * 7), 5.6, -9.0, MAT.pedra)
    // Pilastras da abertura.
    m.caixa(l * 3.3 - 0.25, 0, -9.05, l * 3.3 + 0.25, 5.15, -8.7, MAT.pedra)
    m.caixa(l * 3.3 - 0.3, 4.75, -9.08, l * 3.3 + 0.3, 4.87, -8.66, MAT.ouro)
    coluna(m, l * 2.06, 0, -8.6, 0.37, 4.85)
    coluna(m, l * 2.7, 0, -9.95, 0.3, 4.85)
    m.painel(l * 4.55 - 0.47, 1.95, l * 4.55 + 0.47, 4.85, -8.93, MAT.estandarte)
    m.painel(Math.min(l * 3.55, l * 7), 1.72, Math.max(l * 3.55, l * 7), 2.08, -8.96, MAT.friso, 8)
    m.caixa(l * 4.3 - 0.55, 0, -8.55, l * 4.3 + 0.55, 0.95, -7.55, MAT.pedra)
    braseiro(m, chamas, l * 4.3, 0.95, -8.05, 1)
    luzes.push({ posicao: [l * 4.1, 1.9, -7.4], cor: BRASA, alcance: 5.4 })
  }
  m.caixa(-3.05, 5.15, -9.4, 3.05, 5.6, -8.45, MAT.pedra)
  m.caixa(-3.05, 5.12, -8.47, 3.05, 5.17, -8.43, MAT.ouro)
  m.painel(-6.35, 2.55, -5.25, 3.65, -8.95, MAT.emblemaOrigem)
  m.caixa(5.0, 0, -8.6, 6.4, 0.9, -7.7, MAT.pedra)
  armilar(m, 5.95, 0.9, -8.1)
  livros(m, 5.3, 0.9, -8.1)
  m.caixa(-6.4, 0, -8.6, -5.2, 0.9, -7.7, MAT.pedra)
  livros(m, -5.8, 0.9, -8.1)
  luzes.push({ posicao: [0, 4.2, -2.5], cor: [0.45, 0.3, 0.18], alcance: 7 })
}

/** Terraço, escadaria, balaustradas, pedestais, rochas e ciprestes sob o céu. */
function percurso(m: Malha, chamas: Chama[], luzes: Luz[]) {
  const { inicio, fim, topo, largura, degraus } = ESCADA
  m.quad([-largura - 0.8, 0, -9.3], [largura + 0.8, 0, -9.3], [largura + 0.8, 0, inicio], [-largura - 0.8, 0, inicio], MAT.piso)
  const passo = (inicio - fim) / degraus
  const subida = topo / degraus
  for (let i = 0; i < degraus; i++) {
    const z = inicio - i * passo
    const y = (i + 1) * subida
    m.quad([-largura, y - subida, z], [largura, y - subida, z], [largura, y, z], [-largura, y, z], MAT.degrau)
    m.quad([-largura, y, z], [largura, y, z], [largura, y, z - passo], [-largura, y, z - passo], MAT.degrau)
  }
  for (const l of [-1, 1]) {
    const x0 = Math.min(l * largura, l * (largura + 0.65))
    const x1 = Math.max(l * largura, l * (largura + 0.65))
    // Balaustrada inclinada.
    const a = 0.42
    m.quad([x0, a, inicio], [x1, a, inicio], [x1, topo + a, fim], [x0, topo + a, fim], MAT.pedra)
    m.quad([x0 - 0.07, a + 0.1, inicio], [x1 + 0.07, a + 0.1, inicio], [x1 + 0.07, topo + a + 0.1, fim], [x0 - 0.07, topo + a + 0.1, fim], MAT.marmore)
    for (const x of [x0 - 0.07, x1 + 0.07]) m.quad([x, a - 0.02, inicio], [x, topo + a - 0.02, fim], [x, topo + a + 0.1, fim], [x, a + 0.1, inicio], MAT.marmore)
    const dentro = l * largura
    const fora = l * (largura + 0.65)
    for (const x of [dentro, fora]) m.quad([x, -1.5, inicio], [x, -1.5, fim], [x, topo + a, fim], [x, a, inicio], MAT.pedra)
    for (const z of [-12.7, -19.4]) {
      const base = alturaDaEscada(z)
      const cx = l * (largura + 0.42)
      m.caixa(cx - 0.5, -1.5, z - 0.5, cx + 0.5, base + 1.05, z + 0.5, MAT.pedra)
      m.caixa(cx - 0.58, base + 1.05, z - 0.58, cx + 0.58, base + 1.18, z + 0.58, MAT.pedra)
      braseiro(m, chamas, cx, base + 1.18, z, 1)
      luzes.push({ posicao: [cx - l * 0.3, base + 2.0, z + 0.2], cor: QUENTE, alcance: 7 })
    }
    for (const z of [-15.5, -23]) luzes.push({ posicao: [l * 5.2, 2.2, z], cor: BRASA, alcance: 5.5 })
    // Paredões de rocha: massas largas com quebras em várias escalas.
    m.grade(150, 56, (u, v) => {
      const z = -9.6 - u * 34
      const agulha = Math.pow(ruido(u * 13 + l * 5, 8), 3) * 3.2 + (ruido(u * 47, l * 3) - 0.5) * 0.9
      const altura = 4.4 + ruido(u * 6 + l * 7, 3) * 4.4 + agulha
      const quebra = (x: number, y: number) => ruido(x, y) - 0.5
      const dente = quebra(u * 11, v * 4 + l * 3) * 2.6 + quebra(u * 27, v * 9) * 1.2 + quebra(u * 64, v * 22) * 0.55 + quebra(u * 140, v * 48) * 0.24
      const x = l * (6.6 + v * v * 3.6 + dente + ruido(u * 5, l * 11) * 1.8)
      return [x, -1.5 + v * altura, z + quebra(u * 40, v * 14) * 0.9]
    }, MAT.rocha)
    for (let i = 0; i < 11; i++) {
      const z = -11.5 - i * 2.4 - aleatorio(i, l) * 1.2
      const x = l * (5.3 + aleatorio(l, i) * 1.5)
      const h = 3.6 + aleatorio(i * 3, l) * 3.2
      const perfil = Array.from({ length: 15 }, (_, k) => [Math.max(0.012, 0.52 * Math.sin(Math.PI * Math.pow((k / 14) * 0.9 + 0.1, 0.75))), (h * k) / 14] as const)
      m.torno(x, -0.9, z, perfil, 24, MAT.cipreste, (ang, y) => 0.82 + 0.4 * ruido(ang * 4 + i, y * 5))
    }
  }
  m.quad([-30, -1.5, -9.4], [30, -1.5, -9.4], [30, -1.5, -55], [-30, -1.5, -55], MAT.rocha)
}

/** Templo de destino: fachada, frontão e o salão cuja parede do fundo se abre para a Casa. */
function temploDeDestino(m: Malha, chamas: Chama[], luzes: Luz[]) {
  const y = ESCADA.topo
  m.quad([-6.2, y, -22], [6.2, y, -22], [6.2, y, -37.4], [-6.2, y, -37.4], MAT.piso)
  m.caixa(-6.2, -1.5, -22.05, -3.4, y - 0.01, -22, MAT.pedra)
  m.caixa(3.4, -1.5, -22.05, 6.2, y - 0.01, -22, MAT.pedra)

  for (const x of [2.3, 3.55, 4.8]) for (const l of [-1, 1]) coluna(m, l * x, y, -24, 0.34, 4.8)
  // Entablamento, cornija e dentículos.
  m.caixa(-5.45, y + 4.8, -24.6, 5.45, y + 5.25, -23.45, MAT.pedra)
  m.caixa(-5.5, y + 5.25, -24.65, 5.5, y + 5.32, -23.38, MAT.ouro)
  m.caixa(-5.45, y + 5.32, -24.6, 5.45, y + 5.6, -23.45, MAT.marmore)
  for (let x = -5.3; x <= 5.3; x += 0.34) m.caixa(x, y + 5.6, -23.6, x + 0.17, y + 5.74, -23.3, MAT.pedra)
  m.caixa(-5.75, y + 5.74, -24.75, 5.75, y + 5.92, -23.2, MAT.pedra)
  // Frontão.
  const base = y + 5.92
  const apice = base + 1.75
  m.triangulo([-5.5, base, -23.55], [5.5, base, -23.55], [0, apice, -23.55], MAT.marmore)
  for (const l of [-1, 1]) {
    const a: V3 = [l * 5.85, base, -23.2]
    const b: V3 = [0, apice + 0.12, -23.2]
    const c: V3 = [0, apice + 0.34, -23.2]
    const d: V3 = [l * 5.85, base + 0.22, -23.2]
    if (l < 0) m.quad(a, b, c, d, MAT.pedra)
    else m.quad(b, a, d, c, MAT.pedra)
    const fundo = (p: V3): V3 => [p[0], p[1], -24.6]
    if (l < 0) m.quad(d, c, fundo(c), fundo(d), MAT.pedra)
    else m.quad(c, d, fundo(d), fundo(c), MAT.pedra)
  }
  m.painel(-0.72, base + 0.1, 0.72, base + 1.54, -23.5, MAT.emblemaDestino)

  // Salão.
  for (const l of [-1, 1]) {
    m.caixa(l * 5.0, y, -37.4, l * 5.4, y + 5.0, -24.6, MAT.pedra)
    // Friso ao longo da parede, voltado para dentro do salão.
    const [z0, z1] = l < 0 ? [-25, -37] : [-37, -25]
    const x = l * 4.99
    m.quad([x, y + 1.35, z0], [x, y + 1.35, z1], [x, y + 1.65, z1], [x, y + 1.65, z0], MAT.friso, [0, 0, 26, 1])
    for (const z of [-27.2, -30, -32.8, -35.5]) coluna(m, l * 3.55, y, z, 0.3, 4.8)
    for (const z of [-28.6, -34.1]) m.painel(l * 4.3 - 0.4, y + 2.0, l * 4.3 + 0.4, y + 4.5, z, MAT.estandarte)
    for (const z of [-28.8, -34.3]) {
      m.caixa(l * 4.5 - 0.28, y, z - 0.28, l * 4.5 + 0.28, y + 0.85, z + 0.28, MAT.pedra)
      braseiro(m, chamas, l * 4.5, y + 0.85, z, 0.62)
      luzes.push({ posicao: [l * 4.1, y + 1.7, z + 0.2], cor: QUENTE, alcance: 4.2 })
    }
    m.painel(Math.min(l * 2.6, l * 5.0), y + 1.35, Math.max(l * 2.6, l * 5.0), y + 1.65, -36.98, MAT.friso, 5)
    m.caixa(l * 2.3 - 0.46, y, -32.8, l * 2.3 + 0.46, y + 0.75, -32.0, MAT.marmore)
    m.caixa(l * 2.3 - 0.5, y + 0.75, -32.84, l * 2.3 + 0.5, y + 0.81, -31.96, MAT.marmore)
    m.caixa(l * 2.3 - 0.51, y + 0.78, -31.97, l * 2.3 + 0.51, y + 0.795, -31.945, MAT.ouro)
  }
  armilar(m, 2.3, y + 0.81, -32.4)
  livros(m, -2.3, y + 0.81, -32.4)
  m.quad([-5.0, y, -37.0], [5.0, y, -37.0], [5.0, y + 5.0, -37.0], [-5.0, y + 5.0, -37.0], MAT.veu, [0, 0, 1, 1])
  m.painel(-2.6, y + 1.35, 2.6, y + 1.65, -36.98, MAT.friso, 5)
  m.caixa(-2.4, y, -36.9, 2.4, y + 0.14, -36.1, MAT.degrau)
  m.caixa(-2.1, y + 0.14, -36.9, 2.1, y + 0.27, -36.4, MAT.degrau)
  // Teto em caixotões com a fenda de luz.
  m.quad([-5.4, y + 5.0, -37.4], [5.4, y + 5.0, -37.4], [5.4, y + 5.0, -24.6], [-5.4, y + 5.0, -24.6], MAT.teto)
  for (let z = -25.2; z > -37; z -= 1.3) m.caixa(-5.0, y + 4.74, z - 0.09, 5.0, y + 5.0, z + 0.09, MAT.marmore)
  for (let x = -3.9; x <= 4; x += 1.3) if (Math.abs(x) > 0.2) m.caixa(x - 0.08, y + 4.76, -37, x + 0.08, y + 5.0, -24.8, MAT.marmore)
  for (let z = -25.85; z > -36.5; z -= 1.3) m.caixa(-0.13, y + 4.9, z - 0.46, 0.13, y + 4.93, z + 0.46, MAT.luz)
  luzes.push({ posicao: [0, y + 3.9, -33.5], cor: [0.3, 0.52, 1.0], alcance: 8.5 })
  luzes.push({ posicao: [0, y + 2.2, -36.0], cor: FRIA, alcance: 5.5 })
  // Braseiros da fachada, no alto da escadaria.
  for (const l of [-1, 1]) {
    m.caixa(l * 5.7 - 0.42, y, -23.0, l * 5.7 + 0.42, y + 0.9, -22.2, MAT.pedra)
    braseiro(m, chamas, l * 5.7, y + 0.9, -22.6, 0.85)
    luzes.push({ posicao: [l * 4.4, y + 1.9, -22.7], cor: QUENTE, alcance: 5.5 })
  }
}

export function montarCena() {
  const malha = new Malha()
  const chamas: Chama[] = []
  const luzes: Luz[] = []
  salaoDeOrigem(malha, chamas, luzes)
  percurso(malha, chamas, luzes)
  temploDeDestino(malha, chamas, luzes)
  return { malha, chamas, luzes }
}
