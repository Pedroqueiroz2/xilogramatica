import { describe, expect, it } from 'vitest'
import { sampleCordel } from '../mocks/sampleCordel'
import { branchIds, countNodes, initialCollapsed, layoutTree, TREE, yieldOf, type LaidNode } from './tree'

const tree = sampleCordel.tree

/** Dois nós se sobrepõem se as caixas se cruzam na mesma coluna. */
function overlaps(a: LaidNode, b: LaidNode) {
  return a.x === b.x && Math.abs(a.y - b.y) < (a.height + b.height) / 2
}

function assertNoOverlap(nodes: LaidNode[]) {
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      expect(overlaps(nodes[i], nodes[j]), `${nodes[i].node.id} × ${nodes[j].node.id}`).toBe(false)
    }
  }
}

describe('layoutTree', () => {
  it('com tudo expandido mostra todos os nós, sem sobreposição', () => {
    const layout = layoutTree(tree, new Set())
    expect(layout.nodes).toHaveLength(countNodes(tree))
    expect(layout.edges).toHaveLength(countNodes(tree) - 1)
    assertNoOverlap(layout.nodes)
  })

  it('com o recolhimento inicial esconde os versos e continua sem sobreposição', () => {
    const layout = layoutTree(tree, initialCollapsed(tree))
    expect(layout.nodes.length).toBeLessThan(countNodes(tree))
    expect(layout.nodes.every((n) => n.depth <= 3)).toBe(true)
    assertNoOverlap(layout.nodes)
  })

  it('cada pai fica entre o primeiro e o último filho, uma coluna antes', () => {
    const layout = layoutTree(tree, new Set())
    for (const { from, to } of layout.edges) {
      expect(to.x - from.x).toBe(TREE.column)
      expect(to.parent).toBe(from)
    }
    const root = layout.nodes[0]
    const children = layout.nodes.filter((n) => n.parent === root)
    expect(root.y).toBe((children[0].y + children.at(-1)!.y) / 2)
  })

  it('o tamanho total cobre todos os nós', () => {
    const layout = layoutTree(tree, new Set())
    for (const n of layout.nodes) {
      expect(n.x + TREE.nodeWidth).toBeLessThanOrEqual(layout.width)
      expect(n.y + n.height / 2).toBeLessThanOrEqual(layout.height)
    }
  })

  it('recolher a raiz deixa um nó só', () => {
    expect(layoutTree(tree, new Set([tree.id])).nodes).toHaveLength(1)
  })
})

describe('texto e ramos', () => {
  it('o texto gerado pela raiz é o poema', () => {
    expect(yieldOf(tree)).toBe(sampleCordel.poem)
  })

  it('branchIds lista só nós com filhos', () => {
    const ids = branchIds(tree)
    expect(ids[0]).toBe(tree.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(initialCollapsed(tree, 0)).toEqual(new Set(ids))
  })
})
