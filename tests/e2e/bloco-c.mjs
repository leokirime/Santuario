// Bloco C no aplicativo real: sessão obrigatoriamente vinculada, continuidade entre telas e
// minimizado, troca confirmada, cadastro rápido, queda forçada e restauração, fechamento normal
// pela janela, calendário e sessões que atravessam a meia-noite. A suíte controla o relógio (ver
// relogio.cjs): o que ela prepara e confere não depende da hora em que roda.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import * as c from '../../src/dominio/comandos.ts'
import { dataDe, formatarDuracao } from '../../src/dominio/datas.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'
import { compilar, gravarRelatorio, sleep } from './lib.mjs'
import deslocarRelogio from './relogio.cjs'
import { criarSuite, emDias, exigir } from './ui.mjs'

compilar()
// Daqui em diante, "agora" é o instante pedido, seja qual for a hora real.
const acertarRelogio = (alvo) => deslocarRelogio(alvo.getTime() - (globalThis.DataReal ?? Date).now())
const meioDia = new Date()
meioDia.setHours(12, 0, 0, 0)
const desvio = acertarRelogio(meioDia)
const perfil = mkdtempSync(path.join(tmpdir(), 'santuario-e2e-sessoes-'))
const { partida, resultados, disco, gravarDisco } = criarSuite('bloco-c', perfil)
const arquivoDoSinal = path.join(perfil, 'sessao-batimento.json')

// Dados de partida: um projeto com duas missões e uma sessão antiga que atravessa a meia-noite.
const meiaNoite = new Date()
meiaNoite.setHours(0, 0, 0, 0)
meiaNoite.setDate(meiaNoite.getDate() - 1)
const antes = new Date()
const primeira = { nome: 'Contrato', prioridade: 0, prazo: emDias(30) }
let inicial = c.criarProjeto(dadosIniciais(), { nome: 'Templo', prazo: emDias(40), missao: primeira }, antes)
for (const [missao, etapa] of [['Contrato', 'Redação'], ['Concept', 'Desenho']]) {
  if (missao !== primeira.nome) inicial = c.criarMissao(inicial, inicial.projetos[0].id, { nome: missao, prioridade: 0, prazo: emDias(30) }, antes)
  inicial = c.definirEtapas(inicial, inicial.projetos[0].missoes.at(-1).id, [{ nome: etapa, peso: 100, prioridade: 0 }], antes)
}
const [projeto] = inicial.projetos
const [contrato, concept] = projeto.missoes
const iso = (ms) => new Date(ms).toISOString()
const virada = { inicio: iso(meiaNoite.getTime() - 30 * 60_000), fim: iso(meiaNoite.getTime() + 45 * 60_000) }
inicial.sessoes = [
  {
    id: 'antiga', execucao: 'x', ...virada, planejadaMs: 60 * 60_000, realizadaMs: 75 * 60_000, excedenteMs: 15 * 60_000, situacao: 'encerrada',
    trechos: [{ id: 't', sessaoId: 'antiga', projetoId: projeto.id, missaoId: contrato.id, etapaId: contrato.etapas[0].id, projeto: 'Templo', missao: 'Contrato', etapa: 'Redação', ...virada, duracaoMs: 75 * 60_000 }],
  },
]
gravarDisco(inicial)

const sessao = () => disco().sessoes.at(-1)
const segundos = (relogio) => relogio.replace('+', '').split(':').reduce((t, n) => t * 60 + Number(n), 0)
const relogio = (u) => u.app.avaliar(`document.querySelector('[data-relogio]').textContent`)

async function escolher(u, missao) {
  await u.preencher('[name=sessao-projeto]', projeto.id)
  await u.preencher('[name=sessao-missao]', missao.id)
  await u.preencher('[name=sessao-etapa]', missao.etapas[0].id)
}

/** Encerra o processo por fora: `forcado` simula queda; sem ele, é o fechamento normal da janela. */
async function derrubar(u, { forcado }) {
  spawnSync('taskkill', ['/PID', String(u.app.pid), ...(forcado ? ['/T', '/F'] : [])])
  for (let i = 0; i < 200 && u.app.saiuCodigo === undefined; i++) await sleep(50)
  exigir(u.app.saiuCodigo !== undefined, 'o aplicativo não encerrou')
  await sleep(1000)
}

function janela(pid, comando) {
  const script = `Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindowAsync(System.IntPtr h, int c);' -Name J -Namespace S; [S.J]::ShowWindowAsync((Get-Process -Id ${pid}).MainWindowHandle, ${comando}) | Out-Null`
  spawnSync('powershell', ['-NoProfile', '-Command', script])
}

await partida('C1 início vinculado, continuidade, troca confirmada, cadastro rápido e queda', async (u) => {
  await u.ir('sessoes')
  await u.esperarTexto('Nenhuma sessão em andamento')
  const vazios = await u.app.avaliar(`[...document.querySelectorAll('[name^=sessao-], [name=minutos]')].map((e) => e.value).join('')`)
  exigir(vazios === '', `algo veio pré-selecionado: ${vazios}`)
  await u.botao('Iniciar Sessão')
  await u.esperarTexto('Selecione um projeto')
  await escolher(u, contrato)
  await u.botao('Iniciar Sessão')
  await u.esperarTexto('Informe a duração planejada')
  await u.botao('25 min')
  await u.botao('Iniciar Sessão')
  await u.app.esperar(`document.querySelector('[data-relogio]')`, { motivo: 'relógio em andamento', limite: 8000 })
  exigir(segundos(await relogio(u)) > 24 * 60, 'contagem regressiva não começou em 25 min')

  const antesDeNavegar = segundos(await relogio(u))
  for (const tela of ['visao-geral', 'missoes', 'projetos', 'agenda', 'historico', 'configuracoes']) await u.ir(tela)
  await u.ir('visao-geral')
  await u.app.esperar(`document.querySelector('[data-relogio]') && document.querySelector('.palco').innerText.includes('Contrato · Redação')`, { motivo: 'sessão na Visão Geral', limite: 8000 })
  await u.capturar('visao-geral')
  await u.ir('sessoes')
  exigir(segundos(await relogio(u)) <= antesDeNavegar, 'o relógio reiniciou ao navegar')

  const antesDeMinimizar = segundos(await relogio(u))
  janela(u.app.pid, 6)
  await sleep(4000)
  janela(u.app.pid, 9)
  await sleep(1200)
  const corrido = antesDeMinimizar - segundos(await relogio(u))
  exigir(corrido >= 4, `minimizado, o relógio andou só ${corrido} s`)

  await escolher(u, concept)
  await u.botao('Trocar atividade')
  await u.esperarTexto('Trocar de atividade?')
  exigir((await u.app.avaliar(`document.querySelector('[data-destino]').textContent`)).includes('Concept, etapa Desenho'), 'confirmação sem o destino')
  await u.botao('Cancelar')
  await u.semDialogo()
  exigir(sessao().trechos.length === 1, 'cancelar não deveria trocar')
  await u.botao('Trocar atividade')
  await u.botao('Confirmar troca')
  await u.semDialogo()
  await sleep(1100)
  await escolher(u, contrato)
  await u.botao('Trocar atividade')
  await u.botao('Confirmar troca')
  await u.semDialogo()
  const { trechos } = sessao()
  exigir(trechos.length === 3 && trechos[0].fim === trechos[1].inicio && trechos[1].fim === trechos[2].inicio, 'trechos descontínuos')
  await u.esperarTexto('Concept Templo')

  await u.botao('Cadastro rápido de missão')
  await u.preencher('[role=dialog] [name=projeto]', projeto.id)
  await u.preencher('[role=dialog] [name=nome]', 'Urgente')
  await u.preencher('[role=dialog] [name=prazo]', emDias(5))
  await u.preencher('[role=dialog] [name=etapa-nome]', 'Única')
  await u.preencher('[role=dialog] [name=etapa-peso]', '100')
  await u.botao('Cadastrar')
  await u.semDialogo()
  const d = disco()
  exigir(d.projetos.length === 1 && d.projetos[0].missoes.length === 3, 'missão rápida não cadastrada')
  exigir(sessao().trechos.length === 3, 'o cadastro trocou a atividade sozinho')
  exigir(d.projetos[0].missoes.every((m) => !m.iniciadaEm && m.etapas.every((e) => e.status === 'nao-iniciada')), 'a sessão alterou status')
  await u.capturar('sessoes')

  await sleep(6000)
  exigir(existsSync(arquivoDoSinal), 'sem sinal de vida da sessão')
  await derrubar(u, { forcado: true })
  exigir(sessao().situacao === 'ativa', 'queda não deveria encerrar a sessão')
}, { desvio })

// Como se a queda tivesse sido há 1 h e a sessão já somasse 30 min antes dela.
const caida = disco()
const recuar = (instante, minutos) => iso(Date.parse(instante) - minutos * 60_000)
const aberta = caida.sessoes.at(-1)
aberta.inicio = recuar(aberta.inicio, 90)
for (const t of aberta.trechos) {
  t.inicio = recuar(t.inicio, 60)
  if (t.fim) t.fim = recuar(t.fim, 60)
}
aberta.trechos[0].inicio = recuar(aberta.trechos[0].inicio, 30)
// A duração gravada dos trechos fechados acompanha os instantes recuados.
for (const t of aberta.trechos) if (t.fim) t.duracaoMs = Date.parse(t.fim) - Date.parse(t.inicio)
gravarDisco(caida)
const sinal = JSON.parse(readFileSync(arquivoDoSinal, 'utf8'))
writeFileSync(arquivoDoSinal, JSON.stringify({ ...sinal, instante: recuar(sinal.instante, 60) }))

await partida('C2 oferta de restauração, período fechado não contado, excedente e fechamento normal', async (u) => {
  await u.esperarTexto('encerrado inesperadamente')
  await sleep(1500)
  exigir(sessao().execucao === aberta.execucao && sessao().trechos.length === 3, 'restaurou sem confirmação')
  await u.capturar('restaurar')
  await u.botao('Restaurar sessão')
  await u.semDialogo()
  await u.ir('sessoes')
  await u.esperarTexto('Tempo excedente')
  const excedente = await relogio(u)
  exigir(excedente.startsWith('+00:05:'), `esperado cerca de 5 min de excedente, veio ${excedente}`)
  exigir(disco().sessoes.length === 2 && sessao().trechos.length === 4, 'restauração duplicou registros')
  await u.capturar('excedente')

  await derrubar(u, { forcado: false })
  const fim = sessao()
  exigir(fim.situacao === 'encerrada', `fechar a janela não encerrou a sessão (${fim.situacao})`)
  exigir(fim.planejadaMs === 25 * 60_000 && fim.realizadaMs >= 30 * 60_000 && fim.realizadaMs < 32 * 60_000, `realizado fora do esperado: ${fim.realizadaMs}`)
  exigir(fim.excedenteMs === fim.realizadaMs - fim.planejadaMs, 'excedente incorreto')
}, { desvio })

await partida('C3 nova sessão do zero, calendário, detalhamento e meia-noite', async (u) => {
  await sleep(500)
  exigir(!(await u.texto()).includes('encerrado inesperadamente'), 'oferta de restauração após fechamento normal')
  await u.ir('sessoes')
  await u.esperarTexto('Nenhuma sessão em andamento')
  await escolher(u, contrato)
  await u.preencher('[name=minutos]', '50')
  await u.botao('Iniciar Sessão')
  await u.esperarTexto('de 50 min')
  exigir(segundos(await relogio(u)) > 49 * 60, 'a nova sessão não começou do zero')

  await u.ir('historico')
  await u.botao('Calendário de Foco')
  const celula = (data) => u.app.avaliar(`document.querySelector('[data-dia="${data}"]')?.innerText.replace(/\\s+/g, ' ') ?? null`)
  await u.esperarTexto('2 missões distintas')
  await u.capturar('calendario')
  const mesDeHoje = emDias(0).slice(0, 7)
  for (const [data, total] of [[emDias(-2), '30 min'], [emDias(-1), '45 min']]) {
    if (data.slice(0, 7) !== mesDeHoje) await u.botao('Mês anterior')
    exigir((await celula(data)) === `${Number(data.slice(8))} ${total}`, `célula de ${data}: ${await celula(data)}`)
    await u.app.clicarEm(`[data-dia="${data}"]`)
    await u.esperarTexto(`tempo total de foco: ${total}`)
    await u.esperarTexto('1 missão distinta')
    if (data.slice(0, 7) !== mesDeHoje) await u.botao('Próximo mês')
  }
  await u.app.clicarEm(`[data-dia="${emDias(0)}"]`)
  await u.app.clicarEm('.detalhe-do-dia summary')
  await u.esperarTexto('Planejado 25 min')
  await u.capturar('detalhe')
  await derrubar(u, { forcado: true })
}, { desvio })

await partida('C4 recusar a restauração mantém o tempo como interrompido', async (u) => {
  await u.esperarTexto('encerrado inesperadamente')
  await u.botao('Não restaurar')
  await u.semDialogo()
  exigir(sessao().situacao === 'interrompida' && disco().sessoes.length === 3, 'sessão não ficou como interrompida')
  await u.ir('sessoes')
  await u.esperarTexto('Nenhuma sessão em andamento')
}, { desvio })

// Sessão ao vivo atravessando a meia-noite, em perfil próprio: o relógio começa 30 s antes da virada.
const proximaVirada = new Date()
proximaVirada.setHours(24, 0, 0, 0)
const perfilDaVirada = mkdtempSync(path.join(tmpdir(), 'santuario-e2e-virada-'))
const noite = criarSuite('bloco-c', perfilDaVirada)
noite.gravarDisco({ ...inicial, sessoes: [] })
const desvioDaNoite = acertarRelogio(new Date(proximaVirada.getTime() - 30_000))
const ontem = dataDe(new Date(proximaVirada.getTime() - 1))
const hoje = dataDe(proximaVirada)

await noite.partida('C5 sessão iniciada antes da meia-noite e encerrada depois', async (u) => {
  await u.ir('sessoes')
  await escolher(u, contrato)
  await u.preencher('[name=minutos]', '25')
  await u.botao('Iniciar Sessão')
  await u.app.esperar(`document.querySelector('[data-relogio]')`, { motivo: 'relógio em andamento', limite: 8000 })
  const [aberta] = noite.disco().sessoes
  exigir(dataDe(new Date(aberta.inicio)) === ontem, `a sessão não começou antes da virada: ${aberta.inicio}`)
  while (Date.now() < proximaVirada.getTime() + 4000) await sleep(200)
  await derrubar(u, { forcado: false })
  const { sessoes } = noite.disco()
  exigir(sessoes.length === 1 && sessoes[0].situacao === 'encerrada' && sessoes[0].trechos.length === 1, 'a virada dividiu ou não encerrou a sessão')
  exigir(dataDe(new Date(sessoes[0].fim)) === hoje, `a sessão não terminou depois da virada: ${sessoes[0].fim}`)
}, { desvio: desvioDaNoite })

await noite.partida('C6 o Histórico reparte as horas entre os dois dias', async (u) => {
  const [sessaoDaNoite] = noite.disco().sessoes
  const partes = [
    [ontem, proximaVirada.getTime() - Date.parse(sessaoDaNoite.inicio)],
    [hoje, Date.parse(sessaoDaNoite.fim) - proximaVirada.getTime()],
  ]
  exigir(partes[0][1] + partes[1][1] === sessaoDaNoite.realizadaMs && partes.every(([, ms]) => ms > 0), `partes: ${JSON.stringify(partes)}`)
  await u.ir('historico')
  await u.botao('Calendário de Foco')
  for (const [data, ms] of partes) {
    const total = formatarDuracao(ms)
    if (data.slice(0, 7) !== hoje.slice(0, 7)) await u.botao('Mês anterior')
    await u.app.clicarEm(`[data-dia="${data}"]`)
    await u.esperarTexto(`tempo total de foco: ${total}`)
    await u.esperarTexto('1 missão distinta')
    const celula = await u.app.avaliar(`document.querySelector('[data-dia="${data}"]').innerText.replace(/\\s+/g, ' ')`)
    exigir(celula === `${Number(data.slice(8))} ${total}`, `célula de ${data}: ${celula}`)
    if (data.slice(0, 7) !== hoje.slice(0, 7)) await u.botao('Próximo mês')
  }
  await u.capturar('virada')
}, { desvio: desvioDaNoite })

const todos = [...resultados, ...noite.resultados]
for (const pasta of [perfil, perfilDaVirada]) rmSync(pasta, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
gravarRelatorio('bloco-c', todos)
process.exit(todos.every((r) => r.ok) ? 0 : 1)
