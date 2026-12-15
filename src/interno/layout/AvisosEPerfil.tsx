import { Icone } from '../componentes/Icone'

interface Props {
  /** Há notificações não lidas? Ainda não existe sistema de notificações: o padrão é `false`. */
  temNaoLidas?: boolean
}

/**
 * Estrutura de notificações e identificação no canto superior direito. O sino fica desativado
 * até existir um sistema de notificações; o avatar é só identificação do perfil único.
 */
export function AvisosEPerfil({ temNaoLidas = false }: Props) {
  return (
    <div className="avisos">
      <button
        type="button"
        className="avisos__botao"
        disabled
        aria-label="Notificações (ainda não disponíveis)"
        title="Notificações ainda não estão disponíveis"
      >
        <Icone nome="sino" />
        {temNaoLidas && <span className="avisos__ponto" aria-hidden="true" />}
      </button>
      <span className="avisos__avatar" role="img" aria-label="Perfil pessoal: Kirime">
        <Icone nome="usuario" />
      </span>
    </div>
  )
}
