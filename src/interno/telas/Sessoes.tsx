import { Abas } from '../componentes/Abas'
import { Botao, INDISPONIVEL } from '../componentes/Botao'
import { CartaoDeIndicador } from '../componentes/CartaoDeIndicador'
import { ContainerDeLista } from '../componentes/ContainerDeLista'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Painel } from '../componentes/Painel'
import { Seletor } from '../componentes/Seletor'
import { TituloDeSecao } from '../componentes/TituloDeSecao'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

/** Sessões (concept "Sessões"): estrutura da tela; temporizadores funcionais são trabalho futuro. */
export function Sessoes() {
  return (
    <>
      <CabecalhoDaPagina
        variante="compacto"
        icone="reproduzir"
        titulo="Sessões"
        descricao="Gerencie seus blocos de foco, acompanhe o tempo e mantenha a constância."
      />
      <CartaoDeIndicador icone="ampulheta" rotulo="Tempo total de foco" posicao={{ x: 285, y: 168, largura: 340, altura: 90 }} />
      <CartaoDeIndicador icone="reproduzir" rotulo="Sessões realizadas" posicao={{ x: 636, y: 168, largura: 324, altura: 90 }} />
      <CartaoDeIndicador icone="calendario" rotulo="Sequência atual" posicao={{ x: 984, y: 168, largura: 316, altura: 90 }} />
      <CartaoDeIndicador icone="alvo" rotulo="Taxa de foco média" tom="violeta" posicao={{ x: 1322, y: 168, largura: 323, altura: 90 }} />

      <Painel titulo="Nova Sessão" icone="estrela" posicao={{ x: 268, y: 286, largura: 365, altura: 347 }}>
        <TituloDeSecao texto="Tipo de Foco" />
        <Seletor rotulo="Tipo de foco" opcoes={[{ valor: 'nenhum', rotulo: 'Selecione' }]} disabled />
        <TituloDeSecao texto="Duração" />
        <Abas
          rotulo="Duração da sessão"
          abas={[
            { id: '25', rotulo: '25 min' },
            { id: '50', rotulo: '50 min' },
            { id: '90', rotulo: '90 min' },
            { id: 'personalizado', rotulo: 'Personalizado' },
          ]}
        />
        <Botao variante="primario" icone="reproduzir" {...INDISPONIVEL}>Iniciar Sessão</Botao>
      </Painel>
      <Painel titulo="Sessão Atual" posicao={{ x: 657, y: 285, largura: 555, altura: 355 }} destaque>
        <p className="visao__relogio" aria-label="Nenhuma sessão em andamento">--:--:--</p>
        <EstadoProvisorio texto="Temporizador ainda não implementado" />
      </Painel>
      <Painel titulo="Fila de Sessões" icone="lista" posicao={{ x: 1235, y: 286, largura: 410, altura: 347 }}>
        <ContainerDeLista rotulo="Fila de sessões" />
      </Painel>
      <Painel titulo="Foco de Hoje" icone="alvo" posicao={{ x: 268, y: 660, largura: 648, altura: 229 }}>
        <ContainerDeLista rotulo="Foco de hoje" />
      </Painel>
      <Painel titulo="Consistência Semanal" icone="calendario" posicao={{ x: 940, y: 660, largura: 705, altura: 229 }}>
        <EstadoProvisorio texto="Gráfico ainda não implementado" />
      </Painel>
    </>
  )
}
