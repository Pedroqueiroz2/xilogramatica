/** Tipos do contrato JSON da API (ver Issue #2). */

export interface Theme {
  id: string
  name: string
  description: string
}

export interface GenerateRequest {
  theme: string
  /** Quando omitida, a API sorteia uma seed e a devolve na resposta. */
  seed?: number
  max_depth?: number
}

export interface DerivationStats {
  total_steps: number
  max_depth_reached: number
  stanza_count: number
}

/**
 * Um passo da derivação mais à esquerda.
 *
 * `sentential_form` é a forma sentencial DEPOIS de aplicar `production`. Por isso
 * `steps[0]` já traz `<Cordel>` expandido, e não a forma inicial `["<Cordel>"]`.
 */
export interface DerivationStep {
  step: number
  non_terminal: string
  production: string
  sentential_form: string[]
  /**
   * Posição em que `non_terminal` estava na forma anterior; é também onde começam,
   * em `sentential_form`, os símbolos que o substituíram.
   */
  expanded_index: number
}

export interface TreeNode {
  id: string
  symbol: string
  is_terminal: boolean
  /** `null` nas folhas terminais. */
  rule_applied: string | null
  children: TreeNode[]
}

export interface GenerateResponse {
  theme: string
  seed: number
  title: string
  poem: string
  stanzas: string[][]
  stats: DerivationStats
  steps: DerivationStep[]
  tree: TreeNode
}

export interface Production {
  lhs: string
  alternatives: string[][]
}

export interface ValidationReport {
  valid: boolean
  errors: string[]
  warnings: string[]
}

export interface GrammarInfo {
  theme: string
  start_symbol: string
  non_terminals: string[]
  terminals_count: number
  terminals_sample: string[]
  productions: Production[]
  validation: ValidationReport
}
