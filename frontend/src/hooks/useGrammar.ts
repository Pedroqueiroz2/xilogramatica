import { useCallback, useEffect, useState } from 'react'
import { fetchGrammar } from '../services/api'
import type { GrammarInfo } from '../types/cordel'

// A gramática de um tema não muda enquanto a página está aberta.
const cache = new Map<string, GrammarInfo>()

type State =
  | { status: 'idle' | 'loading'; grammar: null; error: null }
  | { status: 'ready'; grammar: GrammarInfo; error: null }
  | { status: 'error'; grammar: null; error: string }

/** `GET /api/grammar/{theme}`, com cache por tema e nova tentativa. */
export function useGrammar(theme: string | null) {
  const [state, setState] = useState<State & { theme: string | null }>(() => initial(theme))
  const [attempt, setAttempt] = useState(0)

  // Troca de tema: começa do cache, ou do carregamento, sem mostrar a gramática anterior.
  if (state.theme !== theme) setState(initial(theme))

  useEffect(() => {
    if (!theme || cache.has(theme)) return
    let active = true
    setState({ theme, status: 'loading', grammar: null, error: null })
    fetchGrammar(theme).then(
      (grammar) => {
        cache.set(theme, grammar)
        if (active) setState({ theme, status: 'ready', grammar, error: null })
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : 'Não foi possível carregar a gramática.'
        if (active) setState({ theme, status: 'error', grammar: null, error: message })
      },
    )
    return () => {
      active = false
    }
  }, [theme, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...state, retry }
}

function initial(theme: string | null): State & { theme: string | null } {
  const cached = theme ? cache.get(theme) : undefined
  if (cached) return { theme, status: 'ready', grammar: cached, error: null }
  return { theme, status: theme ? 'loading' : 'idle', grammar: null, error: null }
}
