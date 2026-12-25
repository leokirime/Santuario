// Ponte para tests/e2e/nativo.ps1: um único PowerShell, um pedido por linha.
import { spawn } from 'node:child_process'
import path from 'node:path'
import { createInterface } from 'node:readline'

export function criarNativo() {
  const processo = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(import.meta.dirname, 'nativo.ps1')], {
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  })
  const espera = []
  let erros = ''
  processo.stderr.on('data', (d) => (erros += d))
  createInterface({ input: processo.stdout }).on('line', (linha) => espera.shift()?.(JSON.parse(linha)))
  processo.once('exit', () => espera.splice(0).forEach((f) => f({ ok: false, erro: `o auxiliar nativo encerrou: ${erros}` })))

  async function pedir(pedido) {
    const resposta = await new Promise((resolver) => {
      espera.push(resolver)
      processo.stdin.write(`${JSON.stringify(pedido)}\n`)
    })
    if (!resposta.ok) throw new Error(`nativo ${pedido.c}: ${resposta.erro}`)
    return resposta
  }
  /** Mouse e teclado de quem usa o computador atrapalham a entrada simulada: espera parar. */
  async function aguardarOcioso(minimo = Number(process.env.E2E_OCIOSO ?? 15)) {
    const limite = Date.now() + 30 * 60_000
    let avisado = false
    while ((await pedir({ c: 'ocioso' })).segundos < minimo) {
      if (!avisado) console.log(`Aguardando ${minimo} s sem mouse nem teclado para começar...`)
      avisado = true
      if (Date.now() > limite) throw new Error('o computador não ficou ocioso em 30 min')
      await new Promise((r) => setTimeout(r, 3000))
    }
    console.log('Começando: não use o computador até o fim.')
  }

  return { pedir, aguardarOcioso, encerrar: () => processo.stdin.end() }
}
