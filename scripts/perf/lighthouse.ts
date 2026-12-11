// Lighthouse, mobile preset (its default: emulated mid-range phone, simulated slow 4G), on the local production
// server (bun scripts/serve.ts), one page at a time. Writes perf/lighthouse.json with the numbers.
//
//   bun scripts/perf/lighthouse.ts [base-url]
import { writeFileSync } from 'node:fs'
import lighthouse from 'lighthouse'
import * as chromeLauncher from 'chrome-launcher'

const base = process.argv[2] ?? 'http://localhost:4317'
const pages = ['/', '/valdris', '/valdris/map', '/grayshore/map', '/valdris/entries/grimhaven', '/valdris/timeline']
const chrome = await chromeLauncher.launch({ chromePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', chromeFlags: ['--headless=new'] })
const results: Record<string, unknown>[] = []
try {
  for (const path of pages) {
    const r = await lighthouse(base + path, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance'] })
    const a = r!.lhr.audits
    const row = {
      page: path, score: r!.lhr.categories.performance.score,
      lcpMs: Math.round(a['largest-contentful-paint'].numericValue!), fcpMs: Math.round(a['first-contentful-paint'].numericValue!),
      tbtMs: Math.round(a['total-blocking-time'].numericValue!), cls: a['cumulative-layout-shift'].numericValue,
      bytes: a['total-byte-weight'].numericValue,
    }
    results.push(row)
    console.log(JSON.stringify(row))
  }
} finally { chrome.kill() }
writeFileSync(new URL('../../perf/lighthouse.json', import.meta.url), JSON.stringify({ date: new Date().toISOString(), preset: 'mobile (default)', results }, null, 1) + '\n')
