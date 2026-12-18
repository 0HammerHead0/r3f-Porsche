import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4180 } })
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true })
  const errors = []
  const cars = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path === '/models/gt3-rs.glb' || path === '/models/mustang.glb') cars.push(path)
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.text().includes('Text is not allowed in the R3F tree'))
      errors.push(message.text())
  })
  page.on('response', (response) => {
    if (!response.ok() && response.status() !== 304) errors.push(response.url())
  })
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    const draw = proto.drawElements
    window.draws = 0
    proto.drawElements = function (...args) {
      window.draws++
      return draw.apply(this, args)
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#root.ready')
  await page.waitForFunction(() => window.draws > 0)
  const draws = () => page.evaluate(() => window.draws)
  await page.waitForTimeout(3000)
  const before = await draws()
  await page.waitForTimeout(2000)
  assert.equal(await draws(), before, 'idle WebGL draws')
  const knob = page.locator('.knob')
  const { x, y, width, height } = await knob.boundingBox()
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(760, 210)
  await page.mouse.up()
  await page.waitForTimeout(1200)
  assert.ok((await draws()) > before)
  assert.deepEqual(await knob.boundingBox(), { x, y, width, height })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(500)
  await knob.press('Enter')
  await page.waitForSelector('#root.finished')
  await page.locator('.reset').click()
  await knob.waitFor({ state: 'visible' })
  const menu = page.getByRole('button', { name: 'Menu' })
  await menu.tap()
  const porsche = page.getByRole('button', { name: /Porsche 911/ })
  const mustang = page.getByRole('button', { name: /Ford Mustang/ })
  assert.equal(await porsche.getAttribute('aria-pressed'), 'true')
  assert.deepEqual(cars, ['/models/gt3-rs.glb'])
  await Promise.all([page.waitForResponse('**/mustang.glb'), mustang.tap()])
  await page.waitForSelector('#root.ready')
  await page.waitForSelector('.mustang-brand')
  assert.equal(await page.title(), '2005 Ford Mustang GT')
  await knob.press('Enter')
  await page.waitForSelector('#root.playing')
  await menu.tap()
  assert.equal(await mustang.getAttribute('aria-pressed'), 'true')
  await porsche.tap()
  await page.waitForSelector('#root.ready:not(.playing) .knob')
  assert.equal(await page.title(), '2023 Porsche 911 GT3 RS')
  assert.deepEqual(cars, ['/models/gt3-rs.glb', '/models/mustang.glb'])
  assert.deepEqual(errors, [])
  console.log('Idle, pointer return, portrait resize, keyboard tour, reset and on-demand car switching passed.')
} finally {
  await browser?.close()
  server.httpServer.close()
}
