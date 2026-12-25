// Texturas desenhadas em canvas 2D: nenhuma arte nova em arquivo. Os emblemas usam o ícone que a
// navegação já tem para cada tela, dentro de um louro, como o frontão do vídeo de referência.
const OURO = '#c99a4b'
const OURO_CLARO = '#f0d08c'

function tela(largura: number, altura: number) {
  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  return [canvas, canvas.getContext('2d')!] as const
}

/** Redesenha um ícone SVG da navegação (path, circle e rect, numa caixa de 24). */
function icone(g: CanvasRenderingContext2D, svg: Element | null, cx: number, cy: number, tamanho: number) {
  if (!svg) return
  g.save()
  g.translate(cx - tamanho / 2, cy - tamanho / 2)
  g.scale(tamanho / 24, tamanho / 24)
  g.lineWidth = 2
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.strokeStyle = OURO_CLARO
  const n = (e: Element, a: string) => Number(e.getAttribute(a) ?? 0)
  for (const e of svg.querySelectorAll('path, circle, rect')) {
    if (e.tagName === 'path') g.stroke(new Path2D(e.getAttribute('d')!))
    else {
      g.beginPath()
      if (e.tagName === 'circle') g.arc(n(e, 'cx'), n(e, 'cy'), n(e, 'r'), 0, Math.PI * 2)
      else g.roundRect(n(e, 'x'), n(e, 'y'), n(e, 'width'), n(e, 'height'), n(e, 'rx'))
      g.stroke()
    }
  }
  g.restore()
}

function louro(g: CanvasRenderingContext2D, cx: number, cy: number, raio: number) {
  g.save()
  g.fillStyle = OURO
  g.strokeStyle = OURO
  g.lineWidth = raio * 0.05
  for (const lado of [-1, 1]) {
    // Do pé (embaixo) até quase o topo, por cada lado.
    g.beginPath()
    g.arc(cx, cy, raio, Math.PI / 2 + lado * 0.2, Math.PI / 2 + lado * 2.55, lado < 0)
    g.stroke()
    for (let i = 0; i < 9; i++) {
      const a = Math.PI / 2 + lado * (0.35 + i * 0.27)
      const x = cx + Math.cos(a) * raio
      const y = cy + Math.sin(a) * raio
      for (const fora of [-1, 1]) {
        g.save()
        g.translate(x + Math.cos(a) * fora * raio * 0.13, y + Math.sin(a) * fora * raio * 0.13)
        g.rotate(a + (lado * Math.PI) / 2 + fora * lado * 0.55)
        g.beginPath()
        g.ellipse(0, 0, raio * 0.17, raio * 0.065, 0, 0, Math.PI * 2)
        g.fill()
        g.restore()
      }
    }
  }
  g.restore()
}

/** Meandro grego, repetível na horizontal. */
function friso() {
  const [c, g] = tela(128, 64)
  g.fillStyle = '#4a3f38'
  g.fillRect(0, 0, 128, 64)
  g.strokeStyle = '#b48a4e'
  g.lineWidth = 6
  g.beginPath()
  g.moveTo(0, 54)
  for (const [x, y] of [[14, 54], [14, 12], [110, 12], [110, 42], [44, 42], [44, 28], [80, 28]]) g.lineTo(x!, y!)
  g.moveTo(14, 54)
  g.lineTo(128, 54)
  g.stroke()
  g.fillStyle = '#8c6c3e'
  g.fillRect(0, 0, 128, 4)
  g.fillRect(0, 60, 128, 4)
  return c
}

function estandarte() {
  const [c, g] = tela(256, 768)
  const forma = (folga: number) => {
    g.beginPath()
    g.moveTo(folga, folga)
    g.lineTo(256 - folga, folga)
    g.lineTo(256 - folga, 640)
    g.lineTo(128, 760 - folga * 1.4)
    g.lineTo(folga, 640)
    g.closePath()
  }
  forma(2)
  g.fillStyle = OURO
  g.fill()
  forma(14)
  g.fillStyle = '#0b1026'
  g.fill()
  forma(30)
  g.strokeStyle = '#7d5f30'
  g.lineWidth = 3
  g.stroke()
  louro(g, 128, 350, 66)
  return c
}

function emblema(svg: Element | null) {
  const [c, g] = tela(512, 512)
  louro(g, 256, 262, 200)
  icone(g, svg, 256, 256, 210)
  return c
}

export function criarTexturas(iconeOrigem: Element | null, iconeDestino: Element | null) {
  return { friso: friso(), estandarte: estandarte(), emblemaOrigem: emblema(iconeOrigem), emblemaDestino: emblema(iconeDestino) }
}
