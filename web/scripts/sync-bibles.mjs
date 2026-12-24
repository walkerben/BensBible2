import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const webRoot = join(here, '..')
const source = join(webRoot, '..', 'assets', 'bibles', 'kjv')
const dest = join(webRoot, 'public', 'bibles', 'kjv')

if (!existsSync(source)) {
  throw new Error(`KJV source not found: ${source}`)
}

rmSync(join(webRoot, 'public', 'bibles'), { recursive: true, force: true })
mkdirSync(dest, { recursive: true })
cpSync(source, dest, { recursive: true })

const files = readdirSync(dest).filter((name) => name.endsWith('.json'))
if (files.length !== 67) {
  throw new Error(`Expected 67 KJV JSON files (Books.json + 66 books), found ${files.length}`)
}

console.log(`Synced ${files.length} KJV JSON files to public/bibles/kjv`)
