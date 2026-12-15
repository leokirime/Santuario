// Testes de lógica do ambiente interno: navegação das sete telas e perfil único.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { PERFIL_PESSOAL } from '../../src/interno/perfil.ts'
import { TELA_INICIAL, TELAS, telaVizinha } from '../../src/interno/navegacao.ts'

const ordem = ['visao-geral', 'missoes', 'projetos', 'agenda', 'sessoes', 'historico', 'configuracoes']

test('há exatamente as sete telas aprovadas, na ordem da navegação', () => {
  assert.deepEqual(TELAS.map((t) => t.id), ordem)
  assert.equal(new Set(TELAS.map((t) => t.id)).size, 7)
  assert.equal(new Set(TELAS.map((t) => t.rotulo)).size, 7)
})

test('rótulos e ícones definidos para toda tela', () => {
  assert.deepEqual(TELAS.map((t) => t.rotulo), ['Visão Geral', 'Missões', 'Projetos', 'Agenda', 'Sessões', 'Histórico', 'Configurações'])
  for (const t of TELAS) assert.ok(t.icone && t.rotulo, `tela ${t.id} incompleta`)
})

test('o ambiente abre na Visão Geral', () => {
  assert.equal(TELA_INICIAL, 'visao-geral')
})

test('telaVizinha anda pela ordem e para nas pontas (sem dar a volta)', () => {
  assert.equal(telaVizinha('visao-geral', 1), 'missoes')
  assert.equal(telaVizinha('agenda', -1), 'projetos')
  assert.equal(telaVizinha('visao-geral', -1), 'visao-geral')
  assert.equal(telaVizinha('configuracoes', 1), 'configuracoes')
})

test('usuário único: perfil fixo de Kirime, tipo Pessoal', () => {
  assert.deepEqual({ ...PERFIL_PESSOAL }, { nome: 'Kirime', tipo: 'Pessoal', legenda: 'Perfil Ativo' })
})

test('o perfil exibido é só informação: sem botão, menu ou troca de conta no componente', () => {
  const fonte = readFileSync(new URL('../../src/interno/layout/PerfilPessoal.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(fonte, /onClick|<button|<select|<a\s|role="button"|aria-haspopup/)
})
