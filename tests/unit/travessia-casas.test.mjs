import assert from 'node:assert/strict'
import test from 'node:test'
import { DURACAO_CASAS_MS, matrizDaCamera, PONTO_DE_TROCA, quadro, retanguloDaArte } from '../../src/travessia/casas/camera.ts'

const passos = Array.from({ length: 1001 }, (_, i) => quadro(i / 1000))

test('a travessia dura os 5 s da referência', () => {
  assert.equal(DURACAO_CASAS_MS, 5000)
})

test('começa e termina transparente: o primeiro e o último quadro são as telas reais', () => {
  assert.equal(quadro(0).opacidade, 0)
  assert.equal(quadro(1).opacidade, 0)
  assert.equal(quadro(0).origem, 1, 'o primeiro quadro desenhado é o fundo da origem')
  assert.equal(quadro(0).destino, 0)
})

test('a tela é trocada com a origem totalmente coberta', () => {
  assert.equal(quadro(PONTO_DE_TROCA).opacidade, 1)
})

test('o fundo do destino já está inteiro quando a travessia começa a se desfazer', () => {
  for (const q of passos.filter((q) => q.p > 0.5 && q.opacidade < 1)) assert.ok(q.destino > 0.999 || q.p < 0.9, `p=${q.p} destino=${q.destino}`)
  assert.equal(quadro(0.93).destino, 1)
})

test('a câmera nunca recua nem salta, sobe a escadaria e chega nivelada', () => {
  for (let i = 1; i < passos.length; i++) {
    const [a, b] = [passos[i - 1].camera, passos[i].camera]
    assert.ok(b.z <= a.z + 1e-9, `recuou em p=${passos[i].p}`)
    assert.ok(a.z - b.z < 0.12, `salto de profundidade em p=${passos[i].p}`)
    assert.ok(Math.abs(b.y - a.y) < 0.03, `salto de altura em p=${passos[i].p}`)
    assert.ok(Math.abs(b.inclinacao - a.inclinacao) < 0.12, `salto de inclinação em p=${passos[i].p}`)
  }
  assert.ok(quadro(1).camera.y - quadro(0).camera.y > 2, 'não ganhou altura')
  assert.ok(Math.abs(quadro(1).camera.inclinacao) < 1e-9)
})

test('a chegada desacelera', () => {
  const velocidade = (p) => quadro(p - 0.01).camera.z - quadro(p).camera.z
  assert.ok(velocidade(0.99) < velocidade(0.75) / 3)
})

test('a arte ocupa o mesmo retângulo da tela real (inteira e centralizada)', () => {
  assert.deepEqual(retanguloDaArte(1672, 941, { largura: 1672, altura: 941 }), { x: 0, y: 0, largura: 1672, altura: 941 })
  const r = retanguloDaArte(1000, 941, { largura: 1672, altura: 941 })
  assert.equal(r.largura, 1000)
  assert.ok(Math.abs(r.y - (941 - (941 * 1000) / 1672) / 2) < 1e-9)
})

test('a matriz da câmera é finita em qualquer proporção de janela', () => {
  for (const [l, a] of [[1280, 720], [960, 1080], [2560, 1080], [1, 1]])
    assert.ok([...matrizDaCamera(quadro(0.5).camera, l, a)].every(Number.isFinite))
})
