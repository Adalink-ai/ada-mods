# prd-sync

Mod do Claude Code que mantém uma cópia do PRD do projeto em um diretório escolhido pelo usuário (uma pasta de documentos, um drive sincronizado, um repositório de PRDs). O PRD continua na pasta do projeto; o mod só espelha.

## Instalar

No terminal, em uma sessão do Claude Code:

```
/plugin install prd-sync --marketplace Adalink-ai/ada-mods
```

## Usar

Dentro do projeto, defina o destino uma vez (vale só para este projeto e fica salvo entre sessões):

```
/prd-sync set C:\Users\voce\Documents\meu-projeto
/prd-sync set /Users/voce/Documents/meu-projeto
```

| Comando | Efeito |
|---|---|
| `/prd-sync set <dir>` | Define o destino do projeto atual e já copia os PRDs existentes. Caminho absoluto; aspas são aceitas para caminhos com espaço. |
| `/prd-sync status` | Mostra o destino e os PRDs encontrados. |
| `/prd-sync now` | Força a sincronização agora. |
| `/prd-sync unset` | Desliga a cópia para o projeto atual (o que já foi copiado fica). |

### O que conta como PRD

- arquivo cujo nome começa com `prd`: `PRD.md`, `prd-checkout.md`, `PRD_v2.txt`
- qualquer `.md`, `.mdx` ou `.txt` dentro de uma pasta `prd/` ou `prds/` (ex.: `docs/prd/escopo.md`)

A estrutura de pastas é mantida no destino: `docs/prd/escopo.md` vira `<destino>/docs/prd/escopo.md`.

### Quando copia

- logo depois de cada `Write`/`Edit` do Claude em um PRD;
- no início e no fim de cada sessão (pega edições feitas fora do Claude, no editor ou via `Bash`);
- em `/prd-sync set` e `/prd-sync now`.

Só reescreve o arquivo de destino quando o conteúdo mudou. Uma falha na cópia (pasta sem permissão, disco desconectado) mostra um aviso e nunca bloqueia a edição.

## Limites

- **Só texto:** PRDs em `.docx`/`.pdf` não são copiados.
- **Mão única:** projeto → destino. Uma edição feita direto no destino é sobrescrita na próxima cópia daquele arquivo.
- **Arquivo apagado ou renomeado** no projeto não é apagado no destino.
- **Varredura** de até 4 níveis de pasta e 50 PRDs, ignorando pastas ocultas, `node_modules`, `dist`, `build`, `out`, `vendor`, `coverage` e `target`.
- O destino é guardado por raiz do projeto: mover a pasta do projeto exige um novo `/prd-sync set`.

## Desenvolvimento

```bash
claude plugin validate .
claude plugin test .
claude --plugin-dir .
```
