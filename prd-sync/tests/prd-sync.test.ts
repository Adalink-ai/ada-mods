import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { destinationFor, isPrd, relativeTo } from '../hooks/register'

const ROOT = '/repo'

// O mundo abaixo do plugin: um disco em memoria, o store, a raiz do projeto e a propria ferramenta.
const world = (on: On, opts: { files?: Record<string, string>; store?: Record<string, unknown>; failWrite?: boolean } = {}) => {
  const files: Record<string, string> = { ...(opts.files ?? {}) }
  const store: Record<string, unknown> = { ...(opts.store ?? {}) }
  const writes: string[] = []
  const toasts: string[] = []
  const ran: string[] = []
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

test('reconhece PRDs pelo nome e pela pasta', () => {
  for (const p of ['/r/PRD.md', '/r/prd.md', '/r/docs/PRD-checkout.md', '/r/PRD_v2.txt', '/r/docs/prd/escopo.md', '/r/prds/a.mdx'])
    expect(isPrd(p)).toBe(true)
  for (const p of ['/r/README.md', '/r/src/prd.ts', '/r/product.md', '/r/prd/logo.png', '/r/approved.md'])
    expect(isPrd(p)).toBe(false)
})

test('monta o destino no estilo do caminho dado (Windows e Unix)', () => {
  expect(destinationFor('C:\\Users\\eu\\Documents\\proj', ['docs', 'PRD.md'])).toBe('C:\\Users\\eu\\Documents\\proj\\docs\\PRD.md')
  expect(destinationFor('/Users/eu/Docs/proj/', ['PRD.md'])).toBe('/Users/eu/Docs/proj/PRD.md')
  expect(relativeTo('C:\\code\\app', 'c:\\Code\\APP\\docs\\PRD.md')).toEqual(['docs', 'PRD.md'])
  expect(relativeTo('/repo', '/outro/PRD.md')).toEqual(['PRD.md'])
})

test('set grava o destino por projeto e ja copia os PRDs existentes', async ($, on) => {
  const w = world(on, { files: { '/repo/PRD.md': '# v1', '/repo/docs/prd/escopo.md': 'escopo', '/repo/README.md': 'x' } })
  const text = await run($, 'set "/Users/eu/Documents/meu-projeto"')
  expect(text).toContain('2 de 2')
  expect(w.store.targets).toEqual({ '/repo': '/Users/eu/Documents/meu-projeto' })
  expect(w.files['/Users/eu/Documents/meu-projeto/PRD.md']).toBe('# v1')
  expect(w.files['/Users/eu/Documents/meu-projeto/docs/prd/escopo.md']).toBe('escopo')
  expect(w.files['/Users/eu/Documents/meu-projeto/README.md']).toBeUndefined()
})

test('set recusa caminho relativo e a propria pasta do projeto', async ($, on) => {
  const w = world(on)
  expect(await run($, 'set documentos/proj')).toContain('caminho absoluto')
  expect(await run($, 'set /repo/')).toContain('fora da pasta do projeto')
  expect(w.store.targets).toBeUndefined()
})

test('Write e Edit num PRD atualizam a copia; outros arquivos nao', async ($, on) => {
  const w = world(on, { store: { targets: { '/repo': '/dest' } } })
  await write($, '/repo/PRD.md', '# Objetivo\nv1')
  expect(w.files['/dest/PRD.md']).toBe('# Objetivo\nv1')
  await edit($, '/repo/PRD.md', 'v1', 'v2')
  expect(w.files['/dest/PRD.md']).toBe('# Objetivo\nv2')
  await write($, '/repo/src/app.ts', 'x')
  expect(w.writes).toEqual(['/dest/PRD.md', '/dest/PRD.md'])
  expect(w.ran).toEqual(['Write', 'Edit', 'Write'])
})

test('sem destino definido nada e copiado', async ($, on) => {
  const w = world(on)
  await write($, '/repo/PRD.md', 'x')
  expect(w.writes).toEqual([])
})

test('falha ao copiar avisa e nao muda o resultado da ferramenta', async ($, on) => {
  const w = world(on, { store: { targets: { '/repo': '/dest' } }, failWrite: true })
  const r = await write($, '/repo/PRD.md', 'x')
  expect(r.deny).toBeUndefined()
  expect(w.ran).toEqual(['Write'])
  expect(w.toasts[0]).toContain('nao consegui copiar')
})

test('inicio de sessao sincroniza PRDs alterados fora do Claude e so reescreve o que mudou', async ($, on) => {
  const w = world(on, {
    store: { targets: { '/repo': '/dest' } },
    files: { '/repo/PRD.md': 'novo', '/dest/PRD.md': 'velho', '/repo/prd/a.md': 'igual', '/dest/prd/a.md': 'igual' },
  })
  await $.session.start({ cwd: ROOT, surface: 'terminal', isInteractive: true } as never)
  expect(w.writes).toEqual(['/dest/PRD.md'])
  expect(w.toasts[0]).toContain('1 PRD(s)')
})

test('ignora node_modules e pastas ocultas na varredura', async ($, on) => {
  const w = world(on, { files: { '/repo/node_modules/x/PRD.md': 'n', '/repo/.git/PRD.md': 'g', '/repo/PRD.md': 'ok' } })
  await run($, 'set /dest')
  expect(w.writes).toEqual(['/dest/PRD.md'])
})

test('unset desliga so o projeto atual e status lista os PRDs', async ($, on) => {
  const w = world(on, { store: { targets: { '/repo': '/dest', '/outro': '/x' } }, files: { '/repo/PRD.md': 'a' } })
  expect(await run($, 'status')).toContain('- PRD.md')
  await run($, 'unset')
  expect(w.store.targets).toEqual({ '/outro': '/x' })
  expect(await run($, 'status')).toContain('nenhum destino')
})
