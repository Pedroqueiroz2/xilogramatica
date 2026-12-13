import { describe, expect, it } from 'vitest'
import { MAX_SEED, parseSeed } from './seed'

describe('parseSeed', () => {
  it('trata campo vazio como sorteio', () => {
    expect(parseSeed('  ')).toEqual({ ok: true, seed: undefined })
  })

  it.each([
    ['0', 0],
    [' 42 ', 42],
    [String(MAX_SEED), MAX_SEED],
  ])('aceita %j', (input, seed) => {
    expect(parseSeed(input)).toEqual({ ok: true, seed })
  })

  it.each(['-1', '1.5', '1e3', 'abc', String(MAX_SEED + 1)])('recusa %j', (input) => {
    expect(parseSeed(input).ok).toBe(false)
  })
})
