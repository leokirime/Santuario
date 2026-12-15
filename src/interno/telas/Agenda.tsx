import { Abas } from '../componentes/Abas'
import { Botao, INDISPONIVEL } from '../componentes/Botao'
import { CartaoDeIndicador } from '../componentes/CartaoDeIndicador'
import { ContainerDeLista } from '../componentes/ContainerDeLista'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Painel } from '../componentes/Painel'
import { Seletor } from '../componentes/Seletor'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

/** Agenda (concept "Agenda"): estrutura da tela; criar e exibir eventos é trabalho futuro. */
export function Agenda() {
  return (
    <>
      <CabecalhoDaPagina
        variante="compacto"
        icone="calendario"
        titulo="Agenda"
        descricao="Organize compromissos, sessões e blocos de foco do seu dia."
      />
      <CartaoDeIndicador icone="calendario" rotulo="Eventos de Hoje" posicao={{ x: 234, y: 160, largura: 256, altura: 70 }} />
      <CartaoDeIndicador icone="confirmado" rotulo="Sessões Planejadas" posicao={{ x: 508, y: 160, largura: 252, altura: 70 }} />
      <CartaoDeIndicador icone="cronometro" rotulo="Tempo Reservado" tom="violeta" posicao={{ x: 777, y: 160, largura: 266, altura: 70 }} />
      <CartaoDeIndicador icone="ampulheta" rotulo="Próxima Sessão" tom="ouro" posicao={{ x: 1060, y: 160, largura: 275, altura: 70 }} />
      <Painel titulo="Mini-calendário" icone="calendario" posicao={{ x: 1362, y: 84, largura: 293, altura: 134 }}>
        <EstadoProvisorio texto="Mini-calendário ainda não implementado" />
      </Painel>

      <div className="barra-de-controles" style={{ left: 234, top: 250, width: 1421, height: 38 }}>
        <Botao variante="secundario" icone="seta-esquerda" aria-label="Semana anterior" {...INDISPONIVEL} />
        <Botao variante="secundario" icone="seta-direita" aria-label="Próxima semana" {...INDISPONIVEL} />
        <Seletor rotulo="Semana exibida" opcoes={[{ valor: 'atual', rotulo: 'Semana atual' }]} disabled />
        <span className="barra-de-controles__espaco" />
        <Abas
          rotulo="Modo de exibição da agenda"
          abas={[
            { id: 'semana', rotulo: 'Semana', icone: 'grade' },
            { id: 'lista', rotulo: 'Lista', icone: 'lista' },
            { id: 'mes', rotulo: 'Mês', icone: 'calendario' },
          ]}
        />
        <span className="barra-de-controles__espaco" />
        <Botao variante="primario" icone="mais" {...INDISPONIVEL}>Novo Evento</Botao>
      </div>

      <Painel rotulo="Calendário semanal" posicao={{ x: 234, y: 305, largura: 1054, altura: 425 }}>
        <EstadoProvisorio texto="Grade semanal ainda não implementada" />
      </Painel>
      <Painel titulo="Detalhes do evento" icone="calendario" posicao={{ x: 1303, y: 305, largura: 352, altura: 430 }}>
        <EstadoProvisorio texto="Selecione um evento (ainda não implementado)" />
      </Painel>
      <Painel titulo="Próximos Eventos" icone="calendario" posicao={{ x: 236, y: 752, largura: 630, altura: 160 }}>
        <ContainerDeLista rotulo="Próximos eventos" />
      </Painel>
      <Painel titulo="Planejamento da Semana" icone="alvo" posicao={{ x: 887, y: 752, largura: 770, altura: 160 }}>
        <ContainerDeLista rotulo="Planejamento da semana" />
      </Painel>
    </>
  )
}
