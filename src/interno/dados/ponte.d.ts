/** Ponte exposta por electron/preload.cts. */
interface Window {
  santuario?: {
    carregar: () => Promise<{ principal: string | null; reserva: string | null }>
    salvar: (texto: string) => Promise<void>
    sessaoDoWindows: () => Promise<string>
  }
}
