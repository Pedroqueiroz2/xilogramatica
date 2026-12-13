import type { GenerateResponse } from '../types/cordel'

/** Título e estrofes em texto puro, separados por linhas em branco. */
export function cordelToText({ title, stanzas }: Pick<GenerateResponse, 'title' | 'stanzas'>): string {
  return [title, ...stanzas.map((verses) => verses.join('\n'))].join('\n\n')
}
