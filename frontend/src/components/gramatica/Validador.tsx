import type { ValidationReport } from '../../types/cordel'
import { validatorChecks, type CheckStatus } from '../../utils/grammar'
import styles from './Validador.module.css'

const ICON: Record<CheckStatus, string> = { ok: '✓', aviso: '!', erro: '✗' }
const STATUS: Record<CheckStatus, string> = { ok: 'passou', aviso: 'com aviso', erro: 'falhou' }

/** Resultado de `src/validator.py`: selo geral e cada verificação. */
export function Validador({ report }: { report: ValidationReport }) {
  const { checks, other } = validatorChecks(report)
  const warnings = report.warnings.length
  const selo = !report.valid ? 'erro' : warnings > 0 ? 'aviso' : 'ok'

  return (
    <section className={styles.sombra} aria-labelledby="validador">
      <div className={styles.validador}>
        <div className={styles.cabeca}>
          <h2 id="validador">Validador</h2>
          <p className={styles.selo} data-status={selo}>
            {report.valid ? 'Gramática válida' : 'Gramática inválida'}
            {warnings > 0 && ` · ${warnings} ${warnings === 1 ? 'aviso' : 'avisos'}`}
          </p>
        </div>

        <ul className={styles.checks}>
          {checks.map((check) => (
            <li key={check.label} data-status={check.status}>
              <span className={styles.icone} aria-label={STATUS[check.status]}>
                {ICON[check.status]}
              </span>
              <span>
                {check.label}
                {check.messages.length > 0 && (
                  <ul className={styles.mensagens}>
                    {check.messages.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                )}
              </span>
            </li>
          ))}
          {other.errors.map((message) => (
            <li key={message} data-status="erro">
              <span className={styles.icone} aria-label={STATUS.erro}>
                {ICON.erro}
              </span>
              <span>{message}</span>
            </li>
          ))}
          {other.warnings.map((message) => (
            <li key={message} data-status="aviso">
              <span className={styles.icone} aria-label={STATUS.aviso}>
                {ICON.aviso}
              </span>
              <span>{message}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
