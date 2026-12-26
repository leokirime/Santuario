import { useCallback, useEffect, useRef, useState } from 'react'
import ambienteInterno from '../assets/referencias/ambiente-interno.png'
import portalExterno from '../assets/referencias/portal-externo.png'
import { AmbienteInterno } from './interno/AmbienteInterno'
import { arteDaTela } from './interno/artes'
import { encerrarSessaoAoSair } from './interno/dados/repositorio.ts'
import { TELA_INICIAL, type IdTela } from './interno/navegacao'
import { ControlesDaJanela } from './janela/ControlesDaJanela'
import { Travessia } from './travessia/Travessia'

/**
 * Exterior: tela inicial. Entrando/saindo: travessia em andamento. Interior: chegada.
 * Transições permitidas: exterior → entrando → interior → saindo → exterior.
 */
type Estado = 'exterior' | 'entrando' | 'interior' | 'saindo'

/**
 * Gatilho de TESTE da saída. O controle definitivo do ambiente interno ainda não foi definido
 * (decisão de produto pendente), então não há botão, menu nem atalho: a saída só é pedida
 * pelo evento `santuario:solicitar-saida` na janela, e apenas (a) em `npm run dev` ou (b) em um
 * build LOCAL de teste (`VITE_TESTE_SAIDA=1`) com a página em `#teste-saida`. Um build normal
 * (sem a variável) não contém o gatilho: a condição é resolvida em tempo de compilação.
 * Veja src/travessia/LEIAME.md.
 */
export const EVENTO_SAIDA_TESTE = 'santuario:solicitar-saida'
const gatilhoDeTesteAtivo = () =>
  import.meta.env.DEV || (import.meta.env.VITE_TESTE_SAIDA === '1' && location.hash === '#teste-saida')

export function App() {
  const [estado, setEstado] = useState<Estado>('exterior')
  // Travessia entre Casas em curso (dentro do ambiente interno) e a Casa atual, para a saída.
  const [cruzando, setCruzando] = useState(false)
  const casaAtual = useRef<IdTela>(TELA_INICIAL)
  const cruzandoAgora = useRef(false)
  const aoCruzar = useCallback((v: boolean) => {
    cruzandoAgora.current = v
    setCruzando(v)
  }, [])
  const aoMudarTela = useCallback((tela: IdTela) => {
    casaAtual.current = tela
  }, [])

  // Deixa as duas cenas prontas antes de usá-las, para as chegadas não engasgarem.
  useEffect(() => {
    for (const src of [ambienteInterno, portalExterno]) new Image().src = src
  }, [])

  // Cada transição só parte do estado esperado: repetições e eventos fora de hora não reiniciam
  // nem sobrepõem animações.
  const entrar = () => setEstado((atual) => (atual === 'exterior' ? 'entrando' : atual))
  // A saída não se sobrepõe a uma travessia entre Casas. Antes da cena, a sessão de foco é
  // encerrada e gravada; se a gravação falhar, fica tudo como está e o aviso aparece na tela.
  const encerrando = useRef(false)
  const sair = useCallback(() => {
    if (cruzandoAgora.current || encerrando.current) return
    encerrando.current = true
    void encerrarSessaoAoSair().then((falha) => {
      encerrando.current = false
      if (!falha && !cruzandoAgora.current) setEstado((atual) => (atual === 'interior' ? 'saindo' : atual))
    })
  }, [])
  const chegarAoInterior = useCallback(() => setEstado('interior'), [])
  const chegarAoExterior = useCallback(() => setEstado('exterior'), [])

  useEffect(() => {
    // A permissão é checada a cada evento: sem o modo de teste, o evento é ignorado.
    const aoSolicitar = () => {
      if (gatilhoDeTesteAtivo()) sair()
    }
    window.addEventListener(EVENTO_SAIDA_TESTE, aoSolicitar)
    return () => window.removeEventListener(EVENTO_SAIDA_TESTE, aoSolicitar)
  }, [sair])

  const emTravessia = estado === 'entrando' || estado === 'saindo'
  const externa = () => (
    <main className={`tela-externa${estado === 'saindo' ? ' tela-externa--saida' : ''}`}>
      <img
        className="tela-externa__cenario"
        src={portalExterno}
        alt="Escadaria entre duas estátuas de guerreiras gregas, que conduz a um portal azul em um templo sob o céu estrelado"
        draggable={false}
      />
      {estado === 'entrando' && <Travessia key="entrada" sentido="entrada" aoConcluir={chegarAoInterior} />}
      {estado === 'saindo' && (
        <Travessia key="saida" sentido="saida" interior={arteDaTela(casaAtual.current)} aoConcluir={chegarAoExterior} />
      )}
      <button
        type="button"
        className={`tela-externa__entrada${emTravessia ? ' tela-externa__entrada--saindo' : ''}`}
        disabled={estado !== 'exterior'}
        onClick={entrar}
      >
        Acessar o Santuário
      </button>
    </main>
  )

  // Uma única camada de controles da janela para o portal, a travessia e o ambiente interno.
  // Na saída, a Casa atual continua por baixo enquanto a interface se desfaz no fundo dela.
  return (
    <ControlesDaJanela cinematica={emTravessia || cruzando}>
      {(estado === 'interior' || estado === 'saindo') && <AmbienteInterno aoCruzar={aoCruzar} aoMudarTela={aoMudarTela} />}
      {estado !== 'interior' && externa()}
    </ControlesDaJanela>
  )
}
