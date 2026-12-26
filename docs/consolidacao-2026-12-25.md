# Santuário | Consolidação funcional das decisões de 25/12/2026

Registro da rodada feita na branch `feat/consolidacao-decisoes-25-12`, criada a partir do [PR #44](https://github.com/leokirime/Santuario/pull/44) (ainda aberto) com a documentação da `main`, em revisão no [PR #45](https://github.com/leokirime/Santuario/pull/45), em rascunho. A [Documentação Mestre](DOCUMENTACAO-MESTRE.md) continua sendo a referência das regras. As decisões de 26/12 não foram implementadas: ver [divergências](divergencias-2026-12-26.md).

## Implementado

### Projetos, missões e prazos

- Projeto e primeira missão são cadastrados no mesmo diálogo e gravados juntos, ou nada é gravado.
- Registros antigos sem missões continuam como estão, com "Sem missões". Missão sem etapas continua "Sem etapas".
- A última missão de um projeto não é excluída sozinha, em nenhum estado. A exclusão do projeto continua abrangendo missões e etapas.
- A missão vence até o prazo do projeto, inclusive: no cadastro, na edição, no cadastro rápido e na reabertura com nova missão.
- Antecipar o prazo do projeto é recusado quando há missão depois da nova data, com os nomes e prazos delas. Nenhum prazo de missão é alterado sozinho.

### Sessões e Histórico

- Sessões e Histórico mostram a mesma contagem, incluindo a sessão em andamento e as interrompidas.
- Suspensão e hibernação (`powerMonitor`): o intervalo sai da contagem e a mesma sessão continua, com projeto, missão, etapa e duração planejada. Minimizar, trocar de Casa ou de aplicativo segue contando.
- Saída pelo portal: a sessão é encerrada e gravada uma única vez antes da travessia, e o aplicativo fica aberto. Se a gravação falhar, a saída não acontece e um aviso aparece.
- Falhas de gravação em geral passam a ser avisadas na tela.
- O resumo inicial não aparece sobre uma sessão em andamento.

### Agenda

- Semana de domingo a sábado; bloco CLT de segunda a sexta, 07h00–16h30.
- Feriados nacionais calculados no próprio computador, sem rede, município ou localização. Pontos facultativos não liberam o dia.
- Folga manual por dia útil.
- Compromissos pessoais só com nome e data, sem recorrência, horário, projeto ou produtividade ("Novo Evento").
- Metas de horas por projeto, confirmadas no domingo e fixas na semana, com planejado e realizado.
- Revisão da semana anterior na própria tela, aos domingos, sem pop-up.
- "Semana livre" quando não há metas confirmadas. Nada é copiado, transferido, cobrado ou bloqueado.

### Já existia e foi apenas verificado

Pesos personalizados com soma de 100%; percentuais por estado (0, 20, 40, 60, 80, 100); pesos de prioridade P0–P5; bloqueio por atraso a partir de 00h do dia seguinte; missão atrasada sem bloqueio; prioridade do projeto atrasado mais antigo, com escolha no empate; início de foco sempre manual; justificativa de prazo e de exclusão; tempo de foco preservado após exclusões.

## Dados

`dados.json` continua na versão 1 e ganhou `agenda` (`semanas`, `compromissos`, `folgas`). Arquivos anteriores abrem com a Agenda vazia e sem outra alteração (testado). Os testes usam perfis temporários com dados fictícios.

## Testado

Em 26/12/2026. O código do aplicativo é o mesmo nas duas rodadas; a segunda veio depois da correção do Bloco C.

| Suíte | Resultado |
| --- | --- |
| `typecheck`, `build` | Passaram |
| `test:logic` | 108 de 108 |
| `test:bloco-b` | 4 de 4 |
| `test:bloco-c` | 6 de 6, duas vezes, à 01h |
| `test:agenda` | 4 de 4 |
| `test:consolidacao` | 1 de 1 |
| `test:regression` | 14 de 14 |
| `test:cleanup` | 3 de 3 |
| `test:cold-start` (só na primeira) | 10 de 10 |
| `test:cycles` (só na primeira) | 20 de 20 |
| `test:janela` (só na primeira) | 26 de 26 |
| `test:travessias` (só na primeira) | 18 de 18 |

**`test:bloco-c` e a meia-noite.** Na primeira rodada, C3 e C4 falharam às 00h40 e às 01h01: a preparação recuava a sessão em até 90 minutos a partir do relógio real, e os trechos caíam no dia anterior. A suíte passou a controlar o relógio do teste, do processo principal e da janela (`tests/e2e/relogio.cjs`, sem gancho no aplicativo), começando sempre ao meio-dia. C5 e C6 atravessam a meia-noite de propósito e conferem a divisão no Histórico.

Suítes novas: `npm run test:agenda` e `npm run test:consolidacao`; regras em `tests/unit/decisoes.test.mjs` e `tests/unit/agenda.test.mjs`.

Os eventos de suspensão são emitidos no processo principal pelo teste. **O computador não foi suspenso nem hibernado.** Na Agenda, os dias são simulados trocando o relógio apenas dentro da página.

## Aprovado pelo proprietário

As regras acima foram decididas por Kirime em 25/12/2026. **A implementação ainda não foi revisada nem aprovada.**

## Pendente de decisão

1. **Reabrir projeto concluído com prazo vencido.** A nova missão precisa vencer até o prazo (já passado) e o projeto volta bloqueado; projeto concluído não pode ser reagendado. A reabertura de projeto já constava como decisão em aberto.
2. **Paixão de Cristo.** Tratada como feriado nacional, como no calendário federal (Portaria MGI 11.460/2025). A Lei 9.093/1995 a lista entre os feriados religiosos declarados por lei municipal. Confirmar se libera a CLT.
3. **Antecipação e missões concluídas.** Hoje elas também impedem a antecipação; para mudar o prazo delas é preciso reabri-las.
4. **Folgas, férias e compromissos futuros.** Só a semana atual pode ser editada, porque a navegação entre semanas não existe.
5. **Metas.** Confirmadas uma única vez, só no domingo. Confirmar se quem não definiu no domingo pode fazê-lo depois.
6. **Sessão iniciada antes do atraso.** A troca restrita ao projeto prioritário foi confirmada em 26/12. Falta dizer se a mudança de status de etapa em projeto não autorizado também segue bloqueada, como hoje.
7. Foco em missão sem etapas, classificação após o limite e telas com o controle de saída foram decididos em 26/12 e aguardam implementação. O isolamento de notificações externas segue em validação.

## Pendente de validação técnica

- Hibernação real no Windows. Este computador oferece só Hibernar e Inicialização Rápida (sem os modos de espera), então o teste físico possível é o de hibernação, e precisa de autorização.
- Se o computador não voltar da hibernação, a recuperação corta a sessão no último sinal de vida; não testado fisicamente.
- Se a gravação do desconto falhar e o aplicativo cair antes da próxima gravação, o intervalo suspenso pode voltar a ser contado na restauração.
- Desligamento do Windows com sessão aberta; suítes de Electron fora do CI.

## Pendente de validação visual

Linha de CLT/feriado e botão "Folga" nos dias; marcador de prazo; painéis "Planejamento da Semana" e "Revisão da semana anterior"; campos da primeira missão no "Novo Projeto"; diálogos de compromisso e de metas; aviso de falha de gravação. As capturas ficam em `.test-results/` (fora do Git).
