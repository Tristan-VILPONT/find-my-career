import { Link } from "react-router-dom"
import { GUIDES } from "../lib/guides.ts"

/** Ligne de liens compacte (haut de l'explorateur). */
export function GuidesInline() {
  return (
    <p className="mt-2 text-sm">
      Besoin d'idées ?{" "}
      {GUIDES.map((guide, index) => (
        <span key={guide.path}>
          {index > 0 ? " · " : ""}
          <Link className="font-semibold text-accent underline-offset-4 hover:underline" to={guide.path}>
            {guide.linkLabel}
          </Link>
        </span>
      ))}
    </p>
  )
}

/** Cartes vers les pages-guides (accueil, explorateur). */
export function GuidesLinks({ headingId = "guides" }: { headingId?: string }) {
  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <h2 id={headingId} className="font-display text-2xl font-semibold">
        Guides pour t'orienter
      </h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {GUIDES.map((guide) => (
          <li key={guide.path} className="rounded-3xl border border-line bg-card p-4">
            <Link className="font-semibold text-accent underline-offset-4 hover:underline" to={guide.path}>
              {guide.linkLabel}
            </Link>
            <p className="mt-1 text-sm leading-relaxed text-muted">{guide.teaser}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
