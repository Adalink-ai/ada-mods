---
tipo: indice
situacao: vigente
data: {{data de hoje}}
fonte: criação do PO do projeto
---

# PO do projeto: o repositório responde

Neste projeto o papel de PO é feito pelo próprio repositório. Quem tem dúvida sobre o que o sistema faz, por que faz, o que foi combinado com {{cliente}} ou o que está pendente pergunta ao agente (Claude Code ou Claude Desktop, com o repositório aberto), e o agente responde a partir desta pasta, da documentação e do código.

Responsável pelo projeto: {{responsável}}.

## Como o agente responde

1. Começa por este índice e pelo [`mapa.md`](mapa.md), que diz onde está cada assunto e o quanto cada documento ainda vale.
2. Confere no código, e no dado quando a pergunta é sobre um registro ou ambiente, antes de afirmar como o sistema se comporta.
3. Cita o arquivo de onde tirou a resposta e a situação dele.
4. Quando documento e código divergem, diz que divergem e segue a ordem de autoridade.
5. Quando não achou, diz que não achou.

## Ordem de autoridade

Do que vale mais para o que vale menos:

1. **Código e dado** do ambiente em questão. Para estado vivo (horas, atividades, chamados), a fonte externa de [`fontes.md`](fontes.md).
2. **Fonte de regra externa:** {{fonte externa e onde está no repositório, ou "não há"}}.
3. **Regras e decisões vigentes** (`po/regras/`, `po/decisoes/`).
4. **PRD e escopo** (`po/produto/`).
5. **Planos, atas e análises:** registram intenção ou um momento. Nunca provam como o sistema está.

## Estrutura

| Pasta | O que guarda |
|---|---|
| [`produto/`](produto/README.md) | O que o sistema deve fazer e o que faz hoje: escopo, jornada e [`funcionalidades.md`](produto/funcionalidades.md). |
| [`regras/`](regras/README.md) | Regras de negócio vigentes e a fonte de cada uma. |
| [`decisoes/`](decisoes/) | Uma decisão por arquivo, com data, motivo e fonte. |
| [`cliente/`](cliente/pedidos.md) | Pedidos do cliente, classificação e estimativas de esforço. |
| [`operacao/`](operacao/README.md) | Ambientes, acessos e procedimentos. |
| [`estado.md`](estado.md) | O que está em andamento e pendente. Único arquivo que muda com frequência. |
| [`fontes.md`](fontes.md) | Sistemas externos (gestão, chamados) e como o agente os consulta. |
| [`duvidas.md`](duvidas.md) | O que o repositório não responde e quem precisa responder. |
| [`mapa.md`](mapa.md) | Classificação da documentação que existe fora desta pasta. |

Plano executado ou substituído vai para `po/arquivo/`.

## Cabeçalho de todo arquivo

```yaml
---
tipo: regra | decisao | pedido | estimativa | procedimento | estado | plano | ata | indice
situacao: vigente | substituido | plano | a-conferir
data: AAAA-MM-DD
fonte: de onde veio
substitui: caminho          # opcional
substituido-por: caminho    # opcional
---
```

## O que entra e o que não entra

- **Entra:** escopo, regras, decisões, pedidos do cliente, classificação de cada pedido e estimativa de esforço em dias, aberta por parte.
- **Não entra:** valor em dinheiro (valor de hora, preço, proposta comercial, custo interno).
- **Não entra:** segredo. Senha, token e URL de banco nunca são escritos; os procedimentos dizem como obter.
