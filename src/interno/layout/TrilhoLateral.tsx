import { Icone } from '../componentes/Icone'
import { TELAS, type IdTela } from '../navegacao'
import { moverFocoComSetas } from './navegacaoPorTeclado'

interface Props {
  ativa: IdTela
  aoNavegar: (id: IdTela) => void
}

/**
 * Trilho estreito, só de ícones, usado na Visão Geral (o concept dessa tela difere das demais).
 * A estrela do topo é ornamento.
 */
export function TrilhoLateral({ ativa, aoNavegar }: Props) {
  return (
    <aside className="trilho">
      <Icone nome="estrela" className="trilho__estrela" />
      <nav aria-label="Navegação principal" onKeyDown={moverFocoComSetas}>
        <ul className="trilho__itens">
          {TELAS.map((tela) => (
            <li key={tela.id}>
              <button
                type="button"
                data-tela={tela.id}
                className={`trilho__item${tela.id === ativa ? ' trilho__item--ativo' : ''}`}
                aria-current={tela.id === ativa ? 'page' : undefined}
                aria-label={tela.rotulo}
                title={tela.rotulo}
                onClick={() => aoNavegar(tela.id)}
              >
                <Icone nome={tela.icone} />
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
