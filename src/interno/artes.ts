// O fundo oficial de cada Casa: a Visão Geral é o salão; as outras seis dividem a mesma arte.
import fundoTelasInternas from '../../assets/interno/fundo-telas-internas.webp'
import ambienteInterno from '../../assets/referencias/ambiente-interno.png'
import type { IdTela } from './navegacao'

export const arteDaTela = (tela: IdTela) => (tela === 'visao-geral' ? ambienteInterno : fundoTelasInternas)
