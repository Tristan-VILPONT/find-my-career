import { DATASET } from "../generated/dataset.ts"
import { formatNombre, nomSimple } from "./format.ts"
import { SITE } from "./site.ts"
import type { Metier } from "./types.ts"
import { NIVEAUX, SECTEURS } from "./vocab.ts"
import { hasBit } from "./scoring.ts"

/**
 * Pages-guides rédigées à la main (texte original, prudent, sans chiffre inventé).
 * Le même modèle sert au pré-rendu HTML (scripts/prerender.ts) et à l'affichage React (GuidePage).
 * Les listes de fiches viennent des vraies données du catalogue.
 */

export type GuideLink = { to?: string; href?: string; label: string }
export type GuideGroup = { title: string; note?: string; links: GuideLink[] }
export type GuideSection = {
  id: string
  h2: string
  paragraphs?: string[]
  items?: string[]
  ordered?: boolean
  groups?: GuideGroup[]
  cta?: GuideLink[]
}
export type GuideFaq = { q: string; a: string }
export type GuideModel = {
  slug: string
  path: string
  h1: string
  intro: string[]
  sections: GuideSection[]
  faq: GuideFaq[]
  related: GuideLink[]
}

export type GuideDef = { slug: string; path: string; title: string; description: string; h1: string; linkLabel: string; teaser: string }

export const GUIDES: GuideDef[] = [
  {
    slug: "quel-metier-a-15-ans",
    path: "/guide/quel-metier-a-15-ans",
    title: "Quel métier choisir à 15 ans ? Guide d'orientation gratuit",
    description:
      "À 15 ans, pas besoin de connaître ton futur métier. Un guide gratuit pour choisir la prochaine étape, avec des fiches Onisep et des conseils pour les parents.",
    h1: "Quel métier choisir à 15 ans ?",
    linkLabel: "Quel métier choisir à 15 ans ?",
    teaser: "Par où commencer quand on n'a aucune idée, et comment les parents peuvent aider.",
  },
  {
    slug: "metiers-sans-bac",
    path: "/guide/metiers-sans-bac",
    title: "Métiers sans le bac : liste de fiches Onisep (CAP, brevet…)",
    description:
      "Quels métiers sans le bac ? Des fiches Onisep dont le niveau d'études minimal est inférieur au bac (CAP, brevet, sans diplôme), classées par niveau.",
    h1: "Métiers accessibles sans le bac",
    linkLabel: "Métiers accessibles sans le bac",
    teaser: "Les fiches Onisep dont le niveau minimal est inférieur au bac, classées par niveau.",
  },
]

export function guideBySlug(slug: string): GuideDef | undefined {
  return GUIDES.find((guide) => guide.slug === slug)
}

export function guideByPath(path: string): GuideDef | undefined {
  return GUIDES.find((guide) => guide.path === path)
}

const nomCourt = nomSimple

const MON_ORIENTATION_EN_LIGNE = "https://www.onisep.fr/mon-orientation-en-ligne"

/** Niveaux « inférieurs au bac » d'après NIVEAUX : sans diplôme, 3e, brevet, CAP, CAP + 1 an. */
export const NIVEAUX_SANS_BAC: { label: string; note: string }[] = [
  {
    label: "sans diplôme",
    note: "Ces fiches n'indiquent aucun diplôme minimum. Cela ne veut pas dire qu'aucune formation n'est utile : lis la fiche en entier.",
  },
  {
    label: "3e",
    note: "Le niveau indiqué est celui de la classe de 3e. Les conditions précises (âge, concours, aptitudes) sont détaillées sur chaque fiche.",
  },
  { label: "diplôme national du brevet", note: "Le niveau indiqué est le diplôme national du brevet." },
  {
    label: "CAP ou équivalent",
    note: "Le certificat d'aptitude professionnelle (CAP) se prépare en général en deux ans après la 3e, à l'école ou en apprentissage.",
  },
  { label: "CAP ou équivalent + 1 an", note: "Un CAP (ou un équivalent) complété par une année de formation supplémentaire." },
]

const FICHES_A_15_ANS: { title: string; note: string; ids: string[] }[] = [
  { title: "Aider, soigner, accompagner", note: "Si tu aimes être utile aux autres.", ids: ["38", "561", "190", "29", "871"] },
  { title: "Servir et protéger", note: "Si l'action et le service public t'attirent.", ids: ["572", "313", "579"] },
  { title: "Travailler de tes mains", note: "Si tu préfères construire, réparer, fabriquer.", ids: ["439", "56", "266", "17", "94", "899", "39"] },
  { title: "Créer, imaginer", note: "Si tu aimes dessiner, photographier, concevoir.", ids: ["885", "450", "883", "258", "778"] },
  { title: "Dehors, nature, animaux", note: "Si tu te sens mieux hors d'un bureau.", ids: ["547", "158", "323", "171", "77"] },
  { title: "Numérique et sciences", note: "Si tu aimes comprendre comment ça marche.", ids: ["12", "789", "164", "800", "613"] },
  { title: "Sport et mouvement", note: "Si tu as besoin de bouger.", ids: ["808", "647", "115", "8105"] },
]

/** Identifiants de fiches cités dans le guide « 15 ans » (vérifiés par les tests). */
export const IDS_GUIDE_15_ANS: string[] = FICHES_A_15_ANS.flatMap((groupe) => groupe.ids)

function ficheLink(metier: Metier): GuideLink {
  return { to: `/metier/${metier.id}`, label: `${nomCourt(metier.nom)} (${NIVEAUX[metier.niveau] ?? "niveau non précisé"})` }
}

function trier(metiers: Metier[]): Metier[] {
  return [...metiers].sort((a, b) => nomCourt(a.nom).localeCompare(nomCourt(b.nom), "fr"))
}

export function metiersSansBac(metiers: Metier[]): Metier[] {
  const indices = new Set(NIVEAUX_SANS_BAC.map((niveau) => NIVEAUX.indexOf(niveau.label)))
  return metiers.filter((metier) => indices.has(metier.niveau))
}

function secteursTop(metiers: Metier[], n: number): { label: string; count: number }[] {
  return SECTEURS.map((label, index) => ({ label, count: metiers.filter((metier) => hasBit(metier.secteurs, index)).length }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr"))
    .slice(0, n)
}

function guide15Ans(metiers: Metier[]): GuideModel {
  const parId = new Map(metiers.map((metier) => [metier.id, metier]))
  const groupes: GuideGroup[] = FICHES_A_15_ANS.map((groupe) => ({
    title: groupe.title,
    note: groupe.note,
    links: groupe.ids.map((id) => parId.get(id)).filter((metier): metier is Metier => Boolean(metier)).map(ficheLink),
  })).filter((groupe) => groupe.links.length > 0)
  const total = formatNombre(DATASET.count)
  return {
    slug: "quel-metier-a-15-ans",
    path: "/guide/quel-metier-a-15-ans",
    h1: "Quel métier choisir à 15 ans ?",
    intro: [
      "Si tu as 15 ans et aucune idée de ce que tu veux faire plus tard, tu n'as rien d'anormal. Beaucoup de jeunes de ton âge sont dans le même cas, et beaucoup d'adultes changent de métier au cours de leur vie.",
      "La bonne nouvelle : en 3e ou en seconde, tu n'as pas à choisir un métier pour toujours. Tu choisis surtout la prochaine étape de tes études. Cette page t'aide à avancer sans pression, et elle donne aussi quelques repères aux parents.",
    ],
    sections: [
      {
        id: "ce-que-tu-choisis",
        h2: "Ce que tu choisis vraiment à 15 ans",
        paragraphs: [
          "Au moment de l'orientation après la 3e, la question concrète n'est pas « quel métier toute ma vie ? » mais « quelle formation pour les prochaines années ? ». Dans les grandes lignes, il y a trois directions :",
        ],
        items: [
          "La voie générale et technologique : une seconde générale et technologique, puis un bac général ou technologique, souvent suivi d'études supérieures.",
          "La voie professionnelle : un bac professionnel ou un CAP, pour apprendre un métier avec des périodes en entreprise. On peut ensuite travailler ou continuer ses études.",
          "L'apprentissage : on prépare un diplôme en alternant entre l'école et une entreprise, avec un employeur.",
        ],
      },
      {
        id: "pas-definitif",
        h2: "Un choix qui n'est pas définitif",
        paragraphs: [
          "Il existe des passerelles entre les voies, mais elles dépendent des formations et des places disponibles, et les règles ou les calendriers évoluent. Renseigne-toi tôt auprès de ton collège, d'un CIO (centre d'information et d'orientation) ou sur le site de l'Onisep, plutôt que de t'en tenir à ce qu'on raconte autour de toi.",
        ],
      },
      {
        id: "cinq-questions",
        h2: "Cinq questions à te poser avant de chercher un métier",
        ordered: true,
        items: [
          "Qu'est-ce que tu fais volontiers, même quand personne ne te le demande ?",
          "Tu te vois plutôt dehors, dans un atelier, dans un bureau ou en déplacement ?",
          "Tu préfères travailler avec beaucoup de monde, ou plutôt en autonomie ?",
          "Combien de temps as-tu envie d'étudier : deux ans, cinq ans, plus ?",
          "Qu'est-ce qui compte le plus pour toi plus tard : être utile, bien gagner ta vie, avoir du temps libre, bouger, être stable ?",
        ],
        paragraphs: [
          "Il n'y a pas de bonne ou de mauvaise réponse. Ce sont justement les critères du quiz : tu peux y répondre en quelques minutes, et choisir « peu importe » quand tu ne sais pas.",
        ],
        cta: [{ to: "/", label: "Faire le quiz (gratuit, sans inscription)" }],
      },
      {
        id: "explorer",
        h2: "Comment explorer sans te mettre la pression",
        ordered: true,
        items: [
          "Fais le quiz pour obtenir une première liste de pistes.",
          "Ouvre cinq fiches qui t'étonnent, même si le nom ne te dit rien. Regarde le niveau d'études, les statuts (salarié, indépendant…) et la description du quotidien.",
          "Mets en favoris les fiches qui te plaisent, puis compare-en deux ou trois.",
          "Parle à quelqu'un qui exerce le métier : un voisin, un parent d'ami, un artisan, une personne rencontrée en stage ou lors d'une journée portes ouvertes.",
          "Fais le point avec ton professeur principal ou avec le psychologue de l'Éducation nationale de ton établissement.",
        ],
      },
      {
        id: "fiches-pour-commencer",
        h2: "Des fiches pour commencer, selon ce qui t'attire",
        paragraphs: [
          `Ce ne sont pas des conseils personnalisés : juste des fiches Onisep pour te donner des idées, parmi les ${total} du site. À côté de chaque nom, tu vois le niveau d'études minimal indiqué par l'Onisep.`,
        ],
        groups: groupes,
        cta: [
          { to: "/explorer", label: `Explorer les ${total} fiches métiers` },
          { to: "/guide/metiers-sans-bac", label: "Voir les métiers accessibles sans le bac" },
        ],
      },
      {
        id: "parents",
        h2: "Pour les parents : accompagner sans choisir à la place",
        items: [
          "Posez des questions ouvertes (« qu'est-ce qui t'a plu cette semaine ? ») plutôt que « tu veux faire quoi plus tard ? ».",
          "Présentez plusieurs voies : professionnelle, technologique, générale, apprentissage. Aucune n'est meilleure en soi ; la bonne est celle qui motive votre enfant.",
          "Regardez ensemble des fiches métiers : niveau d'études, statuts, conditions de travail. Les critères du site sont indicatifs, et la fiche Onisep reste la référence.",
          "Acceptez que les envies changent. À 15 ans, une idée qui évolue est un signe de réflexion, pas d'indécision.",
          "Pour une aide personnalisée, rapprochez-vous du professeur principal, du psychologue de l'Éducation nationale ou d'un CIO. Le service gratuit « Mon orientation en ligne » de l'Onisep répond aussi aux familles à distance.",
        ],
        cta: [{ href: MON_ORIENTATION_EN_LIGNE, label: "Mon orientation en ligne (Onisep)" }],
      },
    ],
    faq: [
      {
        q: "Est-ce normal de ne pas savoir quel métier choisir à 15 ans ?",
        a: "Oui. À cet âge, on connaît encore peu de métiers. Il vaut mieux explorer plusieurs pistes et choisir la prochaine étape de ses études que fixer un métier définitif.",
      },
      {
        q: "Quel métier choisir quand on n'aime pas l'école ?",
        a: "Aimer ou non l'école ne dit pas tout de tes goûts. Certaines formations alternent cours et pratique, notamment la voie professionnelle et l'apprentissage. Regarde ce qui te plaît dans la pratique (construire, aider, créer, être dehors) et explore des fiches qui y correspondent.",
      },
      {
        q: "Peut-on changer d'orientation après la 3e ?",
        a: "Des passerelles existent entre les voies, selon les formations et les places disponibles. Renseigne-toi tôt auprès de ton établissement ou d'un CIO : les règles et les calendriers évoluent.",
      },
      {
        q: "Comment le quiz choisit-il les métiers ?",
        a: "Il compare tes réponses (envies, études, lieu de travail, temps libre, santé, utilité…) aux critères des fiches Onisep, enrichies avec les données de France Travail. Les critères déduits des textes sont marqués « estimation ». C'est une aide pour explorer, pas un verdict.",
      },
      {
        q: "Le quiz est-il gratuit, et mes réponses sont-elles conservées ?",
        a: "Il est gratuit et sans compte. Tes réponses restent dans ton navigateur : rien n'est envoyé à un serveur.",
      },
    ],
    related: [
      { to: "/guide/metiers-sans-bac", label: "Métiers accessibles sans le bac" },
      { to: "/explorer", label: "Explorer tous les métiers" },
      { to: "/", label: `Le quiz « ${SITE.name} »` },
    ],
  }
}

function guideSansBac(metiers: Metier[]): GuideModel {
  const sansBac = metiersSansBac(metiers)
  const connu = sansBac.length > 0
  const total = formatNombre(DATASET.count)
  const parNiveau = NIVEAUX_SANS_BAC.map((niveau) => {
    const index = NIVEAUX.indexOf(niveau.label)
    return { ...niveau, index, metiers: trier(sansBac.filter((metier) => metier.niveau === index)) }
  })
  const cap = parNiveau.find((niveau) => niveau.label === "CAP ou équivalent")
  const aucun = parNiveau.find((niveau) => niveau.label === "sans diplôme")
  const troisieme = parNiveau.find((niveau) => niveau.label === "3e")
  const intro1 = connu
    ? `Sur les ${total} fiches métiers de l'Onisep utilisées par ce site, ${formatNombre(sansBac.length)} indiquent un niveau d'études minimal inférieur au bac : sans diplôme, 3e, brevet, CAP, ou CAP plus une année. Le plus fréquent est le CAP (${formatNombre(cap?.metiers.length ?? 0)} fiches).`
    : `Parmi les ${total} fiches métiers de l'Onisep utilisées par ce site, beaucoup indiquent un niveau d'études minimal inférieur au bac : sans diplôme, 3e, brevet, CAP, ou CAP plus une année.`
  const secteurs = connu ? secteursTop(sansBac, 6) : []
  const sections: GuideSection[] = [
    {
      id: "comment-lire",
      h2: "Comment lire cette liste",
      items: [
        "Le niveau affiché est le niveau d'études minimal indiqué par l'Onisep. Ce n'est ni une garantie d'embauche, ni la seule voie possible pour le métier.",
        "Certains métiers demandent aussi un concours, un permis, une aptitude physique ou médicale, ou une habilitation. Lis la fiche en entier avant de te décider.",
        "Les salaires et les débouchés varient beaucoup d'un métier et d'une région à l'autre. Quand l'Onisep l'écrit, la fiche indique un salaire de débutant, à prendre comme un repère.",
        "Tu pourras souvent continuer tes études plus tard (bac professionnel, brevet professionnel, BTS, formation continue…), mais ce n'est pas automatique : renseigne-toi sur les passerelles avant de choisir.",
      ],
    },
  ]
  if (secteurs.length > 0) {
    sections.push({
      id: "secteurs",
      h2: "Les secteurs les plus représentés",
      paragraphs: ["Parmi ces fiches, voici les secteurs qui reviennent le plus souvent (une fiche peut compter dans plusieurs secteurs) :"],
      items: secteurs.map((secteur) => `${secteur.label} : ${formatNombre(secteur.count)} fiches`),
    })
  }
  for (const niveau of parNiveau) {
    if (niveau.metiers.length === 0) continue
    sections.push({
      id: `niveau-${niveau.index}`,
      h2: `Niveau « ${niveau.label} » (${formatNombre(niveau.metiers.length)} fiche${niveau.metiers.length > 1 ? "s" : ""})`,
      paragraphs: [niveau.note],
      groups: [{ title: "", links: niveau.metiers.map((metier) => ({ to: `/metier/${metier.id}`, label: nomCourt(metier.nom) })) }],
    })
  }
  sections.push({
    id: "parents",
    h2: "Pour les parents",
    items: [
      "Un CAP est un diplôme professionnel qui prépare à un métier précis, à l'école ou en apprentissage. Il n'empêche pas de continuer ses études, mais les passerelles dépendent des formations : voyez avec le collège ou un CIO.",
      "Regardez ensemble la fiche Onisep du métier visé, puis échangez avec un professionnel du secteur si c'est possible (stage, portes ouvertes, connaissance de la famille).",
    ],
    cta: [
      { href: MON_ORIENTATION_EN_LIGNE, label: "Mon orientation en ligne (Onisep)" },
      { to: "/", label: "Faire le quiz (gratuit, sans inscription)" },
      { to: "/explorer", label: "Explorer tous les métiers" },
    ],
  })
  return {
    slug: "metiers-sans-bac",
    path: "/guide/metiers-sans-bac",
    h1: "Métiers accessibles sans le bac",
    intro: [
      intro1,
      "« Sans le bac » ne veut pas dire « sans formation » : la plupart de ces métiers s'apprennent avec un CAP (souvent en apprentissage) ou par un concours. Le niveau minimal n'est pas non plus le seul possible : d'autres formations, plus longues, existent parfois pour le même métier.",
    ],
    sections,
    faq: [
      {
        q: "Peut-on avoir un bon métier sans le bac ?",
        a: "Oui : de nombreux métiers manuels, techniques ou de service s'apprennent avec un CAP ou en apprentissage. « Bon » dépend de ce qui compte pour toi : le goût du travail, le salaire, le rythme, les possibilités d'évolution. Les critères détaillés sont sur chaque fiche.",
      },
      {
        q: "Existe-t-il des métiers sans diplôme du tout ?",
        a: connu
          ? `Peu de fiches : ${formatNombre(aucun?.metiers.length ?? 0)} fiches Onisep indiquent « sans diplôme » comme niveau minimal et ${formatNombre(troisieme?.metiers.length ?? 0)} indiquent la 3e. Pour la plupart des métiers, une formation, même courte, est attendue.`
          : "Peu de fiches Onisep indiquent « sans diplôme » comme niveau minimal. Pour la plupart des métiers, une formation, même courte, est attendue.",
      },
      {
        q: "Peut-on continuer ses études après un CAP ?",
        a: "Souvent, oui : on peut par exemple préparer un bac professionnel, un brevet professionnel ou un BTS, selon la formation et les places disponibles. Ce n'est pas automatique : renseigne-toi auprès de ton établissement ou d'un CIO avant de choisir.",
      },
      {
        q: "Ces métiers sont-ils bien payés ?",
        a: "Cela varie beaucoup. Quand l'Onisep écrit un salaire de débutant (brut mensuel), la fiche l'affiche. Ce sont des repères indicatifs, pas des promesses.",
      },
      {
        q: "D'où vient cette liste ?",
        a: "Des fiches Idéo de l'Onisep (licence ODbL). On a gardé celles dont le niveau d'études minimal est inférieur au bac. La fiche Onisep reste la référence.",
      },
    ],
    related: [
      { to: "/guide/quel-metier-a-15-ans", label: "Quel métier choisir à 15 ans ?" },
      { to: "/explorer", label: "Explorer tous les métiers" },
      { to: "/", label: `Le quiz « ${SITE.name} »` },
    ],
  }
}

export function buildGuide(slug: string, metiers: Metier[]): GuideModel | undefined {
  if (slug === "quel-metier-a-15-ans") return guide15Ans(metiers)
  if (slug === "metiers-sans-bac") return guideSansBac(metiers)
  return undefined
}
