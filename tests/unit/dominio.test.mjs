import { dataDe, semanaDe } from '../../src/dominio/datas.ts'
// Regras de negócio do Bloco B, direto na camada de domínio (sem Electron nem interface).
import assert from 'node:assert/strict'
import test from 'node:test'
import { avaliar, podeExecutar, situacaoDoBloqueio } from '../../src/dominio/bloqueio.ts'
import {
  exibirMissao,
  exibirProjeto,
  multiplicador,
  progressoDaMissao,
  progressoDoProjeto,
  progressoGeral,
  situacaoDaMissao,
  situacaoDoProjeto,
} from '../../src/dominio/calculos.ts'
import * as c from '../../src/dominio/comandos.ts'
import { missoesPendentes, prazosEmDestaque, resumoInicial } from '../../src/dominio/consultas.ts'
import { carregarDados, interpretarDados } from '../../src/dominio/persistencia.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'

const dia = (data) => new Date(`${data}T12:00:00`)
const HOJE = dia('2026-12-01')

/** Cria um projeto com uma missão e etapas; devolve os dados e os ids. */
function cenario({ dados = dadosIniciais(), projeto = 'P', prazo = '2026-12-22', missao = 'M', prioridade = 0, pesos = [100], agora = HOJE, prazoDaMissao = prazo } = {}) {
  let d = c.criarProjeto(dados, { nome: projeto, prazo, missao: { nome: missao, prioridade, prazo: prazoDaMissao } }, agora)
  const p = d.projetos.at(-1)
  const m = d.projetos.at(-1).missoes.at(-1)
  d = c.definirEtapas(d, m.id, pesos.map((peso, i) => ({ nome: `E${i + 1}`, peso, prioridade: 0 })), agora)
  return { d, p: p.id, m: m.id, e: d.projetos.at(-1).missoes.at(-1).etapas.map((x) => x.id) }
}
const missao = (d, id) => d.projetos.flatMap((p) => p.missoes).find((m) => m.id === id)
const projeto = (d, id) => d.projetos.find((p) => p.id === id)
/** Avança uma etapa estado a estado até `ate`. */
function avancar(d, m, e, ate, agora = HOJE) {
  const ordem = ['nao-iniciada', 'planejamento', 'desenvolvimento', 'review', 'implementacao', 'concluida']
  let atual = ordem.indexOf(missao(d, m).etapas.find((x) => x.id === e).status)
  while (atual < ordem.indexOf(ate)) d = c.alterarStatus(d, m, e, ordem[++atual], {}, agora)
  return d
}
const concluirTudo = (d, m, etapas, agora = HOJE) => etapas.reduce((acc, e) => avancar(acc, m, e, 'concluida', agora), d)
const regra = (texto) => (erro) => erro instanceof c.ErroDeRegra && erro.message.includes(texto)

test('soma dos pesos precisa ser exatamente 100%', () => {
  const { d, m } = cenario()
  const etapas = (pesos) => pesos.map((peso, i) => ({ nome: `E${i}`, peso, prioridade: 0 }))
  assert.throws(() => c.definirEtapas(d, m, etapas([50, 40]), HOJE), regra('100%'))
  assert.throws(() => c.definirEtapas(d, m, etapas([60, 60]), HOJE), regra('100%'))
  assert.throws(() => c.definirEtapas(d, m, etapas([100, 0]), HOJE), regra('maior que zero'))
  assert.doesNotThrow(() => c.definirEtapas(d, m, etapas([33.33, 33.33, 33.34]), HOJE))
})

test('missão exige projeto, prazo, nome e prioridade de 0 a 5', () => {
  const { d, p } = cenario()
  assert.throws(() => c.criarMissao(d, 'inexistente', { nome: 'x', prioridade: 0, prazo: '2026-12-10' }, HOJE), regra('Projeto não encontrado'))
  assert.throws(() => c.criarMissao(d, p, { nome: 'x', prioridade: 0, prazo: '' }, HOJE), regra('prazo'))
  assert.throws(() => c.criarMissao(d, p, { nome: 'x', prioridade: 6, prazo: '2026-12-10' }, HOJE), regra('0 a 5'))
  assert.throws(() => c.criarProjeto(d, { nome: ' ', prazo: '2026-12-10' }, HOJE), regra('nome'))
})

test('exemplo de referência: Desenvolvimento de 50% em desenvolvimento contribui com 20 pontos', () => {
  const x = cenario({ pesos: [10, 50, 20, 20] })
  const d = avancar(x.d, x.m, x.e[1], 'desenvolvimento')
  assert.equal(progressoDaMissao(missao(d, x.m)), 20)
})

test('cálculo progressivo por estado', () => {
  const x = cenario()
  let d = x.d
  for (const [status, esperado] of [['planejamento', 20], ['desenvolvimento', 40], ['review', 60], ['implementacao', 80]]) {
    d = c.alterarStatus(d, x.m, x.e[0], status, {}, HOJE)
    assert.equal(progressoDaMissao(missao(d, x.m)), esperado)
  }
  d = c.alterarStatus(d, x.m, x.e[0], 'concluida', {}, HOJE)
  assert.equal(exibirMissao(missao(d, x.m)), 'Concluída')
})

test('multiplicadores e médias ponderadas (geral só pendentes; projeto inclui concluídas)', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(multiplicador), [6, 5, 4, 3, 2, 1])
  const a = cenario({ prioridade: 0 })
  let d = c.criarMissao(a.d, a.p, { nome: 'B', prioridade: 5, prazo: '2026-12-22' }, HOJE)
  const b = projeto(d, a.p).missoes[1].id
  d = c.definirEtapas(d, b, [{ nome: 'u', peso: 100, prioridade: 0 }], HOJE)
  d = avancar(d, a.m, a.e[0], 'desenvolvimento') // A = 40, peso 6; B = 0, peso 1
  assert.ok(Math.abs(progressoGeral(d) - (40 * 6) / 7) < 1e-9)
  d = concluirTudo(d, b, [missao(d, b).etapas[0].id]) // B concluída sai do geral, fica no projeto
  assert.equal(progressoGeral(d), 40)
  assert.ok(Math.abs(progressoDoProjeto(projeto(d, a.p)) - (40 * 6 + 100) / 7) < 1e-9)
})

test('empate de prioridade: ordem manual, sem reordenar por status', () => {
  const a = cenario({ missao: 'A' })
  let d = c.criarMissao(a.d, a.p, { nome: 'B', prioridade: 0, prazo: '2026-12-22' }, HOJE)
  const nomes = (x) => missoesPendentes(x).map((i) => i.missao.nome).join('')
  assert.equal(nomes(d), 'AB')
  const b = projeto(d, a.p).missoes[1].id
  d = c.moverMissao(d, b, -1, HOJE)
  assert.equal(nomes(d), 'BA')
  d = avancar(d, a.m, a.e[0], 'review')
  assert.equal(nomes(d), 'BA')
})

test('ordem manual das etapas de mesma prioridade', () => {
  const x = cenario({ pesos: [50, 50] })
  const d = c.moverEtapa(x.d, x.m, x.e[1], -1, HOJE)
  const [p, s] = [...missao(d, x.m).etapas].sort((a, b) => a.ordem - b.ordem)
  assert.equal(p.id, x.e[1])
  assert.equal(s.id, x.e[0])
})

test('início automático e bloqueio estrutural, que permanece após reabertura', () => {
  const x = cenario()
  assert.equal(missao(x.d, x.m).iniciadaEm, null)
  let d = c.alterarStatus(x.d, x.m, x.e[0], 'planejamento', {}, HOJE)
  assert.ok(missao(d, x.m).iniciadaEm)
  assert.equal(d.historico.filter((e) => e.tipo === 'missao-iniciada').length, 1)
  const editar = () => c.definirEtapas(d, x.m, [{ nome: 'n', peso: 100, prioridade: 0 }], HOJE)
  assert.throws(editar, regra('Missão iniciada'))
  d = concluirTudo(d, x.m, x.e)
  d = c.reabrirMissao(d, x.m, 'ajuste', [{ etapaId: x.e[0], status: 'desenvolvimento' }], HOJE)
  assert.throws(editar, regra('Missão iniciada'))
})

test('transições sequenciais, saltos com justificativa e registro dos estados ignorados', () => {
  const x = cenario()
  assert.throws(() => c.alterarStatus(x.d, x.m, x.e[0], 'review', {}, HOJE), regra('justificativa'))
  const d = c.alterarStatus(x.d, x.m, x.e[0], 'review', { justificativa: 'já planejado' }, HOJE)
  const ev = d.historico.find((e) => e.tipo === 'status')
  assert.deepEqual(ev.estadosIgnorados, ['Em planejamento', 'Em desenvolvimento'])
  assert.equal(ev.justificativa, 'já planejado')
  assert.ok(missao(d, x.m).iniciadaEm, 'saltar direto também inicia a missão')
})

test('regressão recalcula e gera observação automática; a manual é opcional', () => {
  const x = cenario()
  let d = avancar(x.d, x.m, x.e[0], 'review')
  d = c.alterarStatus(d, x.m, x.e[0], 'planejamento', { observacao: 'voltou' }, HOJE)
  const ev = d.historico.at(-1)
  assert.equal(progressoDaMissao(missao(d, x.m)), 20)
  assert.match(ev.observacaoAutomatica, /Regressão/)
  assert.equal(ev.observacao, 'voltou')
  assert.deepEqual(ev.impacto, { antes: 60, depois: 20 })
})

test('projeto não vazio conclui sozinho; projeto vazio não', () => {
  const x = cenario()
  let d = c.criarProjeto(x.d, { nome: 'Vazio', prazo: '2026-12-30', missao: { nome: 'x', prioridade: 0, prazo: '2026-12-30' } }, HOJE)
  d.projetos[1].missoes = [] // registro antigo, anterior à primeira missão obrigatória
  d = concluirTudo(d, x.m, x.e)
  assert.ok(projeto(d, x.p).concluidoEm)
  assert.equal(exibirProjeto(projeto(d, x.p)), 'Concluído')
  assert.equal(d.projetos[1].concluidoEm, null)
  assert.throws(() => c.criarMissao(d, x.p, { nome: 'n', prioridade: 0, prazo: '2026-12-30' }, HOJE), regra('reabertura'))
})

test('reabertura de missão: 50% em desenvolvimento devolve 70% e reativa o projeto', () => {
  const x = cenario({ pesos: [50, 50] })
  let d = concluirTudo(x.d, x.m, x.e)
  assert.throws(() => c.alterarStatus(d, x.m, x.e[0], 'review', {}, HOJE), regra('Histórico'))
  assert.throws(() => c.reabrirMissao(d, x.m, '', [{ etapaId: x.e[0], status: 'desenvolvimento' }], HOJE), regra('justificativa'))
  assert.throws(() => c.reabrirMissao(d, x.m, 'j', [], HOJE), regra('ao menos uma'))
  d = c.reabrirMissao(d, x.m, 'correção', [{ etapaId: x.e[0], status: 'desenvolvimento' }], HOJE)
  assert.equal(progressoDaMissao(missao(d, x.m)), 70)
  assert.equal(missao(d, x.m).etapas[1].status, 'concluida')
  assert.equal(projeto(d, x.p).concluidoEm, null)
  assert.ok(d.historico.some((e) => e.tipo === 'missao-concluida'), 'a conclusão anterior é preservada')
})

test('reabertura de projeto com nova missão é uma única operação', () => {
  const x = cenario()
  let d = concluirTudo(x.d, x.m, x.e)
  assert.throws(() => c.reabrirProjetoComMissao(d, x.p, '', { nome: 'N', prioridade: 1, prazo: '2026-12-30' }, HOJE), regra('justificativa'))
  assert.throws(() => c.reabrirProjetoComMissao(d, x.p, 'j', { nome: '', prioridade: 1, prazo: '2026-12-30' }, HOJE), regra('nome'))
  assert.ok(projeto(d, x.p).concluidoEm, 'falha não reabre nada')
  assert.throws(() => c.reabrirProjetoComMissao(d, x.p, 'j', { nome: 'N', prioridade: 1, prazo: '2026-12-30' }, HOJE), regra('depois do projeto'))
  d = c.reabrirProjetoComMissao(d, x.p, 'nova entrega', { nome: 'N', prioridade: 1, prazo: '2026-12-22' }, HOJE)
  assert.equal(projeto(d, x.p).concluidoEm, null)
  assert.equal(projeto(d, x.p).missoes.length, 2)
})

test('alerta começa cinco dias corridos antes; vencimento não muda prioridade nem progresso', () => {
  const x = cenario({ prazo: '2026-12-22' })
  const s = (data) => situacaoDaMissao(missao(x.d, x.m), dia(data))
  assert.deepEqual(['2026-12-16', '2026-12-17', '2026-12-21', '2026-12-22', '2026-12-23'].map(s), ['no-prazo', 'proximo', 'proximo', 'hoje', 'vencido'])
  const d = avaliar(x.d, dia('2026-12-28'))
  assert.equal(missao(d, x.m).prioridade, 0)
  assert.equal(progressoDaMissao(missao(d, x.m)), 0)
})

test('tabela de referência do backlog: 22 último dia, 23 backlog e bloqueio, 24 atraso, 25 crítico', () => {
  const x = cenario({ prazo: '2026-12-22' })
  const em = (data) => {
    const d = avaliar(x.d, dia(data))
    return [situacaoDoProjeto(projeto(d, x.p), dia(data)), situacaoDoBloqueio(d).ativo]
  }
  assert.deepEqual(em('2026-12-22'), ['hoje', false])
  assert.deepEqual(em('2026-12-23'), ['backlog', true])
  assert.deepEqual(em('2026-12-24'), ['atrasado', true])
  assert.deepEqual(em('2026-12-25'), ['critico', true])
  assert.equal(projeto(avaliar(x.d, dia('2026-12-23')), x.p).bloqueio.desde, '2026-12-23')
})

test('missão atrasada em projeto no prazo não gera bloqueio', () => {
  const x = cenario({ prazo: '2026-12-31', prazoDaMissao: '2026-12-10' })
  const d = avaliar(x.d, dia('2026-12-20'))
  assert.equal(situacaoDoBloqueio(d).ativo, false)
  assert.equal(d.historico.filter((e) => e.tipo === 'atraso').length, 1)
  assert.equal(avaliar(d, dia('2026-12-21')), d, 'o atraso é registrado uma única vez')
})

test('bloqueio impede execução alheia, mas permite preparar trabalho novo', () => {
  const atrasado = cenario({ prazo: '2026-12-05', projeto: 'Atrasado' })
  const outro = cenario({ dados: atrasado.d, prazo: '2026-12-31', projeto: 'Outro' })
  const agora = dia('2026-12-07')
  let d = avaliar(outro.d, agora)
  assert.equal(podeExecutar(d, outro.p), false)
  assert.throws(() => c.alterarStatus(d, outro.m, outro.e[0], 'planejamento', {}, agora), regra('bloqueada'))
  d = c.criarProjeto(d, { nome: 'Novo', prazo: '2027-01-10', missao: { nome: 'n', prioridade: 0, prazo: '2027-01-10' } }, agora)
  d = c.criarMissao(d, outro.p, { nome: 'Preparada', prioridade: 2, prazo: '2026-12-31' }, agora)
  const nova = projeto(d, outro.p).missoes[1].id
  d = c.definirEtapas(d, nova, [{ nome: 'a', peso: 100, prioridade: 0 }], agora)
  assert.equal(missao(d, nova).etapas[0].status, 'nao-iniciada')
  assert.throws(() => c.alterarStatus(d, nova, missao(d, nova).etapas[0].id, 'planejamento', {}, agora), regra('bloqueada'))
  // Conclusão tardia continua possível no projeto autorizado e libera os demais.
  d = concluirTudo(d, atrasado.m, atrasado.e, agora)
  assert.ok(projeto(d, atrasado.p).concluidoEm)
  assert.equal(situacaoDoBloqueio(d).ativo, false)
  assert.ok(d.historico.some((e) => e.titulo.includes('concluído com atraso')))
  assert.equal(projeto(d, atrasado.p).prazoOriginal, '2026-12-05')
})

test('bloqueio também impede reabrir missão de outro projeto', () => {
  const pronto = cenario({ prazo: '2026-12-31', projeto: 'Pronto' })
  const feito = concluirTudo(pronto.d, pronto.m, pronto.e)
  const atrasado = cenario({ dados: feito, prazo: '2026-12-05' })
  const agora = dia('2026-12-07')
  assert.throws(() => c.reabrirMissao(atrasado.d, pronto.m, 'j', [{ etapaId: pronto.e[0], status: 'review' }], agora), regra('bloqueada'))
})

test('atrasos simultâneos: o prazo mais antigo primeiro; liberação sequencial', () => {
  const a = cenario({ prazo: '2026-12-08', projeto: 'Recente' })
  const b = cenario({ dados: a.d, prazo: '2026-12-05', projeto: 'Antigo' })
  const agora = dia('2026-12-10')
  let d = avaliar(b.d, agora)
  assert.equal(situacaoDoBloqueio(d).autorizado.id, b.p)
  assert.throws(() => c.alterarStatus(d, a.m, a.e[0], 'planejamento', {}, agora), regra('Antigo'))
  d = concluirTudo(d, b.m, b.e, agora)
  assert.equal(situacaoDoBloqueio(d).autorizado.id, a.p)
  assert.equal(missao(d, a.m).prioridade, 0)
})

test('empate de datas exige escolha manual', () => {
  const a = cenario({ prazo: '2026-12-05', projeto: 'A' })
  const b = cenario({ dados: a.d, prazo: '2026-12-05', projeto: 'B' })
  const agora = dia('2026-12-07')
  let d = avaliar(b.d, agora)
  assert.equal(situacaoDoBloqueio(d).autorizado, null)
  assert.equal(situacaoDoBloqueio(d).empatados.length, 2)
  assert.throws(() => c.alterarStatus(d, a.m, a.e[0], 'planejamento', {}, agora), regra('empatados'))
  d = c.escolherProjetoBloqueado(d, b.p, agora)
  assert.equal(podeExecutar(d, b.p), true)
  assert.equal(podeExecutar(d, a.p), false)
})

test('reagendar exige justificativa, guarda o histórico e não remove o bloqueio', () => {
  const x = cenario({ prazo: '2026-12-05' })
  const agora = dia('2026-12-07')
  assert.throws(() => c.reagendarProjeto(x.d, x.p, '2026-12-30', ' ', agora), regra('justificativa'))
  // Mesmo sem avaliação prévia, o atraso é registrado antes de o prazo mudar.
  let d = c.reagendarProjeto(x.d, x.p, '2026-12-30', 'cliente adiou', agora)
  d = c.reagendarProjeto(d, x.p, '2027-01-15', 'novo adiamento', agora)
  const p = projeto(d, x.p)
  assert.equal(situacaoDoBloqueio(d).ativo, true)
  assert.equal(p.prazoOriginal, '2026-12-05')
  assert.deepEqual(p.reagendamentos.map((r) => [r.anterior, r.novo]), [['2026-12-05', '2026-12-30'], ['2026-12-30', '2027-01-15']])
})

test('exclusões: justificativa, confirmação, recálculo e apenas o registro administrativo', () => {
  const a = cenario({ prazo: '2026-12-05', projeto: 'Some' })
  const b = cenario({ dados: a.d, prazo: '2026-12-31', projeto: 'Fica' })
  const agora = dia('2026-12-07')
  let d = avancar(avaliar(b.d, agora), a.m, a.e[0], 'desenvolvimento', agora)
  assert.throws(() => c.excluirProjeto(d, a.p, '', true, agora), regra('justificativa'))
  assert.throws(() => c.excluirProjeto(d, a.p, 'j', false, agora), regra('Confirme'))
  d = c.excluirProjeto(d, a.p, 'cancelado', true, agora)
  assert.equal(d.projetos.length, 1)
  assert.equal(situacaoDoBloqueio(d).ativo, false)
  assert.equal(d.historico.some((e) => e.projetoId === a.p), false)
  assert.equal(progressoGeral(d), 0)
  assert.deepEqual(
    [d.exclusoes[0].nome, d.exclusoes[0].progresso, d.exclusoes[0].situacaoDoPrazo, d.exclusoes[0].justificativa],
    ['Some', 40, 'Atrasado', 'cancelado'],
  )
})

test('excluir a última missão pendente conclui o projeto; a única missão não pode ser excluída', () => {
  const a = cenario()
  let d = c.criarMissao(a.d, a.p, { nome: 'B', prioridade: 0, prazo: '2026-12-22' }, HOJE)
  d = concluirTudo(d, a.m, a.e)
  d = c.excluirMissao(d, projeto(d, a.p).missoes[1].id, 'j', true, HOJE)
  assert.ok(projeto(d, a.p).concluidoEm)
  assert.equal(d.exclusoes[0].projetoVinculado, 'P')
  const s = cenario()
  assert.throws(() => c.excluirMissao(s.d, s.m, 'j', true, HOJE), regra('única missão'))
})

test('prazos em destaque e resumo inicial', () => {
  const x = cenario({ prazo: '2026-12-22' })
  assert.equal(resumoInicial(x.d, HOJE).vazio, true)
  const r = resumoInicial(x.d, dia('2026-12-20'))
  assert.equal(r.proximos.length, 2)
  assert.equal(prazosEmDestaque(x.d, dia('2026-12-22')).every((i) => i.situacao === 'hoje'), true)
})

test('persistência: ida e volta preserva tudo; conteúdo desconhecido é recusado', () => {
  const x = cenario()
  const d = avancar(x.d, x.m, x.e[0], 'review')
  assert.deepEqual(interpretarDados(JSON.stringify(d)), JSON.parse(JSON.stringify(d)))
  assert.deepEqual(interpretarDados(null), dadosIniciais())
  assert.throws(() => interpretarDados('{'))
  assert.throws(() => interpretarDados('{"versao":2}'), /não reconhecido/)
})

test('uma reserva válida não substitui JSON de versão ou estrutura desconhecida', () => {
  const reserva = JSON.stringify(dadosIniciais())
  for (const texto of ['{"versao":2}', '{"versao":1}', 'null', '[]']) {
    assert.throws(() => carregarDados(texto, reserva))
  }
})

test('reserva só recupera principal ausente ou JSON quebrado e precisa ser válida', () => {
  const dados = dadosIniciais()
  const reserva = JSON.stringify(dados)
  for (const principal of [null, '{']) {
    assert.deepEqual(carregarDados(principal, reserva), dados)
    assert.throws(() => carregarDados(principal, '{"versao":2}'))
  }
  assert.throws(() => carregarDados('{', null))
  assert.deepEqual(carregarDados(reserva, '{'), dados)
  assert.deepEqual(carregarDados(null, null), dados)
})

test('a semana local inclui domingo e sábado e pode atravessar o ano', () => {
  const semana = ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']
  for (const dia of semana) assert.deepEqual(semanaDe(new Date(dia + 'T23:59:00')), semana)
  assert.equal(semanaDe(new Date(2027, 0, 3))[0], '2027-01-03')
})

test('o instante da conclusão é exibido na data local mesmo na virada do ano', () => {
  const iso = new Date(2026, 11, 31, 23, 59).toISOString()
  assert.equal(dataDe(new Date(iso)), '2026-12-31')
})
