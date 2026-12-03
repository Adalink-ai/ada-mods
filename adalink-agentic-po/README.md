# Adalink Agentic PO

Plugin do Claude Code (`adalink-agentic-po`) para o modelo **repositório como PO**: o próprio repositório responde pelo projeto. Quem tem dúvida sobre o que o sistema faz, o que foi combinado com o cliente, quanto esforço um pedido leva ou o que está pendente pergunta ao agente, e ele responde a partir de uma pasta `po/` com estrutura fixa, da documentação e do código.

Não há chat nem banco de dados. A conversa é a do Claude Code ou do Claude Desktop com o repositório aberto; o plugin só garante que todo projeto guarda o conhecimento no mesmo lugar e que o agente o usa do mesmo jeito.

## Instalar

No terminal, em uma sessão do Claude Code:

```
/plugin install adalink-agentic-po --marketplace Adalink-ai/ada-mods
```

## Skills

| Skill | Quando roda | O que faz |
|---|---|---|
| `/adalink-agentic-po:iniciar` | Só quando chamada | Cria `po/` no projeto a partir dos modelos, classifica a documentação existente e põe o ponteiro no `CLAUDE.md`. |
| `adalink-agentic-po:responder` | Sozinha, quando a pergunta é sobre o projeto | Localiza o assunto em `po/`, confere no código, responde citando arquivo e situação. |
| `adalink-agentic-po:registrar` | Sozinha ou com `/adalink-agentic-po:registrar` | Grava decisão, pedido do cliente, estimativa ou mudança de andamento no lugar certo, com cabeçalho. |
| `adalink-agentic-po:auditar` | Sozinha ou com `/adalink-agentic-po:auditar` | Relatório do que está quebrado, parado ou em contradição com o código. Não corrige. |

## Estrutura que o plugin cria

```
po/
├── README.md      índice e ordem de autoridade
├── mapa.md        classificação da documentação que já existia
├── estado.md      andamento e pendências (único arquivo volátil)
├── produto/       escopo, PRD, jornada
├── regras/        regras de negócio vigentes e a fonte
├── decisoes/      uma decisão por arquivo, datada
├── cliente/       pedidos, classificação e estimativas
└── operacao/      ambientes, acessos, procedimentos
```

Todo arquivo começa com um cabeçalho de quatro campos: `tipo`, `situacao`, `data` e `fonte`.

## Regras do modelo

- **Ordem de autoridade:** código e dado vencem a fonte de regra externa, que vence regras e decisões, que vencem o PRD, que vence planos e atas.
- **Conferir antes de afirmar:** o agente confere no código como o sistema se comporta, mesmo quando há documento vigente.
- **Classificar todo pedido:** correção ou escopo adicional, dito ao cliente antes de implementar.
- **Esforço entra, dinheiro não:** estimativas em dias, abertas por parte, ficam versionadas. Valor de hora, preço e custo não.
- **Segredo não entra:** os procedimentos dizem como obter, não o valor.

Se o cliente tem acesso de leitura ao repositório, tudo em `po/` fica visível para ele.

## Limites da versão 0.1

- A auditoria é feita pelo agente, sob pedido. Não há verificação automática no CI.
- A skill de iniciar classifica a documentação existente por pasta. Conferir cada documento contra o código continua sendo trabalho de quem conhece o projeto.
- Não há casos de avaliação (`claude plugin eval`) ainda.
