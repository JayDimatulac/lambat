// Copies Backend/src/config/shelfLife.ts (the single source of truth) into the frontend.
//   node scripts/sync-shelf-life.mjs          write frontend/src/lib/shelfLife.generated.ts
//   node scripts/sync-shelf-life.mjs --check  change nothing; exit 1 if the copy is out of date (used by CI)
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'Backend', 'src', 'config', 'shelfLife.ts')
const target = join(root, 'frontend', 'src', 'lib', 'shelfLife.generated.ts')

// same bytes on Windows and Linux: always LF
const lf = (text) => text.replace(/\r\n/g, '\n')

const header = `// GENERATED FILE. DO NOT EDIT.
// Copied from Backend/src/config/shelfLife.ts by scripts/sync-shelf-life.mjs.
// Change the numbers there, then run: node scripts/sync-shelf-life.mjs

`
const expected = header + lf(readFileSync(source, 'utf8'))

if (process.argv.includes('--check')) {
  const current = existsSync(target) ? lf(readFileSync(target, 'utf8')) : null
  if (current !== expected) {
    console.error('frontend/src/lib/shelfLife.generated.ts is out of date.')
    console.error('Run: node scripts/sync-shelf-life.mjs   and commit the result.')
    process.exit(1)
  }
  console.log('shelfLife.generated.ts is up to date.')
} else {
  writeFileSync(target, expected)
  console.log('Wrote frontend/src/lib/shelfLife.generated.ts')
}