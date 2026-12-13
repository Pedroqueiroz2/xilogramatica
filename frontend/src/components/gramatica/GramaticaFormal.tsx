import { useEffect, useMemo, useState } from 'react'
import type { GrammarInfo } from '../../types/cordel'
import { filterProductions, formalSummary, isNonTerminal, ruleAnchor } from '../../utils/grammar'
import { LadoDireito, NaoTerminal, Seta, Terminal } from '../Simbolos'
import { Validador } from './Validador'
import styles from './GramaticaFormal.module.css'

export function GramaticaFormal({ grammar }: { grammar: GrammarInfo }) {
  const summary = formalSummary(grammar)
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState<{ symbol: string; n: number } | null>(null)
  const visible = useMemo(() => filterProductions(grammar.productions, query), [grammar, query])
  const defined = useMemo(() => new Set(grammar.productions.map((p) => p.lhs)), [grammar])

  /** Salta até a regra de um não-terminal, limpando a busca se ela a esconde. */
  const jump = (symbol: string) => {
    if (!defined.has(symbol)) return
    if (!visible.some((p) => p.lhs === symbol)) setQuery('')
    // Contador novo a cada clique: repetir o mesmo símbolo também rola e pisca.
    setTarget((current) => ({ symbol, n: (current?.n ?? 0) + 1 }))
  }

  useEffect(() => {
    if (!target) return
    const element = document.getElementById(ruleAnchor(target.symbol))
    if (!element) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    element.focus({ preventScroll: true })
  }, [target])

  return (
    <div className={styles.gramatica}>
      <section className={styles.sombra} aria-labelledby="definicao">
        <div className={styles.folha}>
          <h2 id="definicao" className={styles.tupla}>
            G = (V, Σ, R, S)
          </h2>

          <dl className={styles.metricas}>
            <div>
              <dt>|V| não-terminais</dt>
              <dd>{summary.v}</dd>
            </div>
            <div>
              <dt>|Σ| terminais</dt>
              <dd>{summary.sigma}</dd>
            </div>
            <div>
              <dt>|R| produções</dt>
              <dd>{summary.r}</dd>
            </div>
            <div>
              <dt>S símbolo inicial</dt>
              <dd>
                <NaoTerminal symbol={summary.s} onJump={jump} />
              </dd>
            </div>
          </dl>

          <dl className={styles.conjuntos}>
            <div>
              <dt>V =</dt>
              <dd>
                <span className={styles.chave}>{'{'}</span>
                <span className={styles.lista}>
                  {grammar.non_terminals.map((symbol) => (
                    <NaoTerminal key={symbol} symbol={symbol} onJump={jump} />
                  ))}
                </span>
                <span className={styles.chave}>{'}'}</span>
              </dd>
            </div>
            <div>
              <dt>Σ =</dt>
              <dd>
                <span className={styles.chave}>{'{'}</span>
                <span className={styles.lista}>
                  {grammar.terminals_sample.map((text, i) => (
                    <Terminal key={i} text={text} />
                  ))}
                  {grammar.terminals_count > grammar.terminals_sample.length && (
                    <span className={styles.resto}>
                      … e mais {grammar.terminals_count - grammar.terminals_sample.length} terminais
                    </span>
                  )}
                </span>
                <span className={styles.chave}>{'}'}</span>
              </dd>
            </div>
            <div>
              <dt>R =</dt>
              <dd>
                as {summary.r} produções abaixo, em {grammar.productions.length} regras agrupadas pelo lado esquerdo
              </dd>
            </div>
            <div>
              <dt>S =</dt>
              <dd>
                <NaoTerminal symbol={summary.s} onJump={jump} />
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <Validador report={grammar.validation} />

      <section className={styles.producoes} aria-labelledby="producoes">
        <div className={styles.busca}>
          <h2 id="producoes">Produções R</h2>
          <div className={styles.campo}>
            <label htmlFor="filtro-regras" className={styles.oculto}>
              Filtrar produções por não-terminal
            </label>
            <input
              id="filtro-regras"
              type="search"
              placeholder="Filtrar por não-terminal, ex.: Rima, Conflito"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <p role="status" className={styles.contagem}>
            {visible.length === grammar.productions.length
              ? `${visible.length} regras. Clique num não-terminal à direita para ir à regra dele.`
              : visible.length === 0
                ? 'Nenhuma regra com esse nome.'
                : `${visible.length} de ${grammar.productions.length} regras`}
          </p>
        </div>

        <div className={styles.sombra}>
          <ol className={styles.regras}>
            {visible.map(({ lhs, alternatives }) => (
              <li
                key={target?.symbol === lhs ? `${lhs}-${target.n}` : lhs}
                id={ruleAnchor(lhs)}
                tabIndex={-1}
                className={`${styles.regra} ${target?.symbol === lhs ? styles.alvo : ''}`}
              >
                <span className={styles.lhs}>
                  <NaoTerminal symbol={lhs} />
                  <Seta />
                </span>
                <ul className={styles.alternativas}>
                  {alternatives.map((alternative, i) => (
                    <li key={i}>
                      {i > 0 && <span className={styles.barra}>|</span>}
                      <LadoDireito
                        rhs={alternative.map((text) => ({ text, terminal: !isNonTerminal(text) }))}
                        onJump={jump}
                      />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
