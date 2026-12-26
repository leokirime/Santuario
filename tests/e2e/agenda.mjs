// Agenda no aplicativo real. Os dias são simulados trocando o relógio (Date) só dentro da página,
// numa semana fixa (21 a 27/03/2027, com a Paixão de Cristo no dia 26); o do computador não muda.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import * as c from '../../src/dominio/comandos.ts'
import { dadosIniciais } from '../../src/dominio/tipos.ts'
import { RESULTADOS, compilar, gravarRelatorio, iniciar, preservarFalha, sleep } from './lib.mjs'
import { exigir, ui } from './ui.mjs'

compilar()
const perfil = mkdtempSync(path.join(tmpdir(), 'santuario-e2e-agenda-'))
const capturas = path.join(RESULTADOS, 'agenda')
mkdirSync(capturas, { recursive: true })
const arquivo = path.join(perfil, 'dados.json')
const disco = () => JSON.parse(readFileSync(arquivo, 'utf8'))
const resultados = []

const agora = new Date()
const inicial = c.criarProjeto(dadosIniciais(), { nome: 'Estudos', prazo: '2027-04-30', missao: { nome: 'Leitura', prioridade: 0, prazo: '2027-03-24' } }, agora)
const [projeto] = inicial.projetos
const [missao] = projeto.missoes
// 7 horas realizadas na segunda-feira da semana simulada.
const inicio = new Date('2027-03-22T09:00:00').toISOString()
const fim = new Date('2027-03-22T16:00:00').toISOString()
const sete = 7 * 3_600_000
inicial.sessoes = [
  { id: 's', execucao: 'x', inicio, fim, planejadaMs: sete, realizadaMs: sete, excedenteMs: 0, situacao: 'encerrada',
    trechos: [{ id: 't', sessaoId: 's', projetoId: projeto.id, missaoId: missao.id, etapaId: 'e', projeto: 'Estudos', missao: 'Leitura', etapa: 'Capítulo', inicio, fim, duracaoMs: sete }] },
]
writeFileSync(arquivo, JSON.stringify(inicial))

/** Uma partida com o relógio da página deslocado para `quando`. */
async function partida(nome, quando, fn) {
  let app
  const r = { nome, ok: false }
  try {
    app = await iniciar({ perfil })
    await app.esperar(`document.querySelector('button') && !document.querySelector('button').disabled`, { motivo: 'botão de entrada' })
    await app.clicarNoBotao()
    await app.esperar(`document.querySelector('[data-geral]')`, { motivo: 'Visão Geral com dados', limite: 30000 })
    const u = ui(app, capturas)
    // O resumo inicial é decidido com o relógio real; só depois o relógio é deslocado.
    for (let i = 0; i < 400 && !disco().resumoNaSessao; i++) await sleep(25)
    exigir(disco().resumoNaSessao, 'o resumo inicial não foi registrado')
    await app.avaliar(`(() => {
      const Real = Date
      const desvio = new Real(${JSON.stringify(quando)}).getTime() - Real.now()
      window.Date = class extends Real {
        constructor(...a) { super(...(a.length ? a : [Real.now() + desvio])) }
        static now() { return Real.now() + desvio }
      }
      window.dispatchEvent(new Event('focus'))
    })()`)
    await u.ir('agenda')
    await sleep(300)
    await fn(u)
    exigir(!(await app.avaliar(`!!document.querySelector('[role=dialog]')`)), 'sobrou um diálogo aberto')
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

const coluna = (u, data) => u.app.avaliar(`document.querySelector('.semana [aria-label="${data}"]').innerText`)
const semDialogoAberto = async (u) => !(await u.app.avaliar(`!!document.querySelector('[role=dialog]')`))

await partida('A1 domingo: revisão sem pop-up e metas confirmadas', '2027-03-21T10:00:00', async (u) => {
  exigir(await semDialogoAberto(u), 'o domingo abriu um pop-up')
  await u.esperarTexto('Revisão da semana anterior')
  await u.esperarTexto('Defina hoje as metas desta semana')
  await u.botao('Definir metas')
  await u.preencher('[role=dialog] [name=horas]', '10')
  await u.botao('Confirmar metas')
  await u.semDialogo()
  await u.esperarTexto('Metas confirmadas, fixas nesta semana')
  await u.esperarTexto('planejado 10 h')
  exigir(!(await u.texto()).includes('Definir metas') && !(await u.texto()).includes('Semana livre'), 'metas confirmadas continuam editáveis')
  exigir(disco().agenda.semanas[0].metas[0].minutos === 600, 'meta não gravada')
})

await partida('A2 semana: CLT, feriado, folga, compromisso e prazo atualizado', '2027-03-23T10:00:00', async (u) => {
  await u.esperarTexto('Metas confirmadas, fixas nesta semana')
  exigir((await coluna(u, '22/03/2027')).includes('CLT 07h00–16h30'), 'segunda sem CLT')
  const feriado = await coluna(u, '26/03/2027')
  exigir(feriado.includes('Feriado: Paixão de Cristo') && !feriado.includes('CLT') && !feriado.includes('Folga'), `sexta santa: ${feriado}`)
  exigir(!(await coluna(u, '27/03/2027')).includes('CLT'), 'sábado com CLT')
  await u.app.clicarEm('[aria-label="Folga em 25/03/2027"]')
  await u.app.esperar(`!document.querySelector('.semana [aria-label="25/03/2027"]').innerText.includes('CLT')`, { motivo: 'folga libera a CLT' })
  await u.botao('Novo Evento')
  await u.preencher('[role=dialog] [name=nome]', 'Academia')
  await u.preencher('[role=dialog] [name=data]', '2027-03-25')
  await u.botao('Salvar')
  await u.semDialogo()
  exigir((await coluna(u, '25/03/2027')).includes('Academia'), 'compromisso não apareceu')
  exigir((await coluna(u, '24/03/2027')).includes('Missão Leitura'), 'prazo da missão não apareceu')
  await u.capturar('semana')
  await u.ir('missoes')
  await u.botao('Alterar prazo')
  await u.preencher('[role=dialog] [name=prazo]', '2027-03-27')
  await u.preencher('[role=dialog] textarea', 'mais tempo')
  await u.botao('Salvar')
  await u.semDialogo()
  await u.ir('agenda')
  exigir(!(await coluna(u, '24/03/2027')).includes('Leitura') && (await coluna(u, '27/03/2027')).includes('Missão Leitura'), 'a Agenda não acompanhou o prazo')
  exigir(disco().sessoes.length === 1, 'a Agenda criou sessão')
})

await partida('A3 domingo seguinte: planejado e realizado, sem cobrança', '2027-03-28T10:00:00', async (u) => {
  await u.esperarTexto('Revisão da semana anterior')
  const revisao = await u.app.avaliar(`document.querySelector('[aria-label="Revisão da semana anterior"] ul').innerText`)
  exigir(revisao.includes('planejado 10 h') && revisao.includes('realizado 7 h'), `revisão: ${revisao}`)
  exigir(!(await u.texto()).includes('planejado 10 h · realizado 0 s'), 'a meta foi copiada para a semana nova')
  exigir(!disco().projetos[0].bloqueio && disco().agenda.semanas.length === 1, 'meta não cumprida gerou efeito')
  await u.capturar('revisao-de-domingo')
})

await partida('A4 segunda sem metas: semana livre, imprevisto e nada duplicado', '2027-03-29T10:00:00', async (u) => {
  await u.esperarTexto('As metas são definidas no domingo')
  exigir(!(await u.texto()).includes('Definir metas'), 'metas disponíveis fora do domingo')
  await u.botao('Semana livre')
  await u.esperarTexto('Semana livre.')
  await u.botao('Novo Evento')
  await u.preencher('[role=dialog] [name=nome]', 'Imprevisto')
  await u.botao('Salvar')
  await u.semDialogo()
  await u.botao('Excluir compromisso Imprevisto')
  await u.app.esperar(`!document.querySelector('.semana').innerText.includes('Imprevisto')`, { motivo: 'compromisso excluído' })
  const d = disco()
  exigir(d.agenda.compromissos.map((x) => x.nome).join() === 'Academia' && d.agenda.folgas.join() === '2027-03-25', `gravado: ${JSON.stringify(d.agenda)}`)
  await u.capturar('semana-livre')
})

rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
gravarRelatorio('agenda', resultados)
process.exit(resultados.every((r) => r.ok) ? 0 : 1)
