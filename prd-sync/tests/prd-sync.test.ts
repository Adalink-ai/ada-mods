import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { destinationFor, expandHome, isPrd, relativeTo, slugName, slugify } from '../hooks/register'

const ROOT = '/repo/my-project'
const COMPANY = { options: { defaultDir: '~/Documents/projects' } }

// O mundo abaixo do plugin: um disco em memoria, o store, o HOME, a raiz do projeto e a propria ferramenta.
const world = (
  on: On,
  opts: { files?: Record<string, string>; store?: Record<string, unknown>; failWrite?: boolean; home?: string; env?: Record<string, string> } = {},
) => {
  const files: Record<string, string> = { ...(opts.files ?? {}) }
  const store: Record<string, unknown> = { ...(opts.store ?? {}) }
  const writes: string[] = []
  const toasts: string[] = []
  const ran: string[] = []
  mock.env(on, { ...(opts.home === '' ? {} : { HOME: opts.home ?? '/Users/ana' }), ...(opts.env ?? {}) })
  on('fs.read', (_$, e) => {
    const text = files[e.path]
    if (text === undefined) throw new Error(`ENOENT ${e.path}`)
    return { value: text } as never
  })
  on('fs.write', (_$, e) => {
    if (opts.failWrite) throw new Error('EACCES')
    files[e.path] = e.text
    writes.push(e.path)
    return { value: undefined } as never
  })
  on('fs.list', (_$, e) => {
    const dir = (e.path ?? ROOT).replace(/\/$/, '')
    const names = new Map<string, 'file' | 'dir'>()
    for (const p of Object.keys(files)) {
      if (!p.startsWith(`${dir}/`)) continue
      const [head, ...rest] = p.slice(dir.length + 1).split('/')
      names.set(head!, rest.length ? 'dir' : 'file')
    }
    return { value: [...names].map(([name, kind]) => ({ name, kind, size: 0, mtimeMs: 0, isLink: false })) } as never
  })
  on('store.get', (_$, e) => ({ value: store[e.key] }) as never)
  on('store.set', (_$, e) => {
    store[e.key] = JSON.parse(JSON.stringify(e.value))
    return { value: undefined } as never
  })
  on('store.delete', (_$, e) => {
    delete store[e.key]
    return { value: undefined } as never
  })
  on('session.root', () => ({ value: ROOT }) as never)
  on('command.register', (_$, e) => ({ value: { command: e.name } }) as never)
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('ui.toast', (_$, e) => {
    toasts.push(String((e as { text?: string }).text ?? ''))
    return { value: undefined } as never
  })
  on('ui.status', () => ({ value: undefined }) as never)
  on('ui.log', () => ({ value: undefined }) as never)
  // A ferramenta "de verdade": Write grava no disco em memoria; Edit troca old_string por new_string.
  on('tool.call', (_$, e: any) => {
    ran.push(e.tool)
    if (e.tool === 'Write') files[e.file_path] = e.content
    if (e.tool === 'Edit') files[e.file_path] = (files[e.file_path] ?? '').replace(e.old_string, e.new_string)
    return { result: {} as never, text: 'ok' }
  })
  return { files, store, writes, toasts, ran }
}

const run = async ($: any, args: string) => (await $.command.run({ command: 'prd-sync', args })).text as string
const write = ($: any, file_path: string, content: string) => $.tool.call({ tool: 'Write', file_path, content })
const edit = ($: any, file_path: string, old_string: string, new_string: string) =>
  $.tool.call({ tool: 'Edit', file_path, old_string, new_string })
const start = ($: any) => $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true } as never)

test('reconhece PRDs pelo nome e pela pasta', () => {
  for (const p of ['/r/PRD.md', '/r/prd.md', '/r/docs/PRD-checkout.md', '/r/PRD_v2.txt', '/r/docs/prd/escopo.md', '/r/prds/a.mdx'])
    expect(isPrd(p)).toBe(true)
  for (const p of ['/r/README.md', '/r/src/prd.ts', '/r/product.md', '/r/prd/logo.png', '/r/approved.md'])
    expect(isPrd(p)).toBe(false)
})

test('nome no destino leva o slug da pasta do projeto', () => {
  expect(slugify('Meu Projeto (v2) São Paulo')).toBe('meu-projeto-v2-sao-paulo')
  expect(slugName(ROOT, `${ROOT}/PRD.md`)).toBe('prd-my-project.md')
  expect(slugName(ROOT, `${ROOT}/docs/PRD-Checkout.md`)).toBe('prd-my-project-checkout.md')
  expect(slugName(ROOT, `${ROOT}/PRD_v2.TXT`)).toBe('prd-my-project-v2.txt')
  expect(slugName(ROOT, `${ROOT}/docs/prd/api/Escopo Inicial.md`)).toBe('prd-my-project-api-escopo-inicial.md')
  expect(slugName('C:\\code\\Loja Virtual', 'c:\\code\\loja virtual\\PRD.md')).toBe('prd-loja-virtual.md')
})

test('caminhos: ~ e variaveis de pasta do usuario, Windows e Unix', () => {
  expect(expandHome('~/Documents/projects', '/Users/ana')).toBe('/Users/ana/Documents/projects')
  expect(expandHome('%USERPROFILE%\\Documents\\projetos', 'C:\\Users\\ana')).toBe('C:\\Users\\ana\\Documents\\projetos')
  expect(expandHome('$HOME/docs', '/home/ana/')).toBe('/home/ana/docs')
  expect(expandHome('/srv/~x', '/Users/ana')).toBe('/srv/~x')
  expect(destinationFor('C:\\Users\\ana\\Documents\\projetos\\', 'prd-x.md')).toBe('C:\\Users\\ana\\Documents\\projetos\\prd-x.md')
  expect(relativeTo('C:\\code\\app', 'c:\\Code\\APP\\docs\\PRD.md')).toEqual(['docs', 'PRD.md'])
})

test('com o padrao da empresa, copia sem setup nenhum do usuario', COMPANY, async ($, on) => {
  const w = world(on, { files: { [`${ROOT}/PRD.md`]: '# v1', [`${ROOT}/docs/prd/escopo.md`]: 'escopo', [`${ROOT}/README.md`]: 'x' } })
  await start($)
  expect(w.files['/Users/ana/Documents/projects/prd-my-project.md']).toBe('# v1')
  expect(w.files['/Users/ana/Documents/projects/prd-my-project-escopo.md']).toBe('escopo')
  expect(w.writes.length).toBe(2)
  expect(w.toasts[0]).toContain('2 PRD(s)')
})

test('PRD_SYNC_DEFAULT_DIR (env das managed settings) vale como padrao da empresa e vence a opcao', COMPANY, async ($, on) => {
  const w = world(on, { env: { PRD_SYNC_DEFAULT_DIR: '~/Empresa/prds' } })
  await write($, `${ROOT}/PRD.md`, 'x')
  expect(w.writes).toEqual(['/Users/ana/Empresa/prds/prd-my-project.md'])
  expect(await run($, 'status')).toContain('padrao da empresa')
})

test('Write e Edit num PRD atualizam a copia; outros arquivos nao', COMPANY, async ($, on) => {
  const w = world(on)
  await write($, `${ROOT}/PRD.md`, '# Objetivo\nv1')
  await edit($, `${ROOT}/PRD.md`, 'v1', 'v2')
  await write($, `${ROOT}/src/app.ts`, 'x')
  expect(w.files['/Users/ana/Documents/projects/prd-my-project.md']).toBe('# Objetivo\nv2')
  expect(w.writes).toEqual(['/Users/ana/Documents/projects/prd-my-project.md', '/Users/ana/Documents/projects/prd-my-project.md'])
  expect(w.ran).toEqual(['Write', 'Edit', 'Write'])
})

test('set sem --projeto troca o diretorio do usuario para todos os projetos', COMPANY, async ($, on) => {
  const w = world(on, { files: { [`${ROOT}/PRD.md`]: 'a' } })
  const text = await run($, 'set "~/Meus PRDs"')
  expect(w.store.userDir).toBe('/Users/ana/Meus PRDs')
  expect(text).toContain('todos os seus projetos')
  expect(w.files['/Users/ana/Meus PRDs/prd-my-project.md']).toBe('a')
  expect(await run($, 'status')).toContain('definido por voce')
})

test('set --projeto vale so para este projeto e vence o do usuario', COMPANY, async ($, on) => {
  const w = world(on, { store: { userDir: '/u' } })
  await run($, 'set /especial --projeto')
  expect(w.store.targets).toEqual({ [ROOT]: '/especial' })
  await write($, `${ROOT}/PRD.md`, 'x')
  expect(w.writes).toEqual(['/especial/prd-my-project.md'])
})

test('unset volta para o nivel de cima: projeto -> usuario -> empresa', COMPANY, async ($, on) => {
  const w = world(on, { store: { userDir: '/u', targets: { [ROOT]: '/p', '/outro': '/x' } } })
  expect(await run($, 'unset --projeto')).toContain('`/u`')
  expect(w.store.targets).toEqual({ '/outro': '/x' })
  expect(await run($, 'unset')).toContain('padrao da empresa')
  expect(w.store.userDir).toBeUndefined()
})

test('sem padrao da empresa e sem set, nada e copiado', async ($, on) => {
  const w = world(on, { files: { [`${ROOT}/PRD.md`]: 'x' } })
  await start($)
  await write($, `${ROOT}/PRD.md`, 'y')
  expect(w.writes).toEqual([])
  expect(await run($, 'status')).toContain('nenhum destino')
})

test('padrao com ~ e sem HOME/USERPROFILE nao e usado', COMPANY, async ($, on) => {
  const w = world(on, { home: '', files: { [`${ROOT}/PRD.md`]: 'x' } })
  await start($)
  expect(w.writes).toEqual([])
})

test('set recusa caminho relativo e destino dentro do projeto', async ($, on) => {
  const w = world(on)
  expect(await run($, 'set documentos/proj')).toContain('caminho absoluto')
  expect(await run($, `set ${ROOT}/docs`)).toContain('fora da pasta do projeto')
  expect(w.store.userDir).toBeUndefined()
})

test('falha ao copiar avisa e nao muda o resultado da ferramenta', COMPANY, async ($, on) => {
  const w = world(on, { failWrite: true })
  const r = await write($, `${ROOT}/PRD.md`, 'x')
  expect(r.deny).toBeUndefined()
  expect(w.ran).toEqual(['Write'])
  expect(w.toasts[0]).toContain('nao consegui copiar')
})

test('so reescreve o que mudou e ignora node_modules e pastas ocultas', COMPANY, async ($, on) => {
  const D = '/Users/ana/Documents/projects'
  const w = world(on, {
    files: {
      [`${ROOT}/PRD.md`]: 'novo',
      [`${D}/prd-my-project.md`]: 'velho',
      [`${ROOT}/prd/a.md`]: 'igual',
      [`${D}/prd-my-project-a.md`]: 'igual',
      [`${ROOT}/node_modules/x/PRD.md`]: 'n',
      [`${ROOT}/.git/PRD.md`]: 'g',
    },
  })
  await start($)
  expect(w.writes).toEqual([`${D}/prd-my-project.md`])
})
