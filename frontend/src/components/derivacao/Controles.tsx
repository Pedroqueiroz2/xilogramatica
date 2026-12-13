import { SPEEDS, type Speed, type useDerivationPlayer } from '../../hooks/useDerivationPlayer'
import styles from './Controles.module.css'

type Player = ReturnType<typeof useDerivationPlayer>

export function Controles({ player, total }: { player: Player; total: number }) {
  const { current, playing, speed } = player
  const atStart = player.previous === null
  const atEnd = player.next === null

  return (
    <div className={styles.controles}>
      <div className={styles.botoes} role="group" aria-label="Navegação dos passos">
        <button type="button" onClick={player.first} disabled={atStart} title="Primeiro (Home)">
          <span aria-hidden>⏮</span> Primeiro
        </button>
        <button type="button" onClick={player.previous ?? undefined} disabled={atStart} title="Anterior (←)">
          <span aria-hidden>◀</span> Anterior
        </button>
        <button type="button" className={styles.play} onClick={player.togglePlay} title="Play / Pause (espaço)">
          {playing ? (
            <>
              <span aria-hidden>⏸</span> Pausar
            </>
          ) : (
            <>
              <span aria-hidden>▶</span> {atEnd ? 'Repetir' : 'Play'}
            </>
          )}
        </button>
        <button type="button" onClick={player.next ?? undefined} disabled={atEnd} title="Próximo (→)">
          Próximo <span aria-hidden>▶</span>
        </button>
        <button type="button" onClick={player.last} disabled={atEnd} title="Último (End)">
          Último <span aria-hidden>⏭</span>
        </button>
      </div>

      <fieldset className={styles.velocidade}>
        <legend>Velocidade</legend>
        {SPEEDS.map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="velocidade"
              checked={speed === value}
              onChange={() => player.setSpeed(value as Speed)}
            />
            <span>{String(value).replace('.', ',')}x</span>
          </label>
        ))}
      </fieldset>

      <label className={styles.trilha}>
        <span className={styles.oculto}>Ir para o passo</span>
        <input
          type="range"
          min={0}
          max={total}
          value={current}
          aria-valuetext={`Passo ${current} de ${total}`}
          onChange={(event) => {
            player.pause()
            player.goTo(Number(event.target.value))
          }}
        />
      </label>
    </div>
  )
}
