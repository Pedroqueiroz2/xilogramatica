import { useSyncExternalStore } from 'react'

export const TABS = [
  { id: 'folheto', label: 'Folheto' },
  { id: 'passos', label: 'Passo a Passo' },
  { id: 'arvore', label: 'Árvore de Derivação' },
  { id: 'gramatica', label: 'Gramática Formal' },
] as const

export type TabId = (typeof TABS)[number]['id']

export function tabFromHash(hash: string): TabId {
  return TABS.find((tab) => `#${tab.id}` === hash)?.id ?? 'folheto'
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** Aba atual, lida do hash da URL (`#folheto`, `#passos`, `#arvore`, `#gramatica`). */
export function useHashTab(): TabId {
  return useSyncExternalStore(subscribe, () => tabFromHash(window.location.hash))
}
