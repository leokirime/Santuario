# Tela Infinita — implementação

A decisão de produto e o aceite estão em `docs/TELA-INFINITA.md`, na `main` do GitHub. Este documento
descreve o que foi feito **localmente**, sobre os Blocos B e C. Nada foi integrado à `main`.

## Arquitetura

| Arquivo | Papel |
|---|---|
| `electron/janela.ts` | Atalhos, aviso de estado e a ponte da janela. Só importa tipos, para ter teste de lógica |
| `electron/main.ts` | `frame: false` e opções da janela; menu oculto; conferência de origem, frame principal e janela |
| `electron/preload.cts` | `window.santuarioJanela` |
| `src/janela/ControlesDaJanela.tsx` | Faixa de arraste e controles, uma única instância sobre toda a aplicação |
| `src/janela/ponte.d.ts` | Tipos da ponte |
| `src/App.tsx` | Envolve portal, travessias e ambiente interno no componente |
| `src/index.css` | Estilo, fora do palco escalado |
| `tests/unit/janela.test.mjs` | Regras de atalho, restauração e ponte |
| `tests/e2e/janela.mjs` | J1–J22 na janela real |
| `tests/e2e/nativo.ps1`, `nativo.mjs` | Mouse, teclado e estado da janela pelo Windows |
| `tests/e2e/evidencias-janela.mjs` | Capturas da janela e matriz de resoluções |
| `tests/e2e/lib.mjs` | Em cada falha, grava também como o Windows vê a janela |

## Janela

`frame: false`, `resizable`, `minimizable`, `maximizable`, `fullscreenable`. Sem quiosque, sempre no
topo, transparência ou tela cheia forçada. `thickFrame` fica no padrão, o que preserva bordas de
redimensionamento e Snap. O menu é ocultado com `setMenuBarVisibility(false)` sem `autoHideMenuBar`:
Alt não o revela e os atalhos padrão continuam registrados. `contextIsolation`, `sandbox`,
`nodeIntegration: false`, CSP, protocolo `app://` e bloqueios de navegação não mudaram.

## Contrato IPC

Canais `janela:estado`, `janela:minimizar`, `janela:maximizar`, `janela:restaurar`, `janela:fechar`
e `janela:alternar-tela-cheia`, todos sem parâmetros (qualquer parâmetro é recusado), e o aviso
`janela:mudou` com `{ maximizada, telaCheia, minimizada }`. Cada pedido confere origem, frame
principal e janela. A conferência do frame principal passou a valer também para os canais dos Blocos
B e C.

## Comportamento

- **Controles:** surgem com o cursor a até 160 × 24 px do canto superior direito (menos quando ele
  está sobre um botão da própria tela), permanecem numa folga de 190 × 40 px e somem 250 ms depois
  de sair. Invisíveis não recebem o mouse. O foco de
  teclado os mostra. Um clique nos primeiros 150 ms após surgirem é ignorado. Sem animação com
  "reduzir movimento".
- **Foco:** o clique de mouse num controle não retém o foco; sem isso, a tecla seguinte deixava os
  controles presos na tela (defeito encontrado e corrigido nos testes). O Tab continua alcançando-os.
- **Arraste:** faixa de 32 px no topo, menos os 220 px da direita; desligada em tela cheia.
- **Atalhos:** F11 alterna a tela cheia; ESC sai dela (fora da tela cheia segue para os diálogos);
  tecla segurada não repete a ação; Alt+F4 é o fechamento do Windows.
- **Tela cheia:** o botão do meio mostra "Restaurar" e sai dela. Uma janela maximizada volta
  maximizada.
- **Travessias:** controles ausentes e canto inativo; F11, ESC, Alt+F4 e o arraste continuam.
- **Sessões:** o X chama `win.close()`, que passa pelo encerramento já existente. Nenhuma regra de
  sessão mudou.

## Limitações

- Numa janela 16:9 menor que 1600 × 900, os controles já revelados cobrem o topo do sino ou do
  atalho "Abrir a Agenda" (5 px de 40 em 1280 × 720; 10 px de 30 em 960 × 540) até o cursor sair do
  canto. Com o cursor sobre o botão eles não surgem. Os cabeçalhos não foram movidos. No tamanho
  inicial (1280 × 800) e em 1920 × 1080 não há sobreposição.
- As margens laterais ou verticais que existiam por diferença de proporção entre a janela e as artes
  continuam. Sem a barra de título, a área útil ficou mais alta.
- O menu nativo de contexto do Windows aparece com o botão direito na faixa de arraste (não
  testado).
- Por ser um botão da própria página, o de maximizar não deve abrir o menu de Snap Layouts do
  Windows 11. Snap, arraste da janela maximizada, vários monitores, ícone e barra de tarefas não
  foram testados.

## Testes

`npm run test:logic` e `npm run test:janela`. A suíte da janela usa mouse e teclado reais: não use o
computador durante a execução. A entrada só é enviada quando a janela testada está em primeiro plano
e sob o cursor. Evidências: `node tests/e2e/evidencias-janela.mjs`, em
`.test-results/tela-infinita/` (ignorado pelo Git).

## Resultados em 24/12/2026 (código local, sem commit, sobre `b0e5678`)

| Suíte | Antes da Tela Infinita | Depois |
|---|---|---|
| Lógica | 63/63 | 66/66 |
| Bloco B | 4/4 | 4/4 |
| Bloco C | 2/4 | 4/4 |
| Regressão | 11/14 | 14/14 |
| Partida a frio | 10/10 | 10/10 |
| Ciclos | 19/20 | 20/20 |
| Limpeza | 3/3 | 3/3 |
| Janela | não existia | 26/26 |

As falhas de "antes" foram de janela oculta (mais uma em cascata, no Bloco C). A causa continua não
comprovada: a rodada final foi feita com o computador parado, então ela **não demonstra** que o
problema foi resolvido.

Tentativas da suíte da janela, na ordem: 18/24, 23/24, 17/24, 23/24, 24/24, 24/25, 24/25, 19/25,
25/26 e 26/26. As reprovações foram de defeitos do próprio teste (corrigidos), do defeito de foco
acima, de outra janela cobrindo ou tomando o primeiro plano e de cinco itens da primeira rodada que
ficaram sem explicação.

**Resoluções e escalas.** Janela real: 1280 × 800 a 100%, e 125% e 150% forçados no Electron.
Simulado no renderer: 1672 × 941 e 1920 × 1080 (o monitor de teste é 1440 × 900). A escala do
próprio Windows não foi alterada.
