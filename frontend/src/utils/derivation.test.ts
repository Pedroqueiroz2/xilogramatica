import { describe, expect, it } from 'vitest'
import { sampleCordel } from '../mocks/sampleCordel'
import {
  buildFrames,
  expandedNonTerminals,
  filterFrames,
  isNonTerminal,
  matchesNonTerminal,
  parseProduction,
} from './derivation'

describe('parseProduction', () => {
  it('separa lado esquerdo, terminais e não-terminais', () => {
    expect(parseProduction('<Titulo> ::= "A Peleja de " <Heroi> " contra " <Antagonista>')).toEqual({
      lhs: '<Titulo>',
      rhs: [
        { text: 'A Peleja de ', terminal: true },
        { text: '<Heroi>', terminal: false },
        { text: ' contra ', terminal: true },
        { text: '<Antagonista>', terminal: false },
      ],
    })
  })

  it('decodifica escapes dos terminais', () => {
    expect(parseProduction('<A> ::= "\\n\\n" "diz \\"oi\\""').rhs.map((s) => s.text)).toEqual(['\n\n', 'diz "oi"'])
  })
})

describe('buildFrames', () => {
  const frames = buildFrames(sampleCordel.steps)

  it('começa no símbolo inicial e termina só com terminais', () => {
    expect(frames).toHaveLength(sampleCordel.steps.length + 1)
    expect(frames[0].form).toEqual(['<Cordel>'])
    expect(frames.at(-1)!.form.some(isNonTerminal)).toBe(false)
  })

  it('cada quadro aponta o não-terminal que o próximo passo expande', () => {
    for (const frame of frames.slice(0, -1)) {
      const next = frames[frame.index + 1].step!
      expect(frame.form[frame.nextIndex!]).toBe(next.non_terminal)
    }
    expect(frames.at(-1)!.nextIndex).toBeNull()
  })

  it('a faixa substituída contém exatamente o lado direito da regra', () => {
    for (const frame of frames.slice(1)) {
      const { start, end } = frame.replaced!
      expect(frame.form.slice(start, end)).toEqual(frame.production!.rhs.map((s) => s.text))
    }
  })
})

describe('filtro por não-terminal', () => {
  it('ignora sinais de menor e maior e caixa', () => {
    expect(matchesNonTerminal('<Sextilha_AO>', 'sextilha')).toBe(true)
    expect(matchesNonTerminal('<Sextilha_AO>', '<sext')).toBe(true)
    expect(matchesNonTerminal('<Conflito>', 'heroi')).toBe(false)
  })

  it('sem busca devolve todos os quadros; com busca, só passos daquele símbolo', () => {
    const frames = buildFrames(sampleCordel.steps)
    expect(filterFrames(frames, '  ')).toHaveLength(frames.length)
    const conflito = filterFrames(frames, 'Conflito')
    expect(conflito.length).toBeGreaterThan(0)
    expect(conflito.every((i) => frames[i].step!.non_terminal.includes('Conflito'))).toBe(true)
  })

  it('lista os não-terminais expandidos sem repetir', () => {
    const names = expandedNonTerminals(sampleCordel.steps)
    expect(names[0]).toBe('<Cordel>')
    expect(new Set(names).size).toBe(names.length)
  })
})
