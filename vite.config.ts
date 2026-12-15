import { execFileSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json' with { type: 'json' }

// Verze v rohu obrazovky: „ver 0.2.3 (commit123: abc1234)“. Základ je verze z package.json, poslední číslo
// se navíc zvedá s každým commitem od chvíle, kdy se verze v package.json naposledy změnila.
// K tomu názvy posledních commitů pro okno „co je nového“.
function buildInfo() {
  // Bez shellu, ať se argumenty s uvozovkami předají stejně na Windows i na Linuxu (Cloudflare).
  const git = (...args: string[]) => {
    try {
      return execFileSync('git', args, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 30_000 }).toString().trim()
    } catch {
      return ''
    }
  }
  const [major, minor, patch] = pkg.version.split('.').map(Number)
  const full = process.env.CF_PAGES_COMMIT_SHA ?? (git('rev-parse', 'HEAD') || 'dev')
  // Cloudflare Pages klonuje bez historie – tu si dotáhneme, jinak by počet commitů nesedel.
  if (git('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '--unshallow', '--quiet')
  // Commit, který verzi do package.json zapsal (dokud není commitnutá, je to 0 commitů navíc).
  const bump = git('log', '-1', '--format=%H', `-S"version": "${pkg.version}"`, '--', 'package.json')
  const since = bump ? Number(git('rev-list', '--count', `${bump}..HEAD`)) || 0 : 0
  // Posledních 6 commitů: hash a název (první řádek zprávy).
  const recent = git('log', '-6', '--format=%H%x09%s')
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [h, ...s] = l.split('\t')
      return { hash: h, subject: s.join('\t') }
    })
  return {
    version: `${major}.${minor}.${patch + since}`,
    count: Number(git('rev-list', '--count', 'HEAD')) || 0,
    commit: full,
    subject: recent[0]?.subject ?? '',
    recent,
    repo: 'https://github.com/tomandesMSH/Kirk-za-Milion',
  }
}

const INFO = buildInfo()

export default defineConfig({
  plugins: [
    react(),
    // /version.json: podle něj hra pozná, že je nasazená novější verze.
    {
      name: 'version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ commit: INFO.commit }) + '\n' })
      },
    },
  ],
  define: {
    __APP_INFO__: JSON.stringify(INFO),
  },
})
