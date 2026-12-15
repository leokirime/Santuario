import { Abas } from '../componentes/Abas'
import { Botao, INDISPONIVEL } from '../componentes/Botao'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Painel } from '../componentes/Painel'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'
import { PERFIL_PESSOAL } from '../perfil'

/**
 * Configurações (concept "Configurações"): estrutura para preferências individuais. O painel de
 * perfil mostra a identificação do perfil único como leitura: não há seletor de perfis.
 */
export function Configuracoes() {
  return (
    <>
      <CabecalhoDaPagina
        variante="compacto"
        icone="engrenagem"
        titulo="Configurações"
        descricao="Ajuste o Santuário de acordo com sua rotina, foco e objetivos."
      />
      <div className="barra-de-controles barra-de-controles--abas" style={{ left: 285, top: 155, width: 1360, height: 65 }}>
        <Abas
          rotulo="Seções das configurações"
          abas={[
            { id: 'geral', rotulo: 'Geral', icone: 'engrenagem' },
            { id: 'sessoes', rotulo: 'Sessões', icone: 'cronometro' },
            { id: 'aparencia', rotulo: 'Aparência', icone: 'estrela' },
            { id: 'notificacoes', rotulo: 'Notificações', icone: 'sino' },
            { id: 'atalhos', rotulo: 'Atalhos', icone: 'lista' },
            { id: 'dados', rotulo: 'Dados', icone: 'pasta' },
          ]}
        />
      </div>

      <Painel titulo="Perfil" icone="usuario" posicao={{ x: 273, y: 249, largura: 557, altura: 254 }}>
        <dl className="perfil-leitura">
          <div>
            <dt>Nome de exibição</dt>
            <dd>{PERFIL_PESSOAL.nome}</dd>
          </div>
          <div>
            <dt>Perfil ativo</dt>
            <dd>{PERFIL_PESSOAL.tipo}</dd>
          </div>
        </dl>
        <p className="perfil-leitura__nota">Perfil único, sem contas nem alternância de usuários.</p>
      </Painel>
      <Painel titulo="Aparência" icone="estrela" posicao={{ x: 851, y: 249, largura: 804, altura: 254 }}>
        <EstadoProvisorio />
      </Painel>
      <Painel titulo="Sessões e Foco" icone="alvo" posicao={{ x: 275, y: 521, largura: 552, altura: 271 }}>
        <EstadoProvisorio />
      </Painel>
      <Painel titulo="Inicialização" icone="engrenagem" posicao={{ x: 846, y: 521, largura: 421, altura: 271 }}>
        <EstadoProvisorio />
      </Painel>
      <Painel titulo="Notificações" icone="sino" posicao={{ x: 1286, y: 521, largura: 369, altura: 271 }}>
        <EstadoProvisorio />
      </Painel>

      <div className="barra-de-controles barra-de-controles--rodape" style={{ left: 1185, top: 828, width: 470, height: 52 }}>
        <Botao variante="secundario" {...INDISPONIVEL}>Cancelar</Botao>
        <Botao variante="primario" icone="confirmado" {...INDISPONIVEL}>Salvar Alterações</Botao>
      </div>
    </>
  )
}
