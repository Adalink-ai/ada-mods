# prd-sync: instalação e uso

Este guia tem duas partes:

1. **Administrador da máquina:** instala o mod para todos os usuários do computador e define para onde os PRDs vão.
2. **Usuário:** confere se está funcionando e, se quiser, troca o destino só para ele.

O resultado: em todo projeto em que o Claude Code criar ou editar um PRD, uma cópia vai para o diretório padrão com o nome `prd-<pasta-do-projeto>.md` (ex.: `~/Documents/projetos/prd-loja-virtual.md`).

---

## 1. Administrador da máquina

O Claude Code lê um arquivo de **managed settings** (configurações gerenciadas) que vale para todos os usuários do computador e que o usuário não consegue sobrescrever. Basta colocar nele três coisas:

- onde está o marketplace (`Adalink-ai/ada-mods`);
- que o mod `prd-sync` fica sempre ligado;
- o diretório padrão (`PRD_SYNC_DEFAULT_DIR`).

### Conteúdo do arquivo

```json
{
  "extraKnownMarketplaces": {
    "ada-mods": {
      "source": { "source": "github", "repo": "Adalink-ai/ada-mods" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": {
    "prd-sync@ada-mods": true
  },
  "env": {
    "PRD_SYNC_DEFAULT_DIR": "~/Documents/projetos"
  }
}
```

Troque `~/Documents/projetos` pelo diretório da empresa. O `~` vira a pasta de cada usuário (`/Users/ana` no macOS, `C:\Users\ana` no Windows), então o mesmo arquivo serve para todos. Se preferir um caminho fixo e compartilhado, use o caminho absoluto (ex.: `/Volumes/Projetos/prds` ou `D:\Projetos\prds`).

> **Já existe um `managed-settings.json` na máquina?** Não substitua o arquivo, que pode ter outras políticas da empresa. Grave o JSON acima como um arquivo separado dentro da pasta `managed-settings.d/` ao lado dele, como nos passos abaixo; o Claude Code junta os dois.

### macOS

No Terminal, com uma conta de administrador:

```bash
sudo mkdir -p "/Library/Application Support/ClaudeCode/managed-settings.d"
sudo nano "/Library/Application Support/ClaudeCode/managed-settings.d/prd-sync.json"
```

Cole o JSON, salve (`Ctrl+O`, `Enter`) e saia (`Ctrl+X`). Depois confira:

```bash
cat "/Library/Application Support/ClaudeCode/managed-settings.d/prd-sync.json"
```

### Windows

Abra o **PowerShell como Administrador** (botão direito > *Executar como administrador*):

```powershell
New-Item -ItemType Directory -Force "C:\Program Files\ClaudeCode\managed-settings.d" | Out-Null
notepad "C:\Program Files\ClaudeCode\managed-settings.d\prd-sync.json"
```

Cole o JSON no Bloco de Notas e salve. Depois confira:

```powershell
Get-Content "C:\Program Files\ClaudeCode\managed-settings.d\prd-sync.json"
```

> Use `C:\Program Files\ClaudeCode`. O caminho antigo `C:\ProgramData\ClaudeCode` não é mais lido.
>
> Se a pasta *Documentos* dos usuários estiver no OneDrive, `~/Documents` pode não ser a pasta que eles abrem no Explorer. Nesse caso use `~/OneDrive/Documents/projetos` (ou o nome da pasta do OneDrive da empresa).

### Linux / WSL

```bash
sudo mkdir -p /etc/claude-code/managed-settings.d
sudo nano /etc/claude-code/managed-settings.d/prd-sync.json
```

### Muitas máquinas de uma vez

Em vez de editar máquina por máquina, o mesmo JSON pode ser distribuído:

- pelo **console do claude.ai**: *Organization settings > Claude Code > Managed settings* (exige papel de Owner);
- por **MDM**: no macOS, o domínio de preferências `com.anthropic.claudecode`; no Windows, o JSON como texto no registro em `HKLM\SOFTWARE\Policies\ClaudeCode`, valor `Settings`.

### O que acontece depois

Na **próxima sessão** de cada usuário, o Claude Code registra o marketplace, instala o `prd-sync` e o mantém ligado. Sessões abertas antes da mudança precisam ser reiniciadas.

O repositório `Adalink-ai/ada-mods` precisa ser legível pelo usuário. Se for privado, cada um precisa de acesso de leitura no GitHub.

### Para remover

Apague o arquivo `prd-sync.json`. Para bloquear o mod em todas as máquinas, troque `true` por `false` em `"prd-sync@ada-mods"`.

---

## 2. Usuário

### Conferir

Abra o Claude Code dentro de um projeto e digite:

```
/prd-sync status
```

A resposta mostra o destino e de onde ele vem, e a lista de PRDs do projeto com o nome que cada um recebe:

```
prd-sync: destino `/Users/ana/Documents/projetos` (padrao da empresa)
- PRD.md -> prd-loja-virtual.md
- docs/prd/checkout.md -> prd-loja-virtual-checkout.md
```

A partir daí não há nada a fazer: a cópia é atualizada sozinha sempre que o Claude cria ou edita um PRD, e também no início e no fim de cada sessão.

**Conta como PRD:** arquivo cujo nome começa com `prd` (`PRD.md`, `prd-checkout.md`) ou qualquer `.md`/`.txt` dentro de uma pasta `prd/` ou `prds/`.

### Trocar o destino (só para você)

O padrão da empresa vale até você escolher outro. Para mandar os PRDs de **todos os seus projetos** para outro lugar:

```
/prd-sync set ~/Dropbox/prds
/prd-sync set "C:\Users\ana\OneDrive\Meus PRDs"
```

Para trocar **só o projeto atual** (os outros continuam no destino anterior):

```
/prd-sync set ~/clientes/acme --projeto
```

O `set` já copia os PRDs existentes para o novo lugar. Use aspas quando o caminho tiver espaço.

### Voltar ao padrão

```
/prd-sync unset --projeto    # este projeto volta ao seu destino (ou ao da empresa)
/prd-sync unset              # você volta ao padrão da empresa
```

Os arquivos já copiados continuam onde estão; o mod nunca apaga nada no destino.

### Forçar uma cópia agora

```
/prd-sync now
```

Útil depois de editar o PRD fora do Claude Code, no editor.

### Qual destino vale

Do mais específico ao mais geral:

| Nível | Definido por | Comando |
|---|---|---|
| Projeto | você | `/prd-sync set <dir> --projeto` |
| Usuário | você | `/prd-sync set <dir>` |
| Empresa | administrador | `PRD_SYNC_DEFAULT_DIR` nas managed settings |

### Sem administrador (instalação individual)

Se a empresa não usa managed settings, qualquer usuário pode instalar sozinho no terminal:

```
/plugin install prd-sync --marketplace Adalink-ai/ada-mods
```

e depois definir o destino com `/prd-sync set <dir>` ou na opção **Diretório padrão** do mod, no `/config`.

### Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `/prd-sync` não existe | O mod não está instalado ou a sessão é anterior à instalação: feche e abra o Claude Code. Confira em `/plugin`. |
| `nenhum destino definido` | O arquivo do administrador não foi lido (caminho ou JSON errado) e você não usou `/prd-sync set`. |
| Aviso `nao consegui copiar` | Sem permissão de escrita no destino, ou disco/pasta de rede desconectado. A edição do PRD não é afetada. |
| Dois projetos sobrescrevem o mesmo arquivo | As pastas dos projetos têm o mesmo nome (ex.: `cliente-a/app` e `cliente-b/app`). Use `--projeto` em um deles. |
| PRD em `.docx` ou `.pdf` não é copiado | O mod copia só arquivos de texto (`.md`, `.mdx`, `.txt`). |
