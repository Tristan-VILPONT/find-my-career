import { Link, useLocation } from "react-router-dom"
import { GuideBody } from "../components/GuideBody.tsx"
import { normalizePath } from "../lib/embedded.ts"
import { guideByPath } from "../lib/guides.ts"
import { useGuide } from "../state/useGuide.ts"
import { NotFoundPage } from "./NotFoundPage.tsx"

export function GuidePage() {
  const { pathname } = useLocation()
  const def = guideByPath(normalizePath(pathname))
  const guide = useGuide(def?.slug ?? "", pathname)
  if (!def || !guide) return <NotFoundPage />
  return (
    <article className="mx-auto grid w-full max-w-2xl gap-5">
      <nav aria-label="Fil d'Ariane" className="text-sm font-semibold">
        <Link className="text-accent underline-offset-4 hover:underline" to="/">
          Accueil
        </Link>
        {" › "}
        <span aria-current="page">{guide.h1}</span>
      </nav>
      <GuideBody guide={guide} />
    </article>
  )
}
