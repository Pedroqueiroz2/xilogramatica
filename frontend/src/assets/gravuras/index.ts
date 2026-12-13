import cotidiano from './cotidiano.svg'
import folclore from './folclore.svg'
import sertao from './sertao.svg'
import tecnologia from './tecnologia.svg'
import viola from './viola.svg'

const GRAVURAS: Record<string, string> = { sertao, folclore, cotidiano, tecnologia }

/** Gravura do tema; a viola ilustra a capa inicial e os temas sem desenho próprio. */
export function gravuraDoTema(theme: string | null): string {
  return (theme !== null && GRAVURAS[theme]) || viola
}
