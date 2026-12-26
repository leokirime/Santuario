# Santuário | Documentação mestre

Revisão de 26/12/2026 · [README técnico](../README.md) · [Issues](https://github.com/leokirime/Santuario/issues) · [Pull requests](https://github.com/leokirime/Santuario/pulls)

**Consolidação de 26/12/2026.** O [PR #43](https://github.com/leokirime/Santuario/pull/43) integrou os Blocos B e C, a Tela Infinita e as travessias. O [PR #44](https://github.com/leokirime/Santuario/pull/44) estava aberto nesta revisão e propõe correções de recuperação e calendário. As decisões abaixo orientam a implementação. Trabalho local ainda sem integração deve ser conferido antes de repetir alterações.

**Decisões desta revisão.** Fundação de projetos de desenvolvimento, foco em missões sem etapas, estudos, relógio de chamas, saída, backlog e recuperação após falha. Estas regras substituem orientações anteriores conflitantes. Os critérios de teste estão nos [Blocos B](bloco-b.md) e [C](bloco-c.md).

**Implementação em revisão.** A [consolidação de 25/12](consolidacao-2026-12-25.md) cobre a primeira missão no cadastro, a proteção da última missão, a validação dos prazos, a contagem igual em Sessões e Histórico, o desconto da suspensão e da hibernação, o encerramento pelo portal e a Agenda sem a meta de estudos. Fundação, estudos, foco em missão sem etapas, relógio de chamas, botão de saída e o backlog de um dia não estão implementados. As tabelas abaixo não foram atualizadas por essa rodada; o confronto item a item está em [divergências de 26/12](divergencias-2026-12-26.md).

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
| Visão Geral ou Configurações → exterior | Sair diretamente da tela atual, sem corte para outra Casa. Preservar os 4,5 s da travessia inversa |

A câmera em primeira pessoa deixa a Casa de origem, sobe a escadaria, atravessa as colunas e entra na Casa de destino. Revelar a interface gradualmente na chegada. Reutilizar a base arquitetônica com variações discretas de símbolos e iluminação. Preservar os fundos e layouts aprovados. A inscrição “Relatórios” do vídeo é ilustrativa. O vídeo é referência visual, sem inclusão do arquivo neste commit.

- Selecionar a tela já ativa, mover o foco do teclado ou abrir um diálogo na mesma Casa não constitui troca de ambiente. Evitar travessias simultâneas ou encadeadas por cliques repetidos.
- Durante a travessia interna, manter a sessão, o relógio e a atividade em curso. A navegação por si só não muda a missão. Não encurtar ou suprimir a animação por conveniência.
- Preservar movimento reduzido e recuperação em caso de falha do WebGL. Ocultar os controles da [Tela Infinita](TELA-INFINITA.md) durante o percurso, mantendo o fechamento seguro.
- **Sair do Santuário.** Usar a arte aprovada do templo com portal azul e seta dourada, preservando as proporções. Posicionar o botão na parte inferior do trilho da Visão Geral e da barra lateral de Configurações. Somente essas duas telas oferecem a ação. Em Missões, Projetos, Agenda, Sessões e Histórico, o botão fica ausente, inclusive da navegação por teclado.
- Ao sair pelo portal, salvar e encerrar a sessão ativa uma única vez e voltar ao exterior com o aplicativo aberto. O X e Alt+F4 continuam fechando o aplicativo pelo fluxo normal de salvamento.

Validar os 42 pares direcionais entre Casas, a entrada, a saída pela Visão Geral e por Configurações, a ausência do botão nas demais telas e a reentrada. Conferir continuidade visual, foco, ausência de telas vazias e limpeza de canvas e recursos. A aprovação de produto antecede os testes da implementação. Consultar o [motor do portal](../src/travessia/LEIAME.md).

## Bloco B — Projetos, missões e etapas

### Vínculos e progresso aprovados

- Toda missão pertence a um projeto existente. Cada etapa pertence à sua missão. O cadastro rápido respeita o mesmo vínculo. **Decisão do questionário** — exigir a primeira missão no cadastro de um projeto. O código integrado ainda permite projeto vazio. Para conjuntos vazios, mostrar “Sem missões” ou “Sem etapas”, sem conclusão automática. Excluir uma missão exige justificativa. Enquanto o projeto existir, impedir a exclusão da última missão, mesmo com justificativa.
- Uma missão sem etapas aceita foco desde o início e também na troca de atividade. O tempo fica registrado na missão. Seu progresso permanece em 0% até haver avanço nas etapas. Não criar uma etapa fictícia.
- O usuário atualiza o estado das etapas. A sequência é **Não iniciada → Em planejamento → Em desenvolvimento → Review → Implementação → Concluída**. Review concentra a revisão e os ajustes de QA.
- A passagem para planejamento marca o início. Pular estados exige justificativa. Uma regressão motivada por Review recalcula o progresso e gera uma observação automática. O comentário adicional é opcional.
- A prioridade vai de **0** (mais alta) a **5** (mais baixa) e ordena o trabalho. Documentação tem prioridade 0. Em empate, Kirime ajusta a ordem manualmente.
- Cada etapa recebe um peso personalizado. Os pesos de uma missão somam 100%, como no código do PR #43. A contribuição de cada etapa é seu peso multiplicado pela fração de progresso do estado. A progressão por estado segue 0%, 20%, 40%, 60%, 80% e 100%, na ordem acima.
- A média das missões usa peso igual a 6 menos a prioridade. As prioridades de 0 a 5 valem, respectivamente, 6, 5, 4, 3, 2 e 1. Com 80% em P0 e 20% em P5, a média é 71,43% antes do arredondamento. Tempo de foco não altera o progresso.

### Fundação de projetos de desenvolvimento

O projeto começa em 0%. A Fundação vale 5 pontos percentuais do projeto, concedidos uma única vez após criar o repositório Git e elaborar a Documentação Mestre. Cumprir apenas um requisito não concede pontos. O foco dedicado à Fundação pode ser registrado e sua conclusão fica no Histórico.

Os outros 95 pontos vêm da média ponderada das missões. Com a Fundação completa e média de 60% nas missões, o projeto atinge 5 + 0,95 × 60 = 62%. Os pesos das etapas dentro de cada missão continuam somando 100%. A Fundação não se repete por missão. Estudos dispensam Fundação, repositório e documentação.

### Conclusão, reabertura e exclusão

- Com todas as pendências concluídas, o projeto é concluído automaticamente e sai da lista ativa. A Visão Geral mostra apenas pendências. Totais de conclusões ficam no Histórico.
- Mostrar percentual apenas em itens pendentes ou ainda não iniciados. Para um item finalizado, mostrar “Concluído”.
- Consultar e reabrir missões concluídas pelo Histórico. A reabertura exige justificativa. Reabrir um projeto concluído antes de cadastrar nova missão nele.
- Cancelar ou excluir um projeto exige justificativa. A exclusão abrange as missões vinculadas. Manter um registro separado de cancelamentos e exclusões dentro do Histórico, sem contar os itens excluídos como concluídos.
- **Tempo de foco após exclusão (25/12/2026).** Ao excluir um projeto, preservar no Histórico as sessões e os trechos das missões vinculadas. As horas dedicadas continuam nos totais de foco dos dias em que foram registradas.

### Prazos e backlog

- Projetos e missões têm prazos obrigatórios. No cadastro e nas alterações de prazo, a missão deve vencer até a data de entrega do projeto, inclusive. Alterar a data exige justificativa. A prorrogação por si só não libera um bloqueio ativo.
- O atraso de projeto gera bloqueio parcial à meia-noite local seguinte ao vencimento. O primeiro dia após o prazo é o único dia de backlog e já tem bloqueio. É permitido cadastrar e planejar novos projetos. O desenvolvimento deles aguarda a resolução. As demais áreas seguem disponíveis. Missão vencida isoladamente não bloqueia.
- Se surgir um bloqueio durante o foco, manter a atividade e o relógio sem interrupção. Enquanto o bloqueio persistir, a próxima troca manual de atividade e o início de uma nova sessão só permitem uma missão do projeto prioritário. Kirime escolhe a missão. O sistema não inicia nem troca a atividade automaticamente.
- Resolver primeiro o projeto com vencimento mais antigo. Se dois projetos venceram na mesma data, Kirime escolhe a ordem.
- A Agenda consulta esses prazos e estados. A regra de bloqueio fica em Projetos. Evitar um segundo cálculo na Agenda.
- **Exemplo.** Prazo em 22/12. O bloqueio começa em 23/12 às 00h. Se a pendência continuar no dia 24 ou depois, manter o mesmo bloqueio até a resolução. Não conceder mais dias, criar novos níveis de atraso ou aplicar penalidades.

## Bloco C — Sessões e Histórico

### Foco contínuo

1. Kirime inicia o foco manualmente, escolhendo a duração e a atividade. Para trabalho, selecionar a missão do projeto e uma etapa quando houver. Para estudos, selecionar um assunto. Não há sessão livre sem atividade.
2. O relógio central continua contando após atingir a meta. Navegar, estudar, planejar na Agenda, minimizar ou deixar a janela em segundo plano mantém a contagem. Não há pausa manual durante o foco. Descontar o intervalo de suspensão ou hibernação do computador e retomar automaticamente a mesma sessão ao voltar.
3. Confirmar a troca de missão, etapa ou assunto, inclusive entre estudos e trabalho. Até a confirmação, o tempo pertence à atividade anterior. Abrir o próximo trecho no mesmo instante em que o anterior termina, sem zerar o relógio, duplicar tempo ou criar nova sessão. O cadastro rápido preserva a contagem. Respeitar o bloqueio de Projetos nas trocas.
4. Sair pelo portal ou fechar a janela encerra a contagem e salva o tempo realizado, mesmo abaixo da meta. Ao retomar o mesmo registro depois de um fechamento normal, iniciar o relógio do zero e preservar os trechos anteriores.
5. Após queda de energia ou falha inesperada, oferecer **Restaurar sessão**. Recuperar a mesma sessão com a atividade, a meta, o tempo e os trechos salvos automaticamente. Descontar o período desligado. Permitir restaurar a atividade original mesmo se surgiu um atraso. Aplicar a prioridade obrigatória na próxima troca ou nova sessão. Não duplicar registros nem concluir atividade por causa da falha.

### Estudos em Sessões e Histórico

- Informar assunto e duração planejada. Subtítulo e resumo são opcionais. Exemplo de assunto, subtítulo e duração — Cibersegurança, Fundamentos, 30 minutos.
- Selecionar assuntos e subtítulos anteriores ou cadastrar novos ao iniciar o estudo. Salvar os novos para reutilização. A referência a “biblioteca” significa apenas reaproveitar os registros existentes. Não criar tela, módulo ou menu adicional.
- Permitir escrever ou editar o resumo durante o estudo, ao encerrar e depois pelo detalhe no Histórico. Salvar automaticamente durante a escrita.
- Acompanhar horas de estudo sem exigir projeto, missão, etapa ou progresso percentual. Somar somente os trechos de estudo na meta semanal única, com detalhamento por assunto no Histórico.

### Relógio zodiacal

Preservar o mostrador central grego com doze símbolos e doze chamas azuis. Cada chama representa uma hora. Manter a estrutura fixa e animar apenas as chamas. A meta aparece discretamente junto ao relógio.

| Momento | Chamas acesas |
| --- | --- |
| Restam 3 h | Três inteiras |
| Restam 1 h 30 | Uma inteira e outra pela metade |
| Meta atingida | Todas apagadas |
| Excedente de 30 min | Meia chama |
| Excedente de 1 h 30 | Uma inteira e outra pela metade |

O fogo diminui continuamente até a meta e reacende automaticamente à medida que o excedente aumenta. O relógio segue sem interrupção, aviso ou ação manual. A referência define a aparência do relógio. Outros elementos ilustrados no painel não alteram o escopo.

### Leitura dos resultados

Exibir a atividade atual e, quando houver, a etapa ou o subtítulo junto ao relógio. Consolidar o tempo por dia, missão ou assunto. Para o mesmo período, Sessões e Histórico devem contar todas as sessões, inclusive as interrompidas e a que estiver em andamento. Contar cada sessão uma vez, independentemente do número de trechos. No calendário mensal do Histórico, mostrar o total diário. Ao abrir um dia, permitir consultar as missões, os estudos, a quantidade de sessões e os trechos em ordem cronológica. Preservar a distinção entre tempo planejado e realizado, inclusive quando a meta for ultrapassada.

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
2. **Planejar a nova semana.** No domingo, definir metas de horas por projeto e uma única meta geral para estudos, sem divisão por assunto. As metas confirmadas permanecem fixas durante a semana. Atribuir cada trecho à meta correspondente. Por exemplo, reservar 8 h para desenvolvimento e 10 h para estudos e deixar a sexta livre.
3. **Semana sem metas no domingo.** A Agenda continua editável durante a semana. É possível marcar “Semana livre” e incluir compromissos imprevistos.
4. **Preservar o resultado.** Se a meta de estudos era de 10 horas e o usuário estudou 7, o resumo mostra **10 h planejadas e 7 h realizadas**. A diferença não gera cobrança, penalidade, bloqueio ou entrada no backlog. Nenhuma hora é transferida automaticamente para a semana seguinte.

## Integrações e dependências

- **Tela Infinita → Electron, interface e Sessões.** A janela sem moldura usa controles sobrepostos, arraste invisível e atalhos F11, ESC e Alt+F4. Durante travessias, ocultar a camada e manter o fechamento seguro. O X fecha a janela pelo fluxo normal de salvamento. A saída pelo portal permanece uma ação distinta. Ver [arquitetura e aceite](TELA-INFINITA.md).
- **Agenda → Projetos e Missões.** Consultar prazos e atrasos na origem. O silêncio durante o foco vale mesmo para uma pendência bloqueante.
- **Sessões → Atividades.** Validar a missão e a etapa quando houver, ou o assunto de estudo. Consultar o bloqueio de Projetos no início e nas trocas. O relógio mede tempo. Os estados das etapas medem avanço.
- **Histórico → Sessões e conclusões.** Separar o tempo realizado, as entregas concluídas e os cancelamentos. A revisão dominical consulta os resultados da semana anterior.
- **Windows → Santuário.** A abertura automática da interface principal e um resumo inicial de prazos com antecedência de cinco dias foram aprovados. Validar o momento disponível na inicialização do Windows. Preservar o silêncio de uma sessão ativa.
- **Persistência local.** O #43 usa JSON com reserva e batimento para recuperação. A escolha para evolução é SQLite após validação técnica. Antes de migrar, verificar compatibilidade, preservação dos registros e restauração.

## Implementação, validações e decisões ainda em aberto

| Categoria | O que falta |
| --- | --- |
| Agenda | Implementar semana de domingo a sábado, CLT, exceções, compromissos, revisão e metas. Incluir “Semana livre”, compromissos imprevistos e somente feriados nacionais |
| Histórico e Sessões | Corrigir data local. Incluir a sessão ativa também na contagem do Histórico. Implementar o desconto da suspensão e da hibernação e o encerramento pelo portal. Validar prioridade na troca, na restauração e na próxima sessão. Integrar estudos e o relógio de chamas. |
| Progresso | Rever nomes dos painéis e filtros ainda provisórios |
| Projetos | Integrar primeira missão ao cadastro, Fundação e foco sem etapas. Impedir a exclusão da última missão e validar prazos vinculados. Remover níveis de atraso posteriores ao dia único de backlog. Preservar a pendência sobre o fluxo de reabertura do projeto |
| Foco | Meta discreta junto ao relógio central, sem interrupção. Validar silêncio no Windows e navegador. Se o silêncio externo falhar, o foco continua. Confirmar tolerância de recuperação e remoção de Tipo de Foco |
| Interface | Integrar a arte aprovada de saída somente na Visão Geral e em Configurações. Rever tipografia, base da sidebar, proporção do salão, contraste, sobreposição de controles e legibilidade nas telas menores. Manter a identidade dos concepts |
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

Esta consolidação registra as decisões comunicadas por Kirime até 26/12/2026. As referências técnicas permitem verificar entregas e divergências sem reabrir decisões já tomadas.
