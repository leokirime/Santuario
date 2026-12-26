import { useState } from 'react'
import * as agenda from '../../dominio/agenda.ts'
import { dataDe, semanaDe } from '../../dominio/datas.ts'
import { useDados } from '../dados/contexto.ts'
import { Campo, Dialogo } from './Dialogo'

export function DialogoCompromisso({ aoFechar }: { aoFechar: () => void }) {
  const { agora, executar } = useDados()
  const semana = semanaDe(agora)
  const [nome, setNome] = useState('')
  const [data, setData] = useState(dataDe(agora))
  return (
    <Dialogo titulo="Novo compromisso" aoFechar={aoFechar} aoConfirmar={() => executar((d, instante) => agenda.criarCompromisso(d, nome, data, instante))}>
      <Campo rotulo="Nome">
        <input className="formulario__entrada" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      </Campo>
      <Campo rotulo="Data (nesta semana)">
        <input className="formulario__entrada" name="data" type="date" min={semana[0]} max={semana[6]} value={data} onChange={(e) => setData(e.target.value)} />
      </Campo>
      <p className="dialogo__nota">Vale só para a data escolhida: não se repete e não conta como produtividade.</p>
    </Dialogo>
  )
}

export function DialogoMetas({ aoFechar }: { aoFechar: () => void }) {
  const { dados, executar } = useDados()
  const projetos = dados.projetos.filter((p) => !p.concluidoEm)
  const [horas, setHoras] = useState<Record<string, string>>({})

  if (projetos.length === 0) {
    return (
      <Dialogo titulo="Metas da semana" aoFechar={aoFechar}>
        <p>As metas são por projeto. Cadastre primeiro um projeto, na tela Projetos.</p>
      </Dialogo>
    )
  }
  // Campo em branco: projeto sem meta nesta semana.
  const metas = () =>
    Object.entries(horas)
      .filter(([, valor]) => valor.trim())
      .map(([projetoId, valor]) => ({ projetoId, horas: Number(valor.replace(',', '.')) }))
  return (
    <Dialogo titulo="Metas da semana" confirmar="Confirmar metas" aoFechar={aoFechar} aoConfirmar={() => executar((d, agora) => agenda.confirmarMetas(d, metas(), agora))}>
      {projetos.map((p) => (
        <Campo key={p.id} rotulo={`Horas para ${p.nome}`}>
          <input className="formulario__entrada" name="horas" inputMode="decimal" value={horas[p.id] ?? ''} onChange={(e) => setHoras((h) => ({ ...h, [p.id]: e.target.value }))} />
        </Campo>
      ))}
      <p className="dialogo__nota">Depois de confirmadas, as metas ficam fixas até o fim da semana.</p>
    </Dialogo>
  )
}
