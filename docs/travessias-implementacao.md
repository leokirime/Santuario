# Travessias entre Casas: implementação

Cada tela do ambiente interno é uma Casa. Toda troca efetiva (mouse, teclado, navegação lateral,
trilho da Visão Geral ou atalho interno) passa por uma travessia 3D de 5 s: a câmera deixa o salão,
passa entre as colunas, sobe a escadaria, atravessa a fachada e desacelera dentro do templo de
destino, onde o fundo oficial da tela assume o quadro e a interface surge. Referência aprovada: o
vídeo `santuario-transicao-3d.mp4` (5 s, 1280 × 720), que não faz parte do repositório.

## Arquitetura

| Arquivo | Papel |
| --- | --- |
| `src/travessia/casas/camera.ts` | Linha do tempo (funções puras do progresso 0–1), percurso da câmera com interpolação monótona (nunca recua nem salta) e matriz de projeção |
| `src/travessia/casas/geometria.ts` | Construtor de malhas: caixas, superfícies de revolução (colunas, braseiros, ciprestes), grades (rochas), anéis |
| `src/travessia/casas/cena.ts` | A arquitetura comum às sete Casas: salão de origem, escadaria e templo de destino, com chamas e pontos de luz |
| `src/travessia/casas/texturas.ts` | Friso em meandro, estandartes com louros e emblemas, desenhados em canvas (nenhum arquivo de arte novo) |
| `src/travessia/casas/sombreadores.ts` | Céu, materiais e iluminação, névoa, chamas, brilho e composição com os fundos oficiais |
| `src/travessia/casas/motor.ts` | WebGL2 sem bibliotecas: pré-passagem de profundidade, MSAA 2×, bloom; cria e libera os recursos a cada travessia |
| `src/travessia/casas/TravessiaEntreCasas.tsx` | Orquestra o relógio, a troca da tela por baixo, a contingência e a limpeza |
| `src/interno/AmbienteInterno.tsx` | Intercepta toda navegação, deixa a tela inerte durante o percurso e devolve o foco na chegada |
| `src/interno/artes.ts` | Fundo oficial de cada tela |

Variação por destino: apenas o emblema do frontão (o ícone que a navegação já tem para a tela,
dentro de um louro, como no vídeo); o do salão de partida leva o ícone da origem. Nenhum símbolo,
correspondência zodiacal ou elemento artístico novo foi inventado.

### Linha do tempo

| Progresso | O que acontece |
| --- | --- |
| 0–6% | A camada surge: a interface se desfaz no fundo oficial da origem |
| 4,5–15% | O fundo da origem se dissolve no salão 3D (a tela real é trocada por baixo aos 12%) |
| 6–30% | A câmera passa entre as colunas; o céu e o templo de destino aparecem |
| 30–60% | Subida da escadaria |
| 60–70% | Passagem pelas colunas da fachada |
| 70–90% | Salão de destino, desacelerando |
| 80–90% | O fundo oficial do destino toma o quadro |
| 90–100% | A camada se desfaz e a interface surge |

### Comportamento

* Sem fila e sem travessias simultâneas: pedidos durante o percurso são ignorados.
* Selecionar a tela ativa, mover o foco por setas ou abrir um diálogo não é troca.
* Controles da janela e área de revelação ficam desativados; Alt+F4, F11 e ESC seguem valendo.
* A sessão, o relógio e os dados não são reiniciados (o provedor de dados não é remontado).
* Movimento reduzido, WebGL indisponível, falha ao montar o motor ou perda de contexto:
  esmaecimento de 400 ms pelo fundo do destino.
* Se os quadros pararem (janela oculta), um temporizador conclui a navegação.
* A saída pelo portal parte da Casa atual: a interface se desfaz no fundo dela (350 ms, dentro dos
  4,5 s) e a travessia inversa começa dali. A saída segue sem controle definitivo na interface.
* Na chegada ao ambiente interno os sombreadores são compilados em segundo plano, para a primeira
  travessia começar sem espera.

## Testes

`npm run test:travessias` (itens T01–T16 e N01–N02; os N usam o teclado do Windows). Lógica pura em
`tests/unit/travessia-casas.test.mjs`. As suítes existentes passaram a esperar a chegada
(`app.chegar`): o que verificam é o mesmo, com os 5 s aprovados somados ao prazo de cada espera.

## Desempenho medido e limites técnicos

Máquina do autor (Radeon RX550, janela 1280 × 800), 24/12/2026:

* Duração: 5005–5023 ms. Preparo até o primeiro quadro, após o aquecimento: 62–144 ms.
* Quadros: 16,7 ms na maior parte do percurso; o trecho inicial fica em 17–21 ms e há engasgos
  isolados (pior quadro medido: 83 ms).
* Memória: heap JS 2,2–3,4 MB e ouvintes estáveis; 80 contextos WebGL criados e nenhum vivo ao fim.
  A memória privada dos processos varia entre execuções (473–630 MB). Não houve teste de longa
  duração.
* Uma travessia pedida logo após a chegada ao ambiente interno, antes de o aquecimento terminar,
  pode demorar cerca de 1,2 s para começar.
* Só foi verificado nesta máquina e em um monitor a 100%.

## Diferenças visuais em relação à referência

* **Chegada**: o vídeo termina dentro de um salão, com o painel sobre ele. As seis telas têm como
  fundo oficial um panorama noturno ao ar livre, então o último trecho dissolve o salão no
  panorama. A Visão Geral converge para o salão oficial.
* **Materiais**: pedra, mármore, rocha e ouro são procedurais; o vídeo tem texturas pintadas, com
  trincas, desgaste e reflexos que não são reproduzidos.
* **Rochas e ciprestes**: mais lisos e menos volumosos, com silhuetas mais pontiagudas.
* **Luz do teto**: os segmentos luminosos do templo aparecem como quadrados soltos, visíveis já na
  aproximação da fachada.
* **Luz**: sem sombras projetadas, oclusão de ambiente, profundidade de campo ou desfoque de
  movimento; a névoa volumétrica é aproximada.
* **Colunas**: capitéis simplificados (sem folhas de acanto modeladas).
* O vídeo usa o salão de partida desde o primeiro quadro; aqui o primeiro quadro é a tela real, para
  não haver salto.

## Recursos gráficos que aumentariam a fidelidade

1. Texturas de pedra, mármore e rocha (cor, relevo e rugosidade) aprovadas.
2. Modelos 3D de coluna com capitel, braseiro, balaustrada, frontão e rochedos.
3. Panorama de céu noturno com montanhas, para o percurso.
4. Se a chegada deve ser dentro de um salão: um fundo oficial de interior para as seis telas.
