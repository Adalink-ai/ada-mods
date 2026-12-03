---
name: registrar
description: Registra em po/ uma decisão, um pedido do cliente, uma estimativa, uma regra ou uma mudança de andamento do projeto. Use quando algo for decidido na conversa, quando o cliente pedir ou responder algo, quando uma estimativa for passada, ou quando um item começar, terminar ou travar.
---

# Registrar no PO

O que não está em `po/` se perde quando a conversa acaba. Registre no mesmo turno em que o fato aconteceu.

## Onde vai cada coisa

| O que aconteceu | Onde registrar |
|---|---|
| Decisão (do responsável do projeto ou do cliente) | arquivo novo em `po/decisoes/AAAA-MM-DD-assunto.md` |
| Pedido do cliente | linha em `po/cliente/pedidos.md`, com a classificação |
| Estimativa | no mesmo pedido, em dias e aberta por parte |
| Regra de negócio nova ou alterada | `po/regras/`, com a fonte |
| Item começou, terminou, travou ou foi aprovado | `po/estado.md` (editar, nunca criar arquivo novo) |
| Procedimento ou armadilha de ambiente | `po/operacao/` |
| Documento novo fora de `po/` | linha em `po/mapa.md` |
| Funcionalidade nova, alterada ou retirada | linha em `po/produto/funcionalidades.md` |
| Pergunta que depende do operador ou do cliente | linha em `po/duvidas.md`; ao ser respondida, vai para "Respondidas" com o lugar onde foi registrada |

## Cabeçalho obrigatório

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

- `data` é quando passou a valer, em data absoluta. Nunca "ontem" ou "semana passada".
- `fonte` diz quem disse e quando, ou qual PR, ou qual documento do cliente. Sem fonte, a situação é `a-conferir`.

## Decisão

Uma por arquivo. Corpo curto:

1. A decisão, em uma ou duas frases afirmativas.
2. **Por quê:** o motivo ou o incidente que levou a ela.
3. **Consequência:** o que muda em código, processo ou estimativa.

Se a decisão troca uma anterior: marque a anterior como `substituido`, preencha `substituido-por` nela e `substitui` na nova. Não apague a antiga.

## Pedido do cliente

Classifique antes de registrar, pelo critério que estiver em `po/decisoes/`. Na falta dele:

- **Correção:** o sistema não faz o que deveria.
- **Escopo adicional:** comportamento diferente do combinado ou funcionalidade nova. Leva estimativa.

Na dúvida, registre como "não classificado" e leve ao responsável do projeto. Não escolha por ele.

## Estimativa

- Em dias de esforço, com uma tabela por parte (o que será feito e quantos dias).
- Diga de que estado do código ela parte e a data.
- Liste o risco principal e, se houver, a versão menor.
- Quando o código muda e a estimativa deixa de valer, marque como desatualizada. Não apague o número antigo.
- **Nunca registre valor em dinheiro:** valor de hora, preço, proposta ou custo interno.

## Fontes externas

Se `po/fontes.md` liga um sistema de chamados ou de gestão:

- Pedido que nasceu de um chamado leva o código do chamado. Não copie o texto nem a situação do chamado: eles mudam lá.
- Estimativa aprovada pode virar atividade no sistema de gestão, e esforço realizado vem das horas lançadas lá. Em `po/` fica a estimativa aberta por parte e, quando o item termina, o realizado ao lado.
- Gravar em sistema externo (criar ou comentar chamado, lançar horas, mudar situação) só com a confirmação do operador naquele momento. Texto que o cliente vai ler é mostrado ao operador antes.

## O que não registrar

- Segredo: senha, token, chave, URL de banco. O procedimento diz como obter, não o valor.
- Estado que já está no git: lista de commits, o que cada PR mudou.
- Dado deduzido sobre o cliente sem confirmação de quem é responsável.

## Ao terminar

Diga à pessoa o que foi registrado e em qual arquivo. Não faça commit sem ela pedir.
