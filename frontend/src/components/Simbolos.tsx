import { showTerminal, type RuleSymbol } from '../utils/grammar'
import styles from './Simbolos.module.css'

/** Não-terminal em etiqueta de tinta; `onJump` o torna clicável. */
export function NaoTerminal({ symbol, onJump }: { symbol: string; onJump?: (symbol: string) => void }) {
  if (onJump) {
    return (
      <button type="button" className={styles.naoTerminal} onClick={() => onJump(symbol)} title={`Ir para ${symbol}`}>
        {symbol}
      </button>
    )
  }
  return <span className={styles.naoTerminal}>{symbol}</span>
}

/** Terminal entre aspas, como na gramática; quebras de linha viram `↵`. */
export function Terminal({ text }: { text: string }) {
  return <span className={styles.terminal}>“{showTerminal(text)}”</span>
}

/** Lado direito de uma produção; `ε` quando vazio. */
export function LadoDireito({ rhs, onJump }: { rhs: RuleSymbol[]; onJump?: (symbol: string) => void }) {
  if (rhs.length === 0) return <span className={styles.terminal}>ε</span>
  return (
    <span className={styles.lado}>
      {rhs.map((symbol, i) =>
        symbol.terminal ? (
          <Terminal key={i} text={symbol.text} />
        ) : (
          <NaoTerminal key={i} symbol={symbol.text} onJump={onJump} />
        ),
      )}
    </span>
  )
}

export function Seta() {
  return (
    <span className={styles.seta} aria-label="produz">
      →
    </span>
  )
}
