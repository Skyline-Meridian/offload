import localFont from 'next/font/local'

// The fonts are files in this folder, so a build never downloads anything from Google (see README.md in this folder).
// Every family has a `latin` and a `latin-ext` file. The latin one is first in the font stack and has no automatic
// fallback font, so letters it lacks (Welsh, Polish, Czech and similar names) fall through to the `-ext` variable,
// which comes second in the stack in globals.css. The ext files are only fetched when such a letter appears.

const barlowSemiCondensed = localFont({
  src: [{ path: './barlow-semi-condensed-600-latin.woff2', weight: '600', style: 'normal' }],
  display: 'swap',
  variable: '--font-barlow-semi-condensed',
  adjustFontFallback: false,
})
const barlowSemiCondensedExt = localFont({
  src: [{ path: './barlow-semi-condensed-600-latin-ext.woff2', weight: '600', style: 'normal' }],
  display: 'swap',
  variable: '--font-barlow-semi-condensed-ext',
  preload: false,
})

const barlowCondensed = localFont({
  src: [
    { path: './barlow-condensed-500-latin.woff2', weight: '500', style: 'normal' },
    { path: './barlow-condensed-600-latin.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-barlow-condensed',
  adjustFontFallback: false,
})
const barlowCondensedExt = localFont({
  src: [
    { path: './barlow-condensed-500-latin-ext.woff2', weight: '500', style: 'normal' },
    { path: './barlow-condensed-600-latin-ext.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-barlow-condensed-ext',
  preload: false,
})

// Urbanist is a variable font: one file per subset covers every weight.
const urbanist = localFont({
  src: [{ path: './urbanist-variable-latin.woff2', weight: '400 600', style: 'normal' }],
  display: 'swap',
  variable: '--font-urbanist',
  adjustFontFallback: false,
})
const urbanistExt = localFont({
  src: [{ path: './urbanist-variable-latin-ext.woff2', weight: '400 600', style: 'normal' }],
  display: 'swap',
  variable: '--font-urbanist-ext',
  preload: false,
})

const meowScript = localFont({
  src: [{ path: './meow-script-400-latin.woff2', weight: '400', style: 'normal' }],
  display: 'swap',
  variable: '--font-meow-script',
  adjustFontFallback: false,
})
const meowScriptExt = localFont({
  src: [{ path: './meow-script-400-latin-ext.woff2', weight: '400', style: 'normal' }],
  display: 'swap',
  variable: '--font-meow-script-ext',
  preload: false,
})

const barlow = localFont({
  src: [{ path: './barlow-500-latin.woff2', weight: '500', style: 'normal' }],
  display: 'swap',
  variable: '--font-barlow',
  adjustFontFallback: false,
})
const barlowExt = localFont({
  src: [{ path: './barlow-500-latin-ext.woff2', weight: '500', style: 'normal' }],
  display: 'swap',
  variable: '--font-barlow-ext',
  preload: false,
})

/** The class names for <html>: they define the CSS variables used by the font tokens in globals.css. */
export const fontClassNames: string = [
  barlowSemiCondensed,
  barlowSemiCondensedExt,
  barlowCondensed,
  barlowCondensedExt,
  urbanist,
  urbanistExt,
  barlow,
  barlowExt,
  meowScript,
  meowScriptExt,
]
  .map((font) => font.variable)
  .join(' ')
