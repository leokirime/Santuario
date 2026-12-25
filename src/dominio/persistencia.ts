import { STATUS, dadosIniciais, type Dados } from './tipos.ts'

/**
 * Lê o texto gravado em disco. Arquivo inexistente = dados iniciais. Conteúdo que não reconhecemos
 * lança erro: nunca se sobrescreve o que não se entendeu. Migrações futuras entram aqui.
 */
export function interpretarDados(texto: string | null): Dados {
  if (texto === null) return dadosIniciais()
  const d = JSON.parse(texto) as Dados
  const valido =
    d?.versao === 1 &&
    Array.isArray(d.projetos) &&
    Array.isArray(d.historico) &&
    Array.isArray(d.exclusoes) &&
    d.projetos.every(
      (p) =>
        typeof p.id === 'string' &&
        typeof p.prazo === 'string' &&
        Array.isArray(p.missoes) &&
        p.missoes.every((m) => Array.isArray(m.etapas) && m.etapas.every((e) => STATUS.includes(e.status))),
    )
  if (!valido) throw new Error('Formato de dados não reconhecido.')
  return d
}
