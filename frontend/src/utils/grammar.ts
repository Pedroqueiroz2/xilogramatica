import type { GrammarInfo, Production, ValidationReport } from '../types/cordel'

export const isNonTerminal = (symbol: string) => /^<[^<>]+>$/.test(symbol)

/** Quebras de linha viram `↵` onde o texto aparece numa linha só. */
export const showTerminal = (text: string) => text.replace(/\n/g, '↵')

/** Símbolo de uma regra: não-terminal (`<Heroi>`) ou terminal (texto do verso). */
export interface RuleSymbol {
  text: string
  terminal: boolean
}

/** Lê `<A> ::= "texto" <B>`, o formato de `TreeNode.rule_applied`. */
export function parseRule(rule: string): { lhs: string; rhs: RuleSymbol[] } {
  const separator = rule.indexOf('::=')
  if (separator < 0) return { lhs: rule.trim(), rhs: [] }
  const rhs: RuleSymbol[] = []
  for (const [token] of rule.slice(separator + 3).matchAll(/<[^<>]+>|"(?:[^"\\]|\\.)*"/g)) {
    rhs.push(token.startsWith('<') ? { text: token, terminal: false } : { text: decodeQuoted(token), terminal: true })
  }
  return { lhs: rule.slice(0, separator).trim(), rhs }
}

function decodeQuoted(token: string): string {
  try {
    return JSON.parse(token) as string
  } catch {
    return token.slice(1, -1)
  }
}

/** Cada alternativa é uma produção A → α; |R| conta todas. */
export const countProductions = (productions: Production[]) =>
  productions.reduce((total, production) => total + production.alternatives.length, 0)

/** Busca por nome do lado esquerdo, sem `<>` e sem diferenciar caixa. */
export function filterProductions(productions: Production[], query: string): Production[] {
  const needle = query.trim().replace(/[<>]/g, '').toLowerCase()
  if (!needle) return productions
  return productions.filter((production) => production.lhs.replace(/[<>]/g, '').toLowerCase().includes(needle))
}

/** Âncora da regra de um não-terminal na lista R. */
export const ruleAnchor = (nonTerminal: string) => `regra-${nonTerminal.replace(/[^\w-]/g, '')}`

export type CheckStatus = 'ok' | 'aviso' | 'erro'

export interface ValidatorCheck {
  label: string
  status: CheckStatus
  messages: string[]
}

/**
 * As verificações de `src/validator.py`, cada uma com as mensagens que ela produziu.
 * As mensagens são casadas pelo começo do texto que o validador escreve.
 */
const CHECKS: { label: string; matches: RegExp; level: 'erro' | 'aviso' }[] = [
  { label: 'Símbolo inicial S definido', matches: /^Símbolo inicial/, level: 'erro' },
  {
    label: 'Regras bem formadas e sem produções vazias',
    matches: /^(Lado esquerdo inválido|Não-terminal .* não possui|Produção vazia)/,
    level: 'erro',
  },
  { label: 'Todo não-terminal usado tem regra', matches: /^Não-terminal indefinido/, level: 'erro' },
  {
    label: 'Sem ciclos infinitos: todo símbolo chega a terminais',
    matches: /^Símbolo improdutivo/,
    level: 'erro',
  },
  { label: 'Sem recursão que dependa de max_depth', matches: /^Recursão com caso base/, level: 'aviso' },
  { label: 'Todo não-terminal é alcançável a partir de S', matches: /^Não-terminal inalcançável/, level: 'aviso' },
]

export function validatorChecks({ errors, warnings }: ValidationReport): {
  checks: ValidatorCheck[]
  /** Mensagens que nenhuma verificação conhecida reconhece. */
  other: { errors: string[]; warnings: string[] }
} {
  const used = new Set<string>()
  const checks = CHECKS.map(({ label, matches, level }) => {
    const source = level === 'erro' ? errors : warnings
    const messages = source.filter((message) => matches.test(message))
    messages.forEach((message) => used.add(message))
    const status: CheckStatus = messages.length === 0 ? 'ok' : level
    return { label, status, messages }
  })
  return {
    checks,
    other: {
      errors: errors.filter((message) => !used.has(message)),
      warnings: warnings.filter((message) => !used.has(message)),
    },
  }
}

export const formalSummary = (grammar: GrammarInfo) => ({
  v: grammar.non_terminals.length,
  sigma: grammar.terminals_count,
  r: countProductions(grammar.productions),
  s: grammar.start_symbol,
})
