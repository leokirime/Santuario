// Dados em memória e no disco, num único lugar para toda a execução: as gravações são enfileiradas
// e o fechamento do aplicativo usa a mesma fila das telas. O estado só muda depois de gravado.
import { avaliar } from '../../dominio/bloqueio.ts'
import { carregarDados } from '../../dominio/persistencia.ts'
import { descontarSuspensao, encerrarAoFechar, type Batimento } from '../../dominio/sessoes.ts'
import type { Dados } from '../../dominio/tipos.ts'
import type { Comando } from './contexto.ts'

interface Estado {
  dados: Dados | null
  erro: string | null
  /** A última gravação falhou: nada foi publicado e o disco continua como antes. */
  falha: string | null
  /** Identifica esta execução do aplicativo. */
  execucao: string
  /** Último sinal de vida deixado pela execução anterior. */
  batimento: Batimento | null
  agora: Date
}

let estado: Estado = { dados: null, erro: null, falha: null, execucao: '', batimento: null, agora: new Date() }
const ouvintes = new Set<() => void>()
let fila: Promise<unknown> = Promise.resolve()
let carga: Promise<void> | undefined
/** Descontos de suspensão ainda não gravados: entram antes do próximo comando que der certo. */
let pendentes: ((dados: Dados) => Dados)[] = []

function publicar(parte: Partial<Estado>) {
  estado = { ...estado, ...parte }
  ouvintes.forEach((avisar) => avisar())
}
const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => void ouvintes.delete(ouvinte)
}
export const lerEstado = () => estado

export function executar(comando: Comando): Promise<string | null> {
  const tarefa = fila.then(async () => {
    if (!estado.dados) return 'Os dados ainda não foram carregados.'
    try {
      const agora = new Date()
      const aplicando = pendentes.length
      const novo = comando(pendentes.reduce((dados, desconto) => desconto(dados), estado.dados), agora)
      if (novo !== estado.dados) {
        await window.santuario!.salvar(JSON.stringify(novo)).catch((e: unknown) => {
          publicar({ falha: mensagem(e) })
          throw e
        })
        publicar({ falha: null })
      }
      pendentes = pendentes.slice(aplicando)
      publicar({ dados: novo, agora })
      return null
    } catch (e) {
      return mensagem(e)
    }
  })
  fila = tarefa
  return tarefa
}

async function ler(): Promise<Dados> {
  const ponte = window.santuario
  if (!ponte) throw new Error('O armazenamento local não está disponível.')
  const { principal, reserva } = await ponte.carregar()
  return carregarDados(principal, reserva)
}

export function carregar(): Promise<void> {
  carga ??= (async () => {
    const lidos = await ler()
    const { execucao, batimento } = await window.santuario!.execucao()
    const agora = new Date()
    // A primeira tela já mostra atrasos e bloqueios: avalia (e grava) antes de exibir.
    const dados = avaliar(lidos, agora)
    if (dados !== lidos) await window.santuario!.salvar(JSON.stringify(dados))
    publicar({ dados, execucao, batimento, agora })
  })().catch((e: unknown) => publicar({ erro: mensagem(e) }))
  return carga
}

/** Saída pelo portal: encerra e grava a sessão. Devolve a mensagem se não foi possível gravar. */
export const encerrarSessaoAoSair = (): Promise<string | null> =>
  estado.dados ? executar((dados, agora) => encerrarAoFechar(dados, estado.execucao, agora)) : Promise.resolve(null)

window.santuario?.aoRetomar((de, ate) => {
  pendentes.push((dados) => descontarSuspensao(dados, estado.execucao, de, ate))
  void executar((dados) => dados)
})

// Fechamento normal: encerra a sessão desta execução; o processo principal fecha após a gravação.
window.santuario?.aoEncerrar(() => void executar((dados, agora) => encerrarAoFechar(dados, estado.execucao, agora)))
