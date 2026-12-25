import { useState } from 'react'
import { exibirMissao, exibirProjeto, percentual, progressoGeral, situacaoDaMissao, situacaoDoProjeto } from '../../dominio/calculos.ts'
import { escolherProjetoBloqueado } from '../../dominio/comandos.ts'
import { pendencias, prazosEmDestaque } from '../../dominio/consultas.ts'
import { formatarData } from '../../dominio/datas.ts'
import { BarraDeProgresso } from '../componentes/BarraDeProgresso'
import { Botao } from '../componentes/Botao'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Icone } from '../componentes/Icone'
import { Louros } from '../componentes/Louros'
import { Painel } from '../componentes/Painel'
import { Selo } from '../componentes/Selo'
import { useDados } from '../dados/contexto.ts'
import type { IdTela } from '../navegacao'
import { AvisosEPerfil } from '../layout/AvisosEPerfil'

interface Props {
  aoNavegar: (id: IdTela) => void
}

/**
 * Visão Geral (concept "Dashboard interno"): o salão do templo ao fundo, com painéis de vidro nas
 * posições aprovadas. Mostra exclusivamente o que está pendente; o que foi concluído fica no
 * Histórico. A Sessão Atual continua provisória (o cronômetro não faz parte deste bloco).
 */
export function VisaoGeral({ aoNavegar }: Props) {
  const { dados, agora, executar } = useDados()
  const [erro, setErro] = useState<string | null>(null)
  const { naoIniciadas, emAndamento, projetos, bloqueio, totalDeMissoes } = pendencias(dados)
  const geral = progressoGeral(dados)
  const destaques = prazosEmDestaque(dados, agora)
  const atrasos = destaques.filter((i) => ['vencido', 'backlog', 'atrasado', 'critico'].includes(i.situacao))
  const proximos = destaques.filter((i) => !atrasos.includes(i))

  const listaDeMissoes = (itens: typeof naoIniciadas, vazio: string) =>
    itens.length ? (
      <ul className="itens">
        {itens.map(({ missao }) => (
          <li key={missao.id}>
            <span>{missao.nome}</span>
            <Selo situacao={situacaoDaMissao(missao, agora)} />
            <strong>{exibirMissao(missao)}</strong>
          </li>
        ))}
      </ul>
    ) : (
      <p className="vazio">{vazio}</p>
    )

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

      <Painel titulo="Progresso Geral" icone="alvo" posicao={{ x: 115, y: 157, largura: 300, altura: 301 }}>
        {geral !== null ? (
          <>
            <p className="visao__percentual" data-geral>
              {percentual(geral)}
            </p>
            <BarraDeProgresso valor={Math.floor(geral)} rotulo="Progresso geral das missões pendentes" />
            <p className="vazio">Missões pendentes, ponderadas pela prioridade.</p>
          </>
        ) : (
          <p className="vazio" data-geral>
            {totalDeMissoes ? 'Todas as missões concluídas' : 'Nenhuma missão cadastrada'}
          </p>
        )}
      </Painel>
      <Painel titulo="Prazos Próximos" icone="calendario" posicao={{ x: 1300, y: 132, largura: 340, altura: 223 }}>
        {proximos.length ? (
          <ul className="itens">
            {proximos.map((i) => (
              <li key={i.id}>
                <span>
                  {i.nome} · {formatarData(i.prazo)}
                </span>
                <Selo situacao={i.situacao} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="vazio">Nada vence nos próximos cinco dias.</p>
        )}
      </Painel>
      <Painel titulo="Atrasos e Bloqueios" icone="ampulheta" posicao={{ x: 1300, y: 377, largura: 340, altura: 213 }}>
        {bloqueio.autorizado && (
          <p className="aviso-de-bloqueio">Execução bloqueada: resolva primeiro "{bloqueio.autorizado.nome}".</p>
        )}
        {bloqueio.empatados.length > 0 && (
          <div className="aviso-de-bloqueio">
            <p>Projetos empatados no prazo. Qual tem a menor complexidade de resolução?</p>
            {bloqueio.empatados.map((p) => (
              <Botao key={p.id} onClick={() => void executar((d, i) => escolherProjetoBloqueado(d, p.id, i)).then(setErro)}>
                {p.nome}
              </Botao>
            ))}
          </div>
        )}
        {erro && <p className="aviso-de-bloqueio">{erro}</p>}
        {atrasos.length ? (
          <ul className="itens">
            {atrasos.map((i) => (
              <li key={i.id}>
                <span>{i.nome}</span>
                <Selo situacao={i.situacao} />
              </li>
            ))}
          </ul>
        ) : (
          !bloqueio.ativo && <p className="vazio">Sem atrasos nem bloqueios.</p>
        )}
      </Painel>
      <Painel titulo="Sessão Atual" icone="camadas" posicao={{ x: 612, y: 566, largura: 450, altura: 191 }} destaque>
        <p className="visao__relogio" aria-label="Nenhuma sessão em andamento">
          --:--:--
        </p>
        <EstadoProvisorio />
      </Painel>
      <Painel rotulo="Missões e projetos pendentes" posicao={{ x: 72, y: 797, largura: 1528, altura: 118 }}>
        <div className="visao__rodape">
          <section aria-label="Missões não iniciadas">
            <h2 className="painel__titulo"><Icone nome="alvo" className="painel__icone" /> Não iniciadas</h2>
            {listaDeMissoes(naoIniciadas, 'Nenhuma.')}
          </section>
          <section aria-label="Projetos pendentes">
            <h2 className="painel__titulo"><Icone nome="camadas" className="painel__icone" /> Projetos Pendentes</h2>
            {projetos.length ? (
              <ul className="itens">
                {projetos.map((p) => (
                  <li key={p.id}>
                    <span>{p.nome}</span>
                    <Selo situacao={situacaoDoProjeto(p, agora)} />
                    <strong>{exibirProjeto(p)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vazio">Nenhum.</p>
            )}
          </section>
          <section aria-label="Missões em andamento">
            <h2 className="painel__titulo"><Icone nome="alvo" className="painel__icone" /> Em andamento</h2>
            {listaDeMissoes(emAndamento, 'Nenhuma.')}
          </section>
        </div>
      </Painel>
    </div>
  )
}
