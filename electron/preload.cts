// Ponte mínima entre o renderer (isolado) e o processo principal: ler e gravar os dados locais,
// identificar a sessão do Windows e a execução do app, e ser avisado do fechamento. Nada além disso.
import electron = require('electron')

electron.contextBridge.exposeInMainWorld('santuario', {
  carregar: () => electron.ipcRenderer.invoke('dados:carregar'),
  salvar: (texto: string) => electron.ipcRenderer.invoke('dados:salvar', texto),
  sessaoDoWindows: () => electron.ipcRenderer.invoke('sessao:identificar'),
  execucao: () => electron.ipcRenderer.invoke('app:execucao'),
  aoEncerrar: (ouvinte: () => void) => void electron.ipcRenderer.on('app:encerrar', () => ouvinte()),
})
