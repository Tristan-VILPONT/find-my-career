import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { canonical, coupePropre, metaForPath, metierTitle, metiersProches, nomSimple, pageTitle, TITLE_MAX } from "../src/lib/seo.ts"
import { SITE, SITE_AUTHOR, SITE_HTML } from "../src/lib/site.ts"
import type { CatalogFile } from "../src/lib/types.ts"

const catalog = JSON.parse(readFileSync(new URL("../public/data/catalog.json", import.meta.url), "utf8")) as CatalogFile

describe("SEO", () => {
  it("construit des URL canoniques sur le .fr", () => {
    expect(canonical("/")).toBe("https://quelmetiermecorrespond.fr/")
    expect(canonical("/a-propos")).toBe("https://quelmetiermecorrespond.fr/a-propos")
    expect(canonical("/metier/579")).toBe("https://quelmetiermecorrespond.fr/metier/579")
  })

  it("titre les pages intérieures avec le nom du site", () => {
    expect(pageTitle("À propos")).toBe(`À propos — ${SITE.name}`)
    expect(metaForPath("/").title).toContain(SITE.name)
    expect(metaForPath("/").title).toContain("orientation gratuit")
    expect(metaForPath("/").title.length).toBeLessThanOrEqual(TITLE_MAX)
    expect(metaForPath("/a-propos").title).toContain("À propos")
  })

  it("remplace aussi les jetons auteur, image et JSON-LD", () => {
    expect(SITE_HTML["%SITE_AUTHOR%"]).toBe(SITE_AUTHOR)
    expect(SITE_HTML["%SITE_OG_IMAGE%"]).toBe(`${SITE.url}/og.png`)
    expect(SITE_HTML["%SITE_JSONLD%"]).toContain(SITE_AUTHOR)
  })

  it("simplifie les noms féminin/masculin pour les titres", () => {
    expect(nomSimple("accompagnant/e éducatif/ive et social/e")).toBe("accompagnant éducatif et social")
    expect(nomSimple("administrateur/trice de base de données")).toBe("administrateur de base de données")
    expect(nomSimple("actuaire")).toBe("actuaire")
    expect(nomSimple("technicien / technicienne de maintenance en infrastructure aéroportuaire")).toBe(
      "technicien de maintenance en infrastructure aéroportuaire",
    )
  })

  it("met le nom du métier et les mots que les élèves tapent dans le titre", () => {
    const titre = metierTitle({ nom: "météorologiste" } as never)
    expect(titre).toBe("Métier météorologiste : études, salaire, quotidien")
  })

  it("reste au plus à 70 caractères, en coupant sur un mot", () => {
    expect(coupePropre("abc", 70)).toBe("abc")
    expect(coupePropre("un titre beaucoup trop long pour tenir", 24)).toBe("un titre beaucoup trop…")
    const longNom =
      "psychologue de l'éducation nationale spécialité éducation, développement et conseil en orientation scolaire et professionnelle"
    const titre = metierTitle({ nom: longNom } as never)
    expect(titre.length).toBeLessThanOrEqual(TITLE_MAX)
    expect(titre.endsWith("…")).toBe(true)
    expect(titre.startsWith("Métier psychologue")).toBe(true)
  })

  it("limite à 70 caractères le titre de chaque fiche du catalogue", () => {
    for (const metier of catalog.metiers) {
      expect(metierTitle(metier).length, metier.nom).toBeLessThanOrEqual(TITLE_MAX)
    }
  })

  it("rapproche des métiers du même domaine, pas seulement des secteurs génériques", () => {
    const fiche = (id: string) => catalog.metiers.find((metier) => metier.id === id)!
    const prochesDe = (id: string) => metiersProches(fiche(id), catalog.metiers).map((metier) => metier.id)

    const meteo = prochesDe("164")
    expect(meteo).toEqual(expect.arrayContaining(["223"]))
    expect(meteo).not.toContain("578")

    const aes = prochesDe("782")
    expect(aes).toContain("7829")

    const notaire = prochesDe("558")
    expect(notaire.some((id) => ["168", "872", "749"].includes(id))).toBe(true)
  })
})
