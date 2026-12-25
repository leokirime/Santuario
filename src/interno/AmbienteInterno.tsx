import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import fundoTelasInternas from '../../assets/interno/fundo-telas-internas.webp'
import ambienteInterno from '../../assets/referencias/ambiente-interno.png'
import { aquecer } from '../travessia/casas/motor'
import { TravessiaEntreCasas } from '../travessia/casas/TravessiaEntreCasas'
import { ComDados, ProvedorDeDados } from './dados/ProvedorDeDados'
import { ResumoInicial } from './dialogos/ResumoInicial'
import { RestaurarSessao } from './dialogos/sessao'
import { BarraLateral } from './layout/BarraLateral'
import { Palco } from './layout/Palco'
import { TrilhoLateral } from './layout/TrilhoLateral'
import { TELA_INICIAL, type IdTela } from './navegacao'
import { Agenda } from './telas/Agenda'
import { Configuracoes } from './telas/Configuracoes'
import { Historico } from './telas/Historico'
import { Missoes } from './telas/Missoes'
import { Projetos } from './telas/Projetos'
import { Sessoes } from './telas/Sessoes'
import { VisaoGeral } from './telas/VisaoGeral'
import './interno.css'

/**
 * Ambiente interno: estrutura compartilhada (sidebar, palco, cabeçalho) e as sete telas. Entra na
 * Visão Geral depois da travessia de entrada. A navegação é só estado: nada reinicia o Electron
 * nem recarrega a página. O estado ativo é preservado enquanto o ambiente interno está aberto.
 *
 * Cada tela é uma Casa: toda troca efetiva passa pela travessia 3D. Enquanto ela dura, a tela fica
 * inerte e novos pedidos são ignorados (sem fila e sem travessias simultâneas).
 */
export function AmbienteInterno({ aoCruzar, aoMudarTela }: { aoCruzar?: (cruzando: boolean) => void; aoMudarTela?: (tela: IdTela) => void }) {
  const [tela, setTela] = useState<IdTela>(TELA_INICIAL)
  const [travessia, setTravessia] = useState<{ origem: IdTela; destino: IdTela } | null>(null)
  const emCurso = useRef<{ destino: IdTela; focoVisivel: boolean } | null>(null)

  // Com a chegada assentada, deixa a travessia entre Casas pronta para começar sem espera.
  useEffect(() => {
    let cancelar = () => {}
    const espera = setTimeout(() => (cancelar = aquecer()), 400)
    return () => {
      clearTimeout(espera)
      cancelar()
    }
  }, [])

  // O estado da janela e a saída do portal precisam saber da travessia e da Casa atual.
  // No mesmo quadro em que a travessia começa ou acaba: os controles não ficam um quadro defasados.
  useLayoutEffect(() => aoCruzar?.(travessia !== null), [travessia, aoCruzar])
  useEffect(() => aoMudarTela?.(tela), [tela, aoMudarTela])

  const navegar = (destino: IdTela) => {
    if (emCurso.current || destino === tela) return
    emCurso.current = { destino, focoVisivel: document.activeElement?.matches(':focus-visible') ?? false }
    setTravessia({ origem: tela, destino })
  }
  const trocar = useCallback(() => {
    if (emCurso.current) setTela(emCurso.current.destino)
  }, [])
  const chegar = useCallback(() => setTravessia(null), [])

  // Na chegada, o foco fica no item de navegação da Casa (a navegação lateral muda entre telas).
  useEffect(() => {
    const viagem = emCurso.current
    if (travessia || !viagem) return
    emCurso.current = null
    const item = document.querySelector<HTMLButtonElement>(`.tela-interna nav button[data-tela="${viagem.destino}"]`)
    item?.focus({ preventScroll: true, focusVisible: viagem.focoVisivel } as FocusOptions)
  }, [travessia])

  // O fundo das seis telas fica pronto desde a chegada, para a primeira navegação não piscar.
  useEffect(() => {
    new Image().src = fundoTelasInternas
  }, [])

  const conteudo: Record<Exclude<IdTela, 'visao-geral'>, ReactNode> = {
    missoes: <Missoes />,
    projetos: <Projetos />,
    agenda: <Agenda />,
    sessoes: <Sessoes />,
    historico: <Historico />,
    configuracoes: <Configuracoes />,
  }

  return (
    <>
      <main className={`tela-interna${tela === 'visao-geral' ? ' tela-interna--salao' : ''}`} data-tela={tela} inert={travessia !== null}>
        {/* O salão é a imagem que a travessia revelou: mesmo enquadramento, sem salto na chegada. */}
        {tela === 'visao-geral' && (
          <img
            className="tela-interna__cenario"
            src={ambienteInterno}
            alt="Salão interno do templo, com estátuas de guerreiras, chamas azuis e o portal ao fundo da escadaria"
            draggable={false}
          />
        )}
        <Palco>
          <ProvedorDeDados>
            {/* Fundo oficial das seis telas (1672 × 941, o mesmo tamanho do palco): sem corte, escala ou filtro. */}
            {tela !== 'visao-geral' && (
              <img className="tela-interna__fundo" src={fundoTelasInternas} alt="" aria-hidden="true" draggable={false} />
            )}
            {tela === 'visao-geral' ? (
              <>
                <ComDados>
                  <VisaoGeral aoNavegar={navegar} />
                </ComDados>
                {/* Depois da Visão Geral, para ficar acima dela e receber os cliques. */}
                <TrilhoLateral ativa={tela} aoNavegar={navegar} />
              </>
            ) : (
              <>
                <BarraLateral ativa={tela} aoNavegar={navegar} />
                <ComDados>{conteudo[tela]}</ComDados>
              </>
            )}
            <ComDados>
              <ResumoInicial />
              <RestaurarSessao />
            </ComDados>
          </ProvedorDeDados>
        </Palco>
      </main>
      {travessia && (
        <TravessiaEntreCasas key={`${travessia.origem}>${travessia.destino}`} {...travessia} aoTrocar={trocar} aoConcluir={chegar} />
      )}
    </>
  )
}
