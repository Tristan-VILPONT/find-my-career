import { existsSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { GUIDES, IDS_GUIDE_15_ANS, buildGuide, metiersSansBac, NIVEAUX_SANS_BAC, type GuideLink } from "../src/lib/guides.ts"
import { canonical, mainPages, metaForPath, notFoundMeta, TITLE_MAX } from "../src/lib/seo.ts"
import { handleRequest } from "../worker/index.js"
import { normalizePath, serializeEmbedded } from "../src/lib/embedded.ts"
import { NIVEAUX } from "../src/lib/vocab.ts"
import type { CatalogFile } from "../src/lib/types.ts"

const catalog = JSON.parse(readFileSync(new URL("../public/data/catalog.json", import.meta.url), "utf8")) as CatalogFile
const ids = new Set(catalog.metiers.map((metier) => metier.id))
const dist = new URL("../dist/", import.meta.url)
const hasDist = existsSync(new URL("404.html", dist))

function liens(guide: NonNullable<ReturnType<typeof buildGuide>>): GuideLink[] {
  return [...guide.sections.flatMap((section) => [...(section.groups?.flatMap((groupe) => groupe.links) ?? []), ...(section.cta ?? [])]), ...guide.related]
}

describe("pages-guides", () => {
  it("déclare les deux URL propres demandées", () => {
    expect(GUIDES.map((guide) => guide.path)).toEqual(["/guide/quel-metier-a-15-ans", "/guide/metiers-sans-bac"])
  })

  it("a un titre ≤ 70 caractères et une description d'environ 155 caractères", () => {
    for (const guide of GUIDES) {
      expect(guide.title.length, guide.title).toBeLessThanOrEqual(TITLE_MAX)
      expect(guide.description.length, guide.description).toBeGreaterThanOrEqual(120)
      expect(guide.description.length, guide.description).toBeLessThanOrEqual(160)
      const meta = metaForPath(guide.path)
      expect(meta.title).toBe(guide.title)
      expect(meta.noindex).toBeUndefined()
    }
  })

  it("ne renvoie des liens que vers des pages et des fiches qui existent", () => {
    const pages = new Set(["/", "/explorer", ...GUIDES.map((guide) => guide.path)])
    for (const def of GUIDES) {
      const guide = buildGuide(def.slug, catalog.metiers)!
      for (const lien of liens(guide)) {
        if (lien.href) {
          expect(lien.href.startsWith("https://"), lien.href).toBe(true)
          continue
        }
        const to = lien.to ?? ""
        if (to.startsWith("/metier/")) expect(ids.has(to.slice("/metier/".length)), to).toBe(true)
        else expect(pages.has(to), to).toBe(true)
      }
    }
  })

  it("renvoie vers le quiz et l'explorateur, et les guides se citent entre eux", () => {
    const quinze = liens(buildGuide("quel-metier-a-15-ans", catalog.metiers)!).map((lien) => lien.to)
    expect(quinze).toEqual(expect.arrayContaining(["/", "/explorer", "/guide/metiers-sans-bac"]))
    const sansBac = liens(buildGuide("metiers-sans-bac", catalog.metiers)!).map((lien) => lien.to)
    expect(sansBac).toEqual(expect.arrayContaining(["/", "/explorer", "/guide/quel-metier-a-15-ans"]))
  })

  it("cite des fiches réelles dans le guide « 15 ans » (aucun identifiant inventé)", () => {
    for (const id of IDS_GUIDE_15_ANS) expect(ids.has(id), id).toBe(true)
    const guide = buildGuide("quel-metier-a-15-ans", catalog.metiers)!
    const n = guide.sections.flatMap((section) => section.groups ?? []).flatMap((groupe) => groupe.links).length
    expect(n).toBe(IDS_GUIDE_15_ANS.length)
  })

  it("liste dans « sans bac » exactement les fiches dont le niveau minimal est inférieur au bac", () => {
    const attendus = new Set(NIVEAUX_SANS_BAC.map((niveau) => NIVEAUX.indexOf(niveau.label)))
    expect([...attendus].every((index) => index >= 0)).toBe(true)
    const sansBac = metiersSansBac(catalog.metiers)
    expect(sansBac.length).toBeGreaterThan(150)
    for (const metier of sansBac) expect(attendus.has(metier.niveau), metier.nom).toBe(true)
    // Aucune fiche de niveau bac ou plus n'est présente.
    const guide = buildGuide("metiers-sans-bac", catalog.metiers)!
    const listes = guide.sections.flatMap((section) => section.groups ?? []).flatMap((groupe) => groupe.links)
    expect(listes.length).toBe(sansBac.length)
    const parId = new Map(catalog.metiers.map((metier) => [metier.id, metier]))
    for (const lien of listes) {
      const metier = parId.get((lien.to ?? "").replace("/metier/", ""))!
      expect(attendus.has(metier.niveau), metier.nom).toBe(true)
    }
    expect(guide.intro[0]).toContain(String(sansBac.length).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F"))
  })

  it("produit une FAQ non vide et des JSON-LD Article + BreadcrumbList + FAQPage", () => {
    for (const def of GUIDES) {
      const guide = buildGuide(def.slug, catalog.metiers)!
      expect(guide.faq.length).toBeGreaterThanOrEqual(4)
      const meta = metaForPath(def.path, undefined, guide)
      const graph = (meta.jsonLd as { "@graph": { "@type": string; mainEntity?: unknown[]; itemListElement?: { item: string }[] }[] })["@graph"]
      const types = graph.map((node) => node["@type"])
      expect(types).toEqual(expect.arrayContaining(["Article", "BreadcrumbList", "FAQPage"]))
      expect(graph.find((node) => node["@type"] === "FAQPage")!.mainEntity!.length).toBe(guide.faq.length)
      const fil = graph.find((node) => node["@type"] === "BreadcrumbList")!.itemListElement!
      expect(fil[fil.length - 1].item).toBe(canonical(def.path))
    }
  })

  it("ajoute les guides au plan du site", () => {
    const paths = mainPages().map((page) => page.path)
    expect(paths).toEqual(expect.arrayContaining(["/", "/explorer", "/a-propos", "/guide/quel-metier-a-15-ans", "/guide/metiers-sans-bac"]))
  })

  it("sans catalogue, le guide reste affichable (sans listes) et sans chiffre inventé", () => {
    const vide = buildGuide("metiers-sans-bac", [])!
    expect(vide.sections.some((section) => section.groups)).toBe(false)
    expect(vide.intro[0]).not.toMatch(/\d{3}\s+indiquent/)
  })
})

describe("page introuvable et données incorporées", () => {
  it("marque une adresse inconnue en noindex, sans canonical", () => {
    expect(metaForPath("/nimporte-quoi").noindex).toBe(true)
    expect(notFoundMeta().title).toContain("Page introuvable")
    expect(metaForPath("/a-propos/").path).toBe("/a-propos")
    expect(metaForPath("/guide/inconnu").noindex).toBe(true)
  })

  it("normalise les chemins et neutralise « </script> » dans les données incorporées", () => {
    expect(normalizePath("/metier/164/")).toBe("/metier/164")
    expect(normalizePath("/")).toBe("/")
    expect(serializeEmbedded({ path: "/x", guide: { slug: "</script>" } as never })).not.toContain("</script>")
  })

  it("déclare le Worker et le binding ASSETS, sans le mode SPA ni « 404-page »", () => {
    const config = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8")
    expect(config).toContain('"main": "worker/index.js"')
    expect(config).toContain('"binding": "ASSETS"')
    expect(config).not.toContain("single-page-application")
    expect(config).not.toContain('"404-page"')
  })
})

describe("Worker : vrai 404 pour les adresses inconnues", () => {
  const page404 = '<!doctype html><title>Page introuvable</title><h1>Page introuvable</h1><a href="/explorer">Explorer</a>'
  const env = {
    ASSETS: {
      fetch: async (request: Request) => {
        const { pathname } = new URL(request.url)
        return pathname === "/404.html" ? new Response(page404, { status: 200 }) : new Response("introuvable", { status: 404 })
      },
    },
  }

  it("répond 404 avec la page « Page introuvable », y compris sous /metier/ (pas la fiche n° 404)", async () => {
    for (const url of ["https://exemple.test/nimporte-quoi", "https://exemple.test/metier/999999", "https://exemple.test/guide/inconnu"]) {
      const response = await handleRequest(new Request(url), env)
      expect(response.status, url).toBe(404)
      expect(response.headers.get("content-type")).toContain("text/html")
      expect(response.headers.get("x-robots-tag")).toBe("noindex")
      expect(await response.text()).toContain("Page introuvable")
    }
  })

  it("répond 404 sans corps à HEAD, et garde une page de secours si 404.html manque", async () => {
    const head = await handleRequest(new Request("https://exemple.test/x", { method: "HEAD" }), env)
    expect(head.status).toBe(404)
    expect(await head.text()).toBe("")
    const sansPage = await handleRequest(new Request("https://exemple.test/x"), { ASSETS: { fetch: async () => new Response("", { status: 404 }) } })
    expect(sansPage.status).toBe(404)
    expect(await sansPage.text()).toContain("Page introuvable")
    const casse = await handleRequest(new Request("https://exemple.test/x"), { ASSETS: { fetch: async () => { throw new Error("panne") } } })
    expect(casse.status).toBe(404)
  })
})

describe.skipIf(!hasDist)("sortie du build (dist/)", () => {
  const lire = (file: string) => readFileSync(new URL(file, dist), "utf8")

  it("écrit 404.html en noindex avec liens vers l'accueil, l'explorateur et le quiz", () => {
    const html = lire("404.html")
    expect(html).toContain("<h1>Page introuvable</h1>")
    expect(html).toContain('name="robots" content="noindex, follow"')
    expect(html).not.toContain('rel="canonical"')
    expect(html).toContain('href="/explorer"')
    expect(html).toContain('href="/"')
  })

  it("pré-rend chaque guide avec titre, canonical, JSON-LD et liens internes", () => {
    for (const def of GUIDES) {
      const html = lire(`guide/${def.slug}.html`)
      expect(html).toContain(`<title>${def.title.replace(/'/g, "'")}</title>`)
      expect(html).toContain(`<link rel="canonical" href="${canonical(def.path)}" />`)
      expect(html).toContain('"@type":"FAQPage"')
      expect(html).toContain('"@type":"BreadcrumbList"')
      expect(html).toContain('"@type":"Article"')
      expect(html).toMatch(/<h1>[^<]+<\/h1>/)
      expect(html).toContain('href="/explorer"')
      expect(html).toMatch(/href="\/metier\/\d+"/)
      expect(html).toContain('id="qmmc-page"')
    }
  })

  it("liste les guides dans sitemap.xml et les relie depuis l'accueil, l'explorateur et le pied de page", () => {
    const sitemap = lire("sitemap.xml")
    for (const def of GUIDES) {
      expect(sitemap).toContain(`<loc>${canonical(def.path)}</loc>`)
      for (const page of ["index.html", "explorer.html", "a-propos.html", "metier/164.html"]) {
        expect(lire(page), `${page} → ${def.path}`).toContain(`href="${def.path}"`)
      }
    }
    expect(sitemap).not.toContain("404.html")
    expect((sitemap.match(/<loc>/g) ?? []).length).toBe(catalog.metiers.length + 3 + GUIDES.length)
  })

  it("incorpore la fiche (et ses métiers proches) dans chaque page /metier/", () => {
    const html = lire("metier/164.html")
    const json = /<script type="application\/json" id="qmmc-page">([\s\S]*?)<\/script>/.exec(html)![1]
    const data = JSON.parse(json) as { path: string; fiche: { metier: { id: string; nom: string }; proches: { id: string }[] } }
    expect(data.path).toBe("/metier/164")
    expect(data.fiche.metier.nom).toBe("météorologiste")
    expect(data.fiche.proches.length).toBeGreaterThan(0)
    for (const proche of data.fiche.proches) expect(ids.has(proche.id)).toBe(true)
  })
})
