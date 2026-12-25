// Single source of truth for per-route head metadata. src/lib/head.js turns it into the <head> tags that
// src/layouts/Base.astro writes into each page's HTML.
// Keep this file free of imports (it is loaded by plain Node during the build).
// The route list itself lives in scripts/gen-sitemap.mjs (ROUTES); a test keeps both in sync.

export const SITE_URL = 'https://levetidsberegner.dk'
export const OG_IMAGE = `${SITE_URL}/og-image.png`
export const SITE_NAME = 'Levetidsberegner'

const HOME = { name: 'Forside', url: '/' }

export const ROUTE_META = {
  '/': {
    title: 'Hvor gammel bliver jeg? Levetidsberegner med danske tal',
    description: 'Levetidsberegner: se din statistiske restlevetid ud fra alder og køn i Danmarks Statistiks dødelighedstavler. Med nedtælling.',
    keywords: 'hvor gammel bliver jeg, levetidsberegner, hvor gammel bliver jeg beregner, hvor gammel bliver jeg test, hvor længe lever jeg',
    ogTitle: 'Hvor gammel bliver jeg? Beregn din levetid',
    ogDescription: 'Beregn din statistiske levetid ud fra alder og køn. Baseret på Danmarks Statistiks dødelighedstavler.',
    breadcrumbs: [],
    noindex: false,
  },
  '/hvor-lang-tid-har-jeg-tilbage': {
    title: 'Hvor lang tid har jeg tilbage? Se antal år ud fra din alder',
    description: 'Hvor lang tid har jeg tilbage? Se, hvor mange år du i gennemsnit har tilbage ud fra alder og køn, og hvordan du læser tallene fra Danmarks Statistik.',
    keywords: 'hvor mange år har jeg tilbage, restlevetid, resterende levetid, hvor lang tid har jeg tilbage',
    ogTitle: 'Hvor lang tid har jeg tilbage?',
    ogDescription: 'Se din statistiske restlevetid ud fra alder og køn, baseret på Danmarks Statistiks dødelighedstavler.',
    breadcrumbs: [HOME, { name: 'Hvor lang tid har jeg tilbage', url: '/hvor-lang-tid-har-jeg-tilbage' }],
    noindex: false,
  },
  '/dodsalder-calculator': {
    title: 'Forventet dødsalder: beregn din statistiske dødsalder',
    description: 'Forventet dødsalder for din alder og dit køn, beregnet af Danmarks Statistiks tavler. Se også, hvad livsstil kan ændre.',
    keywords: 'forventet dødsalder, dødsalder beregner, dødsalder calculator, statistisk dødsalder, hvornår dør jeg',
    ogTitle: 'Forventet dødsalder: hvornår dør jeg statistisk?',
    ogDescription: 'Et statistisk estimat af din forventede dødsalder ud fra alder og køn, baseret på Danmarks Statistik.',
    breadcrumbs: [HOME, { name: 'Dødsalder Calculator', url: '/dodsalder-calculator' }],
    noindex: false,
  },
  '/levetid-beregner-danmark': {
    title: 'Gennemsnitlig levealder i Danmark for mænd og kvinder',
    description: 'Se den gennemsnitlige levealder i Danmark for mænd og kvinder ifølge Danmarks Statistik, og forstå forskellen på middellevetid og restlevetid.',
    keywords: 'levealder danmark, gennemsnitlig levealder, middellevetid danmark, levetid danmark, danmarks statistik levealder',
    ogTitle: 'Gennemsnitlig levealder i Danmark for mænd og kvinder',
    ogDescription: 'Dansk middellevetid ved fødslen og restlevetid efter alder og køn, baseret på tal fra Danmarks Statistik.',
    breadcrumbs: [HOME, { name: 'Levetidsberegner Danmark', url: '/levetid-beregner-danmark' }],
    noindex: false,
  },
  '/livsstil-og-levetid': {
    title: 'Livsstil og levetid: hvad kan motion og rygning ændre?',
    description: 'Livsstil og levetid: hvordan motion, kost, rygning og søvn påvirker den forventede levetid, og hvordan du lægger det ind i et estimat.',
    keywords: 'livsstil og levetid, motion levetid, rygning levetid, sund kost levetid, længere liv',
    ogTitle: 'Livsstil og levetid: hvad flytter dit estimat?',
    ogDescription: 'Hvordan motion, kost, rygning og søvn hænger sammen med levetid, og hvordan du bruger det i beregneren.',
    breadcrumbs: [HOME, { name: 'Livsstil og Levetid', url: '/livsstil-og-levetid' }],
    noindex: false,
  },
  '/pensionsalder': {
    title: 'Hvornår kan jeg gå på pension? Beregn din pensionsalder',
    description:
      'Se din folkepensionsalder, den dato du når den, og hvor mange år du i gennemsnit kan forvente som pensionist. Gratis, uden login.',
    keywords:
      'hvornår kan jeg gå på pension, pensionsalder beregner, folkepensionsalder, pensionsalder 2027',
    breadcrumbs: [HOME, { name: 'Pensionsalder', url: '/pensionsalder' }],
    noindex: false,
  },
  '/embed-levetidsberegner': {
    title: 'Indlej levetidsberegneren på din hjemmeside, gratis',
    description:
      'Gratis levetidsberegner til din hjemmeside. Kopiér én linje HTML, og besøgende kan se deres restlevetid. Alt beregnes i browseren, og der gemmes ingen data.',
    keywords: 'indlejr levetidsberegner, embed levetidsberegner, widget forventet levetid, iframe levetid',
    breadcrumbs: [HOME, { name: 'Indlej levetidsberegneren', url: '/embed-levetidsberegner' }],
    noindex: false,
  },
  // Hubs of the programmatic pages; the pages under them get their meta from src/lib/pseo.js.
  '/restlevetid': {
    title: 'Restlevetid efter alder og køn: tabel for 20-90 år (DST)',
    description:
      'Forventet restlevetid for mænd og kvinder fra 20 til 90 år i én tabel, med forventet alder. Tal fra Danmarks Statistiks dødelighedstavler.',
    keywords: 'restlevetid, forventet restlevetid, restlevetid tabel, restlevetid mænd, restlevetid kvinder',
    ogTitle: 'Restlevetid efter alder og køn',
    ogDescription: 'Se forventet restlevetid for hver alder fra 20 til 90 år, for mænd og kvinder, fra Danmarks Statistik.',
    breadcrumbs: [HOME, { name: 'Restlevetid', url: '/restlevetid' }],
    noindex: false,
  },
  '/forventet-levealder': {
    title: 'Forventet levealder pr. kommune: alle kommuner (DST)',
    description:
      'Forventet levealder for mænd og kvinder i hver kommune, rangeret fra højeste til laveste. Tal fra Danmarks Statistik (HISBK).',
    keywords: 'forventet levealder kommune, levealder kommuner, middellevetid kommune, levetid kommune',
    ogTitle: 'Forventet levealder i din kommune',
    ogDescription: 'Se forventet levealder for mænd og kvinder i alle kommuner, rangeret, fra Danmarks Statistik.',
    breadcrumbs: [HOME, { name: 'Forventet levealder', url: '/forventet-levealder' }],
    noindex: false,
  },
  // The iframe widget: noindex, not in the sitemap (see NOINDEX_ROUTES in scripts/gen-sitemap.mjs).
  '/embed': {
    title: 'Levetidsberegner (indlejret widget)',
    description: 'Lille levetidsberegner til indlejring i en iframe. Se /embed-levetidsberegner for kode og vilkår.',
    keywords: 'levetidsberegner widget',
    breadcrumbs: [],
    noindex: true,
  },
}

// Not a sitemap route: the catch-all 404 view. Runtime only (public/404.html is the served file).
export const NOT_FOUND_META = {
  title: 'Side ikke fundet - Dansk Levetidsberegner',
  description:
    'Siden du leder efter blev ikke fundet. Gå tilbage til levetidsberegneren for at beregne din forventede levetid.',
  keywords: '404, side ikke fundet, levetidsberegner',
  breadcrumbs: [],
  noindex: true,
}

export const absoluteUrl = (path) => (path.startsWith('http') ? path : `${SITE_URL}${path}`)

export function jsonLd(meta, path) {
  const url = absoluteUrl(path)
  const app = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: SITE_NAME,
    url,
    description: meta.description,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'DKK' },
    author: { '@type': 'Person', name: 'Mads Holst Jensen' },
    inLanguage: 'da-DK',
  }
  const out = [app]
  if (meta.breadcrumbs?.length) {
    out.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: meta.breadcrumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.name,
        item: absoluteUrl(c.url),
      })),
    })
  }
  return out
}
