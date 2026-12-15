import { Abas } from '../componentes/Abas'
import { Botao, INDISPONIVEL } from '../componentes/Botao'
import { CampoDeTexto } from '../componentes/CampoDeTexto'
import { CartaoDeIndicador } from '../componentes/CartaoDeIndicador'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Painel } from '../componentes/Painel'
import { Seletor } from '../componentes/Seletor'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

/** Projetos (concept "projeto"): estrutura da tela; armazenar projetos é trabalho futuro. */
export function Projetos() {
  return (
    <>
      <CabecalhoDaPagina
        icone="camadas"
        titulo="Projetos"
        descricao="Planeje, desenvolva e conclua suas grandes missões."
      />
      <CartaoDeIndicador icone="pasta" rotulo="Projetos Ativos" posicao={{ x: 281, y: 206, largura: 321, altura: 93 }} />
      <CartaoDeIndicador icone="confirmado" rotulo="Concluídos" posicao={{ x: 627, y: 206, largura: 308, altura: 93 }} />
      <CartaoDeIndicador icone="alvo" rotulo="Progresso Geral" tom="violeta" posicao={{ x: 960, y: 206, largura: 328, altura: 93 }} />
      <CartaoDeIndicador icone="trofeu" rotulo="Metas do Mês" tom="ouro" posicao={{ x: 1313, y: 206, largura: 324, altura: 93 }} />

      <div className="barra-de-controles" style={{ left: 281, top: 325, width: 1356, height: 58 }}>
        <CampoDeTexto rotulo="Buscar projeto" icone="busca" placeholder="Buscar projeto..." disabled />
        <Seletor rotulo="Filtros" icone="filtro" opcoes={[{ valor: 'todos', rotulo: 'Filtros' }]} disabled />
        <Abas
          rotulo="Modo de exibição dos projetos"
          abas={[
            { id: 'grade', rotulo: 'Grade', icone: 'grade' },
            { id: 'lista', rotulo: 'Lista', icone: 'lista' },
          ]}
        />
        <Botao variante="primario" icone="mais" {...INDISPONIVEL}>Novo Projeto</Botao>
      </div>

      {[
        { x: 281, y: 410, largura: 666, altura: 225 },
        { x: 977, y: 410, largura: 661, altura: 225 },
        { x: 281, y: 656, largura: 666, altura: 223 },
        { x: 977, y: 656, largura: 661, altura: 223 },
      ].map((posicao, i) => (
        <Painel key={i} rotulo={`Espaço reservado para projeto ${i + 1}`} posicao={posicao}>
          <EstadoProvisorio texto="Cartão de projeto ainda não implementado" />
        </Painel>
      ))}
    </>
  )
}
