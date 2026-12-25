import type { Evento } from './tipos.ts'

export const novoId = (): string => globalThis.crypto.randomUUID()

export function novoEvento(agora: Date, evento: Omit<Evento, 'id' | 'quando'>): Evento {
  return { id: novoId(), quando: agora.toISOString(), ...evento }
}
