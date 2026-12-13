import { describe, expect, it } from 'vitest'
import type { TreeNode } from '../types/cordel'
import { sampleCordel, sampleGrammar } from './sampleCordel'

const leaves = (node: TreeNode): string =>
  node.is_terminal ? node.symbol : node.children.map(leaves).join('')

describe('dados de exemplo', () => {
  it('têm poema, passos e árvore coerentes', () => {
    expect(sampleCordel.steps.at(-1)?.sentential_form.join('')).toBe(sampleCordel.poem)
    expect(leaves(sampleCordel.tree)).toBe(sampleCordel.poem)
    expect(sampleCordel.steps).toHaveLength(sampleCordel.stats.total_steps)
    expect(sampleCordel.stanzas).toHaveLength(sampleCordel.stats.stanza_count)
  })

  it('usam apenas não-terminais definidos na gramática', () => {
    const defined = new Set(sampleGrammar.productions.map((p) => p.lhs))
    expect(sampleCordel.steps.every((s) => defined.has(s.non_terminal))).toBe(true)
  })
})
