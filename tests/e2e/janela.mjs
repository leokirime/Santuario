// Tela Infinita (J1–J22) no aplicativo real. Mouse, teclado, maximizar, mover e redimensionar são
// ações do Windows sobre a janela (nativo.ps1); o estado é lido do Windows e da página. Cada item é
// registrado à parte e nada é repetido. NÃO use o computador durante a execução.
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import * as c from '../../src/dominio/comandos.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'
import { RAIZ, compilar, gravarRelatorio, iniciar, preservarFalha, processosDoPerfil, sleep } from './lib.mjs'
import { criarNativo } from './nativo.mjs'
import { emDias, exigir, ui } from './ui.mjs'

const TECLA = { F11: 0x7a, ESC: 0x1b, ALT: 0x12, F4: 0x73, TAB: 0x09, SHIFT: 0x10, ENTER: 0x0d }
const TELAS = ['visao-geral', 'missoes', 'projetos', 'agenda', 'sessoes', 'historico', 'configuracoes']

const perfil = mkdtempSync(path.join(tmpdir(), 'santuario-e2e-janela-'))
const agora = new Date()
let dados = c.criarProjeto(dadosIniciais(), { nome: 'Templo', prazo: emDias(40) }, agora)
dados = c.criarMissao(dados, dados.projetos[0].id, { nome: 'Contrato', prioridade: 0, prazo: emDias(30) }, agora)
dados = c.definirEtapas(dados, dados.projetos[0].missoes[0].id, [{ nome: 'Redação', peso: 100, prioridade: 0 }], agora)
writeFileSync(path.join(perfil, 'dados.json'), JSON.stringify(dados))
const disco = () => JSON.parse(readFileSync(path.join(perfil, 'dados.json'), 'utf8'))

const nativo = criarNativo()
const resultados = []
let app
let u

const estado = async () => (await nativo.pedir({ c: 'estado', pid: app.pid })).estado
/** Espera um estado da janela no Windows. */
async function esperarJanela(condicao, motivo, limite = 6000) {
  const ini = Date.now()
  let e
  while (Date.now() - ini < limite) {
    e = await estado()
    if (condicao(e)) return e
    await sleep(100)
  }
  throw new Error(`${motivo}: ${JSON.stringify(e)}`)
}
/** Converte um ponto da página (px CSS) em ponto da tela (px físicos). */
async function ponto(x, y) {
  const e = await estado()
  const razao = e.cliente.largura / (await app.avaliar('innerWidth'))
  return { x: Math.round(e.cliente.x + x * razao), y: Math.round(e.cliente.y + y * razao) }
}
const moverPara = async (x, y) => nativo.pedir({ c: 'mover', pid: app.pid, ...(await ponto(x, y)) })
const tecla = (...teclas) => nativo.pedir({ c: 'tecla', pid: app.pid, teclas })
const focar = async () => {
  const r = await nativo.pedir({ c: 'focar', pid: app.pid })
  exigir(r.emFoco, 'não foi possível trazer a janela de teste para o primeiro plano')
}
const rotulos = () => app.avaliar(`[...document.querySelectorAll('.janela-controles button')].map((b) => b.getAttribute('aria-label'))`)
const controles = () =>
  app.avaliar(`(() => { const e = document.querySelector('.janela-controles'); if (!e) return null; const s = getComputedStyle(e); return { exibido: s.display !== 'none', opacidade: Number(s.opacity), recebeMouse: s.pointerEvents !== 'none', revelados: e.dataset.revelados === 'true' } })()`)
const centro = (seletor) =>
  app.avaliar(`(() => { const r = document.querySelector(${JSON.stringify(seletor)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
const revelar = async () => {
  await moverPara(300, 300)
  await sleep(400)
  await moverPara((await app.avaliar('innerWidth')) - 60, 10)
  await app.esperar(`document.querySelector('.janela-controles').dataset.revelados === 'true'`, { limite: 3000, motivo: 'controles não revelados' })
  await sleep(250)
}
async function clicarNativo(seletor) {
  const alvo = await centro(seletor)
  await nativo.pedir({ c: 'clicar', pid: app.pid, espera: 120, ...(await ponto(alvo.x, alvo.y)) })
}
const botaoDaJanela = async (rotulo) => {
  await revelar()
  await clicarNativo(`.janela-controles button[aria-label="${rotulo}"]`)
}
const geometria = () =>
  app.avaliar(`JSON.stringify([...document.querySelectorAll('.tela-externa__cenario, .tela-externa__entrada, .palco, .painel, .barra, .cabecalho')].map((e) => { const r = e.getBoundingClientRect(); return [e.className, r.x, r.y, r.width, r.height] }))`)
/** Ouvintes de um evento na janela da página (só o DevTools os enumera). */
const ouvintesDe = async (evento) =>
  (await app.enviar('Runtime.evaluate', { expression: `getEventListeners(window).${evento}?.length ?? 0`, includeCommandLineAPI: true, returnByValue: true })).result.result.value

/** Interativos visíveis que os controles cobririam, ou que a faixa de arraste engoliria. */
const interferencias = () =>
  app.avaliar(`(() => {
    const controles = document.querySelector('.janela-controles').getBoundingClientRect()
    const faixa = document.querySelector('.janela-arraste')?.getBoundingClientRect()
    const cruza = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
    const problemas = []
    for (const e of document.querySelectorAll('button, a, input, select, textarea, summary, [role=button]')) {
      if (e.closest('.janela-controles')) continue
      const r = e.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const nome = e.getAttribute('aria-label') || e.innerText || e.name
      if (cruza(r, controles)) problemas.push('sob os controles: ' + nome)
      if (faixa && cruza(r, faixa) && getComputedStyle(e).getPropertyValue('app-region') !== 'no-drag') problemas.push('arrastável: ' + nome)
    }
    return problemas
  })()`)

/** Diário de mouse e foco na página, anexado a cada falha. */
const diario = () =>
  app.avaliar(`(() => { window.__diario = []; const anotar = (...x) => window.__diario.push([Math.round(performance.now()), ...x]);
    addEventListener('mousemove', (e) => anotar('move', e.clientX, e.clientY))
    document.documentElement.addEventListener('mouseleave', (e) => anotar('saiu', e.clientX, e.clientY))
    for (const t of ['blur', 'focus', 'resize']) addEventListener(t, () => anotar(t))
    // Só se foi Tab ou outra tecla: nada do que for digitado fica no relatório.
    for (const t of ['keydown', 'mousedown']) addEventListener(t, (e) => anotar(t, e.key === undefined ? 'botão' : e.key === 'Tab' ? 'Tab' : 'outra'), true) })()`)

async function abrir({ entrar = true } = {}) {
  app = await iniciar({ perfil })
  u = ui(app, path.join(RAIZ, '.test-results', 'tela-infinita'))
  await app.esperar(`document.querySelector('.tela-externa__entrada') && !document.querySelector('.tela-externa__entrada').disabled`, { motivo: 'portal pronto' })
  await sleep(300)
  await diario()
  await focar()
  if (entrar) await chegarAoInterior()
}
async function chegarAoInterior() {
  await app.clicarEm('.tela-externa__entrada')
  await app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'Visão Geral', limite: 30000 })
}
async function esperarSaida(motivo) {
  for (let i = 0; i < 200 && app.saiuCodigo === undefined; i++) await sleep(50)
  exigir(app.saiuCodigo !== undefined, `${motivo}: o processo não encerrou em 10 s`)
}

/** Garante uma sessão em andamento, iniciada pela tela Sessões. */
async function iniciarSessao(duracao) {
  await u.ir('sessoes')
  if (disco().sessoes.some((s) => s.situacao === 'ativa')) return
  const [projeto] = disco().projetos
  await u.preencher('[name=sessao-projeto]', projeto.id)
  await u.preencher('[name=sessao-missao]', projeto.missoes[0].id)
  await u.preencher('[name=sessao-etapa]', projeto.missoes[0].etapas[0].id)
  await u.botao(duracao)
  await u.botao('Iniciar Sessão')
  await app.esperar(`document.querySelector('[data-relogio]')`, { motivo: 'relógio', limite: 8000 })
}

/** Um item da lista J. A falha guarda o estado da página e da janela no instante. */
async function item(id, nome, fn) {
  const r = { nome: `${id} ${nome}`, ok: false, instante: new Date().toISOString() }
  try {
    r.detalhes = await fn()
    r.ok = true
  } catch (e) {
    r.motivo = String(e.message ?? e)
    try {
      if (app && app.saiuCodigo === undefined) {
        r.janela = await estado()
        r.pagina = await app.instantaneo()
        r.diario = await app.avaliar('window.__diario?.slice(-14)')
        // Traz de volta a um estado neutro para o item seguinte não herdar a falha.
        if (r.janela.minimizada) await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 9 })
      }
      r.evidencias = await preservarFalha(id, e, app)
    } catch {}
  }
  resultados.push(r)
  console.log(`${r.ok ? 'OK   ' : 'FALHA'} ${r.nome}${r.ok ? '' : ` — ${r.motivo.slice(0, 400)}`}`)
}

await nativo.aguardarOcioso()
const cursor = await nativo.pedir({ c: 'cursor' })
compilar()
let inicial
try {
  // ---------- Portal externo ----------
  await abrir({ entrar: false })
  inicial = await estado()

  await item('J1', 'inicia em janela, sem moldura nem barra de título', async () => {
    const e = await estado()
    exigir(!e.maximizada && !e.minimizada && e.janela.largura < e.areaDeTrabalho.largura, `não iniciou em modo janela: ${JSON.stringify(e)}`)
    const topo = e.cliente.y - e.quadro.y
    exigir(topo >= 0 && topo <= 2 && Math.abs(e.cliente.x - e.quadro.x) <= 2 && Math.abs(e.cliente.largura - e.quadro.largura) <= 2, `há moldura: topo ${topo}px ${JSON.stringify(e)}`)
    return { topoEmPx: topo, janela: e.janela, cliente: e.cliente }
  })
  await item('J2', 'sem barra superior permanente; Alt não revela menu', async () => {
    const antes = await estado()
    await tecla(TECLA.ALT)
    await sleep(500)
    const depois = await estado()
    exigir(depois.cliente.altura === antes.cliente.altura && depois.cliente.y === antes.cliente.y, 'o Alt alterou a área da página')
    await tecla(TECLA.ALT)
    // "Em repouso" pressupõe o cursor longe do canto: a janela pode abrir sob o cursor de quem testa.
    await focar()
    await moverPara(300, 300)
    await sleep(600)
    const k = await controles()
    exigir(k.exibido && k.opacidade === 0 && !k.recebeMouse, `controles visíveis em repouso: ${JSON.stringify(k)}`)
    const topo = await app.avaliar(`document.querySelector('.tela-externa').getBoundingClientRect().top`)
    exigir(topo === 0, `o conteúdo começa em ${topo}px`)
  })
  let antesDeRevelar
  await item('J3', 'o cursor no canto superior direito revela os controles', async () => {
    antesDeRevelar = await geometria()
    await revelar()
    const k = await controles()
    exigir(k.opacidade === 1 && k.recebeMouse, `não visíveis: ${JSON.stringify(k)}`)
  })
  await item('J4b', 'clique de mouse num controle seguido de uma tecla não prende os controles na tela', async () => {
    await focar()
    await botaoDaJanela('Maximizar')
    await app.esperar(`document.querySelector('[aria-label="Restaurar"]')`, { limite: 4000, motivo: 'não maximizou' })
    await botaoDaJanela('Restaurar')
    await app.esperar(`document.querySelector('[aria-label="Maximizar"]')`, { limite: 4000, motivo: 'não restaurou' })
    await focar()
    await moverPara(300, 300)
    await sleep(500)
    await tecla(0x41) // letra A
    await sleep(500)
    const k = await controles()
    exigir(k.opacidade === 0 && !k.recebeMouse, `presos depois da tecla: ${JSON.stringify(k)}`)
  })
  await item('J20', 'revelar não desloca o layout (portal)', async () => {
    exigir((await geometria()) === antesDeRevelar, 'o portal mudou de posição ou tamanho')
  })
  await item('J4', 'afastar o cursor oculta, sem piscar na borda', async () => {
    const largura = await app.avaliar('innerWidth')
    await focar()
    await revelar()
    await moverPara(largura - 175, 34)
    await sleep(500)
    exigir((await controles()).revelados, 'sumiram dentro da folga')
    await moverPara(300, 300)
    await sleep(600)
    const k = await controles()
    exigir(!k.revelados && k.opacidade === 0, `continuam visíveis: ${JSON.stringify(k)}`)
    await moverPara(largura - 175, 34)
    await sleep(400)
    exigir(!(await controles()).revelados, 'a folga sozinha não deve revelar')
  })
  await item('J12', 'a faixa superior move a janela; o resto do conteúdo não', async () => {
    const antes = await estado()
    const de = await ponto(300, 12)
    await nativo.pedir({ c: 'arrastar', pid: app.pid, ...de, ateX: de.x + 70, ateY: de.y + 40 })
    await sleep(500)
    const depois = await estado()
    const dx = depois.janela.x - antes.janela.x
    const dy = depois.janela.y - antes.janela.y
    exigir(Math.abs(dx - 70) <= 8 && Math.abs(dy - 40) <= 8, `moveu (${dx}, ${dy}), esperado (70, 40)`)
    const meio = await ponto(300, 300)
    await nativo.pedir({ c: 'arrastar', pid: app.pid, ...meio, ateX: meio.x - 60, ateY: meio.y - 30 })
    await sleep(400)
    const fim = await estado()
    exigir(fim.janela.x === depois.janela.x && fim.janela.y === depois.janela.y, 'arrastar o conteúdo moveu a janela')
    return { dx, dy }
  })
  await item('J13', 'redimensiona pelas bordas e pelo canto', async () => {
    // Longe do rodapé e dos cantos da tela, onde a barra de tarefas e as notificações aparecem.
    await nativo.pedir({ c: 'posicionar', pid: app.pid, x: 60, y: 40, largura: 1100, altura: 680 })
    await sleep(500)
    const medidas = {}
    for (const [nome, partida, delta] of [
      ['direita', (e) => ({ x: e.quadro.x + e.quadro.largura + 2, y: e.quadro.y + 300 }), { x: -90, y: 0 }],
      ['canto inferior direito', (e) => ({ x: e.quadro.x + e.quadro.largura + 2, y: e.quadro.y + e.quadro.altura + 2 }), { x: -40, y: -50 }],
      ['inferior', (e) => ({ x: e.quadro.x + 400, y: e.quadro.y + e.quadro.altura + 2 }), { x: 0, y: 30 }],
      ['superior', (e) => ({ x: e.quadro.x + 400, y: e.quadro.y + 1 }), { x: 0, y: -25 }],
    ]) {
      const antes = await estado()
      const de = partida(antes)
      await nativo.pedir({ c: 'arrastar', pid: app.pid, ...de, ateX: de.x + delta.x, ateY: de.y + delta.y })
      await sleep(500)
      const depois = await estado()
      medidas[nome] = { largura: depois.janela.largura - antes.janela.largura, altura: depois.janela.altura - antes.janela.altura }
      const esperado = nome === 'superior' ? { largura: 0, altura: -delta.y } : { largura: delta.x, altura: delta.y }
      exigir(Math.abs(medidas[nome].largura - esperado.largura) <= 12 && Math.abs(medidas[nome].altura - esperado.altura) <= 12, `borda ${nome}: ${JSON.stringify(medidas[nome])}`)
    }
    return medidas
  })
  await nativo.pedir({ c: 'posicionar', pid: app.pid, ...inicial.janela })
  await sleep(500)

  await item('J6', 'maximiza e restaura pelo botão, respeitando a área de trabalho', async () => {
    const antes = await estado()
    await botaoDaJanela('Maximizar')
    const max = await esperarJanela((e) => e.maximizada, 'não maximizou')
    await sleep(500)
    exigir((await rotulos())[1] === 'Restaurar', 'o botão não passou a "Restaurar"')
    exigir(!(await controles()).revelados, 'continuaram visíveis depois de a janela mudar sob o cursor')
    const a = max.areaDeTrabalho
    exigir(max.cliente.y >= a.y && max.cliente.y + max.cliente.altura <= a.y + a.altura, `invade fora da área de trabalho: ${JSON.stringify(max)}`)
    await botaoDaJanela('Restaurar')
    const volta = await esperarJanela((e) => !e.maximizada, 'não restaurou')
    exigir(JSON.stringify(volta.janela) === JSON.stringify(antes.janela), `tamanho diferente após restaurar: ${JSON.stringify(volta.janela)}`)
    return { maximizada: max.cliente, areaDeTrabalho: a }
  })
  await item('J7', 'acompanha maximizar e restaurar feitos pelo Windows', async () => {
    await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 3 })
    await app.esperar(`document.querySelector('.janela-controles button:nth-child(2)').getAttribute('aria-label') === 'Restaurar'`, { limite: 4000, motivo: 'a página não soube que maximizou' })
    await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 9 })
    await app.esperar(`document.querySelector('.janela-controles button:nth-child(2)').getAttribute('aria-label') === 'Maximizar'`, { limite: 4000, motivo: 'a página não soube que restaurou' })
  })
  await item('J5', 'minimiza pelo botão e restaura', async () => {
    await botaoDaJanela('Minimizar')
    await esperarJanela((e) => e.minimizada, 'não minimizou')
    await sleep(800)
    await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 9 })
    await esperarJanela((e) => !e.minimizada, 'não voltou')
    await app.esperar(`document.visibilityState === 'visible'`, { limite: 4000, motivo: 'documento continuou oculto' })
    await focar()
  })
  await item('J8', 'F11 alterna a tela cheia uma vez por toque e devolve o estado anterior', async () => {
    const antes = await estado()
    await tecla(TECLA.F11)
    await app.esperar(`!document.querySelector('.janela-arraste')`, { limite: 5000, motivo: 'não entrou em tela cheia' })
    await sleep(600)
    const cheia = await estado()
    exigir(cheia.cliente.largura >= cheia.areaDeTrabalho.largura && cheia.cliente.altura >= cheia.areaDeTrabalho.altura , `não ocupou a tela: ${JSON.stringify(cheia)}`)
    exigir((await rotulos())[1] === 'Restaurar', 'rótulo em tela cheia')
    await tecla(TECLA.F11)
    await app.esperar(`document.querySelector('.janela-arraste')`, { limite: 5000, motivo: 'não saiu da tela cheia' })
    await sleep(600)
    exigir(JSON.stringify((await estado()).janela) === JSON.stringify(antes.janela), 'não voltou ao tamanho anterior')
    // Tecla segurada: um só efeito.
    await nativo.pedir({ c: 'tecla', pid: app.pid, teclas: [TECLA.F11], repeticoes: 4 })
    await sleep(1200)
    exigir((await app.avaliar(`!document.querySelector('.janela-arraste')`)) === true, 'segurar F11 alternou mais de uma vez')
    await tecla(TECLA.F11)
    await app.esperar(`document.querySelector('.janela-arraste')`, { limite: 5000, motivo: 'não saiu da tela cheia' })
    // Maximizada continua maximizada depois da tela cheia.
    await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 3 })
    await esperarJanela((e) => e.maximizada, 'não maximizou')
    await sleep(500)
    await tecla(TECLA.F11)
    await app.esperar(`!document.querySelector('.janela-arraste')`, { limite: 5000, motivo: 'não entrou em tela cheia' })
    await sleep(600)
    await tecla(TECLA.F11)
    await app.esperar(`document.querySelector('.janela-arraste')`, { limite: 5000, motivo: 'não saiu da tela cheia' })
    await sleep(800)
    const volta = await estado()
    exigir(volta.maximizada, `saiu da tela cheia sem voltar a maximizada: ${JSON.stringify(volta)}`)
    exigir((await rotulos())[1] === 'Restaurar', 'rótulo após voltar a maximizada')
    await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 9 })
    await esperarJanela((e) => !e.maximizada, 'não restaurou')
  })
  await item('J21', 'teclado: foco revela, nomes acessíveis e Enter age', async () => {
    await moverPara(300, 300)
    await sleep(500)
    exigir(JSON.stringify(await rotulos()) === '["Minimizar","Maximizar","Fechar"]', `nomes: ${await rotulos()}`)
    exigir((await app.avaliar(`document.querySelector('.janela-controles').getAttribute('aria-label')`)) === 'Controles da janela', 'grupo sem nome')
    // A partir do botão do portal: Tab vai a Minimizar e outro a Maximizar.
    await app.avaliar(`document.querySelector('.tela-externa__entrada').focus()`)
    await tecla(TECLA.TAB)
    await tecla(TECLA.TAB)
    await sleep(300)
    const foco = await app.avaliar(`document.activeElement.getAttribute('aria-label')`)
    exigir(foco === 'Maximizar', `foco em ${foco}`)
    exigir((await controles()).opacidade === 1, 'o foco de teclado não os mostrou')
    await tecla(TECLA.ENTER)
    await esperarJanela((e) => e.maximizada, 'Enter não maximizou')
    await sleep(600)
    await tecla(TECLA.ENTER)
    await esperarJanela((e) => !e.maximizada, 'Enter não restaurou')
    await app.avaliar('document.activeElement.blur()')
  })

  // ---------- Travessia e ambiente interno ----------
  await item('J15', 'entrada: controles ocultos, canto inativo e tela cheia disponível', async () => {
    await app.clicarEm('.tela-externa__entrada')
    await app.esperar(`document.querySelector('canvas')`, { limite: 4000, motivo: 'a travessia não começou' })
    await moverPara((await app.avaliar('innerWidth')) - 60, 10)
    await sleep(500)
    const k = await controles()
    exigir(!k.exibido && !k.revelados, `controles durante a travessia: ${JSON.stringify(k)}`)
    await tecla(TECLA.F11)
    await app.esperar(`!document.querySelector('.janela-arraste')`, { limite: 4000, motivo: 'F11 na travessia' })
    await sleep(300)
    await tecla(TECLA.ESC)
    await app.esperar(`document.querySelector('.janela-arraste')`, { limite: 4000, motivo: 'ESC na travessia' })
    await app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'Visão Geral', limite: 30000 })
    exigir((await controles()).exibido, 'não voltaram depois da travessia')
  })
  if (!(await app.avaliar(`!!document.querySelector('[data-geral]')`))) await chegarAoInterior()

  await item('J14', 'sete telas: nada coberto pelos controles nem engolido pelo arraste; cliques reais', async () => {
    const problemas = []
    for (const tela of TELAS) {
      await moverPara(300, 300)
      await clicarNativo(`button[data-tela="${tela}"]`)
      await app.esperar(`document.querySelector('main[data-tela="${tela}"]')`, { limite: 5000, motivo: `clique real em ${tela}` })
      await sleep(300)
      problemas.push(...(await interferencias()).map((p) => `${tela} ${p}`))
    }
    exigir(!problemas.length, problemas.join(' | '))
  })
  await item('J20b', 'revelar não desloca o layout nas sete telas', async () => {
    for (const tela of TELAS) {
      await u.ir(tela)
      await moverPara(300, 300)
      await sleep(400)
      const antes = await geometria()
      await revelar()
      exigir((await geometria()) === antes, `${tela}: layout mudou`)
    }
  })
  await item('J14b', '16:9 pequena (renderer, tamanho emulado): o cursor sobre um botão do cabeçalho não revela os controles', async () => {
    await app.enviar('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false })
    try {
      await sleep(600)
      await u.ir('sessoes')
      await sleep(400)
      const passar = async (x, y) => {
        await app.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
        await sleep(350)
        return app.avaliar(`document.querySelector('.janela-controles').dataset.revelados`)
      }
      // Topo do sino que ficaria sob os controles.
      const p = await app.avaliar(`(() => {
        const r = document.querySelector('[aria-label^="Notificações"]').getBoundingClientRect()
        const k = document.querySelector('.janela-controles').getBoundingClientRect()
        return { x: (Math.max(r.left, k.left) + Math.min(r.right, k.right)) / 2, y: (Math.max(r.top, k.top) + Math.min(r.bottom, k.bottom)) / 2, cruza: Math.min(r.bottom, k.bottom) > Math.max(r.top, k.top) }
      })()`)
      exigir(p.cruza, `não há sobreposição para testar: ${JSON.stringify(p)}`)
      await passar(300, 300)
      exigir((await passar(p.x, p.y)) === 'false', 'os controles surgiram sobre o botão da tela')
      exigir(await app.avaliar(`!!document.elementFromPoint(${p.x}, ${p.y}).closest('[aria-label^="Notificações"]')`), 'o ponto não é mais do botão')
      exigir((await passar(1275, 5)) === 'true', 'o canto livre deixou de revelar')
      await passar(300, 300)
      return { sobreposicao: p }
    } finally {
      await app.enviar('Emulation.clearDeviceMetricsOverride')
      await sleep(600)
    }
  })
  await item('J9', 'ESC sai da tela cheia; fora dela continua fechando diálogos', async () => {
    await u.ir('missoes')
    await u.botao('+ Nova Missão')
    await tecla(TECLA.F11)
    await app.esperar(`!document.querySelector('.janela-arraste')`, { limite: 5000, motivo: 'não entrou em tela cheia' })
    await sleep(600)
    await tecla(TECLA.ESC)
    await app.esperar(`document.querySelector('.janela-arraste')`, { limite: 5000, motivo: 'ESC não saiu da tela cheia' })
    exigir(await app.avaliar(`!!document.querySelector('[role=dialog]')`), 'o ESC que saiu da tela cheia também fechou o diálogo')
    await sleep(600)
    await tecla(TECLA.ESC)
    await u.semDialogo()
  })
  await item('J22', 'um só ouvinte por evento e um só aviso por mudança', async () => {
    exigir((await ouvintesDe('mousemove')) === 2, `ouvintes de mousemove: ${await ouvintesDe('mousemove')}`)
    await app.avaliar(`(() => { window.__avisos = []; window.__parar = window.santuarioJanela.aoMudar((e) => window.__avisos.push(e)) })()`)
    await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 3 })
    await esperarJanela((e) => e.maximizada, 'não maximizou')
    await sleep(800)
    const avisos = await app.avaliar('window.__avisos')
    exigir(avisos.length === 1 && avisos[0].maximizada, `avisos: ${JSON.stringify(avisos)}`)
    await app.avaliar('window.__parar()')
    await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd: 9 })
    await esperarJanela((e) => !e.maximizada, 'não restaurou')
    await sleep(500)
    exigir((await app.avaliar('window.__avisos.length')) === 1, 'o cancelamento não removeu a assinatura')
  })
  await item('J16', 'o cronômetro segue por todas as mudanças da janela', async () => {
    await iniciarSessao('25 min')
    const resta = () => app.avaliar(`document.querySelector('[data-relogio]').textContent.split(':').reduce((t, n) => t * 60 + Number(n), 0)`)
    const [r0, t0] = [await resta(), Date.now()]
    const inicioDaSessao = JSON.stringify(disco().sessoes)
    for (const cmd of [6, 9, 3, 9]) {
      await nativo.pedir({ c: 'mostrar', pid: app.pid, cmd })
      await sleep(900)
    }
    await focar()
    await tecla(TECLA.F11)
    await sleep(1500)
    await tecla(TECLA.ESC)
    await sleep(1000)
    await nativo.pedir({ c: 'posicionar', pid: app.pid, ...inicial.janela, x: inicial.janela.x + 40, largura: inicial.janela.largura - 80 })
    await revelar()
    await moverPara(300, 300)
    await sleep(1200)
    const corrido = r0 - (await resta())
    const real = (Date.now() - t0) / 1000
    exigir(Math.abs(corrido - real) <= 1.6, `relógio andou ${corrido} s em ${real.toFixed(1)} s`)
    exigir(JSON.stringify(disco().sessoes) === inicioDaSessao, 'as mudanças da janela alteraram os registros')
    await nativo.pedir({ c: 'posicionar', pid: app.pid, ...inicial.janela })
    return { segundosDoRelogio: corrido, segundosReais: Number(real.toFixed(1)) }
  })
  await item('J10', 'o X fecha pelo fluxo normal e salva a sessão', async () => {
    await focar()
    await iniciarSessao('25 min')
    await sleep(1500)
    const antes = disco().sessoes.length
    await botaoDaJanela('Fechar')
    await esperarSaida('X')
    const { sessoes } = disco()
    const ultima = sessoes.at(-1)
    exigir(sessoes.length === antes && ultima.situacao === 'encerrada' && ultima.trechos.length === 1 && ultima.realizadaMs > 0, `sessão: ${JSON.stringify(sessoes)}`)
    return { realizadaMs: ultima.realizadaMs }
  })
  await item('J18', 'sem processos residuais depois de fechar pelo X', async () => {
    await sleep(1500)
    const restos = processosDoPerfil(perfil)
    exigir(!restos.length, `restaram: ${restos}`)
  })
  await app.encerrar()

  await item('J17', 'reabrir depois de fechar não oferece restauração nem duplica', async () => {
    const antes = disco().sessoes.length
    await abrir()
    await sleep(1200)
    exigir(!(await app.avaliar(`document.body.innerText`)).includes('encerrado inesperadamente'), 'falsa recuperação')
    exigir(disco().sessoes.length === antes, 'sessão duplicada')
  })
  await item('J11', 'Alt+F4 fecha pelo fluxo normal, com sessão ativa e em tela cheia', async () => {
    const antes = disco().sessoes.length
    await iniciarSessao('50 min')
    await sleep(1500)
    await tecla(TECLA.F11)
    await app.esperar(`!document.querySelector('.janela-arraste')`, { limite: 5000, motivo: 'tela cheia' })
    await sleep(600)
    await tecla(TECLA.ALT, TECLA.F4)
    await esperarSaida('Alt+F4')
    const { sessoes } = disco()
    exigir(sessoes.length === antes + 1 && sessoes.at(-1).situacao === 'encerrada' && sessoes.at(-1).trechos.length === 1, `sessão: ${JSON.stringify(sessoes.at(-1))}`)
    await sleep(1500)
    exigir(!processosDoPerfil(perfil).length, 'processos residuais')
  })
  await item('J19', 'recursos gráficos íntegros e sem deformação', async () => {
    for (const [arquivo, hash] of [
      ['assets/referencias/ambiente-interno.png', 'f5dfae084426447f8e54947fafd872e42b8c218d6377e555300200a3735c6ace'],
      ['assets/referencias/portal-externo.png', '91177ebe24a931f0b363e6d8d39ad0cce2b2f6c8fbc915cb30d3e2497eaee1f4'],
      ['assets/referencias/transicao-portal-referencia.mp4', 'cb8228eb7646735ed01fc011ffae55d7b12c75689d123889bd3e6a3aa08f7bb7'],
      ['assets/interno/fundo-telas-internas.webp', 'ac68279c7b932682f74c70b4b2965a14258fbe54042a5e5dcddf05e9603cad18'],
    ]) exigir(createHash('sha256').update(readFileSync(path.join(RAIZ, arquivo))).digest('hex') === hash, `hash alterado: ${arquivo}`)
    await app.encerrar()
    await abrir({ entrar: false })
    const img = await app.avaliar(`(() => { const i = document.querySelector('.tela-externa__cenario'); const r = i.getBoundingClientRect(); return { natural: [i.naturalWidth, i.naturalHeight], ajuste: getComputedStyle(i).objectFit, caixa: [r.width, r.height], janela: [innerWidth, innerHeight] } })()`)
    exigir(img.ajuste === 'contain' && img.caixa[0] === img.janela[0] && img.caixa[1] === img.janela[1], `cenário: ${JSON.stringify(img)}`)
    return img
  })
  await app.encerrar()

  // ---------- Saída (gatilho de teste: build local, desfeito ao final) ----------
  await item('J15b', 'saída e nova entrada: controles ocultos na travessia e de volta depois', async () => {
    compilar({ testeSaida: true })
    await abrir({ entrar: false })
    await app.avaliar(`location.hash = '#teste-saida'`)
    await chegarAoInterior()
    await app.avaliar(`window.dispatchEvent(new Event('santuario:solicitar-saida'))`)
    await app.esperar(`document.querySelector('canvas')`, { limite: 4000, motivo: 'a saída não começou' })
    await focar()
    await moverPara((await app.avaliar('innerWidth')) - 60, 10)
    await sleep(500)
    exigir(!(await controles()).exibido, 'controles visíveis na saída')
    await app.esperar(`!document.querySelector('canvas') && document.querySelector('.tela-externa__entrada') && !document.querySelector('.tela-externa__entrada').disabled`, { limite: 20000, motivo: 'não voltou ao portal' })
    await revelar()
    await moverPara(300, 300)
    await chegarAoInterior()
    exigir((await ouvintesDe('mousemove')) === 2, 'ouvintes duplicados depois de um ciclo completo')
    exigir((await controles()).exibido, 'controles ausentes depois da nova entrada')
  })
} finally {
  await app?.encerrar()
  await nativo.pedir({ c: 'devolverCursor', x: cursor.x, y: cursor.y }).catch(() => {})
  nativo.encerrar()
  compilar()
  rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}

const falhas = resultados.filter((r) => !r.ok)
gravarRelatorio('janela', resultados)
console.log(`\n${resultados.length - falhas.length}/${resultados.length} itens aprovados.`)
process.exit(falhas.length ? 1 : 0)
