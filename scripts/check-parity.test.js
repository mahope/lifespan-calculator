import { describe, it, expect } from 'vitest'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROUTES } from './gen-sitemap.mjs'
import { ADDED_ROUTES, checkAddedPages, compare, headSummary, sitemapLocs } from './check-parity.mjs'

const reference = JSON.parse(readFileSync(new URL('./fixtures/spa-parity.json', import.meta.url), 'utf8'))
// The production SPA (e2e/fixtures/legacy-prod) is an independent second copy of the old site.
const LEGACY = fileURLToPath(new URL('../e2e/fixtures/legacy-prod/', import.meta.url))

// The archived build predates the new titles and descriptions of the time page and the Denmark page and the 2027
// keyword on /pensionsalder, so the originals are restored here.
const legacyReference = structuredClone(reference)
const timePage = legacyReference.routes['/hvor-lang-tid-har-jeg-tilbage']
timePage.meta.description = 'Hvor mange år har du statistisk tilbage? Se restlevetiden for din alder og dit køn i Danmarks Statistiks tavler.'
timePage.jsonLd[0].description = timePage.meta.description
timePage.title = ['Hvor mange år har jeg tilbage? Beregn din restlevetid']
for (const key of ['og:title', 'og:image:alt', 'twitter:title']) timePage.meta[key] = 'Hvor mange år har jeg tilbage?'
const denmarkPage = legacyReference.routes['/levetid-beregner-danmark']
denmarkPage.title = ['Levealder i Danmark: tal for mænd og kvinder']
denmarkPage.meta.description = 'Gennemsnitlig levealder i Danmark for mænd og kvinder fra Danmarks Statistik, plus middellevetid sammenlignet med nabolande.'
denmarkPage.jsonLd[0].description = denmarkPage.meta.description
for (const key of ['og:title', 'og:image:alt', 'twitter:title']) denmarkPage.meta[key] = 'Levealder i Danmark: aktuelle tal fra Danmarks Statistik'
for (const key of ['og:description', 'twitter:description']) denmarkPage.meta[key] = 'Gennemsnitlig levealder for danske mænd og kvinder og sammenligning med Sverige, Norge og Finland.'
const pensionPage = legacyReference.routes['/pensionsalder']
pensionPage.meta.keywords = pensionPage.meta.keywords.replace('pensionsalder 2027', 'pensionsalder 2026')

describe('the SPA reference', () => {
  it('covers every route and the sitemap', () => {
    expect(Object.keys(reference.routes).sort()).toEqual(ROUTES.filter((r) => !ADDED_ROUTES.includes(r)).sort())
    expect(reference.sitemap).toHaveLength(ROUTES.length - ADDED_ROUTES.length - 1)
  })
  it('matches the archived production build with its original titles and description', () => {
    // The SPA had no FAQPage in its HTML, so nothing counts as added here.
    expect(compare(legacyReference, LEGACY, { added: {}, addedRoutes: [], pseoRoutes: [] })).toEqual([])
  })
})

describe('compare', () => {
  const copy = () => {
    const dir = mkdtempSync(join(tmpdir(), 'parity-'))
    cpSync(LEGACY, dir, { recursive: true })
    return dir
  }
  const edit = (dir, file, from, to) => {
    const p = join(dir, file)
    const s = readFileSync(p, 'utf8')
    expect(s).toContain(from)
    writeFileSync(p, s.replace(from, to))
  }

  it('reports a changed title, description, canonical or JSON-LD', () => {
    const dir = copy()
    edit(dir, 'dodsalder-calculator/index.html', 'Forventet dødsalder: beregn', 'Forventet dødsalder - beregn')
    edit(dir, 'pensionsalder/index.html', 'href="https://levetidsberegner.dk/pensionsalder"', 'href="https://levetidsberegner.dk/pensionsalder/"')
    edit(dir, 'livsstil-og-levetid/index.html', '"BreadcrumbList"', '"Breadcrumbs"')
    const problems = compare(legacyReference, dir, { added: {}, addedRoutes: [], pseoRoutes: [] })
    expect(problems.some((p) => p.startsWith('/dodsalder-calculator: title'))).toBe(true)
    expect(problems.some((p) => p.startsWith('/pensionsalder: canonical'))).toBe(true)
    expect(problems.some((p) => p.startsWith('/livsstil-og-levetid: JSON-LD'))).toBe(true)
  })
  it('reports a missing page and a changed sitemap', () => {
    const dir = copy()
    edit(dir, 'sitemap.xml', '<loc>https://levetidsberegner.dk/pensionsalder</loc>', '<loc>https://levetidsberegner.dk/pension</loc>')
    cpSync(join(dir, 'index.html'), join(dir, 'embed', 'index.html'))
    const problems = compare(legacyReference, dir, { added: {}, addedRoutes: [], pseoRoutes: [] })
    expect(problems.some((p) => p.startsWith('sitemap differs'))).toBe(true)
    expect(problems.some((p) => p.startsWith('/embed:'))).toBe(true)
  })
})

describe('checkAddedPages', () => {
  it('reports a missing hub page', () => {
    const dir = mkdtempSync(join(tmpdir(), 'parity-added-'))
    expect(checkAddedPages(dir, ['/restlevetid'])[0]).toMatch(/^\/restlevetid: no /)
  })
})

describe('headSummary', () => {
  it('ignores attribute order and markers, and decodes entities', () => {
    const a = headSummary('<head><title data-prerender="true">A &amp; B</title><meta name="description" content="x &quot;y&quot;" /></head>')
    const b = headSummary('<head><title>A &amp; B</title><meta content="x &quot;y&quot;" name="description"></head>')
    expect(a).toEqual(b)
    expect(a.title).toEqual(['A & B'])
    expect(a.meta.description).toBe('x "y"')
  })
  it('reads sitemap locations', () => {
    expect(sitemapLocs('<url><loc>https://a/</loc></url><url><loc>https://a/b</loc></url>')).toEqual(['https://a/', 'https://a/b'])
  })
})
