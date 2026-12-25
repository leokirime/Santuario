import { useEffect, useRef, useState, type MouseEvent as CliqueDoMouse, type ReactNode } from 'react'

/** Canto que revela os controles e a folga que os mantém (evita piscar na borda), em px da janela. */
const REVELA = { largura: 160, altura: 24 }
const MANTEM = { largura: 190, altura: 40 }
const DEMORA_PARA_OCULTAR = 250
/** Um clique feito no instante em que os controles surgem não foi mirado neles. */
const GUARDA_DE_CLIQUE = 150
const INICIAL: EstadoDaJanela = { maximizada: false, telaCheia: false, minimizada: false }

/**
 * Tela Infinita: a área de arraste e os controles da janela, numa única camada sobre toda a
 * aplicação. Durante as travessias os controles somem e o canto não revela nada; Alt+F4, F11 e ESC
 * seguem valendo, porque são tratados no processo principal.
 */
export function ControlesDaJanela({ cinematica, children }: { cinematica: boolean; children: ReactNode }) {
  const ponte = window.santuarioJanela
  const [estado, setEstado] = useState(INICIAL)
  const [revelados, setRevelados] = useState(false)
  const reveladosEm = useRef<number | null>(null)

  useEffect(() => {
    if (!ponte) return
    const cancelar = ponte.aoMudar((novo) => {
      setEstado(novo)
      // A janela mudou de lugar sob o cursor: só um novo movimento revela de novo.
      reveladosEm.current = null
      setRevelados(false)
    })
    void ponte.estado().then(setEstado)
    return cancelar
  }, [ponte])

  useEffect(() => {
    if (cinematica) return
    let espera: ReturnType<typeof setTimeout> | undefined
    const mostrar = () => {
      clearTimeout(espera)
      espera = undefined
      reveladosEm.current ??= performance.now()
      setRevelados(true)
    }
    const ocultar = () => {
      espera ??= setTimeout(() => {
        espera = undefined
        reveladosEm.current = null
        setRevelados(false)
      }, DEMORA_PARA_OCULTAR)
    }
    const mover = (e: MouseEvent) => {
      const zona = reveladosEm.current === null ? REVELA : MANTEM
      // Sobre um botão da tela o cursor é dele: em janelas 16:9 pequenas os cabeçalhos entram no canto.
      const sobreATela = e.target instanceof Element && e.target.closest('button, a, input, select, textarea, label, summary') && !e.target.closest('.janela-controles')
      if (!sobreATela && e.clientX >= innerWidth - zona.largura && e.clientY <= zona.altura) mostrar()
      else ocultar()
    }
    addEventListener('mousemove', mover)
    addEventListener('blur', ocultar)
    document.documentElement.addEventListener('mouseleave', ocultar)
    return () => {
      removeEventListener('mousemove', mover)
      removeEventListener('blur', ocultar)
      document.documentElement.removeEventListener('mouseleave', ocultar)
      clearTimeout(espera)
      reveladosEm.current = null
      setRevelados(false)
    }
  }, [cinematica])

  const agir = (acao: () => Promise<void>) => (e: CliqueDoMouse) => {
    const recemRevelados = reveladosEm.current !== null && performance.now() - reveladosEm.current < GUARDA_DE_CLIQUE
    // detail 0 é teclado.
    if (e.detail > 0 && recemRevelados) return
    void acao()
  }
  const ampliada = estado.maximizada || estado.telaCheia
  // O clique de mouse não fica com o foco: senão, a próxima tecla deixaria os controles presos na tela.
  const semFoco = (e: CliqueDoMouse) => e.preventDefault()

  return (
    <>
      {ponte && !estado.telaCheia && <div className="janela-arraste" aria-hidden="true" />}
      {children}
      {ponte && (
        <div className="janela-controles" role="group" aria-label="Controles da janela" data-revelados={revelados} hidden={cinematica}>
          <button type="button" onMouseDown={semFoco} aria-label="Minimizar" onClick={agir(ponte.minimizar)}>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2 6h8" />
            </svg>
          </button>
          <button type="button" onMouseDown={semFoco} aria-label={ampliada ? 'Restaurar' : 'Maximizar'} onClick={agir(ampliada ? ponte.restaurar : ponte.maximizar)}>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d={ampliada ? 'M2 4h6v6H2zM4 4V2h6v6H8' : 'M2 2h8v8H2z'} />
            </svg>
          </button>
          <button type="button" onMouseDown={semFoco} aria-label="Fechar" onClick={agir(ponte.fechar)}>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
            </svg>
          </button>
        </div>
      )}
    </>
  )
}
