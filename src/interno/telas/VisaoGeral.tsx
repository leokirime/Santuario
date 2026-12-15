import { BarraDeProgresso } from '../componentes/BarraDeProgresso'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Icone } from '../componentes/Icone'
import { Louros } from '../componentes/Louros'
import { Painel } from '../componentes/Painel'
import type { IdTela } from '../navegacao'
import { AvisosEPerfil } from '../layout/AvisosEPerfil'

interface Props {
  aoNavegar: (id: IdTela) => void
}

/**
 * Visão Geral (concept "Dashboard interno"): o salão do templo ao fundo, com painéis de vidro
 * dispostos nas posições aprovadas. Os painéis existem como estrutura; seus conteúdos (meta,
 * agenda, sessão, progresso) pertencem a blocos futuros e aparecem como estado provisório.
 * O fundo (o salão) é a imagem estática que a travessia de entrada já revelou.
 */
export function VisaoGeral({ aoNavegar }: Props) {
  return (
    <div className="visao">
      <header className="visao__titulo">
        <Icone nome="estrela" className="visao__estrela" />
        <h1 className="visao__nome">
          <Louros />
          Santuário
          <Louros lado="direita" />
        </h1>
        <p className="visao__boasvindas">Bem-vindo de volta, Kirime.</p>
      </header>

      <div className="visao__avisos">
        <AvisosEPerfil />
        <button type="button" className="visao__atalho" aria-label="Abrir a Agenda" title="Agenda" onClick={() => aoNavegar('agenda')}>
          <Icone nome="calendario" />
        </button>
      </div>

      <Painel titulo="Meta do Dia" icone="alvo" posicao={{ x: 115, y: 157, largura: 300, altura: 301 }}>
        <BarraDeProgresso valor={null} rotulo="Progresso da meta do dia" />
        <EstadoProvisorio />
      </Painel>
      <Painel titulo="Agenda de Hoje" icone="calendario" posicao={{ x: 1300, y: 132, largura: 340, altura: 223 }}>
        <EstadoProvisorio />
      </Painel>
      <Painel titulo="Resumo da Semana" icone="trofeu" posicao={{ x: 1300, y: 377, largura: 340, altura: 213 }}>
        <EstadoProvisorio />
      </Painel>
      <Painel titulo="Sessão Atual" icone="camadas" posicao={{ x: 612, y: 566, largura: 450, altura: 191 }} destaque>
        <p className="visao__relogio" aria-label="Nenhuma sessão em andamento">
          --:--:--
        </p>
        <EstadoProvisorio />
      </Painel>
      <Painel rotulo="Progresso do dia, projetos em andamento e foco da semana" posicao={{ x: 72, y: 797, largura: 1528, altura: 118 }}>
        <div className="visao__rodape">
          <section aria-label="Progresso do Dia">
            <h2 className="painel__titulo"><Icone nome="alvo" className="painel__icone" /> Progresso do Dia</h2>
            <BarraDeProgresso valor={null} rotulo="Progresso do dia" />
          </section>
          <section aria-label="Projetos em Andamento">
            <h2 className="painel__titulo"><Icone nome="camadas" className="painel__icone" /> Projetos em Andamento</h2>
            <EstadoProvisorio />
          </section>
          <section aria-label="Foco da Semana">
            <h2 className="painel__titulo"><Icone nome="alvo" className="painel__icone" /> Foco da Semana</h2>
            <EstadoProvisorio />
          </section>
        </div>
      </Painel>
    </div>
  )
}
