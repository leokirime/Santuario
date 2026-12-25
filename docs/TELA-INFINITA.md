# Tela Infinita — janela imersiva do Santuário

Decisão aprovada em 24/12/2026 · [Documentação mestre](DOCUMENTACAO-MESTRE.md) · Implementação e validação pendentes

## Posição no planejamento

Executar agora como ajuste transversal da janela do Bloco A, sobre a versão local que contém B e C, antes da implementação funcional da Agenda. Preservar as mudanças locais ainda sem commit. A main consultada possui a base visual e não contém o trabalho local relatado de sessões. A regressão intermitente de janela oculta continua sendo uma pendência antes da próxima entrega funcional.

1. Identificar o estado local de B/C, registrar a linha de base e isolar os testes de dados pessoais.
2. Implementar a janela, a comunicação e os controles globais. Integrar com os estados existentes de travessia e fechamento.
3. Validar o aplicativo de produção no Windows, registrar evidências e atualizar a documentação local. Distinguir implementação local, testes realizados e integração na main.

## Comportamento aprovado

A janela inicia em modo janela, sem moldura, título, ícone ou controles nativos no topo. Preservar o nome Santuário e o ícone do aplicativo no Windows. Manter redimensionamento pelas bordas e cantos, arraste por região superior invisível e acesso à barra de tarefas em modo janela, inclusive maximizado.

Usar toda a área interna disponível. Preservar proporções, enquadramento e escala dos cenários. Remover o espaço da barra nativa sem cortar ou distorcer a arte para eliminar margens decorrentes da proporção da imagem.

Os controles de minimizar, maximizar ou restaurar e fechar aparecem suavemente ao aproximar o cursor do canto superior direito. Permanecem visíveis durante interação ou foco de teclado e desaparecem ao sair. Usar azul-escuro quase preto, transparência discreta e ícones mínimos, sem verde ou faixa permanente. A camada não deve deslocar o palco nem interceptar cliques quando oculta. Preservar navegação por teclado, nomes acessíveis e preferência de movimento reduzido.

Aplicar uma única camada no portal e no ambiente interno, inclusive Visão Geral, Missões, Projetos, Agenda, Sessões, Histórico e Configurações. A regra alcança telas futuras aprovadas. A menção a Relatórios no pedido de janela não amplia a navegação. Durante a entrada e a saída pelo portal e em toda [travessia entre Casas](DOCUMENTACAO-MESTRE.md#travessias-cinematográficas), ocultar os controles e desativar a zona de revelação. Preservar Alt+F4 e a saída segura da tela cheia. Restaurar a revelação após a chegada ou recuperação de falha.

F11 alterna tela cheia. ESC sai da tela cheia e conserva sua função normal fora dela. Distinguir maximização de tela cheia. Preservar atalhos nativos compatíveis. Fechar pelo X segue o fluxo normal de fechamento da janela, inclusive salvamento da sessão. O controle de saída pelo portal é independente.

## Contrato técnico

- No processo principal, configurar BrowserWindow com `frame: false` e redimensionamento. Evitar menu nativo que reapareça com Alt ou camada nativa duplicada. Não usar quiosque, janela sempre no topo ou tela cheia forçada.
- Preservar `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, CSP, protocolo local e restrições de navegação. Estender o preload local de B/C com contextBridge. Expor somente ações específicas e leitura/assinatura do estado da janela. Validar remetente, frame principal, origem permitida e janela de destino em cada IPC. Não expor IPC genérico.
- Usar o processo principal como fonte do estado. Consultar ao montar e sincronizar eventos nativos de maximização, restauração e tela cheia, inclusive alterações originadas no Windows. Remover assinaturas no descarte e evitar alternância dupla por repetição de tecla. Atalhos limitados à janela ativa.
- Usar `app-region: drag` apenas em área livre. Excluir controles, região de revelação, campos, links e demais alvos interativos com `app-region: no-drag`. Manter a camada fora do palco escalado e das rotas. Preservar diálogos, canvas, relógio e estado das sessões durante mudanças de janela.
- Usar o fechamento normal com `win.close()`. Não forçar destruição ou ignorar o salvamento existente. Não alterar regras de domínio, persistência ou recursos visuais. Reaproveitar a stack e as dependências atuais.

## Aceite e evidências exigidas

| Verificação | Resultado esperado |
| --- | --- |
| Inicialização e layout | Build de produção sem moldura nem barra nativa. Palco intacto com controles ocultos e visíveis |
| Mouse e teclado | Revelação, ocultação, foco e cliques sem conflito nas sete telas e no portal. Arraste e redimensionamento funcionam |
| Estados da janela | Minimizar, maximizar, restaurar, F11 e ESC funcionam. Ícone acompanha o estado real. Barra de tarefas acessível fora da tela cheia |
| Fechamento | X e Alt+F4 encerram normalmente, inclusive com sessão ativa. Dados salvos uma única vez e sem restauração indevida |
| Cinemáticas | Controles invisíveis nos dois sentidos do portal e em todas as trocas internas. Fechamento seguro e ciclo completo de saída e nova entrada (T7) |
| Sessões | Relógio contínuo ao minimizar, restaurar, redimensionar e trocar de modo. Sem duplicação de trechos ou perda de estado |
| Windows | Conferir 1280 × 800, 1672 × 941 e 1920 × 1080, escalas de 100%, 125% e 150% conforme disponibilidade. Identificar testes simulados e lacunas |
| Regressão | Tipos, build, lógica, B, C, regressão completa, partida a frio, ciclos e limpeza. Guardar tentativas e falhas com visibilidade e foco |

Apresentar capturas do Windows que incluam os limites reais da janela, comparação antes/depois e registro das interações. Captura apenas do renderer não verifica a moldura nativa. Usar perfis descartáveis. Não expor dados pessoais. Registrar o que não foi possível testar. Uma aprovação isolada não substitui uma rodada completa.

## Referências oficiais do Electron

[Estilos de janela](https://www.electronjs.org/docs/latest/tutorial/custom-window-styles) · [Barra de título](https://www.electronjs.org/docs/latest/tutorial/custom-title-bar) · [Interações](https://www.electronjs.org/docs/latest/tutorial/custom-window-interactions) · [BrowserWindow](https://www.electronjs.org/docs/latest/api/browser-window) · [Segurança](https://www.electronjs.org/docs/latest/tutorial/security)
