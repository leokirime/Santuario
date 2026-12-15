import { Icone } from '../componentes/Icone'
import { PERFIL_PESSOAL } from '../perfil'

/**
 * Identificação do perfil único, como nos concepts (avatar, nome e legenda). É só informação:
 * não abre menu nem troca de perfil, pois o Santuário não tem múltiplos usuários. A seta do
 * concept é mantida como ornamento.
 */
export function PerfilPessoal() {
  return (
    <div className="perfil" role="group" aria-label={`Perfil ${PERFIL_PESSOAL.tipo.toLowerCase()}: ${PERFIL_PESSOAL.nome}`}>
      <span className="perfil__avatar">
        <Icone nome="usuario" />
      </span>
      <span className="perfil__texto">
        <span className="perfil__nome">{PERFIL_PESSOAL.nome}</span>
        <span className="perfil__legenda">{PERFIL_PESSOAL.legenda}</span>
      </span>
      <Icone nome="seta-baixo" className="perfil__seta" />
    </div>
  )
}
