// Builds the worker and the realtime server into dist/ (docs/implementation/01, section 20.1).
//   dist/worker/index.mjs     run with: node --conditions=react-server dist/worker/index.mjs
//   dist/realtime/server.mjs  one file with its dependencies inside; run with: node dist/realtime/server.mjs
//
// Why these settings:
// - `@/…` paths come from tsconfig.json.
// - `server-only` is replaced by an empty module: it exists to stop browser code importing server code, and the
//   worker is server code. The `--conditions=react-server` flag is still needed at run time, because the shared
//   code imports `cache` from `react`, which only the react-server build of React has.
// - The worker keeps packages outside the bundle (they come from node_modules in the image). Prisma's query
//   compiler is a base64 string inside `@prisma/client`, so there is no .wasm file to copy.
import { build } from 'esbuild'

const emptyServerOnly = {
  name: 'empty-server-only',
  setup(b) {
    b.onResolve({ filter: /^server-only$/ }, () => ({ path: 'server-only', namespace: 'empty' }))
    b.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({ contents: '', loader: 'js' }))
  },
}

// `next/cache` cannot be loaded by plain Node (the package has no `./cache` export for ES modules), and it only works
// inside a Next.js request: there is no page cache to clear in the worker, which is a separate process. The shared code
// that imports it gets these empty functions instead.
const nextCacheStub = {
  name: 'next-cache-stub',
  setup(b) {
    b.onResolve({ filter: /^next\/cache$/ }, () => ({ path: 'next/cache', namespace: 'next-cache-stub' }))
    b.onLoad({ filter: /.*/, namespace: 'next-cache-stub' }, () => ({
      contents:
        'export const revalidateTag = () => {}\nexport const revalidatePath = () => {}\nexport const updateTag = () => {}\nexport const cacheLife = () => {}\nexport const cacheTag = () => {}\n',
      loader: 'js',
    }))
  },
}

// `.mjs` so Node treats the files as ES modules wherever they are copied.
const common = {
  platform: 'node',
  format: 'esm',
  target: 'node24',
  sourcemap: true,
  logLevel: 'info',
  outbase: '.',
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
}

await build({
  ...common,
  entryPoints: ['worker/index.ts'],
  bundle: true,
  packages: 'external',
  conditions: ['react-server'],
  plugins: [emptyServerOnly, nextCacheStub],
})

await build({
  ...common,
  entryPoints: ['realtime/server.ts'],
  bundle: true,
  // The optional native add-ons of `ws` are not needed; it falls back to plain JavaScript.
  external: ['bufferutil', 'utf-8-validate'],
  // `pg` and `ws` are CommonJS packages: give the bundle a `require` so they load inside an ES module.
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
})
