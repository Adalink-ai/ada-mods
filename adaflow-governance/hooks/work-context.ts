// Contexto de trabalho do metodo agentico (PRD metodo-agentico-e-telemetria, C1): projeto, macro,
// item e PR do turno, para a trilha somar horas por macro e por PR.
//
// Opt-in por repositorio: so um repositorio com `po/` (Adalink Agentic PO) envia contexto. Sem
// `po/`, nada sai alem do que o mod ja enviava. Nunca sai caminho de arquivo: o projeto e o nome
// do repositorio, nao a pasta.

export type RunResult = { exitCode: number; stdout: string }

export type ContextIo = {
  run: (argv: string[], cwd: string) => Promise<RunResult>
  exists: (path: string) => Promise<boolean>
  now: () => Promise<number>
}

export type WorkContext = {
  project: string
  macro?: string
  item?: string
  pr?: number
  // false quando a branch nao segue `<macro>-<n>/<slug>`: a faixa avisa (C1-3).
  methodBranch: boolean
}

// O PR e procurado de novo depois disso, se nao havia (a branch ainda nao tinha PR aberto).
export const PR_RETRY_MS = 10 * 60 * 1000

// `m0-3/deploy-vercel` -> M0 / M0-3; `m0b-1/adr` -> M0B / M0B-1; `c1-1/contexto` -> C1 / C1-1.
const BRANCH = /^([a-z][a-z0-9]{0,9})-(\d{1,3})\/[a-z0-9][a-z0-9._-]*$/i

export const parseMethodBranch = (branch: string): { macro: string; item: string } | null => {
  const m = BRANCH.exec(branch.trim())
  if (!m) return null
  const macro = m[1]!.toUpperCase()
  return { macro, item: `${macro}-${Number(m[2])}` }
}

// `git@github.com:Adalink-ai/ada-spaces.git` e `https://github.com/Adalink-ai/ada-spaces` -> ada-spaces.
export const projectFromRemote = (url: string): string | null => {
  const last = url.trim().replace(/\/+$/, '').split(/[/:]/).pop() ?? ''
  const name = last.replace(/\.git$/i, '').toLowerCase()
  return /^[a-z0-9][a-z0-9._-]{0,99}$/.test(name) ? name : null
}

const baseName = (path: string): string | null => projectFromRemote(path.replace(/\\/g, '/'))

type Cached = { key: string; ctx: WorkContext | null; prCheckedAt: number }

export class WorkContextResolver {
  private cached: Cached | null = null

  constructor(private readonly io: ContextIo) {}

  private async git(args: string[], cwd: string): Promise<string | null> {
    try {
      const r = await this.io.run(['git', ...args], cwd)
      const out = r.stdout.trim()
      return r.exitCode === 0 && out !== '' ? out : null
    } catch {
      return null // sem git, ou fora de um repositorio: sem contexto
    }
  }

  private async pr(cwd: string): Promise<number | undefined> {
    try {
      const r = await this.io.run(['gh', 'pr', 'view', '--json', 'number', '--jq', '.number'], cwd)
      const n = Number(r.stdout.trim())
      return r.exitCode === 0 && Number.isInteger(n) && n > 0 ? n : undefined
    } catch {
      return undefined // sem gh, sem login no gh ou sem rede: segue sem PR
    }
  }

  // Contexto do turno no diretorio `cwd`, ou null quando o repositorio nao usa o metodo.
  // Barato por turno: dois `git rev-parse`; o `gh` so roda ao trocar de branch ou a cada 10 min
  // enquanto a branch nao tem PR.
  async resolve(cwd: string): Promise<WorkContext | null> {
    const top = await this.git(['rev-parse', '--show-toplevel'], cwd)
    if (top === null) return null
    const branch = (await this.git(['rev-parse', '--abbrev-ref', 'HEAD'], top)) ?? ''
    const key = `${top}\n${branch}`
    const now = await this.io.now()

    if (this.cached?.key === key) {
      const c = this.cached
      if (c.ctx && c.ctx.pr === undefined && now - c.prCheckedAt >= PR_RETRY_MS) {
        c.prCheckedAt = now
        const pr = await this.pr(top)
        if (pr !== undefined) c.ctx = { ...c.ctx, pr }
      }
      return c.ctx
    }

    if (!(await this.io.exists(`${top}/po`))) {
      this.cached = { key, ctx: null, prCheckedAt: now }
      return null
    }
    const remote = await this.git(['remote', 'get-url', 'origin'], top)
    const project = (remote && projectFromRemote(remote)) ?? baseName(top)
    if (project === null) {
      this.cached = { key, ctx: null, prCheckedAt: now }
      return null
    }
    const parsed = parseMethodBranch(branch)
    const ctx: WorkContext = parsed
      ? { project, macro: parsed.macro, item: parsed.item, methodBranch: true }
      : { project, methodBranch: false }
    if (parsed) {
      const pr = await this.pr(top)
      if (pr !== undefined) ctx.pr = pr
    }
    this.cached = { key, ctx, prCheckedAt: now }
    return ctx
  }
}

// Campos que entram no metadata do turno (passam pelo safeMetadata: textos curtos e numeros).
export const contextMetadata = (ctx: WorkContext | null): Record<string, unknown> =>
  ctx === null
    ? {}
    : { project: ctx.project, macro: ctx.macro, item: ctx.item, pr: ctx.pr, methodBranch: ctx.methodBranch }
