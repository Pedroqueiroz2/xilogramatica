import type { DerivationStep } from '../types/cordel'

/** Símbolo de uma produção: não-terminal (`<Heroi>`) ou terminal (texto do verso). */
export interface GrammarSymbol {
  text: string
  terminal: boolean
}

export interface ParsedProduction {
  lhs: string
  rhs: GrammarSymbol[]
}

/**
 * Um quadro do player. O quadro 0 é a forma inicial `[<Cordel>]`, que a API não manda;
 * o quadro `n` mostra a forma depois de `steps[n - 1]`.
 */
export interface DerivationFrame {
  /** Número exibido: "Passo 0" é o símbolo inicial. */
  index: number
  /** `null` no quadro 0, em que nenhuma regra foi aplicada ainda. */
  step: DerivationStep | null
  production: ParsedProduction | null
  form: string[]
  /** Posições `[start, end)` da forma ocupadas pelos símbolos que acabaram de entrar. */
  replaced: { start: number; end: number } | null
  /** Posição do não-terminal que o próximo passo vai expandir, ou `null` no último quadro. */
  nextIndex: number | null
}

export const isNonTerminal = (symbol: string) => /^<[^<>]+>$/.test(symbol)

/** Lê `<A> ::= "texto" <B>` (o formato de `DerivationStep.production`). */
export function parseProduction(production: string): ParsedProduction {
  const separator = production.indexOf('::=')
  if (separator < 0) return { lhs: production.trim(), rhs: [] }
  const lhs = production.slice(0, separator).trim()
  const rhs: GrammarSymbol[] = []
  for (const [token] of production.slice(separator + 3).matchAll(/<[^<>]+>|"(?:[^"\\]|\\.)*"/g)) {
    if (token.startsWith('<')) {
      rhs.push({ text: token, terminal: false })
    } else {
      rhs.push({ text: decodeQuoted(token), terminal: true })
    }
  }
  return { lhs, rhs }
}

function decodeQuoted(token: string): string {
  try {
    return JSON.parse(token) as string
  } catch {
    return token.slice(1, -1)
  }
}

export function buildFrames(
  steps: DerivationStep[],
  startSymbol = steps[0]?.non_terminal ?? '<Cordel>',
): DerivationFrame[] {
  const frames: DerivationFrame[] = [
    { index: 0, step: null, production: null, form: [startSymbol], replaced: null, nextIndex: null },
  ]
  steps.forEach((step, i) => {
    const previous = frames[i]
    // A regra trocou 1 símbolo por `length` símbolos; a diferença de tamanho diz quantos.
    const length = step.sentential_form.length - previous.form.length + 1
    previous.nextIndex = step.expanded_index
    frames.push({
      index: i + 1,
      step,
      production: parseProduction(step.production),
      form: step.sentential_form,
      replaced: { start: step.expanded_index, end: step.expanded_index + Math.max(length, 0) },
      nextIndex: null,
    })
  })
  return frames
}

/** `<Sextilha_AO>` casa com "sextilha", "<sext" ou "AO". */
export function matchesNonTerminal(nonTerminal: string, query: string): boolean {
  const needle = query.trim().replace(/[<>]/g, '').toLowerCase()
  if (!needle) return true
  return nonTerminal.replace(/[<>]/g, '').toLowerCase().includes(needle)
}

/** Quadros que passam no filtro; sem filtro, todos. O quadro 0 só aparece sem filtro. */
export function filterFrames(frames: DerivationFrame[], query: string): number[] {
  if (!query.trim()) return frames.map((frame) => frame.index)
  return frames
    .filter((frame) => frame.step && matchesNonTerminal(frame.step.non_terminal, query))
    .map((frame) => frame.index)
}

/** Não-terminais expandidos ao longo da derivação, na ordem em que aparecem. */
export function expandedNonTerminals(steps: DerivationStep[]): string[] {
  return [...new Set(steps.map((step) => step.non_terminal))]
}

/** Quebras de linha viram símbolos visíveis nos textos curtos (produção, lista). */
export function showTerminal(text: string): string {
  return text.replace(/\n/g, '↵')
}
