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
