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

A [Documentação Mestre](DOCUMENTACAO-MESTRE.md) distingue as regras aprovadas das escolhas de implementação. O bloqueio por projeto começa à meia-noite local do dia seguinte ao vencimento. A classificação de atraso crítico ainda aguarda confirmação.

1. **Bloqueio só por atraso de projeto.** Missão vencida é apenas destacada.
2. **Sem tolerância de backlog em missões**: passado o prazo, "Prazo vencido".
3. Projeto: 1º dia após o prazo é backlog e inicia o bloqueio; 2º é atraso; do 3º em diante, atraso crítico.
4. O bloqueio só termina com o projeto concluído ou excluído. Reagendar não o remove.
5. Durante um bloqueio, reabrir uma missão concluída só é permitido no projeto autorizado. Reabrir um projeto para cadastrar nova missão é permitido (preparação).
6. Uma missão inicia quando qualquer etapa sai de "Não iniciada", inclusive por salto.
7. Percentuais são arredondados para baixo, para nunca mostrar 100% em algo incompleto.
8. A exclusão apaga os eventos do item no Histórico; resta só o registro administrativo.
9. **Composição da Visão Geral**, nos painéis já aprovados: "Meta do Dia" virou "Progresso Geral"; "Agenda de Hoje", "Prazos Próximos"; "Resumo da Semana", "Atrasos e Bloqueios"; o rodapé mostra não iniciadas, projetos pendentes e em andamento. O Bloco C integrou a sessão ativa ao painel "Sessão Atual".
10. **Filtros de Missões**: "Projetos" (todas as pendentes, aberto por padrão), "Hoje" (vence hoje ou já venceu), "Esta Semana" (até sete dias). "Favoritas" não foi solicitado e continua sem função.
11. A Agenda mostra os prazos dos próximos sete dias e os prazos em destaque.
12. O resumo inicial aparece na primeira chegada ao ambiente interno em cada sessão do Windows, e só se houver algo a informar.

## Regras confirmadas após a integração

- A distribuição personalizada dos pesos das etapas foi aprovada. A soma deve ser 100% por missão, como no PR #43.
- Excluir uma missão exige justificativa. A condição de exclusão da última missão continua em aberto.

## Pendências após a integração

- **Projeto que fica sem missões depois de exclusões.** Hoje ele permanece como está, sem concluir nem sumir; se o prazo passar, ainda gera bloqueio. Qual deve ser o comportamento?
- **Relação entre o prazo da missão e o do projeto.** Nenhuma foi imposta.
- **Cadastro de projeto.** Implementar a primeira missão obrigatória no cadastro. Preservar os registros antigos e os estados “Sem missões” e “Sem etapas”.

## Fora deste bloco

Cronômetro e tela de Sessões, eventos da Agenda, favoritas, metas do mês, estatísticas de foco, busca e filtros, instalador (issue #24) e edição de nome ou prioridade depois do cadastro (não solicitada).
