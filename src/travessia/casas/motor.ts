// Desenho da travessia entre Casas em WebGL2, sem bibliotecas: céu, cena iluminada, chamas, brilho
// (bloom) e composição com os fundos oficiais das telas de origem e de destino.
import { criarContexto, criarPrograma, fonteCompleta } from '../gl'
import { matrizDaCamera, retanguloDaArte, type Quadro } from './camera'
import { montarCena } from './cena'
import { FLOATS_POR_VERTICE } from './geometria'
import * as glsl from './sombreadores'
import { criarTexturas } from './texturas'

export interface Motor {
  desenhar: (quadro: Quadro, tempo: number) => void
  destruir: () => void
}

interface Opcoes {
  origem: HTMLImageElement
  destino: HTMLImageElement
  iconeOrigem: Element | null
  iconeDestino: Element | null
  aoPerderContexto: () => void
}

const PARES = [
  [glsl.FUNDO_VERTICE, glsl.CEU],
  [glsl.CENA_VERTICE, glsl.PROFUNDIDADE_FRAGMENTO],
  [glsl.CENA_VERTICE, glsl.CENA_FRAGMENTO],
  [glsl.SPRITE_VERTICE, glsl.SPRITE_FRAGMENTO],
  [glsl.TELA_CHEIA, glsl.BRILHO],
  [glsl.TELA_CHEIA, glsl.COMPOSICAO],
] as const

// A geometria é a mesma em toda travessia: montada uma vez.
let montada: { dados: Float32Array; chamas: ReturnType<typeof montarCena>['chamas']; luzes: ReturnType<typeof montarCena>['luzes'] } | undefined
function cenaPronta() {
  if (!montada) {
    const { malha, chamas, luzes } = montarCena()
    montada = { dados: new Float32Array(malha.dados), chamas, luzes }
  }
  return montada
}

/**
 * Preparo feito na chegada ao ambiente interno: monta a geometria e manda compilar os sombreadores
 * sem travar a interface, para a primeira travessia não demorar a começar. O contexto é solto logo
 * em seguida (fica só o cache de compilação do navegador). Devolve a função que cancela.
 */
export function aquecer() {
  cenaPronta()
  const gl = document.createElement('canvas').getContext('webgl2', { antialias: false, alpha: false })
  if (!gl) return () => {}
  const paralelo = gl.getExtension('KHR_parallel_shader_compile')
  const programas = PARES.map((par) => {
    const programa = gl.createProgram()
    par.forEach((fonte, i) => {
      const s = gl.createShader(i === 0 ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER)!
      gl.shaderSource(s, fonteCompleta(fonte))
      gl.compileShader(s)
      gl.attachShader(programa, s)
    })
    gl.linkProgram(programa)
    return programa
  })
  let espera: ReturnType<typeof setTimeout>
  let solto = false
  const soltar = () => {
    if (solto) return
    solto = true
    clearTimeout(espera)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  const conferir = () => {
    const prontos = !paralelo || programas.every((p) => gl.getProgramParameter(p, paralelo.COMPLETION_STATUS_KHR))
    if (!prontos && !gl.isContextLost()) espera = setTimeout(conferir, 100)
    else {
      for (const p of programas) gl.getProgramParameter(p, gl.LINK_STATUS)
      soltar()
    }
  }
  espera = setTimeout(conferir, 100)
  return soltar
}

export function criarMotor(canvas: HTMLCanvasElement, opcoes: Opcoes): Motor {
  const gl = criarContexto(canvas, { antialias: false, alpha: false })
  try {
    return montarMotor(gl, canvas, opcoes)
  } catch (erro) {
    // Falha no meio da montagem: o contexto é solto do mesmo jeito (leva junto o que já foi criado).
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    throw erro
  }
}

function montarMotor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, opcoes: Opcoes): Motor {
  const flutuante = !!gl.getExtension('EXT_color_buffer_float')
  const formato = flutuante ? gl.RGBA16F : gl.RGBA8
  const amostras = Math.min(2, gl.getParameter(gl.MAX_SAMPLES) as number)

  const programas = {
    ceu: criarPrograma(gl, glsl.FUNDO_VERTICE, glsl.CEU),
    profundidade: criarPrograma(gl, glsl.CENA_VERTICE, glsl.PROFUNDIDADE_FRAGMENTO),
    cena: criarPrograma(gl, glsl.CENA_VERTICE, glsl.CENA_FRAGMENTO),
    sprite: criarPrograma(gl, glsl.SPRITE_VERTICE, glsl.SPRITE_FRAGMENTO),
    brilho: criarPrograma(gl, glsl.TELA_CHEIA, glsl.BRILHO),
    composicao: criarPrograma(gl, glsl.TELA_CHEIA, glsl.COMPOSICAO),
  }

  const { dados, chamas, luzes } = cenaPronta()

  const vetor = (dados: number[] | Float32Array, atributos: number[]) => {
    const vao = gl.createVertexArray()!
    const vbo = gl.createBuffer()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dados), gl.STATIC_DRAW)
    const passo = atributos.reduce((a, b) => a + b, 0) * 4
    let deslocamento = 0
    atributos.forEach((n, i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, passo, deslocamento)
      deslocamento += n * 4
    })
    gl.bindVertexArray(null)
    return { vao, vbo }
  }

  const cena = vetor(dados, [3, 3, 2, 1])
  const totalDaCena = dados.length / FLOATS_POR_VERTICE

  // Chamas e halos: quadros voltados para a câmera. tipo 0 = chama, 1 = halo quente, 2 = halo frio.
  const sprites: number[] = []
  const sprite = (p: readonly number[], tamanho: number, tipo: number, semente: number, forca = 1) => {
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const)
      sprites.push(p[0]!, p[1]!, p[2]!, x, y, tamanho, tipo, semente, forca)
  }
  chamas.forEach((c, i) => {
    sprite([c.posicao[0], c.posicao[1] + c.tamanho * 0.3, c.posicao[2] - 0.02], c.tamanho * 2.6, 1, i, 0.55)
    sprite(c.posicao, c.tamanho, 0, i * 3.7)
  })
  sprite([0, 4.9, -36.4], 4.2, 2, 0, 0.5)
  sprite([0, 6.8, -33], 2.6, 2, 0, 0.35)
  const halos = vetor(sprites, [3, 2, 4])
  const totalDeSprites = sprites.length / 9

  const textura = (fonte: TexImageSource, repetir = false, mipmap = true) => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte)
    if (mipmap) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    const borda = repetir ? gl.REPEAT : gl.CLAMP_TO_EDGE
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, borda)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }
  const desenhos = criarTexturas(opcoes.iconeOrigem, opcoes.iconeDestino)
  const texturas = {
    friso: textura(desenhos.friso, true),
    estandarte: textura(desenhos.estandarte),
    emblemaOrigem: textura(desenhos.emblemaOrigem),
    emblemaDestino: textura(desenhos.emblemaDestino),
    origem: textura(opcoes.origem, false, false),
    destino: textura(opcoes.destino, false, false),
  }

  // Alvos fora da tela, recriados quando a janela muda de tamanho.
  type Alvo = { fbo: WebGLFramebuffer; textura: WebGLTexture; largura: number; altura: number }
  let alvos: { largura: number; altura: number; msaa: WebGLFramebuffer; cor: WebGLRenderbuffer; profundidade: WebGLRenderbuffer; cena: Alvo; brilhoA: Alvo; brilhoB: Alvo } | null = null

  const alvo = (largura: number, altura: number): Alvo => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texStorage2D(gl.TEXTURE_2D, 1, formato, largura, altura)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const fbo = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { fbo, textura: t, largura, altura }
  }

  const soltarAlvos = () => {
    if (!alvos) return
    for (const a of [alvos.cena, alvos.brilhoA, alvos.brilhoB]) {
      gl.deleteFramebuffer(a.fbo)
      gl.deleteTexture(a.textura)
    }
    gl.deleteFramebuffer(alvos.msaa)
    gl.deleteRenderbuffer(alvos.cor)
    gl.deleteRenderbuffer(alvos.profundidade)
    alvos = null
  }

  const prepararAlvos = (largura: number, altura: number) => {
    if (alvos?.largura === largura && alvos.altura === altura) return alvos
    soltarAlvos()
    canvas.width = largura
    canvas.height = altura
    const msaa = gl.createFramebuffer()!
    const cor = gl.createRenderbuffer()!
    const profundidade = gl.createRenderbuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, msaa)
    gl.bindRenderbuffer(gl.RENDERBUFFER, cor)
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, amostras, formato, largura, altura)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cor)
    gl.bindRenderbuffer(gl.RENDERBUFFER, profundidade)
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, amostras, gl.DEPTH_COMPONENT24, largura, altura)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, profundidade)
    const reduzido = [Math.max(1, largura >> 2), Math.max(1, altura >> 2)] as const
    alvos = { largura, altura, msaa, cor, profundidade, cena: alvo(largura, altura), brilhoA: alvo(...reduzido), brilhoB: alvo(...reduzido) }
    return alvos
  }

  const usarTextura = (unidade: number, t: WebGLTexture, local: WebGLUniformLocation | null) => {
    gl.activeTexture(gl.TEXTURE0 + unidade)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.uniform1i(local, unidade)
  }

  const posicoes = new Float32Array(96)
  const cores = new Float32Array(72)
  luzes.slice(0, 24).forEach((l, i) => {
    posicoes.set([...l.posicao, l.alcance], i * 4)
    cores.set(l.cor, i * 3)
  })

  let destruido = false
  const aoPerder = (e: Event) => {
    e.preventDefault()
    if (!destruido) opcoes.aoPerderContexto()
  }
  canvas.addEventListener('webglcontextlost', aoPerder)

  return {
    desenhar(quadro, tempo) {
      if (destruido || gl.isContextLost()) return
      const escala = Math.min(devicePixelRatio, 1.5)
      const largura = Math.max(1, Math.round(canvas.clientWidth * escala))
      const altura = Math.max(1, Math.round(canvas.clientHeight * escala))
      const a = prepararAlvos(largura, altura)
      const matriz = matrizDaCamera(quadro.camera, largura, altura)
      const focal = Math.max((altura * 772) / 720, (largura * 772) / 1280)

      gl.bindFramebuffer(gl.FRAMEBUFFER, a.msaa)
      gl.viewport(0, 0, largura, altura)
      gl.clearColor(0, 0, 0, 1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

      const { ceu, profundidade, cena: programaDaCena, sprite: programaDosSprites, brilho, composicao } = programas
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)

      gl.colorMask(false, false, false, false)
      gl.useProgram(profundidade.programa)
      gl.uniformMatrix4fv(profundidade.u('uMatriz'), false, matriz)
      usarTextura(1, texturas.estandarte, profundidade.u('uEstandarte'))
      usarTextura(2, texturas.emblemaOrigem, profundidade.u('uEmblemaOrigem'))
      usarTextura(3, texturas.emblemaDestino, profundidade.u('uEmblemaDestino'))
      gl.bindVertexArray(cena.vao)
      gl.drawArrays(gl.TRIANGLES, 0, totalDaCena)
      gl.colorMask(true, true, true, true)

      gl.depthMask(false)
      gl.useProgram(programaDaCena.programa)
      gl.uniformMatrix4fv(programaDaCena.u('uMatriz'), false, matriz)
      gl.uniform3f(programaDaCena.u('uCamera'), 0, quadro.camera.y, quadro.camera.z)
      gl.uniform4fv(programaDaCena.u('uLuzPos'), posicoes)
      gl.uniform3fv(programaDaCena.u('uLuzCor'), cores)
      gl.uniform1f(programaDaCena.u('uTempo'), tempo)
      usarTextura(0, texturas.friso, programaDaCena.u('uFriso'))
      usarTextura(1, texturas.estandarte, programaDaCena.u('uEstandarte'))
      usarTextura(2, texturas.emblemaOrigem, programaDaCena.u('uEmblemaOrigem'))
      usarTextura(3, texturas.emblemaDestino, programaDaCena.u('uEmblemaDestino'))
      gl.drawArrays(gl.TRIANGLES, 0, totalDaCena)

      gl.bindVertexArray(null)
      gl.useProgram(ceu.programa)
      gl.uniform2f(ceu.u('uTamanho'), largura, altura)
      gl.uniform1f(ceu.u('uFocal'), focal)
      gl.uniform1f(ceu.u('uInclinacao'), (quadro.camera.inclinacao * Math.PI) / 180)
      gl.uniform1f(ceu.u('uTempo'), tempo)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      // Luz somada: chamas e halos não escrevem profundidade.
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.useProgram(programaDosSprites.programa)
      gl.uniformMatrix4fv(programaDosSprites.u('uMatriz'), false, matriz)
      gl.uniform1f(programaDosSprites.u('uTempo'), tempo)
      gl.bindVertexArray(halos.vao)
      gl.drawArrays(gl.TRIANGLES, 0, totalDeSprites)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.disable(gl.DEPTH_TEST)
      gl.bindVertexArray(null)

      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.msaa)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, a.cena.fbo)
      gl.blitFramebuffer(0, 0, largura, altura, 0, 0, largura, altura, gl.COLOR_BUFFER_BIT, gl.NEAREST)

      gl.useProgram(brilho.programa)
      gl.viewport(0, 0, a.brilhoA.largura, a.brilhoA.altura)
      const passar = (de: WebGLTexture, para: Alvo, x: number, y: number, corte: number) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, para.fbo)
        usarTextura(0, de, brilho.u('uImagem'))
        gl.uniform2f(brilho.u('uPasso'), x / a.brilhoA.largura, y / a.brilhoA.altura)
        gl.uniform1f(brilho.u('uCorte'), corte)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      passar(a.cena.textura, a.brilhoA, 1.4, 0, flutuante ? 0.85 : 0.7)
      passar(a.brilhoA.textura, a.brilhoB, 0, 1.4, 0)
      passar(a.brilhoB.textura, a.brilhoA, 3, 0, 0)
      passar(a.brilhoA.textura, a.brilhoB, 0, 3, 0)

      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, largura, altura)
      gl.useProgram(composicao.programa)
      usarTextura(0, a.cena.textura, composicao.u('uCena'))
      usarTextura(1, a.brilhoB.textura, composicao.u('uBrilho'))
      usarTextura(2, texturas.origem, composicao.u('uArteOrigem'))
      usarTextura(3, texturas.destino, composicao.u('uArteDestino'))
      const retangulo = (imagem: HTMLImageElement, aproximacao = 1) => {
        const r = retanguloDaArte(largura, altura, { largura: imagem.naturalWidth, altura: imagem.naturalHeight })
        const l = r.largura * aproximacao
        const h = r.altura * aproximacao
        return [(largura - l) / 2 / largura, (altura - h) / 2 / altura, l / largura, h / altura] as const
      }
      // A arte de origem avança um pouco enquanto se desfaz, no sentido do movimento da câmera.
      gl.uniform4f(composicao.u('uRetOrigem'), ...retangulo(opcoes.origem, 1 + 0.12 * (1 - quadro.origem)))
      gl.uniform4f(composicao.u('uRetDestino'), ...retangulo(opcoes.destino))
      gl.uniform1f(composicao.u('uOrigem'), quadro.origem)
      gl.uniform1f(composicao.u('uDestino'), quadro.destino)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    destruir() {
      if (destruido) return
      destruido = true
      canvas.removeEventListener('webglcontextlost', aoPerder)
      soltarAlvos()
      for (const t of Object.values(texturas)) gl.deleteTexture(t)
      for (const v of [cena, halos]) {
        gl.deleteBuffer(v.vbo)
        gl.deleteVertexArray(v.vao)
      }
      for (const p of Object.values(programas)) gl.deleteProgram(p.programa)
      // Libera o contexto já: cada travessia cria o seu.
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
