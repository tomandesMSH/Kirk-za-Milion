import { execFileSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json' with { type: 'json' }

// Verze v rohu obrazovky: „version 0.2.3 (commit123 abc1234)“. Základ je verze z package.json, poslední číslo
// se navíc zvedá s každým commitem od chvíle, kdy se verze v package.json naposledy změnila.
function appVersion(): string {
  // Bez shellu, ať se argumenty s uvozovkami předají stejně na Windows i na Linuxu (Cloudflare).
  const git = (...args: string[]) => {
    try {
      return execFileSync('git', args, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 30_000 }).toString().trim()
    } catch {
      return ''
    }
  }
  const [major, minor, patch] = pkg.version.split('.').map(Number)
  const hash = (process.env.CF_PAGES_COMMIT_SHA ?? git('rev-parse', 'HEAD')).slice(0, 7)
  // Cloudflare Pages klonuje bez historie – tu si dotáhneme, jinak by počet commitů nesedel.
  if (git('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '--unshallow', '--quiet')
  // Commit, který verzi do package.json zapsal (dokud není commitnutá, je to 0 commitů navíc).
  const bump = git('log', '-1', '--format=%H', `-S"version": "${pkg.version}"`, '--', 'package.json')
  const since = bump ? Number(git('rev-list', '--count', `${bump}..HEAD`)) || 0 : 0
  const version = `${major}.${minor}.${patch + since}`
  // Pořadové číslo commitu v historii (bez historie z Cloudflare by chybělo, pak jen hash).
  const count = git('rev-list', '--count', 'HEAD')
  const commit = [`commit${count}`, hash].filter((s) => s && s !== 'commit').join(' ')
  return hash ? `version ${version} (${commit})` : `version ${version}`
}

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
  },
})
