import { Link, useLocation, useParams } from "react-router-dom"
import { Heart } from "lucide-react"
import { findMetier } from "../lib/catalog.ts"
import { readEmbedded, servedAsNotFound } from "../lib/embedded.ts"
import { metiersProches, nomSimple } from "../lib/seo.ts"
import { hasProfile, scorer } from "../lib/scoring.ts"
import { useCatalog } from "../state/CatalogProvider.tsx"
import { useLibrary } from "../state/LibraryProvider.tsx"
import { useQuiz } from "../state/QuizProvider.tsx"
import { FicheBody } from "../components/FicheBody.tsx"
import { Button } from "../components/ui/button.tsx"
import { NotFoundPage } from "./NotFoundPage.tsx"

export function MetierPage() {
  const { id = "" } = useParams()
  const { pathname } = useLocation()
  const catalog = useCatalog()
  const quiz = useQuiz()
  const library = useLibrary()
  // Données incorporées au HTML pré-rendu : la fiche s'affiche tout de suite (pas de « Chargement… »),
  // exactement comme le HTML déjà servi, donc sans saut de mise en page (CLS).
  const embedded = readEmbedded(pathname)?.fiche
  const fromEmbedded = embedded && embedded.metier.id === id ? embedded : undefined
  const metier = (catalog.status === "ready" ? findMetier(catalog.metiers, id) : undefined) ?? fromEmbedded?.metier
  const profile = hasProfile(quiz.answers, quiz.interets)
  const score = metier && profile ? scorer(metier, quiz.answers, quiz.interets) : undefined

  if (!metier && servedAsNotFound(pathname) && catalog.status !== "ready") return <NotFoundPage />

  return (
    <article className="mx-auto grid w-full max-w-2xl gap-4">
      <nav aria-label="Fil d'Ariane" className="text-sm font-semibold">
        <Link className="text-accent underline-offset-4 hover:underline" to="/">Accueil</Link>
        {" › "}
        <Link className="text-accent underline-offset-4 hover:underline" to="/explorer">Explorer les métiers</Link>
      </nav>
      {catalog.status === "loading" && !metier ? <p role="status">Chargement de la fiche…</p> : null}
      {catalog.status === "error" && !metier ? (
        <div role="alert">
          <p>{catalog.error}</p>
          <Button className="mt-3" onClick={catalog.reload}>
            Réessayer
          </Button>
        </div>
      ) : null}
      {catalog.status === "ready" && !metier ? <NotFoundPage /> : null}
      {metier ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="font-display text-4xl leading-tight font-semibold text-balance">{metier.nom}</h1>
            {score ? <p className="text-3xl font-semibold text-accent tabular-nums">{score.pct}&nbsp;%</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" aria-pressed={library.isFavorite(metier.id)} onClick={() => library.toggleFavorite(metier.id)}>
              <Heart aria-hidden="true" className={library.isFavorite(metier.id) ? "fill-accent text-accent" : ""} size={18} />
              {library.isFavorite(metier.id) ? "Dans tes favoris" : "Ajouter aux favoris"}
            </Button>
            <Button variant={library.isCompared(metier.id) ? "default" : "outline"} size="sm" aria-pressed={library.isCompared(metier.id)} onClick={() => library.toggleCompare(metier.id)}>
              {library.isCompared(metier.id) ? "Dans la comparaison" : "Comparer"}
            </Button>
          </div>
          <FicheBody metier={metier} score={score} />
          <section aria-labelledby="proches">
            <h2 id="proches" className="font-display text-xl font-semibold">Métiers proches de {nomSimple(metier.nom)}</h2>
            <ul className="mt-2 grid gap-1">
              {(catalog.status === "ready"
                ? metiersProches(metier, catalog.metiers)
                : (fromEmbedded?.proches ?? [])
              ).map((autre) => (
                <li key={autre.id}>
                  <Link className="text-accent underline-offset-4 hover:underline" to={`/metier/${autre.id}`}>{nomSimple(autre.nom)}</Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </article>
  )
}
