// Capturas das sete telas do ambiente interno (para comparação visual com os concepts).
// Uso: npm run capturas   (--sem-build reaproveita o build)   Saída: .test-results/capturas/
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { compilar, iniciar, RAIZ, RESULTADOS } from './lib.mjs'

const TELAS = ['visao-geral', 'missoes', 'projetos', 'agenda', 'sessoes', 'historico', 'configuracoes']
const TAMANHOS = [[1672, 941], [1280, 800]]
if (!process.argv.includes('--sem-build')) compilar()
const dir = path.join(RESULTADOS, 'capturas')
mkdirSync(dir, { recursive: true })

for (const [largura, altura] of TAMANHOS) {
  const app = await iniciar()
  try {
    await app.enviar('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: false })
    await app.esperar(`document.querySelector('button')`, { motivo: 'botão de entrada' })
    await app.clicarNoBotao()
    await app.esperar(`document.querySelector('main[data-tela="visao-geral"]')`, { limite: 20000, motivo: 'chegada à Visão Geral' })
    for (const [i, tela] of TELAS.entries()) {
      if (i > 0) {
        await app.avaliar(`document.querySelector('button[data-tela="${tela}"]').click()`)
        await app.esperar(`document.querySelector('main[data-tela="${tela}"]')`, { motivo: `tela ${tela}` })
      }
      await new Promise((r) => setTimeout(r, 250))
      const arquivo = path.join(dir, `${String(i + 1).padStart(2, '0')}-${tela}-${largura}x${altura}.png`)
      await app.capturar(arquivo)
      console.log('capturada', path.relative(RAIZ, arquivo))
    }
    if (app.eventos.length) console.log('eventos do renderer:', app.eventos)
  } finally {
    await app.encerrar()
  }
}
