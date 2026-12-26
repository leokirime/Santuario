# Bloco B — regras de negócio

## Onde está cada coisa

| Caminho | Conteúdo |
| --- | --- |
| `src/dominio/` | Regras puras: modelo, cálculos, bloqueio, comandos e consultas. Toda alteração passa por `comandos.ts`, que valida as regras independentemente da interface e é tudo ou nada |
| `src/interno/dados/` | Carga e gravação dos dados no renderer |
| `src/interno/dialogos/` | Formulários, confirmações e o resumo inicial |
| `electron/dados.ts`, `preload.cts` | Arquivo `dados.json` no perfil do usuário e a ponte mínima (ler, gravar, identificar a sessão do Windows) |
| `electron/inicializacao.ts` | Inicialização com o Windows |

Os dados ficam em `%APPDATA%\santuario\dados.json`, com gravação atômica e cópia `dados.json.bak`. Um arquivo ilegível não é sobrescrito.

## Inicialização com o Windows

Não há instalador, então o registro pelo projeto é explícito:

```powershell
npm run inicializacao:ativar
```

```powershell
npm run inicializacao:desativar
```

Um aplicativo empacotado registra-se sozinho. O Windows decide a ordem de início dos programas; não há garantia de precedência.

## Comportamentos do PR #43

A [Documentação Mestre](DOCUMENTACAO-MESTRE.md) reúne as decisões de produto. Esta seção descreve a versão integrada pelo PR #43. As regras aprovadas em 26/12/2026 prevalecem onde houver divergência.

1. **Bloqueio só por atraso de projeto.** Missão vencida é apenas destacada.
2. **Sem tolerância de backlog em missões**: passado o prazo, "Prazo vencido".
3. O PR #43 separava backlog, atraso e atraso crítico em dias sucessivos. Essa classificação foi descartada em 26/12/2026.
4. O bloqueio só termina com o projeto concluído ou excluído. Reagendar não o remove.
5. Durante um bloqueio, reabrir uma missão concluída só é permitido no projeto autorizado. Reabrir um projeto para cadastrar nova missão é permitido (preparação).
6. Uma missão inicia quando qualquer etapa sai de "Não iniciada", inclusive por salto.
7. Percentuais são arredondados para baixo, para nunca mostrar 100% em algo incompleto.
8. A exclusão remove os eventos do item e gera um registro administrativo. As sessões ficam armazenadas separadamente. Ao excluir o projeto, o Histórico preserva o tempo de foco de suas missões.
9. **Composição da Visão Geral**, nos painéis já aprovados: "Meta do Dia" virou "Progresso Geral"; "Agenda de Hoje", "Prazos Próximos"; "Resumo da Semana", "Atrasos e Bloqueios"; o rodapé mostra não iniciadas, projetos pendentes e em andamento. O Bloco C integrou a sessão ativa ao painel "Sessão Atual".
10. **Filtros de Missões**: "Projetos" (todas as pendentes, aberto por padrão), "Hoje" (vence hoje ou já venceu), "Esta Semana" (até sete dias). "Favoritas" não foi solicitado e continua sem função.
11. A Agenda mostra os prazos da semana (domingo a sábado) e os prazos em destaque, inclusive os atrasados.
12. O resumo inicial aparece na primeira chegada ao ambiente interno em cada sessão do Windows, e só se houver algo a informar.

## Regras confirmadas após a integração

- A distribuição personalizada dos pesos das etapas foi aprovada. A soma deve ser 100% por missão, como no PR #43.
- Excluir uma missão exige justificativa. A última missão de um projeto não pode ser excluída individualmente, mesmo com justificativa. A exclusão do projeto continua abrangendo suas missões.
- O prazo da missão deve ser anterior ou igual ao do projeto. Se o projeto vence no dia 22, o dia 22 é válido e o dia 23 é inválido.
- **Fundação.** Para desenvolvimento, reservar 5 pontos do projeto ao conjunto repositório Git criado e Documentação Mestre elaborada. Registrar a conclusão no Histórico. Os 95 pontos restantes correspondem à média ponderada das missões. Preservar os pesos personalizados das etapas. Estudos dispensam Fundação.
- **Missão sem etapas.** Permitir iniciar ou trocar o foco para ela. Manter 0% até haver progresso nas etapas, independentemente das horas registradas.
- **Backlog.** O bloqueio parcial começa às 00h locais do único dia de backlog e persiste até a resolução. Respeitar o vencimento mais antigo e a escolha manual em empate. Consultar a [regra de continuidade e restauração](bloco-c.md) antes de aplicar o bloqueio a uma sessão.

### Casos de aceite de 26/12/2026

| Cenário | Resultado esperado |
| --- | --- |
| Só o repositório foi criado e as missões estão em 0% | Projeto em 0% |
| Fundação concluída e média ponderada das missões em 60% | Projeto em 62% |
| Uma hora dedicada a uma missão sem etapas | Uma hora no Histórico e missão em 0% |
| Projeto vence dia 22 e continua pendente | Dia 23 é o único dia de backlog. Dia 24 mantém o bloqueio sem nova classificação ou penalidade |

## Pendências após a integração

- **Adequação.** Validar a Fundação e a retirada dos níveis de atraso posteriores ao dia de backlog.
- **Validações.** Bloquear a exclusão individual da última missão e validar os prazos no cadastro e na edição de missões e projetos, inclusive no cadastro rápido. Implementado na [consolidação de 25/12](consolidacao-2026-12-25.md), em revisão.
- **Cadastro de projeto.** Implementar a primeira missão obrigatória no cadastro. Preservar os registros antigos e os estados “Sem missões” e “Sem etapas”. Implementado na mesma consolidação, em revisão.

## Fora deste bloco

Cronômetro e tela de Sessões, eventos da Agenda, favoritas, metas do mês, estatísticas de foco, busca e filtros, instalador (issue #24) e edição de nome ou prioridade depois do cadastro (não solicitada).
