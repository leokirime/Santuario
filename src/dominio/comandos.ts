// Toda alteração dos dados passa por aqui. Cada comando recebe os dados atuais, valida as regras e
// devolve os dados novos por inteiro (operação atômica: ou tudo muda, ou nada). As regras valem
// nesta camada, independentemente do que a interface permita.
import { avaliar, podeExecutar, situacaoDoBloqueio } from './bloqueio.ts'
import {
  ROTULO_DA_SITUACAO,
  ordenar,
  progressoDaMissao,
  progressoDoProjeto,
  situacaoDaMissao,
  situacaoDoProjeto,
} from './calculos.ts'
import { dataDe, dataValida, formatarData } from './datas.ts'
import { novoEvento, novoId } from './eventos.ts'
import {
  PRIORIDADES,
  ROTULO_DO_STATUS,
  STATUS,
  type Dados,
  type Data,
  type Etapa,
  type Evento,
  type Missao,
  type Projeto,
  type Reagendamento,
  type Status,
} from './tipos.ts'

export class ErroDeRegra extends Error {}

export function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new ErroDeRegra(mensagem)
}

const texto = (valor: string | undefined, mensagem: string) => {
  const limpo = valor?.trim() ?? ''
  exigir(limpo, mensagem)
  return limpo
}
const validarPrazo = (prazo: Data) => exigir(dataValida(prazo), 'Informe o prazo de entrega.')
const validarPrioridade = (p: number) => exigir((PRIORIDADES as readonly number[]).includes(p), 'A prioridade vai de 0 a 5.')

function achar(dados: Dados, projetoId: string): Projeto {
  const p = dados.projetos.find((x) => x.id === projetoId)
  exigir(p, 'Projeto não encontrado.')
  return p
}
function acharMissao(dados: Dados, missaoId: string): { projeto: Projeto; missao: Missao } {
  for (const projeto of dados.projetos) {
    const missao = projeto.missoes.find((m) => m.id === missaoId)
    if (missao) return { projeto, missao }
  }
  throw new ErroDeRegra('Missão não encontrada.')
}
const trocarProjeto = (dados: Dados, projeto: Projeto): Dados => ({
  ...dados,
  projetos: dados.projetos.map((p) => (p.id === projeto.id ? projeto : p)),
})
const trocarMissao = (dados: Dados, projeto: Projeto, missao: Missao): Dados =>
  trocarProjeto(dados, { ...projeto, missoes: projeto.missoes.map((m) => (m.id === missao.id ? missao : m)) })
const registrar = (dados: Dados, ...eventos: Evento[]): Dados => ({ ...dados, historico: [...dados.historico, ...eventos] })

export function exigirExecucaoLiberada(dados: Dados, projetoId: string) {
  if (podeExecutar(dados, projetoId)) return
  const s = situacaoDoBloqueio(dados)
  throw new ErroDeRegra(
    s.autorizado
      ? `Execução bloqueada por atraso: resolva primeiro o projeto "${s.autorizado.nome}".`
      : 'Execução bloqueada por atraso: há projetos empatados no prazo; escolha qual resolver primeiro.',
  )
}

/** Conclui os projetos não vazios cujas missões estão todas concluídas. Projeto vazio não muda. */
function concluirProjetos(dados: Dados, agora: Date): Dados {
  let atual = dados
  for (const p of dados.projetos) {
    if (p.concluidoEm || p.missoes.length === 0 || p.missoes.some((m) => !m.concluidaEm)) continue
    const perdido = p.bloqueio?.prazo ?? (p.prazo < dataDe(agora) ? p.prazo : null)
    const eventos = [
      novoEvento(agora, {
        tipo: 'projeto-concluido',
        projetoId: p.id,
        titulo: `Projeto "${p.nome}" concluído${perdido ? ` com atraso (prazo perdido: ${formatarData(perdido)})` : ''}`,
      }),
    ]
    if (p.bloqueio) {
      eventos.push(novoEvento(agora, { tipo: 'bloqueio-encerrado', projetoId: p.id, titulo: `Bloqueio por atraso de "${p.nome}" encerrado` }))
    }
    atual = registrar(trocarProjeto(atual, { ...p, concluidoEm: agora.toISOString(), bloqueio: null }), ...eventos)
  }
  return atual
}

/** Antes: registra atrasos pendentes. Depois: conclui projetos e reavalia bloqueios. */
function executar(dados: Dados, agora: Date, comando: (d: Dados) => Dados): Dados {
  return avaliar(concluirProjetos(comando(avaliar(dados, agora)), agora), agora)
}

export interface NovaMissao {
  nome: string
  prioridade: number
  prazo: Data
}

/** A missão vence até a entrega do projeto, inclusive. */
const validarPrazoNoProjeto = (projeto: Projeto, prazo: Data) =>
  exigir(prazo <= projeto.prazo, `A missão não pode vencer depois do projeto "${projeto.nome}" (entrega em ${formatarData(projeto.prazo)}).`)

function montarMissao(projeto: Projeto, nova: NovaMissao, agora: Date): Missao {
  const nome = texto(nova.nome, 'Informe o nome da missão.')
  validarPrioridade(nova.prioridade)
  validarPrazo(nova.prazo)
  validarPrazoNoProjeto(projeto, nova.prazo)
  return {
    id: novoId(),
    nome,
    prioridade: nova.prioridade,
    // Novas missões entram depois das existentes na ordenação manual.
    ordem: Math.max(agora.getTime(), ...projeto.missoes.map((m) => m.ordem + 1)),
    prazo: nova.prazo,
    prazoOriginal: nova.prazo,
    reagendamentos: [],
    criadaEm: agora.toISOString(),
    iniciadaEm: null,
    concluidaEm: null,
    atrasoRegistrado: null,
    etapas: [],
  }
}

/** Projeto e primeira missão são gravados juntos: se a missão for recusada, nada é criado. */
export function criarProjeto(dados: Dados, novo: { nome: string; prazo: Data; missao: NovaMissao }, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const nome = texto(novo.nome, 'Informe o nome do projeto.')
    validarPrazo(novo.prazo)
    const projeto: Projeto = {
      id: novoId(),
      nome,
      prazo: novo.prazo,
      prazoOriginal: novo.prazo,
      reagendamentos: [],
      criadoEm: agora.toISOString(),
      concluidoEm: null,
      bloqueio: null,
      missoes: [],
    }
    return { ...d, projetos: [...d.projetos, { ...projeto, missoes: [montarMissao(projeto, novo.missao, agora)] }] }
  })
}

export function criarMissao(dados: Dados, projetoId: string, nova: NovaMissao, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const projeto = achar(d, projetoId)
    exigir(!projeto.concluidoEm, 'Projeto concluído: a nova missão é cadastrada pela reabertura, no Histórico.')
    return trocarProjeto(d, { ...projeto, missoes: [...projeto.missoes, montarMissao(projeto, nova, agora)] })
  })
}

export interface EtapaEditada {
  id?: string
  nome: string
  peso: number
  prioridade: number
}

/** Define a estrutura de etapas (nomes, pesos, prioridades). Só antes do início da missão. */
export function definirEtapas(dados: Dados, missaoId: string, etapas: readonly EtapaEditada[], agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const { projeto, missao } = acharMissao(d, missaoId)
    exigir(!missao.iniciadaEm, 'Missão iniciada: não é possível incluir ou excluir etapas nem alterar pesos.')
    exigir(etapas.length > 0, 'Cadastre ao menos uma etapa.')
    for (const e of etapas) {
      exigir(e.nome.trim(), 'Toda etapa precisa de um nome.')
      exigir(Number.isFinite(e.peso) && e.peso > 0, 'Todo peso precisa ser maior que zero.')
      validarPrioridade(e.prioridade)
    }
    const centesimos = etapas.reduce((s, e) => s + Math.round(e.peso * 100), 0)
    exigir(centesimos === 10_000, `A soma dos pesos deve ser exatamente 100% (está em ${centesimos / 100}%).`)
    const novas: Etapa[] = etapas.map((e, i) => ({
      id: e.id ?? novoId(),
      nome: e.nome.trim(),
      peso: e.peso,
      prioridade: e.prioridade,
      ordem: i,
      status: 'nao-iniciada',
    }))
    return trocarMissao(d, projeto, { ...missao, etapas: novas })
  })
}

export function alterarStatus(
  dados: Dados,
  missaoId: string,
  etapaId: string,
  novo: Status,
  opcoes: { justificativa?: string; observacao?: string },
  agora: Date,
): Dados {
  return executar(dados, agora, (d) => {
    const { projeto, missao } = acharMissao(d, missaoId)
    exigir(!missao.concluidaEm, 'Missão concluída: a reabertura é feita pelo Histórico.')
    const etapa = missao.etapas.find((e) => e.id === etapaId)
    exigir(etapa, 'Etapa não encontrada.')
    const de = STATUS.indexOf(etapa.status)
    const para = STATUS.indexOf(novo)
    exigir(para >= 0 && para !== de, 'Escolha um status diferente do atual.')
    exigirExecucaoLiberada(d, projeto.id)

    const ignorados = para > de + 1 ? STATUS.slice(de + 1, para).map((s) => ROTULO_DO_STATUS[s]) : []
    const justificativa = ignorados.length ? texto(opcoes.justificativa, 'Pular estados exige justificativa.') : undefined
    const inicia = !missao.iniciadaEm
    const antes = progressoDaMissao(missao)
    const etapas = missao.etapas.map((e) => (e.id === etapaId ? { ...e, status: novo } : e))
    const concluiu = etapas.every((e) => e.status === 'concluida')
    const atualizada: Missao = {
      ...missao,
      etapas,
      iniciadaEm: missao.iniciadaEm ?? agora.toISOString(),
      concluidaEm: concluiu ? agora.toISOString() : null,
    }
    const base = { projetoId: projeto.id, missaoId: missao.id }
    const eventos: Evento[] = []
    if (inicia) eventos.push(novoEvento(agora, { ...base, tipo: 'missao-iniciada', titulo: `Missão "${missao.nome}" iniciada` }))
    eventos.push(
      novoEvento(agora, {
        ...base,
        tipo: 'status',
        titulo: `Etapa "${etapa.nome}" de "${missao.nome}": ${ROTULO_DO_STATUS[etapa.status]} → ${ROTULO_DO_STATUS[novo]}`,
        de: etapa.status,
        para: novo,
        estadosIgnorados: ignorados.length ? ignorados : undefined,
        justificativa,
        observacaoAutomatica:
          para < de
            ? `Regressão de "${ROTULO_DO_STATUS[etapa.status]}" para "${ROTULO_DO_STATUS[novo]}": o progresso da missão foi recalculado.`
            : undefined,
        observacao: opcoes.observacao?.trim() || undefined,
        impacto: { antes, depois: progressoDaMissao(atualizada) },
      }),
    )
    if (concluiu) {
      const atrasada = missao.prazo < dataDe(agora)
      eventos.push(
        novoEvento(agora, {
          ...base,
          tipo: 'missao-concluida',
          titulo: `Missão "${missao.nome}" concluída${atrasada ? ` com atraso (prazo: ${formatarData(missao.prazo)})` : ''}`,
        }),
      )
    }
    return registrar(trocarMissao(d, projeto, atualizada), ...eventos)
  })
}

/** Troca a posição com o vizinho de MESMA prioridade (desempate manual). */
function mover<T extends { id: string; prioridade: number; ordem: number }>(itens: readonly T[], id: string, passo: 1 | -1): T[] {
  const item = itens.find((i) => i.id === id)
  exigir(item, 'Item não encontrado.')
  const grupo = ordenar(itens.filter((i) => i.prioridade === item.prioridade))
  const vizinho = grupo[grupo.findIndex((i) => i.id === id) + passo]
  if (!vizinho) return [...itens]
  return itens.map((i) => (i.id === item.id ? { ...i, ordem: vizinho.ordem } : i.id === vizinho.id ? { ...i, ordem: item.ordem } : i))
}

export function moverEtapa(dados: Dados, missaoId: string, etapaId: string, passo: 1 | -1, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const { projeto, missao } = acharMissao(d, missaoId)
    return trocarMissao(d, projeto, { ...missao, etapas: mover(missao.etapas, etapaId, passo) })
  })
}

/** Missões pendentes são ordenadas entre si, em todos os projetos. */
export function moverMissao(dados: Dados, missaoId: string, passo: 1 | -1, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const pendentes = d.projetos.flatMap((p) => p.missoes).filter((m) => !m.concluidaEm)
    const ordens = new Map(mover(pendentes, missaoId, passo).map((m) => [m.id, m.ordem]))
    return { ...d, projetos: d.projetos.map((p) => ({ ...p, missoes: p.missoes.map((m) => ({ ...m, ordem: ordens.get(m.id) ?? m.ordem })) })) }
  })
}

function reagendado<T extends { prazo: Data; reagendamentos: Reagendamento[] }>(item: T, novo: Data, justificativa: string, agora: Date): T {
  validarPrazo(novo)
  exigir(novo !== item.prazo, 'Informe um prazo diferente do atual.')
  const motivo = texto(justificativa, 'Alterar o prazo exige justificativa.')
  return { ...item, prazo: novo, reagendamentos: [...item.reagendamentos, { quando: agora.toISOString(), anterior: item.prazo, novo, justificativa: motivo }] }
}

function eventoDePrazo(
  agora: Date,
  base: { projetoId: string; missaoId?: string },
  alvo: { nome: string; prazo: Data; prazoOriginal: Data },
  novo: Data,
  justificativa: string,
) {
  return novoEvento(agora, {
    ...base,
    tipo: 'prazo',
    titulo: `Prazo de ${alvo.nome}: ${formatarData(alvo.prazo)} → ${formatarData(novo)} (original: ${formatarData(alvo.prazoOriginal)})`,
    de: alvo.prazo,
    para: novo,
    justificativa: justificativa.trim(),
  })
}

export function reagendarProjeto(dados: Dados, projetoId: string, novo: Data, justificativa: string, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const p = achar(d, projetoId)
    exigir(!p.concluidoEm, 'Projeto concluído não pode ser reagendado.')
    const atualizado = reagendado(p, novo, justificativa, agora)
    // Antecipar não pode deixar missões depois da entrega. Prorrogar nunca cria essa situação.
    const depois = novo < p.prazo ? p.missoes.filter((m) => m.prazo > novo) : []
    exigir(
      depois.length === 0,
      `Não é possível antecipar o prazo para ${formatarData(novo)}. Vencem depois dessa data: ${depois
        .map((m) => `"${m.nome}" (${formatarData(m.prazo)}${m.concluidaEm ? ', concluída' : ''})`)
        .join(', ')}.`,
    )
    const evento = eventoDePrazo(agora, { projetoId: p.id }, { ...p, nome: `projeto "${p.nome}"` }, novo, justificativa)
    return registrar(trocarProjeto(d, atualizado), evento)
  })
}

export function reagendarMissao(dados: Dados, missaoId: string, novo: Data, justificativa: string, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const { projeto, missao } = acharMissao(d, missaoId)
    exigir(!missao.concluidaEm, 'Missão concluída não pode ser reagendada.')
    const atualizada = reagendado(missao, novo, justificativa, agora)
    validarPrazoNoProjeto(projeto, novo)
    const evento = eventoDePrazo(agora, { projetoId: projeto.id, missaoId }, { ...missao, nome: `missão "${missao.nome}"` }, novo, justificativa)
    return registrar(trocarMissao(d, projeto, atualizada), evento)
  })
}

function exigirExclusao(justificativa: string, confirmado: boolean) {
  const motivo = texto(justificativa, 'A exclusão exige justificativa.')
  exigir(confirmado, 'Confirme a exclusão definitiva.')
  return motivo
}

export function excluirMissao(dados: Dados, missaoId: string, justificativa: string, confirmado: boolean, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const motivo = exigirExclusao(justificativa, confirmado)
    const { projeto, missao } = acharMissao(d, missaoId)
    exigir(
      projeto.missoes.length > 1,
      `"${missao.nome}" é a única missão do projeto "${projeto.nome}". Cadastre outra antes, ou exclua o projeto inteiro.`,
    )
    const semMissao = trocarProjeto(d, { ...projeto, missoes: projeto.missoes.filter((m) => m.id !== missaoId) })
    return {
      ...semMissao,
      // Da missão excluída permanece somente o registro administrativo.
      historico: semMissao.historico.filter((e) => e.missaoId !== missaoId),
      exclusoes: [
        ...d.exclusoes,
        {
          id: novoId(),
          tipo: 'missao' as const,
          nome: missao.nome,
          projetoVinculado: projeto.nome,
          quando: agora.toISOString(),
          justificativa: motivo,
          progresso: progressoDaMissao(missao),
          situacaoDoPrazo: ROTULO_DA_SITUACAO[situacaoDaMissao(missao, agora)],
        },
      ],
    }
  })
}

export function excluirProjeto(dados: Dados, projetoId: string, justificativa: string, confirmado: boolean, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const motivo = exigirExclusao(justificativa, confirmado)
    const projeto = achar(d, projetoId)
    return {
      ...d,
      projetos: d.projetos.filter((p) => p.id !== projetoId),
      historico: d.historico.filter((e) => e.projetoId !== projetoId),
      exclusoes: [
        ...d.exclusoes,
        {
          id: novoId(),
          tipo: 'projeto' as const,
          nome: projeto.nome,
          projetoVinculado: null,
          quando: agora.toISOString(),
          justificativa: motivo,
          progresso: progressoDoProjeto(projeto),
          situacaoDoPrazo: ROTULO_DA_SITUACAO[situacaoDoProjeto(projeto, agora)],
        },
      ],
    }
  })
}

export function reabrirMissao(
  dados: Dados,
  missaoId: string,
  justificativa: string,
  retomadas: readonly { etapaId: string; status: Status }[],
  agora: Date,
): Dados {
  return executar(dados, agora, (d) => {
    const { projeto, missao } = acharMissao(d, missaoId)
    exigir(missao.concluidaEm, 'Somente missões concluídas são reabertas.')
    const motivo = texto(justificativa, 'A reabertura exige justificativa.')
    exigir(retomadas.length > 0, 'Selecione ao menos uma etapa para retomar.')
    exigir(
      retomadas.every((r) => STATUS.includes(r.status) && r.status !== 'concluida' && missao.etapas.some((e) => e.id === r.etapaId)),
      'Defina um status não concluído para cada etapa retomada.',
    )
    exigirExecucaoLiberada(d, projeto.id)
    const etapas = missao.etapas.map((e) => {
      const r = retomadas.find((x) => x.etapaId === e.id)
      return r ? { ...e, status: r.status } : e
    })
    const atualizada: Missao = { ...missao, etapas, concluidaEm: null }
    const retomado = retomadas.map((r) => `${missao.etapas.find((e) => e.id === r.etapaId)!.nome}: ${ROTULO_DO_STATUS[r.status]}`)
    const eventos = [
      novoEvento(agora, {
        projetoId: projeto.id,
        missaoId,
        tipo: 'missao-reaberta',
        titulo: `Missão "${missao.nome}" reaberta (${retomado.join('; ')})`,
        justificativa: motivo,
        impacto: { antes: progressoDaMissao(missao), depois: progressoDaMissao(atualizada) },
      }),
    ]
    if (projeto.concluidoEm) {
      eventos.push(novoEvento(agora, { projetoId: projeto.id, tipo: 'projeto-reaberto', titulo: `Projeto "${projeto.nome}" reativado pela reabertura de uma missão` }))
    }
    return registrar(trocarMissao(d, { ...projeto, concluidoEm: null }, atualizada), ...eventos)
  })
}

/** Reabre um projeto concluído e cadastra a nova missão na mesma operação. */
export function reabrirProjetoComMissao(dados: Dados, projetoId: string, justificativa: string, nova: NovaMissao, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    const projeto = achar(d, projetoId)
    exigir(projeto.concluidoEm, 'Somente projetos concluídos são reabertos.')
    const motivo = texto(justificativa, 'A reabertura exige justificativa.')
    const missao = montarMissao(projeto, nova, agora)
    return registrar(
      trocarProjeto(d, { ...projeto, concluidoEm: null, missoes: [...projeto.missoes, missao] }),
      novoEvento(agora, {
        projetoId,
        tipo: 'projeto-reaberto',
        titulo: `Projeto "${projeto.nome}" reaberto para a nova missão "${missao.nome}"`,
        justificativa: motivo,
      }),
    )
  })
}

/** Desempate manual entre projetos atrasados (o usuário avalia a menor complexidade). */
export function escolherProjetoBloqueado(dados: Dados, projetoId: string, agora: Date): Dados {
  return executar(dados, agora, (d) => {
    exigir(
      situacaoDoBloqueio(d).empatados.some((p) => p.id === projetoId),
      'A escolha vale apenas entre projetos empatados no prazo mais antigo.',
    )
    return { ...d, escolhaDeBloqueio: projetoId }
  })
}
