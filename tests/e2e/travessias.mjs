// Travessias entre Casas no aplicativo real. Usa o build com o gatilho de teste da saída (só local)
// e restaura o build normal ao final. Os itens N usam teclado do Windows: NÃO use o computador.
// Uso: npm run test:travessias   (--sem-nativo pula os itens N; --so=T01,T02 roda só esses)
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import * as c from '../../src/dominio/comandos.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'
import { compilar, gravarRelatorio, iniciar, preservarFalha, processosDoPerfil, sleep } from './lib.mjs'
import { criarNativo } from './nativo.mjs'
import { emDias, exigir, ui } from './ui.mjs'

const TELAS = ['visao-geral', 'missoes', 'projetos', 'agenda', 'sessoes', 'historico', 'configuracoes']
const so = process.argv.find((a) => a.startsWith('--so='))?.slice(5).split(',')
const semNativo = process.argv.includes('--sem-nativo')

const perfil = mkdtempSync(path.join(tmpdir(), 'santuario-e2e-travessias-'))
const agora = new Date()
let dados = c.criarProjeto(dadosIniciais(), { nome: 'Templo', prazo: emDias(40) }, agora)
dados = c.criarMissao(dados, dados.projetos[0].id, { nome: 'Contrato', prioridade: 0, prazo: emDias(30) }, agora)
dados = c.definirEtapas(dados, dados.projetos[0].missoes[0].id, [{ nome: 'Redação', peso: 100, prioridade: 0 }], agora)
writeFileSync(path.join(perfil, 'dados.json'), JSON.stringify(dados))
const disco = () => JSON.parse(readFileSync(path.join(perfil, 'dados.json'), 'utf8'))
const [projeto] = dados.projetos
const [missao] = projeto.missoes

const resultados = []
const medidas = {}
let app
let u

/** Registra, na própria página, cada travessia: instantes, rota, modo e o que sobrou dela. */
const SONDA = `(() => {
  if (window.__s) return
  const s = window.__s = { viagens: [], maximoSimultaneo: 0, contextos: [] }
  const original = HTMLCanvasElement.prototype.getContext
  window.__getContext = original
  HTMLCanvasElement.prototype.getContext = function (tipo, ...a) {
    const r = original.call(this, tipo, ...a)
    if (tipo === 'webgl2' && r && !s.contextos.includes(r)) s.contextos.push(r)
    return r
  }
  new MutationObserver((mudancas) => {
    const agora = performance.now()
    s.maximoSimultaneo = Math.max(s.maximoSimultaneo, document.querySelectorAll('.casas').length)
    for (const m of mudancas) {
      if (m.type === 'attributes') {
        const v = m.target.__viagem
        if (!v) continue
        if (m.attributeName === 'data-modo') v.modos.push([m.target.dataset.modo, agora])
        if (m.attributeName === 'data-progresso') v.inicio ??= agora
        continue
      }
      for (const n of m.addedNodes) if (n.classList?.contains('casas')) {
        n.__viagem = { origem: n.dataset.origem, destino: n.dataset.destino, pedido: agora, modos: [] }
        s.viagens.push(n.__viagem)
      }
      for (const n of m.removedNodes) if (n.__viagem) { n.__viagem.fim = agora }
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-modo', 'data-progresso'] })
})()`

const viagens = () => app.avaliar(`JSON.parse(JSON.stringify(window.__s.viagens))`)
const zerar = () => app.avaliar(`window.__s.viagens.length = 0; window.__s.maximoSimultaneo = 0`)
const telaAtual = () => app.avaliar(`document.querySelector('main.tela-interna')?.dataset.tela`)
const item3d = `document.querySelector('.casas[data-modo="3d"][data-progresso]')`
const clicarNav = (tela) => app.clicarEm(`nav button[data-tela="${tela}"]`)

/** Uma travessia completa, pelo clique na navegação. */
async function viajar(destino) {
  await clicarNav(destino)
  await app.chegar(destino, { limite: 5000 })
}
/** Começa uma travessia e devolve quando a cena 3D já está andando. */
async function partir(destino) {
  await clicarNav(destino)
  await app.esperar(item3d, { limite: 5000, motivo: `travessia para ${destino} não começou` })
}
const estadoVisual = () =>
  app.avaliar(`({ canvas: document.querySelectorAll('canvas').length, casas: document.querySelectorAll('.casas').length,
    inerte: !!document.querySelector('main.tela-interna')?.inert,
    controlesOcultos: document.querySelector('.janela-controles')?.hidden ?? null })`)
const resumo = (lista) => ({ minimo: Math.round(Math.min(...lista)), media: Math.round(lista.reduce((a, b) => a + b, 0) / lista.length), maximo: Math.round(Math.max(...lista)) })

async function memoria() {
  await app.enviar('HeapProfiler.collectGarbage')
  await app.enviar('Performance.enable')
  const metricas = Object.fromEntries((await app.enviar('Performance.getMetrics')).result.metrics.map((m) => [m.name, m.value]))
  const r = spawnSync('powershell', ['-NoProfile', '-Command', `$p = Get-CimInstance Win32_Process -Filter "Name='electron.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($env:SANTUARIO_PERFIL) }; ($p | Measure-Object WorkingSetSize -Sum).Sum; ($p | Measure-Object PrivatePageCount -Sum).Sum`], { encoding: 'utf8', env: { ...process.env, SANTUARIO_PERFIL: perfil } })
  const [conjunto, privada] = r.stdout.trim().split(/\s+/).map((v) => Math.round(Number(v) / 1048576))
  return { heapMB: +(metricas.JSHeapUsedSize / 1048576).toFixed(1), nos: metricas.Nodes, ouvintes: metricas.JSEventListeners, conjuntoDeTrabalhoMB: conjunto, memoriaPrivadaMB: privada }
}

async function abrir() {
  app = await iniciar({ perfil })
  await app.avaliar(`location.hash = '#teste-saida'`)
  await app.esperar(`document.querySelector('.tela-externa__entrada') && !document.querySelector('.tela-externa__entrada').disabled`, { motivo: 'portal pronto' })
  await app.clicarEm('.tela-externa__entrada')
  await app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'Visão Geral', limite: 30000 })
  await app.avaliar(SONDA)
  u = ui(app, path.join(tmpdir()))
  await sleep(2500) // o preparo dos sombreadores acontece nos primeiros instantes do interior
}

async function item(id, nome, fn) {
  if (so && !so.includes(id)) return
  const r = { id, nome, ok: false }
  try {
    if (!app || app.saiuCodigo !== undefined) await abrir()
    await app.esperar(`!document.querySelector('.casas')`, { limite: 15000, motivo: 'travessia anterior presa' })
    await zerar()
    app.eventos.length = 0
    r.detalhes = await fn()
    // Itens que fecham o aplicativo (N02) terminam sem ele.
    const problemas = (app?.eventos ?? []).filter((e) => /exceção|console\.error|log\.error/.test(e) && !r.errosEsperados)
    exigir(!problemas.length || r.errosEsperados, `erros no renderer: ${problemas.join(' | ')}`)
    r.ok = true
  } catch (e) {
    r.motivo = String(e.message ?? e)
    r.evidencias = await preservarFalha(`${id}-travessias`, e, app)
    // Cada item parte de um aplicativo são.
    await app?.encerrar().catch(() => {})
    app = undefined
  }
  resultados.push(r)
  console.log(`${r.ok ? 'OK   ' : 'FALHA'} ${id} ${nome}${r.ok ? '' : ` — ${r.motivo}`}`)
}

/** Circuito que percorre uma vez cada um dos 42 pares ordenados (grafo completo de 7 telas). */
function circuito() {
  const restantes = new Map(TELAS.map((t) => [t, TELAS.filter((o) => o !== t)]))
  const pilha = [TELAS[0]]
  const caminho = []
  while (pilha.length) {
    const atual = pilha.at(-1)
    if (restantes.get(atual).length) pilha.push(restantes.get(atual).shift())
    else caminho.push(pilha.pop())
  }
  return caminho.reverse()
}

/** Troca as funções de desenho por uma falha, só dentro de `fn`. */
async function comErrosEsperados(fn) {
  const antes = app.eventos.length
  const r = await fn()
  const vistos = app.eventos.slice(antes)
  app.eventos.length = antes
  return { ...r, errosDoRenderer: vistos.filter((e) => /console\.error/.test(e)).length }
}

compilar({ testeSaida: true })
try {
  await item('T01', 'as 42 combinações: 3D, duração, inércia, controles, foco e limpeza', async () => {
    const caminho = circuito()
    const pares = new Set(caminho.slice(1).map((d, i) => `${caminho[i]}>${d}`))
    exigir(caminho.length === 43 && pares.size === 42, `circuito incompleto (${pares.size})`)
    medidas.memoriaAntes = await memoria()
    for (const destino of caminho.slice(1)) {
      const origem = await telaAtual()
      await partir(destino)
      const durante = await estadoVisual()
      exigir(durante.casas === 1 && durante.canvas === 1 && durante.inerte && durante.controlesOcultos === true, `${origem}>${destino}: ${JSON.stringify(durante)}`)
      await app.chegar(destino, { limite: 5000 })
      const depois = await estadoVisual()
      exigir(depois.casas === 0 && depois.canvas === 0 && !depois.inerte && depois.controlesOcultos === false, `${origem}>${destino}, chegada: ${JSON.stringify(depois)}`)
      exigir((await app.avaliar('document.activeElement?.dataset.tela')) === destino, `${origem}>${destino}: foco fora do item da Casa`)
    }
    const v = await viagens()
    exigir(v.length === 42, `${v.length} travessias registradas`)
    exigir(v.every((x) => x.modos.length === 1 && x.modos[0][0] === '3d'), 'alguma travessia caiu na contingência')
    const duracoes = v.map((x) => x.fim - x.inicio)
    const preparos = v.map((x) => x.inicio - x.pedido)
    medidas.duracaoMs = resumo(duracoes)
    medidas.preparoMs = resumo(preparos)
    medidas.memoriaDepois = await memoria()
    exigir(duracoes.every((d) => d >= 4700 && d <= 5600), `duração fora de 5 s: ${JSON.stringify(medidas.duracaoMs)}`)
    exigir(preparos.every((d) => d < 2000), `preparo lento: ${JSON.stringify(medidas.preparoMs)}`)
    return { travessias: v.length, duracaoMs: medidas.duracaoMs, preparoMs: medidas.preparoMs }
  })

  await item('T02', 'cliques repetidos: uma travessia só, sem fila nem encadeamento', async () => {
    const origem = await telaAtual()
    const [a, b, d] = TELAS.filter((t) => t !== origem)
    await clicarNav(a)
    // Cliques do mouse sobre a camada e cliques programáticos (que ignoram `inert`).
    for (const t of [b, d, a, origem]) {
      await app.avaliar(`document.querySelector('nav button[data-tela="${t}"]')?.click()`)
      await app.enviar('Input.dispatchMouseEvent', { type: 'mousePressed', x: 100, y: 300, button: 'left', clickCount: 1 })
      await app.enviar('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 100, y: 300, button: 'left', clickCount: 1 })
      await sleep(400)
    }
    await app.chegar(a, { limite: 5000 })
    await sleep(1500)
    const v = await viagens()
    exigir(v.length === 1 && v[0].destino === a && (await telaAtual()) === a, `viagens: ${JSON.stringify(v.map((x) => x.destino))}`)
    exigir((await app.avaliar('window.__s.maximoSimultaneo')) === 1, 'houve travessias simultâneas')
  })

  await item('T03', 'tela já ativa, foco por setas e diálogo na mesma Casa não são trocas', async () => {
    if ((await telaAtual()) !== 'missoes') await viajar('missoes')
    await zerar()
    await clicarNav('missoes')
    await app.avaliar(`document.querySelector('nav button[data-tela="missoes"]').focus()`)
    for (const [tecla, codigo] of [['ArrowDown', 40], ['ArrowUp', 38], ['End', 35], ['Home', 36]]) await app.teclar(tecla, tecla, codigo)
    await u.botao('+ Nova Missão')
    await app.esperar(`document.querySelector('[role=dialog]')`, { limite: 3000, motivo: 'diálogo' })
    await app.teclar('Escape', 'Escape', 27)
    await u.semDialogo()
    await sleep(500)
    exigir((await viagens()).length === 0 && (await telaAtual()) === 'missoes', 'houve travessia sem troca de Casa')
  })

  await item('T04', 'teclado (Enter, Espaço), atalho da Visão Geral e setas durante a travessia', async () => {
    if ((await telaAtual()) !== 'projetos') await viajar('projetos')
    await zerar()
    await app.avaliar(`document.querySelector('nav button[data-tela="projetos"]').focus()`)
    await app.teclar('ArrowDown', 'ArrowDown', 40)
    await app.teclar('Enter', 'Enter', 13)
    await app.esperar(item3d, { limite: 5000, motivo: 'Enter não iniciou' })
    for (const [t, codigo] of [['ArrowDown', 40], ['Enter', 13], [' ', 32]]) await app.teclar(t, t === ' ' ? 'Space' : t, codigo)
    await app.chegar('agenda', { limite: 5000 })
    exigir(await app.avaliar(`document.activeElement?.dataset.tela === 'agenda' && document.activeElement.matches(':focus-visible')`), 'foco visível não chegou à Casa')
    await app.teclar('ArrowUp', 'ArrowUp', 38)
    await app.teclar(' ', 'Space', 32)
    await app.chegar('projetos', { limite: 5000 })
    await viajar('visao-geral')
    await app.clicarEm('button[aria-label="Abrir a Agenda"]')
    await app.esperar(item3d, { limite: 5000, motivo: 'o atalho não iniciou a travessia' })
    await app.chegar('agenda', { limite: 5000 })
    const v = (await viagens()).map((x) => `${x.origem}>${x.destino}`)
    exigir(JSON.stringify(v) === JSON.stringify(['projetos>agenda', 'agenda>projetos', 'projetos>visao-geral', 'visao-geral>agenda']), v.join(', '))
  })

  await item('T05', 'sessão de foco atravessa as Casas sem reiniciar nem duplicar registros', async () => {
    if ((await telaAtual()) !== 'sessoes') await viajar('sessoes')
    await u.preencher('[name=sessao-projeto]', projeto.id)
    await u.preencher('[name=sessao-missao]', missao.id)
    await u.preencher('[name=sessao-etapa]', missao.etapas[0].id)
    await u.botao('25 min')
    await u.botao('Iniciar Sessão')
    await app.esperar(`document.querySelector('[data-relogio]')`, { limite: 8000, motivo: 'relógio' })
    const segundos = async () => (await app.avaliar(`document.querySelector('[data-relogio]').textContent`)).replace('+', '').split(':').reduce((t, n) => t * 60 + Number(n), 0)
    const antes = { s: await segundos(), t: Date.now(), dados: disco() }
    for (const tela of ['visao-geral', 'missoes', 'historico', 'sessoes']) await viajar(tela)
    await sleep(1100)
    const corrido = antes.s - (await segundos())
    const real = (Date.now() - antes.t) / 1000
    const depois = disco()
    exigir(Math.abs(corrido - real) <= 2, `relógio andou ${corrido} s em ${real.toFixed(1)} s`)
    exigir(depois.sessoes.length === 1 && depois.sessoes[0].trechos.length === 1 && depois.sessoes[0].execucao === antes.dados.sessoes[0].execucao, 'sessão duplicada ou reiniciada')
    exigir(JSON.stringify(depois.projetos) === JSON.stringify(antes.dados.projetos), 'projetos alterados pela navegação')
    exigir(depois.sessoes[0].trechos[0].etapaId === missao.etapas[0].id, 'etapa da sessão mudou')
    return { corrido, real: +real.toFixed(1) }
  })

  await item('T06', 'redimensionar durante a travessia: o canvas acompanha a janela', async () => {
    try {
      await partir((await telaAtual()) === 'missoes' ? 'projetos' : 'missoes')
      const tamanhos = []
      for (const [width, height] of [[1000, 700], [1440, 860], [1280, 720]]) {
        await app.enviar('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
        await sleep(500)
        const t = await app.avaliar(`(() => { const c = document.querySelector('.casas__canvas'); return c && [c.width, c.height, innerWidth, innerHeight] })()`)
        exigir(t && t[0] === t[2] && t[1] === t[3], `canvas ${JSON.stringify(t)}`)
        tamanhos.push(t)
      }
      await app.esperar(`!document.querySelector('.casas')`, { limite: 8000, motivo: 'não chegou depois de redimensionar' })
      return { tamanhos }
    } finally {
      await app.enviar('Emulation.clearDeviceMetricsOverride')
    }
  })

  // A janela é comandada pelo Windows (sem teclado nem mouse) e pela ponte do próprio aplicativo.
  const nativoDaJanela = criarNativo()
  const janelaNativa = async () => (await nativoDaJanela.pedir({ c: 'estado', pid: app.pid })).estado

  await item('T07', 'maximizar, tela cheia e volta durante as travessias', async () => {
    const cabe = () => app.avaliar(`(() => { const c = document.querySelector('.casas__canvas'); return !c || (c.width === Math.round(innerWidth * Math.min(devicePixelRatio, 1.5)) && c.height === Math.round(innerHeight * Math.min(devicePixelRatio, 1.5))) })()`)
    const vistos = {}
    for (const [nome, ligar, desligar, campo] of [['maximizada', 'maximizar', 'restaurar', 'maximizada'], ['telaCheia', 'alternarTelaCheia', 'alternarTelaCheia', 'telaCheia']]) {
      const destino = (await telaAtual()) === 'agenda' ? 'missoes' : 'agenda'
      await partir(destino)
      await app.avaliar(`window.santuarioJanela.${ligar}()`)
      await sleep(1200)
      // Tela cheia não é um estado do Windows: quem responde é o processo principal, pela ponte.
      const estado = campo === 'maximizada' ? (await janelaNativa()).maximizada : (await app.avaliar('window.santuarioJanela.estado()')).telaCheia
      vistos[nome] = Boolean(estado) && (await cabe())
      await app.avaliar(`window.santuarioJanela.${desligar}()`)
      await app.chegar(destino, { limite: 5000 })
      exigir((await estadoVisual()).canvas === 0, 'canvas sobrou')
    }
    exigir(vistos.maximizada && vistos.telaCheia, JSON.stringify(vistos))
  })

  await item('T08', 'minimizar e restaurar durante a travessia: conclui e segue utilizável', async () => {
    const destino = (await telaAtual()) === 'historico' ? 'missoes' : 'historico'
    await partir(destino)
    await app.avaliar('window.santuarioJanela.minimizar()')
    await sleep(2500)
    const minimizada = (await janelaNativa()).minimizada
    await nativoDaJanela.pedir({ c: 'mostrar', pid: app.pid, cmd: 9 })
    await app.chegar(destino, { limite: 10000 })
    exigir(minimizada, 'a janela não minimizou')
    await zerar()
    await viajar('projetos')
    exigir((await viagens())[0].modos[0][0] === '3d', 'a travessia seguinte não foi 3D')
  })
  nativoDaJanela.encerrar()

  await item('T09', 'movimento reduzido: esmaecimento curto, sem 3D', async () => {
    await app.enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    try {
      await viajar((await telaAtual()) === 'agenda' ? 'missoes' : 'agenda')
      const [v] = await viagens()
      const ms = v.fim - v.pedido
      exigir(v.modos[0][0] === 'esmaecer' && ms < 1200, `${v.modos[0][0]} em ${ms} ms`)
      exigir((await estadoVisual()).canvas === 0, 'canvas criado')
      return { ms: Math.round(ms) }
    } finally {
      await app.enviar('Emulation.setEmulatedMedia', { features: [] })
    }
  })

  await item('T10', 'WebGL indisponível: contingência e chegada normal', () =>
    comErrosEsperados(async () => {
      await app.avaliar(`window.__atual = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : window.__atual.call(this, t, ...a) }`)
      try {
        await viajar((await telaAtual()) === 'agenda' ? 'missoes' : 'agenda')
        const [v] = await viagens()
        exigir(v.modos.at(-1)[0] === 'esmaecer', JSON.stringify(v.modos))
        exigir((await estadoVisual()).canvas === 0, 'canvas sobrou')
      } finally {
        await app.avaliar(`HTMLCanvasElement.prototype.getContext = window.__atual`)
      }
    }),
  )

  await item('T11', 'perda de contexto no meio: conclui por esmaecimento e a próxima volta ao 3D', () =>
    comErrosEsperados(async () => {
      const destino = (await telaAtual()) === 'projetos' ? 'missoes' : 'projetos'
      await partir(destino)
      await sleep(1500)
      await app.avaliar(`document.querySelector('.casas__canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()`)
      await app.chegar(destino, { limite: 3000 })
      const [v] = await viagens()
      exigir(v.modos.map((m) => m[0]).join() === '3d,esmaecer', JSON.stringify(v.modos))
      await zerar()
      await viajar('agenda')
      exigir((await viagens())[0].modos.map((m) => m[0]).join() === '3d', 'não recuperou o 3D')
    }),
  )

  await item('T12', 'falha ao montar o motor: contingência e recuperação na seguinte', () =>
    comErrosEsperados(async () => {
      await app.avaliar(`(() => { const o = WebGL2RenderingContext.prototype.createProgram; WebGL2RenderingContext.prototype.createProgram = function () { WebGL2RenderingContext.prototype.createProgram = o; throw new Error('falha injetada') } })()`)
      await viajar((await telaAtual()) === 'agenda' ? 'missoes' : 'agenda')
      exigir((await viagens())[0].modos.at(-1)[0] === 'esmaecer', 'sem contingência')
      await zerar()
      await viajar((await telaAtual()) === 'projetos' ? 'missoes' : 'projetos')
      exigir((await viagens())[0].modos[0][0] === '3d', 'não recuperou o 3D')
    }),
  )

  await item('T13', 'controles não aparecem com o cursor no canto durante a travessia', async () => {
    const destino = (await telaAtual()) === 'agenda' ? 'missoes' : 'agenda'
    await partir(destino)
    const largura = await app.avaliar('innerWidth')
    for (const y of [4, 10, 16]) await app.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: largura - 60, y })
    await sleep(300)
    const r = await app.avaliar(`(() => { const e = document.querySelector('.janela-controles'); return { oculto: e.hidden, revelados: e.dataset.revelados, visivel: e.getBoundingClientRect().width > 0 } })()`)
    exigir(r.oculto && r.revelados === 'false' && !r.visivel, JSON.stringify(r))
    await app.chegar(destino, { limite: 5000 })
    await app.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: largura - 61, y: 10 })
    await app.esperar(`document.querySelector('.janela-controles').dataset.revelados === 'true'`, { limite: 3000, motivo: 'não voltaram depois da chegada' })
    await app.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 300, y: 300 })
  })

  await item('T14', 'recursos gráficos liberados e memória estável depois das travessias', async () => {
    for (const tela of ['missoes', 'projetos', 'agenda', 'sessoes', 'historico', 'configuracoes', 'visao-geral']) if (tela !== (await telaAtual())) await viajar(tela)
    const inicio = await memoria()
    for (let i = 0; i < 3; i++) for (const tela of ['missoes', 'projetos', 'visao-geral']) await viajar(tela)
    const fim = await memoria()
    await sleep(1500)
    const contextos = await app.avaliar(`({ criados: window.__s.contextos.length, vivos: window.__s.contextos.filter((g) => !g.isContextLost()).length, noDocumento: window.__s.contextos.filter((g) => g.canvas.isConnected).length, sobras: window.__s.contextos.filter((g) => !g.isContextLost()).map((g) => [g.canvas.width, g.canvas.height, g.canvas.className, window.__s.contextos.indexOf(g)]) })`)
    medidas.memoriaRepeticao = { inicio, fim, contextos }
    exigir(contextos.criados > 0 && contextos.vivos === 0 && contextos.noDocumento === 0, JSON.stringify(contextos))
    exigir(fim.heapMB - inicio.heapMB < 8, `heap ${inicio.heapMB} → ${fim.heapMB} MB`)
    exigir(fim.nos - inicio.nos < 400 && fim.ouvintes - inicio.ouvintes < 20, `nós ${inicio.nos} → ${fim.nos}, ouvintes ${inicio.ouvintes} → ${fim.ouvintes}`)
    return medidas.memoriaRepeticao
  })

  await item('T15', 'portal: entrada 4,5 s; saída 4,5 s de cada Casa, sem corte; nova entrada', async () => {
    const casas = []
    const sair = () => app.avaliar(`window.dispatchEvent(new Event('santuario:solicitar-saida'))`)
    for (const tela of TELAS) {
      if ((await telaAtual()) !== tela) await viajar(tela)
      const t0 = await app.avaliar('performance.now()')
      await sair()
      await app.esperar(`document.querySelector('.travessia__canvas')`, { limite: 3000, motivo: `saída de ${tela} não começou` })
      const inicio = await app.avaliar(`({ casa: document.querySelector('main.tela-interna')?.dataset.tela, arte: document.querySelector('.travessia__interior').src, controlesOcultos: document.querySelector('.janela-controles').hidden })`)
      exigir(inicio.casa === tela, `a saída de ${tela} partiu de ${inicio.casa}`)
      exigir(inicio.arte.includes(tela === 'visao-geral' ? 'ambiente-interno' : 'fundo-telas-internas'), `arte de saída de ${tela}: ${inicio.arte}`)
      exigir(inicio.controlesOcultos, 'controles visíveis na saída')
      await app.esperar(`!document.querySelector('canvas') && !document.querySelector('main.tela-interna') && !document.querySelector('.tela-externa__entrada').disabled`, { limite: 15000, motivo: `saída de ${tela} não terminou` })
      const saida = (await app.avaliar('performance.now()')) - t0
      const t1 = await app.avaliar('performance.now()')
      await app.clicarEm('.tela-externa__entrada')
      await app.esperar(`document.querySelector('[data-geral]') && !document.querySelector('canvas')`, { limite: 15000, motivo: 'nova entrada' })
      const entrada = (await app.avaliar('performance.now()')) - t1
      exigir((await telaAtual()) === 'visao-geral', 'a nova entrada não abriu a Visão Geral')
      casas.push({ tela, saidaMs: Math.round(saida), entradaMs: Math.round(entrada) })
      await sleep(600)
    }
    medidas.portal = casas
    exigir(casas.every((x) => x.saidaMs >= 4300 && x.saidaMs <= 5600 && x.entradaMs >= 4300 && x.entradaMs <= 5600), JSON.stringify(casas))
    // Pedido de saída no meio de uma travessia entre Casas é ignorado.
    await partir('missoes')
    await sair()
    await app.chegar('missoes', { limite: 5000 })
    await sleep(800)
    exigir((await telaAtual()) === 'missoes' && !(await app.avaliar(`!!document.querySelector('.travessia')`)), 'a saída se sobrepôs à travessia')
    return { casas }
  })

  await item('T16', 'encerrar no meio da travessia: nenhum processo residual', async () => {
    await partir((await telaAtual()) === 'agenda' ? 'missoes' : 'agenda')
    await sleep(1500)
    const limpeza = await app.encerrar()
    app = undefined
    await abrir()
    exigir(limpeza.limpo, limpeza.detalhes.join('; '))
    exigir(disco().sessoes.length <= 1, 'registros duplicados após reabrir')
  })

  if (!semNativo && (!so || so.some((id) => id.startsWith('N')))) {
    const nativo = criarNativo()
    const TECLA = { F11: 0x7a, ESC: 0x1b, ALT: 0x12, F4: 0x73 }
    await nativo.aguardarOcioso()
    const focar = () => nativo.pedir({ c: 'focar', pid: app.pid })
    const tecla = (...teclas) => nativo.pedir({ c: 'tecla', pid: app.pid, teclas })
    const estado = () => app.avaliar('window.santuarioJanela.estado()')

    await item('N01', 'F11 entra e ESC sai da tela cheia durante a travessia (teclado real)', async () => {
      const destino = (await telaAtual()) === 'agenda' ? 'missoes' : 'agenda'
      await focar()
      await partir(destino)
      await tecla(TECLA.F11)
      await sleep(900)
      const cheia = (await estado()).telaCheia
      await tecla(TECLA.ESC)
      await sleep(900)
      const voltou = !(await estado()).telaCheia
      await app.chegar(destino, { limite: 5000 })
      exigir(cheia && voltou, `tela cheia: ${cheia}; voltou: ${voltou}`)
    })
    await item('N02', 'Alt+F4 fecha durante a travessia, sem processo residual (teclado real)', async () => {
      await focar()
      await partir((await telaAtual()) === 'agenda' ? 'missoes' : 'agenda')
      await tecla(TECLA.ALT, TECLA.F4)
      for (let i = 0; i < 100 && app.saiuCodigo === undefined; i++) await sleep(100)
      const codigo = app.saiuCodigo
      await app.encerrar()
      app = undefined
      await sleep(1000)
      exigir(codigo === 0, `código de saída ${codigo}`)
      exigir(!processosDoPerfil(perfil).length, 'processo residual')
    })
    nativo.encerrar()
  }
} finally {
  if (app) {
    const limpeza = await app.encerrar()
    if (!limpeza.limpo) resultados.push({ id: 'fim', nome: 'encerramento', ok: false, motivo: limpeza.detalhes.join('; ') })
  }
  rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
  console.log('Restaurando o build normal...')
  compilar()
  gravarRelatorio('travessias', resultados)
  console.log(`${resultados.filter((r) => r.ok).length}/${resultados.length} itens aprovados`)
  console.log(JSON.stringify(medidas))
  process.exitCode = resultados.every((r) => r.ok) ? 0 : 1
}
