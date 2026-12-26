// Decisões aprovadas em 25/12/2026 para projetos, prazos, progresso e prioridade de atrasados.
import assert from 'node:assert/strict'
import test from 'node:test'
import { avaliar, podeExecutar, situacaoDoBloqueio } from '../../src/dominio/bloqueio.ts'
import { percentual, progressoDaMissao, progressoDoProjeto, situacaoDaMissao } from '../../src/dominio/calculos.ts'
import * as c from '../../src/dominio/comandos.ts'
import { interpretarDados } from '../../src/dominio/persistencia.ts'
import * as s from '../../src/dominio/sessoes.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'

const dia = (data, hora = '12:00:00') => new Date(`${data}T${hora}`)
const HOJE = dia('2026-12-01')
const regra = (texto) => (erro) => erro instanceof c.ErroDeRegra && erro.message.includes(texto)
const ref = (agora) => ({ agora, execucao: 'a', batimento: null })
const HORA = 3_600_000

/** Projeto com a primeira missão já com uma etapa. */
function novo(dados, nome, prazo, { missao = `M ${nome}`, prazoDaMissao = prazo, prioridade = 0, agora = HOJE } = {}) {
  let d = c.criarProjeto(dados, { nome, prazo, missao: { nome: missao, prioridade, prazo: prazoDaMissao } }, agora)
  const p = d.projetos.at(-1)
  d = c.definirEtapas(d, p.missoes[0].id, [{ nome: 'Etapa', peso: 100, prioridade: 0 }], agora)
  const m = d.projetos.at(-1).missoes[0]
  return { d, p: p.id, m: m.id, atividade: { projetoId: p.id, missaoId: m.id, etapaId: m.etapas[0].id } }
}
const projeto = (d, id) => d.projetos.find((p) => p.id === id)
const comMissao = (d, projetoId, nome, prazo, agora = HOJE, prioridade = 0) => c.criarMissao(d, projetoId, { nome, prazo, prioridade }, agora)

test('projeto não é cadastrado sem a primeira missão, nem pela metade', () => {
  const d = dadosIniciais()
  const base = { nome: 'P', prazo: '2026-12-22' }
  assert.throws(() => c.criarProjeto(d, { ...base, missao: { nome: '  ', prioridade: 0, prazo: '2026-12-20' } }, HOJE), regra('nome da missão'))
  assert.throws(() => c.criarProjeto(d, { ...base, missao: { nome: 'M', prioridade: 9, prazo: '2026-12-20' } }, HOJE), regra('0 a 5'))
  assert.throws(() => c.criarProjeto(d, { ...base, missao: { nome: 'M', prioridade: 0, prazo: '' } }, HOJE), regra('prazo'))
  assert.throws(() => c.criarProjeto(d, { ...base, missao: { nome: 'M', prioridade: 0, prazo: '2026-12-23' } }, HOJE), regra('depois do projeto'))
  assert.deepEqual(d, dadosIniciais())
  const ok = c.criarProjeto(d, { ...base, missao: { nome: 'M', prioridade: 2, prazo: '2026-12-22' } }, HOJE)
  assert.deepEqual([ok.projetos.length, ok.projetos[0].missoes.length, ok.projetos[0].missoes[0].etapas.length], [1, 1, 0])
})

test('projeto antigo sem missões é preservado e não se conclui sozinho', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  x.d.projetos[0].missoes = []
  const lido = avaliar(interpretarDados(JSON.stringify(x.d)), HOJE)
  assert.deepEqual(lido.projetos[0].missoes, [])
  assert.equal(c.criarMissao(lido, x.p, { nome: 'Nova', prioridade: 0, prazo: '2026-12-22' }, HOJE).projetos[0].concluidoEm, null)
})

test('exclusão de missão exige justificativa; a última só sai com o projeto inteiro', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  assert.throws(() => c.excluirMissao(x.d, x.m, '   ', true, HOJE), regra('justificativa'))
  assert.throws(() => c.excluirMissao(x.d, x.m, 'tenho um motivo', true, HOJE), regra('única missão'))
  const concluida = c.alterarStatus(x.d, x.m, x.atividade.etapaId, 'concluida', { justificativa: 'ok' }, HOJE)
  assert.throws(() => c.excluirMissao(concluida, x.m, 'motivo', true, HOJE), regra('única missão'))
  const duas = comMissao(x.d, x.p, 'B', '2026-12-22')
  assert.throws(() => c.excluirMissao(duas, x.m, 'motivo', false, HOJE), regra('Confirme'))
  assert.deepEqual(c.excluirMissao(duas, x.m, 'motivo', true, HOJE).projetos[0].missoes.map((m) => m.nome), ['B'])
  assert.equal(c.excluirProjeto(x.d, x.p, 'cancelado', true, HOJE).projetos.length, 0)
})

test('excluir o projeto inteiro preserva as horas, os trechos e os nomes no Histórico', () => {
  const x = novo(dadosIniciais(), 'Templo', '2026-12-22', { missao: 'Fundação' })
  let d = s.iniciarSessao(x.d, { ...x.atividade, minutos: 300, execucao: 'a' }, HOJE)
  d = s.encerrarAoFechar(d, 'a', new Date(HOJE.getTime() + 5 * HORA))
  const depois = c.excluirProjeto(d, x.p, 'cancelado', true, dia('2026-12-02'))
  assert.equal(depois.projetos.length, 0)
  assert.deepEqual(depois.sessoes, d.sessoes)
  const resumo = s.resumoDoDia(depois, '2026-12-01', ref(dia('2026-12-02')))
  assert.equal(resumo.totalMs, 5 * HORA)
  assert.deepEqual([resumo.missoes[0].projeto, resumo.missoes[0].missao], ['Templo', 'Fundação'])
  assert.equal(s.tempoTotal(depois, ref(dia('2026-12-02'))), 5 * HORA)
  assert.ok(!depois.historico.some((e) => e.tipo === 'projeto-concluido'))
})

test('excluir o projeto da sessão em andamento não perde o tempo nem encerra a sessão', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  let d = s.iniciarSessao(x.d, { ...x.atividade, minutos: 60, execucao: 'a' }, HOJE)
  d = c.excluirProjeto(d, x.p, 'cancelado', true, new Date(HOJE.getTime() + HORA))
  assert.ok(s.sessaoAberta(d))
  d = s.encerrarAoFechar(d, 'a', new Date(HOJE.getTime() + 2 * HORA))
  assert.equal(d.sessoes[0].realizadaMs, 2 * HORA)
})

test('prazo da missão: antes e no mesmo dia valem; depois não, também no cadastro rápido e na edição', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  assert.doesNotThrow(() => comMissao(x.d, x.p, 'antes', '2026-12-21'))
  assert.doesNotThrow(() => comMissao(x.d, x.p, 'igual', '2026-12-22'))
  assert.throws(() => comMissao(x.d, x.p, 'depois', '2026-12-23'), regra('depois do projeto'))
  assert.throws(() => s.cadastrarMissaoRapida(x.d, x.p, { nome: 'r', prioridade: 0, prazo: '2026-12-23' }, [], HOJE), regra('depois do projeto'))
  assert.throws(() => c.reagendarMissao(x.d, x.m, '2026-12-23', 'motivo', HOJE), regra('depois do projeto'))
  assert.throws(() => c.reagendarMissao(x.d, x.m, '2026-12-20', '  ', HOJE), regra('justificativa'))
  assert.equal(c.reagendarMissao(x.d, x.m, '2026-12-20', 'motivo', HOJE).projetos[0].missoes[0].prazo, '2026-12-20')
})

test('antecipar o projeto informa as missões que impedem e não mexe nelas', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22', { missao: 'Contrato' })
  const d = comMissao(x.d, x.p, 'Concept', '2026-12-15')
  assert.throws(() => c.reagendarProjeto(d, x.p, '2026-12-18', ' ', HOJE), regra('justificativa'))
  assert.throws(
    () => c.reagendarProjeto(d, x.p, '2026-12-18', 'motivo', HOJE),
    (e) => e.message.includes('"Contrato" (22/12/2026)') && !e.message.includes('Concept'),
  )
  const antecipado = c.reagendarProjeto(c.reagendarMissao(d, x.m, '2026-12-18', 'junto', HOJE), x.p, '2026-12-18', 'motivo', HOJE)
  assert.deepEqual(antecipado.projetos[0].missoes.map((m) => m.prazo), ['2026-12-18', '2026-12-15'])
})

test('registro antigo com missão depois do projeto é lido sem alteração e pode melhorar', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  x.d.projetos[0].missoes[0].prazo = '2027-01-10'
  const lido = avaliar(interpretarDados(JSON.stringify(x.d)), HOJE)
  assert.equal(lido.projetos[0].missoes[0].prazo, '2027-01-10')
  assert.equal(c.reagendarProjeto(lido, x.p, '2026-12-30', 'prorrogado', HOJE).projetos[0].prazo, '2026-12-30')
})

test('reagendar durante o bloqueio não remove o bloqueio', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-05')
  const d = c.reagendarProjeto(x.d, x.p, '2026-12-30', 'adiado', dia('2026-12-07'))
  assert.equal(situacaoDoBloqueio(d).autorizado.id, x.p)
})

test('pesos personalizados e prioridades P0 a P5 ponderam o projeto (80% P0 + 20% P5 = 71,43%)', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22', { missao: 'A' })
  let d = comMissao(x.d, x.p, 'B', '2026-12-22', HOJE, 5)
  d = c.alterarStatus(d, x.m, x.atividade.etapaId, 'implementacao', { justificativa: 'j' }, HOJE)
  const b = projeto(d, x.p).missoes[1].id
  d = c.definirEtapas(d, b, [{ nome: 'u', peso: 100, prioridade: 0 }], HOJE)
  d = c.alterarStatus(d, b, projeto(d, x.p).missoes[1].etapas[0].id, 'planejamento', {}, HOJE)
  assert.equal(percentual(progressoDoProjeto(projeto(d, x.p))), '71%')
  assert.ok(Math.abs(progressoDoProjeto(projeto(d, x.p)) - 500 / 7) < 1e-9)
  const pesos = comMissao(x.d, x.p, 'C', '2026-12-22')
  const c2 = projeto(pesos, x.p).missoes[1].id
  const definida = c.definirEtapas(pesos, c2, [{ nome: 'a', peso: 70, prioridade: 0 }, { nome: 'b', peso: 30, prioridade: 0 }], HOJE)
  const [a] = projeto(definida, x.p).missoes[1].etapas
  assert.equal(progressoDaMissao(projeto(c.alterarStatus(definida, c2, a.id, 'planejamento', {}, HOJE), x.p).missoes[1]), 14)
})

test('o bloqueio começa à meia-noite local do dia seguinte', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  assert.equal(situacaoDoBloqueio(avaliar(x.d, dia('2026-12-22', '23:59:59'))).ativo, false)
  assert.equal(situacaoDoBloqueio(avaliar(x.d, dia('2026-12-23', '00:00:00'))).ativo, true)
})

test('atraso durante a sessão não a interrompe; a sessão seguinte vai para o projeto atrasado', () => {
  const atrasado = novo(dadosIniciais(), 'Vence', '2026-12-22')
  const outro = novo(atrasado.d, 'Outro', '2026-12-31')
  const inicio = dia('2026-12-22', '23:00:00')
  let d = s.iniciarSessao(outro.d, { ...outro.atividade, minutos: 120, execucao: 'a' }, inicio)
  const antes = d.sessoes[0]
  d = avaliar(d, dia('2026-12-23', '00:30:00'))
  assert.equal(situacaoDoBloqueio(d).autorizado.id, atrasado.p)
  assert.deepEqual(d.sessoes[0], antes)
  d = s.encerrarAoFechar(d, 'a', dia('2026-12-23', '01:00:00'))
  assert.equal(d.sessoes[0].realizadaMs, 2 * HORA)
  const manha = dia('2026-12-23', '09:00:00')
  assert.throws(() => s.iniciarSessao(d, { ...outro.atividade, minutos: 30, execucao: 'a' }, manha), regra('Vence'))
  assert.equal(s.iniciarSessao(d, { ...atrasado.atividade, minutos: 30, execucao: 'a' }, manha).sessoes.length, 2)
})

test('vários atrasados: o mais antigo primeiro; empate é escolhido; resolver libera o seguinte', () => {
  const a = novo(dadosIniciais(), 'A', '2026-12-05')
  const b = novo(a.d, 'B', '2026-12-10')
  const e = novo(b.d, 'Empate', '2026-12-05')
  const agora = dia('2026-12-12')
  let d = avaliar(e.d, agora)
  assert.deepEqual(situacaoDoBloqueio(d).empatados.map((p) => p.nome).sort(), ['A', 'Empate'])
  for (const x of [a, b, e]) assert.equal(podeExecutar(d, x.p), false)
  d = c.escolherProjetoBloqueado(d, e.p, agora)
  assert.equal(situacaoDoBloqueio(d).autorizado.id, e.p)
  d = c.alterarStatus(d, e.m, e.atividade.etapaId, 'concluida', { justificativa: 'j' }, agora)
  assert.equal(situacaoDoBloqueio(d).autorizado.id, a.p)
  d = c.alterarStatus(d, a.m, a.atividade.etapaId, 'concluida', { justificativa: 'j' }, agora)
  assert.equal(situacaoDoBloqueio(d).autorizado.id, b.p)
  d = c.alterarStatus(d, b.m, b.atividade.etapaId, 'concluida', { justificativa: 'j' }, agora)
  assert.equal(situacaoDoBloqueio(d).ativo, false)
})

test('missão atrasada isolada aparece atrasada sem bloquear', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-31', { prazoDaMissao: '2026-12-02' })
  const d = avaliar(x.d, dia('2026-12-10'))
  assert.equal(situacaoDaMissao(d.projetos[0].missoes[0], dia('2026-12-10')), 'vencido')
  assert.equal(situacaoDoBloqueio(d).ativo, false)
})

test('suspensão: o intervalo sai da contagem e a mesma sessão continua, sem duplicar', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  const inicio = HOJE.getTime()
  const aberta = s.iniciarSessao(x.d, { ...x.atividade, minutos: 60, execucao: 'a' }, HOJE)
  const d = s.descontarSuspensao(aberta, 'a', inicio + HORA, inicio + 9 * HORA)
  assert.equal(d.sessoes.length, 1)
  const [sessao] = d.sessoes
  assert.equal(sessao.id, aberta.sessoes[0].id)
  assert.equal(sessao.planejadaMs, aberta.sessoes[0].planejadaMs)
  assert.deepEqual(sessao.trechos.map((t) => [t.projetoId, t.missaoId, t.etapaId]), Array(2).fill([x.p, x.m, x.atividade.etapaId]))
  assert.equal(s.duracaoDaSessao(sessao, ref(new Date(inicio + 10 * HORA))), 2 * HORA)
  const fim = s.encerrarAoFechar(d, 'a', new Date(inicio + 10 * HORA))
  assert.equal(fim.sessoes[0].realizadaMs, 2 * HORA)
  assert.equal(s.resumoDoDia(fim, '2026-12-01', ref(new Date(inicio + 10 * HORA))).totalMs, 2 * HORA)
})

test('suspensão atravessando a meia-noite não soma horas a nenhum dos dois dias', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  const inicio = dia('2026-12-01', '23:00:00')
  let d = s.iniciarSessao(x.d, { ...x.atividade, minutos: 60, execucao: 'a' }, inicio)
  d = s.descontarSuspensao(d, 'a', dia('2026-12-01', '23:30:00').getTime(), dia('2026-12-02', '08:00:00').getTime())
  d = s.encerrarAoFechar(d, 'a', dia('2026-12-02', '08:15:00'))
  const totais = s.totaisPorDia(d, ref(dia('2026-12-02')))
  assert.deepEqual([totais.get('2026-12-01'), totais.get('2026-12-02')], [HORA / 2, HORA / 4])
})

test('suspensão sem sessão, de outra execução ou anterior à sessão não muda nada', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  const t = HOJE.getTime()
  assert.equal(s.descontarSuspensao(x.d, 'a', t, t + HORA), x.d)
  const d = s.iniciarSessao(x.d, { ...x.atividade, minutos: 60, execucao: 'a' }, HOJE)
  assert.equal(s.descontarSuspensao(d, 'outra', t, t + HORA), d)
  assert.equal(s.descontarSuspensao(d, 'a', t - 2 * HORA, t - HORA), d)
})

test('encerrar ao sair acontece uma única vez', () => {
  const x = novo(dadosIniciais(), 'P', '2026-12-22')
  const d = s.iniciarSessao(x.d, { ...x.atividade, minutos: 60, execucao: 'a' }, HOJE)
  const fim = s.encerrarAoFechar(d, 'a', new Date(HOJE.getTime() + HORA))
  assert.equal(s.encerrarAoFechar(fim, 'a', new Date(HOJE.getTime() + 2 * HORA)), fim)
  assert.equal(s.sessaoAberta(fim), null)
})
