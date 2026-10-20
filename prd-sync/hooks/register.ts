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

// O destino, do mais especifico ao mais geral: o do projeto (/prd-sync set <dir> --projeto), o do
// usuario (/prd-sync set <dir>) e o padrao da empresa: PRD_SYNC_DEFAULT_DIR (o admin poe em `env`
// nas managed settings, que o usuario nao sobrescreve) ou, sem ela, a opcao defaultDir do mod.
const PROJECTS_KEY = 'targets'
const USER_KEY = 'userDir'
type Targets = Record<string, string>
type Source = 'projeto' | 'usuario' | 'empresa'
type Destination = { dir: string; source: Source }
type SyncReport = { dest: Destination; files: string[]; copied: string[]; failed: string[] }

const SOURCE_LABEL: Record<Source, string> = {
  projeto: 'definido para este projeto',
  usuario: 'definido por voce para todos os projetos',
  empresa: 'padrao da empresa',
}

const USAGE =
  'Uso: `/prd-sync set <diretorio> [--projeto]` | `/prd-sync status` | `/prd-sync now` | `/prd-sync unset [--projeto]`\n' +
  'Sem `--projeto` o diretorio vale para todos os seus projetos; com `--projeto`, so para este.\n' +
  'Exemplo: `/prd-sync set ~/Documents/projetos` ou `/prd-sync set C:\\Users\\voce\\Documents\\projetos`'

const parts = (path: string) => path.split(/[\\/]+/).filter(p => p !== '')

export const isPrd = (path: string) => {
  const segs = parts(path)
  const name = segs.at(-1) ?? ''
  if (PRD_NAME.test(name)) return true
  return TEXT_EXT.test(name) && segs.slice(0, -1).some(s => PRD_DIR.test(s))
}

// "Meu Projeto (v2)" -> "meu-projeto-v2"; acentos viram a letra sem acento.
export const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

// Nome do arquivo no destino, com o slug da pasta do projeto: PRD.md -> prd-<slug>.md,
// prd-checkout.md -> prd-<slug>-checkout.md, docs/prd/api/escopo.md -> prd-<slug>-api-escopo.md.
export const slugName = (root: string, file: string) => {
  const project = slugify(parts(root).at(-1) ?? '') || 'projeto'
  const segs = relativeTo(root, file)
  const name = segs.at(-1) ?? ''
  const ext = (name.match(/\.([^.]+)$/)?.[1] ?? 'md').toLowerCase()
  const stem = name.replace(/\.[^.]+$/, '')
  let rest: string
  if (PRD_NAME.test(name)) {
    rest = stem.replace(/^prd/i, '')
  } else {
    const at = segs.findIndex(s => PRD_DIR.test(s))
    rest = [...segs.slice(at + 1, -1), stem].join('-')
  }
  const suffix = slugify(rest)
  return `prd-${project}${suffix ? `-${suffix}` : ''}.${ext}`
}

// O destino segue o estilo do caminho: com "C:" ou "\" usa "\", senao "/".
const isWindowsPath = (path: string) => /^[A-Za-z]:/.test(path) || path.includes('\\')
export const isAbsolute = (path: string) => path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path)

// O admin escreve um caminho que vale para todo mundo: ~, $HOME, ${HOME} e %USERPROFILE% viram a
// pasta do usuario de cada maquina.
export const expandHome = (path: string, home: string | undefined) => {
  if (!home) return path
  const h = home.replace(/[\\/]+$/, '')
  return path
    .replace(/^~(?=$|[\\/])/, h)
    .replace(/^(?:\$HOME|\$\{HOME\}|%USERPROFILE%|%HOMEPATH%)(?=$|[\\/])/i, h)
}

// No Windows o disco nao diferencia maiusculas; no resto, sim.
const sameSeg = (windows: boolean) => (a: string, b: string | undefined) =>
  windows ? a.toLowerCase() === b?.toLowerCase() : a === b

// `inner` e `outer` ou fica dentro dele.
const isWithin = (inner: string, outer: string) => {
  const eq = sameSeg(isWindowsPath(inner) || isWindowsPath(outer))
  const pi = parts(inner)
  const po = parts(outer)
  return pi.length >= po.length && po.every((seg, i) => eq(seg, pi[i]))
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

export const destinationFor = (dir: string, name: string) => {
  const sep = isWindowsPath(dir) ? '\\' : '/'
  return `${dir.replace(/[\\/]+$/, '')}${sep}${name}`
}

const cleanArg = (raw: string) => raw.trim().replace(/^(['"])(.*)\1$/, '$2').trim()
const message = (err: unknown) => String((err as Error)?.message ?? err)

async function homeOf($: EngineInterface) {
  return (await $.env.get('HOME')) || (await $.env.get('USERPROFILE'))
}

async function projectTargets($: EngineInterface): Promise<Targets> {
  return ((await $.store.get(PROJECTS_KEY)) as Targets | undefined) ?? {}
}

async function resolveDestination($: EngineInterface, root: string, companyDir: string): Promise<Destination | undefined> {
  const project = (await projectTargets($))[root]
  if (project) return { dir: project, source: 'projeto' }
  const user = (await $.store.get(USER_KEY)) as string | undefined
  if (user) return { dir: user, source: 'usuario' }
  const company = ((await $.env.get('PRD_SYNC_DEFAULT_DIR')) ?? '').trim() || companyDir.trim()
  if (company === '') return undefined
  const dir = expandHome(company, await homeOf($))
  // Um padrao que nao virou caminho absoluto (ex.: ~ sem HOME) nao e usado.
  return isAbsolute(dir) ? { dir, source: 'empresa' } : undefined
}

// Copia um PRD do projeto para o destino; so escreve quando o conteudo mudou.
async function copyFile($: EngineInterface, root: string, dir: string, file: string) {
  const text = await $.fs.read(file)
  const target = destinationFor(dir, slugName(root, file))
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

async function syncAll($: EngineInterface, root: string, companyDir: string): Promise<SyncReport | undefined> {
  const dest = await resolveDestination($, root, companyDir)
  // O destino dentro do proprio projeto copiaria o PRD para dentro dele mesmo.
  if (!dest || isWithin(dest.dir, root)) return undefined
  const files = await scanPrds($, root, 0, [])
  const copied: string[] = []
  const failed: string[] = []
  for (const file of files) {
    try {
      if ((await copyFile($, root, dest.dir, file)).isChanged) copied.push(file)
    } catch (err) {
      failed.push(`${file} (${message(err)})`)
    }
  }
  return { dest, files, copied, failed }
}

const describe = (dest: Destination) => `\`${dest.dir}\` (${SOURCE_LABEL[dest.source]})`

const syncLines = (r: SyncReport | undefined) => {
  if (!r) return []
  const lines = [
    r.files.length === 0
      ? 'Nenhum PRD encontrado ainda; a copia acontece quando um for criado (ex.: PRD.md ou docs/prd/*.md).'
      : `${r.copied.length} de ${r.files.length} PRD(s) atualizado(s) agora.`,
  ]
  if (r.failed.length) lines.push(`Falharam: ${r.failed.join('; ')}`)
  return lines
}

async function runCommand($: EngineInterface, args: string, companyDir: string): Promise<string> {
  const isProject = /(?:^|\s)--projeto(?=\s|$)/.test(args)
  const rest = args.replace(/(?:^|\s)--projeto(?=\s|$)/, ' ').trim()
  const sub = rest.split(/\s+/)[0]?.toLowerCase() ?? ''
  const root = await $.session.root()
  const projects = await projectTargets($)

  if (sub === 'set') {
    const raw = cleanArg(rest.slice(3))
    if (raw === '') return USAGE
    const dir = expandHome(raw, await homeOf($))
    if (!isAbsolute(dir)) return `prd-sync: use um caminho absoluto (recebi \`${raw}\`).\n${USAGE}`
    if (isWithin(dir, root)) return 'prd-sync: o destino precisa ser fora da pasta do projeto.'
    if (isProject) await $.store.set(PROJECTS_KEY, { ...projects, [root]: dir })
    else await $.store.set(USER_KEY, dir)
    const scope = isProject ? `os PRDs de \`${root}\`` : 'os PRDs de todos os seus projetos'
    const lines = [`prd-sync: ${scope} vao para \`${dir}\`.`]
    if (!isProject && projects[root]) lines.push(`Este projeto continua indo para \`${projects[root]}\` (\`/prd-sync unset --projeto\` desfaz).`)
    lines.push(...syncLines(await syncAll($, root, companyDir)))
    return lines.join('\n')
  }

  if (sub === 'unset') {
    if (isProject) {
      if (!projects[root]) return 'prd-sync: este projeto nao tinha destino proprio.'
      const { [root]: _removed, ...others } = projects
      await $.store.set(PROJECTS_KEY, others)
    } else {
      if ((await $.store.get(USER_KEY)) === undefined) return 'prd-sync: voce nao tinha definido um diretorio; nada mudou.'
      await $.store.delete(USER_KEY)
    }
    const dest = await resolveDestination($, root, companyDir)
    const now = dest ? `Agora: ${describe(dest)}.` : 'Agora nao ha destino: nada sera copiado.'
    return `prd-sync: destino removido (os arquivos ja copiados ficam onde estao). ${now}`
  }

  if (sub === 'now') {
    const r = await syncAll($, root, companyDir)
    if (!r) return `prd-sync: nenhum destino valido para este projeto.\n${USAGE}`
    return [`prd-sync: destino ${describe(r.dest)}.`, ...syncLines(r)].join('\n')
  }

  if (sub === 'status' || sub === '') {
    const dest = await resolveDestination($, root, companyDir)
    if (!dest) return `prd-sync: nenhum destino definido (nem padrao da empresa).\n${USAGE}`
    const files = await scanPrds($, root, 0, [])
    const list = files.length
      ? files.map(f => `- ${relativeTo(root, f).join('/')} -> ${slugName(root, f)}`).join('\n')
      : '- (nenhum PRD encontrado)'
    return `prd-sync: destino ${describe(dest)}\n${list}`
  }

  return USAGE
}

// Depois de um Write/Edit bem-sucedido num PRD: le o arquivo como ficou no disco e copia.
async function afterWrite($: EngineInterface, file: string, companyDir: string) {
  if (!isPrd(file)) return
  const root = await $.session.root()
  const dest = await resolveDestination($, root, companyDir)
  if (!dest || isWithin(dest.dir, root)) return
  try {
    const { target, isChanged } = await copyFile($, root, dest.dir, file)
    if (isChanged) $.ui.status(`prd-sync: ${target}`)
  } catch (err) {
    $.ui.toast(`prd-sync: nao consegui copiar ${file} (${message(err)})`)
  }
}

export const register: Register = (on, options) => {
  const companyDir = String(options.defaultDir ?? '')

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    // Depois de next(e), erros ficam aqui dentro: um .catch que chamasse next(e) repetiria o evento.
    try {
      await $.command.register({
        name: 'prd-sync',
        description: 'PRD sync: diretorio que recebe a copia do PRD (prd-<projeto>.md)',
        argumentHint: 'set <dir> [--projeto] | status | now | unset [--projeto]',
      })
      const r = await syncAll($, await $.session.root(), companyDir)
      if (r && r.copied.length > 0) $.ui.toast(`prd-sync: ${r.copied.length} PRD(s) atualizado(s) em ${r.dest.dir}`)
    } catch (err) {
      $.ui.log(`prd-sync: session.start ${message(err)}`, { to: 'debug' })
    }
    return started
  })

  on('session.end', async ($, e, next) => {
    await syncAll($, await $.session.root(), companyDir).catch(() => undefined)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'prd-sync' }, async ($, e) => ({ text: await runCommand($, e.args.trim(), companyDir) }))

  // Uma falha na copia avisa e nunca muda o resultado da ferramenta.
  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const result = await next(e)
    if (!('deny' in result && result.deny !== undefined) && !result.isError) await afterWrite($, e.file_path, companyDir).catch(() => undefined)
    return result
  })

  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const result = await next(e)
    if (!('deny' in result && result.deny !== undefined) && !result.isError) await afterWrite($, e.file_path, companyDir).catch(() => undefined)
    return result
  })
}
