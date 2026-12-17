import { DATASET } from "../generated/dataset.ts"
import { formatNombre, formatSalaire, nomSimple } from "./format.ts"
import { ficheCrit, indicesFromMask, labelsFromMask, unpackCrit } from "./scoring.ts"
import { grilleRows, marcheRows, metierscope, sourcesPhrase } from "./grille.ts"
import { SITE, SITE_AUTHOR, SITE_DESCRIPTION, SITE_JSONLD, SITE_OG_IMAGE, SITE_TITLE } from "./site.ts"
import { GUIDES, guideByPath, type GuideModel } from "./guides.ts"
import type { Metier } from "./types.ts"
import { INTERETS, INTERETS_AFFICHES, NIVEAUX, SECTEURS, STATUTS, URL_DATA, ficheOnisep } from "./vocab.ts"

export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630

export type PageMeta = {
  path: string
  title: string
  description: string
  ogType: "website" | "article"
  jsonLd: unknown
  /** Vrai pour la page « introuvable » : meta robots noindex, pas de canonical. */
  noindex?: boolean
}

export function canonical(path: string): string {
  if (!path || path === "/") return `${SITE.url}/`
  const clean = path.startsWith("/") ? path : `/${path}`
  return `${SITE.url}${clean}`
}

export function pageTitle(page?: string): string {
  if (!page) return SITE_TITLE
  return `${page} — ${SITE.name}`
}

export function websitePersonGraph(): unknown[] {
  return [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#site`,
      name: SITE.name,
      url: `${SITE.url}/`,
      description: SITE_DESCRIPTION,
      inLanguage: "fr-FR",
      author: { "@id": `${SITE.url}/#auteur` },
      publisher: { "@id": `${SITE.url}/#auteur` },
    },
    {
      "@type": "Person",
      "@id": `${SITE.url}/#auteur`,
      name: SITE_AUTHOR,
      url: `${SITE.url}/a-propos`,
    },
  ]
}

export const HOME_INTRO =
  "Tu n'as pas à savoir déjà ce que tu veux faire. À 15 ans, c'est normal. Ce quiz te demande ce qui t'attire et ce qui compte pour toi, puis il te propose des pistes parmi les fiches métiers de l'Onisep."

/**
 * Paragraphe de présentation de l'accueil : ce qu'est le test, gratuit, sans compte, dès 15 ans,
 * données Onisep. Le nombre de fiches suit le catalogue (DATASET.count).
 */
export function homePresentation(): string {
  const count = formatNombre(DATASET.count)
  return `« ${SITE.name} » est un test d'orientation gratuit et sans compte, pensé pour les collégiens et les lycéens dès 15 ans. Tu choisis les domaines et les centres d'intérêt qui te parlent, puis tu réponds à 12 questions sur les études, le lieu de travail, le salaire, le temps libre ou l'utilité aux autres. Le site classe alors les ${count} fiches métiers de l'Onisep selon tes réponses et t'explique pourquoi chaque métier ressort, pour que tu explores des pistes à ton rythme.`
}

export const HOME_STEPS: [string, string][] = [
  ["Dis ce qui te ressemble", "D'abord quelques grandes familles, puis autant de centres d'intérêt officiels de l'Onisep que tu veux."],
  ["Réponds à 12 questions", "Les études, ton parcours (salarié, à ton compte, ta propre entreprise), le lieu de travail, le temps libre, la santé, l'utilité… À chaque fois, tu peux dire « peu importe »."],
  ["Explore tes métiers", "Un classement, des fiches, et un lien vers l'Onisep pour aller plus loin."],
]

export function aboutParagraphs(): string[] {
  const count = formatNombre(DATASET.count)
  return [
    `J'ai créé « ${SITE.name} » à partir d'une grille personnelle que je m'étais faite pour choisir mon métier : ce qui m'attirait, être utile aux autres, travailler dehors ou dans un bureau, le niveau d'études, le quotidien, le salaire, la possibilité de rester ou de bouger. J'aurais aimé avoir ça plus tôt, vers 15 ans, au collège ou au lycée, quand on te demande déjà « tu veux faire quoi plus tard ? ». Alors qu'au fond, la vraie question est plutôt « qu'est-ce qui compte pour toi ? ».`,
    `« ${SITE.name} » reprend cette idée. ${SITE.tagline}. Ce n'est pas un test psychologique et ce n'est pas un verdict. C'est une façon de parcourir les ${count} fiches métiers de l'Onisep avec tes critères, pour décider de manière plus éclairée.`,
    "Il n'y a pas de compte. Tes réponses, tes favoris et ta comparaison restent dans ton navigateur. Rien n'est envoyé à un serveur.",
  ]
}

export const FT_ABOUT =
  "Les données sur le marché du travail viennent de France Travail, en open data (Licence Ouverte) : le ROME 4.0 (version d'octobre 2026) pour les conditions de travail et les statuts d'emploi, et l'enquête Besoins en Main-d'Œuvre (BMO) 2026 pour les projets de recrutement et les difficultés de recrutement. La BMO compte par famille de métiers (FAP-2021), reliée au ROME par la table de passage de la Dares : ce sont les chiffres de la famille, pas du métier exact. Les critères de ma grille (parcours salarié → indépendant → propriétaire, investissement, temps libre, santé) sont déduits de ces données et des fiches Onisep, et marqués « (estimation) » quand ce n'est pas écrit noir sur blanc."

export function aboutSourceParagraphs(): string[] {
  return [
    `Les fiches viennent du jeu Données Onisep (Idéo-Fiches métiers) – licence ODbL, extraction ${DATASET.sourceLabel.startsWith("octobre") ? "d'" : "de "}${DATASET.sourceLabel}. L'Onisep met à jour ce jeu environ dix fois par an sur data.gouv.fr. Il n'y a pas de clé d'API à demander : l'API Onisep est en maintenance, donc le site lit une copie statique.`,
    "Le niveau d'études, les statuts, les centres d'intérêt, les secteurs et le salaire de débutant (quand un montant mensuel brut est clairement écrit) viennent directement des fiches. Le lieu de travail, le télétravail, les horaires, l'utilité, la résistance aux crises et aux robots, et la contrainte géographique sont parfois des estimations déduites des textes. Une estimation est marquée comme telle et pèse deux fois moins dans le score. Elle peut être fausse : la page Onisep reste la référence.",
    FT_ABOUT,
    "Le jeu de données dérivé publié avec ce site reste sous licence ODbL : si tu le réutilises, tu dois le partager aux mêmes conditions et citer l'Onisep.",
  ]
}

const STATIC: Record<string, { title: string; description: string; heading: string }> = {
  "/": {
    title: `${SITE.name} Test d'orientation gratuit et sans compte`,
    description: `Test d'orientation gratuit dès 15 ans, sans compte : 12 questions sur ce qui t'attire et ce qui compte pour toi, puis des pistes parmi ${formatNombre(DATASET.count)} fiches Onisep.`,
    heading: SITE.name,
  },
  "/a-propos": {
    title: pageTitle("À propos"),
    description: `Pourquoi j'ai créé « ${SITE.name} », comment le quiz marche, et d'où viennent les ${formatNombre(DATASET.count)} fiches Onisep.`,
    heading: "À propos",
  },
  "/explorer": {
    title: pageTitle("Explorer les métiers"),
    description: `Parcours les ${formatNombre(DATASET.count)} fiches métiers de l'Onisep. Cherche un nom, ou filtre par secteur, niveau d'études et centre d'intérêt.`,
    heading: "Explorer tous les métiers",
  },
  "/favoris": {
    title: pageTitle("Favoris"),
    description: "Retrouve ici les métiers que tu as mis de côté. Tes favoris restent dans ton navigateur, rien n'est envoyé à un serveur.",
    heading: "Tes favoris",
  },
  "/comparer": {
    title: pageTitle("Comparer"),
    description: "Compare côte à côte les métiers qui t'intéressent, à partir des fiches Onisep.",
    heading: "Comparer",
  },
}

export function metierDescription(metier: Metier): string {
  const text = metier.accroche.trim()
  if (text.length <= 200) return text
  const cut = text.slice(0, 197)
  const lastSpace = cut.lastIndexOf(" ")
  return `${cut.slice(0, lastSpace > 120 ? lastSpace : 197).trim()}…`
}

/** « accompagnant/e éducatif/ive » → « accompagnant éducatif » : la forme que les gens tapent dans Google. */
export { nomSimple }

export const TITLE_MAX = 70

/** Coupe un titre trop long à une limite, sur un espace, et ajoute une ellipse. */
export function coupePropre(texte: string, max = TITLE_MAX): string {
  if (texte.length <= max) return texte
  if (max < 2) return "…"
  let cut = texte.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(" ")
  if (lastSpace >= Math.min(12, Math.floor(max / 2))) cut = cut.slice(0, lastSpace)
  return `${cut.replace(/[\s,;:–—-]+$/u, "")}…`
}

export function metierTitle(metier: Metier): string {
  const nom = nomSimple(metier.nom)
  const candidats = [`Métier ${nom} : études, salaire, quotidien`, `Métier ${nom} : études, salaire`, `Métier ${nom}`]
  for (const titre of candidats) {
    if (titre.length <= TITLE_MAX) return titre
  }
  return coupePropre(`Métier ${nom}`, TITLE_MAX)
}

/** Phrase de faits (niveau, salaire) placée avant l'accroche Onisep dans la meta description. */
export function metierDescriptionRiche(metier: Metier): string {
  const faits: string[] = []
  const niveau = NIVEAUX[metier.niveau]
  if (niveau) faits.push(`Études : ${niveau}.`)
  if (metier.salaire > 0) faits.push(`Salaire débutant : ${formatSalaire(metier.salaire)}.`)
  const reste = 158 - faits.join(" ").length
  const accroche = metier.accroche.trim()
  const cut = accroche.length <= reste ? accroche : `${accroche.slice(0, Math.max(reste - 1, 40)).replace(/\s+\S*$/, "")}…`
  return [...faits, cut].join(" ").trim()
}

/** Domaines Onisep extraits des mots-clés (ex. « sciences/sciences de la Terre »). */
export function domainesOnisep(metier: Metier): string[] {
  return metier.mots
    .split(" · ")
    .map((part) => part.trim())
    .filter((part) => part.includes("/"))
}

const ANNEES_ETUDES: Record<string, number> = {
  "sans diplôme": 0,
  "3e": 0,
  "diplôme national du brevet": 0,
  "CAP ou équivalent": 1,
  "CAP ou équivalent + 1 an": 2,
  "bac ou équivalent": 3,
  "bac + 1": 4,
  "bac + 2": 5,
  "bac + 3": 6,
  "bac + 4": 7,
  "bac + 5": 8,
  "bac + 6": 9,
  "bac + 7": 10,
  "bac + 8": 11,
  "bac + 9 et plus": 12,
}

function anneesEtudes(metier: Metier): number | undefined {
  return ANNEES_ETUDES[NIVEAUX[metier.niveau] ?? ""]
}

function etudesProches(a: Metier, b: Metier): boolean {
  const left = anneesEtudes(a)
  const right = anneesEtudes(b)
  if (left === undefined || right === undefined) return a.niveau === b.niveau
  return Math.abs(left - right) <= 3
}

function bitsCommuns(left: number, right: number): number {
  let count = 0
  for (let value = (left & right) >>> 0; value; value &= value - 1) count += 1
  return count
}

function famillesRome(metier: Metier): string[] {
  return (metier.g?.r ?? []).map((code) => code.slice(0, 3))
}

const MOTS_BANALS = new Set([
  "specialiste",
  "etudie",
  "etudier",
  "etudes",
  "analyse",
  "analyser",
  "analyses",
  "causes",
  "effets",
  "risques",
  "sciences",
  "chercheur",
  "chercheuse",
  "recherche",
  "qualite",
  "niveau",
  "metier",
  "metiers",
  "professionnel",
  "professionnelle",
  "activite",
  "activites",
  "travail",
  "travailler",
  "entreprise",
  "entreprises",
  "secteur",
  "secteurs",
  "domaine",
  "domaines",
  "fonction",
  "fonctions",
  "mission",
  "missions",
  "charge",
  "charger",
  "assurer",
  "realise",
  "realiser",
  "effectue",
  "effectuer",
  "permet",
  "permettre",
  "developpe",
  "developper",
  "possible",
  "possibles",
  "consequences",
  "preoccupations",
  "generalites",
  "personne",
  "personnes",
  "plusieurs",
  "notamment",
])

/** Racines de 6 lettres tirées du nom et de l'accroche, pour rapprocher « climatologue » de « météorologiste ». */
export function radicauxLexicaux(metier: Metier): string[] {
  const texte = `${metier.nom} ${metier.accroche}`
  const folded = texte.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  const racines = new Set<string>()
  for (const mot of folded.match(/[a-z]{6,}/g) ?? []) {
    if (MOTS_BANALS.has(mot)) continue
    racines.add(mot.slice(0, 6))
  }
  return [...racines]
}

/**
 * Métiers proches, pour le maillage interne.
 * On privilégie le même domaine Onisep et le même code ROME,
 * puis un vocabulaire proche (nom et accroche) et les centres d'intérêt.
 * Un métier trop éloigné en études n'est retenu que s'il partage un domaine ou un code ROME.
 */
export function metiersProches(metier: Metier, tous: Metier[], n = 6): Metier[] {
  const romes = new Set(metier.g?.r ?? [])
  const familles = new Set(famillesRome(metier))
  const domaines = new Set(domainesOnisep(metier))
  const lexique = new Set(radicauxLexicaux(metier))
  return tous
    .filter((autre) => autre.id !== metier.id)
    .map((autre) => {
      const romeCommuns = (autre.g?.r ?? []).filter((code) => romes.has(code)).length
      const famillesCommunes = new Set(famillesRome(autre).filter((code) => familles.has(code))).size
      const domainesCommuns = domainesOnisep(autre).filter((domaine) => domaines.has(domaine)).length
      const interets = bitsCommuns(metier.interets, autre.interets)
      const secteurs = bitsCommuns(metier.secteurs, autre.secteurs)
      const lexicaux = Math.min(2, radicauxLexicaux(autre).filter((racine) => lexique.has(racine)).length)
      const prochesEtudes = etudesProches(metier, autre)
      const fort = romeCommuns > 0 || domainesCommuns > 0
      const moyen = interets >= 2 && prochesEtudes
      const score =
        romeCommuns * 10 +
        famillesCommunes * 2 +
        domainesCommuns * 8 +
        lexicaux * 4 +
        interets * 2 +
        secteurs +
        (prochesEtudes ? 1 : -3)
      return { autre, score, ok: (fort || moyen) && score > 0 }
    })
    .filter((item) => item.ok)
    .sort((a, b) => b.score - a.score || a.autre.nom.localeCompare(b.autre.nom, "fr"))
    .slice(0, n)
    .map((item) => item.autre)
}

export function indexAlphabetique(metiers: Metier[]): { lettre: string; metiers: Metier[] }[] {
  const groupes = new Map<string, Metier[]>()
  const tries = [...metiers].sort((a, b) => nomSimple(a.nom).localeCompare(nomSimple(b.nom), "fr"))
  for (const metier of tries) {
    const lettre = nomSimple(metier.nom).charAt(0).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase() || "#"
    groupes.set(lettre, [...(groupes.get(lettre) ?? []), metier])
  }
  return [...groupes.entries()].map(([lettre, liste]) => ({ lettre, metiers: liste }))
}

export const HOME_FAQ: { q: string; a: string }[] = [
  {
    q: "Quel métier me correspond quand on a 15 ans et aucune idée ?",
    a: "Tu n'as pas à savoir déjà ce que tu veux faire. Le quiz part de ce qui t'attire et de ce qui compte pour toi (utilité, lieu de travail, niveau d'études, salaire, temps libre), puis te propose des pistes parmi les fiches métiers de l'Onisep.",
  },
  {
    q: "Est-ce que ce test d'orientation est gratuit et sans inscription ?",
    a: "Oui. Il n'y a ni compte, ni publicité. Tes réponses restent dans ton navigateur et rien n'est envoyé à un serveur.",
  },
  {
    q: "D'où viennent les métiers et les chiffres ?",
    a: "Des fiches Idéo de l'Onisep (licence ODbL), enrichies avec le ROME et l'enquête Besoins en Main-d'Œuvre de France Travail (Licence Ouverte). Les critères déduits des textes sont marqués « estimation ».",
  },
  {
    q: "Est-ce un test psychologique ?",
    a: "Non. C'est une aide pour explorer des métiers, pas un verdict. Pour en parler, rapproche-toi du psychologue de l'Éducation nationale de ton établissement ou d'un CIO.",
  },
]

export function faqJsonLd(): unknown {
  return {
    "@type": "FAQPage",
    "@id": `${SITE.url}/#faq`,
    inLanguage: "fr-FR",
    mainEntity: HOME_FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
  }
}

export function breadcrumbJsonLd(metier: Metier): unknown {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE.url}/` },
      { "@type": "ListItem", position: 2, name: "Explorer les métiers", item: `${SITE.url}/explorer` },
      { "@type": "ListItem", position: 3, name: nomSimple(metier.nom), item: canonical(`/metier/${metier.id}`) },
    ],
  }
}

export function organizationJsonLd(): unknown {
  return {
    "@type": "WebApplication",
    "@id": `${SITE.url}/#app`,
    name: SITE.name,
    url: `${SITE.url}/`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Tout navigateur",
    inLanguage: "fr-FR",
    audience: { "@type": "PeopleAudience", suggestedMinAge: 13, suggestedMaxAge: 25 },
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    author: { "@id": `${SITE.url}/#auteur` },
    sameAs: ["https://github.com/Tristan-VILPONT/find-my-career", "https://www.data.gouv.fr/reuses/explorer-les-fiches-metiers-onisep-selon-ses-criteres-pour-sorienter-des-15-ans"],
  }
}

export function metierRows(metier: Metier): { label: string; value: string }[] {
  const statuts = labelsFromMask(metier.statuts, STATUTS)
  const secteurs = labelsFromMask(metier.secteurs, SECTEURS)
  const criteres = ficheCrit(unpackCrit(metier.crit))
  return [
    { label: "Niveau d'études", value: NIVEAUX[metier.niveau] ?? "" },
    statuts.length > 0 ? { label: "Statuts", value: statuts.join(", ") } : null,
    metier.salaire > 0 ? { label: "Salaire débutant (indicatif)", value: formatSalaire(metier.salaire) } : null,
    { label: "Secteurs", value: secteurs.join(", ") || "—" },
    ...criteres,
  ].filter((row): row is { label: string; value: string } => row !== null && row.value !== "")
}

export function metierGrilleRows(metier: Metier): { label: string; value: string }[] {
  return grilleRows(metier)
}

export function metierMarcheRows(metier: Metier): { label: string; value: string }[] {
  return marcheRows(metier)
}

export function metierSources(metier: Metier): string {
  return sourcesPhrase(metier)
}

export function metierRomeLinks(metier: Metier): { code: string; url: string }[] {
  return (metier.g?.r ?? []).map((code) => ({ code, url: metierscope(code) }))
}

export function metierInterets(metier: Metier): string[] {
  return indicesFromMask(metier.interets, INTERETS.length)
    .map((index) => INTERETS_AFFICHES[index])
    .filter((label): label is string => Boolean(label))
}

export function occupationJsonLd(metier: Metier, path: string): unknown {
  const occupation: Record<string, unknown> = {
    "@type": "Occupation",
    "@id": `${canonical(path)}#occupation`,
    name: nomSimple(metier.nom),
    description: metier.accroche,
    url: canonical(path),
    sameAs: ficheOnisep(metier.id),
    occupationLocation: { "@type": "Country", "name": "France" },
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical(path), url: canonical(path), isPartOf: { "@id": `${SITE.url}/#site` } },
  }
  const niveau = NIVEAUX[metier.niveau]
  if (niveau) occupation.educationRequirements = niveau
  if (metier.g?.r && metier.g.r.length > 0) {
    occupation.occupationalCategory = metier.g.r.map((code, index) => ({
      "@type": "CategoryCode",
      codeValue: code,
      name: metier.g?.rl?.[index] ?? code,
      inCodeSet: { "@type": "CategoryCodeSet", name: "ROME 4.0 (France Travail)" },
    }))
  }
  if (metier.salaire > 0) {
    occupation.estimatedSalary = {
      "@type": "MonetaryAmountDistribution",
      name: "Salaire débutant indicatif (brut mensuel)",
      currency: "EUR",
      duration: "P1M",
      median: metier.salaire,
    }
  }
  return occupation
}

function homeJsonLd(): unknown {
  const base = JSON.parse(SITE_JSONLD) as { "@context": string; "@graph": unknown[] }
  return { ...base, "@graph": [...base["@graph"], organizationJsonLd(), faqJsonLd()] }
}

export function guideJsonLd(path: string, guide: GuideModel): unknown {
  const def = guideByPath(path)
  const url = canonical(path)
  const title = def?.title ?? guide.h1
  return {
    "@context": "https://schema.org",
    "@graph": [
      ...websitePersonGraph(),
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: guide.h1,
        name: title,
        description: def?.description ?? "",
        url,
        mainEntityOfPage: url,
        inLanguage: "fr-FR",
        isPartOf: { "@id": `${SITE.url}/#site` },
        author: { "@id": `${SITE.url}/#auteur` },
        publisher: { "@id": `${SITE.url}/#auteur` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE.url}/` },
          { "@type": "ListItem", position: 2, name: guide.h1, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage: "fr-FR",
        mainEntity: guide.faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
      },
    ],
  }
}

export function notFoundMeta(path = "/page-introuvable"): PageMeta {
  return {
    path,
    title: pageTitle("Page introuvable"),
    description: SITE_DESCRIPTION,
    ogType: "website",
    jsonLd: { "@context": "https://schema.org", "@graph": websitePersonGraph() },
    noindex: true,
  }
}

export function normalizePathname(pathname: string): string {
  const path = pathname.split("?")[0].split("#")[0] || "/"
  return path.length > 1 ? path.replace(/\/+$/, "") || "/" : path
}

export function metaForPath(pathname: string, metier?: Metier, guide?: GuideModel): PageMeta {
  const path = normalizePathname(pathname)
  if (path.startsWith("/metier/")) {
    if (metier) {
      return {
        path: `/metier/${metier.id}`,
        title: metierTitle(metier),
        description: metierDescriptionRiche(metier),
        ogType: "article",
        jsonLd: { "@context": "https://schema.org", "@graph": [...websitePersonGraph(), occupationJsonLd(metier, `/metier/${metier.id}`), breadcrumbJsonLd(metier)] },
      }
    }
    return {
      path,
      title: pageTitle("Fiche métier"),
      description: SITE_DESCRIPTION,
      ogType: "website",
      jsonLd: { "@context": "https://schema.org", "@graph": websitePersonGraph() },
    }
  }
  const def = guideByPath(path)
  if (def) {
    return {
      path,
      title: def.title,
      description: def.description,
      ogType: "article",
      jsonLd: guide ? guideJsonLd(path, guide) : { "@context": "https://schema.org", "@graph": websitePersonGraph() },
    }
  }
  const staticPage = STATIC[path]
  if (staticPage) {
    return {
      path,
      title: staticPage.title,
      description: staticPage.description,
      ogType: "website",
      jsonLd: path === "/" ? homeJsonLd() : { "@context": "https://schema.org", "@graph": websitePersonGraph() },
    }
  }
  return notFoundMeta(path)
}

export function staticPageHeading(path: string): string {
  return STATIC[path]?.heading ?? SITE.name
}

export function mainPages(): { path: string; title: string; description: string }[] {
  const statiques = ["/", "/a-propos", "/explorer"].map((path) => {
    const page = STATIC[path]
    return { path, title: page.title, description: page.description }
  })
  return [...statiques, ...GUIDES.map((guide) => ({ path: guide.path, title: guide.title, description: guide.description }))]
}

export { SITE, SITE_AUTHOR, SITE_DESCRIPTION, SITE_OG_IMAGE, URL_DATA, ficheOnisep, DATASET, formatNombre }
