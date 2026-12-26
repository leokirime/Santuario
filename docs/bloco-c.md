# Bloco C — sessões de produtividade

## Onde está cada coisa

| Arquivo | Conteúdo |
|---|---|
| `src/dominio/sessoes.ts` | Todas as regras: iniciar, trocar, encerrar, restaurar, cadastro rápido e os totais por dia e por missão |
| `src/interno/dados/repositorio.ts` | Estado compartilhado entre as telas; atende o pedido de encerramento ao fechar |
| `src/interno/telas/Sessoes.tsx` | Tela Sessões: relógio central, seleção de atividade, resumo do dia |
| `src/interno/telas/CalendarioDeFoco.tsx` | Calendário mensal e detalhamento do dia, dentro do Histórico |
| `src/interno/dialogos/sessao.tsx` | Confirmação de troca, cadastro rápido e restauração |
| `electron/sessao.ts`, `main.ts` | Sinal de vida da sessão, identificação da execução e fechamento da janela |

## Como o tempo é medido

- Toda duração é calculada a partir dos instantes gravados (truncados a segundos inteiros). O temporizador da tela só redesenha; atraso em segundo plano não altera o total.
- A sessão é gravada ao iniciar, a cada troca e ao encerrar. Enquanto está aberta, o processo principal grava a cada 5 s o arquivo `sessao-batimento.json`.
- Numa queda, o tempo salvo vai até o último sinal de vida (perda máxima de cerca de 5 s). O período com o aplicativo fechado não entra.
- Fechar a janela encerra a sessão e grava o tempo realizado. Se a interface não responder em 4 s, a janela fecha e a sessão fica para restauração.

## Dados

`dados.json` continua na versão 1 e ganhou `sessoes`, cada uma com seus trechos. Arquivos anteriores abrem com a lista vazia. Os trechos guardam os nomes de projeto, missão e etapa do momento, para o Histórico continuar legível depois de uma exclusão.

## Decisões aprovadas após o PR #43

**Estado.** A [consolidação de 25/12](consolidacao-2026-12-25.md), em revisão, implementa a contagem igual em Sessões e Histórico, o desconto da suspensão e da hibernação e o encerramento pelo portal. Missão sem etapas, estudos e relógio de chamas não estão implementados; ver [o levantamento](divergencias-2026-12-26.md). As frases sobre o "PR #43" abaixo descrevem o comportamento anterior. A validação física da hibernação continua pendente.

- **Bloqueio e recuperação (26/12/2026).** Preservar a atividade e o cronômetro se surgir atraso. Durante o bloqueio, a próxima troca manual ou nova sessão só permite uma missão do projeto prioritário. Resolver primeiro o vencimento mais antigo. Em empate, Kirime escolhe. O início continua manual.
- **Falha inesperada.** Oferecer “Restaurar sessão” mesmo se outro projeto entrou em atraso. Recuperar a atividade e os dados salvos na mesma sessão, descontando o período desligado. A próxima troca ou nova sessão volta a consultar o bloqueio.
- **Missões e estudos.** Permitir foco na missão sem etapa e, no caso de estudos, diretamente no assunto. A troca confirmada entre ambos inicia um trecho sem reiniciar o relógio. Registrar o assunto, o subtítulo opcional, a duração planejada e o tempo realizado. Salvar automaticamente o resumo opcional, editável durante o estudo, ao encerrar e posteriormente pelo Histórico. Permitir reutilizar ou cadastrar assuntos e subtítulos dentro de Sessões. A meta de estudos é única por semana.
- **Relógio.** Seguir a [referência de doze chamas](DOCUMENTACAO-MESTRE.md#relógio-zodiacal). Animar somente o fogo. Manter a estrutura e o mostrador imóveis.
- Para o mesmo período, Sessões e Histórico devem contar todas as sessões, inclusive as interrompidas e a que está em andamento. Uma troca de missão cria outro trecho da mesma sessão. Encerrar essa sessão mantém a contagem. No PR #43, o Histórico ainda exclui a sessão ativa.
- Ao sair pelo portal, salvar e encerrar a sessão ativa uma única vez. O aplicativo permanece aberto na tela externa. O PR #43 ainda mantém a sessão ativa nesse percurso. O botão de produção foi aprovado apenas para Visão Geral e Configurações.
- Ao suspender ou hibernar o computador, descontar o intervalo e retomar automaticamente a mesma sessão ao voltar. O PR #43 ainda soma esse intervalo. Minimizar ou navegar entre Casas mantém a contagem.
- Validar os dois fluxos no Windows. Verificar o tempo efetivo no Histórico, a ausência de trechos duplicados e a reentrada sem restauração indevida.
- **Exclusão de projeto (25/12/2026).** Preservar as sessões e seus trechos no Histórico. Se o usuário dedicou 5 h ao projeto, as mesmas 5 h continuam nos totais de foco depois da exclusão.

## Casos de aceite de 26/12/2026

Os exemplos orientam testes futuros. Não representam resultados de execução.

| Cenário | Resultado esperado |
| --- | --- |
| 20 min de contrato, 30 de estudo e 10 de contrato | Uma sessão e três trechos. Total de 60 min, com 30 min na meta de estudos |
| Estudo com assunto e tempo, sem subtítulo nem resumo | Início permitido. O resumo pode ser escrito posteriormente e consultado ao reabrir o registro |
| Bloqueio surge durante o foco e ocorre queda inesperada | Restaurar a atividade salva sem somar o tempo desligado. Restringir a próxima troca ao projeto prioritário |
| Meta atingida e mais 90 min de foco | Zero chamas na meta, uma e meia após 90 min de excedente. Uma única sessão contínua |
| Sair pela Visão Geral ou Configurações | Gravar uma vez, encerrar a sessão e retornar ao portal. Reentrar sem oferecer restauração indevida |

## Interpretações adotadas (a confirmar pelo proprietário)

1. O aplicativo não tem botão separado para encerrar a sessão.
2. O cadastro rápido continua liberado durante um bloqueio no PR #43.
3. A exclusão individual de uma missão também preserva o tempo registrado no código atual.
4. Só missões pendentes de projetos ativos podem ser escolhidas; etapas de qualquer status.
5. "Não restaurar" mantém o tempo salvo, marcado como interrompido.
6. Os botões 25, 50 e 90 apenas preenchem o campo de minutos; nenhuma duração vem escolhida.
7. O seletor provisório "Tipo de Foco" foi retirado do painel "Nova Sessão".

## Fora deste bloco

Aviso visual de meta atingida, pausa, sessão livre, criação rápida de projeto, meta diária, "Fila de Sessões", "Consistência Semanal", "Evolução de Foco", sequência e taxa de foco, tela de relatórios e a transição 3D entre as Casas do Zodíaco.

## Testes

`npm run test:logic` (regras) e `npm run test:bloco-c` (aplicativo real: início, navegação, janela minimizada, troca, cadastro rápido, queda forçada, restauração, fechamento, calendário e meia-noite). `npm run test:consolidacao` cobre suspensão e retomada (eventos emitidos pelo teste, sem suspender o computador), minimização, saída pelo portal e contagem. O desligamento e a hibernação reais do Windows não são testados.
