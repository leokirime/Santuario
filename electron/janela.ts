// Tela Infinita: a janela sem moldura. O processo principal é a fonte do estado e o único que age
// sobre a janela; a interface só pede ações específicas e é avisada das mudanças, inclusive das
// feitas pelo Windows. Só importa tipos do Electron, para as regras serem testáveis sem ele.
import type { BrowserWindow, Input, IpcMain, IpcMainInvokeEvent } from 'electron'

export interface EstadoDaJanela {
  maximizada: boolean
  telaCheia: boolean
  minimizada: boolean
}

type Tecla = Pick<Input, 'type' | 'key' | 'isAutoRepeat' | 'control' | 'alt' | 'shift' | 'meta'>
/** `engolir`: tecla nossa sendo repetida por estar pressionada; não age nem chega à página. */
export type Atalho = 'alternar' | 'sair' | 'engolir'

/**
 * F11 alterna a tela cheia; ESC só é nosso em tela cheia (fora dela segue para os diálogos).
 * Alt+F4 não passa por aqui: é o fechamento normal do Windows.
 */
export function atalhoDaJanela(tecla: Tecla, telaCheia: boolean): Atalho | null {
  if (tecla.type !== 'keyDown' || tecla.control || tecla.alt || tecla.shift || tecla.meta) return null
  if (tecla.key === 'F11') return tecla.isAutoRepeat ? 'engolir' : 'alternar'
  if (tecla.key === 'Escape' && telaCheia) return tecla.isAutoRepeat ? 'engolir' : 'sair'
  return null
}

export const estadoDaJanela = (janela: BrowserWindow): EstadoDaJanela => ({
  maximizada: janela.isMaximized(),
  telaCheia: janela.isFullScreen(),
  minimizada: janela.isMinimized(),
})

/** Desfaz um nível por vez: minimizada, depois tela cheia, depois maximizada. */
export function restaurar(janela: BrowserWindow) {
  if (janela.isMinimized()) janela.restore()
  else if (janela.isFullScreen()) janela.setFullScreen(false)
  else if (janela.isMaximized()) janela.unmaximize()
}

/** Atalhos (só com a janela em foco) e aviso de mudança de estado. Uma vez por janela. */
export function prepararJanela(janela: BrowserWindow) {
  const avisar = () => {
    if (!janela.isDestroyed()) janela.webContents.send('janela:mudou', estadoDaJanela(janela))
  }
  janela.on('maximize', avisar)
  janela.on('unmaximize', avisar)
  janela.on('minimize', avisar)
  janela.on('restore', avisar)
  janela.on('enter-full-screen', avisar)
  janela.on('leave-full-screen', avisar)

  let escapeConsumido = false
  janela.webContents.on('before-input-event', (event, tecla) => {
    if (tecla.key === 'Escape') {
      if (tecla.type === 'keyUp') escapeConsumido = false
      // Quem segurou ESC para sair da tela cheia não deve, em seguida, fechar um diálogo.
      else if (escapeConsumido && tecla.isAutoRepeat) return event.preventDefault()
    }
    const atalho = atalhoDaJanela(tecla, janela.isFullScreen())
    if (!atalho) return
    event.preventDefault()
    if (atalho === 'alternar') janela.setFullScreen(!janela.isFullScreen())
    else if (atalho === 'sair') {
      escapeConsumido = true
      janela.setFullScreen(false)
    }
  })
}

const ACOES: Record<string, (janela: BrowserWindow) => void> = {
  minimizar: (j) => j.minimize(),
  maximizar: (j) => j.maximize(),
  restaurar,
  // Fechamento normal: passa pelo evento 'close', que salva a sessão antes de a janela sumir.
  fechar: (j) => j.close(),
  'alternar-tela-cheia': (j) => j.setFullScreen(!j.isFullScreen()),
}

/**
 * Um canal por ação, sem parâmetros. `janelaDoPedido` confere origem, remetente e frame principal
 * e devolve a janela a que o pedido se refere.
 */
export function registrarPonteDaJanela(ipcMain: IpcMain, janelaDoPedido: (event: IpcMainInvokeEvent) => BrowserWindow) {
  const conferir = (event: IpcMainInvokeEvent, parametros: unknown[]) => {
    if (parametros.length) throw new Error('Parâmetros não esperados.')
    return janelaDoPedido(event)
  }
  ipcMain.handle('janela:estado', (event, ...parametros) => estadoDaJanela(conferir(event, parametros)))
  for (const [nome, agir] of Object.entries(ACOES)) {
    ipcMain.handle(`janela:${nome}`, (event, ...parametros) => agir(conferir(event, parametros)))
  }
}
