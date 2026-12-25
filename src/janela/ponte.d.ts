/** Controles da janela expostos por electron/preload.cts. */
interface EstadoDaJanela {
  maximizada: boolean
  telaCheia: boolean
  minimizada: boolean
}

interface Window {
  santuarioJanela?: {
    estado: () => Promise<EstadoDaJanela>
    minimizar: () => Promise<void>
    maximizar: () => Promise<void>
    restaurar: () => Promise<void>
    fechar: () => Promise<void>
    alternarTelaCheia: () => Promise<void>
    aoMudar: (ouvinte: (estado: EstadoDaJanela) => void) => () => void
  }
}
