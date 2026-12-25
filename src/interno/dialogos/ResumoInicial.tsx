import { useEffect, useRef, useState } from 'react'
import { ROTULO_DA_SITUACAO } from '../../dominio/calculos.ts'
import { resumoInicial } from '../../dominio/consultas.ts'
import { formatarData } from '../../dominio/datas.ts'
import { foiInterrompida, sessaoAberta } from '../../dominio/sessoes.ts'
import { useDados } from '../dados/contexto.ts'
import { Dialogo } from './Dialogo'

/**
 * Resumo apresentado uma única vez por sessão do Windows, na chegada ao ambiente interno. Não há
 * lembretes recorrentes: depois disso, só os indicadores das telas.
 */
export function ResumoInicial() {
  const { dados, execucao, executar } = useDados()
  const [resumo, setResumo] = useState<ReturnType<typeof resumoInicial> | null>(null)
  const verificado = useRef(false)

  useEffect(() => {
    if (verificado.current) return
    verificado.current = true
    void window.santuario?.sessaoDoWindows().then(async (sessao) => {
      if (dados.resumoNaSessao === sessao) return
      const calculado = resumoInicial(dados, new Date())
      await executar((d) => ({ ...d, resumoNaSessao: sessao }))
      if (!calculado.vazio) setResumo(calculado)
    })
  }, [dados, executar])

  // A decisão sobre uma sessão interrompida vem primeiro.
  const aberta = sessaoAberta(dados)
  if (!resumo || (aberta && foiInterrompida(aberta, execucao))) return null
  const grupos = [
    ['Atrasados', resumo.atrasados],
    ['Entregas para hoje', resumo.hoje],
    ['Vencem nos próximos cinco dias', resumo.proximos],
  ] as const
  return (
    <Dialogo titulo="Resumo de hoje" aoFechar={() => setResumo(null)}>
      {resumo.bloqueio.ativo && (
        <p className="dialogo__erro">
          {resumo.bloqueio.autorizado
            ? `Bloqueio ativo: resolva primeiro o projeto "${resumo.bloqueio.autorizado.nome}".`
            : 'Bloqueio ativo: há projetos empatados; escolha na Visão Geral qual resolver primeiro.'}
        </p>
      )}
      {grupos.map(
        ([titulo, itens]) =>
          itens.length > 0 && (
            <section key={titulo}>
              <h3 className="secao">{titulo}</h3>
              <ul className="itens">
                {itens.map((i) => (
                  <li key={i.id}>
                    {i.tipo === 'projeto' ? 'Projeto' : 'Missão'} {i.nome} · {formatarData(i.prazo)} · {ROTULO_DA_SITUACAO[i.situacao]}
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
    </Dialogo>
  )
}
