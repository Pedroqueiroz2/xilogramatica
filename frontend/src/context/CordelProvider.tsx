import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { fetchThemes, generateCordel } from '../services/api'
import type { GenerateRequest, GenerateResponse, Theme } from '../types/cordel'
import { CordelContext, type CordelState } from './CordelContext'

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Algo deu errado. Tente de novo.'

export function CordelProvider({ children }: { children: ReactNode }) {
  const [themes, setThemes] = useState<Theme[]>([])
  const [themesLoading, setThemesLoading] = useState(true)
  const [themesError, setThemesError] = useState<string | null>(null)
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null)
  const [seedInput, setSeedInput] = useState('')
  const [cordel, setCordel] = useState<GenerateResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastRequest = useRef<GenerateRequest | null>(null)

  const reloadThemes = useCallback(async () => {
    setThemesLoading(true)
    setThemesError(null)
    try {
      const list = await fetchThemes()
      setThemes(list)
      setSelectedTheme((current) => current ?? list[0]?.id ?? null)
    } catch (e) {
      setThemesError(messageOf(e))
    } finally {
      setThemesLoading(false)
    }
  }, [])

  useEffect(() => {
    void reloadThemes()
  }, [reloadThemes])

  const run = useCallback(async (request: GenerateRequest) => {
    lastRequest.current = request
    setLoading(true)
    setError(null)
    try {
      setCordel(await generateCordel(request))
    } catch (e) {
      // O cordel anterior continua na tela.
      setError(messageOf(e))
    } finally {
      setLoading(false)
    }
  }, [])

  const generate = useCallback(
    async (seed?: number) => {
      if (selectedTheme) await run({ theme: selectedTheme, seed })
    },
    [run, selectedTheme],
  )

  const retry = useCallback(async () => {
    if (lastRequest.current) await run(lastRequest.current)
  }, [run])

  const value = useMemo<CordelState>(
    () => ({
      themes,
      themesLoading,
      themesError,
      reloadThemes,
      selectedTheme,
      selectTheme: setSelectedTheme,
      seedInput,
      setSeedInput,
      cordel,
      loading,
      error,
      generate,
      retry,
    }),
    [themes, themesLoading, themesError, reloadThemes, selectedTheme, seedInput, cordel, loading, error, generate, retry],
  )

  return <CordelContext value={value}>{children}</CordelContext>
}
