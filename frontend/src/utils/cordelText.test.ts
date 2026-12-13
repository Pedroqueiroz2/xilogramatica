import { expect, it } from 'vitest'
import { sampleCordel } from '../mocks/sampleCordel'
import { cordelToText } from './cordelText'

it('separa título e estrofes com uma linha em branco', () => {
  expect(cordelToText({ title: 'Título', stanzas: [['a', 'b'], ['c']] })).toBe('Título\n\na\nb\n\nc')
})

it('reproduz o poema devolvido pela API', () => {
  expect(cordelToText(sampleCordel)).toBe(sampleCordel.poem)
})
