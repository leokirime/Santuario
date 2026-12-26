// Ponte mínima entre o renderer (isolado) e o processo principal: ler e gravar os dados locais,
// identificar a sessão do Windows e a execução do app, ser avisado do fechamento e da volta de uma
// suspensão e controlar a própria janela. Nada além disso.
import electron = require('electron')

electron.contextBridge.exposeInMainWorld('santuario', {
  carregar: () => electron.ipcRenderer.invoke('dados:carregar'),
  salvar: (texto: string) => electron.ipcRenderer.invoke('dados:salvar', texto),
  sessaoDoWindows: () => electron.ipcRenderer.invoke('sessao:identificar'),
  execucao: () => electron.ipcRenderer.invoke('app:execucao'),
  aoEncerrar: (ouvinte: () => void) => void electron.ipcRenderer.on('app:encerrar', () => ouvinte()),
  aoRetomar: (ouvinte: (de: number, ate: number) => void) =>
    void electron.ipcRenderer.on('app:retomada', (_evento, de: number, ate: number) => ouvinte(de, ate)),
})

// Controles da janela sem moldura: uma ação por canal, sem parâmetros.
const pedir = (acao: string) => electron.ipcRenderer.invoke(`janela:${acao}`)
electron.contextBridge.exposeInMainWorld('santuarioJanela', {
  estado: () => pedir('estado'),
  minimizar: () => pedir('minimizar'),
  maximizar: () => pedir('maximizar'),
  restaurar: () => pedir('restaurar'),
  fechar: () => pedir('fechar'),
  alternarTelaCheia: () => pedir('alternar-tela-cheia'),
  /** Devolve o cancelamento da assinatura. */
  aoMudar: (ouvinte: (estado: unknown) => void) => {
    const repassar = (_evento: unknown, estado: unknown) => ouvinte(estado)
    electron.ipcRenderer.on('janela:mudou', repassar)
    return () => void electron.ipcRenderer.removeListener('janela:mudou', repassar)
  },
})
