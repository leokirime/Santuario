// Sessões de foco. O tempo é independente do progresso: nada aqui altera status, pesos, prioridades
// ou prazos. Durações vêm sempre dos instantes gravados, nunca de contadores da interface.
import { avaliar } from './bloqueio.ts'
import { criarMissao, definirEtapas, exigir, exigirExecucaoLiberada, type EtapaEditada, type NovaMissao } from './comandos.ts'
import { dataDe } from './datas.ts'
import { novoId } from './eventos.ts'
import type { Dados, Data, Instante, Sessao, Trecho } from './tipos.ts'

/** Instantes são gravados em segundos inteiros: as somas fecham exatamente, sem arredondamentos. */
export const emSegundos = (ms: number) => Math.floor(ms / 1000) * 1000
const iso = (ms: number) => new Date(ms).toISOString()

/** Sinal de vida gravado pelo processo principal enquanto há sessão em andamento. */
export interface Batimento {
  sessaoId: string
  instante: Instante
}

/** Quem está calculando: a execução atual do aplicativo e o último sinal de vida da anterior. */
export interface Referencia {
  execucao: string
  agora: Date
  batimento: Batimento | null
}

export interface Atividade {
  projetoId: string
  missaoId: string
  etapaId: string
}

export const sessaoAberta = (dados: Dados): Sessao | null => dados.sessoes.find((s) => s.situacao === 'ativa') ?? null
/** Aberta, mas iniciada em outra execução: o aplicativo não foi encerrado normalmente. */
export const foiInterrompida = (s: Sessao, execucao: string) => s.situacao === 'ativa' && s.execucao !== execucao
export const trechoAtual = (s: Sessao): Trecho => s.trechos.at(-1)!

/** Último instante em que se sabe que a sessão estava em andamento. */
export function ultimoRegistro(s: Sessao, batimento: Batimento | null): number {
  const inicio = Date.parse(trechoAtual(s).inicio)
  return batimento?.sessaoId === s.id ? Math.max(inicio, emSegundos(Date.parse(batimento.instante))) : inicio
}

/** Fim do trecho para cálculo: o gravado; agora; ou, se a sessão foi interrompida, o último salvo. */
export function fimDoTrecho(s: Sessao, t: Trecho, ref: Referencia): number {
  if (t.fim) return Date.parse(t.fim)
  const fim = foiInterrompida(s, ref.execucao) ? ultimoRegistro(s, ref.batimento) : emSegundos(ref.agora.getTime())
  return Math.max(Date.parse(t.inicio), fim)
}

export const duracaoDaSessao = (s: Sessao, ref: Referencia) =>
  s.trechos.reduce((soma, t) => soma + fimDoTrecho(s, t, ref) - Date.parse(t.inicio), 0)

type Vinculo = Pick<Trecho, 'projetoId' | 'missaoId' | 'etapaId' | 'projeto' | 'missao' | 'etapa'>

/** Confere o destino (projeto ativo, missão pendente, etapa dela) e as restrições de execução. */
function vincular(dados: Dados, a: Atividade): Vinculo {
  const projeto = dados.projetos.find((p) => p.id === a.projetoId)
  exigir(projeto && !projeto.concluidoEm, 'Selecione um projeto.')
  const missao = projeto.missoes.find((m) => m.id === a.missaoId)
  exigir(missao && !missao.concluidaEm, 'Selecione uma missão pendente do projeto.')
  const etapa = missao.etapas.find((e) => e.id === a.etapaId)
  exigir(etapa, 'Selecione uma etapa da missão.')
  exigirExecucaoLiberada(dados, projeto.id)
  return { projetoId: projeto.id, missaoId: missao.id, etapaId: etapa.id, projeto: projeto.nome, missao: missao.nome, etapa: etapa.nome }
}

const abrirTrecho = (sessaoId: string, v: Vinculo, ms: number): Trecho => ({ id: novoId(), sessaoId, ...v, inicio: iso(ms), fim: null, duracaoMs: null })

function fecharTrecho(t: Trecho, ms: number): Trecho {
  const inicio = Date.parse(t.inicio)
  const fim = Math.max(inicio, ms)
  return { ...t, fim: iso(fim), duracaoMs: fim - inicio }
}

function encerrar(s: Sessao, ms: number, situacao: 'encerrada' | 'interrompida'): Sessao {
  const trechos = [...s.trechos.slice(0, -1), fecharTrecho(trechoAtual(s), ms)]
  const realizadaMs = trechos.reduce((soma, t) => soma + t.duracaoMs!, 0)
  return { ...s, trechos, situacao, fim: trechos.at(-1)!.fim, realizadaMs, excedenteMs: Math.max(0, realizadaMs - s.planejadaMs) }
}

const trocarSessao = (dados: Dados, sessao: Sessao): Dados => ({ ...dados, sessoes: dados.sessoes.map((s) => (s.id === sessao.id ? sessao : s)) })

export function iniciarSessao(dados: Dados, nova: Atividade & { minutos: number; execucao: string }, agora: Date): Dados {
  const d = avaliar(dados, agora)
  exigir(!sessaoAberta(d), 'Já existe uma sessão em andamento.')
  const vinculo = vincular(d, nova)
  exigir(Number.isSafeInteger(nova.minutos) && nova.minutos > 0, 'Informe a duração planejada, em minutos inteiros.')
  const id = novoId()
  const ms = emSegundos(agora.getTime())
  const sessao: Sessao = {
    id,
    execucao: nova.execucao,
    inicio: iso(ms),
    fim: null,
    planejadaMs: nova.minutos * 60_000,
    realizadaMs: null,
    excedenteMs: null,
    situacao: 'ativa',
    trechos: [abrirTrecho(id, vinculo, ms)],
  }
  return { ...d, sessoes: [...d.sessoes, sessao] }
}

/** Encerra o trecho atual e abre o seguinte no mesmo instante: sem lacuna nem sobreposição. */
export function trocarAtividade(dados: Dados, destino: Atividade, execucao: string, agora: Date): Dados {
  const d = avaliar(dados, agora)
  const s = sessaoAberta(d)
  exigir(s && s.execucao === execucao, 'Não há sessão em andamento.')
  const atual = trechoAtual(s)
  exigir(atual.missaoId !== destino.missaoId || atual.etapaId !== destino.etapaId, 'Esta já é a atividade atual.')
  const vinculo = vincular(d, destino)
  const ms = Math.max(Date.parse(atual.inicio), emSegundos(agora.getTime()))
  return trocarSessao(d, { ...s, trechos: [...s.trechos.slice(0, -1), fecharTrecho(atual, ms), abrirTrecho(s.id, vinculo, ms)] })
}

/**
 * O computador esteve suspenso ou hibernado entre `de` e `ate`: o trecho termina quando ele dormiu
 * e a mesma atividade recomeça quando ele voltou. A sessão continua sendo a mesma.
 */
export function descontarSuspensao(dados: Dados, execucao: string, de: number, ate: number): Dados {
  const s = sessaoAberta(dados)
  if (!s || s.execucao !== execucao) return dados
  const atual = trechoAtual(s)
  const corte = Math.max(Date.parse(atual.inicio), emSegundos(de))
  const volta = Math.max(corte, emSegundos(ate))
  if (volta === corte) return dados
  const { projetoId, missaoId, etapaId, projeto, missao, etapa } = atual
  const retomado = abrirTrecho(s.id, { projetoId, missaoId, etapaId, projeto, missao, etapa }, volta)
  return trocarSessao(dados, { ...s, trechos: [...s.trechos.slice(0, -1), fecharTrecho(atual, corte), retomado] })
}

/** Fechamento normal (janela ou portal). Sem sessão desta execução, nada muda. */
export function encerrarAoFechar(dados: Dados, execucao: string, agora: Date): Dados {
  const s = sessaoAberta(dados)
  return s && s.execucao === execucao ? trocarSessao(dados, encerrar(s, emSegundos(agora.getTime()), 'encerrada')) : dados
}

/** Retoma a sessão interrompida. O intervalo com o aplicativo fechado não é contado. */
export function restaurarSessao(dados: Dados, ref: Referencia): Dados {
  const s = sessaoAberta(dados)
  exigir(s && foiInterrompida(s, ref.execucao), 'Não há sessão para restaurar.')
  const corte = ultimoRegistro(s, ref.batimento)
  const atual = trechoAtual(s)
  const { projetoId, missaoId, etapaId, projeto, missao, etapa } = atual
  const vinculo = { projetoId, missaoId, etapaId, projeto, missao, etapa }
  const retomado = abrirTrecho(s.id, vinculo, Math.max(corte, emSegundos(ref.agora.getTime())))
  return trocarSessao(dados, { ...s, execucao: ref.execucao, trechos: [...s.trechos.slice(0, -1), fecharTrecho(atual, corte), retomado] })
}

/** Recusa a restauração: o tempo salvo é mantido e a sessão fica marcada como interrompida. */
export function dispensarRestauracao(dados: Dados, ref: Referencia): Dados {
  const s = sessaoAberta(dados)
  exigir(s && foiInterrompida(s, ref.execucao), 'Não há sessão para restaurar.')
  return trocarSessao(dados, encerrar(s, ultimoRegistro(s, ref.batimento), 'interrompida'))
}

/** Missão (e, se informadas, etapas) numa só operação, com as mesmas validações da tela Missões. */
export function cadastrarMissaoRapida(dados: Dados, projetoId: string, nova: NovaMissao, etapas: readonly EtapaEditada[], agora: Date): Dados {
  const comMissao = criarMissao(dados, projetoId, nova, agora)
  if (etapas.length === 0) return comMissao
  const criada = comMissao.projetos.find((p) => p.id === projetoId)!.missoes.at(-1)!
  return definirEtapas(comMissao, criada.id, etapas, agora)
}

/** Divide um intervalo entre as datas locais que ele atravessa. */
export function porDia(inicio: number, fim: number): { data: Data; de: number; ate: number }[] {
  const partes = []
  for (let de = inicio; de < fim; ) {
    const d = new Date(de)
    const ate = Math.min(fim, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime())
    partes.push({ data: dataDe(d), de, ate })
    de = ate
  }
  return partes
}

export interface ParteDoDia {
  trecho: Trecho
  sessao: Sessao
  data: Data
  de: number
  ate: number
}

/** Todos os trechos, já repartidos por data, em ordem cronológica. */
export function partesPorDia(dados: Dados, ref: Referencia): ParteDoDia[] {
  return dados.sessoes
    .flatMap((sessao) =>
      sessao.trechos.flatMap((trecho) => porDia(Date.parse(trecho.inicio), fimDoTrecho(sessao, trecho, ref)).map((p) => ({ trecho, sessao, ...p }))),
    )
    .sort((a, b) => a.de - b.de)
}

export function totaisPorDia(dados: Dados, ref: Referencia): Map<Data, number> {
  const totais = new Map<Data, number>()
  for (const p of partesPorDia(dados, ref)) totais.set(p.data, (totais.get(p.data) ?? 0) + p.ate - p.de)
  return totais
}

export interface MissaoNoDia {
  missaoId: string
  missao: string
  projeto: string
  ms: number
  etapas: { etapaId: string; etapa: string; ms: number }[]
}

/** Resumo de uma data: total, tempo por missão (com as etapas) e os trechos em ordem. */
export function resumoDoDia(dados: Dados, data: Data, ref: Referencia) {
  const partes = partesPorDia(dados, ref).filter((p) => p.data === data)
  const missoes = new Map<string, MissaoNoDia>()
  let totalMs = 0
  for (const { trecho, de, ate } of partes) {
    const ms = ate - de
    totalMs += ms
    const m = missoes.get(trecho.missaoId) ?? { missaoId: trecho.missaoId, missao: trecho.missao, projeto: trecho.projeto, ms: 0, etapas: [] }
    missoes.set(trecho.missaoId, m)
    m.ms += ms
    const etapa = m.etapas.find((e) => e.etapaId === trecho.etapaId)
    if (etapa) etapa.ms += ms
    else m.etapas.push({ etapaId: trecho.etapaId, etapa: trecho.etapa, ms })
  }
  return { totalMs, missoes: [...missoes.values()].sort((a, b) => b.ms - a.ms), partes }
}

export const tempoTotal = (dados: Dados, ref: Referencia) => dados.sessoes.reduce((soma, s) => soma + duracaoDaSessao(s, ref), 0)
