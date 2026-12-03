import { buildGuide, type GuideModel } from "../lib/guides.ts"
import { readEmbedded } from "../lib/embedded.ts"
import { useCatalog } from "./CatalogProvider.tsx"

/**
 * Modèle d'un guide : d'abord les données incorporées au HTML (affichage immédiat, identique au pré-rendu),
 * sinon le catalogue chargé, sinon une version sans listes de fiches.
 */
export function useGuide(slug: string, pathname: string): GuideModel | undefined {
  const catalog = useCatalog()
  const embedded = readEmbedded(pathname)?.guide
  if (embedded && embedded.slug === slug) return embedded
  return buildGuide(slug, catalog.status === "ready" ? catalog.metiers : [])
}
