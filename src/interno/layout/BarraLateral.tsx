import { Icone } from '../componentes/Icone'
import { TELAS, type IdTela } from '../navegacao'
import { moverFocoComSetas } from './navegacaoPorTeclado'
import { PerfilPessoal } from './PerfilPessoal'

interface Props {
  ativa: IdTela
  aoNavegar: (id: IdTela) => void
}

/** Sidebar completa (todas as telas, exceto a Visão Geral, que usa o trilho). */
export function BarraLateral({ ativa, aoNavegar }: Props) {
  return (
    <aside className="barra">
      <div className="barra__marca">
        <Icone nome="omega" className="barra__omega" />
        <span className="barra__nome">SANTUÁRIO</span>
      </div>
      <nav aria-label="Navegação principal" onKeyDown={moverFocoComSetas}>
        <ul className="barra__itens">
          {TELAS.map((tela) => (
            <li key={tela.id}>
              <button
                type="button"
                data-tela={tela.id}
                className={`barra__item${tela.id === ativa ? ' barra__item--ativo' : ''}`}
                aria-current={tela.id === ativa ? 'page' : undefined}
                onClick={() => aoNavegar(tela.id)}
              >
                <Icone nome={tela.icone} />
                {tela.rotulo}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <PerfilPessoal />
    </aside>
  )
}
