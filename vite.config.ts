import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json' with { type: 'json' }

// Verze v rohu obrazovky: „version 0.1.110 (commit abc1234)“ – major.minor z package.json + počet commitů,
// takže se mění s každým commitem.
function appVersion(): string {
  const git = (cmd: string) => {
    try {
      return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 30_000 }).toString().trim()
    } catch {
      return ''
    }
  }
  const [major, minor] = pkg.version.split('.')
  const hash = (process.env.CF_PAGES_COMMIT_SHA ?? git('git rev-parse HEAD')).slice(0, 7)
  // Cloudflare Pages klonuje bez historie – tu si dotáhneme, jinak by počet commitů nesedel (pak zůstane jen hash).
  if (git('git rev-parse --is-shallow-repository') === 'true') git('git fetch --unshallow --quiet')
  const count = git('git rev-parse --is-shallow-repository') === 'false' ? git('git rev-list --count HEAD') : ''
  const version = count ? `${major}.${minor}.${count}` : `${major}.${minor}`
  return hash ? `version ${version} (commit ${hash})` : `version ${version}`
}

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
  },
})
