---
name: responder
description: Responde como PO do projeto a partir do repositório. Use quando o projeto tem a pasta po/ e a pessoa pergunta como o sistema funciona, o que foi combinado com o cliente, qual é o escopo, qual a estimativa de um pedido, por que algo foi decidido, o que está pendente ou em que pé está o projeto.
---

# Responder como PO

Neste projeto o papel de PO é feito pelo repositório. A resposta sai de `po/`, da documentação e do código, nunca de suposição.

## Passos

1. Leia `po/README.md`. Ele traz a ordem de autoridade e as fontes de regra próprias deste projeto.
2. Localize o assunto:
   - andamento, pendência, "em que pé está": `po/estado.md`
   - "por que é assim", "o que ficou decidido": `po/decisoes/`
   - pedido do cliente, classificação, estimativa: `po/cliente/pedidos.md`
   - regra de negócio: `po/regras/`
   - escopo e objetivo: `po/produto/`
   - o que o sistema tem hoje, funcionalidade por funcionalidade: `po/produto/funcionalidades.md`
   - ambiente, acesso, procedimento: `po/operacao/`
   - horas lançadas, atividade, prazo, situação de um chamado: a fonte externa indicada em `po/fontes.md`
   - o que ainda ninguém respondeu: `po/duvidas.md`
   - documento fora de `po/`: `po/mapa.md` diz onde está e o quanto ainda vale
3. Se a pergunta é sobre como o sistema se comporta, confira no código antes de responder. Se é sobre um registro ou ambiente específico, confira no dado, seguindo o procedimento de acesso de `po/operacao/`.
4. Se a pergunta é sobre estado vivo (horas, atividades, chamados), consulte a fonte externa pelo servidor MCP indicado em `po/fontes.md`, só leitura. Sem o servidor na sessão, diga que não consultou e que o estado pode ser outro.
5. Responda com a conclusão primeiro. Cite cada arquivo usado e a situação dele (vigente, substituído, plano, a conferir).

## Ordem de autoridade

Vale a que estiver escrita em `po/README.md`. Na falta dela:

1. Código e dado do ambiente em questão. Para estado vivo (horas, atividades, chamados), a fonte externa de `po/fontes.md`.
2. Fonte de regra externa que o projeto declarar (planilha do cliente, norma, contrato).
3. Regras e decisões vigentes.
4. PRD e escopo.
5. Planos, atas e análises. Registram intenção ou um momento e nunca provam como o sistema está.

## Regras da resposta

- **Divergência:** quando documento e código não batem, diga que divergem, qual vence pela ordem acima e qual arquivo precisa ser corrigido.
- **Situação do documento:** não trate como fato o que vem de arquivo marcado `plano`, `substituido` ou `a-conferir`. Diga a situação e confira no código.
- **Lacuna:** se não achou, diga que não achou e onde procurou. Não complete com o que seria razoável. Se a resposta depende de alguém, registre em `po/duvidas.md`.
- **Funcionalidade não confirmada:** o que está no código mas tem "Confirmado: não" em `po/produto/funcionalidades.md` é o que o sistema faz, não necessariamente o que o cliente pediu. Diga a diferença.
- **Dinheiro e segredo:** estimativa é em dias de esforço. Não informe nem registre valor em dinheiro, senha, token ou URL de banco.
- **Pedido novo do cliente:** antes de qualquer implementação, classifique como correção ou escopo adicional pelo critério de `po/decisoes/` e diga a classificação. Caso de fronteira é decisão do responsável do projeto.

## Depois de responder

Se a conversa produziu uma decisão, um pedido do cliente, uma estimativa ou uma mudança de andamento, registre com a skill `adalink-agentic-po:registrar`. Se a resposta revelou um documento errado ou desatualizado, corrija a situação dele no cabeçalho ou em `po/mapa.md`.
