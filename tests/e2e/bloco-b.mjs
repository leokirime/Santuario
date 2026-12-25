// Bloco B no aplicativo real: cadastro pela interface, gravação em disco, bloqueio por atraso,
// reabertura, exclusão, persistência entre partidas, resumo único por sessão e instância única.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import electronPath from 'electron'
import { RAIZ, RESULTADOS, compilar, gravarRelatorio, iniciar, preservarFalha, sleep } from './lib.mjs'

compilar()
const perfil = mkdtempSync(path.join(tmpdir(), 'santuario-e2e-dados-'))
const capturas = path.join(RESULTADOS, 'bloco-b')
mkdirSync(capturas, { recursive: true })
const resultados = []
const exigir = (condicao, mensagem) => {
  if (!condicao) throw new Error(mensagem)
}
const emDias = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const disco = () => JSON.parse(readFileSync(path.join(perfil, 'dados.json'), 'utf8'))

/** Uma partida do aplicativo sobre o mesmo perfil, já no ambiente interno. */
async function partida(nome, fn) {
  let app
  const r = { nome, ok: false }
  try {
    app = await iniciar({ perfil })
    await app.esperar(`document.querySelector('button') && !document.querySelector('button').disabled`, { motivo: 'botão de entrada' })
    await app.clicarNoBotao()
    await app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'Visão Geral com dados', limite: 30000 })
    r.detalhes = await fn(ui(app))
    const problemas = app.eventos.filter((e) => /exceção|console\.error|log\.error/.test(e))
    exigir(!problemas.length, `erros no renderer: ${problemas.join(' | ')}`)
    r.ok = true
  } catch (e) {
    r.motivo = String(e.message ?? e)
    r.evidencias = await preservarFalha(nome.replaceAll(/\W+/g, '-'), e, app)
  } finally {
    if (app) {
      const limpeza = await app.encerrar()
      if (!limpeza.limpo) Object.assign(r, { ok: false, motivo: `${r.motivo ?? ''} ${limpeza.detalhes.join('; ')}` })
    }
  }
  resultados.push(r)
  console.log(`${r.ok ? 'OK  ' : 'FALHA'} ${nome}${r.ok ? '' : ` — ${r.motivo}`}`)
}

/** Ações de usuário: cliques reais; o preenchimento usa o setter nativo para o React perceber. */
function ui(app) {
  const texto = () => app.avaliar(`document.querySelector('.palco').innerText`)
  const esperarTexto = (t) => app.esperar(`document.querySelector('.palco').innerText.includes(${JSON.stringify(t)})`, { motivo: `texto "${t}"`, limite: 8000 })
  const botao = async (rotulo, raiz = '.palco') => {
    const marcado = await app.avaliar(`(() => {
      document.querySelectorAll('[data-alvo]').forEach((e) => e.removeAttribute('data-alvo'))
      const b = [...document.querySelectorAll(${JSON.stringify(raiz)} + ' button')].find((x) => (x.getAttribute('aria-label') ?? x.innerText.trim()) === ${JSON.stringify(rotulo)})
      b?.setAttribute('data-alvo', '')
      return !!b
    })()`)
    exigir(marcado, `botão "${rotulo}" não encontrado`)
    await app.clicarEm('[data-alvo]')
  }
  const preencher = async (seletor, valor, indice = 0) => {
    const ok = await app.avaliar(`(() => {
      const e = document.querySelectorAll(${JSON.stringify(seletor)})[${indice}]
      if (!e) return false
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, ${JSON.stringify(valor)})
      e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
      return true
    })()`)
    exigir(ok, `campo ${seletor} não encontrado`)
  }
  const semDialogo = () => app.esperar(`!document.querySelector('[role=dialog]')`, { motivo: 'diálogo fechado', limite: 8000 })
  const ir = async (tela) => {
    await app.clicarEm(`[data-tela="${tela}"]:is(button)`)
    await app.esperar(`document.querySelector('main[data-tela="${tela}"] .painel')`, { motivo: `tela ${tela}`, limite: 8000 })
  }
  const capturar = (nome) => app.capturar(path.join(capturas, `${nome}.png`))
  return { app, texto, esperarTexto, botao, preencher, semDialogo, ir, capturar }
}

async function criarProjeto(u, nome, prazo) {
  await u.botao('Novo Projeto')
  await u.preencher('[role=dialog] [name=nome]', nome)
  await u.preencher('[role=dialog] [name=prazo]', prazo)
  await u.botao('Salvar')
  await u.semDialogo()
}
async function criarMissao(u, nome, prazo) {
  await u.botao('+ Nova Missão')
  await u.preencher('[role=dialog] [name=nome]', nome)
  await u.preencher('[role=dialog] [name=prazo]', prazo)
  await u.botao('Salvar')
  await u.semDialogo()
}

await partida('B1 cadastro, etapas, progresso, salto e regressão', async (u) => {
  await u.esperarTexto('Nenhuma missão cadastrada')
  await u.ir('projetos')
  await criarProjeto(u, 'Templo', emDias(3))
  await u.esperarTexto('Sem missões')
  await u.ir('missoes')
  await criarMissao(u, 'Fundação', emDias(2))
  await u.botao('Definir etapas')
  await u.preencher('[name=etapa-nome]', 'Planta')
  await u.preencher('[name=etapa-peso]', '40')
  await u.botao('Salvar')
  await u.esperarTexto('exatamente 100% (está em 40%)')
  await u.botao('Adicionar etapa')
  await u.preencher('[name=etapa-nome]', 'Obra', 1)
  await u.preencher('[name=etapa-peso]', '60', 1)
  await u.botao('Salvar')
  await u.semDialogo()
  await u.preencher('[aria-label="Status de Obra"]', 'planejamento')
  await u.esperarTexto('Progresso: 12%')
  await u.esperarTexto('estrutura travada')
  exigir(!(await u.texto()).includes('Definir etapas'), 'estrutura deveria estar travada')
  await u.preencher('[aria-label="Status de Planta"]', 'review')
  await u.botao('Confirmar')
  await u.esperarTexto('Pular estados exige justificativa')
  await u.preencher('[role=dialog] textarea', 'planta pronta')
  await u.botao('Confirmar')
  await u.semDialogo()
  await u.esperarTexto('Progresso: 36%')
  await u.preencher('[aria-label="Status de Planta"]', 'planejamento')
  await u.botao('Confirmar')
  await u.semDialogo()
  await u.esperarTexto('Progresso: 20%')
  await u.capturar('missoes')
  await u.ir('agenda')
  await u.esperarTexto('Missão Fundação')
  await u.capturar('agenda')
  await u.ir('historico')
  await u.esperarTexto('Estados ignorados: Em planejamento, Em desenvolvimento')
  await u.esperarTexto('Regressão de')
  const d = disco()
  exigir(d.projetos[0].missoes[0].etapas.length === 2 && d.resumoNaSessao, 'dados não gravados')
})

// Coloca o prazo do projeto no passado direto no disco, como se os dias tivessem passado, e zera o
// marcador de sessão para simular um novo login no Windows.
const dados = disco()
dados.projetos[0].prazo = dados.projetos[0].prazoOriginal = emDias(-1)
dados.resumoNaSessao = 'sessao-anterior'
writeFileSync(path.join(perfil, 'dados.json'), JSON.stringify(dados))

await partida('B2 persistência, resumo do novo login, bloqueio e reagendamento', async (u) => {
  await u.esperarTexto('Resumo de hoje')
  await u.esperarTexto('Bloqueio ativo')
  await u.capturar('resumo')
  await u.botao('Fechar')
  await u.semDialogo()
  await u.esperarTexto('Execução bloqueada: resolva primeiro "Templo"')
  await u.esperarTexto('Fundação')
  await u.capturar('visao-geral')
  await u.ir('projetos')
  await criarProjeto(u, 'Jardim', emDias(20))
  await u.ir('missoes')
  await u.botao('+ Nova Missão')
  await u.preencher('[role=dialog] [name=projeto]', disco().projetos[1].id)
  await u.preencher('[role=dialog] [name=nome]', 'Canteiros')
  await u.preencher('[role=dialog] [name=prazo]', emDias(10))
  await u.botao('Salvar')
  await u.semDialogo()
  await u.app.clicarEm('[data-missao="Canteiros"]')
  await u.botao('Definir etapas')
  await u.preencher('[name=etapa-nome]', 'Terra')
  await u.preencher('[name=etapa-peso]', '100')
  await u.botao('Salvar')
  await u.semDialogo()
  await u.preencher('[aria-label="Status de Terra"]', 'planejamento')
  await u.esperarTexto('Execução bloqueada por atraso: resolva primeiro o projeto "Templo"')
  await u.ir('projetos')
  await u.botao('Alterar prazo de Templo')
  await u.preencher('[role=dialog] [name=prazo]', emDias(30))
  await u.preencher('[role=dialog] textarea', 'adiado')
  await u.botao('Salvar')
  await u.semDialogo()
  await u.esperarTexto('Bloqueio por atraso')
  await u.capturar('projetos')
  exigir(disco().projetos[0].bloqueio, 'o reagendamento removeu o bloqueio')
})

await partida('B3 mesma sessão sem resumo; conclusão, reabertura e exclusão', async (u) => {
  await sleep(1500)
  exigir(!(await u.texto()).includes('Resumo de hoje'), 'resumo repetido na mesma sessão do Windows')
  await u.ir('missoes')
  await u.app.clicarEm('[data-missao="Fundação"]')
  for (const etapa of ['Planta', 'Obra']) {
    await u.preencher(`[aria-label="Status de ${etapa}"]`, 'concluida')
    await u.botao('Confirmar')
    await u.preencher('[role=dialog] textarea', 'entregue')
    await u.botao('Confirmar')
    await u.semDialogo()
  }
  await u.ir('projetos')
  await u.esperarTexto('Jardim')
  exigir(!(await u.app.avaliar(`document.querySelector('.cartoes').innerText`)).includes('Templo'), 'projeto concluído continua ativo')
  await u.ir('historico')
  await u.esperarTexto('Projeto "Templo" concluído com atraso')
  await u.capturar('historico')
  await u.botao('Reabrir missão Fundação')
  await u.app.clicarEm('[name=retomar]')
  await u.preencher('[role=dialog] textarea', 'ajuste')
  await u.botao('Reabrir')
  await u.semDialogo()
  await u.ir('missoes')
  await u.esperarTexto('Progresso: 76%')
  await u.botao('Excluir')
  await u.preencher('[role=dialog] textarea', 'não será feita')
  await u.botao('Excluir definitivamente')
  await u.esperarTexto('Confirme a exclusão definitiva')
  await u.app.clicarEm('[name=confirmado]')
  await u.botao('Excluir definitivamente')
  await u.semDialogo()
  await u.ir('historico')
  await u.botao('Exclusões e Cancelamentos')
  await u.esperarTexto('não será feita')
  await u.capturar('exclusoes')
})

await partida('B4 instância única e persistência final', async (u) => {
  const segunda = spawn(electronPath, ['.', `--user-data-dir=${perfil}`], { cwd: RAIZ, stdio: 'ignore' })
  const codigo = await Promise.race([new Promise((r) => segunda.once('exit', r)), sleep(10000).then(() => 'ainda aberta')])
  if (codigo === 'ainda aberta') segunda.kill()
  exigir(codigo === 0, `a segunda instância não encerrou sozinha (${codigo})`)
  await u.ir('historico')
  await u.botao('Exclusões e Cancelamentos')
  await u.esperarTexto('Fundação')
})

rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
gravarRelatorio('bloco-b', resultados)
process.exit(resultados.every((r) => r.ok) ? 0 : 1)
