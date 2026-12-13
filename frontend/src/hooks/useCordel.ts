import { useContext } from 'react'
import { CordelContext } from '../context/CordelContext'

/** Acesso ao tema, ao cordel atual e às ações de geração em qualquer aba. */
export function useCordel() {
  const state = useContext(CordelContext)
  if (!state) throw new Error('useCordel precisa estar dentro de <CordelProvider>.')
  return state
}
