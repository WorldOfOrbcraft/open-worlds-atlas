// The built site in headless Chrome (needs `bun run build`): switching world keeps the page (no reload), the map
// draws and a click on a placed point opens its card, an entry links back, and search finds Chinese names.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { serveVercel, settledScreenshot, type ServedSite } from '@dajiaohuang/orbcraft/site'
import { chromium, type Browser, type Page } from 'playwright-core'

const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync)
let server: ServedSite, browser: Browser, page: Page, origin = ''
const errors: string[] = []

beforeAll(async () => {
  if (!existsSync(new URL('../dist/index.html', import.meta.url))) throw Error('run `bun run build` first')
  if (!chrome) throw Error('no Chrome found')
  // The build as Vercel serves it, by the committed vercel.json (Orbcraft serveVercel, a free port).
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  server = await serveVercel({ dir: `${import.meta.dir}/../dist`, config: vercel })
  origin = server.origin
  browser = await chromium.launch({ executablePath: chrome, headless: true })
  page = await browser.newPage({ viewport: { width: 1200, height: 860 }, locale: 'zh-CN' })
  page.on('pageerror', e => errors.push(String(e)))
}, 20000)
afterAll(async () => { await browser?.close(); await server?.close() })

test('switching worlds does not reload the page', async () => {
  await page.goto(`${origin}/grayshore`, { waitUntil: 'networkidle' })
  await page.evaluate(() => { (window as any).__marker = 1 })
  await page.click('.oc-shell-nav a:has-text("瓦尔德里斯")')
  await page.waitForSelector('h1:has-text("瓦尔德里斯")')
  expect(page.url()).toEndWith('/valdris')
  expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
  await page.click('.oc-shell-nav a:has-text("灰岸")')
  await page.waitForSelector('h1:has-text("灰岸")')
  expect(page.url()).toEndWith('/grayshore')
  expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
}, 20000)

test('the Valdris map draws and a point opens its card', async () => {
  await page.goto(`${origin}/valdris/map?at=grimhaven`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  await page.waitForSelector('.map-card .oc-map-card-title')
  expect(await page.textContent('.map-card .oc-map-card-title')).toContain('格里姆黑文')
  // The canvas is drawn: some pixels differ from the sea colour.
  const drawn = await page.evaluate(() => {
    const c = document.querySelector('canvas.map') as HTMLCanvasElement
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let land = 0
    for (let i = 0; i < d.length; i += 4 * 97) if (d[i] > 215 && d[i + 2] < 215) land++
    return land
  })
  expect(drawn).toBeGreaterThan(100)
  await page.click('.map-card a:has-text("阅读条目")')
  await page.waitForSelector('article.entry h1')
  expect(page.url()).toEndWith('/valdris/entries/grimhaven')
}, 20000)

test('dragging pans the map and the zoom buttons zoom', async () => {
  await page.goto(`${origin}/grayshore/map`, { waitUntil: 'networkidle' })
  // A shot of the canvas once fonts and images are ready and two captures in a row are equal (in place of a fixed wait).
  const canvas = page.locator('canvas.map')
  const shot = async () => {
    const settled = await settledScreenshot({ evaluate: (fn: any, arg: any) => page.evaluate(fn, arg), screenshot: (options: any) => canvas.screenshot(options) } as unknown as Parameters<typeof settledScreenshot>[0], {}, { timeoutMs: 4000 })
    return settled?.bytes ?? await canvas.screenshot()
  }
  const before = await shot()
  const box = (await page.locator('canvas.map').boundingBox())!
  await page.mouse.move(box.x + 300, box.y + 300)
  await page.mouse.down()
  await page.mouse.move(box.x + 420, box.y + 360, { steps: 5 })
  await page.mouse.up()
  const panned = await shot()
  expect(Buffer.compare(before, panned)).not.toBe(0)
  await page.click('.map-controls button[aria-label="放大"]')
  expect(Buffer.compare(panned, await shot())).not.toBe(0)
}, 20000)

test('a tap picks what is under it, and a drag does not', async () => {
  await page.goto(`${origin}/valdris/map`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(300)
  expect(await page.locator('.map-card').count()).toBe(0)
  const box = (await page.locator('canvas.map').boundingBox())!
  // A drag ends without a pick.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.75)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height * 0.75 + 20, { steps: 5 })
  await page.mouse.up()
  expect(await page.locator('.map-card').count()).toBe(0)
  // A tap on the land picks the region (or a place) there and opens its card.
  await page.mouse.click(box.x + box.width / 2 + 60, box.y + box.height * 0.75 + 20)
  await page.waitForSelector('.map-card .oc-map-card-title')
  expect((await page.textContent('.map-card .oc-map-card-title'))!.length).toBeGreaterThan(0)
}, 20000)

test('the Valdris map search opens a waterway and a route', async () => {
  await page.goto(`${origin}/valdris/map`, { waitUntil: 'networkidle' })
  const search = page.locator('.map-search input')
  await search.fill('金水河')
  await page.getByRole('button', { name: '金水河', exact: true }).click()
  expect(await page.textContent('.map-card .oc-map-card-title')).toBe('金水河')
  await search.fill('Great Circuit')
  await page.getByRole('button', { name: '大循环线', exact: true }).click()
  expect(await page.textContent('.map-card .oc-map-card-title')).toBe('大循环线')
})

test('search finds a Chinese name across worlds', async () => {
  await page.goto(`${origin}/`, { waitUntil: 'networkidle' })
  await page.fill('.oc-shell-search input', '灯塔')
  await page.press('.oc-shell-search input', 'Enter')
  await page.waitForSelector('ul.entries li')
  expect(await page.locator('ul.entries li').count()).toBeGreaterThan(0)
  expect(errors).toEqual([])
}, 20000)
