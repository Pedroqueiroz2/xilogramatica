import type { DerivationFrame } from '../../utils/derivation'
import { LadoDireito } from './Simbolo'
import simbolo from './Simbolo.module.css'
import styles from './RegraAplicada.module.css'

/** Faixa do topo: a regra A → α usada para chegar a este quadro. */
export function RegraAplicada({ frame, total }: { frame: DerivationFrame; total: number }) {
  const { production, form, nextIndex } = frame
  const complete = nextIndex === null && frame.index > 0

  return (
    <div className={styles.faixa}>
      <p className={styles.contador}>
        Passo <strong>{frame.index}</strong> de {total}
      </p>
      {production ? (
        <p className={styles.regra} aria-label="Produção aplicada">
          <span className={`${simbolo.naoTerminal} ${styles.lhs}`}>{production.lhs}</span>
          <span className={styles.seta} aria-label="produz">
            →
          </span>
          <span className={styles.rhs}>
            <LadoDireito rhs={production.rhs} />
          </span>
        </p>
      ) : (
        <p className={styles.regra}>
          <span className={styles.rotulo}>Símbolo inicial</span>
          <span className={`${simbolo.naoTerminal} ${styles.lhs}`}>{form[0]}</span>
        </p>
      )}
      {complete && <p className={styles.fim}>Só terminais: o cordel está pronto.</p>}
    </div>
  )
}
