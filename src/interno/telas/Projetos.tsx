import { useState } from 'react'
import { percentual, progressoDoProjeto, progressoGeral, situacaoDoProjeto } from '../../dominio/calculos.ts'
import { formatarData } from '../../dominio/datas.ts'
import type { Projeto } from '../../dominio/tipos.ts'
import { Abas } from '../componentes/Abas'
import { BarraDeProgresso } from '../componentes/BarraDeProgresso'
import { Botao } from '../componentes/Botao'
import { CampoDeTexto } from '../componentes/CampoDeTexto'
import { CartaoDeIndicador } from '../componentes/CartaoDeIndicador'
import { Painel } from '../componentes/Painel'
import { Seletor } from '../componentes/Seletor'
import { Selo } from '../componentes/Selo'
import { useDados } from '../dados/contexto.ts'
import { DialogoExcluir, DialogoNovoProjeto, DialogoPrazo } from '../dialogos/formularios'
import { CabecalhoDaPagina } from '../layout/CabecalhoDaPagina'

type Aberto = { tipo: 'novo' } | { tipo: 'prazo' | 'excluir'; projeto: Projeto } | null

/** Projetos (concept "projeto"): apenas os ativos; os concluídos ficam no Histórico. */
export function Projetos() {
  const { dados, agora } = useDados()
  const [aberto, setAberto] = useState<Aberto>(null)
  const ativos = dados.projetos.filter((p) => !p.concluidoEm)
  const geral = progressoGeral(dados)
  const fechar = () => setAberto(null)

  return (
    <>
      <CabecalhoDaPagina
        icone="camadas"
        titulo="Projetos"
        descricao="Planeje, desenvolva e conclua suas grandes missões."
      />
      <CartaoDeIndicador icone="pasta" rotulo="Projetos Ativos" valor={String(ativos.length)} posicao={{ x: 281, y: 206, largura: 321, altura: 93 }} />
      <CartaoDeIndicador icone="confirmado" rotulo="Concluídos" valor={String(dados.projetos.length - ativos.length)} posicao={{ x: 627, y: 206, largura: 308, altura: 93 }} />
      <CartaoDeIndicador icone="alvo" rotulo="Progresso Geral" tom="violeta" valor={geral === null ? '—' : percentual(geral)} posicao={{ x: 960, y: 206, largura: 328, altura: 93 }} />
      <CartaoDeIndicador icone="trofeu" rotulo="Metas do Mês" tom="ouro" posicao={{ x: 1313, y: 206, largura: 324, altura: 93 }} />

      <div className="barra-de-controles" style={{ left: 281, top: 325, width: 1356, height: 58 }}>
        <CampoDeTexto rotulo="Buscar projeto" icone="busca" placeholder="Buscar projeto..." disabled />
        <Seletor rotulo="Filtros" icone="filtro" opcoes={[{ valor: 'todos', rotulo: 'Filtros' }]} disabled />
        <Abas
          rotulo="Modo de exibição dos projetos"
          abas={[
            { id: 'grade', rotulo: 'Grade', icone: 'grade' },
            { id: 'lista', rotulo: 'Lista', icone: 'lista' },
          ]}
        />
        <Botao variante="primario" icone="mais" onClick={() => setAberto({ tipo: 'novo' })}>
          Novo Projeto
        </Botao>
      </div>

      <div className="cartoes" aria-label="Projetos ativos">
        {ativos.length === 0 && (
          <Painel rotulo="Sem projetos ativos">
            <p className="vazio">Nenhum projeto ativo.</p>
          </Painel>
        )}
        {ativos.map((p) => (
          <Painel key={p.id} titulo={p.nome} icone="pasta">
            <p className="vazio">
              Prazo {formatarData(p.prazo)}
              {p.prazo !== p.prazoOriginal && ` (original: ${formatarData(p.prazoOriginal)})`} <Selo situacao={situacaoDoProjeto(p, agora)} />
              {p.bloqueio && <span className="selo selo--critico">Bloqueio por atraso</span>}
            </p>
            <p>
              {p.missoes.length
                ? `${percentual(progressoDoProjeto(p))} · ${p.missoes.filter((m) => m.concluidaEm).length} de ${p.missoes.length} missões concluídas`
                : 'Sem missões'}
            </p>
            <BarraDeProgresso valor={p.missoes.length ? Math.floor(progressoDoProjeto(p)) : null} rotulo={`Progresso de ${p.nome}`} />
            <div className="detalhes__acoes">
              <Botao aria-label={`Alterar prazo de ${p.nome}`} onClick={() => setAberto({ tipo: 'prazo', projeto: p })}>
                Alterar prazo
              </Botao>
              <Botao aria-label={`Excluir ${p.nome}`} onClick={() => setAberto({ tipo: 'excluir', projeto: p })}>
                Excluir
              </Botao>
            </div>
          </Painel>
        ))}
      </div>

      {aberto?.tipo === 'novo' && <DialogoNovoProjeto aoFechar={fechar} />}
      {aberto?.tipo === 'prazo' && (
        <DialogoPrazo tipo="projeto" id={aberto.projeto.id} nome={aberto.projeto.nome} atual={aberto.projeto.prazo} aoFechar={fechar} />
      )}
      {aberto?.tipo === 'excluir' && <DialogoExcluir tipo="projeto" id={aberto.projeto.id} nome={aberto.projeto.nome} aoFechar={fechar} />}
    </>
  )
}
