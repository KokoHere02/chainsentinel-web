import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const ROOT = process.cwd()
const SRC_DIR = join(ROOT, 'src')
const TARGET_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.vue'])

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

function loadLocaleObject(pathname) {
  const source = readFileSync(pathname, 'utf8').replace(/^\uFEFF/, '')
  const transformed = source.replace(/^\s*export\s+default\s+/m, 'return ')
  return new Function(transformed)()
}

function flattenKeys(input, prefix = '', output = new Set()) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return output
  }

  for (const [key, value] of Object.entries(input)) {
    const next = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      flattenKeys(value, next, output)
    } else {
      output.add(next)
    }
  }

  return output
}

const zhPath = join(ROOT, 'src', 'i18n', 'locales', 'zh-CN.ts')
const enPath = join(ROOT, 'src', 'i18n', 'locales', 'en-US.ts')

const zhKeys = flattenKeys(loadLocaleObject(zhPath))
const enKeys = flattenKeys(loadLocaleObject(enPath))

const missingInEn = [...zhKeys].filter((key) => !enKeys.has(key)).sort()
const missingInZh = [...enKeys].filter((key) => !zhKeys.has(key)).sort()

const i18nKeyPattern = /(?:\bt|\$t)\s*\(\s*['"]([^'"]+)['"]/g
const dynamicTemplateKeyPattern = /(?:\bt|\$t)\s*\(\s*`/g
const dynamicConcatKeyPatternA = /(?:\bt|\$t)\s*\(\s*['"][^'"]*['"]\s*\+/g
const dynamicConcatKeyPatternB = /(?:\bt|\$t)\s*\(\s*[^,\)]*\+\s*['"][^'"]*['"]/g
const usedKeys = new Set()
const dynamicKeyOffenders = []

for (const absPath of walk(SRC_DIR)) {
  const source = readFileSync(absPath, 'utf8')
  const projectPath = toProjectPath(absPath)
  for (const match of source.matchAll(i18nKeyPattern)) {
    if (match[1]) usedKeys.add(match[1])
  }
  const lines = source.split(/\r?\n/)
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (
      dynamicTemplateKeyPattern.test(line) ||
      dynamicConcatKeyPatternA.test(line) ||
      dynamicConcatKeyPatternB.test(line)
    ) {
      dynamicKeyOffenders.push(`${projectPath}:${index + 1}:${line.trim()}`)
    }
    dynamicTemplateKeyPattern.lastIndex = 0
    dynamicConcatKeyPatternA.lastIndex = 0
    dynamicConcatKeyPatternB.lastIndex = 0
  }
}

const missingInLocales = [...usedKeys]
  .filter((key) => !zhKeys.has(key) || !enKeys.has(key))
  .sort()

let hasError = false

if (missingInEn.length > 0) {
  hasError = true
  console.error('Missing i18n keys in en-US.ts:')
  for (const key of missingInEn) console.error(`- ${key}`)
}

if (missingInZh.length > 0) {
  hasError = true
  console.error('Missing i18n keys in zh-CN.ts:')
  for (const key of missingInZh) console.error(`- ${key}`)
}

if (missingInLocales.length > 0) {
  hasError = true
  console.error('Referenced i18n keys missing from locales:')
  for (const key of missingInLocales) console.error(`- ${key}`)
}

if (dynamicKeyOffenders.length > 0) {
  hasError = true
  console.error('Disallowed dynamic i18n key usage (template string / string concat):')
  for (const item of dynamicKeyOffenders) console.error(`- ${item}`)
}

if (hasError) {
  process.exit(1)
}

console.log(`i18n key check passed. Checked ${usedKeys.size} referenced keys.`)
