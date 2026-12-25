// Evidências da Tela Infinita em .test-results/tela-infinita/ (ignorado pelo Git). As capturas são da
// janela real do Windows (PrintWindow: inclui os limites externos e nada além da própria janela).
// `--antes=<pasta>` captura também uma cópia anterior do projeto, já compilada, para comparação.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import * as c from '../../src/dominio/comandos.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'
import { RAIZ, RESULTADOS, compilar, iniciar, sleep } from './lib.mjs'
import { criarNativo } from './nativo.mjs'
import { emDias, ui } from './ui.mjs'

const SAIDA = path.join(RESULTADOS, 'tela-infinita')
mkdirSync(SAIDA, { recursive: true })
const TELAS = ['visao-geral', 'missoes', 'projetos', 'agenda', 'sessoes', 'historico', 'configuracoes']
const nativo = criarNativo()
const perfil = mkdtempSync(path.join(tmpdir(), 'santuario-e2e-evidencias-'))
const agora = new Date()
let dados = c.criarProjeto(dadosIniciais(), { nome: 'Templo', prazo: emDias(40) }, agora)
dados = c.criarMissao(dados, dados.projetos[0].id, { nome: 'Contrato', prioridade: 0, prazo: emDias(30) }, agora)
dados = c.definirEtapas(dados, dados.projetos[0].missoes[0].id, [{ nome: 'Redação', peso: 100, prioridade: 0 }], agora)
writeFileSync(path.join(perfil, 'dados.json'), JSON.stringify(dados))

const medidas = {}
let app
const estado = async () => (await nativo.pedir({ c: 'estado', pid: app.pid })).estado
const janela = async (nome) => {
  await sleep(500)
  await nativo.pedir({ c: 'capturar', pid: app.pid, arquivo: path.join(SAIDA, `${nome}.png`) })
  const e = await estado()
  medidas[nome] = { janela: e.janela, cliente: e.cliente, maximizada: e.maximizada }
}
const pronto = () => app.esperar(`document.querySelector('.tela-externa__entrada') && !document.querySelector('.tela-externa__entrada').disabled`, { motivo: 'portal' })
const noInterior = () => app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'Visão Geral', limite: 30000 })
const ponto = async (x, y) => {
  const e = await estado()
  const razao = e.cliente.largura / (await app.avaliar('innerWidth'))
  return { x: Math.round(e.cliente.x + x * razao), y: Math.round(e.cliente.y + y * razao) }
}
const moverPara = async (x, y) => nativo.pedir({ c: 'mover', pid: app.pid, ...(await ponto(x, y)) })
/** Revela pelo cursor real; sem foco, pelo teclado não é possível: registra a lacuna. */
async function revelar() {
  await nativo.pedir({ c: 'focar', pid: app.pid })
  await moverPara(300, 300)
  await sleep(350)
  await moverPara((await app.avaliar('innerWidth')) - 60, 10)
  await app.esperar(`document.querySelector('.janela-controles').dataset.revelados === 'true'`, { limite: 3000, motivo: 'controles' })
}
const ocultar = async () => {
  await moverPara(300, 300)
  await sleep(500)
}

await nativo.aguardarOcioso()
const cursor = await nativo.pedir({ c: 'cursor' })
try {
  // ---------- Antes ----------
  const antes = process.argv.find((a) => a.startsWith('--antes='))?.slice(8)
  if (antes) {
    const anterior = await import(pathToFileURL(path.resolve(RAIZ, antes, 'tests/e2e/lib.mjs')).href)
    app = await anterior.iniciar()
    await pronto()
    await janela('antes-portal')
    await app.clicarEm('.tela-externa__entrada')
    await noInterior()
    await janela('antes-visao-geral')
    await app.encerrar()
  }

  compilar()
  // ---------- Depois ----------
  app = await iniciar({ perfil })
  const u = ui(app, SAIDA)
  await pronto()
  await nativo.pedir({ c: 'focar', pid: app.pid })
  await ocultar()
  await janela('portal-controles-ocultos')
  await revelar()
  await janela('portal-controles-visiveis')
  await ocultar()

  await app.clicarEm('.tela-externa__entrada')
  await sleep(2000)
  await janela('travessia-de-entrada')
  await noInterior()
  await janela('visao-geral-controles-ocultos')
  await revelar()
  await janela('visao-geral-controles-visiveis')
  await ocultar()
  for (const [i, tela] of TELAS.entries()) {
    await u.ir(tela)
    await janela(`tela-${i + 1}-${tela}`)
  }

  await u.ir('sessoes')
  const [projeto] = dados.projetos
  await u.preencher('[name=sessao-projeto]', projeto.id)
  await u.preencher('[name=sessao-missao]', projeto.missoes[0].id)
  await u.preencher('[name=sessao-etapa]', projeto.missoes[0].etapas[0].id)
  await u.botao('25 min')
  await u.botao('Iniciar Sessão')
  await janela('sessao-ativa-em-janela')
  await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 3 })
  await janela('sessao-ativa-maximizada')
  await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 9 })
  await janela('sessao-ativa-restaurada')
  await nativo.pedir({ c: 'focar', pid: app.pid })
  await nativo.pedir({ c: 'tecla', pid: app.pid, teclas: [0x7a] })
  await sleep(900)
  await janela('sessao-ativa-tela-cheia')
  await nativo.pedir({ c: 'tecla', pid: app.pid, teclas: [0x1b] })
  await sleep(900)

  // Arraste e redimensionamento reais: imagens e posições antes e depois.
  await janela('arraste-antes')
  const de = await ponto(300, 12)
  await nativo.pedir({ c: 'arrastar', pid: app.pid, ...de, ateX: de.x + 90, ateY: de.y + 45 })
  await janela('arraste-depois')
  const e = await estado()
  const canto = { x: e.quadro.x + e.quadro.largura + 2, y: e.quadro.y + e.quadro.altura + 2 }
  await nativo.pedir({ c: 'arrastar', pid: app.pid, ...canto, ateX: canto.x - 220, ateY: canto.y - 90 })
  await janela('redimensionada')
  await app.encerrar()

  // ---------- Saída (build local de teste, desfeito em seguida) ----------
  compilar({ testeSaida: true })
  app = await iniciar()
  await pronto()
  await app.avaliar(`location.hash = '#teste-saida'`)
  await app.clicarEm('.tela-externa__entrada')
  await noInterior()
  await app.avaliar(`window.dispatchEvent(new Event('santuario:solicitar-saida'))`)
  await sleep(2000)
  await janela('travessia-de-saida')
  await app.encerrar()
  compilar()

  // ---------- Resoluções e escalas ----------
  const combinacoes = []
  const medir = () =>
    app.avaliar(`(() => {
      const caixa = (s) => document.querySelector(s)?.getBoundingClientRect()
      const cruza = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      const k = caixa('.janela-controles')
      const cobertos = [...document.querySelectorAll('button, a, input, select, textarea')].filter((e) => !e.closest('.janela-controles') && e.getBoundingClientRect().width && cruza(e.getBoundingClientRect(), k)).map((e) => e.getAttribute('aria-label') || e.innerText)
      const palco = caixa('.palco')
      return { janela: [innerWidth, innerHeight], escalaDaTela: devicePixelRatio, controlesDentro: k.right <= innerWidth && k.top >= 0, botoes: [...document.querySelectorAll('.janela-controles button')].map((b) => [b.getBoundingClientRect().width, b.getBoundingClientRect().height]), cobertos,
        palco: palco ? { largura: Math.round(palco.width), altura: Math.round(palco.height), proporcao: +(palco.width / palco.height).toFixed(4) } : null,
        sobraLateral: palco ? Math.round((innerWidth - palco.width) / 2) : null, sobraVertical: palco ? Math.round((innerHeight - palco.height) / 2) : null }
    })()`)
  app = await iniciar({ perfil })
  const s = ui(app, SAIDA)
  await pronto()
  await app.clicarEm('.tela-externa__entrada')
  await noInterior()
  for (const [largura, altura] of [[1280, 800], [1672, 941], [1920, 1080]]) {
    for (const escala of [1, 1.25, 1.5]) {
      await app.enviar('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: escala, mobile: false })
      for (const tela of ['visao-geral', 'missoes', 'sessoes', 'historico']) {
        await s.ir(tela)
        await sleep(250)
        combinacoes.push({ modo: 'simulado (renderer)', largura, altura, escala, tela, ...(await medir()) })
      }
      await s.ir('visao-geral')
      await s.capturar(`simulado-${largura}x${altura}-${escala * 100}pct`)
    }
  }
  await app.encerrar()

  // Escala forçada no Electron: a janela é real; o Windows continua em 100%.
  for (const escala of [1.25, 1.5]) {
    app = await iniciar({ args: [`--force-device-scale-factor=${escala}`] })
    await pronto()
    await nativo.pedir({ c: 'focar', pid: app.pid })
    const e0 = await estado()
    await revelar()
    await janela(`escala-forcada-${escala * 100}pct`)
    const alvo = await app.avaliar(`(() => { const r = document.querySelector('[aria-label="Maximizar"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
    await sleep(200)
    await nativo.pedir({ c: 'clicar', pid: app.pid, espera: 150, ...(await ponto(...alvo)) })
    await sleep(900)
    const e1 = await estado()
    combinacoes.push({ modo: 'escala forçada no Electron, janela real', escala, escalaDaTela: await app.avaliar('devicePixelRatio'), semBarraDeTitulo: e0.cliente.y - e0.quadro.y <= 2, maximizouPeloBotao: e1.maximizada, janelaEmPx: e0.cliente })
    await app.encerrar()
  }
  writeFileSync(path.join(SAIDA, 'resolucoes.json'), JSON.stringify(combinacoes, null, 2))
  writeFileSync(path.join(SAIDA, 'medidas-da-janela.json'), JSON.stringify(medidas, null, 2))
  const ruins = combinacoes.filter((x) => x.cobertos?.length || x.controlesDentro === false || x.semBarraDeTitulo === false || x.maximizouPeloBotao === false)
  console.log(`evidências em ${SAIDA}; combinações: ${combinacoes.length}; com problema: ${ruins.length}`)
  for (const x of ruins) console.log(JSON.stringify(x))
} finally {
  await app?.encerrar()
  await nativo.pedir({ c: 'devolverCursor', x: cursor.x, y: cursor.y }).catch(() => {})
  nativo.encerrar()
  compilar()
  rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}
