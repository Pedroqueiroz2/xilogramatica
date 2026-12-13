import { useEffect, useRef } from 'react'
import type { DerivationFrame } from '../../utils/derivation'
import { isNonTerminal } from '../../utils/derivation'
import simbolo from './Simbolo.module.css'
import styles from './FormaSentencial.module.css'

/**
 * A forma sentencial do quadro, lida como o poema vai ficando: terminais em texto,
 * não-terminais em etiqueta. Marca o trecho que acabou de entrar e o próximo a expandir.
 */
export function FormaSentencial({ frame }: { frame: DerivationFrame }) {
  const box = useRef<HTMLDivElement>(null)
  const focus = useRef<HTMLElement>(null)

  // Mantém o ponto da derivação à vista sem rolar a página inteira.
  useEffect(() => {
    const container = box.current
    const target = focus.current
    if (!container || !target) return
    const top = target.offsetTop
    const visible =
      top >= container.scrollTop && top + target.offsetHeight <= container.scrollTop + container.clientHeight
    if (!visible) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      container.scrollTo({ top: top - container.clientHeight / 3, behavior: reduce ? 'auto' : 'smooth' })
    }
  }, [frame.index])

  const { form, replaced, nextIndex } = frame
  const focusAt = nextIndex ?? replaced?.start ?? 0

  const render = (symbol: string, position: number) => {
    const ref = position === focusAt ? focus : undefined
    if (isNonTerminal(symbol)) {
      const next = position === nextIndex
      return (
        <span
          key={position}
          ref={ref}
          className={`${simbolo.naoTerminal} ${next ? styles.proximo : ''}`}
          title={next ? 'Próximo não-terminal a ser expandido' : undefined}
        >
          {symbol}
        </span>
      )
    }
    const fresh = replaced !== null && position >= replaced.start && position < replaced.end
    // Quebras de linha novas ficam visíveis por um passo, para não sumirem na troca.
    return (
      <span key={position} ref={ref} className={simbolo.terminal}>
        {fresh && symbol.includes('\n') && <span className={styles.quebra}>↵</span>}
        {symbol}
      </span>
    )
  }

  const before = replaced ? form.slice(0, replaced.start) : form
  const inserted = replaced ? form.slice(replaced.start, replaced.end) : []
  const after = replaced ? form.slice(replaced.end) : []
  const offset = replaced?.start ?? 0
  const complete = !form.some(isNonTerminal)

  return (
    <div className={styles.sombra}>
      <div ref={box} className={styles.forma} data-complete={complete || undefined}>
        <p aria-label="Forma sentencial atual">
          {before.map((symbol, i) => render(symbol, i))}
          {replaced && (
            // A chave muda a cada passo para a marcação reaparecer.
            <mark key={frame.index} className={styles.novo}>
              {inserted.map((symbol, i) => render(symbol, offset + i))}
            </mark>
          )}
          {after.map((symbol, i) => render(symbol, (replaced?.end ?? 0) + i))}
        </p>
      </div>
    </div>
  )
}
