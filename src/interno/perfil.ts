/**
 * O Santuário é de uma única pessoa. Não há contas, login, seletor de perfis nem permissões:
 * este é o único perfil, fixo, usado só para identificação visual (sidebar e Configurações).
 */
export interface PerfilPessoal {
  readonly nome: string
  readonly tipo: 'Pessoal'
  /** Legenda exibida sob o nome, conforme os concepts. */
  readonly legenda: string
}

export const PERFIL_PESSOAL: PerfilPessoal = {
  nome: 'Kirime',
  tipo: 'Pessoal',
  legenda: 'Perfil Ativo',
}
