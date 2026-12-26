import type { Data } from './tipos.ts'

const doisDigitos = (n: number) => String(n).padStart(2, '0')

/** Data de calendário local de um instante. */
export function dataDe(instante: Date): Data {
  return `${instante.getFullYear()}-${doisDigitos(instante.getMonth() + 1)}-${doisDigitos(instante.getDate())}`
}

export function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false
  const d = new Date(`${data}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === data
}

/** Dias corridos de `de` até `ate` (negativo se `ate` for anterior). Imune a horário de verão. */
export function diasEntre(de: Data, ate: Data): number {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000)
}

export function somarDias(data: Data, dias: number): Data {
  return new Date(Date.parse(`${data}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10)
}

export function formatarData(data: Data): string {
  const [a, m, d] = data.split('-')
  return `${d}/${m}/${a}`
}

/** HH:MM:SS. */
export function formatarRelogio(ms: number): string {
  const s = Math.floor(ms / 1000)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(doisDigitos).join(':')
}

/** "1 h 15 min", "45 min", "1 min 30 s". */
export function formatarDuracao(ms: number): string {
  const s = Math.floor(ms / 1000)
  const partes = [[Math.floor(s / 3600), 'h'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 's']] as const
  return partes.filter(([n]) => n > 0).map(([n, u]) => `${n} ${u}`).join(' ') || '0 s'
}

/** Semana do calendário local, de domingo a sábado. */
export function semanaDe(instante: Date): Data[] {
  const domingo = somarDias(dataDe(instante), -instante.getDay())
  return Array.from({ length: 7 }, (_, i) => somarDias(domingo, i))
}
