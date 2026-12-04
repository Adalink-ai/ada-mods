import { expect, test } from 'claude-code/testing'

import { contextMetadata, parseMethodBranch, projectFromRemote } from '../hooks/work-context'

test('branch do metodo: macro e item', () => {
  expect(parseMethodBranch('m0-3/deploy-vercel')).toEqual({ macro: 'M0', item: 'M0-3' })
  expect(parseMethodBranch('m0b-1/adr-backend')).toEqual({ macro: 'M0B', item: 'M0B-1' })
  expect(parseMethodBranch('C1-01/contexto')).toEqual({ macro: 'C1', item: 'C1-1' })
  for (const b of ['main', 'feat/x', 'm0-3', 'm0/deploy', 'docs/po-macros-e-metodo', '3-1/x'])
    expect(parseMethodBranch(b)).toBe(null)
})

test('projeto: nome do repositorio a partir do remoto', () => {
  expect(projectFromRemote('git@github.com:Adalink-ai/ada-spaces.git')).toBe('ada-spaces')
  expect(projectFromRemote('https://github.com/Adalink-ai/Ada-Spaces/')).toBe('ada-spaces')
  expect(projectFromRemote('')).toBe(null)
})

test('metadata: vazio sem contexto', () => {
  expect(contextMetadata(null)).toEqual({})
})
