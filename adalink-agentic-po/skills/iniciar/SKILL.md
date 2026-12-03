---
name: iniciar
description: Onboarding do Adalink Agentic PO num projeto. Lê o repositório inteiro, extrai o que dá para entender do projeto, liga as fontes externas (gestão e chamados via MCP), pergunta ao operador o que falta e cria a estrutura po/. Serve para projeto com código e para projeto que começa só com alguns documentos. Use só quando a pessoa pedir para iniciar, fazer o onboarding ou retomar o onboarding do PO.
disable-model-invocation: true
---

# Onboarding do PO

O resultado é a pasta `po/` preenchida com o que o repositório mostra, mais uma lista curta do que só o operador ou o cliente sabem responder. Os modelos estão em `modelos/`, ao lado deste arquivo; `{{...}}` marca o que precisa ser preenchido.

Regra que vale para todas as fases: **o que foi extraído do código cita o caminho; o que não foi confirmado fica marcado como não confirmado; o que ninguém sabe vira dúvida registrada.** Nada é inventado para completar um modelo.

## Fase 0: em que ponto o projeto está

1. Se `po/` já existe: leia `po/duvidas.md`. Havendo dúvidas abertas, retome pela fase 4. Sem dúvidas abertas, pare e ofereça `adalink-agentic-po:auditar`. Nunca sobrescreva `po/`.
2. Meça o repositório: arquivos versionados por tipo e por pasta, quantidade de commits, data do primeiro e do último, PRs abertos se o `gh` estiver disponível.
3. Classifique o ponto de partida e diga ao operador qual foi:
   - **Com código:** há aplicação, testes ou infraestrutura versionados. Siga a fase 1A.
   - **Só documentos:** há poucos arquivos, quase todos `.md`, e nenhum código que rode. Siga a fase 1B.

## Fase 1A: levantamento com código

Leia o repositório inteiro, não uma amostra. Em base grande, divida por área (uma pasta de primeiro nível ou um serviço por vez) e, se houver subagentes disponíveis, rode as áreas em paralelo pedindo a cada um o mesmo roteiro abaixo com os caminhos de prova. Anote o que não foi lido.

Roteiro por área:

- **O que faz:** telas, rotas, comandos, tarefas agendadas e filas. Cada um vira uma linha de funcionalidade.
- **Quem usa:** perfis, papéis e permissões que o código distingue.
- **Dados:** entidades principais, de onde vêm (migrações, schemas) e as relações que importam para o negócio.
- **Regras de negócio:** validações, cálculos, máquinas de estado e limites que estão no código. Cite arquivo e função.
- **Integrações:** sistemas externos chamados, autenticação usada e o que acontece quando falham.
- **Operação:** stack, comandos de build, teste e execução, ambientes, variáveis de ambiente (nomes, nunca valores), deploy.
- **Sinais de estado:** marcas de pendência no código, testes desligados, flags, código morto, divergência entre documentação e código.

Depois leia a documentação existente (`CLAUDE.md`, `AGENTS.md`, `README.md`, changelog, PRDs, todos os `.md`) e o histórico recente do git. Compare com o que o código mostrou.

## Fase 1B: levantamento só com documentos

1. Leia todos os documentos, inteiros.
2. Extraia: objetivo, problema que resolve, quem usa, o que está dentro e fora do escopo, restrições, prazos, integrações previstas, critérios de aceite.
3. Marque contradições entre documentos e lacunas. Cada uma vira dúvida.
4. Nada do que foi extraído é "vigente" ainda: é intenção. Use `situacao: plano` em `po/produto/` até o operador confirmar o escopo, e deixe `po/produto/funcionalidades.md` só com a coluna "previsto".

## Fase 2: fontes externas (MCP)

O estado vivo do projeto costuma estar fora do repositório: atividades, horas e alocação num sistema de gestão; pedidos e chamados do cliente num sistema de tickets. O plugin não traz esses servidores, porque dependem do cliente. Ele usa os que a sessão tiver.

1. Veja quais ferramentas MCP a sessão oferece e identifique as que cumprem os papéis:
   - **gestão:** projetos, atividades, horas lançadas, alocação, atualizações de status.
   - **chamados:** tickets do cliente, com situação, prioridade e comentários.
   - **documentos:** repositório de documentos do projeto fora do git.
2. Para cada papel encontrado, localize este projeto lá com consultas **somente de leitura** (busca pelo nome do repositório, do cliente ou do produto). Mostre os candidatos e peça ao operador para confirmar qual é.
3. Registre em `po/fontes.md`: o papel, o sistema, o servidor MCP, o identificador do projeto nele e para que aquela fonte é a autoridade.
4. Papel sem ferramenta na sessão: registre como "não ligado" e siga. Não é impedimento.

Durante o onboarding não se grava nada em sistema externo.

## Fase 3: rascunho

Copie `modelos/` para `po/` e preencha com o levantamento:

| Arquivo | Com o quê |
|---|---|
| `po/README.md` | Cliente, responsável, ordem de autoridade com a fonte de regra externa, se houver |
| `po/produto/README.md` | O que o sistema faz, para quem, escopo e jornada |
| `po/produto/funcionalidades.md` | Uma linha por funcionalidade, com onde está no código e a situação |
| `po/regras/README.md` | Regras encontradas no código, com arquivo e função, e de onde vêm |
| `po/operacao/README.md` | Stack, comandos, ambientes, integrações, nomes das variáveis |
| `po/fontes.md` | Resultado da fase 2 |
| `po/mapa.md` | Documentação existente, classificada |
| `po/estado.md` | PRs abertos, o que os commits recentes mostram, itens em aberto nas fontes externas |
| `po/duvidas.md` | Tudo o que o repositório não respondeu |

Regras do rascunho:

- **Extraído do código** entra com o caminho e vale como fato sobre o que o sistema faz hoje. Não vale como prova de que é o que o cliente quer.
- **Intenção** (por que existe, para quem, prioridade, o que está fora do escopo) só entra como fato se um documento disser. Sem documento, é dúvida.
- **No mapa**, só é "vigente" o documento que você conferiu contra o código nesta sessão. Plano, spec e ata são sempre "plano ou registro de um momento". O resto é "a conferir". Não mova nem altere arquivo existente.
- **Em `estado.md` e `pedidos.md`**, não copie a lista de atividades ou de chamados da fonte externa. Registre o código do item lá e o que o repositório acrescenta: classificação, estimativa aberta por parte, decisão.

## Fase 4: perguntas ao operador

Pergunte só o que o levantamento não respondeu, e mostre primeiro o que você entendeu para o operador corrigir.

1. Apresente um resumo de até dez linhas: o que o sistema faz, para quem, as fontes ligadas e o que achou de estranho.
2. Faça as perguntas em blocos de até quatro, das que mais mudam a estrutura para as que menos mudam. Sempre que der, ofereça a resposta que o repositório sugere, para o operador só confirmar.
3. Ordem dos blocos:
   - **Identidade:** cliente, responsável pelo projeto, quem responde pelo cliente.
   - **Autoridade:** existe fonte de regra externa que vence a documentação (planilha, norma, contrato)? O cliente lê este repositório?
   - **Escopo:** o que está fora do escopo; qual funcionalidade encontrada no código não deveria estar; o que falta.
   - **Contrato de trabalho:** como se classifica um pedido do cliente (correção ou escopo adicional) e em que unidade se estima.
   - **Divergências:** cada ponto em que documento e código não bateram.
   - **Estado:** o que está em andamento, aprovado ou travado que o repositório não mostra.
4. Resposta "não sei" ou "pergunte ao cliente" não trava o onboarding: fica em `po/duvidas.md` com quem deve responder.
5. Se o operador interromper, o que já foi respondido é gravado e o resto fica em `po/duvidas.md`. Chamar esta skill de novo retoma daqui.

## Fase 5: gravar e fechar

1. Aplique as respostas. O que o operador confirmou passa a `situacao: vigente` com `fonte: confirmado por <papel> em <data>`.
2. Confirme com o operador a decisão de classificação de pedidos, renomeie o arquivo de `po/decisoes/` com a data e marque como `vigente`.
3. Se houver memória local do agente para este projeto, liste o que é durável (decisão, acordo com o cliente, procedimento, armadilha de ambiente) e pergunte se pode migrar para `po/`.
4. Acrescente o ponteiro ao `CLAUDE.md` (ou `AGENTS.md`), perto do topo:

```markdown
## PO do projeto

O repositório faz o papel de PO (Adalink Agentic PO). Para dúvida sobre o que o sistema faz, o que foi combinado com o cliente, estimativas ou o que está pendente, comece por `po/README.md` e `po/estado.md`; as fontes externas estão em `po/fontes.md`. Confira no código antes de afirmar como o sistema se comporta e cite o arquivo e a situação dele. Decisão, pedido do cliente e mudança de andamento são registrados em `po/`. Valor em dinheiro e segredo não entram no repositório.
```

5. Relatório final ao operador: o ponto de partida, o que foi lido e o que não foi, quantas funcionalidades e regras foram registradas, as fontes ligadas, quantas dúvidas ficaram abertas e para quem. Se o cliente lê o repositório, lembre que tudo em `po/` fica visível para ele. Não faça commit sem a pessoa pedir.
