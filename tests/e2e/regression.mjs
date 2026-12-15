// Suíte funcional de regressão do Santuário (Electron real, build compilado, app://santuario/).
// Uso: npm run test:regression   (--sem-build reaproveita o build já feito; ver nota abaixo)
// Cada teste abre um Electron novo com perfil temporário. Nada é repetido em silêncio: falhou, falhou.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { compilar, executar, gravarRelatorio, RAIZ } from './lib.mjs'
import { testarLimpeza } from './limpeza.mjs'

const INTERIOR = `document.querySelector('.tela-interna__cenario')`
const semBuild = process.argv.includes('--sem-build')

/** O gatilho de teste da saída só existe em build feito com VITE_TESTE_SAIDA=1. */
function gatilhoNoBuild() {
  const dir = path.join(RAIZ, 'dist/assets')
  return readdirSync(dir).some((a) => a.endsWith('.js') && readFileSync(path.join(dir, a), 'utf8').includes('teste-saida'))
}

async function pronto(app) {
  await app.esperar(`document.readyState === 'complete' && document.querySelector('button')`, { motivo: 'o botão não ficou disponível' })
}
async function chegarAoInterior(app, limite = 15000, permitido) {
  const ms = await app.esperar(INTERIOR, { limite, motivo: 'não chegou ao interior' })
  const estado = await app.instantaneo()
  if (estado.canvas !== 0) throw new Error(`canvas residual no interior: ${estado.canvas}`)
  if (await app.ocultoAlgumaVez()) throw new Error('a janela ficou oculta durante o teste (ambiente, não o app)')
  const inesperados = app.eventos.filter((e) => !permitido?.test(e))
  if (inesperados.length) throw new Error(`erros no renderer: ${inesperados.join(' | ')}`)
  return ms
}

const testesNormais = [
  ['T2 clique e navegação até o interior', async (app) => {
    await pronto(app)
    await app.clicarNoBotao()
    await app.esperar(`document.querySelector('canvas')`, { limite: 5000, motivo: 'o clique não iniciou a travessia' })
    const ms = await chegarAoInterior(app)
    return { chegadaMs: ms }
  }],
  ['T3 cliques repetidos não duplicam a animação', async (app) => {
    await pronto(app)
    await app.clicarNoBotao()
    let maxCanvas = 0
    for (let i = 0; i < 12; i++) {
      await app.clicarNoBotao().catch(() => {})
      await app.avaliar(`document.querySelector('button')?.click()`)
      maxCanvas = Math.max(maxCanvas, (await app.instantaneo()).canvas)
    }
    if (maxCanvas > 1) throw new Error(`mais de um canvas simultâneo: ${maxCanvas}`)
    await chegarAoInterior(app)
    return { maxCanvas }
  }],
  ['T4a teclado: Enter no botão focado', async (app) => {
    await pronto(app)
    await app.avaliar(`document.querySelector('button').focus()`)
    await app.teclar('Enter', 'Enter', 13)
    await app.esperar(`document.querySelector('canvas')`, { limite: 5000, motivo: 'Enter não iniciou a travessia' })
    await chegarAoInterior(app)
  }],
  ['T4b teclado: Espaço no botão focado', async (app) => {
    await pronto(app)
    await app.avaliar(`document.querySelector('button').focus()`)
    await app.teclar(' ', 'Space', 32)
    await app.esperar(`document.querySelector('canvas')`, { limite: 5000, motivo: 'Espaço não iniciou a travessia' })
    await chegarAoInterior(app)
  }],
  ['T5 movimento reduzido: esmaecimento sem WebGL', async (app) => {
    await pronto(app)
    await app.enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await app.avaliar(`(() => { window.__gl = 0; const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { if (/webgl/.test(t)) window.__gl++; return o.call(this, t, ...r) } })()`)
    await app.clicarNoBotao()
    const ms = await chegarAoInterior(app, 3000)
    if ((await app.avaliar('window.__gl')) !== 0) throw new Error('pediu contexto WebGL com movimento reduzido')
    return { chegadaMs: ms }
  }],
  ['T6 WebGL indisponível: chega ao interior pelo esmaecimento', async (app) => {
    await pronto(app)
    await app.avaliar(`(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : o.call(this, t, ...r) } })()`)
    await app.clicarNoBotao()
    // O app registra de propósito um console.error ao cair no esmaecimento; ele é a prova do caminho alternativo.
    const aviso = /Travessia 3D indisponível; concluindo com esmaecimento/
    const ms = await chegarAoInterior(app, 3000, aviso)
    if (!app.eventos.some((e) => aviso.test(e))) throw new Error('o aplicativo não passou pelo caminho alternativo esperado')
    return { chegadaMs: ms }
  }],
  ['T10 ambiente interno: Visão Geral, sete telas e navegação por mouse', async (app) => {
    await pronto(app)
    await app.clicarNoBotao()
    await chegarAoInterior(app)
    await app.esperar(`document.querySelector('main[data-tela="visao-geral"]') && document.querySelector('.tela-interna__cenario')`, { motivo: 'a travessia não terminou na Visão Geral com o salão ao fundo' })
    await app.avaliar('window.__marcaDeCarga = 1; window.__navegacoes = performance.getEntriesByType("navigation").length')
    const telas = ['visao-geral', 'missoes', 'projetos', 'agenda', 'sessoes', 'historico', 'configuracoes']
    const titulos = { 'visao-geral': 'Santuário', missoes: 'Missões', projetos: 'Projetos', agenda: 'Agenda', sessoes: 'Sessões', historico: 'Histórico', configuracoes: 'Configurações' }
    for (const tela of telas) {
      await app.clicarEm(`nav button[data-tela="${tela}"]`)
      await app.esperar(`document.querySelector('main[data-tela="${tela}"]')`, { limite: 3000, motivo: `o clique não abriu a tela ${tela}` })
      const r = JSON.parse(await app.avaliar(`JSON.stringify({
        ativos: [...document.querySelectorAll('nav button[aria-current="page"]')].map((b) => b.dataset.tela),
        botoes: document.querySelectorAll('nav button[data-tela]').length,
        titulo: document.querySelector('h1')?.textContent?.trim(),
        perfil: document.querySelector('.perfil')?.getAttribute('aria-label') ?? null,
        salao: !!document.querySelector('.tela-interna__cenario'),
        salaoSrc: document.querySelector('.tela-interna__cenario')?.currentSrc ?? null,
        fundo: (() => { const i = document.querySelector('.tela-interna__fundo'); if (!i) return null; const r = i.getBoundingClientRect(); return { carregado: i.complete, largura: i.naturalWidth, altura: i.naturalHeight, src: i.currentSrc, proporcao: r.width / r.height } })(),
        eixoDoTitulo: (() => { const h = document.querySelector('main.tela-interna h1'); const p = document.querySelector('.palco'); if (!h || !p) return null; const a = h.getBoundingClientRect(); const b = p.getBoundingClientRect(); return ((a.left + a.width / 2) - b.left) / (b.width / 1672) })(),
        louros: (() => { const h = document.querySelector('main.tela-interna h1'); if (!h) return null; const ramos = [...h.querySelectorAll('.louros__ramo')].map((r) => r.getBoundingClientRect()); const tn = [...h.childNodes].find((n) => n.nodeType === 3); if (!tn) return null; const rg = document.createRange(); rg.selectNodeContents(tn); const t = rg.getBoundingClientRect(); const p = document.querySelector('.palco').getBoundingClientRect(); const e = p.width / 1672; return { quantos: ramos.length, tamanhos: ramos.map((r) => [r.width / e, r.height / e]), espEsq: ramos.length === 2 ? (t.left - ramos[0].right) / e : null, espDir: ramos.length === 2 ? (ramos[1].left - t.right) / e : null, dentroDoPalco: ramos.every((r) => r.left >= p.left && r.right <= p.right && r.top >= p.top && r.bottom <= p.bottom), espelhado: [...h.querySelectorAll('.louros__ramo')].map((r) => r.classList.contains('louros__ramo--espelhado')), eixoDoTexto: ((t.left + t.width / 2) - p.left) / e } })(),
        fundoCss: getComputedStyle(document.querySelector('main.tela-interna')).backgroundImage,
        mesmaPagina: window.__marcaDeCarga === 1 && performance.getEntriesByType('navigation').length === window.__navegacoes })`))
      if (r.botoes !== 7) throw new Error(`${tela}: a navegação tem ${r.botoes} itens, esperados 7`)
      if (r.ativos.length !== 1 || r.ativos[0] !== tela) throw new Error(`${tela}: item ativo incorreto: ${r.ativos}`)
      if (r.titulo !== titulos[tela]) throw new Error(`${tela}: título "${r.titulo}", esperado "${titulos[tela]}"`)
      if (!r.mesmaPagina) throw new Error(`${tela}: a página foi recarregada ao navegar`)
      if (r.salao !== (tela === 'visao-geral')) throw new Error(`${tela}: o salão ao fundo deve aparecer só na Visão Geral`)
      if (tela === 'visao-geral') {
        if (r.fundo) throw new Error('a Visão Geral não deve usar o fundo das demais telas')
        if (!/ambiente-interno/.test(r.salaoSrc ?? '')) throw new Error(`a Visão Geral deve manter o salão original: ${r.salaoSrc}`)
      } else {
        if (!r.fundo) throw new Error(`${tela}: o fundo oficial não está presente`)
        if (!/fundo-telas-internas/.test(r.fundo.src)) throw new Error(`${tela}: fundo inesperado: ${r.fundo.src}`)
        if (!r.fundo.carregado || r.fundo.largura !== 1672 || r.fundo.altura !== 941) throw new Error(`${tela}: fundo não carregado ou com tamanho diferente de 1672 × 941`)
        if (Math.abs(r.fundo.proporcao - 1672 / 941) > 0.005) throw new Error(`${tela}: fundo distorcido (proporção ${r.fundo.proporcao})`)
      }
      if (tela !== 'visao-geral' && (r.eixoDoTitulo === null || Math.abs(r.eixoDoTitulo - 836) > 1.5)) throw new Error(`${tela}: H1 fora do eixo central de Missões (836 px): ${r.eixoDoTitulo}`)
      if (tela !== 'visao-geral') {
        const l = r.louros
        if (!l || l.quantos !== 2) throw new Error(`${tela}: o H1 deve ter dois ramos de louro (tem ${l?.quantos})`)
        if (JSON.stringify(l.espelhado) !== '[false,true]') throw new Error(`${tela}: o ramo direito deve ser o espelho do esquerdo`)
        if (Math.abs(l.tamanhos[0][0] - l.tamanhos[1][0]) > 0.5 || Math.abs(l.tamanhos[0][1] - l.tamanhos[1][1]) > 0.5) throw new Error(`${tela}: ramos com tamanhos diferentes`)
        if (Math.abs(l.espEsq - l.espDir) > 1.5) throw new Error(`${tela}: ramos assimétricos (${l.espEsq} × ${l.espDir})`)
        if (!l.dentroDoPalco) throw new Error(`${tela}: ramo cortado fora do palco`)
        if (Math.abs(l.eixoDoTexto - 836) > 1.5) throw new Error(`${tela}: texto do H1 fora do eixo (${l.eixoDoTexto})`)
      }
      if (r.fundoCss !== 'none') throw new Error(`${tela}: o contêiner ainda usa um gradiente de fundo: ${r.fundoCss}`)
      if (tela !== 'visao-geral' && !/Kirime/.test(r.perfil ?? '')) throw new Error(`${tela}: perfil Kirime ausente na sidebar`)
    }
    if (app.eventos.length) throw new Error(`erros no renderer: ${app.eventos.join(' | ')}`)
  }],
  ['T11 ambiente interno: teclado e usuário único', async (app) => {
    await pronto(app)
    await app.clicarNoBotao()
    await chegarAoInterior(app)
    await app.esperar(`document.querySelector('main[data-tela="visao-geral"]')`, { motivo: 'Visão Geral' })
    // Setas movem o foco; Enter e Espaço ativam o item focado.
    await app.avaliar(`document.querySelector('nav button[data-tela="visao-geral"]').focus()`)
    await app.teclar('ArrowDown', 'ArrowDown', 40)
    if ((await app.avaliar('document.activeElement?.dataset.tela')) !== 'missoes') throw new Error('ArrowDown não moveu o foco para Missões')
    await app.teclar('Enter', 'Enter', 13)
    await app.esperar(`document.querySelector('main[data-tela="missoes"]')`, { limite: 3000, motivo: 'Enter não abriu Missões' })
    await app.avaliar(`document.querySelector('nav button[data-tela="projetos"]').focus()`)
    await app.teclar(' ', 'Space', 32)
    await app.esperar(`document.querySelector('main[data-tela="projetos"]')`, { limite: 3000, motivo: 'Espaço não abriu Projetos' })
    await app.avaliar(`document.querySelector('nav button[data-tela="projetos"]').focus()`)
    await app.teclar('End', 'End', 35)
    if ((await app.avaliar('document.activeElement?.dataset.tela')) !== 'configuracoes') throw new Error('End não levou o foco a Configurações')
    await app.teclar('Home', 'Home', 36)
    if ((await app.avaliar('document.activeElement?.dataset.tela')) !== 'visao-geral') throw new Error('Home não levou o foco à Visão Geral')
    // Usuário único: o perfil é só informação, sem seletor, menu nem troca de conta.
    await app.avaliar(`document.querySelector('nav button[data-tela="agenda"]').click()`)
    await app.esperar(`document.querySelector('main[data-tela="agenda"]')`, { limite: 3000, motivo: 'Agenda' })
    const u = JSON.parse(await app.avaliar(`JSON.stringify({
      interativos: document.querySelectorAll('.perfil button, .perfil a, .perfil select, .perfil [role="button"], .perfil [aria-haspopup]').length,
      nome: document.querySelector('.perfil__nome')?.textContent, legenda: document.querySelector('.perfil__legenda')?.textContent,
      contas: /trocar de (conta|perfil|usu[aá]rio)|sair da conta|adicionar conta|novo usu[aá]rio|login/i.test(document.body.innerText) })`))
    if (u.interativos !== 0) throw new Error(`o perfil tem ${u.interativos} controles interativos (deveria ser só informação)`)
    if (u.nome !== 'Kirime' || u.legenda !== 'Perfil Ativo') throw new Error(`perfil inesperado: ${u.nome} / ${u.legenda}`)
    if (u.contas) throw new Error('há texto de gerenciamento de contas na interface')
    if (app.eventos.length) throw new Error(`erros no renderer: ${app.eventos.join(' | ')}`)
  }],
  ['T8 segurança: isolamento, CSP, protocolo e navegação intactos', async (app) => {
    await pronto(app)
    const r = JSON.parse(await app.avaliar(`JSON.stringify({
      origem: location.origin, node: [typeof require, typeof process, typeof Buffer],
      csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content ?? null,
      janela: window.open('https://example.com') })`))
    if (r.origem !== 'app://santuario') throw new Error(`origem: ${r.origem}`)
    if (r.node.some((t) => t !== 'undefined')) throw new Error(`Node exposto ao renderer: ${r.node}`)
    if (!/default-src 'self'/.test(r.csp ?? '') || !/connect-src 'none'/.test(r.csp)) throw new Error(`CSP inesperada: ${r.csp}`)
    if (r.janela !== null) throw new Error('window.open não foi negado')
    const antes = await app.avaliar('location.href')
    await app.avaliar(`location.assign('https://example.com')`)
    await new Promise((x) => setTimeout(x, 400))
    const depois = await app.avaliar('location.href')
    if (depois !== antes) throw new Error(`navegação externa não bloqueada: ${depois}`)
    const main = readFileSync(path.join(RAIZ, 'dist-electron/main.js'), 'utf8')
    for (const t of ['contextIsolation: true', 'nodeIntegration: false', 'sandbox: true']) if (!main.includes(t)) throw new Error(`main.js sem "${t}"`)
    return { csp: r.csp }
  }],
  ['T9 integridade das três referências e do fundo oficial das telas', async () => {
    const esperado = { 'ambiente-interno.png': 'f5dfae084426447f8e54947fafd872e42b8c218d6377e555300200a3735c6ace', 'portal-externo.png': '91177ebe24a931f0b363e6d8d39ad0cce2b2f6c8fbc915cb30d3e2497eaee1f4', 'transicao-portal-referencia.mp4': 'cb8228eb7646735ed01fc011ffae55d7b12c75689d123889bd3e6a3aa08f7bb7' }
    for (const [nome, h] of Object.entries(esperado)) {
      const dir = path.join(RAIZ, 'assets/referencias')
      const real = createHash('sha256').update(readFileSync(path.join(dir, nome))).digest('hex')
      if (real !== h) throw new Error(`${nome}: hash alterado (${real})`)
    }
    // Fundo oficial das seis telas internas, incorporado sem reprocessar (1672 × 941).
    const fundo = createHash('sha256').update(readFileSync(path.join(RAIZ, 'assets/interno/fundo-telas-internas.webp'))).digest('hex')
    if (fundo !== 'ac68279c7b932682f74c70b4b2965a14258fbe54042a5e5dcddf05e9603cad18') throw new Error(`fundo-telas-internas.webp: hash alterado (${fundo})`)
  }],
]

const resultados = []
async function rodar(nome, fn) {
  const r = await executar(nome, fn)
  resultados.push(r)
  console.log(`${r.ok ? 'OK   ' : 'FALHA'} ${nome}${r.ok ? '' : `\n      motivo: ${r.motivo}\n      evidências: ${r.evidencias}`}`)
}

if (!semBuild) { console.log('Compilando o build normal...'); compilar() }
for (const [nome, fn] of testesNormais) await rodar(nome, fn)

// Limpeza de processos e perfis quando a inicialização falha (teste negativo).
for (const r of await testarLimpeza()) {
  resultados.push(r)
  console.log(`${r.ok ? 'OK   ' : 'FALHA'} ${r.nome}${r.ok ? '' : `\n      motivo: ${r.motivo}`}`)
}

// T7 exige o gatilho de teste da saída: build local com VITE_TESTE_SAIDA=1 (a saída não tem controle na interface).
// O build com o gatilho NUNCA pode sobrar: o finally restaura o build normal mesmo se o teste ou a compilação lançarem.
let erroDoBuild
try {
  if (!semBuild) { console.log('Compilando build com o gatilho de teste da saída (apenas local)...'); compilar({ testeSaida: true }) }
  // Gancho de diagnóstico: simula uma exceção com o build de teste ativo, para provar que o finally o restaura.
  if (process.env.E2E_INJETAR_EXCECAO_T7) throw new Error('exceção injetada com o build de teste ativo')
  await rodar('T7 retorno: entrada → saída → nova entrada', async (app) => {
    await pronto(app)
    await app.avaliar(`location.hash = '#teste-saida'`)
    await app.clicarNoBotao()
    await chegarAoInterior(app)
    await app.clicarEm('nav button[data-tela="missoes"]')
    await app.esperar(`document.querySelector('main[data-tela="missoes"]')`, { limite: 3000, motivo: 'navegação interna antes da saída' })
    await app.avaliar(`window.dispatchEvent(new Event('santuario:solicitar-saida'))`)
    await app.esperar(`document.querySelector('canvas')`, { limite: 3000, motivo: 'a saída não iniciou a travessia' })
    await app.esperar(`document.querySelectorAll('canvas').length === 0 && !document.querySelector('.tela-interna__cenario') && document.querySelector('button') && !document.querySelector('button').disabled`, { limite: 15000, motivo: 'a saída não voltou a um exterior utilizável' })
    await app.clicarNoBotao()
    await chegarAoInterior(app)
    await app.esperar(`document.querySelector('main[data-tela="visao-geral"]')`, { limite: 3000, motivo: 'a nova entrada não terminou na Visão Geral' })
  })
} catch (e) {
  erroDoBuild = e
  resultados.push({ nome: 'T7 retorno: entrada → saída → nova entrada', ok: false, motivo: String(e.message ?? e) })
  console.log(`FALHA T7 (exceção)\n      motivo: ${e.message ?? e}`)
} finally {
  if (!semBuild) {
    console.log('Restaurando o build normal...')
    try {
      compilar()
      if (gatilhoNoBuild()) throw new Error('o build restaurado ainda contém o gatilho de teste da saída')
    } catch (e) {
      resultados.push({ nome: 'restauração do build normal', ok: false, motivo: String(e.message ?? e) })
      console.log(`FALHA restauração do build normal\n      motivo: ${e.message ?? e}`)
    }
  }
}
if (erroDoBuild) console.log('(a suíte continuou para restaurar o build e gravar o relatório)')

const falhas = resultados.filter((r) => !r.ok)
const arquivo = gravarRelatorio('regression', resultados)
console.log(`\n${resultados.length - falhas.length}/${resultados.length} testes aprovados. Relatório: ${arquivo.replace(RAIZ, '.')}`)
process.exit(falhas.length ? 1 : 0)
