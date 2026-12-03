---
tipo: indice
situacao: vigente
data: {{data de hoje}}
fonte: onboarding do PO; projeto confirmado pelo operador em cada sistema
---

# Fontes externas

Sistemas fora do repositório que guardam o estado vivo do projeto. O agente consulta cada um pelo servidor MCP indicado, quando a sessão o tiver. O que mora nesses sistemas não é copiado para `po/`: aqui fica só o código do item e o que o repositório acrescenta.

| Papel | Sistema | Servidor MCP | Este projeto lá | É a autoridade para |
|---|---|---|---|---|
| Gestão | {{sistema ou "não ligado"}} | {{nome do servidor}} | {{nome e identificador do projeto}} | Atividades, horas lançadas, alocação, prazos |
| Chamados | {{sistema ou "não ligado"}} | {{nome do servidor}} | {{organização ou fila}} | Pedidos e defeitos abertos pelo cliente, situação e prioridade |
| Documentos | {{sistema ou "não ligado"}} | {{nome do servidor}} | {{pasta ou projeto}} | {{o quê}} |

## Como usar

- **Ler:** livre, para responder e auditar.
- **Gravar** (lançar horas, criar ou comentar chamado, mudar situação de atividade): só com confirmação do operador naquele momento. Comentário visível ao cliente é sempre mostrado ao operador antes.
- **Sem o servidor na sessão:** o agente diz que não conseguiu consultar e responde só com o que está no repositório, avisando que o estado vivo pode ser outro.
