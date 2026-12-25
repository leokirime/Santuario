// Ponte mínima entre o renderer (isolado) e o processo principal: ler e gravar os dados locais e
// identificar a sessão do Windows. Nada além disso é exposto.
import electron = require('electron')

electron.contextBridge.exposeInMainWorld('santuario', {
  carregar: () => electron.ipcRenderer.invoke('dados:carregar'),
  salvar: (texto: string) => electron.ipcRenderer.invoke('dados:salvar', texto),
  sessaoDoWindows: () => electron.ipcRenderer.invoke('sessao:identificar'),
})
