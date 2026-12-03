import { Link } from "react-router-dom"
import type { GuideLink, GuideModel } from "../lib/guides.ts"

function LinkItem({ link, className }: { link: GuideLink; className?: string }) {
  const classes = className ?? "text-accent underline-offset-4 hover:underline"
  if (link.href) {
    return (
      <a className={classes} href={link.href} rel="noopener">
        {link.label}
      </a>
    )
  }
  return (
    <Link className={classes} to={link.to ?? "/"}>
      {link.label}
    </Link>
  )
}

/** Contenu d'un guide. Le HTML pré-rendu (scripts/prerender.ts) suit la même structure. */
export function GuideBody({ guide }: { guide: GuideModel }) {
  return (
    <>
      <h1 className="font-display text-4xl leading-tight font-semibold text-balance">{guide.h1}</h1>
      {guide.intro.map((text) => (
        <p key={text} className="text-base leading-relaxed">
          {text}
        </p>
      ))}
      {guide.sections.map((section) => (
        <section key={section.id} aria-labelledby={section.id} className="grid gap-3">
          <h2 id={section.id} className="font-display text-2xl font-semibold">
            {section.h2}
          </h2>
          {section.paragraphs?.map((text) => (
            <p key={text} className="leading-relaxed">
              {text}
            </p>
          ))}
          {section.items ? (
            section.ordered ? (
              <ol className="grid list-decimal gap-1.5 pl-6 leading-relaxed">
                {section.items.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ol>
            ) : (
              <ul className="grid list-disc gap-1.5 pl-6 leading-relaxed">
                {section.items.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )
          ) : null}
          {section.groups?.map((group) => (
            <div key={group.title || section.id}>
              {group.title ? <h3 className="font-semibold">{group.title}</h3> : null}
              {group.note ? <p className="text-sm text-muted">{group.note}</p> : null}
              <ul className="mt-1 columns-1 gap-6 text-sm leading-relaxed md:columns-2">
                {group.links.map((link) => (
                  <li key={link.to ?? link.href}>
                    <LinkItem link={link} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {section.cta ? (
            <p className="flex flex-wrap gap-x-4 gap-y-2 font-semibold">
              {section.cta.map((link) => (
                <LinkItem key={link.to ?? link.href} link={link} />
              ))}
            </p>
          ) : null}
        </section>
      ))}
      <section aria-labelledby="faq-guide" className="grid gap-3">
        <h2 id="faq-guide" className="font-display text-2xl font-semibold">
          Questions fréquentes
        </h2>
        {guide.faq.map((item) => (
          <div key={item.q}>
            <h3 className="font-semibold">{item.q}</h3>
            <p className="mt-1 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </section>
      <section aria-labelledby="voir-aussi" className="grid gap-2">
        <h2 id="voir-aussi" className="font-display text-xl font-semibold">
          À lire aussi
        </h2>
        <ul className="grid gap-1">
          {guide.related.map((link) => (
            <li key={link.to ?? link.href}>
              <LinkItem link={link} />
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
