import type { GuideModel } from "./guides.ts"
import type { Metier } from "./types.ts"

/**
 * Données incorporées au HTML par le pré-rendu (<script type="application/json" id="qmmc-page">).
 * Elles permettent au client d'afficher tout de suite la même page que le HTML pré-rendu,
 * sans attendre /data/catalog.json : plus de « Chargement… » ni de saut de mise en page.
 */
export type EmbeddedPage = {
  path: string
  /** Page servie avec le statut 404 (404.html) : le client sait tout de suite que l'adresse demandée n'existe pas. */
  notFound?: boolean
  fiche?: { metier: Metier; proches: { id: string; nom: string }[] }
  guide?: GuideModel
}

export const EMBEDDED_ID = "qmmc-page"

let cache: EmbeddedPage | null | undefined
let initialPath = ""

export function normalizePath(pathname: string): string {
  const clean = pathname.split("?")[0].split("#")[0]
  return clean.length > 1 ? clean.replace(/\/+$/, "") : "/"
}

export function readEmbedded(pathname: string): EmbeddedPage | null {
  if (cache === undefined) {
    cache = null
    // « globalThis » : ce fichier est aussi chargé par le pré-rendu (Node), qui n'a pas de DOM.
    const doc = (globalThis as { document?: { getElementById(id: string): { textContent: string | null } | null } }).document
    initialPath = normalizePath((globalThis as { location?: { pathname: string } }).location?.pathname ?? "/")
    if (doc) {
      const node = doc.getElementById(EMBEDDED_ID)
      if (node?.textContent) {
        try {
          cache = JSON.parse(node.textContent) as EmbeddedPage
        } catch {
          cache = null
        }
      }
    }
  }
  return cache && cache.path === normalizePath(pathname) ? cache : null
}

/** Vrai si cette adresse est celle que le serveur vient de refuser avec un 404 (premier affichage seulement). */
export function servedAsNotFound(pathname: string): boolean {
  readEmbedded(pathname)
  return Boolean(cache?.notFound) && initialPath === normalizePath(pathname)
}

/** Sérialisation sûre à placer dans une balise <script>. */
export function serializeEmbedded(page: EmbeddedPage): string {
  return JSON.stringify(page).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")
}
