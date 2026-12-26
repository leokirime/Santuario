import { useState } from 'react'
import { percentual, todasAsMissoes } from '../../dominio/calculos.ts'
import { dataDe, formatarData, formatarDuracao } from '../../dominio/datas.ts'
import { tempoTotal } from '../../dominio/sessoes.ts'
import type { Evento, Missao, Projeto } from '../../dominio/tipos.ts'
import { Abas } from '../componentes/Abas'
import { Botao } from '../componentes/Botao'
import { CampoDeTexto } from '../componentes/CampoDeTexto'
import { CartaoDeIndicador } from '../componentes/CartaoDeIndicador'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Painel } from '../componentes/Painel'
import { Seletor } from '../componentes/Seletor'
import { useDados } from '../dados/contexto.ts'
import { DialogoExcluir, DialogoNovaMissao, DialogoReabrirMissao } from '../dialogos/formularios'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'
import { CalendarioDeFoco } from './CalendarioDeFoco'

const dataEHora = (instante: string) => new Date(instante).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

function Registro({ evento }: { evento: Evento }) {
  return (
    <li className="registro">
      <time dateTime={evento.quando}>{dataEHora(evento.quando)}</time>
      <span>{evento.titulo}</span>
      {evento.estadosIgnorados && <small>Estados ignorados: {evento.estadosIgnorados.join(', ')}</small>}
      {evento.justificativa && <small>Justificativa: {evento.justificativa}</small>}
      {evento.observacaoAutomatica && <small>{evento.observacaoAutomatica}</small>}
      {evento.observacao && <small>Observação: {evento.observacao}</small>}
      {evento.impacto && (
        <small>
          Progresso: {percentual(evento.impacto.antes)} → {percentual(evento.impacto.depois)}
        </small>
      )}
    </li>
  )
}

type Aberto =
  | { tipo: 'reabrir'; missao: Missao }
  | { tipo: 'nova-missao'; projeto: Projeto }
  | { tipo: 'excluir'; alvo: 'projeto' | 'missao'; id: string; nome: string }
  | null

/**
 * Histórico (concept "Histórico"): registros, itens concluídos (de onde se reabre), o calendário de
 * foco e a subtela de Exclusões e Cancelamentos.
 */
export function Historico() {
  const { dados, agora, execucao, batimento } = useDados()
  const [visao, setVisao] = useState<'registros' | 'calendario' | 'exclusoes'>('registros')
  const alternar = (alvo: 'calendario' | 'exclusoes') => setVisao((v) => (v === alvo ? 'registros' : alvo))
  const [aberto, setAberto] = useState<Aberto>(null)
  const missoes = todasAsMissoes(dados).filter((x) => x.missao.concluidaEm)
  const projetos = dados.projetos.filter((p) => p.concluidoEm)
  const fechar = () => setAberto(null)

  return (
    <>
      <CabecalhoDaPagina
        icone="historico"
        titulo="Histórico"
        descricao="Acompanhe registros e evolução de produtividade."
        acoes={
          <div className="historico__acoes">
            <Botao icone="calendario" onClick={() => alternar('calendario')}>
              {visao === 'calendario' ? 'Voltar ao Histórico' : 'Calendário de Foco'}
            </Botao>
            <Botao onClick={() => alternar('exclusoes')}>{visao === 'exclusoes' ? 'Voltar ao Histórico' : 'Exclusões e Cancelamentos'}</Botao>
          </div>
        }
      />
      {visao === 'calendario' ? (
        <CalendarioDeFoco />
      ) : visao === 'exclusoes' ? (
        <Painel titulo="Exclusões e Cancelamentos" icone="camadas" posicao={{ x: 275, y: 214, largura: 1371, altura: 678 }}>
          <p className="vazio">Mapeamento administrativo: não participa dos indicadores de produtividade.</p>
          {dados.exclusoes.length ? (
            <ul className="itens" aria-label="Exclusões">
              {[...dados.exclusoes].reverse().map((x) => (
                <li key={x.id} className="registro">
                  <time dateTime={x.quando}>{dataEHora(x.quando)}</time>
                  <span>
                    {x.tipo === 'projeto' ? 'Projeto' : 'Missão'} "{x.nome}"
                    {x.projetoVinculado && ` (projeto ${x.projetoVinculado})`}
                  </span>
                  <small>
                    Progresso na exclusão: {percentual(x.progresso)} · Prazo: {x.situacaoDoPrazo}
                  </small>
                  <small>Justificativa: {x.justificativa}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="vazio">Nenhuma exclusão registrada.</p>
          )}
        </Painel>
      ) : (
        <>
          <CartaoDeIndicador icone="cronometro" rotulo="Tempo total de foco" valor={formatarDuracao(tempoTotal(dados, { execucao, batimento, agora }))} posicao={{ x: 284, y: 190, largura: 330, altura: 91 }} />
          <CartaoDeIndicador icone="confirmado" rotulo="Sessões concluídas" valor={String(dados.sessoes.filter((s) => s.situacao !== 'ativa').length)} posicao={{ x: 636, y: 190, largura: 320, altura: 91 }} />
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
            {dados.historico.length ? (
              <ul className="itens" aria-label="Atividade recente">
                {[...dados.historico].reverse().map((e) => (
                  <Registro key={e.id} evento={e} />
                ))}
              </ul>
            ) : (
              <p className="vazio">Nenhum registro ainda.</p>
            )}
          </Painel>
          <Painel titulo="Evolução de Foco" icone="historico" posicao={{ x: 906, y: 366, largura: 740, altura: 258 }}>
            <EstadoProvisorio texto="Gráfico ainda não implementado" />
          </Painel>
          <Painel titulo="Concluídos" icone="trofeu" posicao={{ x: 906, y: 638, largura: 740, altura: 254 }}>
            {projetos.length + missoes.length ? (
              <ul className="itens" aria-label="Concluídos">
                {projetos.map((p) => (
                  <li key={p.id}>
                    <span>
                      Projeto {p.nome} <small>concluído em {formatarData(dataDe(new Date(p.concluidoEm!)))}</small>
                    </span>
                    <Botao aria-label={`Reabrir projeto ${p.nome} com nova missão`} onClick={() => setAberto({ tipo: 'nova-missao', projeto: p })}>
                      Reabrir com missão
                    </Botao>
                    <Botao aria-label={`Excluir projeto ${p.nome}`} onClick={() => setAberto({ tipo: 'excluir', alvo: 'projeto', id: p.id, nome: p.nome })}>
                      Excluir
                    </Botao>
                  </li>
                ))}
                {missoes.map(({ projeto, missao }) => (
                  <li key={missao.id}>
                    <span>
                      Missão {missao.nome} <small>{projeto.nome}</small>
                    </span>
                    <Botao aria-label={`Reabrir missão ${missao.nome}`} onClick={() => setAberto({ tipo: 'reabrir', missao })}>
                      Reabrir
                    </Botao>
                    <Botao aria-label={`Excluir missão ${missao.nome}`} onClick={() => setAberto({ tipo: 'excluir', alvo: 'missao', id: missao.id, nome: missao.nome })}>
                      Excluir
                    </Botao>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vazio">Nada concluído ainda.</p>
            )}
          </Painel>
        </>
      )}

      {aberto?.tipo === 'reabrir' && <DialogoReabrirMissao missao={aberto.missao} aoFechar={fechar} />}
      {aberto?.tipo === 'nova-missao' && <DialogoNovaMissao projetos={[]} reabrir={aberto.projeto} aoFechar={fechar} />}
      {aberto?.tipo === 'excluir' && <DialogoExcluir tipo={aberto.alvo} id={aberto.id} nome={aberto.nome} aoFechar={fechar} />}
    </>
  )
}
