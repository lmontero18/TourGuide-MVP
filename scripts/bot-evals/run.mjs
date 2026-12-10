// Entrada de `pnpm eval:bot`: carga .env.local y corre run.ts con jiti (resuelve
// los imports "@/..." de lib/). Ver run.ts.
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { createJiti } from 'jiti'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const envFile = resolve(root, '.env.local')
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const jiti = createJiti(import.meta.url, { alias: { '@': root } })
const { main } = await jiti.import(resolve(root, 'scripts/bot-evals/run.ts'))
const ok = await main(process.argv.slice(2))
process.exit(ok ? 0 : 1)
