# Fonts

The site fonts are served from this folder, not downloaded from Google at build time (the download failed in CI on and
off, and it broke deploys). `fonts.ts` loads them with `next/font/local`.

| Family                | Weights  | Used for (see `globals.css`)  |
| --------------------- | -------- | ----------------------------- |
| Barlow Semi Condensed | 600      | `--font-display`              |
| Barlow Condensed      | 500, 600 | `--font-heading`              |
| Urbanist (variable)   | 400-600  | `--font-body`                 |
| Barlow                | 500      | `--font-accent`               |
| Meow Script           | 400      | `--font-script`               |

Each family has a `latin` and a `latin-ext` file. The `-ext` CSS variable is second in each font stack, so accented
letters outside Basic Latin (for example Welsh and Polish names) still use the same family.

**Licence:** all five families are licensed under the SIL Open Font License 1.1 (https://openfontlicense.org). They are
from Google Fonts: https://fonts.google.com/specimen/Barlow, https://fonts.google.com/specimen/Barlow+Condensed,
https://fonts.google.com/specimen/Barlow+Semi+Condensed, https://fonts.google.com/specimen/Urbanist and
https://fonts.google.com/specimen/Meow+Script.

**To change a font:** download its `woff2` files (latin and latin-ext) from the CSS that
`https://fonts.googleapis.com/css2?family=<Name>:wght@<weights>` returns for a current browser, save them here with the
same naming (`<family>-<weight>-<subset>.woff2`), and add them to `fonts.ts`.
