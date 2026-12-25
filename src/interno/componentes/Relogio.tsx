import { formatarDuracao, formatarRelogio } from '../../dominio/datas.ts'
import { duracaoDaSessao, sessaoAberta, trechoAtual } from '../../dominio/sessoes.ts'
import { useDados } from '../dados/contexto.ts'
import { useAgora } from '../dados/useAgora.ts'

/**
 * Relógio da sessão: contagem regressiva da duração planejada e, passado o zero, o tempo excedente.
 * Não há aviso de meta atingida (concept pendente) nem pausa.
 */
export function Relogio({ compacto }: { compacto?: boolean }) {
  const { dados, execucao, batimento } = useDados()
  const sessao = sessaoAberta(dados)
  const agora = useAgora(sessao !== null)
  const classe = compacto ? 'visao__relogio' : 'relogio'

  if (!sessao) {
    return (
      <>
        <p className={classe} aria-label="Nenhuma sessão em andamento">
          --:--:--
        </p>
        <p className="relogio__legenda">Nenhuma sessão em andamento</p>
      </>
    )
  }
  const realizado = duracaoDaSessao(sessao, { execucao, batimento, agora })
  const resta = sessao.planejadaMs - realizado
  const atual = trechoAtual(sessao)
  return (
    <>
      <p className={classe} role="timer" data-relogio>
        {resta >= 0 ? formatarRelogio(resta) : `+${formatarRelogio(-resta)}`}
      </p>
      {!compacto && (
        <p className="relogio__legenda" data-realizado>
          {resta >= 0 ? 'Restante' : 'Tempo excedente'} · realizado {formatarRelogio(realizado)} de {formatarDuracao(sessao.planejadaMs)}
        </p>
      )}
      <p className="relogio__atividade">
        {atual.missao} · {atual.etapa}
        {!compacto && <small>{atual.projeto}</small>}
      </p>
    </>
  )
}
