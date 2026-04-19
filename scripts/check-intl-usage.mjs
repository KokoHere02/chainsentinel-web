import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const ROOT = process.cwd()
const SRC_DIR = join(ROOT, 'src')
const ALLOWLIST = new Set([
  join('src', 'utils', 'formatters.ts'),
])
const TARGET_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.vue'])
const BLOCKED_PATTERN = /new\s+Intl\.(DateTimeFormat|NumberFormat)\s*\(/g

function hasTargetExtension(pathname) {
  return Array.from(TARGET_EXTENSIONS).some((ext) => pathname.endsWith(ext))
}

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist') continue
    const full = join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      walk(full, files)
    } else if (hasTargetExtension(full)) {
      files.push(full)
    }
  }
  return files
}

function toProjectPath(absPath) {
  return relative(ROOT, absPath).split(sep).join('/')
}

const offenders = []
for (const absPath of walk(SRC_DIR)) {
  const projectPath = toProjectPath(absPath)
  if (ALLOWLIST.has(projectPath.replace(/\//g, sep))) continue
  if (ALLOWLIST.has(projectPath)) continue
  const source = readFileSync(absPath, 'utf8')
  if (BLOCKED_PATTERN.test(source)) {
    offenders.push(projectPath)
  }
  BLOCKED_PATTERN.lastIndex = 0
}

if (offenders.length > 0) {
  console.error('Found disallowed Intl formatter usage outside src/utils/formatters.ts:')
  for (const file of offenders) {
    console.error(`- ${file}`)
  }
  console.error('Please use helpers from src/utils/formatters.ts instead.')
  process.exit(1)
}

console.log('Intl usage check passed.')
