interface Props {
  /** 0 a 100; `null` indica "sem dado" (trilho vazio). */
  valor: number | null
  rotulo: string
}

export function BarraDeProgresso({ valor, rotulo }: Props) {
  const percentual = valor === null ? 0 : Math.min(100, Math.max(0, valor))
  return (
    <div
      className="progresso"
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={valor === null ? undefined : percentual}
      aria-valuetext={valor === null ? 'sem dados' : `${percentual}%`}
    >
      <div className="progresso__preenchimento" style={{ width: `${percentual}%` }} />
    </div>
  )
}
