import { gravuraDoTema } from '../assets/gravuras'
import type { GenerateResponse } from '../types/cordel'
import styles from './Folheto.module.css'

interface Props {
  cordel: GenerateResponse
  themeName: string
  /** Passa o rolo de tinta sobre as páginas ao exibir um cordel novo. */
  animate: boolean
}

export function Folheto({ cordel, themeName, animate }: Props) {
  const { title, seed, stats, stanzas, theme } = cordel
  return (
    <article className={styles.folheto} data-animate={animate || undefined}>
      <header className={`${styles.page} ${styles.cover}`}>
        <div className={styles.ink}>
          <h2 className={styles.title}>{title}</h2>
          <img className={styles.gravura} src={gravuraDoTema(theme)} alt="" width={600} height={660} />
          <p className={styles.tag}>{themeName}</p>
          <dl className={styles.meta}>
            <div>
              <dt>Seed</dt>
              <dd>{seed}</dd>
            </div>
            <div>
              <dt>Estrofes</dt>
              <dd>{stats.stanza_count}</dd>
            </div>
            <div>
              <dt>Passos</dt>
              <dd>{stats.total_steps}</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className={`${styles.page} ${styles.verses}`}>
        <ol className={styles.ink}>
          {stanzas.map((stanza, index) => (
            <li key={index} className={styles.stanza}>
              {stanza.map((verse, line) => (
                <span key={line}>{verse}</span>
              ))}
            </li>
          ))}
        </ol>
      </div>
    </article>
  )
}

/** Folheto em branco exibido antes da primeira geração. */
export function FolhetoVazio() {
  return (
    <section className={styles.folheto}>
      <div className={`${styles.page} ${styles.cover}`}>
        <div className={styles.ink}>
          <h2 className={styles.title}>Seu cordel começa aqui</h2>
          <img className={styles.gravura} src={gravuraDoTema(null)} alt="" width={600} height={660} />
        </div>
      </div>
      <div className={`${styles.page} ${styles.verses} ${styles.invite}`}>
        <p className={styles.lead}>Escolha um tema e clique em Gerar Cordel.</p>
        <p>
          A gramática parte do símbolo &lt;Cordel&gt; e aplica uma regra por vez, até sobrarem só
          versos. Cada sextilha rima o segundo, o quarto e o sexto verso.
        </p>
        <p>Depois é só ler, copiar ou imprimir o folheto.</p>
      </div>
    </section>
  )
}
