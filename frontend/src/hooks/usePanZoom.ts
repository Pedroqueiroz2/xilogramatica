import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'

export interface View {
  x: number
  y: number
  k: number
}

const MIN = 0.15
const MAX = 2.5
const clamp = (k: number) => Math.min(MAX, Math.max(MIN, k))

/**
 * Zoom (roda do mouse e botões) e arrasto do conteúdo dentro de `viewport`.
 * O conteúdo recebe `transform: translate(x, y) scale(k)` com origem no canto.
 */
export function usePanZoom(viewport: RefObject<HTMLElement | null>) {
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 })
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const [dragging, setDragging] = useState(false)

  /** Zoom mantendo parado o ponto `(cx, cy)` do viewport (o centro, se omitido). */
  const zoomBy = useCallback(
    (factor: number, cx?: number, cy?: number) => {
      const box = viewport.current?.getBoundingClientRect()
      const px = cx ?? (box ? box.width / 2 : 0)
      const py = cy ?? (box ? box.height / 2 : 0)
      setView((v) => {
        const k = clamp(v.k * factor)
        const ratio = k / v.k
        return { k, x: px - (px - v.x) * ratio, y: py - (py - v.y) * ratio }
      })
    },
    [viewport],
  )

  /** Enquadra um retângulo do conteúdo, sem passar de `maxK`. */
  const fitRect = useCallback(
    (rect: { x: number; y: number; width: number; height: number }, maxK = 1) => {
      const box = viewport.current?.getBoundingClientRect()
      if (!box || rect.width <= 0 || rect.height <= 0) return
      const k = clamp(Math.min(box.width / rect.width, box.height / rect.height, maxK))
      setView({
        k,
        x: (box.width - rect.width * k) / 2 - rect.x * k,
        y: (box.height - rect.height * k) / 2 - rect.y * k,
      })
    },
    [viewport],
  )

  /** Leva o ponto `(x, y)` do conteúdo ao centro, mantendo o zoom (ou usando `k`). */
  const centerOn = useCallback(
    (x: number, y: number, k?: number) => {
      const box = viewport.current?.getBoundingClientRect()
      if (!box) return
      setView((v) => {
        const scale = k ?? v.k
        return { k: scale, x: box.width / 2 - x * scale, y: box.height / 2 - y * scale }
      })
    },
    [viewport],
  )

  // A roda precisa de listener não passivo para não rolar a página junto.
  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const box = element.getBoundingClientRect()
      zoomBy(Math.exp(-event.deltaY * 0.0015), event.clientX - box.left, event.clientY - box.top)
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [viewport, zoomBy])

  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      // Botões (nós, controles) continuam clicáveis; o arrasto começa no fundo.
      if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      setDragging(true)
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const start = drag.current
      if (!start || start.id !== event.pointerId) return
      const dx = event.clientX - start.x
      const dy = event.clientY - start.y
      drag.current = { ...start, x: event.clientX, y: event.clientY }
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (drag.current?.id !== event.pointerId) return
      drag.current = null
      setDragging(false)
    },
  }

  return {
    view,
    dragging,
    handlers: { ...handlers, onPointerCancel: handlers.onPointerUp },
    zoomBy,
    fitRect,
    centerOn,
    /** Move o conteúdo com o teclado. */
    panBy: (dx: number, dy: number) => setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy })),
  }
}
