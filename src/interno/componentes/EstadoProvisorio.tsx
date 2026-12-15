/**
 * Marca explícita de conteúdo ainda não implementado. Nenhum dado de exemplo é exibido como se
 * fosse real: onde o concept mostra informações, a estrutura existe e este aviso ocupa o lugar.
 */
export function EstadoProvisorio({ texto = 'Conteúdo ainda não implementado' }: { texto?: string }) {
  return (
    <p className="provisorio" data-provisorio="true">
      <span className="provisorio__marca" aria-hidden="true" />
      {texto}
    </p>
  )
}
