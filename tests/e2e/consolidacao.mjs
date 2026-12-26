// Decisões de 25/12 no aplicativo real: suspensão e retomada (eventos do powerMonitor emitidos no
// processo principal, sem suspender o computador), minimização, saída pelo portal com a sessão
// aberta e contagem igual em Sessões e Histórico.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import * as c from '../../src/dominio/comandos.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'
import { RESULTADOS, compilar, gravarRelatorio, iniciar, preservarFalha, sleep } from './lib.mjs'
import { emDias, exigir, ui } from './ui.mjs'

compilar({ testeSaida: true })
const perfil = mkdtempSync(path.join(tmpdir(), 'santuario-e2e-consolidacao-'))
const capturas = path.join(RESULTADOS, 'consolidacao')
mkdirSync(capturas, { recursive: true })
const arquivo = path.join(perfil, 'dados.json')
const disco = () => JSON.parse(readFileSync(arquivo, 'utf8'))
const resultados = []

const agora = new Date()
let inicial = c.criarProjeto(dadosIniciais(), { nome: 'Templo', prazo: emDias(40), missao: { nome: 'Contrato', prioridade: 0, prazo: emDias(30) } }, agora)
inicial = c.definirEtapas(inicial, inicial.projetos[0].missoes[0].id, [{ nome: 'Redação', peso: 100, prioridade: 0 }], agora)
const [projeto] = inicial.projetos
const [missao] = projeto.missoes
writeFileSync(arquivo, JSON.stringify(inicial))

/** Conecta ao inspetor do processo principal, para emitir os eventos de energia do Electron. */
async function processoPrincipal(app) {
  let url
  for (let i = 0; i < 200 && !url; i++) {
    url = app.principal.join('').match(/ws:\/\/127\.0\.0\.1:\d+\/[\w-]+/g)?.find((u) => !u.includes('/devtools/'))
    if (!url) await sleep(25)
  }
  exigir(url, 'o inspetor do processo principal não abriu')
  const ws = new WebSocket(url)
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('falha ao conectar ao inspetor')) })
  let seq = 0
  return {
    async emitir(evento) {
      const id = ++seq
      const resposta = new Promise((res, rej) => {
        const prazo = setTimeout(() => rej(new Error(`inspetor sem resposta a ${evento}`)), 10000)
        ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id === id) { clearTimeout(prazo); res(m) } }
      })
      ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `require('electron').powerMonitor.emit(${JSON.stringify(evento)})`, includeCommandLineAPI: true, returnByValue: true } }))
      const r = await resposta
      exigir(r.result?.result?.value === true, `ninguém ouviu o evento ${evento}: ${JSON.stringify(r.result)}`)
    },
    fechar: () => ws.close(),
  }
}

const sessao = () => disco().sessoes.at(-1)
const esperarDisco = async (condicao, motivo) => {
  for (let i = 0; i < 200; i++) {
    try { if (condicao()) return } catch {}
    await sleep(40)
  }
  throw new Error(`${motivo}: ${JSON.stringify(disco().sessoes)}`)
}
const duracaoFechada = () => sessao().trechos.reduce((t, x) => t + (x.duracaoMs ?? 0), 0)

let app
const r = { nome: 'D1 suspensão, minimização, portal e contagem', ok: false }
try {
  app = await iniciar({ perfil, args: ['--inspect=0'] })
  await app.avaliar(`location.hash = '#teste-saida'`)
  await app.esperar(`document.querySelector('button') && !document.querySelector('button').disabled`, { motivo: 'botão de entrada' })
  await app.clicarNoBotao()
  await app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'Visão Geral com dados', limite: 30000 })
  const u = ui(app, capturas)
  const principal = await processoPrincipal(app)

  await u.ir('sessoes')
  await u.preencher('[name=sessao-projeto]', projeto.id)
  await u.preencher('[name=sessao-missao]', missao.id)
  await u.preencher('[name=sessao-etapa]', missao.etapas[0].id)
  await u.botao('50 min')
  await u.botao('Iniciar Sessão')
  await app.esperar(`document.querySelector('[data-relogio]')`, { motivo: 'relógio em andamento', limite: 8000 })
  const { id } = sessao()
  await sleep(2500)

  await principal.emitir('suspend')
  await sleep(4000)
  await principal.emitir('resume')
  await esperarDisco(() => sessao().trechos.length === 2, 'a retomada não foi gravada')
  const [antes, depois] = sessao().trechos
  const descontado = Date.parse(depois.inicio) - Date.parse(antes.fim)
  exigir(descontado >= 3000 && descontado <= 6000, `intervalo descontado: ${descontado} ms`)
  exigir(sessao().id === id && disco().sessoes.length === 1 && sessao().situacao === 'ativa', 'a retomada criou outra sessão')
  exigir(depois.missaoId === antes.missaoId && depois.etapaId === antes.etapaId && sessao().planejadaMs === 50 * 60_000, 'a retomada trocou a atividade ou a meta')
  // Um segundo "resume" sem "suspend" não muda nada.
  await principal.emitir('resume')
  await sleep(500)
  exigir(sessao().trechos.length === 2, 'retomada repetida duplicou trechos')

  // Minimizar não passa pela suspensão: o relógio segue.
  const lido = () => app.avaliar(`document.querySelector('[data-relogio]').textContent`)
  const antesDeMinimizar = await lido()
  await app.avaliar(`window.santuarioJanela.minimizar()`)
  await sleep(2500)
  await app.avaliar(`window.santuarioJanela.restaurar()`)
  await sleep(1200)
  exigir((await lido()) !== antesDeMinimizar && sessao().trechos.length === 2, 'minimizar interrompeu a contagem')
  await u.capturar('sessao-retomada')

  await app.avaliar(`window.dispatchEvent(new Event('santuario:solicitar-saida'))`)
  await esperarDisco(() => sessao().situacao === 'encerrada', 'a saída pelo portal não encerrou a sessão')
  const { fim, realizadaMs } = sessao()
  exigir(realizadaMs === duracaoFechada() && realizadaMs >= 4000, `realizado: ${realizadaMs}`)
  await app.esperar(`!document.querySelector('.tela-interna__cenario') && document.querySelectorAll('canvas').length === 0 && !document.querySelector('.tela-externa__entrada').disabled`, { motivo: 'volta ao portal', limite: 20000 })
  exigir(app.saiuCodigo === undefined, 'o aplicativo fechou na saída pelo portal')
  await app.avaliar(`window.dispatchEvent(new Event('santuario:solicitar-saida'))`)
  await app.clicarEm('.tela-externa__entrada')
  await app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'novo retorno', limite: 30000 })
  await sleep(500)
  exigir(!(await app.avaliar(`!!document.querySelector('[role=dialog]')`)), 'o retorno abriu diálogo')
  exigir(sessao().fim === fim && disco().sessoes.length === 1 && sessao().situacao === 'encerrada', 'a sessão encerrada voltou ou foi alterada')

  await u.ir('sessoes')
  const contagem = () => app.avaliar(`[...document.querySelectorAll('.palco *')].find((e) => e.innerText === 'Sessões realizadas')?.closest('.painel, section, div').innerText`)
  const emSessoes = await contagem()
  await u.ir('historico')
  const noHistorico = await contagem()
  exigir(/1/.test(emSessoes) && emSessoes === noHistorico, `contagens diferentes: ${JSON.stringify([emSessoes, noHistorico])}`)
  await u.capturar('historico')

  // Excluir o projeto preserva as horas.
  const total = await app.avaliar(`document.querySelector('.palco').innerText.match(/Tempo total de foco\\s+([^\\n]+)/i)?.[1]`)
  await u.ir('projetos')
  await u.botao('Excluir Templo')
  await u.preencher('[role=dialog] textarea', 'fim do teste')
  await app.clicarEm('[name=confirmado]')
  await u.botao('Excluir definitivamente')
  await u.semDialogo()
  await u.ir('historico')
  exigir(total && total === (await app.avaliar(`document.querySelector('.palco').innerText.match(/Tempo total de foco\\s+([^\\n]+)/i)?.[1]`)), 'o total de foco mudou ao excluir o projeto')
  exigir(disco().projetos.length === 0 && duracaoFechada() === realizadaMs, 'a sessão foi alterada pela exclusão')

  principal.fechar()
  const problemas = app.eventos.filter((e) => /exceção|console\.error|log\.error/.test(e))
  exigir(!problemas.length, `erros no renderer: ${problemas.join(' | ')}`)
  r.ok = true
  r.detalhes = { descontadoMs: descontado, realizadoMs: realizadaMs }
} catch (e) {
  r.motivo = String(e.message ?? e)
  r.evidencias = await preservarFalha('consolidacao', e, app)
} finally {
  if (app) {
    const limpeza = await app.encerrar()
    if (!limpeza.limpo) Object.assign(r, { ok: false, motivo: `${r.motivo ?? ''} ${limpeza.detalhes.join('; ')}` })
  }
  rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  // Devolve o build normal, sem o gatilho de teste.
  compilar()
}
resultados.push(r)
console.log(`${r.ok ? 'OK  ' : 'FALHA'} ${r.nome}${r.ok ? ` ${JSON.stringify(r.detalhes)}` : ` — ${r.motivo}`}`)
gravarRelatorio('consolidacao', resultados)
process.exit(r.ok ? 0 : 1)
