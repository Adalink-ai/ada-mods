# Adalink Agentic PO

Plugin do Claude Code (`adalink-agentic-po`) para o modelo **repositório como PO**: o próprio repositório responde pelo projeto. Quem tem dúvida sobre o que o sistema faz, o que foi combinado com o cliente, quanto esforço um pedido leva ou o que está pendente pergunta ao agente, e ele responde a partir de uma pasta `po/` com estrutura fixa, do código e dos sistemas de gestão e de chamados do projeto.

Não há chat nem banco de dados próprios. A conversa é a do Claude Code ou do Claude Desktop com o repositório aberto; o plugin garante que todo projeto guarda o conhecimento no mesmo lugar e que o agente o usa do mesmo jeito.

## Instalar

No terminal, em uma sessão do Claude Code:

```
/plugin install adalink-agentic-po --marketplace Adalink-ai/ada-mods
```

Depois, dentro do projeto:

```
/adalink-agentic-po:iniciar
```

## Onboarding

Na primeira vez, `/adalink-agentic-po:iniciar` faz o onboarding do projeto:

1. **Mede o ponto de partida.** Projeto com código ou projeto que começa só com alguns documentos.
2. **Lê tudo.** Com código: funcionalidades, perfis, dados, regras de negócio, integrações e operação, área por área, citando o caminho de cada coisa. Só com documentos: objetivo, escopo, restrições, contradições e lacunas.
3. **Liga as fontes externas** que a sessão tiver (ver abaixo), só com leitura.
4. **Monta o rascunho de `po/`** com o que o repositório mostra.
5. **Pergunta ao operador** só o que o repositório não respondeu, em blocos curtos e já sugerindo a resposta provável.
6. **Grava** o que foi confirmado e deixa o resto em `po/duvidas.md`, com quem deve responder.

O onboarding pode ser interrompido. Chamar a skill de novo retoma pelas dúvidas abertas.

O que sai do código é registrado como o que o sistema faz hoje. Só vira "o que o cliente quer" depois de o operador confirmar.

## Fontes externas (MCP)

O estado vivo de um projeto costuma estar fora do repositório. O plugin não traz servidores MCP, porque eles dependem de cada cliente: ele usa os que a sessão já tiver e registra em `po/fontes.md` qual cumpre cada papel.

| Papel | O que a fonte responde | Na Adalink |
|---|---|---|
| Gestão | Atividades, horas lançadas, alocação, prazos | Gestão Adalink |
| Chamados | Pedidos e defeitos abertos pelo cliente, situação e prioridade | Tickets Adalink |
| Documentos | Documentos do projeto fora do git | conforme o cliente |

- **Nada é copiado.** `po/` guarda o código do chamado ou da atividade e o que o repositório acrescenta: classificação, estimativa aberta por parte, decisão.
- **Leitura é livre; gravação pede confirmação.** Lançar horas, criar ou comentar chamado e mudar situação só acontecem com o sim do operador naquele momento.
- **Sem o servidor na sessão,** o agente responde com o que há no repositório e avisa que o estado vivo pode ser outro.

## Skills

| Skill | Quando roda | O que faz |
|---|---|---|
| `/adalink-agentic-po:iniciar` | Só quando chamada | Onboarding: lê o projeto, liga as fontes, pergunta ao operador e cria `po/`. |
| `adalink-agentic-po:responder` | Sozinha, quando a pergunta é sobre o projeto | Localiza o assunto, confere no código e na fonte externa, responde citando arquivo e situação. |
| `adalink-agentic-po:registrar` | Sozinha ou chamada | Grava decisão, pedido do cliente, estimativa, funcionalidade, dúvida ou mudança de andamento no lugar certo. |
| `adalink-agentic-po:auditar` | Sozinha ou chamada | Relatório do que está quebrado, parado ou em contradição com o código e com as fontes. Não corrige. |

## Estrutura que o plugin cria

```
po/
├── README.md      índice e ordem de autoridade
├── fontes.md      sistemas externos e como consultar
├── duvidas.md     o que falta alguém responder
├── mapa.md        classificação da documentação que já existia
├── estado.md      andamento e pendências (único arquivo volátil)
├── produto/       escopo, jornada e funcionalidades.md
├── regras/        regras de negócio vigentes e a fonte
├── decisoes/      uma decisão por arquivo, datada
├── cliente/       pedidos, classificação e estimativas
└── operacao/      ambientes, acessos, procedimentos
```

Todo arquivo começa com um cabeçalho de quatro campos: `tipo`, `situacao`, `data` e `fonte`.

## Regras do modelo

- **Ordem de autoridade:** código e dado (e a fonte externa, para estado vivo) vencem a fonte de regra do cliente, que vence regras e decisões, que vencem o PRD, que vence planos e atas.
- **Conferir antes de afirmar:** o agente confere no código como o sistema se comporta, mesmo quando há documento vigente.
- **Classificar todo pedido:** correção ou escopo adicional, dito ao cliente antes de implementar.
- **Esforço entra, dinheiro não:** estimativas em dias, abertas por parte, ficam versionadas. Valor de hora, preço e custo não.
- **Segredo não entra:** os procedimentos dizem como obter, não o valor.

Se o cliente tem acesso de leitura ao repositório, tudo em `po/` fica visível para ele.

## Limites da versão 0.2

- O plugin ainda não foi usado num projeto real. O onboarding pode precisar de ajuste na ordem e na quantidade de perguntas.
- Em base de código muito grande, o levantamento registra o que não foi lido; a cobertura depende da sessão.
- A auditoria é feita pelo agente, sob pedido. Não há verificação automática no CI.
- Não há casos de avaliação (`claude plugin eval`) ainda.
