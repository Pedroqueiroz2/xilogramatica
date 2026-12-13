import type { GrammarSymbol } from '../../utils/derivation'
import { showTerminal } from '../../utils/derivation'
import styles from './Simbolo.module.css'

/** Não-terminal em etiqueta de papel; terminal entre aspas, como na gramática. */
export function Simbolo({ symbol }: { symbol: GrammarSymbol }) {
  if (symbol.terminal) return <span className={styles.terminal}>“{showTerminal(symbol.text)}”</span>
  return (
    <span className={styles.naoTerminal} data-simbolo="nt">
      {symbol.text}
    </span>
  )
}

/** Lado direito de uma regra; `ε` quando vazio. */
export function LadoDireito({ rhs }: { rhs: GrammarSymbol[] }) {
  if (rhs.length === 0) return <span className={styles.terminal}>ε</span>
  return rhs.map((symbol, i) => <Simbolo key={i} symbol={symbol} />)
}
