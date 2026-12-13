import { Header } from './components/Header'
import { CordelProvider } from './context/CordelProvider'
import { useHashTab, type TabId } from './hooks/useHashTab'
import { ArvoreView } from './views/ArvoreView'
import { FolhetoView } from './views/FolhetoView'
import { GramaticaView } from './views/GramaticaView'
import { PassosView } from './views/PassosView'

const VIEWS: Record<TabId, () => React.JSX.Element> = {
  folheto: FolhetoView,
  passos: PassosView,
  arvore: ArvoreView,
  gramatica: GramaticaView,
}

export default function App() {
  const tab = useHashTab()
  const View = VIEWS[tab]

  return (
    <CordelProvider>
      <Header current={tab} />
      <main>
        <View />
      </main>
    </CordelProvider>
  )
}
