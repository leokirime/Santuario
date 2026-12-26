# Santuário | Documentação mestre

Revisão de 25/12/2026 · [README técnico](../README.md) · [Issues](https://github.com/leokirime/Santuario/issues) · [Pull requests](https://github.com/leokirime/Santuario/pulls)

**Retomada após o [PR #43](https://github.com/leokirime/Santuario/pull/43).** A base integrada é `1d8ce43`. A prioridade é proteger a recuperação dos dados e conciliar os cálculos e as datas antes de avançar na Agenda. O [PR #44](https://github.com/leokirime/Santuario/pull/44) propõe as correções de recuperação e calendário. Consultar o estado do PR antes de considerar as mudanças entregues.

**Retomada posterior — Agenda.** A semana começa no domingo e termina no sábado. Domingo é o dia de analisar os resultados da semana anterior e organizar a semana que começa. A revisão automática compara as horas planejadas e realizadas. O usuário define novas metas e dias livres a cada domingo.

**Implementação em revisão.** A [consolidação de 25/12](consolidacao-2026-12-25.md) implementa na branch `feat/consolidacao-decisoes-25-12`, ainda não integrada, os itens de Projetos, Histórico, Sessões e Agenda listados abaixo como pendentes. As tabelas desta página descrevem o que está na `main`.

## Como retomar o trabalho

1. Leia a seção do módulo e as regras dos módulos dos quais ele depende. Confira as pendências antes de propor o próximo ponto.
2. Use este registro para consultar decisões de produto. Confira o código da `main` e os PRs para saber o que foi entregue. Uma issue aberta, uma imagem ou uma sugestão isolada não comprovam aprovação.
3. Quando houver divergência, identifique a decisão explícita mais recente. Se faltar contexto, pergunte apenas pelo trecho incerto. Preserve as demais decisões.
4. Ao aprovar uma mudança, atualize a regra na seção de origem, registre a data e retire a pendência correspondente. Ao integrar código, vincule o PR e atualize o estado de entrega. Preserve o histórico no Git.

## Estado de entrega

| Área | Situação na consolidação | Evidência ou limite |
| --- | --- | --- |
| Base e testes | Integrados | [#39](https://github.com/leokirime/Santuario/pull/39) incorporou [#40](https://github.com/leokirime/Santuario/pull/40) |
| Bloco A | Integrado | [#41](https://github.com/leokirime/Santuario/pull/41) · `688f22e` · estrutura visual, navegação e perfil único |
| Escopo das telas | Documentado | [#42](https://github.com/leokirime/Santuario/pull/42) · `b0e5678` · sete telas |
| [Bloco B](bloco-b.md) | Integrado no #43 | Projetos, missões, etapas, prioridades e backlog. Cadastro inicial pendente. Pesos personalizados confirmados |
| [Bloco C](bloco-c.md) | Integrado no #43 | Sessões, trechos, recuperação e calendário do Histórico. Unificar a contagem das duas telas conforme a regra aprovada |
| [Tela Infinita](TELA-INFINITA.md) | Integrada no #43 | [Testes de janela](tela-infinita-implementacao.md). Aprovação visual parcial |
| Agenda, Configurações e isolamento | Parciais | Agenda já mostra prazos. Configurações ainda é estrutura visual. Silenciamento externo pendente |
| Portal externo | Motor e saída da Casa atual integrados | A saída continua acessível por teste até o controle lateral definitivo |
| [Travessias entre Casas](travessias-implementacao.md) | Integradas no #43 | 42 pares testados segundo o relatório local. Refinamento visual adiado |

## Escopo e Bloco A

Aplicativo desktop local para Windows, de uso individual, em React, Vite, TypeScript e Electron. O perfil Kirime/Pessoal é informativo. Preservar o funcionamento local, a segurança do Electron e as referências visuais originais.

| Tela | Responsabilidade aprovada |
| --- | --- |
| Visão Geral | Destacar trabalho pendente e mostrar o foco atual |
| Missões | Organizar missões e acompanhar as etapas |
| Projetos | Agrupar missões e controlar prazos e atrasos |
| Agenda | Mostrar a semana, os compromissos e os prazos |
| Sessões | Conduzir o foco e acompanhar o tempo de trabalho |
| Histórico | Consultar resultados, conclusões, sessões e registros de cancelamento |
| Configurações | Reunir preferências e exibir o perfil único |

A entrada por “Acessar o Santuário” leva à Visão Geral após a travessia 3D. O salão usa `ambiente-interno.png`. As outras seis telas usam o fundo oficial `fundo-telas-internas.webp` e o H1 centralizado entre louros espelhados. A navegação funciona por mouse e teclado. Os dados provisórios da estrutura visual não representam atividade real.

## Travessias cinematográficas

**Decisão de Kirime em 24/12/2026.** Cada tela interna representa uma Casa. A passagem de um ambiente a outro faz parte da experiência. Preservar o ritmo cinematográfico mesmo em navegação frequente e durante sessões de foco.

| Percurso | Comportamento aprovado |
| --- | --- |
| Exterior → Visão Geral | “Acessar o Santuário” inicia a subida da escadaria e a passagem pelo portal. Preservar o motor 3D existente e seus 4,5 s |
| Casa → outra Casa | Executar a travessia em toda mudança efetiva entre as sete telas, por mouse, teclado ou atalho interno. Usar os 5 s de `santuario-transicao-3d.mp4` como referência |
| Casa atual → exterior | Sair diretamente da tela atual, sem corte prévio para a Visão Geral. Reaproveitar a travessia inversa do portal com os 4,5 s atuais |

A câmera em primeira pessoa deixa a Casa de origem, sobe a escadaria, atravessa as colunas e entra na Casa de destino. Revelar a interface gradualmente na chegada. Reutilizar a base arquitetônica com variações discretas de símbolos e iluminação. Preservar os fundos e layouts aprovados. A inscrição “Relatórios” do vídeo é ilustrativa. O vídeo é referência visual, sem inclusão do arquivo neste commit.

- Selecionar a tela já ativa, mover o foco do teclado ou abrir um diálogo na mesma Casa não constitui troca de ambiente. Evitar travessias simultâneas ou encadeadas por cliques repetidos.
- Durante a travessia interna, manter a sessão, o relógio e a atividade em curso. A navegação por si só não muda a missão. Não encurtar ou suprimir a animação por conveniência.
- Preservar movimento reduzido e recuperação em caso de falha do WebGL. Ocultar os controles da [Tela Infinita](TELA-INFINITA.md) durante o percurso, mantendo o fechamento seguro.
- Fechar a janela e voltar pelo portal são ações distintas. Ambas salvam e encerram a sessão ativa. Voltar pelo portal mantém o aplicativo aberto. A posição aprovada do controle de saída é a lateral. A arte e a adaptação ao trilho da Visão Geral dependem do concept de Kirime.

Validar os 42 pares direcionais entre Casas, a entrada, a saída de cada Casa e a reentrada. Conferir continuidade visual, foco, ausência de telas vazias e limpeza de canvas e recursos. A aprovação de produto antecede os testes da implementação. Consultar o [motor do portal](../src/travessia/LEIAME.md).

## Bloco B — Projetos, missões e etapas

### Vínculos e progresso aprovados

- Toda missão pertence a um projeto existente. Cada etapa pertence à sua missão. O cadastro rápido respeita o mesmo vínculo. **Decisão do questionário** — exigir a primeira missão no cadastro de um projeto. O código integrado ainda permite projeto vazio. Para conjuntos vazios, mostrar “Sem missões” ou “Sem etapas”, sem conclusão automática. Excluir uma missão exige justificativa. Enquanto o projeto existir, impedir a exclusão da última missão, mesmo com justificativa.
- O usuário atualiza o estado das etapas. A sequência é **Não iniciada → Em planejamento → Em desenvolvimento → Review → Implementação → Concluída**. Review concentra a revisão e os ajustes de QA.
- A passagem para planejamento marca o início. Pular estados exige justificativa. Uma regressão motivada por Review recalcula o progresso e gera uma observação automática. O comentário adicional é opcional.
- A prioridade vai de **0** (mais alta) a **5** (mais baixa) e ordena o trabalho. Documentação tem prioridade 0. Em empate, Kirime ajusta a ordem manualmente.
- Cada etapa recebe um peso personalizado. Os pesos de uma missão somam 100%, como no código do PR #43. A contribuição de cada etapa é seu peso multiplicado pela fração de progresso do estado. A progressão por estado segue 0%, 20%, 40%, 60%, 80% e 100%, na ordem acima.
- No projeto, calcular a média dos progressos das missões com peso igual a 6 menos a prioridade. As prioridades de 0 a 5 valem, respectivamente, 6, 5, 4, 3, 2 e 1. Exemplo com 80% em P0 e 20% em P5 resulta em 71,43% antes do arredondamento de exibição. Tempo de foco não altera o progresso.

### Conclusão, reabertura e exclusão

- Com todas as pendências concluídas, o projeto é concluído automaticamente e sai da lista ativa. A Visão Geral mostra apenas pendências. Totais de conclusões ficam no Histórico.
- Mostrar percentual apenas em itens pendentes ou ainda não iniciados. Para um item finalizado, mostrar “Concluído”.
- Consultar e reabrir missões concluídas pelo Histórico. A reabertura exige justificativa. Reabrir um projeto concluído antes de cadastrar nova missão nele.
- Cancelar ou excluir um projeto exige justificativa. A exclusão abrange as missões vinculadas. Manter um registro separado de cancelamentos e exclusões dentro do Histórico, sem contar os itens excluídos como concluídos.
- **Tempo de foco após exclusão (25/12/2026).** Ao excluir um projeto, preservar no Histórico as sessões e os trechos das missões vinculadas. As horas dedicadas continuam nos totais de foco dos dias em que foram registradas.

### Prazos e backlog

- Projetos e missões têm prazos obrigatórios. No cadastro e nas alterações de prazo, a missão deve vencer até a data de entrega do projeto, inclusive. Alterar a data exige justificativa. A prorrogação por si só não libera um bloqueio ativo.
- O bloqueio por atraso se aplica a projetos. Há um dia de tolerância de backlog. Durante o bloqueio, novos projetos podem ser cadastrados e planejados. O desenvolvimento deles aguarda a resolução da pendência. As demais áreas seguem disponíveis.
- **Atraso durante o foco (25/12/2026).** Se o bloqueio começar durante uma sessão, manter a atividade e o cronômetro até o encerramento normal, sem interrupção ou troca automática. Se o atraso persistir, o projeto em atraso passa obrigatoriamente à frente das atividades sem atraso na próxima sessão. Kirime continua escolhendo a missão dentro do projeto prioritário e iniciando o foco manualmente.
- Resolver primeiro o projeto com vencimento mais antigo. Se dois projetos venceram na mesma data, Kirime escolhe a ordem.
- A Agenda consulta esses prazos e estados. A regra de bloqueio fica em Projetos. Evitar um segundo cálculo na Agenda.
- **Início definido** — prazo em 22/12, bloqueio parcial a partir de 23/12 às 00h locais. O dia de backlog já tem bloqueio. Dia 24 é o limite previsto para resolução. O código usa “atraso crítico” a partir do dia 25, classificação a confirmar. O bloqueio persiste até a resolução. Missão atrasada isoladamente não bloqueia.

## Bloco C — Sessões e Histórico

### Foco contínuo

1. Kirime escolhe a missão, a etapa e a duração a cada sessão. O foco começa por ação manual. Toda sessão tem vínculo com uma missão.
2. O relógio central continua contando após atingir a meta. Navegar, estudar, planejar na Agenda, minimizar ou deixar a janela em segundo plano mantém a contagem. Não há pausa manual durante o foco. Descontar o intervalo de suspensão ou hibernação do computador e retomar automaticamente a mesma sessão ao voltar.
3. Para mudar de atividade, escolher a nova missão ou etapa e confirmar. Até a confirmação, o tempo pertence à atividade anterior. Na troca, encerrar o trecho anterior e iniciar o seguinte sem zerar o relógio. O cadastro rápido durante o foco também preserva a contagem.
4. Sair pelo portal ou fechar a janela encerra a contagem e salva o tempo realizado, mesmo abaixo da meta. Ao retomar o mesmo registro depois de um fechamento normal, iniciar o relógio do zero e preservar os trechos anteriores.
5. Após queda de energia ou falha inesperada, oferecer “Restaurar” com os dados salvos automaticamente. Não contabilizar o intervalo em que o aplicativo ficou desligado nem marcar conclusão indevida.

### Leitura dos resultados

Exibir a missão e a etapa atuais junto ao relógio. Consolidar o tempo por dia e missão. Para o mesmo período, Sessões e Histórico devem contar todas as sessões, inclusive as interrompidas e a que estiver em andamento. Contar cada sessão uma vez, independentemente do número de trechos. No calendário mensal do Histórico, mostrar o total diário. Ao abrir um dia, permitir consultar as missões, a quantidade de sessões e os trechos em ordem cronológica. Preservar a distinção entre tempo planejado e realizado, inclusive quando a meta for ultrapassada.

**Exemplo de conferência.** Em uma sessão de 60 minutos, Kirime trabalha 20 minutos em um contrato, 15 em um concept e mais 25 no contrato. O relógio marca 60 minutos. O Histórico registra 45 minutos de contrato e 15 de concept em três trechos. Nenhuma missão muda de estado por causa do tempo.

### Isolamento do foco

Durante o foco, suprimir avisos automáticos, sons, banners e pop-ups do Santuário, inclusive de Agenda e prazos. Manter as informações disponíveis para consulta voluntária. Confirmações solicitadas pelo próprio usuário continuam disponíveis.

O objetivo aprovado inclui silenciar distrações externas, como mensagens do WhatsApp Web, mantendo o acesso aos aplicativos e sites. Ao encerrar, restaurar o estado anterior. A viabilidade, as permissões e a recuperação após falha precisam ser validadas no Windows e no navegador. Nenhum mecanismo específico foi escolhido.

## Agenda — decisões aprovadas

| Assunto | Comportamento |
| --- | --- |
| Abertura | Visualização semanal de **domingo a sábado** |
| Domingo | Analisar a semana encerrada no sábado e planejar a semana que começa |
| Trabalho fixo | Bloco CLT de segunda a sexta, das 07h00 às 16h30 |
| Feriados | Apenas os nacionais do Brasil liberam o horário da CLT |
| Exceções | Folgas e férias manuais. Ponto facultativo não libera o dia automaticamente. Preservar compromissos pessoais |
| Pessoal | Cadastrar individualmente a cada semana, sem recorrência automática. Basta nome e data, como “Academia” na quinta-feira. Sem horário obrigatório, projeto, missão, cobrança de execução ou crédito de produtividade |
| Prazos | Exibir automaticamente os vencimentos de projetos e missões com marcadores discretos, sem pop-up. Não reservar horário nem iniciar foco |
| Tempo realizado | Usar os registros de Sessões. Um compromisso planejado não gera tempo realizado |

### Revisão e planejamento de domingo

As metas semanais ajudam o usuário a decidir por onde começar e a reduzir a procrastinação. Elas servem de referência para a semana.

1. **Revisar a semana encerrada.** Ao abrir a Agenda no domingo, mostrar automaticamente na própria tela, sem pop-up, um resumo que compara as metas da semana anterior com o tempo efetivo registrado em Sessões.
2. **Planejar a nova semana.** No domingo, definir metas de horas diretamente por projeto, sem categorias adicionais. As metas confirmadas permanecem fixas durante a semana. Os trechos das sessões alimentam o tempo do projeto correspondente. Por exemplo, reservar 8 h para desenvolvimento e 10 h para estudos e deixar a sexta livre.
3. **Semana sem metas no domingo.** A Agenda continua editável durante a semana. É possível marcar “Semana livre” e incluir compromissos imprevistos.
4. **Preservar o resultado.** Se a meta de estudos era de 10 horas e o usuário estudou 7, o resumo mostra **10 h planejadas e 7 h realizadas**. A diferença não gera cobrança, penalidade, bloqueio ou entrada no backlog. Nenhuma hora é transferida automaticamente para a semana seguinte.

## Integrações e dependências

- **Tela Infinita → Electron, interface e Sessões.** A janela sem moldura usa controles sobrepostos, arraste invisível e atalhos F11, ESC e Alt+F4. Durante travessias, ocultar a camada e manter o fechamento seguro. O X fecha a janela pelo fluxo normal de salvamento. A saída pelo portal permanece uma ação distinta. Ver [arquitetura e aceite](TELA-INFINITA.md).
- **Agenda → Projetos e Missões.** Consultar prazos e atrasos na origem. O silêncio durante o foco vale mesmo para uma pendência bloqueante.
- **Sessões → Missões → Projetos.** Validar os vínculos antes de iniciar ou trocar o foco. O relógio mede tempo. Os estados das etapas medem avanço.
- **Histórico → Sessões e conclusões.** Separar o tempo realizado, as entregas concluídas e os cancelamentos. A revisão dominical consulta os resultados da semana anterior.
- **Windows → Santuário.** A abertura automática da interface principal e um resumo inicial de prazos com antecedência de cinco dias foram aprovados. Validar o momento disponível na inicialização do Windows. Preservar o silêncio de uma sessão ativa.
- **Persistência local.** O #43 usa JSON com reserva e batimento para recuperação. A escolha para evolução é SQLite após validação técnica. Antes de migrar, verificar compatibilidade, preservação dos registros e restauração.

## Pendências que não devem virar requisitos por inferência

| Categoria | O que falta |
| --- | --- |
| Agenda | Implementar semana de domingo a sábado, CLT, exceções, compromissos, revisão e metas. Incluir “Semana livre”, compromissos imprevistos e somente feriados nacionais |
| Histórico e Sessões | Corrigir data local. Incluir a sessão ativa também na contagem do Histórico. Implementar o desconto da suspensão e da hibernação e o encerramento pelo portal. Validar a prioridade obrigatória na sessão seguinte. |
| Progresso | Rever nomes dos painéis e filtros ainda provisórios |
| Projetos | Integrar primeira missão ao cadastro. Impedir a exclusão da última missão e validar os prazos vinculados. Decidir início de foco em missão sem etapas, reabertura do projeto e classificação após o limite |
| Foco | Meta discreta junto ao relógio central, sem interrupção. Validar silêncio no Windows e navegador. Se o silêncio externo falhar, o foco continua. Confirmar tolerância de recuperação e remoção de Tipo de Foco |
| Interface | Aguardar arte do controle lateral. Rever tipografia, base da sidebar, proporção do salão, contraste, sobreposição de controles e legibilidade nas telas menores. Manter a identidade dos concepts |
| Testes | Preservar evidências de falhas intermitentes com janela oculta. A assinatura observada não prova a causa de todas as ocorrências |

### Validações técnicas e visuais em aberto

- **Dados** — validar a proteção proposta no PR #44 contra a substituição de dados desconhecidos pela reserva, ampliar validação de leitura e avaliar crescimento do histórico. A auditoria anterior ao merge não descreve mais o estado das branches.
- **Casas** — o cenário 3D termina no fundo da tela. A proposta de manter o cenário estabilizado não foi executada. Revisar luz do teto, materiais, texturas, continuidade, emblemas e esmaecimento da saída. Medir primeira travessia, engasgos e memória em uso prolongado.
- **Windows** — validar escalas nativas, monitores, encaixe de janelas, barra de tarefas, abertura automática e recuperação após suspensão. Instalador em [#24](https://github.com/leokirime/Santuario/issues/24). Rever o escopo do [atalho #36](https://github.com/leokirime/Santuario/issues/36) antes de implementar.
- **Qualidade** — verificar a cobertura gráfica no Windows, avaliar testes Electron no CI e lint. Alinhar critérios das issues antigas ao que foi aprovado. A integração do #43 não encerrou as issues nem aprovou os detalhes visuais.

## Decisões descartadas ou substituídas

- A navegação tem exatamente sete telas. Elementos ilustrativos dos concepts, inclusive “Relatórios”, não autorizam uma oitava tela. A referência a relatórios de teste continua válida.
- Não incluir login, troca de usuário, sessão livre ou criação automática de missão sem projeto.
- A semana iniciada na segunda-feira foi descartada. O domingo abre a semana.
- A ordem manual em empate substitui a preferência automática por etapas em desenvolvimento.
- A [issue #19](https://github.com/leokirime/Santuario/issues/19) ainda menciona pausa e retomada. Prevalece a decisão posterior de foco contínuo. Diferenciar fechamento normal de recuperação após falha.

## Referências de acompanhamento

[Escopo interno #9](https://github.com/leokirime/Santuario/issues/9) · [Tarefas #20](https://github.com/leokirime/Santuario/issues/20) · [Progresso #21](https://github.com/leokirime/Santuario/issues/21) · [Persistência #22](https://github.com/leokirime/Santuario/issues/22) · [Recuperação #23](https://github.com/leokirime/Santuario/issues/23)

Esta consolidação registra as decisões comunicadas por Kirime até 25/12/2026. As referências técnicas permitem verificar entregas e divergências sem reabrir decisões já tomadas.
