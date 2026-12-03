---
tipo: decisao
situacao: a-conferir
data: {{data em que o responsável confirmar}}
fonte: modelo padrão do PO; confirmar com o responsável do projeto
---

# Todo pedido do cliente é classificado: correção ou escopo adicional

Antes de implementar qualquer pedido, ele é classificado e a classificação é dita ao cliente.

| Categoria | Critério | Tratamento |
|---|---|---|
| Correção | O sistema não faz o que deveria. | Corrige-se, sem esforço adicional para o cliente. |
| Diferente do combinado | O pedido muda um comportamento que estava de acordo com o escopo ou com a fonte de regra. | Escopo adicional, com estimativa de esforço. |
| Recurso novo | Funcionalidade que não existia. | Escopo adicional, com estimativa de esforço. |

- Caso de fronteira é levado ao responsável do projeto antes de implementar.
- A classificação e a estimativa em dias ficam em `po/cliente/pedidos.md`. Valor em dinheiro não é registrado.

**Por quê:** o cliente pede ajustes misturando defeito e funcionalidade nova. Sem separar, escopo adicional sai como correção e o cliente não vê o esforço de cada coisa.

Ao confirmar com o responsável: renomear o arquivo com a data, ajustar o critério se preciso e trocar a situação para `vigente`.
