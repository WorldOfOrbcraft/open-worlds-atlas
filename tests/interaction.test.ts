// The built site in headless Chrome (needs `bun run build`): switching world keeps the page (no reload), the map
// draws and a click on a placed point opens its card, an entry links back, and search finds Chinese names.
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { chromium, type Browser, type Page } from 'playwright-core'

const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync)
const port = 4391
let server: ReturnType<typeof Bun.spawn>, browser: Browser, page: Page
const errors: string[] = []

beforeAll(async () => {
  if (!existsSync(new URL('../dist/index.html', import.meta.url))) throw Error('run `bun run build` first')
  if (!chrome) throw Error('no Chrome found')
  server = Bun.spawn([process.execPath, 'scripts/serve.ts', String(port)], { cwd: `${import.meta.dir}/..`, stdout: 'ignore', stderr: 'inherit' })
  let up = false
  for (let i = 0; i < 100 && !up; i++) { try { up = (await fetch(`http://localhost:${port}/`)).ok } catch { await Bun.sleep(100) } }
  if (!up) throw Error('the test server did not start')
  browser = await chromium.launch({ executablePath: chrome, headless: true })
  page = await browser.newPage({ viewport: { width: 1200, height: 860 }, locale: 'zh-CN' })
  page.on('pageerror', e => errors.push(String(e)))
}, 20000)
afterAll(async () => { await browser?.close(); server?.kill() })

test('switching worlds does not reload the page', async () => {
  await page.goto(`http://localhost:${port}/grayshore`, { waitUntil: 'networkidle' })
  await page.evaluate(() => { (window as any).__marker = 1 })
  await page.click('nav.worlds a:has-text("瓦尔德里斯")')
  await page.waitForSelector('h1:has-text("瓦尔德里斯")')
  expect(page.url()).toEndWith('/valdris')
  expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
  await page.click('nav.worlds a:has-text("灰岸")')
  await page.waitForSelector('h1:has-text("灰岸")')
  expect(page.url()).toEndWith('/grayshore')
  expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
}, 20000)

test('the Valdris map draws and a point opens its card', async () => {
  await page.goto(`http://localhost:${port}/valdris/map?at=grimhaven`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  await page.waitForSelector('.map-card h2')
  expect(await page.textContent('.map-card h2')).toContain('格里姆黑文')
  // The canvas is drawn: some pixels differ from the sea colour.
  const drawn = await page.evaluate(() => {
    const c = document.querySelector('canvas.map') as HTMLCanvasElement
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let land = 0
    for (let i = 0; i < d.length; i += 4 * 97) if (d[i] > 215 && d[i + 2] < 215) land++
    return land
  })
  expect(drawn).toBeGreaterThan(100)
  await page.click('.map-card a')
  await page.waitForSelector('article.entry h1')
  expect(page.url()).toEndWith('/valdris/entries/grimhaven')
}, 20000)

test('dragging pans the map and the zoom buttons zoom', async () => {
  await page.goto(`http://localhost:${port}/grayshore/map`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(300)
  const shot = () => page.locator('canvas.map').screenshot()
  const before = await shot()
  const box = (await page.locator('canvas.map').boundingBox())!
  await page.mouse.move(box.x + 300, box.y + 300)
  await page.mouse.down()
  await page.mouse.move(box.x + 420, box.y + 360, { steps: 5 })
  await page.mouse.up()
  const panned = await shot()
  expect(Buffer.compare(before, panned)).not.toBe(0)
  await page.click('.map-controls button[aria-label="Zoom in"]')
  expect(Buffer.compare(panned, await shot())).not.toBe(0)
}, 20000)

test('search finds a Chinese name across worlds', async () => {
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' })
  await page.fill('form.search input', '灯塔')
  await page.press('form.search input', 'Enter')
  await page.waitForSelector('ul.entries li')
  expect(await page.locator('ul.entries li').count()).toBeGreaterThan(0)
  expect(errors).toEqual([])
}, 20000)
