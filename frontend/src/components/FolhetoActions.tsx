import { useEffect, useState } from 'react'
import { useCordel } from '../hooks/useCordel'
import type { GenerateResponse } from '../types/cordel'
import { cordelToText } from '../utils/cordelText'
import styles from './FolhetoActions.module.css'

const TOAST_MS = 3500

export function FolhetoActions({ cordel }: { cordel: GenerateResponse }) {
  const { setSeedInput } = useCordel()
  // O objeto novo a cada aviso reinicia o tempo, mesmo com texto igual.
  const [toast, setToast] = useState<{ text: string } | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cordelToText(cordel))
      setToast({ text: 'Cordel copiado.' })
    } catch {
      setToast({ text: 'O navegador não deixou copiar. Selecione o texto e copie à mão.' })
    }
  }

  const reuseSeed = () => {
    setSeedInput(String(cordel.seed))
    setToast({ text: `Seed ${cordel.seed} colocada no campo.` })
  }

  return (
    <div className={styles.actions}>
      <button type="button" onClick={() => void copy()}>
        Copiar Cordel
      </button>
      <button type="button" onClick={() => window.print()}>
        Imprimir / Salvar PDF
      </button>
      <button type="button" onClick={reuseSeed}>
        Reusar esta seed
      </button>
      <div role="status" className={styles.live}>
        {toast && <p className={styles.toast}>{toast.text}</p>}
      </div>
    </div>
  )
}
