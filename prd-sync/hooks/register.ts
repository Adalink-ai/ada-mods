import type { EngineInterface, Register } from 'claude-code'

// PRD = arquivo de texto cujo nome comeca com "prd" (PRD.md, prd-checkout.md, PRD_v2.txt) ou
// qualquer .md/.mdx/.txt dentro de uma pasta prd/ ou prds/ (docs/prd/escopo.md).
const PRD_NAME = /^prd(?:[-_. ][^/\\]*)?\.(?:md|mdx|txt)$/i
const PRD_DIR = /^prds?$/i
const TEXT_EXT = /\.(?:md|mdx|txt)$/i

// Varredura do projeto (inicio/fim de sessao e /prd-sync now): pega o que mudou fora do Write/Edit.
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'out', 'vendor', 'coverage', 'target'])
const SCAN_DEPTH = 4
const SCAN_MAX_FILES = 50

// Um destino por projeto: { "<raiz do projeto>": "<diretorio de destino>" }.
const STORE_KEY = 'targets'
type Targets = Record<string, string>
type SyncReport = { dest: string; files: string[]; copied: string[]; failed: string[] }

const USAGE =
  'Uso: `/prd-sync set <diretorio>` | `/prd-sync status` | `/prd-sync now` | `/prd-sync unset`\n' +
  'Exemplo: `/prd-sync set C:\\Users\\voce\\Documents\\meu-projeto` ou `/prd-sync set /Users/voce/Documents/meu-projeto`'

const parts = (path: string) => path.split(/[\\/]+/).filter(p => p !== '')

export const isPrd = (path: string) => {
  const segs = parts(path)
  const name = segs.at(-1) ?? ''
  if (PRD_NAME.test(name)) return true
  return TEXT_EXT.test(name) && segs.slice(0, -1).some(s => PRD_DIR.test(s))
}

// O destino segue o estilo do caminho que o usuario deu: com "C:" ou "\" usa "\", senao "/".
const isWindowsPath = (path: string) => /^[A-Za-z]:/.test(path) || path.includes('\\')
export const isAbsolute = (path: string) => path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path)

// No Windows o disco nao diferencia maiusculas; no resto, sim.
const sameSeg = (windows: boolean) => (a: string, b: string | undefined) =>
  windows ? a.toLowerCase() === b?.toLowerCase() : a === b

const isSameDir = (a: string, b: string) => {
  const eq = sameSeg(isWindowsPath(a) || isWindowsPath(b))
  const pa = parts(a)
  const pb = parts(b)
  return pa.length === pb.length && pa.every((seg, i) => eq(seg, pb[i]))
}

// Caminho do arquivo relativo a raiz do projeto, em segmentos; fora dela, so o nome do arquivo.
export const relativeTo = (root: string, file: string) => {
  const f = parts(file)
  if (!isAbsolute(file)) return f
  const r = parts(root)
  const eq = sameSeg(isWindowsPath(root))
  const isInside = f.length > r.length && r.every((seg, i) => eq(seg, f[i]))
  return isInside ? f.slice(r.length) : f.slice(-1)
}

export const destinationFor = (dest: string, rel: string[]) => {
  const sep = isWindowsPath(dest) ? '\\' : '/'
  return `${dest.replace(/[\\/]+$/, '')}${sep}${rel.join(sep)}`
}

const cleanArg = (raw: string) => raw.trim().replace(/^(['"])(.*)\1$/, '$2').trim()
const message = (err: unknown) => String((err as Error)?.message ?? err)

async function targetsOf($: EngineInterface): Promise<Targets> {
  return ((await $.store.get(STORE_KEY)) as Targets | undefined) ?? {}
}

// Copia um arquivo do projeto para o destino; so escreve quando o conteudo mudou.
async function copyFile($: EngineInterface, root: string, dest: string, file: string) {
  const text = await $.fs.read(file)
  const target = destinationFor(dest, relativeTo(root, file))
  const current = await $.fs.read(target).catch(() => undefined)
  if (current === text) return { target, isChanged: false }
  await $.fs.write(target, text)
  return { target, isChanged: true }
}

async function scanPrds($: EngineInterface, dir: string, depth: number, found: string[]): Promise<string[]> {
  if (depth > SCAN_DEPTH || found.length >= SCAN_MAX_FILES) return found
  const entries = await $.fs.list(dir).catch(() => [])
  for (const entry of entries) {
    if (found.length >= SCAN_MAX_FILES) break
    const path = `${dir.replace(/[\\/]+$/, '')}/${entry.name}`
    if (entry.kind === 'dir') {
      if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue
      await scanPrds($, path, depth + 1, found)
    } else if (entry.kind === 'file' && isPrd(path)) {
      found.push(path)
    }
  }
  return found
}

async function syncAll($: EngineInterface, root: string): Promise<SyncReport | undefined> {
  const dest = (await targetsOf($))[root]
  if (!dest) return undefined
  const files = await scanPrds($, root, 0, [])
  const copied: string[] = []
  const failed: string[] = []
  for (const file of files) {
    try {
      if ((await copyFile($, root, dest, file)).isChanged) copied.push(file)
    } catch (err) {
      failed.push(`${file} (${message(err)})`)
    }
  }
  return { dest, files, copied, failed }
}

async function runCommand($: EngineInterface, args: string): Promise<string> {
  const sub = args.split(/\s+/)[0]?.toLowerCase() ?? ''
  const root = await $.session.root()
  const all = await targetsOf($)

  if (sub === 'set') {
    const dir = cleanArg(args.slice(3))
    if (dir === '') return USAGE
    if (!isAbsolute(dir)) return `prd-sync: use um caminho absoluto (recebi \`${dir}\`).\n${USAGE}`
    if (isSameDir(dir, root)) return 'prd-sync: o destino precisa ser fora da pasta do projeto.'
    await $.store.set(STORE_KEY, { ...all, [root]: dir })
    const r = await syncAll($, root)
    const found = r?.files.length ?? 0
    const lines = [`prd-sync: os PRDs de \`${root}\` serao copiados para \`${dir}\`.`]
    lines.push(
      found === 0
        ? 'Nenhum PRD encontrado ainda; a copia acontece quando um for criado (ex.: PRD.md ou docs/prd/*.md).'
        : `${r?.copied.length ?? 0} de ${found} PRD(s) copiado(s) agora.`,
    )
    if (r?.failed.length) lines.push(`Falharam: ${r.failed.join('; ')}`)
    return lines.join('\n')
  }

  if (sub === 'unset') {
    if (!all[root]) return 'prd-sync: este projeto nao tinha destino definido.'
    const { [root]: _removed, ...rest } = all
    await $.store.set(STORE_KEY, rest)
    return `prd-sync: copia desligada para \`${root}\` (os arquivos ja copiados ficam onde estao).`
  }

  if (sub === 'now') {
    const r = await syncAll($, root)
    if (!r) return `prd-sync: nenhum destino para este projeto.\n${USAGE}`
    const lines = [`prd-sync: ${r.files.length} PRD(s) encontrado(s), ${r.copied.length} atualizado(s) em \`${r.dest}\`.`]
    if (r.failed.length) lines.push(`Falharam: ${r.failed.join('; ')}`)
    return lines.join('\n')
  }

  if (sub === 'status' || sub === '') {
    const dest = all[root]
    if (!dest) return `prd-sync: nenhum destino para \`${root}\`.\n${USAGE}`
    const files = await scanPrds($, root, 0, [])
    const list = files.length ? files.map(f => `- ${relativeTo(root, f).join('/')}`).join('\n') : '- (nenhum PRD encontrado)'
    return `prd-sync: \`${root}\` -> \`${dest}\`\n${list}`
  }

  return USAGE
}

// Depois de um Write/Edit bem-sucedido num PRD: le o arquivo como ficou no disco e copia.
async function afterWrite($: EngineInterface, file: string) {
  if (!isPrd(file)) return
  const root = await $.session.root()
  const dest = (await targetsOf($))[root]
  if (!dest) return
  try {
    const { target, isChanged } = await copyFile($, root, dest, file)
    if (isChanged) $.ui.status(`prd-sync: ${target}`)
  } catch (err) {
    $.ui.toast(`prd-sync: nao consegui copiar ${file} (${message(err)})`)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    // Depois de next(e), erros ficam aqui dentro: um .catch que chamasse next(e) repetiria o evento.
    try {
      await $.command.register({
        name: 'prd-sync',
        description: 'PRD sync: define o diretorio que recebe a copia do PRD do projeto',
        argumentHint: 'set <dir> | status | now | unset',
      })
      const r = await syncAll($, await $.session.root())
      if (r && r.copied.length > 0) $.ui.toast(`prd-sync: ${r.copied.length} PRD(s) atualizado(s) em ${r.dest}`)
    } catch (err) {
      $.ui.log(`prd-sync: session.start ${message(err)}`, { to: 'debug' })
    }
    return started
  })

  on('session.end', async ($, e, next) => {
    await syncAll($, await $.session.root()).catch(() => undefined)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'prd-sync' }, async ($, e) => ({ text: await runCommand($, e.args.trim()) }))

  // Uma falha na copia avisa e nunca muda o resultado da ferramenta.
  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const result = await next(e)
    if (!('deny' in result && result.deny !== undefined) && !result.isError) await afterWrite($, e.file_path).catch(() => undefined)
    return result
  })

  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const result = await next(e)
    if (!('deny' in result && result.deny !== undefined) && !result.isError) await afterWrite($, e.file_path).catch(() => undefined)
    return result
  })
}
