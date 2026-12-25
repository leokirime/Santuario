import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { avaliar } from '../../dominio/bloqueio.ts'
import { interpretarDados } from '../../dominio/persistencia.ts'
import type { Dados } from '../../dominio/tipos.ts'
import { ContextoDeDados, type Comando } from './contexto.ts'

const INTERVALO_DE_ATUALIZACAO = 60_000

async function carregar(): Promise<Dados> {
  const ponte = window.santuario
  if (!ponte) throw new Error('O armazenamento local não está disponível.')
  const { principal, reserva } = await ponte.carregar()
  try {
    return interpretarDados(principal ?? reserva)
  } catch (erro) {
    // Principal ilegível: usa a cópia de segurança, se houver uma legível.
    if (principal !== null && reserva !== null) return interpretarDados(reserva)
    throw erro
  }
}

/**
 * Guarda os dados em memória e no disco. As gravações são enfileiradas, e o estado só muda depois
 * de gravado: a tela nunca mostra algo que se perderia ao fechar o aplicativo.
 */
export function ProvedorDeDados({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [agora, setAgora] = useState(() => new Date())
  const atual = useRef<Dados | null>(null)
  const fila = useRef<Promise<unknown>>(Promise.resolve())

  const executar = useCallback((comando: Comando) => {
    const tarefa = fila.current.then(async () => {
      if (!atual.current) return 'Os dados ainda não foram carregados.'
      try {
        const instante = new Date()
        const novo = comando(atual.current, instante)
        if (novo !== atual.current) {
          await window.santuario!.salvar(JSON.stringify(novo))
          atual.current = novo
          setDados(novo)
        }
        setAgora(instante)
        return null
      } catch (e) {
        return e instanceof Error ? e.message : String(e)
      }
    })
    fila.current = tarefa
    return tarefa
  }, [])

  useEffect(() => {
    let vigente = true
    carregar().then(
      (lidos) => {
        if (!vigente) return
        atual.current = lidos
        // A primeira tela já mostra atrasos e bloqueios: avalia (e grava) antes de exibir.
        void executar(avaliar).then((falha) => {
          if (falha) setErro(falha)
          else setDados(atual.current)
        })
      },
      (e: unknown) => vigente && setErro(e instanceof Error ? e.message : String(e)),
    )
    const atualizar = () => void executar(avaliar)
    const relogio = setInterval(atualizar, INTERVALO_DE_ATUALIZACAO)
    window.addEventListener('focus', atualizar)
    return () => {
      vigente = false
      clearInterval(relogio)
      window.removeEventListener('focus', atualizar)
    }
  }, [executar])

  return (
    <ContextoDeDados value={dados ? { dados, agora, executar } : null}>
      {children}
      {erro && (
        <p className="falha-de-dados" role="alert">
          Não foi possível ler os dados do Santuário ({erro}). Nada foi alterado no arquivo.
        </p>
      )}
    </ContextoDeDados>
  )
}

/** Só exibe o conteúdo depois que os dados foram lidos; a navegação em volta não espera. */
export function ComDados({ children }: { children: ReactNode }) {
  return useContext(ContextoDeDados) ? children : null
}
