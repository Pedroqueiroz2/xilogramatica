import { expect, it } from 'vitest'
import { tabFromHash } from './useHashTab'

it('lê a aba do hash e volta para o folheto quando ele é desconhecido', () => {
  expect(tabFromHash('#arvore')).toBe('arvore')
  expect(tabFromHash('')).toBe('folheto')
  expect(tabFromHash('#nada')).toBe('folheto')
})
