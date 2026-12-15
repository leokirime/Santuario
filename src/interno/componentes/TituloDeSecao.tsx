import { Icone, type NomeDoIcone } from './Icone'

export function TituloDeSecao({ texto, icone }: { texto: string; icone?: NomeDoIcone }) {
  return (
    <h3 className="secao">
      {icone && <Icone nome={icone} />}
      {texto}
    </h3>
  )
}
