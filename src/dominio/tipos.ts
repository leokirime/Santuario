// Modelo de dados do Santuário: Projeto → Missões → Etapas.

export const STATUS = ['nao-iniciada', 'planejamento', 'desenvolvimento', 'review', 'implementacao', 'concluida'] as const
export type Status = (typeof STATUS)[number]

export const ROTULO_DO_STATUS: Record<Status, string> = {
  'nao-iniciada': 'Não iniciada',
  planejamento: 'Em planejamento',
  desenvolvimento: 'Em desenvolvimento',
  review: 'Em review',
  implementacao: 'Em implementação',
  concluida: 'Concluída',
}

/** Progresso interno (%) de cada estado. */
export const PROGRESSO_DO_STATUS: Record<Status, number> = {
  'nao-iniciada': 0,
  planejamento: 20,
  desenvolvimento: 40,
  review: 60,
  implementacao: 80,
  concluida: 100,
}

export const PRIORIDADES = [0, 1, 2, 3, 4, 5] as const

/** Data de calendário local, no formato AAAA-MM-DD. */
export type Data = string
/** Instante, no formato ISO 8601. */
export type Instante = string

export interface Etapa {
  id: string
  nome: string
  /** Peso percentual; as etapas de uma missão somam exatamente 100. */
  peso: number
  prioridade: number
  /** Ordenação manual entre itens de mesma prioridade. */
  ordem: number
  status: Status
}

export interface Reagendamento {
  quando: Instante
  anterior: Data
  novo: Data
  justificativa: string
}

export interface Missao {
  id: string
  nome: string
  prioridade: number
  ordem: number
  prazo: Data
  prazoOriginal: Data
  reagendamentos: Reagendamento[]
  criadaEm: Instante
  /** Preenchido na primeira saída de "Não iniciada"; trava a estrutura para sempre. */
  iniciadaEm: Instante | null
  concluidaEm: Instante | null
  /** Prazo cujo atraso já foi registrado no Histórico. */
  atrasoRegistrado: Data | null
  etapas: Etapa[]
}

export interface Bloqueio {
  /** Primeiro dia de backlog (dia seguinte ao prazo perdido). */
  desde: Data
  /** Prazo que foi perdido; reagendar o projeto não remove o bloqueio. */
  prazo: Data
}

export interface Projeto {
  id: string
  nome: string
  prazo: Data
  prazoOriginal: Data
  reagendamentos: Reagendamento[]
  criadoEm: Instante
  concluidoEm: Instante | null
  bloqueio: Bloqueio | null
  missoes: Missao[]
}

export type TipoDeEvento =
  | 'missao-iniciada'
  | 'status'
  | 'missao-concluida'
  | 'projeto-concluido'
  | 'missao-reaberta'
  | 'projeto-reaberto'
  | 'prazo'
  | 'atraso'
  | 'bloqueio-encerrado'

export interface Evento {
  id: string
  quando: Instante
  tipo: TipoDeEvento
  projetoId: string
  missaoId?: string
  /** Texto legível, com os nomes como estavam na época. */
  titulo: string
  de?: string
  para?: string
  estadosIgnorados?: string[]
  justificativa?: string
  observacaoAutomatica?: string
  observacao?: string
  impacto?: { antes: number; depois: number }
}

/** Período em que uma etapa esteve ativa dentro de uma sessão. */
export interface Trecho {
  id: string
  sessaoId: string
  projetoId: string
  missaoId: string
  etapaId: string
  /** Nomes como estavam na época: o tempo registrado sobrevive a exclusões. */
  projeto: string
  missao: string
  etapa: string
  inicio: Instante
  fim: Instante | null
  duracaoMs: number | null
}

export interface Sessao {
  id: string
  /** Execução do aplicativo que a mantém; outra execução significa encerramento inesperado. */
  execucao: string
  inicio: Instante
  fim: Instante | null
  planejadaMs: number
  realizadaMs: number | null
  excedenteMs: number | null
  situacao: 'ativa' | 'encerrada' | 'interrompida'
  trechos: Trecho[]
}

/** Registro administrativo de exclusão. Não participa de nenhum indicador. */
export interface Exclusao {
  id: string
  tipo: 'projeto' | 'missao'
  nome: string
  projetoVinculado: string | null
  quando: Instante
  justificativa: string
  progresso: number
  situacaoDoPrazo: string
}

/** Metas de uma semana (domingo a sábado). Os nomes ficam como eram na confirmação. */
export interface SemanaPlanejada {
  inicio: Data
  metas: { projetoId: string; projeto: string; minutos: number }[]
  confirmadaEm: Instante | null
  livre: boolean
}

export interface Compromisso {
  id: string
  nome: string
  data: Data
}

export interface Agenda {
  semanas: SemanaPlanejada[]
  compromissos: Compromisso[]
  /** Dias úteis marcados como folga. */
  folgas: Data[]
}

export interface Dados {
  versao: 1
  projetos: Projeto[]
  historico: Evento[]
  exclusoes: Exclusao[]
  sessoes: Sessao[]
  agenda: Agenda
  /** Projeto escolhido manualmente quando há empate entre atrasados. */
  escolhaDeBloqueio: string | null
  /** Sessão do Windows em que o resumo inicial já foi apresentado. */
  resumoNaSessao: string | null
}

export const dadosIniciais = (): Dados => ({
  versao: 1,
  projetos: [],
  historico: [],
  exclusoes: [],
  sessoes: [],
  agenda: { semanas: [], compromissos: [], folgas: [] },
  escolhaDeBloqueio: null,
  resumoNaSessao: null,
})
