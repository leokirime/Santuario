import { useEffect, useState, type ReactNode } from 'react'
import fundoTelasInternas from '../../assets/interno/fundo-telas-internas.webp'
import ambienteInterno from '../../assets/referencias/ambiente-interno.png'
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
 */
export function AmbienteInterno() {
  const [tela, setTela] = useState<IdTela>(TELA_INICIAL)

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
    <main className={`tela-interna${tela === 'visao-geral' ? ' tela-interna--salao' : ''}`} data-tela={tela}>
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
                <VisaoGeral aoNavegar={setTela} />
              </ComDados>
              {/* Depois da Visão Geral, para ficar acima dela e receber os cliques. */}
              <TrilhoLateral ativa={tela} aoNavegar={setTela} />
            </>
          ) : (
            <>
              <BarraLateral ativa={tela} aoNavegar={setTela} />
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
  )
}
