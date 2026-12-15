import type { NomeDoIcone } from './componentes/Icone'

/** As sete telas do ambiente interno, na ordem da navegação. */
export type IdTela =
  | 'visao-geral'
  | 'missoes'
  | 'projetos'
  | 'agenda'
  | 'sessoes'
  | 'historico'
  | 'configuracoes'

export interface DefinicaoDeTela {
  readonly id: IdTela
  readonly rotulo: string
  readonly icone: NomeDoIcone
}

export const TELAS: readonly DefinicaoDeTela[] = [
  { id: 'visao-geral', rotulo: 'Visão Geral', icone: 'casa' },
  { id: 'missoes', rotulo: 'Missões', icone: 'alvo' },
  { id: 'projetos', rotulo: 'Projetos', icone: 'camadas' },
  { id: 'agenda', rotulo: 'Agenda', icone: 'calendario' },
  { id: 'sessoes', rotulo: 'Sessões', icone: 'reproduzir' },
  { id: 'historico', rotulo: 'Histórico', icone: 'historico' },
  { id: 'configuracoes', rotulo: 'Configurações', icone: 'engrenagem' },
]

/** Depois da travessia de entrada, o Santuário abre na Visão Geral. */
export const TELA_INICIAL: IdTela = 'visao-geral'

/** Tela vizinha na ordem da navegação, sem dar a volta (usada pelas setas do teclado). */
export function telaVizinha(atual: IdTela, passo: 1 | -1): IdTela {
  const indice = TELAS.findIndex((t) => t.id === atual)
  const alvo = Math.min(TELAS.length - 1, Math.max(0, indice + passo))
  return TELAS[alvo]!.id
}
