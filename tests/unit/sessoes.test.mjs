// Regras de sessões (Bloco C) direto na camada de domínio.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as c from '../../src/dominio/comandos.ts'
import { formatarDuracao, formatarRelogio } from '../../src/dominio/datas.ts'
import { interpretarDados } from '../../src/dominio/persistencia.ts'
import * as s from '../../src/dominio/sessoes.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'

const T0 = new Date('2026-12-01T09:00:00')
const min = (n, base = T0) => new Date(base.getTime() + n * 60_000)
const MIN = 60_000
const regra = (texto) => (erro) => erro instanceof c.ErroDeRegra && erro.message.includes(texto)
const ref = (agora, execucao = 'a', batimento = null) => ({ agora, execucao, batimento })

/** Um projeto com duas missões (Contrato e Concept), cada uma com uma etapa. */
function cenario(prazo = '2026-12-31') {
  let d = c.criarProjeto(dadosIniciais(), { nome: 'P', prazo, missao: { nome: 'Contrato', prioridade: 0, prazo } }, T0)
  const projetoId = d.projetos[0].id
  for (const nome of ['Contrato', 'Concept']) {
    if (nome !== 'Contrato') d = c.criarMissao(d, projetoId, { nome, prioridade: 0, prazo }, T0)
    d = c.definirEtapas(d, d.projetos[0].missoes.at(-1).id, [{ nome: `Etapa de ${nome}`, peso: 100, prioridade: 0 }], T0)
  }
  const [contrato, concept] = d.projetos[0].missoes.map((m) => ({ projetoId, missaoId: m.id, etapaId: m.etapas[0].id }))
  return { d, contrato, concept }
}
const iniciar = (d, atividade, minutos = 60, agora = T0, execucao = 'a') => s.iniciarSessao(d, { ...atividade, minutos, execucao }, agora)

test('sessão exige projeto, missão, etapa e duração: não há sessão livre', () => {
  const { d, contrato } = cenario()
  assert.throws(() => iniciar(d, { ...contrato, projetoId: '' }), regra('projeto'))
  assert.throws(() => iniciar(d, { ...contrato, missaoId: '' }), regra('missão'))
  assert.throws(() => iniciar(d, { ...contrato, etapaId: '' }), regra('etapa'))
  for (const minutos of [0, -5, 1.5, NaN]) assert.throws(() => iniciar(d, contrato, minutos), regra('duração'))
  assert.equal(iniciar(d, contrato, 45).sessoes[0].planejadaMs, 45 * MIN)
})

test('um único cronômetro: não há duas sessões abertas', () => {
  const { d, contrato, concept } = cenario()
  assert.throws(() => iniciar(iniciar(d, contrato), concept), regra('Já existe'))
})

test('exemplo obrigatório: 60 minutos, três trechos, duas missões (45 + 15)', () => {
  const { d, contrato, concept } = cenario()
  let x = iniciar(d, contrato)
  x = s.trocarAtividade(x, concept, 'a', min(20))
  x = s.trocarAtividade(x, contrato, 'a', min(35))
  x = s.encerrarAoFechar(x, 'a', min(60))
  const [sessao] = x.sessoes
  assert.equal(sessao.situacao, 'encerrada')
  assert.equal(sessao.realizadaMs, 60 * MIN)
  assert.deepEqual(sessao.trechos.map((t) => t.duracaoMs / MIN), [20, 15, 25])
  assert.equal(sessao.trechos[0].fim, sessao.trechos[1].inicio)
  assert.ok(sessao.trechos.every((t) => t.sessaoId === sessao.id && t.id))
  const resumo = s.resumoDoDia(x, '2026-12-01', ref(min(90)))
  assert.equal(resumo.totalMs, 60 * MIN)
  assert.deepEqual(resumo.missoes.map((m) => [m.missao, m.ms / MIN]), [['Contrato', 45], ['Concept', 15]])
})

test('o tempo não altera progresso, status, prioridade nem prazo', () => {
  const { d, contrato, concept } = cenario()
  const x = s.encerrarAoFechar(s.trocarAtividade(iniciar(d, contrato), concept, 'a', min(300)), 'a', min(600))
  assert.deepEqual(x.projetos, d.projetos)
  assert.deepEqual(x.historico, d.historico)
})

test('continua além da meta e registra o excedente', () => {
  const { d, contrato } = cenario()
  const x = iniciar(d, contrato, 25)
  assert.equal(s.duracaoDaSessao(x.sessoes[0], ref(min(40))), 40 * MIN)
  assert.equal(x.sessoes[0].situacao, 'ativa', 'nada encerra sozinho')
  assert.equal(s.encerrarAoFechar(x, 'a', min(40)).sessoes[0].excedenteMs, 15 * MIN)
})

test('encerramento antecipado guarda planejado e realizado; a próxima sessão começa do zero', () => {
  const { d, contrato } = cenario()
  let x = s.encerrarAoFechar(iniciar(d, contrato, 60), 'a', min(20))
  assert.deepEqual([x.sessoes[0].planejadaMs, x.sessoes[0].realizadaMs, x.sessoes[0].excedenteMs], [60 * MIN, 20 * MIN, 0])
  x = iniciar(x, contrato, 30, min(120), 'b')
  assert.equal(x.sessoes.length, 2)
  assert.equal(s.duracaoDaSessao(x.sessoes[1], ref(min(120), 'b')), 0)
  assert.equal(x.sessoes[1].planejadaMs, 30 * MIN)
})

test('troca: exige sessão, destino diferente e válido', () => {
  const { d, contrato, concept } = cenario()
  assert.throws(() => s.trocarAtividade(d, concept, 'a', T0), regra('Não há sessão'))
  const x = iniciar(d, contrato)
  assert.throws(() => s.trocarAtividade(x, contrato, 'a', min(1)), regra('atividade atual'))
  assert.throws(() => s.trocarAtividade(x, { ...concept, etapaId: 'x' }, 'a', min(1)), regra('etapa'))
})

test('interrupção: restaura o salvo, sem contar o período fechado nem duplicar', () => {
  const { d, contrato, concept } = cenario()
  let x = s.trocarAtividade(iniciar(d, contrato), concept, 'a', min(10))
  const id = x.sessoes[0].id
  const batimento = { sessaoId: id, instante: min(17).toISOString() }
  const volta = ref(min(500), 'b', batimento)
  assert.equal(s.foiInterrompida(x.sessoes[0], 'b'), true)
  assert.equal(s.duracaoDaSessao(x.sessoes[0], volta), 17 * MIN, 'antes de restaurar já não conta o fechado')
  assert.equal(s.encerrarAoFechar(x, 'b', min(500)), x, 'fechar sem decidir não encerra a sessão anterior')
  x = s.restaurarSessao(x, volta)
  assert.equal(x.sessoes.length, 1)
  assert.deepEqual(x.sessoes[0].trechos.map((t) => t.missao), ['Contrato', 'Concept', 'Concept'])
  assert.equal(x.sessoes[0].planejadaMs, 60 * MIN)
  assert.equal(s.duracaoDaSessao(x.sessoes[0], ref(min(503), 'b')), 20 * MIN)
  assert.equal(new Set(x.sessoes[0].trechos.map((t) => t.id)).size, 3)
  assert.throws(() => s.restaurarSessao(x, ref(min(504), 'b', batimento)), regra('Não há sessão'))
})

test('recusar a restauração mantém o tempo salvo como sessão interrompida', () => {
  const { d, contrato } = cenario()
  const x = iniciar(d, contrato)
  const batimento = { sessaoId: x.sessoes[0].id, instante: min(12).toISOString() }
  const [fim] = s.dispensarRestauracao(x, ref(min(900), 'b', batimento)).sessoes
  assert.deepEqual([fim.situacao, fim.realizadaMs], ['interrompida', 12 * MIN])
  // Sinal de vida de outra sessão é ignorado.
  const [semSinal] = s.dispensarRestauracao(x, ref(min(900), 'b', { sessaoId: 'outra', instante: min(12).toISOString() })).sessoes
  assert.equal(semSinal.realizadaMs, 0)
})

test('sessão que atravessa a meia-noite é repartida entre as datas sem ser encerrada', () => {
  const { d, contrato } = cenario()
  const x = iniciar(d, contrato, 120, new Date('2026-12-01T23:30:00'))
  const agora = ref(new Date('2026-12-02T00:45:00'))
  assert.deepEqual([...s.totaisPorDia(x, agora)], [['2026-12-01', 30 * MIN], ['2026-12-02', 45 * MIN]])
  assert.equal(x.sessoes[0].situacao, 'ativa')
  assert.equal(s.tempoTotal(x, agora), 75 * MIN)
})

const porData = (dados, agora) => [...s.totaisPorDia(dados, ref(agora))]
const dia = (texto) => new Date(texto)

test('iniciada antes da meia-noite e encerrada depois: uma sessão, repartida entre dois dias, meses e anos', () => {
  const { d, contrato } = cenario('2027-01-31')
  let x = iniciar(d, contrato, 25, dia('2026-12-31T23:50:00'))
  x = s.encerrarAoFechar(x, 'a', dia('2027-01-01T00:20:00'))
  assert.equal(x.sessoes.length, 1)
  assert.equal(x.sessoes[0].realizadaMs, 30 * MIN)
  assert.deepEqual(porData(x, dia('2027-01-02T12:00:00')), [['2026-12-31', 10 * MIN], ['2027-01-01', 20 * MIN]])
})

test('troca de missão dos dois lados da meia-noite: cada dia soma só o que aconteceu nele', () => {
  const { d, contrato, concept } = cenario()
  let x = iniciar(d, contrato, 60, dia('2026-12-01T23:40:00'))
  x = s.trocarAtividade(x, concept, 'a', dia('2026-12-01T23:55:00'))
  x = s.trocarAtividade(x, contrato, 'a', dia('2026-12-02T00:10:00'))
  x = s.encerrarAoFechar(x, 'a', dia('2026-12-02T00:25:00'))
  const fim = ref(dia('2026-12-02T12:00:00'))
  const missoes = (data) => s.resumoDoDia(x, data, fim).missoes.map((m) => [m.missao, m.ms / MIN])
  assert.deepEqual(missoes('2026-12-01'), [['Contrato', 15], ['Concept', 5]])
  assert.deepEqual(missoes('2026-12-02'), [['Contrato', 15], ['Concept', 10]])
})

test('suspensão que atravessa a meia-noite não conta em nenhum dos dois dias', () => {
  const { d, contrato } = cenario()
  let x = iniciar(d, contrato, 60, dia('2026-12-01T23:30:00'))
  x = s.descontarSuspensao(x, 'a', dia('2026-12-01T23:45:00').getTime(), dia('2026-12-02T00:30:00').getTime())
  x = s.encerrarAoFechar(x, 'a', dia('2026-12-02T00:45:00'))
  assert.deepEqual(porData(x, dia('2026-12-02T12:00:00')), [['2026-12-01', 15 * MIN], ['2026-12-02', 15 * MIN]])
})

test('queda antes da meia-noite e restauração no dia seguinte: o período desligado não entra', () => {
  const { d, contrato } = cenario()
  const x = iniciar(d, contrato, 60, dia('2026-12-01T23:40:00'))
  const batimento = { sessaoId: x.sessoes[0].id, instante: dia('2026-12-01T23:50:00').toISOString() }
  let y = s.restaurarSessao(x, ref(dia('2026-12-02T08:00:00'), 'b', batimento))
  y = s.encerrarAoFechar(y, 'b', dia('2026-12-02T08:05:00'))
  assert.equal(y.sessoes.length, 1)
  assert.deepEqual(porData(y, dia('2026-12-02T12:00:00')), [['2026-12-01', 10 * MIN], ['2026-12-02', 5 * MIN]])
})

test('as somas fecham exatamente, mesmo com instantes quebrados', () => {
  const { d, contrato, concept } = cenario()
  const quebrado = (seg) => new Date(T0.getTime() + seg * 1000 + 999)
  let x = iniciar(d, contrato, 60, quebrado(0))
  for (let i = 1; i <= 40; i++) x = s.trocarAtividade(x, i % 2 ? concept : contrato, 'a', quebrado(i * 7))
  x = s.encerrarAoFechar(x, 'a', quebrado(300))
  const resumo = s.resumoDoDia(x, '2026-12-01', ref(min(60)))
  assert.equal(x.sessoes[0].realizadaMs, 300_000)
  assert.equal(resumo.totalMs, 300_000)
  assert.equal(resumo.missoes.reduce((a, m) => a + m.ms, 0), 300_000)
  assert.equal(resumo.missoes.flatMap((m) => m.etapas).reduce((a, e) => a + e.ms, 0), 300_000)
})

test('bloqueio do Bloco B: sessão e troca só no projeto autorizado; cadastro rápido não contorna', () => {
  const { d, contrato } = cenario('2026-12-05')
  let x = c.criarProjeto(d, { nome: 'Outro', prazo: '2026-12-31', missao: { nome: 'x', prioridade: 0, prazo: '2026-12-31' } }, T0)
  const outro = x.projetos[1].id
  const agora = new Date('2026-12-07T09:00:00')
  x = s.cadastrarMissaoRapida(x, outro, { nome: 'Nova', prioridade: 1, prazo: '2026-12-31' }, [{ nome: 'u', peso: 100, prioridade: 0 }], agora)
  const nova = x.projetos[1].missoes.at(-1)
  const destino = { projetoId: outro, missaoId: nova.id, etapaId: nova.etapas[0].id }
  assert.throws(() => iniciar(x, destino, 30, agora), regra('bloqueada'))
  x = iniciar(x, contrato, 30, agora)
  assert.throws(() => s.trocarAtividade(x, destino, 'a', min(1, agora)), regra('bloqueada'))
  assert.equal(x.projetos[1].missoes.at(-1).etapas[0].status, 'nao-iniciada')
})

test('cadastro rápido: só em projeto existente, com as regras do Bloco B, tudo ou nada', () => {
  const { d, contrato } = cenario()
  const x = iniciar(d, contrato)
  const nova = { nome: 'R', prioridade: 2, prazo: '2026-12-20' }
  const etapa = (peso) => [{ nome: 'e', peso, prioridade: 0 }]
  assert.throws(() => s.cadastrarMissaoRapida(x, 'inexistente', nova, etapa(100), min(1)), regra('Projeto não encontrado'))
  assert.throws(() => s.cadastrarMissaoRapida(x, contrato.projetoId, nova, etapa(90), min(1)), regra('100%'))
  assert.throws(() => s.cadastrarMissaoRapida(x, contrato.projetoId, { ...nova, prazo: '' }, [], min(1)), regra('prazo'))
  assert.equal(x.projetos[0].missoes.length, 2, 'falha não deixa missão pela metade')
  const y = s.cadastrarMissaoRapida(x, contrato.projetoId, nova, etapa(100), min(1))
  assert.equal(y.projetos[0].missoes.length, 3)
  assert.deepEqual(y.sessoes, x.sessoes, 'a atividade só muda com a troca confirmada')
  assert.equal(y.projetos.length, 1)
})

test('excluir a missão não apaga o tempo já registrado', () => {
  const { d, contrato } = cenario()
  let x = s.encerrarAoFechar(iniciar(d, contrato), 'a', min(30))
  x = c.excluirMissao(x, contrato.missaoId, 'j', true, min(31))
  assert.equal(s.resumoDoDia(x, '2026-12-01', ref(min(40))).missoes[0].missao, 'Contrato')
})

test('dados do Bloco B (sem sessões) são carregados sem perda', () => {
  const { d } = cenario()
  const antigo = JSON.parse(JSON.stringify(d))
  delete antigo.sessoes
  delete antigo.agenda
  const lido = interpretarDados(JSON.stringify(antigo))
  assert.deepEqual(lido, { ...antigo, sessoes: [], agenda: { semanas: [], compromissos: [], folgas: [] } })
  assert.throws(() => interpretarDados(JSON.stringify({ ...antigo, sessoes: [{}] })), /não reconhecido/)
})

test('formatação só na apresentação', () => {
  assert.equal(formatarRelogio(3_723_000), '01:02:03')
  assert.equal(formatarDuracao(0), '0 s')
  assert.equal(formatarDuracao(4_500_000), '1 h 15 min')
  assert.equal(formatarDuracao(90_000), '1 min 30 s')
})
