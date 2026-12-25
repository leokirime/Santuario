import { useState } from 'react'
import { formatarDuracao } from '../../dominio/datas.ts'
import * as sessoes from '../../dominio/sessoes.ts'
import { useDados } from '../dados/contexto.ts'
import { Dialogo, Campo } from './Dialogo'
import { EditorDeEtapas, Prioridade, linhaVazia, paraEtapas } from './formularios'

/** Confirmação da troca de atividade. O cronômetro segue correndo enquanto ela está aberta. */
export function DialogoTroca({ destino, aoFechar, aoTrocar }: { destino: sessoes.Atividade; aoFechar: () => void; aoTrocar: () => void }) {
  const { dados, execucao, executar } = useDados()
  const projeto = dados.projetos.find((p) => p.id === destino.projetoId)
  const missao = projeto?.missoes.find((m) => m.id === destino.missaoId)
  const etapa = missao?.etapas.find((e) => e.id === destino.etapaId)
  return (
    <Dialogo
      titulo="Trocar de atividade?"
      confirmar="Confirmar troca"
      aoFechar={aoFechar}
      aoConfirmar={async () => {
        const falha = await executar((d, agora) => sessoes.trocarAtividade(d, destino, execucao, agora))
        if (!falha) aoTrocar()
        return falha
      }}
    >
      <p data-destino>
        Missão <strong>{missao?.nome}</strong>, etapa <strong>{etapa?.nome}</strong> (projeto {projeto?.nome}).
      </p>
    </Dialogo>
  )
}

/** Cadastro de missão sem parar a sessão: só em projeto existente, com as regras da tela Missões. */
export function DialogoMissaoRapida({ aoFechar, aoCadastrar }: { aoFechar: () => void; aoCadastrar: () => void }) {
  const { dados, executar } = useDados()
  const projetos = dados.projetos.filter((p) => !p.concluidoEm)
  const [projetoId, setProjetoId] = useState('')
  const [nome, setNome] = useState('')
  const [prioridade, setPrioridade] = useState(0)
  const [prazo, setPrazo] = useState('')
  const [linhas, setLinhas] = useState(() => [linhaVazia()])

  if (projetos.length === 0) {
    return (
      <Dialogo titulo="Cadastro rápido de missão" aoFechar={aoFechar}>
        <p>Toda missão pertence a um projeto. Cadastre o projeto na tela Projetos; o cronômetro continua.</p>
      </Dialogo>
    )
  }
  const semEtapas = linhas.every((l) => !l.nome.trim() && !l.peso.trim())
  return (
    <Dialogo
      titulo="Cadastro rápido de missão"
      confirmar="Cadastrar"
      aoFechar={aoFechar}
      aoConfirmar={async () => {
        if (!projetoId) return 'Selecione um projeto existente.'
        const falha = await executar((d, agora) =>
          sessoes.cadastrarMissaoRapida(d, projetoId, { nome, prioridade, prazo }, semEtapas ? [] : paraEtapas(linhas), agora),
        )
        if (!falha) aoCadastrar()
        return falha
      }}
    >
      <Campo rotulo="Projeto">
        <select className="formulario__entrada" name="projeto" value={projetoId} onChange={(e) => setProjetoId(e.target.value)}>
          <option value="">Selecione o projeto</option>
          {projetos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
      </Campo>
      <p className="dialogo__nota">O projeto não existe? Cadastre-o na tela Projetos; o cronômetro continua.</p>
      <Campo rotulo="Nome da missão">
        <input className="formulario__entrada" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      </Campo>
      <Campo rotulo="Prioridade">
        <Prioridade valor={prioridade} aoMudar={setPrioridade} />
      </Campo>
      <Campo rotulo="Prazo de entrega">
        <input className="formulario__entrada" name="prazo" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
      </Campo>
      <p className="dialogo__nota">Etapas (a sessão precisa de uma etapa para passar à missão nova):</p>
      <EditorDeEtapas linhas={linhas} aoMudar={setLinhas} />
    </Dialogo>
  )
}

/** Oferta de restauração depois de um encerramento inesperado. Nada é retomado sem confirmação. */
export function RestaurarSessao() {
  const { dados, execucao, batimento, executar } = useDados()
  const sessao = sessoes.sessaoAberta(dados)
  if (!sessao || !sessoes.foiInterrompida(sessao, execucao)) return null
  const referencia = (agora: Date) => ({ execucao, batimento, agora })
  const atual = sessoes.trechoAtual(sessao)
  return (
    <Dialogo
      titulo="O Santuário foi encerrado inesperadamente"
      confirmar="Restaurar sessão"
      aoFechar={() => {}}
      alternativa={{
        rotulo: 'Não restaurar',
        aoClicar: () => void executar((d, agora) => sessoes.dispensarRestauracao(d, referencia(agora))),
      }}
      aoConfirmar={() => executar((d, agora) => sessoes.restaurarSessao(d, referencia(agora)))}
    >
      <p>
        Há uma sessão interrompida em <strong>{atual.missao}</strong> · {atual.etapa}.
      </p>
      <p data-salvo>
        Tempo salvo: {formatarDuracao(sessoes.duracaoDaSessao(sessao, referencia(new Date())))} de{' '}
        {formatarDuracao(sessao.planejadaMs)}. O período com o aplicativo fechado não é contado.
      </p>
      <p className="dialogo__nota">Sem restaurar, o tempo salvo continua registrado no Histórico.</p>
    </Dialogo>
  )
}
