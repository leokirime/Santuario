import { useState } from 'react'
import { situacaoDoBloqueio } from '../../dominio/bloqueio.ts'
import { ordenar } from '../../dominio/calculos.ts'
import { dataDe, formatarDuracao } from '../../dominio/datas.ts'
import * as sessoes from '../../dominio/sessoes.ts'
import { ROTULO_DO_STATUS } from '../../dominio/tipos.ts'
import { Botao } from '../componentes/Botao'
import { CartaoDeIndicador } from '../componentes/CartaoDeIndicador'
import { ContainerDeLista } from '../componentes/ContainerDeLista'
import { EstadoProvisorio } from '../componentes/EstadoProvisorio'
import { Painel } from '../componentes/Painel'
import { Relogio } from '../componentes/Relogio'
import { useDados } from '../dados/contexto.ts'
import { useAgora } from '../dados/useAgora.ts'
import { DialogoMissaoRapida, DialogoTroca } from '../dialogos/sessao'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

const NENHUMA: sessoes.Atividade = { projetoId: '', missaoId: '', etapaId: '' }
const SUGESTOES = [25, 50, 90]

/** Projeto, missão e etapa escolhidos à mão: nada vem pré-selecionado. */
function SeletorDeAtividade({ valor, aoMudar }: { valor: sessoes.Atividade; aoMudar: (a: sessoes.Atividade) => void }) {
  const { dados } = useDados()
  const projetos = dados.projetos.filter((p) => !p.concluidoEm)
  const projeto = projetos.find((p) => p.id === valor.projetoId)
  const missoes = ordenar(projeto?.missoes.filter((m) => !m.concluidaEm) ?? [])
  const missao = missoes.find((m) => m.id === valor.missaoId)
  return (
    <>
      <select
        className="formulario__entrada"
        name="sessao-projeto"
        aria-label="Projeto da sessão"
        value={projeto?.id ?? ''}
        onChange={(e) => aoMudar({ ...NENHUMA, projetoId: e.target.value })}
      >
        <option value="">Selecione o projeto</option>
        {projetos.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </select>
      <select
        className="formulario__entrada"
        name="sessao-missao"
        aria-label="Missão da sessão"
        value={missao?.id ?? ''}
        onChange={(e) => aoMudar({ ...valor, missaoId: e.target.value, etapaId: '' })}
      >
        <option value="">Selecione a missão</option>
        {missoes.map((m) => (
          <option key={m.id} value={m.id}>
            {m.nome}
          </option>
        ))}
      </select>
      <select
        className="formulario__entrada"
        name="sessao-etapa"
        aria-label="Etapa da sessão"
        value={missao?.etapas.some((e) => e.id === valor.etapaId) ? valor.etapaId : ''}
        onChange={(e) => aoMudar({ ...valor, etapaId: e.target.value })}
      >
        <option value="">{missao && missao.etapas.length === 0 ? 'Missão sem etapas: defina em Missões' : 'Selecione a etapa'}</option>
        {ordenar(missao?.etapas ?? []).map((e) => (
          <option key={e.id} value={e.id}>
            {e.nome} ({ROTULO_DO_STATUS[e.status]})
          </option>
        ))}
      </select>
    </>
  )
}

/** Sessões (concept "Sessões"): o relógio ao centro; o resumo do dia como informação secundária. */
export function Sessoes() {
  const { dados, execucao, batimento, executar } = useDados()
  const aberta = sessoes.sessaoAberta(dados)
  const emCurso = aberta !== null && !sessoes.foiInterrompida(aberta, execucao)
  const agora = useAgora(emCurso)
  const referencia = { execucao, batimento, agora }
  const [atividade, setAtividade] = useState(NENHUMA)
  const [minutos, setMinutos] = useState('')
  const [dialogo, setDialogo] = useState<'troca' | 'missao' | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const hoje = sessoes.resumoDoDia(dados, dataDe(agora), referencia)
  const bloqueio = situacaoDoBloqueio(dados)
  const completa = Boolean(atividade.projetoId && atividade.missaoId && atividade.etapaId)

  const escolher = (nova: sessoes.Atividade) => {
    setAtividade(nova)
    setErro(null)
  }
  const iniciar = async () => {
    const falha = await executar((d, instante) => sessoes.iniciarSessao(d, { ...atividade, minutos: Number(minutos), execucao }, instante))
    setErro(falha)
    if (falha) return
    setAtividade(NENHUMA)
    setMinutos('')
  }

  return (
    <>
      <CabecalhoDaPagina
        variante="compacto"
        icone="reproduzir"
        titulo="Sessões"
        descricao="Gerencie seus blocos de foco, acompanhe o tempo e mantenha a constância."
      />
      <CartaoDeIndicador icone="ampulheta" rotulo="Tempo total de foco" valor={formatarDuracao(sessoes.tempoTotal(dados, referencia))} posicao={{ x: 285, y: 168, largura: 340, altura: 90 }} />
      <CartaoDeIndicador icone="reproduzir" rotulo="Sessões realizadas" valor={String(dados.sessoes.length)} posicao={{ x: 636, y: 168, largura: 324, altura: 90 }} />
      <CartaoDeIndicador icone="calendario" rotulo="Sequência atual" posicao={{ x: 984, y: 168, largura: 316, altura: 90 }} />
      <CartaoDeIndicador icone="alvo" rotulo="Taxa de foco média" tom="violeta" posicao={{ x: 1322, y: 168, largura: 323, altura: 90 }} />

      <Painel titulo={emCurso ? 'Trocar Atividade' : 'Nova Sessão'} icone="estrela" posicao={{ x: 268, y: 286, largura: 365, altura: 347 }}>
        <div className="nova-sessao">
          <SeletorDeAtividade valor={atividade} aoMudar={escolher} />
          {bloqueio.ativo && (
            <p className="aviso-de-bloqueio">
              {bloqueio.autorizado
                ? `Bloqueio por atraso: sessões somente em "${bloqueio.autorizado.nome}".`
                : 'Bloqueio por atraso: escolha na Visão Geral o projeto a resolver.'}
            </p>
          )}
          {!emCurso && (
            <div className="duracoes" role="group" aria-label="Duração planejada">
              {SUGESTOES.map((m) => (
                <Botao key={m} aria-pressed={minutos === String(m)} onClick={() => setMinutos(String(m))}>
                  {m} min
                </Botao>
              ))}
              <input
                className="formulario__entrada"
                name="minutos"
                type="number"
                min={1}
                aria-label="Duração planejada em minutos"
                placeholder="min"
                value={minutos}
                onChange={(e) => setMinutos(e.target.value)}
              />
            </div>
          )}
          {erro && (
            <p className="aviso-de-bloqueio" role="alert">
              {erro}
            </p>
          )}
          {emCurso ? (
            <>
              <Botao
                variante="primario"
                disabled={!completa}
                onClick={() => {
                  setAviso(null)
                  setDialogo('troca')
                }}
              >
                Trocar atividade
              </Botao>
              <Botao icone="mais" onClick={() => setDialogo('missao')}>
                Cadastro rápido de missão
              </Botao>
              {aviso && <p className="vazio">{aviso}</p>}
            </>
          ) : (
            <Botao variante="primario" icone="reproduzir" onClick={() => void iniciar()}>
              Iniciar Sessão
            </Botao>
          )}
        </div>
      </Painel>
      <Painel titulo="Sessão Atual" posicao={{ x: 657, y: 285, largura: 555, altura: 355 }} destaque>
        <div className="relogio__area">
          <Relogio />
        </div>
      </Painel>
      <Painel titulo="Fila de Sessões" icone="lista" posicao={{ x: 1235, y: 286, largura: 410, altura: 347 }}>
        <ContainerDeLista rotulo="Fila de sessões" />
      </Painel>
      <Painel titulo="Foco de Hoje" icone="alvo" posicao={{ x: 268, y: 660, largura: 648, altura: 229 }}>
        <p className="vazio" data-foco>
          Total: {formatarDuracao(hoje.totalMs)}
        </p>
        <ul className="itens" aria-label="Foco de hoje por missão">
          {hoje.missoes.map((m) => (
            <li key={m.missaoId}>
              <span>
                {m.missao} <small>{m.projeto}</small>
              </span>
              <strong>{formatarDuracao(m.ms)}</strong>
            </li>
          ))}
        </ul>
      </Painel>
      <Painel titulo="Consistência Semanal" icone="calendario" posicao={{ x: 940, y: 660, largura: 705, altura: 229 }}>
        <EstadoProvisorio texto="Gráfico ainda não implementado" />
      </Painel>

      {dialogo === 'troca' && <DialogoTroca destino={atividade} aoFechar={() => setDialogo(null)} aoTrocar={() => setAtividade(NENHUMA)} />}
      {dialogo === 'missao' && (
        <DialogoMissaoRapida
          aoFechar={() => setDialogo(null)}
          aoCadastrar={() => setAviso('Missão cadastrada. Use "Trocar atividade" para passar a ela.')}
        />
      )}
    </>
  )
}
