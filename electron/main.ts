import { app, BrowserWindow, ipcMain, net, powerMonitor, protocol, session, type IpcMainInvokeEvent } from 'electron'
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { uptime } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { gravarDados, lerDados } from './dados.js'
import { REGISTRAR, REMOVER, decidirInicializacao } from './inicializacao.js'
import { prepararJanela, registrarPonteDaJanela } from './janela.js'
import { INTERVALO_DO_BATIMENTO, gravarBatimento, lerBatimento, sessaoEmAndamento } from './sessao.js'

// A URL do Vite só é aceita fora de um aplicativo empacotado.
const devServerUrl = app.isPackaged ? undefined : parseDevServerUrl(process.env.VITE_DEV_SERVER_URL)

// O build é servido por um protocolo próprio, restrito à pasta dist/. Com file://,
// a página conseguiria ler e executar arquivos de qualquer lugar do disco.
const rendererDir = path.join(import.meta.dirname, '../dist')
const rendererHost = 'santuario'
const rendererIndex = `app://${rendererHost}/index.html`

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true } },
])

/** Aceita somente o servidor do Vite desta máquina (ver vite.config.ts). */
function parseDevServerUrl(value: string | undefined) {
  if (!value) return undefined
  const url = URL.parse(value)
  const isLocalDevServer =
    url?.protocol === 'http:' && url.hostname === '127.0.0.1' && !url.username && !url.password
  if (isLocalDevServer) return url.href
  console.warn('VITE_DEV_SERVER_URL ignorada: somente http://127.0.0.1 é aceito.')
  return undefined
}

function serveRenderer(request: Request) {
  const url = new URL(request.url)
  const file = path.join(rendererDir, decodeURIComponent(url.pathname))
  const relative = path.relative(rendererDir, file)
  const isOutside = relative.startsWith('..') || path.isAbsolute(relative)
  if (url.host !== rendererHost || isOutside) return new Response(null, { status: 404 })
  return net.fetch(pathToFileURL(file).href)
}

/** Só o frame principal da própria página do Santuário pode usar a ponte. */
function exigirOrigemDoApp(event: IpcMainInvokeEvent) {
  const url = URL.parse(event.senderFrame?.url ?? '')
  const doBuild = url?.protocol === 'app:' && url.host === rendererHost
  const doDev = devServerUrl !== undefined && url?.origin === new URL(devServerUrl).origin
  if (!doBuild && !doDev) throw new Error('Origem não autorizada.')
  if (event.senderFrame !== event.sender.mainFrame) throw new Error('Remetente não autorizado.')
}

/** A janela do Santuário que fez o pedido. */
function janelaDoPedido(event: IpcMainInvokeEvent) {
  exigirOrigemDoApp(event)
  const janela = BrowserWindow.fromWebContents(event.sender)
  if (!janela) throw new Error('Janela não encontrada.')
  return janela
}

/** Identificador da sessão de logon do Windows (muda a cada novo login). */
let sessaoDoWindows: Promise<string> | undefined
function identificarSessao() {
  sessaoDoWindows ??= new Promise((resolver) => {
    const whoami = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'whoami.exe')
    execFile(whoami, ['/logonid'], { windowsHide: true }, (erro, saida) => {
      const id = saida?.trim()
      // Sem o identificador, usa o instante da inicialização do computador.
      resolver(!erro && id ? id : `boot-${Math.round((Date.now() / 1000 - uptime()) / 600)}`)
    })
  })
  return sessaoDoWindows
}

/** Identifica esta execução: uma sessão de foco deixada por outra foi interrompida. */
const execucao = randomUUID()
let sessaoAberta: string | null = null
let interfaceTravada = false
let fechando = false

function darSinalDeVida(pasta: string) {
  if (!sessaoAberta || interfaceTravada) return
  try {
    gravarBatimento(pasta, sessaoAberta)
  } catch (erro) {
    console.error('Falha ao gravar o sinal de vida da sessão:', erro)
  }
}

/** Fechamento normal: pede à interface que encerre a sessão antes de a janela sumir. */
function acompanharFechamento(janela: BrowserWindow) {
  janela.on('close', (event) => {
    if (!sessaoAberta || interfaceTravada) return
    event.preventDefault()
    if (fechando) return
    fechando = true
    janela.webContents.send('app:encerrar')
    // Sem resposta, fecha assim mesmo: a sessão fica para ser restaurada.
    setTimeout(() => janela.isDestroyed() || janela.destroy(), 4000)
  })
  // Desligamento ou logoff do Windows: encerramento normal, se houver tempo para gravar.
  janela.on('session-end', () => sessaoAberta && janela.webContents.send('app:encerrar'))
  // Interface travada não dá sinal de vida: o tempo parado não é contado.
  janela.on('unresponsive', () => (interfaceTravada = true))
  janela.on('responsive', () => (interfaceTravada = false))
  janela.webContents.on('render-process-gone', () => (interfaceTravada = true))
}

/**
 * Suspensão ou hibernação: avisa a interface do intervalo, para que ele saia da sessão de foco.
 * Minimizar, perder o foco ou bloquear a tela não passam por aqui e continuam contando.
 */
function acompanharSuspensao(janela: BrowserWindow) {
  let dormiuEm: number | null = null
  powerMonitor.on('suspend', () => {
    dormiuEm ??= Date.now()
    // Se o computador não voltar, a recuperação corta a sessão neste instante.
    darSinalDeVida(app.getPath('userData'))
  })
  powerMonitor.on('resume', () => {
    if (dormiuEm !== null && !janela.isDestroyed()) janela.webContents.send('app:retomada', dormiuEm, Date.now())
    dormiuEm = null
  })
}

function registrarPonte() {
  const pasta = app.getPath('userData')
  // Lido antes que esta execução escreva por cima.
  const batimentoAnterior = lerBatimento(pasta)
  setInterval(() => darSinalDeVida(pasta), INTERVALO_DO_BATIMENTO)
  ipcMain.handle('app:execucao', (event) => {
    exigirOrigemDoApp(event)
    return { execucao, batimento: batimentoAnterior }
  })
  ipcMain.handle('dados:carregar', (event) => {
    exigirOrigemDoApp(event)
    return lerDados(pasta)
  })
  ipcMain.handle('dados:salvar', (event, texto: unknown) => {
    exigirOrigemDoApp(event)
    gravarDados(pasta, texto)
    const anterior = sessaoAberta
    sessaoAberta = sessaoEmAndamento(texto as string, execucao)
    if (sessaoAberta !== anterior) darSinalDeVida(pasta)
    const janela = BrowserWindow.fromWebContents(event.sender)
    if (fechando && !sessaoAberta && janela) setImmediate(() => janela.isDestroyed() || janela.destroy())
  })
  ipcMain.handle('sessao:identificar', (event) => {
    exigirOrigemDoApp(event)
    return identificarSessao()
  })
  registrarPonteDaJanela(ipcMain, janelaDoPedido)
}

/** Aplica o pedido de inicialização com o Windows; devolve true se o processo deve encerrar. */
function configurarInicializacao() {
  const decisao = decidirInicializacao({
    empacotado: app.isPackaged,
    argumentos: process.argv,
    executavel: process.execPath,
    pastaDoApp: app.getAppPath(),
  })
  if (!decisao) return false
  // Já registrado: não reescreve, para respeitar quem desativou pelo Gerenciador de Tarefas.
  if (decisao.encerrar || !app.getLoginItemSettings().openAtLogin) app.setLoginItemSettings(decisao.ajustes)
  return decisao.encerrar
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Santuário',
    // Mesmo tom do fundo em src/index.css, para não haver clarão ao abrir.
    backgroundColor: '#01060f',
    // Tela Infinita: sem moldura nem barra nativas; a janela continua redimensionável e com Snap.
    frame: false,
    resizable: true,
    minimizable: true,
    maximizable: true,
    fullscreenable: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(import.meta.dirname, 'preload.cjs'),
    },
  })

  window.once('ready-to-show', () => window.show())
  acompanharFechamento(window)
  acompanharSuspensao(window)
  // O menu fica oculto (Alt não o revela), mas seus atalhos padrão continuam valendo.
  window.setMenuBarVisibility(false)
  prepararJanela(window)

  // O renderer não abre novas janelas nem navega para fora da própria página.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => {
    if (event.url !== window.webContents.getURL()) event.preventDefault()
  })
  window.webContents.on('will-redirect', (event) => event.preventDefault())

  void window.loadURL(devServerUrl ?? rendererIndex)
}

// Uma única instância: uma segunda abertura apenas traz a janela existente para a frente.
// Os pedidos de registro pela linha de comando funcionam mesmo com o aplicativo aberto.
const pedidoDeInicializacao = process.argv.some((a) => a === REGISTRAR || a === REMOVER)
const instanciaUnica = pedidoDeInicializacao || app.requestSingleInstanceLock()
if (!instanciaUnica) app.quit()

app.on('second-instance', () => {
  const [janela] = BrowserWindow.getAllWindows()
  if (!janela) return
  if (janela.isMinimized()) janela.restore()
  janela.focus()
})

void app.whenReady().then(() => {
  if (!instanciaUnica) return
  if (configurarInicializacao()) return app.quit()
  protocol.handle('app', serveRenderer)

  // Nenhuma permissão privilegiada (câmera, notificações etc.) é necessária.
  // O primeiro handler nega pedidos; o segundo, as consultas de permissão.
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false),
  )
  session.defaultSession.setPermissionCheckHandler(() => false)

  registrarPonte()
  createWindow()
})

app.on('window-all-closed', () => app.quit())
