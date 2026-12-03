---
name: auditar
description: Audita a pasta po/ do projeto. Aponta arquivo sem cabeçalho, link e caminho quebrados, decisão substituída sem ligação, estado parado, documento vigente que contradiz o código, e valor em dinheiro ou segredo versionado. Use quando pedirem para auditar, revisar ou conferir o PO, e antes de uma entrega ao cliente.
---

# Auditar o PO

O resultado é um relatório. Não corrija nada sem a pessoa pedir.

## Verificações

Faça todas e conte os achados de cada uma.

1. **Estrutura:** existem `po/README.md`, `po/estado.md`, `po/mapa.md`, `po/fontes.md`, `po/duvidas.md` e as pastas `produto`, `regras`, `decisoes`, `cliente`, `operacao`.
2. **Cabeçalho:** todo `.md` em `po/` começa com o cabeçalho e tem `tipo`, `situacao`, `data` e `fonte` com valores válidos.
3. **Links e caminhos:** todo link relativo e todo caminho de arquivo citado entre crases existe no repositório.
4. **Substituições:** todo arquivo `substituido` aponta para quem o substituiu, e o arquivo apontado existe e é `vigente`.
5. **Estado parado:** a `data` de `po/estado.md` contra a data do último commit do repositório. Mais de 14 dias de diferença com commits no intervalo é achado.
6. **Mapa incompleto:** `.md` versionado fora de `po/` que não está coberto por nenhuma linha de `po/mapa.md`.
7. **Dinheiro e segredo:** procure em `po/` por símbolo de moeda, "valor/hora", "preço", "proposta comercial", e por padrões de segredo (`postgres://` com senha, `Bearer `, `sk-`, `token=`). Mostre o arquivo e a linha, sem repetir o valor.
8. **Contradição com o código:** para cada arquivo `vigente` de `po/regras/` e `po/decisoes/` que cita arquivo, função, rota ou variável, confira se ainda existe e se faz o que o texto diz. Este é o item mais caro; se o projeto for grande, faça por amostra e diga quantos conferiu.
9. **Pendência vencida:** item em `po/estado.md` ou `po/cliente/pedidos.md` marcado como em andamento ou aguardando, cuja PR citada já foi mesclada ou fechada.

10. **Funcionalidades:** cada linha de `po/produto/funcionalidades.md` com situação `implementado` ou `parcial` aponta para um caminho que existe. Rota, tela ou comando que existe no código e não está na lista é achado.
11. **Dúvidas paradas:** dúvida aberta há mais de 30 dias em `po/duvidas.md`.
12. **Fontes externas:** se o servidor MCP de `po/fontes.md` estiver na sessão, compare, só leitura: pedido em `po/cliente/pedidos.md` cujo chamado já foi fechado lá; chamado aberto do cliente sem linha em `pedidos.md`; item entregue com estimativa mas sem o realizado; realizado muito acima da estimativa. Sem o servidor, diga que esta verificação não foi feita.

## Relatório

Comece pelo veredito em uma frase: quantos achados e quais impedem confiar no PO. Depois uma tabela:

| Gravidade | Arquivo | Achado | Correção sugerida |
|---|---|---|---|

- **Alta:** segredo ou dinheiro versionado; documento vigente que contradiz o código.
- **Média:** link quebrado, substituição sem ligação, estado parado, pendência vencida, funcionalidade no código fora da lista, divergência com a fonte externa.
- **Baixa:** cabeçalho incompleto, arquivo fora do mapa, dúvida parada.

Diga também o que não foi verificado e por quê. Não escreva "tudo certo" para uma verificação feita por amostra.
