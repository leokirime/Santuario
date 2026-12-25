// Sinal de vida da sessão de foco: um arquivo pequeno, separado dos dados, gravado pelo processo
// principal (que não sofre a limitação de temporizadores de janelas em segundo plano). É o que
// permite saber até quando uma sessão interrompida estava em andamento.
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'

export const INTERVALO_DO_BATIMENTO = 5000

export interface Batimento {
  sessaoId: string
  instante: string
}

/** Sessão em andamento mantida por esta execução, segundo o conteúdo que acabou de ser gravado. */
export function sessaoEmAndamento(texto: string, execucao: string): string | null {
  const dados = JSON.parse(texto) as { sessoes?: { id?: unknown; situacao?: unknown; execucao?: unknown }[] }
  const sessao = dados.sessoes?.find((s) => s.situacao === 'ativa' && s.execucao === execucao)
  return typeof sessao?.id === 'string' ? sessao.id : null
}

const arquivoDe = (pasta: string) => path.join(pasta, 'sessao-batimento.json')

export function gravarBatimento(pasta: string, sessaoId: string, agora = new Date()): void {
  mkdirSync(pasta, { recursive: true })
  const temporario = `${arquivoDe(pasta)}.tmp`
  const descritor = openSync(temporario, 'w')
  try {
    writeFileSync(descritor, JSON.stringify({ sessaoId, instante: agora.toISOString() }), 'utf8')
    fsyncSync(descritor)
  } finally {
    closeSync(descritor)
  }
  renameSync(temporario, arquivoDe(pasta))
}

/** Ausente ou ilegível: `null` (a recuperação usa então o último instante gravado nos dados). */
export function lerBatimento(pasta: string): Batimento | null {
  try {
    const b = JSON.parse(readFileSync(arquivoDe(pasta), 'utf8')) as Batimento
    return typeof b?.sessaoId === 'string' && !Number.isNaN(Date.parse(b.instante)) ? b : null
  } catch {
    return null
  }
}
