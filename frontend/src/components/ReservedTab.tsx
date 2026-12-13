import { useCordel } from '../hooks/useCordel'
import styles from './ReservedTab.module.css'

/** Abertura das abas de inspeção: o que a aba mostra, ou o convite para gerar um cordel. */
export function ReservedTab({ title, description }: { title: string; description: string }) {
  const { cordel } = useCordel()
  return (
    <div className={styles.shadow}>
      <section className={styles.sheet}>
        <h2>{title}</h2>
        <p>{description}</p>
        {cordel ? (
          <p>
            Cordel atual: <strong>{cordel.title}</strong>, com {cordel.stats.total_steps} passos de derivação.
          </p>
        ) : (
          <p>
            Nenhum cordel gerado ainda. <a href="#folheto">Gerar um na aba Folheto</a>
          </p>
        )}
      </section>
    </div>
  )
}
