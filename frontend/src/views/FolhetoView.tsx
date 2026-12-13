import { useCordel } from '../hooks/useCordel'

export function FolhetoView() {
  const { selectedTheme, cordel, loading, error, themesError, generate } = useCordel()
  return (
    <section>
      <button type="button" disabled={!selectedTheme || loading} onClick={() => void generate()}>
        Gerar Cordel
      </button>
      {(error ?? themesError) && <p role="alert">{error ?? themesError}</p>}
      {cordel && <pre>{cordel.poem}</pre>}
    </section>
  )
}
