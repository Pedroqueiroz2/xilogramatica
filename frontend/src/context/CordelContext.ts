import { createContext } from 'react'
import type { GenerateResponse, Theme } from '../types/cordel'

export interface CordelState {
  themes: Theme[]
  themesLoading: boolean
  themesError: string | null
  reloadThemes: () => void

  /** Tema marcado no seletor. Pode diferir de `cordel.theme` até a próxima geração. */
  selectedTheme: string | null
  selectTheme: (id: string) => void

  /** Conteúdo do campo de seed, guardado aqui para sobreviver à troca de aba. */
  seedInput: string
  setSeedInput: (value: string) => void

  /** Último cordel gerado, ou `null` antes da primeira geração. */
  cordel: GenerateResponse | null
  loading: boolean
  error: string | null
  /** Gera um cordel com o tema selecionado. Sem `seed`, a API sorteia uma. */
  generate: (seed?: number) => Promise<void>
  /** Repete o último pedido de geração. */
  retry: () => Promise<void>
}

export const CordelContext = createContext<CordelState | null>(null)
