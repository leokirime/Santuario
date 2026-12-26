import { useState, type Dispatch, type SetStateAction } from 'react'
import * as comandos from '../../dominio/comandos.ts'
import { PRIORIDADES, ROTULO_DO_STATUS, STATUS, type Data, type Missao, type Projeto, type Status } from '../../dominio/tipos.ts'
import { useDados } from '../dados/contexto.ts'
import { Botao } from '../componentes/Botao'
import { Campo, Dialogo } from './Dialogo'

export const Prioridade = ({ valor, aoMudar, rotulo }: { valor: number; aoMudar: (p: number) => void; rotulo?: string }) => (
  <select className="formulario__entrada" aria-label={rotulo} value={valor} onChange={(e) => aoMudar(Number(e.target.value))}>
    {PRIORIDADES.map((p) => (
      <option key={p} value={p}>
        {p === 0 ? '0 (maior)' : p === 5 ? '5 (menor)' : p}
      </option>
    ))}
  </select>
)

export function DialogoNovoProjeto({ aoFechar }: { aoFechar: () => void }) {
  const { executar } = useDados()
  const [nome, setNome] = useState('')
  const [prazo, setPrazo] = useState('')
  const [missao, setMissao] = useState('')
  const [prioridade, setPrioridade] = useState(0)
  const [prazoDaMissao, setPrazoDaMissao] = useState('')
  const novo = { nome, prazo, missao: { nome: missao, prioridade, prazo: prazoDaMissao } }
  return (
    <Dialogo titulo="Novo Projeto" aoFechar={aoFechar} aoConfirmar={() => executar((d, agora) => comandos.criarProjeto(d, novo, agora))}>
      <Campo rotulo="Nome do projeto">
        <input className="formulario__entrada" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      </Campo>
      <Campo rotulo="Prazo de entrega">
        <input className="formulario__entrada" name="prazo" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
      </Campo>
      <p className="dialogo__nota">Todo projeto começa com uma missão.</p>
      <Campo rotulo="Primeira missão">
        <input className="formulario__entrada" name="missao-nome" value={missao} onChange={(e) => setMissao(e.target.value)} />
      </Campo>
      <Campo rotulo="Prioridade da missão">
        <Prioridade valor={prioridade} aoMudar={setPrioridade} />
      </Campo>
      <Campo rotulo="Prazo da missão (até a entrega do projeto)">
        <input className="formulario__entrada" name="missao-prazo" type="date" max={prazo || undefined} value={prazoDaMissao} onChange={(e) => setPrazoDaMissao(e.target.value)} />
      </Campo>
    </Dialogo>
  )
}

/** Nova missão; com `reabrir`, reativa o projeto concluído na mesma operação (exige justificativa). */
export function DialogoNovaMissao({ projetos, reabrir, aoFechar }: { projetos: Projeto[]; reabrir?: Projeto; aoFechar: () => void }) {
  const { executar } = useDados()
  const [projetoId, setProjetoId] = useState(reabrir?.id ?? projetos[0]?.id ?? '')
  const [nome, setNome] = useState('')
  const [prazo, setPrazo] = useState('')
  const [prioridade, setPrioridade] = useState(0)
  const [justificativa, setJustificativa] = useState('')

  if (!reabrir && projetos.length === 0) {
    return (
      <Dialogo titulo="Nova Missão" aoFechar={aoFechar}>
        <p>Toda missão pertence a um projeto. Cadastre primeiro um projeto, na tela Projetos.</p>
      </Dialogo>
    )
  }
  const nova = { nome, prazo, prioridade }
  return (
    <Dialogo
      titulo={reabrir ? `Reabrir "${reabrir.nome}" com nova missão` : 'Nova Missão'}
      confirmar={reabrir ? 'Reabrir e cadastrar' : 'Salvar'}
      aoFechar={aoFechar}
      aoConfirmar={() =>
        executar((d, agora) =>
          reabrir ? comandos.reabrirProjetoComMissao(d, reabrir.id, justificativa, nova, agora) : comandos.criarMissao(d, projetoId, nova, agora),
        )
      }
    >
      {reabrir ? (
        <Campo rotulo="Justificativa da reabertura">
          <textarea className="formulario__entrada" name="justificativa" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} />
        </Campo>
      ) : (
        <Campo rotulo="Projeto">
          <select className="formulario__entrada" name="projeto" value={projetoId} onChange={(e) => setProjetoId(e.target.value)}>
            {projetos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </Campo>
      )}
      <Campo rotulo="Nome da missão">
        <input className="formulario__entrada" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      </Campo>
      <Campo rotulo="Prioridade">
        <Prioridade valor={prioridade} aoMudar={setPrioridade} />
      </Campo>
      <Campo rotulo="Prazo de entrega">
        <input className="formulario__entrada" name="prazo" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
      </Campo>
    </Dialogo>
  )
}

export interface Linha {
  chave: string
  id?: string
  nome: string
  peso: string
  prioridade: number
}

export const linhaVazia = (): Linha => ({ chave: crypto.randomUUID(), nome: '', peso: '', prioridade: 0 })
const numeroDoPeso = (peso: string) => Number(peso.replace(',', '.'))
export const paraEtapas = (linhas: Linha[]) => linhas.map((l) => ({ id: l.id, nome: l.nome, peso: numeroDoPeso(l.peso), prioridade: l.prioridade }))

export function EditorDeEtapas({ linhas, aoMudar }: { linhas: Linha[]; aoMudar: Dispatch<SetStateAction<Linha[]>> }) {
  const soma = linhas.reduce((total, l) => total + Math.round((numeroDoPeso(l.peso) || 0) * 100), 0) / 100
  const mudar = (chave: string, parte: Partial<Linha>) => aoMudar((atual) => atual.map((l) => (l.chave === chave ? { ...l, ...parte } : l)))
  return (
    <>
      <div className="etapas-editor__cabecalho">
        <span>Nome</span>
        <span>Peso (%)</span>
        <span>Prioridade</span>
      </div>
      {linhas.map((l, i) => (
        <div className="etapas-editor__linha" key={l.chave}>
          <input className="formulario__entrada" name="etapa-nome" aria-label={`Nome da etapa ${i + 1}`} value={l.nome} onChange={(e) => mudar(l.chave, { nome: e.target.value })} />
          <input className="formulario__entrada" name="etapa-peso" aria-label={`Peso da etapa ${i + 1}`} inputMode="decimal" value={l.peso} onChange={(e) => mudar(l.chave, { peso: e.target.value })} />
          <Prioridade rotulo={`Prioridade da etapa ${i + 1}`} valor={l.prioridade} aoMudar={(p) => mudar(l.chave, { prioridade: p })} />
          <Botao variante="discreto" aria-label={`Remover etapa ${i + 1}`} disabled={linhas.length === 1} onClick={() => aoMudar((a) => a.filter((x) => x.chave !== l.chave))}>
            ✕
          </Botao>
        </div>
      ))}
      <Botao variante="secundario" icone="mais" onClick={() => aoMudar((a) => [...a, linhaVazia()])}>
        Adicionar etapa
      </Botao>
      <p className="etapas-editor__soma" data-soma={soma}>
        Soma dos pesos: {soma}% (deve ser exatamente 100%)
      </p>
    </>
  )
}

export function DialogoEtapas({ missao, aoFechar }: { missao: Missao; aoFechar: () => void }) {
  const { executar } = useDados()
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    missao.etapas.length
      ? [...missao.etapas].sort((a, b) => a.ordem - b.ordem).map((e) => ({ chave: e.id, id: e.id, nome: e.nome, peso: String(e.peso), prioridade: e.prioridade }))
      : [linhaVazia()],
  )
  return (
    <Dialogo
      titulo={`Etapas de "${missao.nome}"`}
      aoFechar={aoFechar}
      aoConfirmar={() => executar((d, agora) => comandos.definirEtapas(d, missao.id, paraEtapas(linhas), agora))}
    >
      <EditorDeEtapas linhas={linhas} aoMudar={setLinhas} />
    </Dialogo>
  )
}

export function DialogoPrazo({ tipo, id, nome, atual, aoFechar }: { tipo: 'projeto' | 'missao'; id: string; nome: string; atual: Data; aoFechar: () => void }) {
  const { executar } = useDados()
  const [prazo, setPrazo] = useState(atual)
  const [justificativa, setJustificativa] = useState('')
  const reagendar = tipo === 'projeto' ? comandos.reagendarProjeto : comandos.reagendarMissao
  return (
    <Dialogo titulo={`Alterar prazo de "${nome}"`} aoFechar={aoFechar} aoConfirmar={() => executar((d, agora) => reagendar(d, id, prazo, justificativa, agora))}>
      <Campo rotulo="Novo prazo">
        <input className="formulario__entrada" name="prazo" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
      </Campo>
      <Campo rotulo="Justificativa (obrigatória)">
        <textarea className="formulario__entrada" name="justificativa" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} />
      </Campo>
      <p className="dialogo__nota">Alterar o prazo não remove um bloqueio por atraso já existente.</p>
    </Dialogo>
  )
}

export function DialogoExcluir({ tipo, id, nome, aoFechar }: { tipo: 'projeto' | 'missao'; id: string; nome: string; aoFechar: () => void }) {
  const { executar } = useDados()
  const [justificativa, setJustificativa] = useState('')
  const [confirmado, setConfirmado] = useState(false)
  const excluir = tipo === 'projeto' ? comandos.excluirProjeto : comandos.excluirMissao
  return (
    <Dialogo
      titulo={`Excluir ${tipo === 'projeto' ? 'projeto' : 'missão'} "${nome}"`}
      confirmar="Excluir definitivamente"
      aoFechar={aoFechar}
      aoConfirmar={() => executar((d, agora) => excluir(d, id, justificativa, confirmado, agora))}
    >
      <Campo rotulo="Justificativa (obrigatória)">
        <textarea className="formulario__entrada" name="justificativa" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} />
      </Campo>
      <label className="formulario__marcacao">
        <input type="checkbox" name="confirmado" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} />
        Confirmo a exclusão definitiva{tipo === 'projeto' ? ' do projeto, de suas missões e etapas' : ' da missão e de suas etapas'}.
      </label>
      <p className="dialogo__nota">Resta apenas o registro administrativo, no Histórico, em Exclusões e Cancelamentos.</p>
    </Dialogo>
  )
}

/** Salto de estados (justificativa obrigatória) ou regressão (observação opcional). */
export function DialogoStatus({ missao, etapaId, novo, aoFechar }: { missao: Missao; etapaId: string; novo: Status; aoFechar: () => void }) {
  const { executar } = useDados()
  const [texto, setTexto] = useState('')
  const etapa = missao.etapas.find((e) => e.id === etapaId)!
  const salto = STATUS.indexOf(novo) > STATUS.indexOf(etapa.status)
  return (
    <Dialogo
      titulo={salto ? 'Pular estados' : 'Regressão de status'}
      confirmar="Confirmar"
      aoFechar={aoFechar}
      aoConfirmar={() =>
        executar((d, agora) => comandos.alterarStatus(d, missao.id, etapaId, novo, salto ? { justificativa: texto } : { observacao: texto }, agora))
      }
    >
      <p>
        {etapa.nome}: {ROTULO_DO_STATUS[etapa.status]} → {ROTULO_DO_STATUS[novo]}
      </p>
      <Campo rotulo={salto ? 'Justificativa (obrigatória)' : 'Observação (opcional)'}>
        <textarea className="formulario__entrada" name="texto" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </Campo>
    </Dialogo>
  )
}

export function DialogoReabrirMissao({ missao, aoFechar }: { missao: Missao; aoFechar: () => void }) {
  const { executar } = useDados()
  const [justificativa, setJustificativa] = useState('')
  const [retomadas, setRetomadas] = useState<Record<string, Status>>({})
  const opcoes = STATUS.filter((s) => s !== 'concluida')
  return (
    <Dialogo
      titulo={`Reabrir missão "${missao.nome}"`}
      confirmar="Reabrir"
      aoFechar={aoFechar}
      aoConfirmar={() =>
        executar((d, agora) =>
          comandos.reabrirMissao(d, missao.id, justificativa, Object.entries(retomadas).map(([etapaId, status]) => ({ etapaId, status })), agora),
        )
      }
    >
      <Campo rotulo="Justificativa (obrigatória)">
        <textarea className="formulario__entrada" name="justificativa" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} />
      </Campo>
      <p className="dialogo__nota">Marque as etapas a retomar; as demais permanecem concluídas.</p>
      {missao.etapas.map((e) => (
        <div className="reabertura__linha" key={e.id}>
          <label className="formulario__marcacao">
            <input
              type="checkbox"
              name="retomar"
              checked={e.id in retomadas}
              onChange={(ev) =>
                setRetomadas((atual) => {
                  const novo = { ...atual }
                  if (ev.target.checked) novo[e.id] = 'desenvolvimento'
                  else delete novo[e.id]
                  return novo
                })
              }
            />
            {e.nome} ({e.peso}%)
          </label>
          {e.id in retomadas && (
            <select className="formulario__entrada" aria-label={`Status de ${e.nome}`} value={retomadas[e.id]} onChange={(ev) => setRetomadas((a) => ({ ...a, [e.id]: ev.target.value as Status }))}>
              {opcoes.map((s) => (
                <option key={s} value={s}>
                  {ROTULO_DO_STATUS[s]}
                </option>
              ))}
            </select>
          )}
        </div>
      ))}
    </Dialogo>
  )
}
