// Armazenamento local: um único arquivo JSON no perfil do usuário, com cópia de segurança.
import { closeSync, copyFileSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const LIMITE_DE_BYTES = 20 * 1024 * 1024

export interface Leitura {
  principal: string | null
  reserva: string | null
}

const lerSeExistir = (arquivo: string) => (existsSync(arquivo) ? readFileSync(arquivo, 'utf8') : null)

export function lerDados(pasta: string): Leitura {
  const principal = path.join(pasta, 'dados.json')
  return { principal: lerSeExistir(principal), reserva: lerSeExistir(`${principal}.bak`) }
}

function versaoReconhecida(texto: string) {
  let dados: { versao?: unknown } | null
  try {
    dados = JSON.parse(texto)
  } catch {
    return false
  }
  if (dados?.versao !== 1) throw new Error('Arquivo principal de versão desconhecida. Gravação cancelada.')
  return true
}

/**
 * Gravação atômica: escreve um temporário, força para o disco e renomeia por cima. A versão anterior
 * vira a cópia de segurança; um arquivo principal ilegível é separado, nunca sobrescrito.
 */
export function gravarDados(pasta: string, texto: unknown): void {
  if (typeof texto !== 'string' || texto.length > LIMITE_DE_BYTES) throw new Error('Conteúdo inválido para gravação.')
  const conteudo = JSON.parse(texto) as { versao?: unknown }
  if (conteudo?.versao !== 1) throw new Error('Versão de dados não reconhecida.')
  mkdirSync(pasta, { recursive: true })
  const principal = path.join(pasta, 'dados.json')
  const anterior = lerSeExistir(principal)
  if (anterior !== null) {
    if (versaoReconhecida(anterior)) copyFileSync(principal, `${principal}.bak`)
    else renameSync(principal, `${principal}.corrompido-${Date.now()}`)
  }
  const temporario = `${principal}.tmp`
  const descritor = openSync(temporario, 'w')
  try {
    writeFileSync(descritor, texto, 'utf8')
    fsyncSync(descritor)
  } finally {
    closeSync(descritor)
  }
  renameSync(temporario, principal)
}
