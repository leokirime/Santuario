import { useEffect, useRef } from 'react'
import { arteDaTela } from '../../interno/artes'
import { Icone } from '../../interno/componentes/Icone'
import { TELAS, type IdTela } from '../../interno/navegacao'
import { DURACAO_CASAS_MS, DURACAO_CONTINGENCIA_MS, limitar, PONTO_DE_TROCA, quadro } from './camera'
import './casas.css'
import { criarMotor, type Motor } from './motor'

interface Props {
  origem: IdTela
  destino: IdTela
  /** Chamada uma vez, com a tela de origem já coberta: troca a tela por baixo. */
  aoTrocar: () => void
  /** Chamada uma vez, com o destino à vista: desmonta a travessia. */
  aoConcluir: () => void
}

const iconeDe = (id: IdTela) => TELAS.find((t) => t.id === id)!.icone

async function carregar(url: string) {
  const imagem = new Image()
  imagem.src = url
  await imagem.decode()
  return imagem
}

/**
 * Travessia cinematográfica de uma Casa a outra: a câmera deixa o salão, sobe a escadaria e entra
 * no templo de destino. Só desenha e avisa; a tela ativa pertence ao ambiente interno.
 */
export function TravessiaEntreCasas({ origem, destino, aoTrocar, aoConcluir }: Props) {
  const camadaRef = useRef<HTMLDivElement>(null)
  const iconesRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const camada = camadaRef.current
    if (!camada) return
    let ativo = true
    let id = 0
    let trocada = false
    let concluida = false
    let motor: Motor | undefined
    let canvas: HTMLCanvasElement | undefined
    let vigia: ReturnType<typeof setTimeout> | undefined
    // Cobre também o preparo: se os quadros nunca vierem, a navegação não fica presa.
    const limite = setTimeout(() => concluir(), DURACAO_CASAS_MS + 6000)

    const trocar = () => {
      if (trocada) return
      trocada = true
      aoTrocar()
    }
    const soltar = () => {
      motor?.destruir()
      motor = undefined
      canvas?.remove()
      canvas = undefined
    }
    const concluir = () => {
      if (!ativo || concluida) return
      concluida = true
      cancelAnimationFrame(id)
      clearTimeout(vigia)
      clearTimeout(limite)
      trocar()
      aoConcluir()
    }
    const animar = (duracao: number, passo: (x: number, agora: number) => void) => {
      let inicio: number | undefined
      const proximo = (agora: number) => {
        inicio ??= agora
        const x = limitar((agora - inicio) / duracao)
        passo(x, agora)
        if (x < 1) id = requestAnimationFrame(proximo)
        else concluir()
      }
      id = requestAnimationFrame(proximo)
      // Se os quadros pararem (janela oculta, por exemplo), a navegação não fica presa.
      clearTimeout(vigia)
      vigia = setTimeout(concluir, duracao + 2000)
    }

    // Sem 3D: esmaece pelo fundo do destino.
    const esmaecer = () => {
      cancelAnimationFrame(id)
      soltar()
      camada.dataset.modo = 'esmaecer'
      const arte = new Image()
      arte.src = arteDaTela(destino)
      arte.alt = ''
      arte.className = 'casas__arte'
      camada.append(arte)
      const de = Number(camada.style.opacity || 0)
      animar(DURACAO_CONTINGENCIA_MS, (x) => {
        if (x >= 0.5) trocar()
        camada.style.opacity = String(x < 0.5 ? de + (1 - de) * x * 2 : (1 - x) * 2)
      })
    }

    const rodar = async () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return esmaecer()
      try {
        const [arteOrigem, arteDestino] = await Promise.all([carregar(arteDaTela(origem)), carregar(arteDaTela(destino))])
        if (!ativo) return
        const [iconeOrigem, iconeDestino] = iconesRef.current!.querySelectorAll('svg')
        canvas = document.createElement('canvas')
        canvas.className = 'casas__canvas'
        camada.append(canvas)
        motor = criarMotor(canvas, {
          origem: arteOrigem,
          destino: arteDestino,
          iconeOrigem: iconeOrigem ?? null,
          iconeDestino: iconeDestino ?? null,
          aoPerderContexto: () => {
            console.error('Contexto WebGL perdido na travessia entre Casas; concluindo com esmaecimento.')
            esmaecer()
          },
        })
        camada.dataset.modo = '3d'
        motor.desenhar(quadro(0), 0)
        // O relógio só começa depois de o primeiro quadro chegar à tela: o preparo não engole o início.
        await new Promise((r) => (id = requestAnimationFrame(() => (id = requestAnimationFrame(r)))))
        if (!ativo || !motor) return
        animar(DURACAO_CASAS_MS, (x, agora) => {
          const q = quadro(x)
          camada.style.opacity = String(q.opacidade)
          camada.dataset.progresso = x.toFixed(3)
          motor?.desenhar(q, agora / 1000)
          if (x >= PONTO_DE_TROCA) trocar()
        })
      } catch (erro) {
        console.error('Travessia 3D indisponível; concluindo com esmaecimento.', erro)
        if (ativo) esmaecer()
      }
    }
    void rodar()

    return () => {
      ativo = false
      cancelAnimationFrame(id)
      clearTimeout(vigia)
      clearTimeout(limite)
      soltar()
      camada.querySelector('.casas__arte')?.remove()
    }
    // Cada travessia é uma instância nova (key no chamador); os callbacks não a reiniciam.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={camadaRef} className="casas" aria-hidden="true" data-origem={origem} data-destino={destino}>
      {/* Os ícones da navegação, usados nos emblemas das duas fachadas. */}
      <span ref={iconesRef} hidden>
        <Icone nome={iconeDe(origem)} />
        <Icone nome={iconeDe(destino)} />
      </span>
    </div>
  )
}
