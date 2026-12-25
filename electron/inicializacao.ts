// Inicialização automática após o login no Windows (chave "Run" do usuário, via Electron).

export interface Contexto {
  empacotado: boolean
  argumentos: readonly string[]
  executavel: string
  pastaDoApp: string
}

export interface Decisao {
  ajustes: { openAtLogin: boolean; path?: string; args?: string[]; name?: string }
  /** Pedido explícito pela linha de comando: registra e encerra, sem abrir a janela. */
  encerrar: boolean
}

export const REGISTRAR = '--registrar-inicializacao'
export const REMOVER = '--remover-inicializacao'

/**
 * Um aplicativo instalado registra-se sozinho. Sem instalador (rodando pelo projeto), o registro só
 * acontece quando pedido pela linha de comando, para não alterar o Windows sem querer.
 */
export function decidirInicializacao({ empacotado, argumentos, executavel, pastaDoApp }: Contexto): Decisao | null {
  const remover = argumentos.includes(REMOVER)
  const registrar = argumentos.includes(REGISTRAR)
  if (!remover && !registrar && !empacotado) return null
  const alvo = empacotado ? {} : { path: executavel, args: [`"${pastaDoApp}"`], name: 'Santuario' }
  return { ajustes: { openAtLogin: !remover, ...alvo }, encerrar: remover || registrar }
}
