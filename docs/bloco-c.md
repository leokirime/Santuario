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

## Interpretações adotadas (a confirmar pelo proprietário)

1. **Não há botão "Encerrar sessão"**: a especificação só define o encerramento ao fechar o ambiente.
2. Atravessar o portal de volta à tela externa **não** encerra a sessão.
3. **Suspensão ou hibernação** com o aplicativo aberto conta como tempo de sessão (relógio do computador).
4. Durante um bloqueio por atraso, só se inicia ou troca para missão do projeto autorizado. O cadastro rápido continua liberado.
5. Um bloqueio que começa no meio da sessão não para o cronômetro, e restaurar uma sessão de projeto agora bloqueado é permitido.
6. Excluir missão ou projeto **mantém o tempo registrado** nas sessões.
7. Só missões pendentes de projetos ativos podem ser escolhidas; etapas de qualquer status.
8. O cadastro rápido aceita missão sem etapas (regra do Bloco B), mas é preciso ter ao menos uma para passar a ela.
9. "Não restaurar" mantém o tempo salvo, marcado como interrompido.
10. Os botões 25, 50 e 90 apenas preenchem o campo de minutos; nenhuma duração vem escolhida.
11. O seletor provisório "Tipo de Foco" foi retirado do painel "Nova Sessão".

## Fora deste bloco

Aviso visual de meta atingida, pausa, sessão livre, criação rápida de projeto, meta diária, "Fila de Sessões", "Consistência Semanal", "Evolução de Foco", sequência e taxa de foco, tela de relatórios e a transição 3D entre as Casas do Zodíaco.

## Testes

`npm run test:logic` (regras) e `npm run test:bloco-c` (aplicativo real: início, navegação, janela minimizada, troca, cadastro rápido, queda forçada, restauração, fechamento, calendário e meia-noite). O desligamento do Windows e a suspensão não são testados.
