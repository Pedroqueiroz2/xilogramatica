import type { DerivationFrame } from '../../utils/derivation'
import { LadoDireito } from './Simbolo'
import simbolo from './Simbolo.module.css'
import styles from './ListaPassos.module.css'

interface Props {
  frames: DerivationFrame[]
  visible: number[]
  current: number
  onSelect: (index: number) => void
}

/** Todos os passos (ou os do filtro) em uma lista; clicar abre o passo no player. */
export function ListaPassos({ frames, visible, current, onSelect }: Props) {
  return (
    <div className={styles.sombra}>
      <ol className={styles.lista}>
        {visible.map((index) => {
          const { production, form } = frames[index]
          return (
            <li key={index}>
              <button
                type="button"
                className={styles.passo}
                aria-current={index === current ? 'step' : undefined}
                onClick={() => onSelect(index)}
              >
                <span className={styles.numero}>{index}</span>
                {production ? (
                  <span className={styles.regra}>
                    <span className={simbolo.naoTerminal}>{production.lhs}</span>
                    <span className={styles.seta}>→</span>
                    <span className={styles.rhs}>
                      <LadoDireito rhs={production.rhs} />
                    </span>
                  </span>
                ) : (
                  <span className={styles.regra}>
                    Símbolo inicial <span className={simbolo.naoTerminal}>{form[0]}</span>
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
