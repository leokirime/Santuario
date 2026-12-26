// Agenda: feriados, CLT, folgas, compromissos, metas semanais e revisão.
import assert from 'node:assert/strict'
import test from 'node:test'
import { situacaoDoBloqueio } from '../../src/dominio/bloqueio.ts'
import * as a from '../../src/dominio/agenda.ts'
import * as c from '../../src/dominio/comandos.ts'
import { semanaDe } from '../../src/dominio/datas.ts'
import { interpretarDados } from '../../src/dominio/persistencia.ts'
import * as s from '../../src/dominio/sessoes.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'

const dia = (data, hora = '12:00:00') => new Date(`${data}T${hora}`)
const DOMINGO = dia('2026-12-06')
const SEGUNDA = dia('2026-12-07')
const regra = (texto) => (erro) => erro instanceof c.ErroDeRegra && erro.message.includes(texto)
const HORA = 3_600_000
const ref = (agora) => ({ agora, execucao: 'a', batimento: null })

function comProjeto() {
  let d = c.criarProjeto(dadosIniciais(), { nome: 'Estudos', prazo: '2026-12-31', missao: { nome: 'M', prioridade: 0, prazo: '2026-12-31' } }, DOMINGO)
  d = c.definirEtapas(d, d.projetos[0].missoes[0].id, [{ nome: 'E', peso: 100, prioridade: 0 }], DOMINGO)
  const [p] = d.projetos
  return { d, p: p.id, atividade: { projetoId: p.id, missaoId: p.missoes[0].id, etapaId: p.missoes[0].etapas[0].id } }
}

test('feriados nacionais, inclusive a Paixão de Cristo; pontos facultativos não contam', () => {
  const de2027 = []
  for (let d = new Date(Date.UTC(2027, 0, 1)); d.getUTCFullYear() === 2027; d.setUTCDate(d.getUTCDate() + 1)) {
    const data = d.toISOString().slice(0, 10)
    if (a.feriadoNacional(data)) de2027.push(data.slice(5))
  }
  assert.deepEqual(de2027, ['01-01', '03-26', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'])
  assert.equal(a.feriadoNacional('2026-04-03'), 'Paixão de Cristo')
  assert.equal(a.feriadoNacional('2027-02-09'), null) // Carnaval
  assert.equal(a.feriadoNacional('2027-05-27'), null) // Corpus Christi
})

test('CLT de segunda a sexta, liberada em feriado nacional e folga', () => {
  const d = dadosIniciais()
  assert.deepEqual(semanaDe(dia('2026-12-23')).map((x) => a.temCLT(d, x)), [false, true, true, true, true, false, false])
  const folga = a.alternarFolga(d, '2026-12-22', dia('2026-12-23'))
  assert.equal(a.temCLT(folga, '2026-12-22'), false)
  assert.equal(a.temCLT(a.alternarFolga(folga, '2026-12-22', dia('2026-12-23')), '2026-12-22'), true)
  assert.throws(() => a.alternarFolga(d, '2026-12-26', dia('2026-12-23')), regra('segunda a sexta'))
  assert.throws(() => a.alternarFolga(d, '2027-01-05', dia('2026-12-23')), regra('semana atual'))
})

test('compromissos pessoais: nome e data, sem recorrência nem produtividade', () => {
  const x = comProjeto()
  const d = a.criarCompromisso(x.d, ' Academia ', '2026-12-10', SEGUNDA)
  assert.deepEqual(Object.keys(d.agenda.compromissos[0]).sort(), ['data', 'id', 'nome'])
  assert.equal(d.agenda.compromissos[0].nome, 'Academia')
  assert.deepEqual([d.sessoes, d.projetos, d.historico], [x.d.sessoes, x.d.projetos, x.d.historico])
  assert.throws(() => a.criarCompromisso(d, 'Academia', '2026-12-10', SEGUNDA), regra('já está'))
  assert.throws(() => a.criarCompromisso(d, '  ', '2026-12-10', SEGUNDA), regra('nome'))
  assert.throws(() => a.criarCompromisso(d, 'x', '2026-12-17', SEGUNDA), regra('semana atual'))
  assert.equal(a.excluirCompromisso(d, d.agenda.compromissos[0].id).agenda.compromissos.length, 0)
})

test('metas só no domingo, por projeto, e fixas depois de confirmadas', () => {
  const x = comProjeto()
  const metas = [{ projetoId: x.p, horas: 10 }]
  assert.throws(() => a.confirmarMetas(x.d, metas, SEGUNDA), regra('domingo'))
  assert.throws(() => a.confirmarMetas(x.d, [], DOMINGO), regra('ao menos um'))
  assert.throws(() => a.confirmarMetas(x.d, [{ projetoId: x.p, horas: 0 }], DOMINGO), regra('maior que zero'))
  assert.throws(() => a.confirmarMetas(x.d, [...metas, ...metas], DOMINGO), regra('única meta'))
  assert.throws(() => a.confirmarMetas(x.d, [{ projetoId: 'x', horas: 1 }], DOMINGO), regra('projeto ativo'))
  const d = a.confirmarMetas(x.d, metas, DOMINGO)
  assert.throws(() => a.confirmarMetas(d, [{ projetoId: x.p, horas: 1 }], dia('2026-12-06', '18:00:00')), regra('fixas'))
  assert.throws(() => a.marcarSemanaLivre(d, true, SEGUNDA), regra('metas confirmadas'))
  assert.equal(a.semanaPlanejada(d, '2026-12-06').metas[0].minutos, 600)
})

test('semana sem metas: agenda editável, "Semana livre" e nada copiado da anterior', () => {
  const x = comProjeto()
  let d = a.confirmarMetas(x.d, [{ projetoId: x.p, horas: 10 }], DOMINGO)
  const seguinte = dia('2026-12-14')
  assert.deepEqual(a.semanaPlanejada(d, '2026-12-13').metas, [])
  d = a.marcarSemanaLivre(d, true, seguinte)
  d = a.criarCompromisso(d, 'Imprevisto', '2026-12-16', seguinte)
  assert.equal(a.semanaPlanejada(d, '2026-12-13').livre, true)
  assert.equal(a.semanaPlanejada(a.marcarSemanaLivre(d, false, seguinte), '2026-12-13').livre, false)
})

test('revisão: 10 h planejadas e 7 h realizadas ficam registradas, sem dívida nem bloqueio', () => {
  const x = comProjeto()
  let d = a.confirmarMetas(x.d, [{ projetoId: x.p, horas: 10 }], DOMINGO)
  d = s.iniciarSessao(d, { ...x.atividade, minutos: 420, execucao: 'a' }, SEGUNDA)
  d = s.encerrarAoFechar(d, 'a', new Date(SEGUNDA.getTime() + 7 * HORA))
  const proximoDomingo = dia('2026-12-13')
  assert.deepEqual(a.resumoDaSemana(d, '2026-12-06', ref(proximoDomingo)), [
    { projetoId: x.p, projeto: 'Estudos', planejadoMs: 10 * HORA, realizadoMs: 7 * HORA },
  ])
  assert.deepEqual(a.resumoDaSemana(d, '2026-12-13', ref(proximoDomingo)), [])
  assert.equal(situacaoDoBloqueio(d).ativo, false)
  const semMeta = a.resumoDaSemana(c.excluirProjeto({ ...d, agenda: dadosIniciais().agenda }, x.p, 'j', true, proximoDomingo), '2026-12-06', ref(proximoDomingo))
  assert.deepEqual(semMeta, [{ projetoId: x.p, projeto: 'Estudos', planejadoMs: null, realizadoMs: 7 * HORA }])
})

test('arquivo anterior à Agenda é lido sem perda e a Agenda gravada volta igual', () => {
  const x = comProjeto()
  const antigo = JSON.parse(JSON.stringify(x.d))
  delete antigo.agenda
  assert.deepEqual(interpretarDados(JSON.stringify(antigo)).agenda, { semanas: [], compromissos: [], folgas: [] })
  const d = a.criarCompromisso(x.d, 'Academia', '2026-12-10', SEGUNDA)
  assert.deepEqual(interpretarDados(JSON.stringify(d)), d)
  assert.throws(() => interpretarDados(JSON.stringify({ ...antigo, agenda: {} })), /não reconhecido/)
})
