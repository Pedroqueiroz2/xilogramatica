import { useCallback, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { usePanZoom } from '../../hooks/usePanZoom'
import type { TreeNode } from '../../types/cordel'
import { showTerminal } from '../../utils/grammar'
import { branchIds, countNodes, initialCollapsed, layoutTree, TREE, yieldOf, type LaidNode } from '../../utils/tree'
import { PainelNo } from './PainelNo'
import styles from './ArvoreDerivacao.module.css'

interface Indexed {
  node: TreeNode
  depth: number
  parent: TreeNode | null
  text: string
}

/** Índice da árvore inteira, inclusive dos ramos recolhidos. */
function indexTree(root: TreeNode): Map<string, Indexed> {
  const map = new Map<string, Indexed>()
  const visit = (node: TreeNode, depth: number, parent: TreeNode | null) => {
    map.set(node.id, { node, depth, parent, text: yieldOf(node) })
    node.children.forEach((child) => visit(child, depth + 1, node))
  }
  visit(root, 0, null)
  return map
}

export function ArvoreDerivacao({ tree }: { tree: TreeNode }) {
  const index = useMemo(() => indexTree(tree), [tree])
  const total = useMemo(() => countNodes(tree), [tree])
  const [collapsed, setCollapsed] = useState(() => initialCollapsed(tree))
  const [selected, setSelected] = useState<string | null>(null)
  const layout = useMemo(() => layoutTree(tree, collapsed), [tree, collapsed])
  const laidById = useMemo(() => new Map(layout.nodes.map((n) => [n.node.id, n])), [layout])

  const viewport = useRef<HTMLDivElement>(null)
  const { view, dragging, handlers, zoomBy, fitRect, centerOn, panBy } = usePanZoom(viewport)

  // Ao abrir ou fechar um ramo, o nó clicado fica parado na tela enquanto o resto se ajeita.
  const anchor = useRef<{ id: string; y: number } | null>(null)
  useLayoutEffect(() => {
    const pinned = anchor.current
    anchor.current = null
    const moved = pinned && laidById.get(pinned.id)
    if (moved) panBy(0, (pinned.y - moved.y) * view.k)
  }, [layout]) // Só reage à troca de layout.

  const fit = useCallback(
    () => fitRect({ x: 0, y: 0, width: layout.width, height: layout.height }, 1),
    [fitRect, layout],
  )

  // Abre com a raiz à vista, no maior zoom em que a largura cabe.
  useLayoutEffect(() => {
    const box = viewport.current?.getBoundingClientRect()
    const root = layout.nodes[0]
    if (!box || !root) return
    const k = Math.min(1, box.width / layout.width)
    centerOn(layout.width / 2, root.y, Math.max(k, 0.5))
  }, []) // Só na montagem.

  const setBranch = (id: string, open: boolean) => {
    const laid = laidById.get(id)
    if (laid) anchor.current = { id, y: laid.y }
    setCollapsed((current) => {
      const next = new Set(current)
      if (open) next.delete(id)
      else next.add(id)
      return next
    })
  }

  /** Abre ou fecha `id` e todos os ramos abaixo dele. */
  const setSubtree = (id: string, open: boolean) => {
    const entry = index.get(id)
    if (!entry) return
    const laid = laidById.get(id)
    if (laid) anchor.current = { id, y: laid.y }
    const ids = branchIds(entry.node)
    setCollapsed((current) => {
      const next = new Set(current)
      for (const branch of ids) {
        if (open) next.delete(branch)
        else next.add(branch)
      }
      return next
    })
  }

  /** Abre os ancestrais de um nó para ele aparecer, e o leva ao centro. */
  const pendingCenter = useRef<string | null>(null)
  const reveal = (id: string) => {
    const hidden: string[] = []
    for (let parent = index.get(id)?.parent; parent; parent = index.get(parent.id)?.parent ?? null) {
      if (collapsed.has(parent.id)) hidden.push(parent.id)
    }
    if (hidden.length) {
      setCollapsed((current) => {
        const next = new Set(current)
        hidden.forEach((h) => next.delete(h))
        return next
      })
      pendingCenter.current = id
    } else {
      const laid = laidById.get(id)
      if (laid) centerOn(laid.x + TREE.nodeWidth / 2, laid.y)
    }
  }
  useLayoutEffect(() => {
    const id = pendingCenter.current
    pendingCenter.current = null
    const laid = id && laidById.get(id)
    if (laid) centerOn(laid.x + TREE.nodeWidth / 2, laid.y)
  }, [laidById, centerOn])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    const step = 60
    const keys: Record<string, () => void> = {
      ArrowLeft: () => panBy(step, 0),
      ArrowRight: () => panBy(-step, 0),
      ArrowUp: () => panBy(0, step),
      ArrowDown: () => panBy(0, -step),
      '+': () => zoomBy(1.2),
      '=': () => zoomBy(1.2),
      '-': () => zoomBy(1 / 1.2),
      '0': fit,
    }
    const action = keys[event.key]
    if (!action) return
    event.preventDefault()
    action()
  }

  const selectedEntry = selected ? index.get(selected) : undefined
  const visibleCount = layout.nodes.length

  return (
    <div className={styles.arvore}>
      <div className={styles.barra}>
        <div className={styles.grupo} role="group" aria-label="Zoom">
          <button type="button" onClick={() => zoomBy(1 / 1.25)} aria-label="Diminuir zoom">
            −
          </button>
          <span className={styles.zoom} aria-live="polite">
            {Math.round(view.k * 100)}%
          </span>
          <button type="button" onClick={() => zoomBy(1.25)} aria-label="Aumentar zoom">
            +
          </button>
        </div>
        <button type="button" onClick={fit}>
          Ajustar à tela
        </button>
        <button type="button" onClick={() => setCollapsed(new Set())}>
          Expandir tudo
        </button>
        <button type="button" onClick={() => setCollapsed(initialCollapsed(tree))}>
          Recolher versos
        </button>
        <p className={styles.contagem}>
          {visibleCount} de {total} nós à vista
        </p>
      </div>

      <div className={styles.corpo}>
        <div className={styles.moldura}>
          <div
            ref={viewport}
            className={styles.viewport}
            data-dragging={dragging || undefined}
            tabIndex={0}
            role="group"
            aria-label="Árvore de derivação. Arraste ou use as setas para mover, + e − para zoom, 0 para ajustar."
            onKeyDown={onKeyDown}
            {...handlers}
          >
            <div
              className={styles.conteudo}
              style={{
                width: layout.width,
                height: layout.height,
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
              }}
            >
              <svg className={styles.arestas} width={layout.width} height={layout.height} aria-hidden>
                {layout.edges.map(({ from, to }) => {
                  const x1 = from.x + TREE.nodeWidth
                  const x2 = to.x
                  const mid = (x1 + x2) / 2
                  return <path key={to.node.id} d={`M${x1},${from.y} C${mid},${from.y} ${mid},${to.y} ${x2},${to.y}`} />
                })}
              </svg>
              {layout.nodes.map((laid) => (
                <No
                  key={laid.node.id}
                  laid={laid}
                  text={index.get(laid.node.id)?.text ?? ''}
                  selected={laid.node.id === selected}
                  onSelect={() => setSelected(laid.node.id)}
                  onToggle={() => setBranch(laid.node.id, laid.collapsed)}
                />
              ))}
            </div>
          </div>
        </div>

        <PainelNo
          entry={selectedEntry}
          collapsed={selected ? collapsed.has(selected) : false}
          onClose={() => setSelected(null)}
          onCenter={() => selected && reveal(selected)}
          onExpandAll={() => selected && setSubtree(selected, true)}
          onCollapseAll={() => selected && setSubtree(selected, false)}
          onSelectParent={() => selectedEntry?.parent && setSelected(selectedEntry.parent.id)}
        />
      </div>

      <p className={styles.legenda}>
        <span className={styles.amostraNt}>&lt;A&gt;</span> não-terminal
        <span className={styles.amostraT}>verso</span> terminal
        <span className={styles.amostraNt}>+</span> ramo recolhido. Arraste para mover, use a roda do mouse para zoom e
        clique num nó para ver os detalhes.
      </p>
    </div>
  )
}

interface NoProps {
  laid: LaidNode
  text: string
  selected: boolean
  onSelect: () => void
  onToggle: () => void
}

function No({ laid, text, selected, onSelect, onToggle }: NoProps) {
  const { node, x, y, height, collapsed } = laid
  const branch = node.children.length > 0
  const style = { left: x, top: y - height / 2, height }

  if (node.is_terminal) {
    const quebra = node.symbol.trim() === ''
    return (
      <button
        type="button"
        className={`${styles.no} ${styles.terminal} ${quebra ? styles.quebra : ''}`}
        style={{ ...style, maxWidth: TREE.leafWidth }}
        aria-pressed={selected}
        title={quebra ? 'Quebra de linha' : node.symbol}
        onClick={onSelect}
      >
        {quebra ? showTerminal(node.symbol) : node.symbol}
      </button>
    )
  }

  return (
    <div className={styles.ramo} style={style}>
      <button
        type="button"
        className={`${styles.no} ${styles.naoTerminal} ${laid.depth === 0 ? styles.raiz : ''}`}
        style={{ width: TREE.nodeWidth - (branch ? 28 : 0) }}
        aria-pressed={selected}
        title={node.symbol}
        onClick={onSelect}
      >
        {node.symbol}
      </button>
      {branch && (
        <button
          type="button"
          className={styles.alternar}
          aria-expanded={!collapsed}
          aria-label={`${collapsed ? 'Expandir' : 'Recolher'} ${node.symbol}`}
          onClick={onToggle}
        >
          {collapsed ? '+' : '−'}
        </button>
      )}
      {collapsed && (
        <span className={styles.previa} style={{ maxWidth: TREE.leafWidth }} title={text}>
          {showTerminal(text)}
        </span>
      )}
    </div>
  )
}
