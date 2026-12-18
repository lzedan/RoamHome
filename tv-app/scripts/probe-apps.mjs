// Captures the real app list from a connected TV, so src/platform/fixtures.ts and the
// catalog in src/apps.ts can be built from fact rather than from a community report.
//
// Usage: npm run tizen:probe            (writes dist/device-apps.json)
//
// Environment overrides are the same as scripts/tizen.mjs:
//   TIZEN_TOOLS  folder holding `sdb` (default: VS Code extension's)
//   TIZEN_TV     device address as host:port (default: 192.168.0.22:26101)
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const tools = process.env.TIZEN_TOOLS ?? join(homedir(), '.tizen-extension-platform/server/sdktools/data/tools')
const sdb = join(tools, 'sdb')
const tv = process.env.TIZEN_TV ?? '192.168.0.22:26101'
const outputPath = resolve('dist/device-apps.json')

if (!existsSync(sdb)) {
  console.error(`Missing ${sdb}\nInstall the Tizen VS Code extension, or set TIZEN_TOOLS.`)
  process.exit(1)
}

function sdbRun(args) {
  const result = spawnSync(sdb, args, { encoding: 'utf8' })
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout || `sdb ${args.join(' ')} failed`)
    process.exit(result.status ?? 1)
  }
  return result.stdout
}

sdbRun(['connect', tv.split(':')[0]])

// `applist` prints one quoted pair per app between ===== rules:
//   'Netflix'	 'org.tizen.netflix-app'
const raw = sdbRun(['-s', tv, 'shell', '0', 'applist'])
const apps = []
for (const line of raw.split('\n')) {
  const match = /'([^']*)'\s+'([^']+)'\s*$/.exec(line)
  if (match) apps.push({ id: match[2], name: match[1] })
}

if (apps.length === 0) {
  console.error('No app ids parsed. Raw output follows so the pattern can be adjusted:\n')
  console.error(raw)
  process.exit(1)
}

mkdirSync(resolve('dist'), { recursive: true })
writeFileSync(outputPath, `${JSON.stringify({ device: tv, capturedAt: new Date().toISOString(), apps }, null, 2)}\n`)

console.log(`${apps.length} app ids -> ${outputPath}\n`)
console.log(apps.map((app) => `${app.id}  ${app.name}`).join('\n'))
console.log(
  '\nNote: this is the full package list, including hidden services, and says nothing' +
  '\nabout `show` or icons. For those, `npm run tizen:debug` and call getAppsInfo from' +
  '\nthe DevTools console.',
)
