# Santuário | Código desta branch × decisões de 26/12/2026

Levantamento por leitura do código, sem implementar as decisões novas. A referência é a [Documentação Mestre](DOCUMENTACAO-MESTRE.md); os critérios de aceite estão nos Blocos [B](bloco-b.md) e [C](bloco-c.md).

## Não implementado

| Decisão | Como o código está hoje | Onde |
| --- | --- | --- |
| Fundação vale 5 pontos; missões valem os outros 95 | Não existe Fundação; o progresso do projeto é a média ponderada das missões, até 100% | `dominio/calculos.ts` |
| Missão sem etapas aceita foco | Início e troca exigem uma etapa; o cadastro rápido avisa isso | `dominio/sessoes.ts` (`vincular`), `telas/Sessoes.tsx` |
| Estudos com assunto, subtítulo e resumo | Não existem | — |
| Uma meta semanal única de estudos | A Agenda só tem metas por projeto | `dominio/agenda.ts` |
| Relógio zodiacal de doze chamas | Relógio digital, regressivo e depois excedente | `componentes/Relogio.tsx` |
| Botão de saída só na Visão Geral e em Configurações | Não há botão; a saída encerra a sessão corretamente, mas só é acionada pelo gatilho de teste | `App.tsx` |
| Um único dia de backlog, sem níveis posteriores | Ainda há "Backlog", "Atrasado" (2º dia) e "Atraso crítico" (3º em diante). O bloqueio em si já começa às 00h e dura até a resolução | `dominio/calculos.ts` (`situacaoDoProjeto`) |
| Silêncio externo durante o foco | Não há mecanismo (nenhum foi escolhido) | — |

## Já atende

| Decisão | Observação |
| --- | --- |
| Primeira missão obrigatória; última missão protegida; missão até o prazo do projeto | Feito na consolidação de 25/12 |
| Na próxima troca ou nova sessão, só o projeto prioritário; mais antigo primeiro; empate à escolha | Já vinha do PR #43 |
| "Restaurar sessão" mesmo com atraso novo, na mesma sessão, sem contar o período desligado | Já vinha do PR #43 |
| Sessões e Histórico contam todas as sessões; várias trocas, uma sessão | Consolidação de 25/12 |
| Suspensão e hibernação descontadas | Testado com eventos simulados; falta hibernação real |
| Saída pelo portal salva e encerra uma vez, com o aplicativo aberto | Falta apenas o botão |
| Semana de domingo a sábado, CLT, feriados nacionais, compromissos, revisão sem pop-up, "Semana livre" | Consolidação de 25/12 |

## A confirmar

1. **"Retomar o mesmo registro depois de um fechamento normal".** Hoje, após fechar normalmente, o que se inicia é uma sessão nova; não há como reabrir a anterior. O texto já existia antes de 26/12.
2. **"Folgas e férias manuais".** Há folga por dia útil, só na semana atual. Não há período de férias.
3. **Projetos já cadastrados e a Fundação.** Ao implementar, um projeto com todas as missões concluídas passaria de 100% para 95% se a Fundação não for presumida. Definir a regra para os registros antigos.
4. **"Não restaurar".** O código mantém essa opção (a sessão fica marcada como interrompida); o texto de 26/12 só cita restaurar.
5. **Aviso de falha de gravação durante o foco.** A regra de isolamento suprime avisos automáticos; este existe para não haver perda silenciosa de dados. Confirmar a exceção.
6. **Cadastro rápido durante o bloqueio.** Continua liberado para qualquer projeto; só o foco fica restrito.

As pendências de 25/12 que seguem abertas estão em [consolidacao-2026-12-25.md](consolidacao-2026-12-25.md#pendente-de-decisão).
