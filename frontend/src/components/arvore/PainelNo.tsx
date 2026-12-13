import type { TreeNode } from '../../types/cordel'
import { parseRule } from '../../utils/grammar'
import { LadoDireito, NaoTerminal, Seta, Terminal } from '../Simbolos'
import styles from './PainelNo.module.css'

interface Props {
  entry: { node: TreeNode; depth: number; parent: TreeNode | null; text: string } | undefined
  collapsed: boolean
  onClose: () => void
  onCenter: () => void
  onExpandAll: () => void
  onCollapseAll: () => void
  onSelectParent: () => void
}

/** Detalhes do nó clicado: símbolo, tipo, produção aplicada e o texto da subárvore. */
export function PainelNo({ entry, collapsed, onClose, onCenter, onExpandAll, onCollapseAll, onSelectParent }: Props) {
  if (!entry) {
    return (
      <aside className={styles.painel} aria-label="Detalhes do nó">
        <h3>Detalhes do nó</h3>
        <p className={styles.dica}>
          Clique num nó da árvore para ver o símbolo, a produção aplicada e o texto que ele gera.
        </p>
      </aside>
    )
  }

  const { node, depth, parent, text } = entry
  const rule = node.rule_applied ? parseRule(node.rule_applied) : null
  const branch = node.children.length > 0

  return (
    <aside className={styles.painel} aria-label="Detalhes do nó">
      <div className={styles.topo}>
        <h3>{node.is_terminal ? 'Folha terminal' : 'Não-terminal'}</h3>
        <button type="button" className={styles.fechar} onClick={onClose}>
          Fechar
        </button>
      </div>

      <p className={styles.simbolo}>
        {node.is_terminal ? <Terminal text={node.symbol} /> : <NaoTerminal symbol={node.symbol} />}
      </p>

      <dl className={styles.dados}>
        <div>
          <dt>Tipo</dt>
          <dd>{node.is_terminal ? 'Terminal (Σ)' : 'Não-terminal (V)'}</dd>
        </div>
        <div>
          <dt>Profundidade</dt>
          <dd>{depth}</dd>
        </div>
        <div>
          <dt>Filhos</dt>
          <dd>{node.children.length}</dd>
        </div>
      </dl>

      <section>
        <h4>Produção aplicada</h4>
        {rule ? (
          <p className={styles.regra}>
            <NaoTerminal symbol={rule.lhs} />
            <Seta />
            <LadoDireito rhs={rule.rhs} />
          </p>
        ) : (
          <p className={styles.dica}>Nenhuma: terminais não são reescritos.</p>
        )}
      </section>

      <section>
        <h4>Texto gerado</h4>
        <p className={styles.texto}>{text.trim() === '' ? <em>(quebra de linha)</em> : text}</p>
      </section>

      <div className={styles.acoes}>
        <button type="button" onClick={onCenter}>
          Centralizar nó
        </button>
        {branch && (
          <>
            <button type="button" onClick={onExpandAll}>
              Expandir subárvore
            </button>
            <button type="button" onClick={onCollapseAll} disabled={collapsed}>
              Recolher subárvore
            </button>
          </>
        )}
        {parent && (
          <button type="button" onClick={onSelectParent}>
            Ir ao pai {parent.symbol}
          </button>
        )}
      </div>
    </aside>
  )
}
