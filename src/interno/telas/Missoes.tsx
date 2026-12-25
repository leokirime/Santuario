import { useState } from 'react'
import { exibirMissao, ordenar, progressoDaMissao, situacaoDaMissao, todasAsMissoes } from '../../dominio/calculos.ts'
import { alterarStatus, moverEtapa, moverMissao } from '../../dominio/comandos.ts'
import { missoesPendentes } from '../../dominio/consultas.ts'
import { dataDe, diasEntre, formatarData } from '../../dominio/datas.ts'
import { ROTULO_DO_STATUS, STATUS, type Missao, type Projeto, type Status } from '../../dominio/tipos.ts'
import { Abas } from '../componentes/Abas'
import { BarraDeProgresso } from '../componentes/BarraDeProgresso'
import { Botao } from '../componentes/Botao'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Icone } from '../componentes/Icone'
import { Painel } from '../componentes/Painel'
import { Selo } from '../componentes/Selo'
import { useDados, type Comando } from '../dados/contexto.ts'
import { DialogoEtapas, DialogoExcluir, DialogoNovaMissao, DialogoPrazo, DialogoStatus } from '../dialogos/formularios'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

const INDICADORES = ['Progresso do Dia', 'Missões Concluídas', 'Tempo Focado', 'Nível de Disciplina'] as const

const ABAS = [
  { id: 'hoje', rotulo: 'Hoje', icone: 'alvo' },
  { id: 'semana', rotulo: 'Esta Semana', icone: 'calendario' },
  { id: 'projetos', rotulo: 'Projetos', icone: 'camadas' },
  { id: 'favoritas', rotulo: 'Favoritas', icone: 'estrela' },
  { id: 'concluidas', rotulo: 'Concluídas', icone: 'confirmado' },
] as const
type Filtro = (typeof ABAS)[number]['id']

const TITULOS: Record<Filtro, string> = {
  hoje: 'Missões de Hoje',
  semana: 'Missões da Semana',
  projetos: 'Missões Pendentes',
  favoritas: 'Favoritas',
  concluidas: 'Missões Concluídas',
}

type Aberto =
  | { tipo: 'nova' | 'etapas' | 'prazo' | 'excluir' }
  | { tipo: 'status'; etapaId: string; novo: Status }
  | null

/**
 * Missões (concept "Missões"). "Hoje" reúne o que vence hoje ou já venceu; "Esta Semana", o que
 * vence em até sete dias; "Projetos", todas as pendentes. A reabertura é feita só no Histórico.
 */
export function Missoes() {
  const { dados, agora, executar } = useDados()
  const [filtro, setFiltro] = useState<Filtro>('projetos')
  const [selecionada, setSelecionada] = useState<string | null>(null)
  const [aberto, setAberto] = useState<Aberto>(null)
  const [erro, setErro] = useState<string | null>(null)

  const concluidas = todasAsMissoes(dados).filter((x) => x.missao.concluidaEm)
  const hoje = dataDe(agora)
  const venceEm = (m: Missao) => diasEntre(hoje, m.prazo)
  const lista = {
    hoje: missoesPendentes(dados).filter((x) => venceEm(x.missao) <= 0),
    semana: missoesPendentes(dados).filter((x) => venceEm(x.missao) <= 7),
    projetos: missoesPendentes(dados),
    favoritas: [],
    concluidas,
  }[filtro] as { projeto: Projeto; missao: Missao }[]
  const atual = lista.find((x) => x.missao.id === selecionada) ?? lista[0]
  const fechar = () => setAberto(null)
  const aplicar = (comando: Comando) => void executar(comando).then(setErro)

  const mudarStatus = (missao: Missao, etapaId: string, novo: Status) => {
    const de = STATUS.indexOf(missao.etapas.find((e) => e.id === etapaId)!.status)
    // Salto pede justificativa; regressão permite observação. O passo seguinte é direto.
    if (STATUS.indexOf(novo) !== de + 1) return setAberto({ tipo: 'status', etapaId, novo })
    aplicar((d, i) => alterarStatus(d, missao.id, etapaId, novo, {}, i))
  }

  return (
    <>
      <CabecalhoDaPagina
        variante="centralizado"
        icone="alvo"
        titulo="Missões"
        descricao="SUAS TAREFAS, SEUS OBJETIVOS, SUA EVOLUÇÃO."
        mostrarAvisos={false}
        acoes={
          <Botao variante="secundario" icone="bandeira" onClick={() => setAberto({ tipo: 'nova' })}>
            + Nova Missão
          </Botao>
        }
      />
      <div className="barra-de-controles" style={{ left: 404, top: 205, width: 964, height: 45 }}>
        <Abas
          rotulo="Filtros de missões"
          inicial="projetos"
          abas={ABAS}
          aoTrocar={(id) => {
            setFiltro(id as Filtro)
            setErro(null)
          }}
        />
      </div>
      <Painel titulo={TITULOS[filtro]} icone="calendario" posicao={{ x: 268, y: 266, largura: 661, altura: 514 }}>
        {lista.length ? (
          <ul className="itens itens--selecionaveis" aria-label={TITULOS[filtro]}>
            {lista.map(({ projeto, missao }) => (
              <li key={missao.id}>
                <button
                  type="button"
                  data-missao={missao.nome}
                  aria-pressed={missao.id === atual?.missao.id}
                  onClick={() => {
                    setSelecionada(missao.id)
                    setErro(null)
                  }}
                >
                  <span>
                    P{missao.prioridade} · {missao.nome} <small>{projeto.nome}</small>
                  </span>
                  <Selo situacao={situacaoDaMissao(missao, agora)} />
                  <strong>{exibirMissao(missao)}</strong>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="vazio">{filtro === 'favoritas' ? 'Favoritas ainda não implementado.' : 'Nenhuma missão neste filtro.'}</p>
        )}
      </Painel>
      <Painel titulo="Detalhes da missão" icone="alvo" posicao={{ x: 952, y: 266, largura: 685, altura: 514 }}>
        {atual ? (
          <div className="detalhes">
            <h3 className="detalhes__nome">{atual.missao.nome}</h3>
            <p className="vazio">
              {atual.projeto.nome} · prioridade {atual.missao.prioridade} · prazo {formatarData(atual.missao.prazo)}
              {atual.missao.prazo !== atual.missao.prazoOriginal && ` (original: ${formatarData(atual.missao.prazoOriginal)})`}
              {atual.missao.iniciadaEm && ' · estrutura travada (missão iniciada)'}
            </p>
            {atual.missao.concluidaEm ? (
              <p>Concluída. A reabertura é feita pelo Histórico.</p>
            ) : (
              <>
                <p data-progresso>Progresso: {exibirMissao(atual.missao)}</p>
                <BarraDeProgresso valor={Math.floor(progressoDaMissao(atual.missao))} rotulo="Progresso da missão" />
              </>
            )}
            {erro && (
              <p className="aviso-de-bloqueio" role="alert">
                {erro}
              </p>
            )}
            <ul className="itens" aria-label="Etapas">
              {ordenar(atual.missao.etapas).map((e) => (
                <li key={e.id}>
                  <span>
                    {e.nome} <small>{e.peso}% · P{e.prioridade}</small>
                  </span>
                  {atual.missao.concluidaEm ? (
                    <strong>{ROTULO_DO_STATUS[e.status]}</strong>
                  ) : (
                    <>
                      <select
                        className="formulario__entrada"
                        aria-label={`Status de ${e.nome}`}
                        value={e.status}
                        onChange={(ev) => mudarStatus(atual.missao, e.id, ev.target.value as Status)}
                      >
                        {STATUS.map((s) => (
                          <option key={s} value={s}>
                            {ROTULO_DO_STATUS[s]}
                          </option>
                        ))}
                      </select>
                      <Botao variante="discreto" aria-label={`Subir ${e.nome}`} onClick={() => aplicar((d, i) => moverEtapa(d, atual.missao.id, e.id, -1, i))}>
                        ↑
                      </Botao>
                      <Botao variante="discreto" aria-label={`Descer ${e.nome}`} onClick={() => aplicar((d, i) => moverEtapa(d, atual.missao.id, e.id, 1, i))}>
                        ↓
                      </Botao>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <div className="detalhes__acoes">
              {!atual.missao.concluidaEm && (
                <>
                  {!atual.missao.iniciadaEm && <Botao onClick={() => setAberto({ tipo: 'etapas' })}>Definir etapas</Botao>}
                  <Botao onClick={() => setAberto({ tipo: 'prazo' })}>Alterar prazo</Botao>
                  <Botao aria-label="Subir missão" onClick={() => aplicar((d, i) => moverMissao(d, atual.missao.id, -1, i))}>
                    ↑ Ordem
                  </Botao>
                  <Botao aria-label="Descer missão" onClick={() => aplicar((d, i) => moverMissao(d, atual.missao.id, 1, i))}>
                    ↓ Ordem
                  </Botao>
                </>
              )}
              <Botao onClick={() => setAberto({ tipo: 'excluir' })}>Excluir</Botao>
            </div>
          </div>
        ) : (
          <EstadoProvisorio texto="Selecione uma missão" />
        )}
      </Painel>
      <Painel rotulo="Indicadores do dia" posicao={{ x: 268, y: 812, largura: 1369, altura: 98 }}>
        <ul className="faixa-de-indicadores">
          {INDICADORES.map((rotulo) => (
            <li key={rotulo}>
              <Icone nome="alvo" />
              <span className="faixa-de-indicadores__rotulo">{rotulo}</span>
              <span className="faixa-de-indicadores__valor">{rotulo === 'Missões Concluídas' ? concluidas.length : '—'}</span>
            </li>
          ))}
        </ul>
      </Painel>

      {aberto?.tipo === 'nova' && <DialogoNovaMissao projetos={dados.projetos.filter((p) => !p.concluidoEm)} aoFechar={fechar} />}
      {atual && aberto?.tipo === 'etapas' && <DialogoEtapas missao={atual.missao} aoFechar={fechar} />}
      {atual && aberto?.tipo === 'prazo' && (
        <DialogoPrazo tipo="missao" id={atual.missao.id} nome={atual.missao.nome} atual={atual.missao.prazo} aoFechar={fechar} />
      )}
      {atual && aberto?.tipo === 'excluir' && <DialogoExcluir tipo="missao" id={atual.missao.id} nome={atual.missao.nome} aoFechar={fechar} />}
      {atual && aberto?.tipo === 'status' && <DialogoStatus missao={atual.missao} etapaId={aberto.etapaId} novo={aberto.novo} aoFechar={fechar} />}
    </>
  )
}
