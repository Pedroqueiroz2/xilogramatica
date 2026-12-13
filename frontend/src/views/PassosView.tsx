import { Derivacao } from '../components/derivacao/Derivacao'
import { useCordel } from '../hooks/useCordel'
import styles from './PassosView.module.css'

export function PassosView() {
  const { cordel } = useCordel()

  if (!cordel) {
    return (
      <div className={styles.shadow}>
        <section className={styles.vazio}>
          <h2>Passo a Passo</h2>
          <p>
            Aqui a gramática sai do símbolo &lt;Cordel&gt; e troca um não-terminal por vez, até o poema ficar só com
            versos.
          </p>
          <p>
            Nenhum cordel gerado ainda. <a href="#folheto">Gerar um na aba Folheto</a>
          </p>
        </section>
      </div>
    )
  }

  // Cordel novo, player do zero.
  return <Derivacao key={`${cordel.theme}-${cordel.seed}`} steps={cordel.steps} />
}
