import { ArvoreDerivacao } from '../components/arvore/ArvoreDerivacao'
import { ReservedTab } from '../components/ReservedTab'
import { useCordel } from '../hooks/useCordel'

export function ArvoreView() {
  const { cordel } = useCordel()

  // Sem cordel, o aviso padrão das abas de inspeção leva até o Folheto.
  if (!cordel) {
    return (
      <ReservedTab
        title="Árvore de Derivação"
        description="Aqui aparece a árvore que liga o símbolo inicial <Cordel> a cada verso do poema."
      />
    )
  }

  // Cordel novo, árvore do zero.
  return <ArvoreDerivacao key={`${cordel.theme}-${cordel.seed}`} tree={cordel.tree} />
}
