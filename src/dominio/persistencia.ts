import { STATUS, dadosIniciais, type Dados } from './tipos.ts'

/**
 * Lê o texto gravado em disco. Arquivo inexistente = dados iniciais. Conteúdo que não reconhecemos
 * lança erro: nunca se sobrescreve o que não se entendeu. Migrações futuras entram aqui.
 */
export function interpretarDados(texto: string | null): Dados {
  if (texto === null) return dadosIniciais()
  const d = JSON.parse(texto) as Dados
  // Arquivos anteriores às sessões ou à Agenda não têm essas partes: acrescenta sem tocar no restante.
  if (d && d.sessoes === undefined) d.sessoes = []
  if (d && d.agenda === undefined) d.agenda = dadosIniciais().agenda
  const valido =
    d?.versao === 1 &&
    Array.isArray(d.projetos) &&
    Array.isArray(d.historico) &&
    Array.isArray(d.exclusoes) &&
    Array.isArray(d.sessoes) &&
    Array.isArray(d.agenda?.compromissos) &&
    Array.isArray(d.agenda.folgas) &&
    Array.isArray(d.agenda.semanas) &&
    d.agenda.semanas.every((s) => Array.isArray(s.metas)) &&
    d.sessoes.every((s) => Array.isArray(s.trechos) && s.trechos.length > 0 && s.trechos.every((t) => typeof t.inicio === 'string')) &&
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

/** Só usar a reserva se o principal estiver ausente ou tiver sintaxe JSON inválida.
 * Uma versão futura ou estrutura desconhecida deve impedir a gravação automática.
 */
export function carregarDados(principal: string | null, reserva: string | null): Dados {
  if (principal === null) return interpretarDados(reserva)
  try {
    return interpretarDados(principal)
  } catch (erro) {
    if (erro instanceof SyntaxError && reserva !== null) return interpretarDados(reserva)
    throw erro
  }
}
