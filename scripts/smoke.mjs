import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4180 } })
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true })
  const errors = []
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
    const locations = new WeakSet()
    const lookup = proto.getUniformLocation
    proto.getUniformLocation = function (program, name) {
      const location = lookup.call(this, program, name)
      if (name === 'weatherTime' && location) locations.add(location)
      return location
    }
    const upload = proto.uniform1f
    window.weather = []
    proto.uniform1f = function (location, value) {
      if (locations.has(location)) window.weather.push([performance.now(), value])
      return upload.call(this, location, value)
    }
    proto.drawElements = function (...args) {
      window.draws++
      return draw.apply(this, args)
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#root.ready')
  await page.waitForFunction(() => window.draws > 0)

  await page.waitForTimeout(3000)

  const weather = () => page.evaluate(() => window.weather.at(-1))
  const start = await weather()
  await page.waitForTimeout(1000)
  const idle = await weather()
  assert.ok(idle[1] > start[1], 'weather should move with the camera stopped')
  const idleRate = (idle[1] - start[1]) / (idle[0] - start[0])
  const knob = page.locator('.knob')
  const { x, y, width, height } = await knob.boundingBox()
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(760, 210)
  await page.mouse.up()
  await page.waitForTimeout(1200)

  assert.deepEqual(await knob.boundingBox(), { x, y, width, height })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(500)
  await knob.press('Enter')
  await page.waitForSelector('#root.finished')
  const end = await weather()
  assert.ok((end[1] - idle[1]) / (end[0] - idle[0]) > idleRate, 'tour should speed up weather')
  await page.waitForTimeout(1100)
  assert.ok((await weather())[1] > end[1], 'weather should keep moving after tour')
  await page.locator('.reset').click()
  await knob.waitFor({ state: 'visible' })
  assert.deepEqual(errors, [])
  console.log(
    'Weather at rest and in motion, pointer return, portrait resize, keyboard tour and reset passed.',
  )
} finally {
  await browser?.close()
  server.httpServer.close()
}
