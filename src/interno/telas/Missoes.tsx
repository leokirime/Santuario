import { Abas } from '../componentes/Abas'
import { Botao, INDISPONIVEL } from '../componentes/Botao'
import { ContainerDeLista } from '../componentes/ContainerDeLista'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Icone } from '../componentes/Icone'
import { Painel } from '../componentes/Painel'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

const INDICADORES = ['Progresso do Dia', 'Missões Concluídas', 'Tempo Focado', 'Nível de Disciplina'] as const

/** Missões (concept "Missões"): estrutura da tela; gerenciar tarefas é trabalho futuro. */
export function Missoes() {
  return (
    <>
      <CabecalhoDaPagina
        variante="centralizado"
        icone="alvo"
        titulo="Missões"
        descricao="SUAS TAREFAS, SEUS OBJETIVOS, SUA EVOLUÇÃO."
        mostrarAvisos={false}
        acoes={<Botao variante="secundario" icone="bandeira" {...INDISPONIVEL}>+ Nova Missão</Botao>}
      />
      <div className="barra-de-controles" style={{ left: 404, top: 205, width: 964, height: 45 }}>
        <Abas
          rotulo="Filtros de missões"
          abas={[
            { id: 'hoje', rotulo: 'Hoje', icone: 'alvo' },
            { id: 'semana', rotulo: 'Esta Semana', icone: 'calendario' },
            { id: 'projetos', rotulo: 'Projetos', icone: 'camadas' },
            { id: 'favoritas', rotulo: 'Favoritas', icone: 'estrela' },
            { id: 'concluidas', rotulo: 'Concluídas', icone: 'confirmado' },
          ]}
        />
      </div>
      <Painel titulo="Missões de Hoje" icone="calendario" posicao={{ x: 268, y: 266, largura: 661, altura: 514 }}>
        <ContainerDeLista rotulo="Missões de hoje" />
      </Painel>
      <Painel titulo="Detalhes da missão" icone="alvo" posicao={{ x: 952, y: 266, largura: 685, altura: 514 }}>
        <EstadoProvisorio texto="Selecione uma missão (ainda não implementado)" />
      </Painel>
      <Painel rotulo="Indicadores do dia" posicao={{ x: 268, y: 812, largura: 1369, altura: 98 }}>
        <ul className="faixa-de-indicadores">
          {INDICADORES.map((rotulo) => (
            <li key={rotulo}>
              <Icone nome="alvo" />
              <span className="faixa-de-indicadores__rotulo">{rotulo}</span>
              <span className="faixa-de-indicadores__valor">—</span>
            </li>
          ))}
        </ul>
      </Painel>
    </>
  )
}
