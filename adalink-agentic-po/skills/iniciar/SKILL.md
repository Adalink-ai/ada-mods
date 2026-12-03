---
name: iniciar
description: Cria a estrutura po/ (repositório como PO) num projeto, novo ou já em andamento. Use só quando a pessoa pedir para iniciar, criar ou instalar o PO no projeto.
disable-model-invocation: true
---

# Iniciar o PO num projeto

Cria a pasta `po/` a partir dos modelos em `modelos/`, ao lado deste arquivo. Os modelos trazem `{{...}}` no que precisa ser preenchido.

## Antes de criar

1. Se `po/` já existe, pare e ofereça a skill `adalink-agentic-po:auditar`. Não sobrescreva.
2. Leia o que o projeto já tem: `CLAUDE.md` ou `AGENTS.md`, `README.md`, `CHANGELOG.md`, a lista de `.md` versionados com a data do último commit de cada um, e os PRs abertos se o `gh` estiver disponível.
3. Pergunte à pessoa, de uma vez, só o que o repositório não responde:
   - Quem é o cliente e quem responde pelo projeto.
   - Existe uma fonte de regra externa que vence a documentação (planilha, norma, contrato)?
   - O cliente tem acesso de leitura a este repositório?

## Criar

1. Copie `modelos/` para `po/`, mantendo os nomes.
2. Preencha cada `{{...}}` com o que foi lido ou respondido. O que continuar sem resposta fica escrito como "a definir", nunca inventado.
3. Em `po/README.md`, ajuste a ordem de autoridade: se o projeto tem fonte de regra externa, ela entra no item 2 com o caminho de onde está no repositório.
4. Preencha `po/estado.md` com o que os PRs abertos e os commits recentes mostram. Marque a data de hoje.

## Projeto que já tem documentação

Preencha `po/mapa.md` sem mover nem alterar nenhum arquivo existente.

- Agrupe por pasta e classifique em: vigente, substituído ou com aviso, plano ou registro de um momento, a conferir.
- **Só marque "vigente" o que você conferiu contra o código nesta sessão** ou o que o próprio repositório declara como mantido. O resto é "a conferir".
- Avisos que o repositório já traz ("este documento não é fonte de verdade", "nunca implementado") entram em "substituído ou com aviso", com o motivo.
- Planos, specs, atas e análises são sempre "plano ou registro de um momento", mesmo recentes.

## Memória local

Se houver memória do agente para este projeto fora do repositório, liste para a pessoa o que é durável (decisão, acordo com o cliente, procedimento, armadilha de ambiente) e pergunte se pode migrar. Com o sim, registre com a skill `adalink-agentic-po:registrar`. Preferência pessoal de trabalho fica na memória local.

## Ponteiro no arquivo de entrada

Acrescente ao `CLAUDE.md` (ou `AGENTS.md`), perto do topo:

```markdown
## PO do projeto

O repositório faz o papel de PO. Para dúvida sobre o que o sistema faz, o que foi combinado com o cliente, estimativas ou o que está pendente, comece por `po/README.md` e `po/estado.md`. Confira no código antes de afirmar como o sistema se comporta e cite o arquivo e a situação dele. Decisão, pedido do cliente e mudança de andamento são registrados em `po/`. Valor em dinheiro e segredo não entram no repositório.
```

## Ao terminar

Informe o que foi criado, o que ficou "a definir" e o que ficou "a conferir". Se o cliente tem acesso ao repositório, lembre que tudo em `po/` fica visível para ele. Não faça commit sem a pessoa pedir.
