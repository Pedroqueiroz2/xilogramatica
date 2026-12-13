import styles from './ErrorNotice.module.css'

interface Props {
  message: string
  busy?: boolean
  onRetry: () => void
}

export function ErrorNotice({ message, busy = false, onRetry }: Props) {
  return (
    <div role="alert" className={styles.notice}>
      <p>{message}</p>
      <button type="button" disabled={busy} onClick={onRetry}>
        Tentar de novo
      </button>
    </div>
  )
}
