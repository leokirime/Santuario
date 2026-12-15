import type { ReactNode } from 'react'

/** Contorno de uma engrenagem de 8 dentes (raio da base 7,2; da ponta 9,6). */
const CONTORNO_DA_ENGRENAGEM = (() => {
  const ponto = (r: number, graus: number) => {
    const rad = (graus * Math.PI) / 180
    return `${(12 + r * Math.sin(rad)).toFixed(2)} ${(12 - r * Math.cos(rad)).toFixed(2)}`
  }
  const partes = Array.from({ length: 8 }, (_, i) => {
    const centro = i * 45
    return [ponto(7.2, centro - 15), ponto(9.6, centro - 9), ponto(9.6, centro + 9), ponto(7.2, centro + 15)].join(' L')
  })
  return `M${partes.join(' L')} Z`
})()

/** Ícones de traço, desenhados aqui para não depender de biblioteca externa. */
const FORMAS = {
  casa: <><path d="M3 11 12 3l9 8" /><path d="M5 9.5V21h5v-6h4v6h5V9.5" /></>,
  alvo: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" /></>,
  camadas: <><path d="m12 3-9 5 9 5 9-5-9-5Z" /><path d="m3 12 9 5 9-5" /><path d="m3 16 9 5 9-5" /></>,
  calendario: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  reproduzir: <><circle cx="12" cy="12" r="9" /><path d="m10 8.5 6 3.5-6 3.5Z" /></>,
  historico: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v4h4" /><path d="M12 8v4l3 2" /></>,
  engrenagem: <><path d={CONTORNO_DA_ENGRENAGEM} /><circle cx="12" cy="12" r="3" /></>,
  sino: <><path d="M6 17v-6a6 6 0 1 1 12 0v6l1.5 2h-15Z" /><path d="M10 21h4" /></>,
  usuario: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></>,
  'seta-baixo': <path d="m6 9 6 6 6-6" />,
  'seta-esquerda': <path d="m15 6-6 6 6 6" />,
  'seta-direita': <path d="m9 6 6 6-6 6" />,
  mais: <path d="M12 5v14M5 12h14" />,
  bandeira: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  busca: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  filtro: <path d="M3 5h18l-7 8v6l-4-2v-4Z" />,
  grade: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  lista: <path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  ampulheta: <><path d="M6 3h12M6 21h12" /><path d="M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" /></>,
  cronometro: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M9 2h6" /></>,
  confirmado: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
  pasta: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />,
  trofeu: <><path d="M8 4h8v5a4 4 0 0 1-8 0Z" /><path d="M8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4" /><path d="M12 13v4M8 21h8M10 17h4" /></>,
  chama: <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z" />,
  estrela: <path d="m12 2 2 8 8 2-8 2-2 8-2-8-8-2 8-2Z" />,
  omega: <path d="M4 19h5v-1.5a7 7 0 1 1 6 0V19h5" />,
} satisfies Record<string, ReactNode>

export type NomeDoIcone = keyof typeof FORMAS

interface Props {
  nome: NomeDoIcone
  className?: string
}

/** Decorativo por padrão: o texto ao lado (ou o rótulo do botão) é quem nomeia a ação. */
export function Icone({ nome, className }: Props) {
  return (
    <svg
      className={`icone${className ? ` ${className}` : ''}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {FORMAS[nome]}
    </svg>
  )
}
