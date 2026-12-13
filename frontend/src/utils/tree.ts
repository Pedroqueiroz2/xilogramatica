import type { TreeNode } from '../types/cordel'

/** Medidas da árvore, em px, antes do zoom. A raiz fica à esquerda e as folhas à direita. */
export const TREE = {
  column: 230,
  nodeWidth: 190,
  leafWidth: 260,
  row: 40,
  /** Folhas que são só quebra de linha ocupam menos altura. */
  breakRow: 22,
  pad: 24,
} as const

export interface LaidNode {
  node: TreeNode
  depth: number
  /** Canto esquerdo do nó. */
  x: number
  /** Centro vertical do nó. */
  y: number
  height: number
  /** Não-terminal com filhos, recolhido pelo usuário. */
  collapsed: boolean
  parent: LaidNode | null
}

export interface TreeLayout {
  nodes: LaidNode[]
  edges: { from: LaidNode; to: LaidNode }[]
  width: number
  height: number
}

const isBreak = (node: TreeNode) => node.is_terminal && node.symbol.trim() === ''

/**
 * Posiciona os nós visíveis: cada folha (ou ramo recolhido) ganha uma faixa própria,
 * e o pai fica no meio dos filhos. Como as faixas não se repetem, nada se sobrepõe.
 */
export function layoutTree(root: TreeNode, collapsed: ReadonlySet<string>): TreeLayout {
  const nodes: LaidNode[] = []
  const edges: TreeLayout['edges'] = []
  let cursor = TREE.pad
  let maxRight = 0

  const place = (node: TreeNode, depth: number, parent: LaidNode | null): LaidNode => {
    const folded = node.children.length > 0 && collapsed.has(node.id)
    const laid: LaidNode = {
      node,
      depth,
      x: TREE.pad + depth * TREE.column,
      y: 0,
      height: isBreak(node) ? TREE.breakRow - 6 : TREE.row - 8,
      collapsed: folded,
      parent,
    }
    nodes.push(laid)

    if (node.children.length === 0 || folded) {
      const row = isBreak(node) ? TREE.breakRow : TREE.row
      laid.y = cursor + row / 2
      cursor += row
      // Ramos recolhidos mostram uma prévia do texto ao lado da etiqueta.
      const width = node.is_terminal ? TREE.leafWidth : TREE.nodeWidth + (folded ? TREE.leafWidth : 0)
      maxRight = Math.max(maxRight, laid.x + width)
    } else {
      const children = node.children.map((child) => place(child, depth + 1, laid))
      children.forEach((child) => edges.push({ from: laid, to: child }))
      laid.y = (children[0].y + children[children.length - 1].y) / 2
      maxRight = Math.max(maxRight, laid.x + TREE.nodeWidth)
    }
    return laid
  }

  place(root, 0, null)
  return { nodes, edges, width: maxRight + TREE.pad, height: cursor + TREE.pad }
}

/** Ramos recolhidos ao abrir: os mais fundos que `depth` (cada verso vira uma linha). */
export function initialCollapsed(root: TreeNode, depth = 3): Set<string> {
  const ids = new Set<string>()
  const visit = (node: TreeNode, level: number) => {
    if (node.children.length === 0) return
    if (level >= depth) ids.add(node.id)
    node.children.forEach((child) => visit(child, level + 1))
  }
  visit(root, 0)
  return ids
}

/** Todos os não-terminais com filhos de uma subárvore (para recolher ou expandir tudo). */
export function branchIds(root: TreeNode): string[] {
  const ids: string[] = []
  const visit = (node: TreeNode) => {
    if (node.children.length === 0) return
    ids.push(node.id)
    node.children.forEach(visit)
  }
  visit(root)
  return ids
}

/** Texto que a subárvore gera: as folhas terminais, da esquerda para a direita. */
export function yieldOf(node: TreeNode): string {
  if (node.is_terminal) return node.symbol
  return node.children.map(yieldOf).join('')
}

export function countNodes(node: TreeNode): number {
  return 1 + node.children.reduce((total, child) => total + countNodes(child), 0)
}
