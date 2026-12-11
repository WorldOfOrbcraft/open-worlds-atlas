// Screenshots of the main pages in headless Chrome, for checking a build by eye: .tmp/shots/<name>.png.
//
//   bun scripts/perf/shots.ts [base-url]
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:4317'
const out = new URL('../../.tmp/shots/', import.meta.url)
mkdirSync(out, { recursive: true })
const pages: [string, string, number?][] = [
  ['home', '/'], ['valdris', '/valdris'], ['valdris-map', '/valdris/map', 1500], ['grayshore-map', '/grayshore/map', 1500],
  ['entry', '/valdris/entries/grimhaven'], ['grayshore', '/grayshore'], ['timeline', '/valdris/timeline'], ['search', '/search?q=%E7%81%AF%E5%A1%94'],
]
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true })
const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: 'zh-CN' })
const page = await context.newPage()
const errors: string[] = []
page.on('pageerror', e => errors.push(String(e)))
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()) })
for (const [name, path, wait] of pages) {
  await page.goto(base + path, { waitUntil: 'networkidle' })
  await page.waitForTimeout(wait ?? 300)
  await page.screenshot({ path: new URL(`${name}.png`, out).pathname.replace(/^\/([A-Z]:)/, '$1'), fullPage: false })
}
await browser.close()
console.log(errors.length ? errors.join('\n') : 'no console errors')
