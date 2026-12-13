import { useState, type FormEvent } from 'react'
import { gravuraDoTema } from '../assets/gravuras'
import { useCordel } from '../hooks/useCordel'
import { parseSeed } from '../utils/seed'
import { ErrorNotice } from './ErrorNotice'
import styles from './GeneratorPanel.module.css'

export function GeneratorPanel() {
  const {
    themes,
    themesLoading,
    themesError,
    reloadThemes,
    selectedTheme,
    selectTheme,
    seedInput,
    setSeedInput,
    loading,
    error,
    generate,
    retry,
  } = useCordel()
  const [submitted, setSubmitted] = useState(false)

  const parsed = parseSeed(seedInput)
  const seedError = submitted && !parsed.ok ? parsed.message : null
  const description = themes.find((theme) => theme.id === selectedTheme)?.description

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (parsed.ok) void generate(parsed.seed)
  }

  return (
    <form className={styles.panel} onSubmit={submit} noValidate>
      <fieldset className={styles.themes}>
        <legend>Tema</legend>
        {themes.map((theme) => (
          <label key={theme.id} className={styles.theme}>
            <input
              type="radio"
              name="theme"
              value={theme.id}
              checked={theme.id === selectedTheme}
              onChange={() => selectTheme(theme.id)}
            />
            <img src={gravuraDoTema(theme.id)} alt="" width={60} height={60} />
            <span>{theme.name}</span>
          </label>
        ))}
        {themesLoading && <p role="status">Buscando temas…</p>}
        {themesError && <ErrorNotice message={themesError} onRetry={reloadThemes} />}
        {!themesLoading && !themesError && themes.length === 0 && (
          <p>Nenhum tema encontrado em grammar/temas.</p>
        )}
        {description && <p className={styles.description}>{description}</p>}
      </fieldset>

      <div className={styles.seed}>
        <label htmlFor="seed">
          Seed <span>(opcional)</span>
        </label>
        <div className={styles.field}>
          <input
            id="seed"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Sortear"
            value={seedInput}
            onChange={(event) => setSeedInput(event.target.value)}
            aria-invalid={seedError !== null}
            aria-describedby="seed-help"
          />
        </div>
        <p id="seed-help" className={seedError ? styles.seedError : undefined}>
          {seedError ?? 'O mesmo número no mesmo tema repete o cordel.'}
        </p>
      </div>

      <button type="submit" className={styles.submit} disabled={loading || !selectedTheme}>
        {loading ? 'Gerando…' : 'Gerar Cordel'}
      </button>
      {error && <ErrorNotice message={error} busy={loading} onRetry={() => void retry()} />}
    </form>
  )
}
