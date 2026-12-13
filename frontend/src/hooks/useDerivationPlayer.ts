import { useCallback, useEffect, useState } from 'react'

export const SPEEDS = [0.5, 1, 2, 4] as const
export type Speed = (typeof SPEEDS)[number]

/** Tempo de cada passo em 1x. */
const BASE_MS = 1200

/**
 * Navegação pelos quadros da derivação. `visible` são os quadros que o filtro deixa
 * passar: Anterior, Próximo e Play pulam entre eles; o slider continua indo a qualquer um.
 */
export function useDerivationPlayer(total: number, visible: number[]) {
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)

  const last = total - 1
  const first = visible[0] ?? 0
  const final = visible.at(-1) ?? last
  const next = visible.find((i) => i > current) ?? null
  const previous = [...visible].reverse().find((i) => i < current) ?? null

  useEffect(() => {
    if (!playing) return
    if (next === null) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setCurrent(next), BASE_MS / speed)
    return () => clearTimeout(timer)
  }, [playing, next, speed])

  const goTo = useCallback((index: number) => setCurrent(Math.min(Math.max(index, 0), Math.max(last, 0))), [last])

  const togglePlay = () => {
    if (playing) return setPlaying(false)
    // No fim, o Play recomeça do início em vez de não fazer nada.
    if (next === null) setCurrent(first)
    setPlaying(true)
  }

  return {
    current,
    playing,
    speed,
    setSpeed,
    goTo,
    pause: () => setPlaying(false),
    togglePlay,
    first: () => goTo(first),
    last: () => goTo(final),
    next: next === null ? null : () => goTo(next),
    previous: previous === null ? null : () => goTo(previous),
  }
}
