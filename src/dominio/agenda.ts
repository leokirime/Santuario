// Agenda: semana de domingo a sábado, horário CLT, feriados nacionais, folgas, compromissos e
// metas semanais. Nada aqui gera tempo realizado, penalidade, bloqueio ou backlog: o realizado vem
// sempre dos trechos das Sessões.
import { exigir } from './comandos.ts'
import { dataDe, dataValida, semanaDe, somarDias } from './datas.ts'
import { novoId } from './eventos.ts'
import { partesPorDia, type Referencia } from './sessoes.ts'
import type { Dados, Data, SemanaPlanejada } from './tipos.ts'

export const HORARIO_CLT = '07h00–16h30'

/** Domingo de Páscoa (calendário gregoriano, algoritmo de Meeus/Jones/Butcher). */
function pascoa(ano: number): Data {
  const a = ano % 19
  const b = Math.floor(ano / 100)
  const c = ano % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return `${ano}-0${Math.floor(n / 31)}-${String((n % 31) + 1).padStart(2, '0')}`
}

/**
 * Feriados nacionais, calculados no próprio computador. Fixos: Leis 662/1949, 6.802/1980 e
 * 14.759/2023. A Paixão de Cristo segue o calendário oficial federal (Portaria MGI 11.460/2025).
 * Pontos facultativos (Carnaval, Corpus Christi etc.) não liberam o dia.
 */
const FIXOS: Record<string, string> = {
  '01-01': 'Confraternização Universal',
  '04-21': 'Tiradentes',
  '05-01': 'Dia do Trabalho',
  '09-07': 'Independência do Brasil',
  '10-12': 'Nossa Senhora Aparecida',
  '11-02': 'Finados',
  '11-15': 'Proclamação da República',
  '11-20': 'Consciência Negra',
  '12-25': 'Natal',
}

export function feriadoNacional(data: Data): string | null {
  if (data === somarDias(pascoa(Number(data.slice(0, 4))), -2)) return 'Paixão de Cristo'
  return FIXOS[data.slice(5)] ?? null
}

const diaDaSemana = (data: Data) => new Date(`${data}T00:00:00Z`).getUTCDay()
export const diaUtil = (data: Data) => diaDaSemana(data) >= 1 && diaDaSemana(data) <= 5

/** O horário CLT ocupa o dia? Segunda a sexta, exceto feriado nacional e folga marcada. */
export const temCLT = (dados: Dados, data: Data) => diaUtil(data) && !feriadoNacional(data) && !dados.agenda.folgas.includes(data)

export const semanaPlanejada = (dados: Dados, inicio: Data): SemanaPlanejada =>
  dados.agenda.semanas.find((s) => s.inicio === inicio) ?? { inicio, metas: [], confirmadaEm: null, livre: false }

const salvarSemana = (dados: Dados, semana: SemanaPlanejada): Dados => ({
  ...dados,
  agenda: { ...dados.agenda, semanas: [...dados.agenda.semanas.filter((s) => s.inicio !== semana.inicio), semana] },
})

export const podeDefinirMetas = (dados: Dados, agora: Date) =>
  agora.getDay() === 0 && !semanaPlanejada(dados, dataDe(agora)).confirmadaEm

/** Metas de horas por projeto para a semana que começa. Só no domingo; confirmadas, ficam fixas. */
export function confirmarMetas(dados: Dados, metas: readonly { projetoId: string; horas: number }[], agora: Date): Dados {
  exigir(agora.getDay() === 0, 'As metas da semana são definidas no domingo.')
  const inicio = dataDe(agora)
  exigir(!semanaPlanejada(dados, inicio).confirmadaEm, 'As metas desta semana já foram confirmadas e ficam fixas.')
  exigir(metas.length > 0, 'Informe as horas de ao menos um projeto.')
  exigir(new Set(metas.map((m) => m.projetoId)).size === metas.length, 'Cada projeto tem uma única meta.')
  const novas = metas.map(({ projetoId, horas }) => {
    const projeto = dados.projetos.find((p) => p.id === projetoId && !p.concluidoEm)
    exigir(projeto, 'Meta somente para projeto ativo.')
    // Uma semana tem 168 horas.
    exigir(Number.isFinite(horas) && horas > 0 && horas <= 168, `Informe as horas da meta de "${projeto.nome}" (maior que zero).`)
    return { projetoId, projeto: projeto.nome, minutos: Math.round(horas * 60) }
  })
  return salvarSemana(dados, { inicio, metas: novas, confirmadaEm: agora.toISOString(), livre: false })
}

export function marcarSemanaLivre(dados: Dados, livre: boolean, agora: Date): Dados {
  const semana = semanaPlanejada(dados, semanaDe(agora)[0]!)
  exigir(!semana.confirmadaEm, 'A semana tem metas confirmadas.')
  return salvarSemana(dados, { ...semana, livre })
}

const exigirNaSemana = (data: Data, agora: Date) =>
  exigir(dataValida(data) && semanaDe(agora).includes(data), 'Escolha um dia da semana atual, de domingo a sábado.')

/** Compromisso pessoal: só nome e data, sem horário, projeto, recorrência ou produtividade. */
export function criarCompromisso(dados: Dados, nome: string, data: Data, agora: Date): Dados {
  const limpo = nome.trim()
  exigir(limpo, 'Informe o nome do compromisso.')
  exigirNaSemana(data, agora)
  const compromissos = dados.agenda.compromissos
  exigir(!compromissos.some((c) => c.data === data && c.nome === limpo), 'Este compromisso já está neste dia.')
  return { ...dados, agenda: { ...dados.agenda, compromissos: [...compromissos, { id: novoId(), nome: limpo, data }] } }
}

export const excluirCompromisso = (dados: Dados, id: string): Dados => ({
  ...dados,
  agenda: { ...dados.agenda, compromissos: dados.agenda.compromissos.filter((c) => c.id !== id) },
})

/** Folga manual de um dia útil: libera o horário CLT. */
export function alternarFolga(dados: Dados, data: Data, agora: Date): Dados {
  exigirNaSemana(data, agora)
  exigir(diaUtil(data), 'Folga vale para dias de segunda a sexta.')
  const folgas = dados.agenda.folgas
  return { ...dados, agenda: { ...dados.agenda, folgas: folgas.includes(data) ? folgas.filter((f) => f !== data) : [...folgas, data] } }
}

export interface LinhaDaSemana {
  projetoId: string
  projeto: string
  /** `null`: projeto trabalhado sem meta. */
  planejadoMs: number | null
  realizadoMs: number
}

/** Planejado × realizado por projeto na semana que começa em `inicio` (um domingo). */
export function resumoDaSemana(dados: Dados, inicio: Data, ref: Referencia): LinhaDaSemana[] {
  const fim = somarDias(inicio, 6)
  const linhas = new Map<string, LinhaDaSemana>(
    semanaPlanejada(dados, inicio).metas.map((m) => [m.projetoId, { projetoId: m.projetoId, projeto: m.projeto, planejadoMs: m.minutos * 60_000, realizadoMs: 0 }]),
  )
  for (const { trecho, data, de, ate } of partesPorDia(dados, ref)) {
    if (data < inicio || data > fim) continue
    const linha = linhas.get(trecho.projetoId) ?? { projetoId: trecho.projetoId, projeto: trecho.projeto, planejadoMs: null, realizadoMs: 0 }
    linhas.set(trecho.projetoId, { ...linha, realizadoMs: linha.realizadoMs + ate - de })
  }
  return [...linhas.values()]
}
