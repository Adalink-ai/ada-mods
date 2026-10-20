# prd-sync

Mod do Claude Code que mantém uma cópia do PRD de cada projeto num diretório central: uma pasta de documentos, um drive sincronizado, um repositório de PRDs. O PRD continua na pasta do projeto; o mod só espelha, com o nome `prd-<pasta-do-projeto>.md`.

## Instalar

No terminal, em uma sessão do Claude Code:

```
/plugin install prd-sync --marketplace Adalink-ai/ada-mods
```

## Setup pelo admin (para toda a empresa)

Passo a passo para macOS, Windows e Linux, e o que o usuário pode mudar: [INSTALACAO.md](./INSTALACAO.md).

Com as [managed settings](https://code.claude.com/docs/en/managed-settings) do Claude Code o admin instala o mod em todas as máquinas e define o diretório padrão. Nenhum usuário precisa rodar comando algum.

```json
{
  "extraKnownMarketplaces": {
    "ada-mods": { "source": { "source": "github", "repo": "Adalink-ai/ada-mods" }, "autoUpdate": true }
  },
  "enabledPlugins": { "prd-sync@ada-mods": true },
  "env": { "PRD_SYNC_DEFAULT_DIR": "~/Documents/projetos" }
}
```

- `extraKnownMarketplaces` + `enabledPlugins` instalam e ligam o mod no início da próxima sessão de cada usuário, e o usuário não consegue desligá-lo ([docs](https://code.claude.com/docs/en/plugins/org)).
- `PRD_SYNC_DEFAULT_DIR` é o diretório padrão. Use `~` para que valha a pasta de cada usuário. Uma chave das managed settings não é sobrescrita pelas settings do usuário; ele ainda pode trocar o destino dele com `/prd-sync set`, que tem prioridade sobre o padrão.
- Entrega: console do claude.ai (Organization settings > Claude Code > Managed settings), MDM, ou o arquivo `managed-settings.json` em:
  - macOS: `/Library/Application Support/ClaudeCode/managed-settings.json`
  - Windows: `C:\Program Files\ClaudeCode\managed-settings.json`
  - Linux/WSL: `/etc/claude-code/managed-settings.json`
- O repositório do marketplace precisa ser legível por cada usuário (se for privado, cada um precisa de acesso de leitura no GitHub).

Sem managed settings, cada usuário também pode definir o padrão na opção **Diretório padrão** (`defaultDir`) do mod, no `/config`. Se as duas existirem, `PRD_SYNC_DEFAULT_DIR` vence.

## Para onde vai o PRD

O destino é escolhido nesta ordem, do mais específico ao mais geral:

| Nível | Como define | Vale para |
|---|---|---|
| Projeto | `/prd-sync set <dir> --projeto` | só o projeto atual |
| Usuário | `/prd-sync set <dir>` | todos os projetos do usuário |
| Empresa | `PRD_SYNC_DEFAULT_DIR` nas managed settings (ou a opção `defaultDir`) | todos os usuários e projetos |

Sem nenhum dos três, nada é copiado. `/prd-sync unset` (com ou sem `--projeto`) remove aquele nível e volta para o de cima.

Os caminhos aceitam `~`, `$HOME` e `%USERPROFILE%` para a pasta do usuário, o que deixa o admin usar um único valor para todos: `~/Documents/projetos` vira `/Users/ana/Documents/projetos` no macOS e `C:\Users\ana\Documents\projetos` no Windows.

## Nome do arquivo no destino

Todos os PRDs vão para o mesmo diretório; o nome leva o slug da pasta do projeto (minúsculas, sem acento, `-` no lugar de espaço e símbolos):

| No projeto `My Project/` | No destino |
|---|---|
| `PRD.md` | `prd-my-project.md` |
| `docs/PRD-checkout.md` | `prd-my-project-checkout.md` |
| `PRD_v2.txt` | `prd-my-project-v2.txt` |
| `docs/prd/api/escopo.md` | `prd-my-project-api-escopo.md` |

Conta como PRD: arquivo cujo nome começa com `prd` (`.md`, `.mdx` ou `.txt`) e qualquer `.md`/`.mdx`/`.txt` dentro de uma pasta `prd/` ou `prds/`.

## Comandos

| Comando | Efeito |
|---|---|
| `/prd-sync status` | Mostra o destino em uso (e de qual nível vem) e cada PRD com o nome que recebe no destino. |
| `/prd-sync set <dir> [--projeto]` | Troca o destino do usuário (ou só do projeto) e já copia. Aspas para caminhos com espaço. |
| `/prd-sync unset [--projeto]` | Remove o destino daquele nível; os arquivos já copiados ficam. |
| `/prd-sync now` | Força a sincronização agora. |

## Quando copia

- logo depois de cada `Write`/`Edit` do Claude em um PRD;
- no início e no fim de cada sessão (pega edições feitas fora do Claude, no editor ou via `Bash`);
- em `/prd-sync set` e `/prd-sync now`.

Só reescreve o arquivo de destino quando o conteúdo mudou. Uma falha na cópia (pasta sem permissão, disco desconectado) mostra um aviso e nunca bloqueia a edição.

## Limites

- **Colisão de nomes:** duas pastas de projeto com o mesmo nome (ex.: `cliente-a/app` e `cliente-b/app`) gravam no mesmo `prd-app.md`. Use `--projeto` em um deles.
- **Só texto:** PRDs em `.docx`/`.pdf` não são copiados.
- **Mão única:** projeto → destino. Uma edição feita direto no destino é sobrescrita na próxima cópia daquele arquivo.
- **Arquivo apagado ou renomeado** no projeto não é apagado no destino.
- **Varredura** de até 4 níveis de pasta e 50 PRDs, ignorando pastas ocultas, `node_modules`, `dist`, `build`, `out`, `vendor`, `coverage` e `target`.
- Um padrão com `~` numa máquina sem `HOME`/`USERPROFILE` é ignorado (nada é copiado até um `/prd-sync set`).

## Desenvolvimento

```bash
claude plugin validate .
claude plugin test .
claude --plugin-dir .
```
