import { useEffect, useMemo, useState } from 'react'
import { useDerivationPlayer } from '../../hooks/useDerivationPlayer'
import type { DerivationStep } from '../../types/cordel'
import { buildFrames, expandedNonTerminals, filterFrames } from '../../utils/derivation'
import { Controles } from './Controles'
import { FormaSentencial } from './FormaSentencial'
import { ListaPassos } from './ListaPassos'
import { RegraAplicada } from './RegraAplicada'
import simbolo from './Simbolo.module.css'
import styles from './Derivacao.module.css'

type Modo = 'player' | 'lista'

export function Derivacao({ steps }: { steps: DerivationStep[] }) {
  const frames = useMemo(() => buildFrames(steps), [steps])
  const nonTerminals = useMemo(() => expandedNonTerminals(steps), [steps])
  const [modo, setModo] = useState<Modo>('player')
  const [query, setQuery] = useState('')
  const visible = useMemo(() => filterFrames(frames, query), [frames, query])
  const player = useDerivationPlayer(frames.length, visible)
  const total = frames.length - 1
  const frame = frames[player.current]

  const filter = (value: string) => {
    setQuery(value)
    const matches = filterFrames(frames, value)
    // Leva o player ao primeiro passo do símbolo buscado, se o atual não for um deles.
    if (matches.length > 0 && !matches.includes(player.current)) player.goTo(matches[0])
  }

  const abrir = (index: number) => {
    player.pause()
    player.goTo(index)
    setModo('player')
  }

  // Atalhos para apresentar sem mouse: ← → Home End e espaço.
  useEffect(() => {
    if (modo !== 'player') return
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target as HTMLElement
      // Campos de texto e o slider já usam essas teclas; nos rádios só as setas.
      if (target.closest('textarea, select, input:not([type="radio"])')) return
      if (target.matches('input[type="radio"]') && event.key.startsWith('Arrow')) return
      const actions: Record<string, (() => void) | null> = {
        ArrowLeft: player.previous,
        ArrowRight: player.next,
        Home: player.first,
        End: player.last,
        // Espaço num botão já o aciona; aqui só fora deles.
        ' ': target.closest('button') ? null : player.togglePlay,
      }
      const action = actions[event.key]
      if (!action) return
      event.preventDefault()
      if (event.key !== ' ') player.pause()
      action()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modo, player])

  const filtrando = query.trim() !== ''

  return (
    <div className={styles.derivacao}>
      <div className={styles.barra}>
        <div className={styles.modos} role="radiogroup" aria-label="Visualização">
          {(['player', 'lista'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={modo === value}
              onClick={() => {
                player.pause()
                setModo(value)
              }}
            >
              {value === 'player' ? 'Player' : 'Lista de passos'}
            </button>
          ))}
        </div>

        <div className={styles.busca}>
          <label htmlFor="filtro-nt">Filtrar por não-terminal</label>
          <div className={styles.campo}>
            <input
              id="filtro-nt"
              type="search"
              list="nao-terminais"
              placeholder="ex.: Conflito, Sextilha"
              autoComplete="off"
              value={query}
              onChange={(event) => filter(event.target.value)}
            />
          </div>
          <datalist id="nao-terminais">
            {nonTerminals.map((name) => (
              <option key={name} value={name.slice(1, -1)} />
            ))}
          </datalist>
          <p role="status" className={styles.contagem}>
            {filtrando
              ? visible.length === 0
                ? 'Nenhum passo expande esse símbolo.'
                : `${visible.length} de ${total} passos`
              : `${total} passos`}
          </p>
        </div>
      </div>

      {modo === 'player' ? (
        <div className={styles.player}>
          <RegraAplicada frame={frame} total={total} />
          <Controles player={player} total={total} />
          <FormaSentencial frame={frame} />
          <p className={styles.legenda}>
            <span className={simbolo.naoTerminal}>&lt;A&gt;</span> não-terminal
            <span className={styles.amostraNovo}>texto</span> acabou de entrar
            <span className={`${simbolo.naoTerminal} ${styles.amostraProximo}`}>▸ &lt;B&gt;</span> próximo a expandir
          </p>
        </div>
      ) : (
        <ListaPassos frames={frames} visible={visible} current={player.current} onSelect={abrir} />
      )}
    </div>
  )
}
