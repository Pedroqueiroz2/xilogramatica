import { ErrorNotice } from '../components/ErrorNotice'
import { GramaticaFormal } from '../components/gramatica/GramaticaFormal'
import { useCordel } from '../hooks/useCordel'
import { useGrammar } from '../hooks/useGrammar'
import styles from './GramaticaView.module.css'

export function GramaticaView() {
  const { themes, themesLoading, themesError, reloadThemes, selectedTheme, selectTheme } = useCordel()
  const grammar = useGrammar(selectedTheme)

  return (
    <div className={styles.view}>
      <div className={styles.temas}>
        <p className={styles.rotulo}>Gramática do tema</p>
        <div role="radiogroup" aria-label="Tema" className={styles.opcoes}>
          {themes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={theme.id === selectedTheme}
              onClick={() => selectTheme(theme.id)}
            >
              {theme.name}
            </button>
          ))}
        </div>
      </div>

      {themesLoading && <p role="status">Buscando temas…</p>}
      {themesError && <ErrorNotice message={themesError} onRetry={reloadThemes} />}
      {!themesLoading && !themesError && themes.length === 0 && <p>Nenhum tema encontrado em grammar/temas.</p>}

      {grammar.status === 'loading' && <p role="status">Carregando a gramática…</p>}
      {grammar.status === 'error' && <ErrorNotice message={grammar.error} onRetry={grammar.retry} />}
      {grammar.status === 'ready' && <GramaticaFormal key={grammar.grammar.theme} grammar={grammar.grammar} />}
    </div>
  )
}
