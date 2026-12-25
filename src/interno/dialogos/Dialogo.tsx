import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Botao } from '../componentes/Botao'

interface Props {
  titulo: string
  confirmar?: string
  /** Segunda ação no lugar de "Cancelar". */
  alternativa?: { rotulo: string; aoClicar: () => void }
  aoFechar: () => void
  /** Devolve a mensagem do impedimento, ou `null` para fechar. Sem isto, o diálogo só informa. */
  aoConfirmar?: () => Promise<string | null>
  children: ReactNode
}

/** Janela modal sobre o palco: foco no primeiro campo, Esc fecha, erros de regra aparecem aqui. */
export function Dialogo({ titulo, confirmar = 'Salvar', alternativa, aoFechar, aoConfirmar, children }: Props) {
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const caixa = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    // Primeiro campo; sem campos, a ação principal.
    const alvo = caixa.current?.querySelector<HTMLElement>('input, select, textarea') ?? caixa.current?.querySelector<HTMLElement>('[type=submit]')
    alvo?.focus()
    return () => anterior?.focus()
  }, [])

  return (
    <div className="dialogo-fundo" onKeyDown={(e) => e.key === 'Escape' && aoFechar()}>
      <form
        ref={caixa}
        className="dialogo"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          if (!aoConfirmar) return aoFechar()
          if (enviando) return
          setEnviando(true)
          const falha = await aoConfirmar()
          setEnviando(false)
          if (falha) setErro(falha)
          else aoFechar()
        }}
      >
        <h2 className="dialogo__titulo">{titulo}</h2>
        <div className="dialogo__corpo">{children}</div>
        {erro && (
          <p className="dialogo__erro" role="alert">
            {erro}
          </p>
        )}
        <div className="dialogo__acoes">
          {aoConfirmar && (
            <Botao variante="secundario" onClick={alternativa?.aoClicar ?? aoFechar}>
              {alternativa?.rotulo ?? 'Cancelar'}
            </Botao>
          )}
          <Botao variante="primario" type="submit" disabled={enviando}>
            {aoConfirmar ? confirmar : 'Fechar'}
          </Botao>
        </div>
      </form>
    </div>
  )
}

/** Campo de formulário com rótulo visível. */
export function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="formulario__campo">
      <span>{rotulo}</span>
      {children}
    </label>
  )
}
