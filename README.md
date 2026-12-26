# Santuário

[Documentação mestre](docs/DOCUMENTACAO-MESTRE.md) — consulte as regras aprovadas, as entregas e as pendências antes de planejar ou implementar mudanças.

A [revisão de 26/12/2026](docs/DOCUMENTACAO-MESTRE.md) define a Fundação, o backlog de um dia, o foco sem etapas, os estudos, a recuperação após falha, o relógio zodiacal e a saída. Consulte os critérios de aceite nos Blocos B e C antes de implementar. A descrição abaixo inclui a [consolidação de 25/12](docs/consolidacao-2026-12-25.md). Nas decisões de 26/12, o que já existe e o que falta está em [`docs/divergencias-2026-12-26.md`](docs/divergencias-2026-12-26.md).

> Status: em desenvolvimento; o aplicativo não está finalizado nem pronto para distribuição. Estão implementados, com dados locais, a base estrutural (**Bloco A**), as regras de projetos, missões e etapas (**Bloco B**, ver [`docs/bloco-b.md`](docs/bloco-b.md)), as sessões de produtividade (**Bloco C**, ver [`docs/bloco-c.md`](docs/bloco-c.md)), a [Tela Infinita](docs/tela-infinita-implementacao.md) e as [travessias entre Casas](docs/travessias-implementacao.md). O motor da **saída 3D** (#17) parte da Casa atual, mas ainda não há controle de saída na interface (arte aprovada, integração pendente); ele só é acionável por um gatilho de teste.

Santuário é um aplicativo **desktop local de produtividade para Windows**, desenvolvido com React, Vite, TypeScript e Electron, dedicado a organizar tarefas e apoiar sessões de execução. (Valkyria é o nome da assistente pessoal do autor, não do aplicativo.) A experiência foi imaginada como uma travessia por um portal: tela externa, efeito cinematográfico de entrada, ambiente interno e travessia de volta na saída.

## Referências visuais originais

| Referência | Arquivo | Objetivo |
| --- | --- | --- |
| Exterior | [`portal-externo.png`](assets/referencias/portal-externo.png) | Escadaria grega e portal: fundo da tela anterior à entrada. |
| Interior | [`ambiente-interno.png`](assets/referencias/ambiente-interno.png) | Fundo estático da área interna. |
| Travessia | [`transicao-portal-referencia.mp4`](assets/referencias/transicao-portal-referencia.mp4) | Referência cinematográfica de deslocamento de câmera, energia e fade. |

### Tela externa

![Fundo da tela externa](assets/referencias/portal-externo.png)

- Usar esta imagem sem alterar sua composição.
- **Um único elemento de interface**: botão de entrada com gradiente azul e preto.
- **Texto definitivo do único botão:** `Acessar o Santuário`. **Santuário** é o nome do aplicativo e do ambiente acessado.
- Sem menu, cards, informações adicionais ou dashboards na tela externa.

### Entrada e saída

- Entrada: movimento de aproximação/travessia do portal com efeito de profundidade 3D e fade, conforme o vídeo de referência.
- Saída: a mesma linha do tempo percorrida em sentido inverso, retornando ao exterior (motor implementado na #17; o controle de saída na interface ainda não existe).
- A abordagem de travessia escolhida é **3D real**, conforme a Issue #15 (estudo em `experimental/15-travessia`, mantido como histórico).
- Referência adicional: https://pin.it/6rEGvZPZq.

A [decisão sobre as travessias](docs/DOCUMENTACAO-MESTRE.md#travessias-cinematográficas) aprova os dois sentidos do portal (4,5 s cada) e a passagem entre Casas em toda troca interna (referência de 5 s). A passagem entre Casas e a saída direta de cada Casa estão implementadas (ver [Travessias entre Casas](#travessias-entre-casas)); a fidelidade visual ainda aguarda avaliação definitiva.

### Ambiente interno

![Fundo do ambiente interno](assets/referencias/ambiente-interno.png)

Confirmações já mencionadas:

- A imagem interna é a base visual da tela após a travessia.
- Relógio central em **contagem regressiva**.
- Indicador de produtividade em **porcentagem derivada do progresso/conclusão das tarefas**.

A estrutura visual das sete telas foi implementada no Bloco A (ver [Ambiente interno](#ambiente-interno-1)). **Ainda pendente de especificação:** módulos funcionais internos, regra matemática definitiva da porcentagem, ações do temporizador e persistência detalhada. Não inventar essas decisões.

## Fluxo conceitual

```text
Tela externa (imagem / botão)
  ↓
Aproximação cinematográfica + fade e travessia 3D
  ↓
Ambiente interno (Visão Geral e demais telas)
  ↓
Efeito inverso de travessia
  ↓
Tela externa
```

## Restrições

- **Local e pessoal:** sem SaaS ou infraestrutura remota obrigatória.
- **Sem integração com IA.**
- Avançar em incrementos pequenos, por issues independentes.
- Preservar imagens e vídeo originais sem edição ou substituição não autorizada.
- **Não executar o escopo inteiro de uma só vez.**
- **Stack confirmada:** React + Vite + TypeScript + Electron. Para a futura implementação desktop, adotar isolamento do contexto (`contextIsolation`) e não habilitar Node.js no renderer (`nodeIntegration: false`); usar bridge/IPC mínima somente quando houver necessidade real.
- A escolha do armazenamento local, ORM e bibliotecas adicionais permanece pendente de necessidade concreta. Até aqui, somente as dependências da stack confirmada foram instaladas.
- Outras funcionalidades discutidas no conceito anterior *Santuário* não são automaticamente parte do novo escopo.
- **Escopo oficial de telas:** o Santuário tem exclusivamente **sete telas**: Visão Geral (Dashboard), Missões, Projetos, Agenda, Sessões, Histórico e Configurações. Não há oitava tela nem seção adicional na sidebar, no dashboard, na navegação ou nas configurações.
- **Regra de desenvolvimento:** implementar somente o que estiver expressamente definido e aprovado pelo proprietário. Os concepts são referências visuais, não autorização para criar telas, módulos, integrações ou comportamentos que apareçam só como elementos ilustrativos; não presumir o comportamento de botões nem antecipar funcionalidades futuras. Informação ausente ou ambígua não se preenche com suposições: registra-se a dúvida para decisão do proprietário.

## Desenvolvimento

Requisitos: Windows, Node.js 22.12 ou superior e npm. A internet é necessária para instalar as dependências e, na primeira execução, para o Electron baixar seu binário. Depois disso, a aplicação funciona localmente.

```powershell
npm install
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Inicia o Vite em `127.0.0.1` e abre a janela Electron. Alterações no React recarregam sozinhas; alterações em `electron/` exigem reiniciar o comando. |
| `npm run typecheck` | Valida os tipos do renderer, do processo principal e da configuração do Vite. |
| `npm run build` | Valida os tipos e gera `dist/` (renderer) e `dist-electron/` (processo principal). |
| `npm start` | Executa o build e abre o Electron carregando os arquivos locais, sem servidor. |

Ainda não há empacotamento nem instalador.

### Estrutura de pastas

```text
assets/referencias/     Imagens e vídeo originais (não editar)
electron/main.ts        Processo principal do Electron
src/                    Renderer React
src/dominio/            Regras de negócio (Blocos B e C), sem dependência de interface
src/janela/             Tela Infinita: controles e área de arraste da janela
src/interno/            Ambiente interno (Bloco A): navegação, layout, componentes e telas
assets/interno/         Recursos gráficos do ambiente interno (fundo das seis telas)
scripts/dev.mjs         Inicia o Vite e o Electron em desenvolvimento
index.html              Entrada do renderer
vite.config.ts          Build do renderer e Content-Security-Policy
tsconfig.*.json         Configurações TypeScript por ambiente
```

O renderer roda isolado (`contextIsolation`, `sandbox` e `nodeIntegration: false`). O preload expõe somente ler e gravar os dados locais, identificar a sessão do Windows e a execução atual, avisar do fechamento e controlar a própria janela (minimizar, maximizar, restaurar, fechar e tela cheia).

Além disso, o processo principal:

- serve o build por `app://santuario/`, restrito à pasta `dist/` (não use `file://`);
- só aceita `VITE_DEV_SERVER_URL` em `http://127.0.0.1` e a ignora em aplicativo empacotado;
- nega permissões, novas janelas, navegação e redirecionamentos.

Uma funcionalidade que precise de permissão (como tela cheia ou notificações) deve liberar somente essa permissão, em `electron/main.ts`.


## Ambiente interno

Depois da travessia de entrada, o Santuário abre na **Visão Geral** e permite navegar pelas sete telas (Visão Geral, Missões, Projetos, Agenda, Sessões, Histórico e Configurações) sem recarregar a página.

### O que está implementado (estrutura visual)

- **Navegação** por mouse e teclado: setas (acima/abaixo), Home e End movem o foco entre os destinos; Enter e Espaço ativam. A tela ativa é marcada (`aria-current`). A Visão Geral usa um trilho estreito só com ícones; as outras seis usam a sidebar completa com o bloco do perfil.
- **Perfil único**: Kirime, tipo Pessoal (`src/interno/perfil.ts`). O bloco do perfil é apenas informativo (não é botão, menu nem seletor); a seta ao lado é ornamental. Não há autenticação, login, contas, convites, permissões nem multiusuário, e nada é guardado em serviço remoto.
- **Fundos**: a Visão Geral usa [`ambiente-interno.png`](assets/referencias/ambiente-interno.png), o mesmo cenário revelado pela travessia, sem salto na chegada. As outras seis telas usam o fundo oficial [`assets/interno/fundo-telas-internas.webp`](assets/interno/fundo-telas-internas.webp) (1672 × 941, incorporado byte a byte, sem corte, espelhamento ou filtro) atrás da sidebar, dos cabeçalhos e dos cards.
- **Cabeçalhos**: nas seis telas internas o H1 fica centralizado no eixo de Missões (o centro do palco), entre dois ramos de louro dourados e espelhados, do componente compartilhado `CabecalhoDaPagina`. O `Louros` foi redesenhado (ramo curvo com pares de folhas) por autorização do proprietário; por ser compartilhado, o título da Visão Geral também usa o novo ramo. As descrições continuam à esquerda sob o título.
- **Componentes reutilizáveis**: painéis, botões, abas, campo de texto, seletor, cartão de indicador, barra de progresso, contêiner de lista, título de seção, marcador de estado provisório, ícones (SVG próprios) e louros.
- **Travessia 3D preservada**: a entrada termina na Visão Geral e a saída parte do mesmo cenário; `electron/`, a travessia e a segurança do Electron não foram alterados pelo Bloco A.

| Pasta | Conteúdo |
| --- | --- |
| `AmbienteInterno.tsx` | Estado de navegação e composição (sidebar + tela ativa + fundo) |
| `navegacao.ts`, `perfil.ts` | As sete telas e o perfil único (dados puros, com testes unitários) |
| `layout/` | `Palco` (escala o palco de 1672 × 941 à janela), `BarraLateral`, `TrilhoLateral`, `CabecalhoDaPagina`, `AvisosEPerfil`, `PerfilPessoal` |
| `componentes/` | Componentes visuais reutilizáveis (lista acima) |
| `telas/` | Estrutura de cada tela, nas posições dos concepts |

Os concepts incluem elementos ilustrativos que não fazem parte do escopo aprovado e não foram implementados. As telas são compostas nas coordenadas dos concepts (1672 × 941) e o palco inteiro é ampliado ou reduzido para caber na janela, sem distorção, como as imagens do portal.

### Funcionalidades (Bloco B)

Projetos, missões e etapas com pesos, prioridades, prazos, bloqueio por atraso, reabertura, exclusão, Histórico, resumo inicial e persistência local: ver [`docs/bloco-b.md`](docs/bloco-b.md), inclusive as interpretações a confirmar. Continuam sem função: Configurações, busca, filtros e o sino de notificações.

### Agenda

Semana de domingo a sábado com CLT, feriados nacionais, folgas, compromissos pessoais, prazos, metas semanais e revisão de domingo: ver [`docs/consolidacao-2026-12-25.md`](docs/consolidacao-2026-12-25.md). Navegação entre semanas, visões de lista e mês, mini-calendário e indicadores do topo continuam sem função.

### Sessões (Bloco C)

Cronômetro contínuo por sessão, vinculado a missão e etapa, com troca confirmada, cadastro rápido de missão, restauração após queda, resumo do dia e calendário de foco no Histórico: ver [`docs/bloco-c.md`](docs/bloco-c.md), inclusive as interpretações a confirmar.

### Travessias entre Casas

Cada tela é uma Casa: toda troca passa por uma travessia 3D de 5 s (salão, colunas, escadaria, templo de destino). Detalhes, limites e diferenças em relação à referência: [`docs/travessias-implementacao.md`](docs/travessias-implementacao.md).

### Tela Infinita (janela sem moldura)

A janela não tem moldura nem barra de título nativas: os controles aparecem ao levar o cursor ao canto superior direito, a faixa superior move a janela, F11 alterna a tela cheia e ESC sai dela. Arquitetura, testes e limitações em [`docs/tela-infinita-implementacao.md`](docs/tela-infinita-implementacao.md). Aprovação visual parcial; ajustes estéticos adiados.

### Pendências (não resolvidas)

- Navegação entre semanas e visões da Agenda, Configurações e os demais elementos ainda sem função; decisões listadas em [`docs/bloco-b.md`](docs/bloco-b.md) e [`docs/bloco-c.md`](docs/bloco-c.md).
- **Controle definitivo de saída**: integrar o botão na parte inferior da lateral apenas na Visão Geral e em Configurações. A saída já parte da Casa atual; hoje só um gatilho de teste a aciona.
- **Travessias entre Casas**: aprovação conceitual; a fidelidade visual aguarda avaliação definitiva.
- **Diferenças visuais em relação aos concepts**: tipografia (usam-se fontes do sistema: Palatino Linotype/Georgia e Segoe UI; os arquivos de fonte dos concepts não estão disponíveis); falta a arte da base da sidebar; o fundo da Visão Geral é 16:10 e o concept é 16:9 (o título cai sobre o frontão do templo e aparecem faixas laterais em 16:9); os contadores das abas, o ponto de notificação e os dados não existem; as larguras da sidebar e as geometrias dos cabeçalhos variam entre os concepts e foram aproximadas. Os concepts de Agenda e Projetos não têm louros; eles foram aplicados por determinação do proprietário. O ramo de louro é uma aproximação desenhada à mão em SVG, sem medição de fidelidade ao concept.
- **Contraste**: o ramo direito do louro e alguns elementos (como o botão desativado "Nova Missão") ficam sobre regiões muito luminosas do fundo oficial, com baixa visibilidade; a arte não foi alterada nem escurecida.
- **Legibilidade em resoluções menores**: o palco escala por proporção; em 1280 × 800 ele fica a ~77% e o texto pequeno dos concepts (~9 a 11 px) fica pequeno.
- **Falhas intermitentes dos testes de Electron** quando a janela fica oculta (ver "Janela ocluída" abaixo).

Capturas das sete telas em 1672 × 941 e 1280 × 800 estão no ramo de evidências `evidencias/bloco-a-base-estrutural` (pasta `docs/evidencias/bloco-a/`, somente evidência, não deve ser mesclado). `npm run capturas` as regenera em `.test-results/capturas/`.

## Testes

Dois níveis, separados de propósito:

| Comando | O que faz | Onde roda |
| --- | --- | --- |
| `npm run test:logic` | Regras de negócio (`src/dominio/`), gravação em disco, lógica pura da travessia (`src/travessia/linha-do-tempo.ts`) e da navegação e do perfil único (`src/interno/navegacao.ts`, `perfil.ts`), sem Electron | qualquer ambiente, inclusive CI |
| `npm run test:bloco-b` | Regras do Bloco B no aplicativo real: cadastro, bloqueio, reabertura, exclusão, persistência entre partidas, resumo único por sessão e instância única | Windows com sessão gráfica |
| `npm run test:bloco-c` | Sessões no aplicativo real: início vinculado, navegação, janela minimizada, troca, cadastro rápido, queda forçada, restauração, fechamento, calendário e meia-noite | Windows com sessão gráfica |
| `npm run test:agenda` | Agenda no aplicativo real, com os dias simulados dentro da página: domingo, metas, CLT, feriado, folga, compromisso, prazo e semana livre | Windows com sessão gráfica |
| `npm run test:consolidacao` | Suspensão e retomada (eventos emitidos pelo teste), minimização, saída pelo portal, contagem igual em Sessões e Histórico e exclusão de projeto | Windows com sessão gráfica |
| `npm run test:janela` | Tela Infinita (J1–J22) na janela real, com mouse e teclado do Windows. **Não use o computador durante a execução**; a suíte espera ele ficar parado para começar | Windows com sessão gráfica |
| `npm run test:travessias` | Travessias entre Casas no aplicativo real: 42 combinações, durações, repetição, teclado, sessão, janela, contingências, recursos e memória, portal. Os itens N usam o teclado do Windows | Windows com sessão gráfica |
| `npm run test:cold-start` | 10 partidas a frio independentes (Electron novo, perfil vazio, clique real, chegada ao interior, encerramento sem processos residuais). `COLD_RUNS=n` muda a quantidade | Windows com sessão gráfica |
| `npm run test:cycles` | 20 ciclos independentes de interação + entrada, em rodízio de mouse, Enter e Espaço | Windows com sessão gráfica |
| `npm run test:cleanup` | Teste negativo: falhas durante a inicialização não deixam processo Electron nem perfil temporário | Windows com sessão gráfica |
| `npm run capturas` | Capturas das sete telas para comparação visual com os concepts | Windows com sessão gráfica |
| `npm run test:regression` | Suíte funcional: clique, cliques repetidos, teclado, movimento reduzido, WebGL indisponível, navegação do ambiente interno (sete telas por mouse e teclado, usuário único, fundo oficial das seis telas, cabeçalhos com louros simétricos e no eixo), entrada → saída → nova entrada, segurança do Electron e hashes das referências e limpeza de processos | Windows com sessão gráfica |

Os testes de Electron compilam o projeto, abrem o build real em `app://santuario/` com um perfil temporário (os dados do usuário não são tocados), controlam o app pelo DevTools Protocol, **sem dependências extras**. Nenhum teste desativa CSP, sandbox, isolamento de contexto ou as restrições de navegação. Cada espera é por estado real da página, não por tempo fixo; uma falha nunca é repetida em silêncio e termina com código diferente de zero. Logs do renderer e do processo principal, o estado da página e uma captura de tela das falhas ficam em `.test-results/falhas/` (ignorado pelo Git); o resumo de cada execução, com os instantes de cada etapa, em `.test-results/*.json`.

`npm run test:regression` compila duas vezes: o build normal e, só para o teste de retorno, um build local com `VITE_TESTE_SAIDA=1`, que habilita o gatilho de teste da saída (ver `src/travessia/LEIAME.md`). Ao terminar, o build normal é restaurado, inclusive se algo lançar exceção (`try/finally`), e a suíte confere que o gatilho não ficou no build.

Durante a execução, os testes pedem ao Windows (`SetThreadExecutionState`) que tela e sistema não entrem em repouso; o pedido vale só enquanto o processo de teste existe e não altera as configurações de energia.

### Janela ocluída (causa da falha intermitente a frio)

No Windows o Chromium calcula a oclusão das janelas. Se o Electron abre atrás de outra janela, o documento passa a `hidden`, o `requestAnimationFrame` pausa e a travessia só termina quando a janela reaparece: uma entrada de ~4,8 s vira 10 s ou mais, e um teste com limite menor acusa "não chegou ao interior". Isso é comportamento esperado do navegador, não defeito da animação. Os testes passam `--disable-features=CalculateNativeWinOcclusion`, `--disable-backgrounding-occluded-windows` e `--disable-renderer-backgrounding` (flags de ambiente, não de segurança) e **falham com motivo explícito** se mesmo assim a janela ficar oculta. As flags reduzem a ocorrência, mas não a eliminam: em 1 de 60 ciclos de entrada a janela ficou oculta e sem foco aos ~3,9 s mesmo com elas (causa não determinada; compatível com minimização ou outra janela trazida à frente durante o teste). Essa execução é registrada como falha, e uma repetição posterior não a apaga. Durante o Bloco A as falhas voltaram a aparecer, sempre com a janela oculta: ciclos de entrada com 16/20, 18/20, 18/20 e 19/20 aprovados em baterias distintas e a regressão com 13/14 (T7) em duas rodadas, seguidas de 14/14. A `main` sem o código do Bloco A passou 20/20 logo depois, e o T7 isolado passou 6/6, mas isso **não prova** que o código novo seja inocente; a causa continua não resolvida. O script de capturas também falhou uma vez sem causa confirmada. `E2E_SEM_FLAGS_AMBIENTE=1` remove essas flags, para reproduzir o problema.

### CI

O workflow `.github/workflows/verificacao.yml` roda, em runner remoto, apenas `typecheck`, `build` e `test:logic`. Os testes de Electron (incluindo as capturas) não rodam no CI: dependem de uma sessão gráfica do Windows e de WebGL, que não foram verificados em runner remoto. Rode-os localmente antes de abrir PR que mexa em `electron/`, `src/App.tsx` ou `src/travessia/`.

## Estado do projeto

Estão no repositório a documentação, as referências originais, a estrutura técnica, a tela externa, a travessia 3D de entrada e a **ambiente interno** (Bloco A, sete telas navegáveis) , as **regras de projetos e missões** (Bloco B) e as **sessões de produtividade** (Bloco C). O cenário externo é exibido inteiro e centralizado, sem distorção; em janelas com proporção diferente da imagem, o espaço restante é um fundo escuro. O botão `Acessar o Santuário` acompanha o cenário, no piso abaixo da escadaria, e responde a mouse e teclado. Epics e issues GitHub organizam o trabalho futuro; não representam implementações prontas.
