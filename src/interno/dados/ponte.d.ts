/** Ponte exposta por electron/preload.cts. */
interface Window {
  santuario?: {
    carregar: () => Promise<{ principal: string | null; reserva: string | null }>
    salvar: (texto: string) => Promise<void>
    sessaoDoWindows: () => Promise<string>
    execucao: () => Promise<{ execucao: string; batimento: { sessaoId: string; instante: string } | null }>
    aoEncerrar: (ouvinte: () => void) => void
    aoRetomar: (ouvinte: (de: number, ate: number) => void) => void
  }
}
