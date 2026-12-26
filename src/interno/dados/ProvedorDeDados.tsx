import { useContext, useEffect, useState, type ReactNode } from 'react'
import { avaliar } from '../../dominio/bloqueio.ts'
import { ContextoDeDados } from './contexto.ts'
import { assinar, carregar, executar, lerEstado } from './repositorio.ts'

const INTERVALO_DE_ATUALIZACAO = 60_000

export function ProvedorDeDados({ children }: { children: ReactNode }) {
  // Estado do React, e não useSyncExternalStore: este redesenha na hora, antes de quem pediu a
  // gravação fechar o diálogo, que então apontaria para um item que já saiu da lista.
  const [{ dados, erro, falha, execucao, batimento, agora }, setEstado] = useState(lerEstado)
  useEffect(() => {
    const atualizarEstado = () => setEstado(lerEstado())
    const cancelar = assinar(atualizarEstado)
    atualizarEstado()
    return cancelar
  }, [])

  useEffect(() => {
    const atualizar = () => void executar(avaliar)
    void carregar().then(atualizar)
    const relogio = setInterval(atualizar, INTERVALO_DE_ATUALIZACAO)
    window.addEventListener('focus', atualizar)
    return () => {
      clearInterval(relogio)
      window.removeEventListener('focus', atualizar)
    }
  }, [])

  return (
    <ContextoDeDados value={dados ? { dados, agora, execucao, batimento, executar } : null}>
      {children}
      {falha && (
        <p className="falha-de-dados" role="alert">
          Não foi possível gravar os dados ({falha}). A última alteração não foi salva; tente novamente.
        </p>
      )}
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
