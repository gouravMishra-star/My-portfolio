import { experience, profile, projects, skills, type Project } from '../data/profile.ts'

const based = profile.facts.find((f) => f.en === 'Based')?.v ?? 'New Delhi, India'
const employer = profile.facts.find((f) => f.en === 'Now')?.v ?? ''
const [locality = 'New Delhi', countryName = 'India'] = based.split(',').map((part) => part.trim())

export const seoTitle = `${profile.name} · ${profile.role} in ${locality}`
export const seoDescription = `${profile.name} is a ${profile.role.toLowerCase()} in ${locality}. He builds MERN, TypeScript, and Solana products — wallets, dApps, APIs, and production websites.`

const site = profile.site.replace(/\/$/, '')
const pageUrl = `${site}/`
const imageUrl = `${site}/og.png`

function esc(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function creativeWork(project: Project) {
  return {
    '@type': 'CreativeWork',
    name: project.title,
    description: project.blurb,
    url: project.href,
    dateCreated: project.year,
    keywords: project.tags.join(', '),
  }
}

function jsonLd() {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${pageUrl}#gourav`,
        name: profile.name,
        alternateName: profile.nameJp,
        jobTitle: profile.role,
        description: profile.tagline,
        url: pageUrl,
        image: imageUrl,
        address: {
          '@type': 'PostalAddress',
          addressLocality: locality,
          addressCountry: countryName === 'India' ? 'IN' : countryName,
        },
        ...(employer
          ? {
              worksFor: {
                '@type': 'Organization',
                name: employer,
              },
            }
          : {}),
        sameAs: profile.socials.map((social) => social.href),
        knowsAbout: skills.map((skill) => skill.name),
      },
      {
        '@type': 'WebSite',
        '@id': `${pageUrl}#website`,
        url: pageUrl,
        name: `${profile.name} · Portfolio`,
        description: seoDescription,
        inLanguage: 'en',
        publisher: { '@id': `${pageUrl}#gourav` },
      },
      {
        '@type': 'ProfilePage',
        '@id': `${pageUrl}#profile`,
        url: pageUrl,
        name: seoTitle,
        description: seoDescription,
        inLanguage: 'en',
        isPartOf: { '@id': `${pageUrl}#website` },
        mainEntity: { '@id': `${pageUrl}#gourav` },
        about: { '@id': `${pageUrl}#gourav` },
      },
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#work`,
        name: 'Selected work',
        itemListElement: projects.map((project, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: creativeWork(project),
        })),
      },
    ],
  }
  return JSON.stringify(graph).replace(/</g, '\\u003c')
}

export function renderSeoHead() {
  const x = profile.socials.find((social) => social.label === 'X')
  const handle = x ? `@${x.href.replace(/\/$/, '').split('/').pop()}` : ''
  return `
    <title>${esc(seoTitle)}</title>
    <meta name="description" content="${esc(seoDescription)}" />
    <meta name="author" content="${esc(profile.name)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${esc(pageUrl)}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:site_name" content="${esc(profile.name)}" />
    <meta property="og:url" content="${esc(pageUrl)}" />
    <meta property="og:title" content="${esc(seoTitle)}" />
    <meta property="og:description" content="${esc(seoDescription)}" />
    <meta property="og:image" content="${esc(imageUrl)}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(`${profile.name}, ${profile.role.toLowerCase()} in ${locality}`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${handle ? `<meta name="twitter:creator" content="${esc(handle)}" />` : ''}
    <meta name="twitter:title" content="${esc(seoTitle)}" />
    <meta name="twitter:description" content="${esc(seoDescription)}" />
    <meta name="twitter:image" content="${esc(imageUrl)}" />
    <meta name="twitter:image:alt" content="${esc(`${profile.name}, ${profile.role.toLowerCase()} in ${locality}`)}" />
    <script type="application/ld+json">${jsonLd()}</script>`
}

export function renderNoscript() {
  const jobs = experience
    .map(
      (job) =>
        `<li><strong>${esc(job.role)}</strong> at ${esc(job.company)}, ${esc(job.location)} (${esc(job.period)})</li>`,
    )
    .join('')
  const work = projects
    .map((project) => `<li><a href="${esc(project.href)}">${esc(project.title)}</a> — ${esc(project.blurb)}</li>`)
    .join('')
  const about = profile.about.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')
  return `
    <noscript>
      <article>
        <h1>${esc(profile.name)}</h1>
        <p>${esc(profile.role)} in ${esc(locality)}. ${esc(profile.tagline)}</p>
        ${about}
        <h2>Experience</h2>
        <ul>${jobs}</ul>
        <h2>Selected work</h2>
        <ul>${work}</ul>
      </article>
    </noscript>`
}

export function renderRobots() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`
}

export function renderSitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${pageUrl}</loc>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`
}
