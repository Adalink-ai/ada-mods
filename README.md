# ada-mods

Mods do [Claude Code](https://claude.com/claude-code) mantidos pela Adalink. Este repositório é um *marketplace*: cada pasta na raiz é um mod que se instala com uma linha, sem zip e sem copiar arquivos.

| Mod | O que faz |
| --- | --- |
| [`model-router`](./model-router) | Classifica cada prompt e roteia o turno para Haiku, Sonnet ou Opus. `/router` fixa um modelo. |
| [`adaflow-guard`](./adaflow-guard) | Guardrail que impede vazar o app token do Adaflow para o browser, o código-fonte ou o transcript. |
| [`adaflow-governance`](./adaflow-governance) | Registra a atividade do Claude Code na trilha de auditoria do Adaflow (só metadados). `/adaflow login` conecta pelo navegador. |
| [`prd-sync`](./prd-sync) | Mantém uma cópia do PRD de cada projeto como `prd-<projeto>.md` num diretório padrão definido pelo admin; `/prd-sync set <dir>` troca o destino. |
| [`adalink-agentic-po`](./adalink-agentic-po) | Adalink Agentic PO: o repositório faz o papel de PO. Estrutura fixa de conhecimento em `po/` e skills para responder dúvidas do projeto, registrar decisões e pedidos e auditar a documentação. |

## Instalar

Há três formas. Em todas, o mod fica no escopo *user* e vale para o terminal, para a aba Code do app desktop (sessões locais) e para o VS Code.

### Conta pessoal: pelo terminal, sem abrir sessão

Serve para quem usa o Claude Code no terminal e para quem usa só o app desktop. Roda-se uma vez, no terminal do sistema:

```bash
claude plugin marketplace add Adalink-ai/ada-mods
claude plugin install adalink-agentic-po@ada-mods
```

O primeiro comando cadastra este marketplace (só na primeira vez). No segundo, troque `adalink-agentic-po` pelo mod que quiser; o `@ada-mods` é o nome do marketplace.

Para atualizar depois: `claude plugin marketplace update ada-mods` e `claude plugin update adalink-agentic-po@ada-mods`.

### Conta pessoal: de dentro de uma sessão no terminal

```
/plugin install model-router --marketplace Adalink-ai/ada-mods
```

O Claude Code pergunta `Add marketplace?` (responda `y`), depois o escopo (o primeiro, *user*, vale para todas as sessões) e, se o mod tiver opções, mostra a tela de configuração. Ao final aparece `Installed model-router. Plugin is now active.` e os hooks já valem na sessão atual.

> O comando `/plugin install` só existe no terminal. O campo de chat da aba Code do app desktop responde que ele não está disponível. Quem usa só o desktop instala pelos dois comandos acima; depois de cadastrado o marketplace, o botão **+** ao lado do campo de prompt (**Add plugins**) também lista os mods.

### Contas Team e Enterprise: managed settings

O dono da organização instala os mods para todos de uma vez, e ninguém precisa rodar comando. No console do claude.ai, em **Organization settings > Claude Code > Managed settings**:

```json
{
  "extraKnownMarketplaces": {
    "ada-mods": { "source": { "source": "github", "repo": "Adalink-ai/ada-mods" }, "autoUpdate": true }
  },
  "enabledPlugins": {
    "adalink-agentic-po@ada-mods": true
  }
}
```

Os mods são instalados no início da próxima sessão de cada pessoa, no terminal e no desktop. Mais detalhes, incluindo a entrega por arquivo ou MDM, em [`prd-sync/INSTALACAO.md`](./prd-sync/INSTALACAO.md).

## Estrutura do repositório

```
ada-mods/
├── .claude-plugin/
│   └── marketplace.json     # lista os mods deste marketplace
└── model-router/            # um mod = uma pasta
    ├── .claude-plugin/plugin.json   # nome, versão, userConfig
    ├── hooks/               # hooks.json + register.ts
    ├── types/index.d.ts     # contrato do estado do mod (quando usa $.state)
    └── tests/               # *.test.ts, rodados por `claude plugin test`
```

Para adicionar um mod novo: crie a pasta, registre-a em `plugins` no `marketplace.json` (`"source": "./<pasta>"`) e rode `claude plugin validate .` na raiz.

## Desenvolver

```bash
claude plugin validate .                 # marketplace + manifesto + hooks
claude plugin test model-router          # testes do mod
claude --plugin-dir ./model-router       # roda o mod direto da pasta, sem instalar
```

Para o `tsc`, o Claude Code gera os tipos da API em `<mod>/.claude-plugin/types/` na primeira vez que o mod carrega (essa pasta está no `.gitignore`); depois disso, `tsc -p model-router` funciona.
