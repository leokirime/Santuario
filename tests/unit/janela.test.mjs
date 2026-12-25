import assert from 'node:assert/strict'
import test from 'node:test'
import { atalhoDaJanela, registrarPonteDaJanela, restaurar } from '../../electron/janela.ts'

const tecla = (key, mais = {}) => ({ type: 'keyDown', key, isAutoRepeat: false, control: false, alt: false, shift: false, meta: false, ...mais })

test('F11 alterna; ESC só é da janela em tela cheia; repetição e combinações não agem', () => {
  assert.equal(atalhoDaJanela(tecla('F11'), false), 'alternar')
  assert.equal(atalhoDaJanela(tecla('F11'), true), 'alternar')
  assert.equal(atalhoDaJanela(tecla('Escape'), true), 'sair')
  assert.equal(atalhoDaJanela(tecla('Escape'), false), null, 'fora da tela cheia o ESC segue para os diálogos')
  assert.equal(atalhoDaJanela(tecla('F11', { isAutoRepeat: true }), false), 'engolir')
  assert.equal(atalhoDaJanela(tecla('F11', { type: 'keyUp' }), false), null)
  assert.equal(atalhoDaJanela(tecla('F4', { alt: true }), true), null, 'Alt+F4 é do Windows')
  assert.equal(atalhoDaJanela(tecla('F11', { control: true }), false), null)
})

const janelaFalsa = (estado) => {
  const feitos = []
  return {
    feitos,
    isMinimized: () => estado === 'minimizada',
    isFullScreen: () => estado === 'cheia',
    isMaximized: () => estado === 'maximizada',
    restore: () => feitos.push('restore'),
    setFullScreen: (v) => feitos.push(`cheia:${v}`),
    unmaximize: () => feitos.push('unmaximize'),
  }
}

test('restaurar desfaz um estado por vez', () => {
  for (const [estado, esperado] of [['minimizada', ['restore']], ['cheia', ['cheia:false']], ['maximizada', ['unmaximize']], ['normal', []]]) {
    const janela = janelaFalsa(estado)
    restaurar(janela)
    assert.deepEqual(janela.feitos, esperado, estado)
  }
})

test('a ponte recusa parâmetros e remetentes não autorizados, sem agir', () => {
  const canais = new Map()
  const janela = { minimizou: 0, minimize() { this.minimizou++ } }
  let autorizado = true
  registrarPonteDaJanela({ handle: (nome, fn) => canais.set(nome, fn) }, () => {
    if (!autorizado) throw new Error('Remetente não autorizado.')
    return janela
  })
  assert.deepEqual([...canais.keys()].sort(), ['alternar-tela-cheia', 'estado', 'fechar', 'maximizar', 'minimizar', 'restaurar'].map((n) => `janela:${n}`).sort())
  const minimizar = canais.get('janela:minimizar')
  assert.throws(() => minimizar({}, 'destroy'), /Parâmetros/)
  autorizado = false
  assert.throws(() => minimizar({}), /autorizado/)
  assert.equal(janela.minimizou, 0)
  autorizado = true
  minimizar({})
  assert.equal(janela.minimizou, 1)
})
