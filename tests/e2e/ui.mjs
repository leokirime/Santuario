// Partidas sobre um mesmo perfil e ações de usuário, comuns aos testes dos blocos B e C.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { RESULTADOS, iniciar, preservarFalha } from './lib.mjs'

export const exigir = (condicao, mensagem) => {
  if (!condicao) throw new Error(mensagem)
}
export const emDias = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function criarSuite(nomeDaSuite, perfil) {
  const capturas = path.join(RESULTADOS, nomeDaSuite)
  mkdirSync(capturas, { recursive: true })
  const resultados = []
  const arquivo = path.join(perfil, 'dados.json')
  const disco = () => JSON.parse(readFileSync(arquivo, 'utf8'))
  const gravarDisco = (dados) => writeFileSync(arquivo, JSON.stringify(dados))

  /** Uma partida do aplicativo sobre o perfil da suíte, já no ambiente interno. */
  async function partida(nome, fn, { desvio } = {}) {
    let app
    const r = { nome, ok: false }
    try {
      app = await iniciar({ perfil, desvio })
      await app.esperar(`document.querySelector('button') && !document.querySelector('button').disabled`, { motivo: 'botão de entrada' })
      await app.clicarNoBotao()
      await app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'Visão Geral com dados', limite: 30000 })
      r.detalhes = await fn(ui(app, capturas))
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

  return { partida, resultados, disco, gravarDisco }
}

/** Ações de usuário: cliques reais; o preenchimento usa o setter nativo para o React perceber. */
export function ui(app, capturas) {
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
    await app.chegar(tela, { limite: 8000, motivo: `tela ${tela}` })
    await app.esperar(`document.querySelector('main[data-tela="${tela}"] .painel')`, { motivo: `painel de ${tela}`, limite: 8000 })
  }
  const capturar = (nome) => app.capturar(path.join(capturas, `${nome}.png`))
  return { app, texto, esperarTexto, botao, preencher, semDialogo, ir, capturar }
}
