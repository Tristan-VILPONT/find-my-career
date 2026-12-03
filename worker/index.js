// Worker de « Quel métier me correspond ? ».
//
// Cloudflare sert d'abord les fichiers du dossier dist/ (pages pré-rendues, sitemap, JS…). Ce Worker n'est appelé
// que si aucun fichier ne correspond : il renvoie alors la page « Page introuvable » (dist/404.html)
// avec un vrai statut HTTP 404. Les routes valides continuent de répondre 200.
//
// Pourquoi pas « not_found_handling: 404-page » ? Cloudflare servirait le 404.html le plus proche dans
// l'arborescence, donc /metier/999999 recevrait /metier/404.html, qui est la fiche n° 404.

const NOT_FOUND_FILE = "/404.html"

const FALLBACK_HTML =
  '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page introuvable</title></head>' +
  '<body><h1>Page introuvable</h1><p><a href="/">Accueil</a> · <a href="/explorer">Explorer les métiers</a></p></body></html>'

/**
 * @param {Request} request
 * @param {{ ASSETS: { fetch: (request: Request) => Promise<Response> } }} env
 * @returns {Promise<Response>}
 */
export async function handleRequest(request, env) {
  let html = FALLBACK_HTML
  try {
    const page = await env.ASSETS.fetch(new Request(new URL(NOT_FOUND_FILE, request.url), { method: "GET" }))
    if (page.status === 200) html = await page.text()
  } catch {
    // On garde la page de secours : le statut 404 reste correct.
  }
  const headers = new Headers({
    "content-type": "text/html; charset=utf-8",
    "cache-control": "public, max-age=300",
    "x-robots-tag": "noindex",
  })
  return new Response(request.method === "HEAD" ? null : html, { status: 404, headers })
}

export default {
  fetch: handleRequest,
}
