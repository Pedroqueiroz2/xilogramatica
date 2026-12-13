/**
 * Dados de exemplo para desenvolver sem a API (`VITE_USE_MOCK=true`).
 *
 * Os dois JSON são respostas reais da API para o tema `sertao` (o cordel usa seed 42),
 * então poema, passos, árvore e gramática são coerentes entre si.
 */
import type { GenerateRequest, GenerateResponse, GrammarInfo, Theme } from '../types/cordel'
import cordelJson from './cordel-sertao-42.json'
import grammarJson from './gramatica-sertao.json'

export const sampleCordel: GenerateResponse = cordelJson
export const sampleGrammar: GrammarInfo = grammarJson

export const sampleThemes: Theme[] = [
  {
    id: 'sertao',
    name: 'Sertão',
    description: 'Histórias de vaqueiros, cantadores, seca, coragem e peleja no sertão nordestino.',
  },
  { id: 'folclore', name: 'Folclore', description: 'Tema de exemplo, com o poema do sertão.' },
  { id: 'cotidiano', name: 'Cotidiano', description: 'Tema de exemplo, com o poema do sertão.' },
  { id: 'tecnologia', name: 'Tecnologia', description: 'Tema de exemplo, com o poema do sertão.' },
]

/** O poema é sempre o mesmo; só o tema e a seed acompanham o pedido. */
export function mockGenerate({ theme, seed }: GenerateRequest): GenerateResponse {
  return { ...sampleCordel, theme, seed: seed ?? Math.floor(Math.random() * 2 ** 31) }
}

export function mockGrammar(theme: string): GrammarInfo {
  return { ...sampleGrammar, theme }
}
