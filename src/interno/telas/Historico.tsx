import { Abas } from '../componentes/Abas'
import { CampoDeTexto } from '../componentes/CampoDeTexto'
import { CartaoDeIndicador } from '../componentes/CartaoDeIndicador'
import { ContainerDeLista } from '../componentes/ContainerDeLista'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Painel } from '../componentes/Painel'
import { Seletor } from '../componentes/Seletor'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

/** Histórico (concept "Histórico"): estrutura da tela; calcular estatísticas é trabalho futuro. */
export function Historico() {
  return (
    <>
      <CabecalhoDaPagina
        icone="historico"
        titulo="Histórico"
        descricao="Acompanhe registros e evolução de produtividade."
      />
      <CartaoDeIndicador icone="cronometro" rotulo="Tempo total de foco" posicao={{ x: 284, y: 190, largura: 330, altura: 91 }} />
      <CartaoDeIndicador icone="confirmado" rotulo="Sessões concluídas" posicao={{ x: 636, y: 190, largura: 320, altura: 91 }} />
      <CartaoDeIndicador icone="chama" rotulo="Sequência atual" tom="violeta" posicao={{ x: 977, y: 190, largura: 320, altura: 91 }} />
      <CartaoDeIndicador icone="alvo" rotulo="Taxa média de foco" tom="ouro" posicao={{ x: 1321, y: 190, largura: 320, altura: 91 }} />

      <div className="barra-de-controles" style={{ left: 284, top: 303, width: 1356, height: 44 }}>
        <CampoDeTexto rotulo="Buscar no histórico" icone="busca" placeholder="Buscar no histórico (projeto, missão, nota...)" disabled />
        <Seletor rotulo="Filtros" icone="filtro" opcoes={[{ valor: 'todos', rotulo: 'Filtros' }]} disabled />
        <Seletor rotulo="Período" icone="calendario" opcoes={[{ valor: '30', rotulo: 'Últimos 30 dias' }]} disabled />
        <Abas
          rotulo="Modo de exibição do histórico"
          abas={[
            { id: 'grade', rotulo: 'Grade', icone: 'grade' },
            { id: 'lista', rotulo: 'Lista', icone: 'lista' },
          ]}
        />
      </div>

      <Painel titulo="Atividade recente" icone="camadas" posicao={{ x: 275, y: 366, largura: 611, altura: 526 }}>
        <ContainerDeLista rotulo="Atividade recente" />
      </Painel>
      <Painel titulo="Evolução de Foco" icone="historico" posicao={{ x: 906, y: 366, largura: 740, altura: 258 }}>
        <EstadoProvisorio texto="Gráfico ainda não implementado" />
      </Painel>
      <Painel titulo="Resumo do período" icone="trofeu" posicao={{ x: 906, y: 638, largura: 740, altura: 254 }}>
        <EstadoProvisorio />
      </Painel>
    </>
  )
}
