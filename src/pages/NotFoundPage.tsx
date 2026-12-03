import { Link } from "react-router-dom"

/** Même contenu que public/404.html pré-rendu (scripts/prerender.ts) : la réponse HTTP est un vrai 404. */
export function NotFoundPage() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-3">
      <h1 className="font-display text-4xl font-semibold">Page introuvable</h1>
      <p className="text-muted">Ce lien ne mène nulle part : la page a peut-être changé d'adresse, ou l'adresse contient une faute de frappe.</p>
      <ul className="grid gap-1 font-semibold">
        <li>
          <Link className="text-accent underline-offset-4 hover:underline" to="/">
            Faire le quiz d'orientation
          </Link>
        </li>
        <li>
          <Link className="text-accent underline-offset-4 hover:underline" to="/explorer">
            Explorer tous les métiers
          </Link>
        </li>
        <li>
          <Link className="text-accent underline-offset-4 hover:underline" to="/">
            Retourner à l'accueil
          </Link>
        </li>
      </ul>
    </div>
  )
}
