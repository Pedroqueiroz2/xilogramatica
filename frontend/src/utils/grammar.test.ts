import { describe, expect, it } from 'vitest'
import { sampleGrammar } from '../mocks/sampleCordel'
import { countProductions, filterProductions, formalSummary, parseRule, ruleAnchor, validatorChecks } from './grammar'

describe('parseRule', () => {
  it('separa lado esquerdo, terminais e não-terminais', () => {
    expect(parseRule('<Titulo> ::= "A Peleja de " <Heroi>')).toEqual({
      lhs: '<Titulo>',
      rhs: [
        { text: 'A Peleja de ', terminal: true },
        { text: '<Heroi>', terminal: false },
      ],
    })
  })

  it('decodifica as quebras de linha', () => {
    expect(parseRule('<A> ::= "\\n\\n"').rhs[0].text).toBe('\n\n')
  })
})

describe('resumo formal', () => {
  it('|R| conta cada alternativa como uma produção', () => {
    expect(countProductions([{ lhs: '<A>', alternatives: [['x'], ['y'], ['<B>']] }])).toBe(3)
    const summary = formalSummary(sampleGrammar)
    expect(summary.v).toBe(sampleGrammar.non_terminals.length)
    expect(summary.r).toBeGreaterThanOrEqual(sampleGrammar.productions.length)
    expect(summary.s).toBe('<Cordel>')
  })

  it('a busca ignora <> e caixa e olha só o lado esquerdo', () => {
    const found = filterProductions(sampleGrammar.productions, '<conf')
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((p) => p.lhs.toLowerCase().includes('conf'))).toBe(true)
    expect(filterProductions(sampleGrammar.productions, ' ')).toHaveLength(sampleGrammar.productions.length)
  })

  it('âncoras são ids válidos e distintos', () => {
    const anchors = sampleGrammar.non_terminals.map(ruleAnchor)
    expect(new Set(anchors).size).toBe(anchors.length)
    expect(anchors.every((a) => /^[\w-]+$/.test(a))).toBe(true)
  })
})

describe('validatorChecks', () => {
  it('gramática válida: todas as verificações passam', () => {
    const { checks, other } = validatorChecks(sampleGrammar.validation)
    expect(checks.every((c) => c.status === 'ok')).toBe(true)
    expect(other).toEqual({ errors: [], warnings: [] })
  })

  it('associa as mensagens do validador às verificações', () => {
    const { checks, other } = validatorChecks({
      valid: false,
      errors: [
        'Símbolo improdutivo ou ciclo sem caso base detectado em <Loop>: não é possível derivar uma cadeia finita de terminais.',
        'Não-terminal indefinido <X> referenciado na produção de <A>.',
        'Erro novo que ninguém conhece.',
      ],
      warnings: ['Não-terminal inalcançável a partir de <Cordel>: <Solto>.'],
    })
    const status = Object.fromEntries(checks.map((c) => [c.label, c.status]))
    expect(status['Sem ciclos infinitos: todo símbolo chega a terminais']).toBe('erro')
    expect(status['Todo não-terminal usado tem regra']).toBe('erro')
    expect(status['Todo não-terminal é alcançável a partir de S']).toBe('aviso')
    expect(status['Símbolo inicial S definido']).toBe('ok')
    expect(other.errors).toEqual(['Erro novo que ninguém conhece.'])
  })
})
