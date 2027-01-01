#!/usr/bin/env bun

/**
 * Plugin Scan Guard: keep plugins/randsum free of the patterns Anthropic's
 * plugin directory warns about
 *
 * Usage: bun run check:plugin-scan
 *
 * The directory scans every version it ingests from `main`. Its warnings do not
 * block a listing, but each one is a question a reviewer has to clear, so this
 * check fails on the ones the repo has already fixed once:
 *
 *   - allowed files:    only Markdown, JSON and PNG/JPEG/GIF/WebP images, each
 *                       under 256 KiB, the non-image files under 500 KiB
 *                       together, none starting with `#!`, no CLAUDE.md or
 *                       AGENTS.md, and no hooks. The directory accepts scripts,
 *                       programs and mods only from Verified organizations and
 *                       blocks a submission that has any
 *   - download-and-run: shell that fetches and executes, inline `-e`/`-c` code,
 *                       npx/bunx/uvx/pipx run, or curl/wget named beside
 *                       "shell" (the directory flagged that phrasing alone),
 *                       in any file
 *   - install:          a package install command (`npm install`, `bun add`, `pip
 *                       install`, ...): the directory's policy check holds a
 *                       plugin that has Claude install packages for a person's
 *                       approval
 *   - flagged words:    words the directory's policy check matches in any text
 *                       file (Jan 1 2027): package manager names, "install",
 *                       settings, credentials and hooks, `.mcp.json`, shell-style
 *                       variables such as `$ARGUMENTS`, and character codes
 *                       such as `&#39;` or a backslash escape
 *   - listing:          README of at least 40 words, a `license` and a `version`
 *
 * `claude plugin validate --strict plugins/randsum` (CI) covers the manifest
 * schema; scripts/check-plugin-version.ts covers version bumps.
 *
 * Exit codes: 0 — clean; 1 — a finding (each printed with file and line).
 */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, extname, join, relative } from 'node:path'

const ROOT = join(import.meta.dir, '..')
const PLUGIN = join(ROOT, 'plugins/randsum')
const MAX_BYTES = 256 * 1024
const MAX_TEXT_BYTES = 500 * 1024
const IMAGE = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp'])
const TEXT = new Set(['.md', '.json'])
/** Files an install leaves out, which the directory rejects from unverified organizations. */
const FORBIDDEN_NAMES = new Set(['claude.md', 'claude.local.md', 'agents.md', 'hooks.json'])

interface Rule {
  readonly name: string
  readonly pattern: RegExp
  readonly appliesTo: (ext: string) => boolean
}

const RULES: readonly Rule[] = [
  {
    name: 'download-and-run',
    pattern:
      /\b(curl|wget)\b[^\n|]*\|\s*(sudo\s+)?(sh|bash|zsh|node|python3?|bun)\b|\$\((curl|wget)\b|\b(node|bun|deno)\s+(-e|--eval)\b|\bpython3?\s+-c\b|\b(ba|z)?sh\s+-c\b|\b(npx|bunx|uvx|pipx\s+run)\s|\b(iex|Invoke-Expression)\b|\b(curl|wget)\b.*\bshell\b|\bshell\b.*\b(curl|wget)\b/i,
    appliesTo: () => true
  },
  {
    name: 'install',
    pattern:
      /\b(npm|pnpm)\s+(install|i|add)\b|\b(bun|yarn)\s+add\b|\b(pip3?|uv\s+pip|gem|cargo)\s+install\b|\bgo\s+get\b|\bbrew\s+install\b/i,
    appliesTo: () => true
  },
  {
    name: 'flagged word',
    pattern:
      /\b(npm|pnpm|yarn|bun|bunx|npx|pip|install\w*|package managers?|settings|credentials?|hooks?)\b|\.mcp\.json|&#?\w+;|\\[*_`#\[\]]/i,
    appliesTo: () => true
  },
  {
    name: 'variable',
    pattern: /\$[A-Z][A-Z0-9_]+\b|\$\{/,
    appliesTo: () => true
  }
]

function walk(dir: string): readonly string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? walk(path) : [path]
  })
}

const files = walk(PLUGIN)
const textBytes = files
  .filter(path => !IMAGE.has(extname(path).toLowerCase()))
  .reduce((sum, path) => sum + statSync(path).size, 0)

const findings = files.flatMap(path => {
  const rel = relative(ROOT, path)
  const ext = extname(path).toLowerCase()
  const size = statSync(path).size
  const sizeFindings =
    size >= MAX_BYTES ? [`${rel}: ${size} bytes, over the directory's 256 KiB limit`] : []
  if (IMAGE.has(ext)) return sizeFindings
  if (!TEXT.has(ext)) return [...sizeFindings, `${rel}: not Markdown, JSON or a PNG/JPEG/GIF/WebP`]
  const nameFindings = FORBIDDEN_NAMES.has(basename(path).toLowerCase())
    ? [`${rel}: the directory rejects this file from unverified organizations`]
    : []
  const text = readFileSync(path, 'utf8')
  const shebang = text.startsWith('#!') ? [`${rel}: starts with #!`] : []
  const lines = text.split('\n')
  const ruleFindings = RULES.filter(rule => rule.appliesTo(ext)).flatMap(rule =>
    lines.flatMap((line, index) =>
      rule.pattern.test(line) ? [`${rel}:${index + 1}: ${rule.name}: ${line.trim()}`] : []
    )
  )
  return [...sizeFindings, ...nameFindings, ...shebang, ...ruleFindings]
})

const readmeWords = readFileSync(join(PLUGIN, 'README.md'), 'utf8').split(/\s+/).filter(Boolean)
const manifest: unknown = JSON.parse(
  readFileSync(join(PLUGIN, '.claude-plugin/plugin.json'), 'utf8')
)
const has = (key: string): boolean =>
  typeof manifest === 'object' &&
  manifest !== null &&
  key in manifest &&
  typeof (manifest as Record<string, unknown>)[key] === 'string'

const listing = [
  ...(readmeWords.length < 40 ? ['plugins/randsum/README.md: fewer than 40 words'] : []),
  ...(['license', 'version'] as const)
    .filter(key => !has(key))
    .map(key => `plugins/randsum/.claude-plugin/plugin.json: no \`${key}\``)
]

const total =
  textBytes > MAX_TEXT_BYTES
    ? [`plugins/randsum: ${textBytes} bytes of non-image files, over the directory's 500 KiB`]
    : []

const all = [...findings, ...total, ...listing]
if (all.length > 0) {
  console.error('Plugin scan guard: the directory would warn on these.')
  for (const finding of all) console.error(`  ${finding}`)
  process.exit(1)
}
console.log('Plugin scan guard passed: no directory scan patterns in plugins/randsum.')
