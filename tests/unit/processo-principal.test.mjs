// Gravação em disco e decisão de inicialização com o Windows (sem abrir o Electron).
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { gravarDados, lerDados } from '../../electron/dados.ts'
import { decidirInicializacao } from '../../electron/inicializacao.ts'
import { gravarBatimento, lerBatimento, sessaoEmAndamento } from '../../electron/sessao.ts'

const comPasta = (fn) => () => {
  const pasta = mkdtempSync(path.join(tmpdir(), 'santuario-unit-'))
  try {
    fn(pasta)
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
}
const v = (n) => JSON.stringify({ versao: 1, n })

test('grava, lê e mantém a versão anterior como reserva, sem deixar temporário', comPasta((pasta) => {
  assert.deepEqual(lerDados(pasta), { principal: null, reserva: null })
  gravarDados(pasta, v(1))
  gravarDados(pasta, v(2))
  assert.deepEqual(lerDados(pasta), { principal: v(2), reserva: v(1) })
  assert.deepEqual(readdirSync(pasta).sort(), ['dados.json', 'dados.json.bak'])
}))

test('recusa conteúdo inválido sem tocar no arquivo', comPasta((pasta) => {
  gravarDados(pasta, v(1))
  for (const ruim of ['{', '{"versao":2}', 42]) assert.throws(() => gravarDados(pasta, ruim))
  assert.equal(readFileSync(path.join(pasta, 'dados.json'), 'utf8'), v(1))
}))

test('arquivo principal corrompido é separado, não sobrescrito, e não estraga a reserva', comPasta((pasta) => {
  gravarDados(pasta, v(1))
  gravarDados(pasta, v(2))
  writeFileSync(path.join(pasta, 'dados.json'), '{quebrado')
  gravarDados(pasta, v(3))
  assert.deepEqual(lerDados(pasta), { principal: v(3), reserva: v(1) })
  const separado = readdirSync(pasta).find((f) => f.includes('corrompido'))
  assert.equal(readFileSync(path.join(pasta, separado), 'utf8'), '{quebrado')
}))

const base = { argumentos: ['electron', '.'], executavel: 'C:\\e\\electron.exe', pastaDoApp: 'C:\\meu app' }

test('inicialização automática: instalado registra sozinho; pelo projeto, só sob pedido', () => {
  assert.equal(decidirInicializacao({ ...base, empacotado: false }), null)
  assert.deepEqual(decidirInicializacao({ ...base, empacotado: true }), { ajustes: { openAtLogin: true }, encerrar: false })
  const ativar = decidirInicializacao({ ...base, empacotado: false, argumentos: ['--registrar-inicializacao'] })
  assert.deepEqual(ativar.ajustes, { openAtLogin: true, path: base.executavel, args: ['"C:\\meu app"'], name: 'Santuario' })
  assert.equal(ativar.encerrar, true)
  const remover = decidirInicializacao({ ...base, empacotado: false, argumentos: ['--remover-inicializacao'] })
  assert.equal(remover.ajustes.openAtLogin, false)
})

test('sinal de vida: só para a sessão aberta desta execução; arquivo ilegível é ignorado', comPasta((pasta) => {
  const texto = JSON.stringify({ sessoes: [{ id: 's1', situacao: 'encerrada', execucao: 'a' }, { id: 's2', situacao: 'ativa', execucao: 'a' }] })
  assert.equal(sessaoEmAndamento(texto, 'a'), 's2')
  assert.equal(sessaoEmAndamento(texto, 'b'), null)
  assert.equal(sessaoEmAndamento('{"versao":1}', 'a'), null)
  assert.equal(lerBatimento(pasta), null)
  gravarBatimento(pasta, 's2', new Date('2026-12-01T10:00:00Z'))
  assert.deepEqual(lerBatimento(pasta), { sessaoId: 's2', instante: '2026-12-01T10:00:00.000Z' })
  assert.deepEqual(readdirSync(pasta), ['sessao-batimento.json'])
  writeFileSync(path.join(pasta, 'sessao-batimento.json'), '{')
  assert.equal(lerBatimento(pasta), null)
}))

test('gravação não substitui versão futura nem a reserva em disco', comPasta((pasta) => {
  gravarDados(pasta, v(1))
  gravarDados(pasta, v(2))
  const futuro = '{"versao":2,"novosDados":[1,2,3]}'
  writeFileSync(path.join(pasta, 'dados.json'), futuro)
  assert.throws(() => gravarDados(pasta, v(3)), /versão desconhecida/)
  assert.deepEqual(lerDados(pasta), { principal: futuro, reserva: v(1) })
}))
