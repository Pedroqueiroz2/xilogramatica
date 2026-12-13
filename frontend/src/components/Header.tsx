import { TABS, type TabId } from '../hooks/useHashTab'
import { USE_MOCK } from '../services/api'
import styles from './Header.module.css'

export function Header({ current }: { current: TabId }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <h1 className={styles.brand}>Xilogramática</h1>
        <nav aria-label="Seções" className={styles.tabs}>
          {TABS.map((tab) => (
            <a
              key={tab.id}
              href={`#${tab.id}`}
              className={styles.tab}
              aria-current={tab.id === current ? 'page' : undefined}
            >
              {tab.label}
            </a>
          ))}
        </nav>
      </div>
      {USE_MOCK && (
        <p className={styles.mock}>Dados de exemplo: o poema é sempre o mesmo, em qualquer tema.</p>
      )}
    </header>
  )
}
