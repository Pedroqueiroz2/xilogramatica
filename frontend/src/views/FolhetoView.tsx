import { useEffect, useRef, useState } from 'react'
import { Folheto, FolhetoVazio } from '../components/Folheto'
import { FolhetoActions } from '../components/FolhetoActions'
import { GeneratorPanel } from '../components/GeneratorPanel'
import { useCordel } from '../hooks/useCordel'
import styles from './FolhetoView.module.css'

export function FolhetoView() {
  const { cordel, themes } = useCordel()
  const result = useRef<HTMLDivElement>(null)
  // Cordel que já existia ao abrir a aba: só os gerados depois dele são animados.
  const [initial] = useState(cordel)
  const isNew = cordel !== null && cordel !== initial

  // A chave muda a cada geração para que a animação recomece.
  const [keyed, setKeyed] = useState({ cordel, key: 0 })
  if (keyed.cordel !== cordel) setKeyed({ cordel, key: keyed.key + 1 })

  useEffect(() => {
    // Em telas estreitas o folheto fica abaixo do painel, fora da vista.
    if (isNew && window.matchMedia('(max-width: 80rem)').matches) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      result.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
    }
  }, [cordel, isNew])

  return (
    <div className={styles.layout}>
      <GeneratorPanel />
      <div ref={result} className={styles.result}>
        {cordel ? (
          <>
            <FolhetoActions cordel={cordel} />
            <Folheto
              key={keyed.key}
              cordel={cordel}
              themeName={themes.find((theme) => theme.id === cordel.theme)?.name ?? cordel.theme}
              animate={isNew}
            />
          </>
        ) : (
          <FolhetoVazio />
        )}
      </div>
    </div>
  )
}
