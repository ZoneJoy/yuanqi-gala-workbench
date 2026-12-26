import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Regression for p13's long English title and the enlarged performer names.
const project = path.resolve(import.meta.dirname, '..')
const userData = path.join(project, '.test-user-data', 'typography-e2e')
fs.rmSync(userData, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
const env = { ...process.env, YUANQI_USER_DATA_DIR: userData, YUANQI_FORCE_SINGLE_SCREEN: '1' }
delete env.ELECTRON_RUN_AS_NODE
const app = await electron.launch({ args: ['.', '--no-sandbox', '--disable-gpu'], cwd: project, env, timeout: 60000 })
try {
  const page = await app.firstWindow({ timeout: 30000 })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.waitForSelector('.workbench', { timeout: 30000 })

  await page.locator('#cue-p13').click()
  await page.waitForSelector('.preview-shell .tpl-star .star-title', { timeout: 8000 })
  await page.waitForTimeout(250)
  const title = await page.evaluate(() => {
    const el = document.querySelector('.preview-shell .star-title')
    const canvas = document.querySelector('.preview-shell .scene-canvas')
    const range = document.createRange()
    range.selectNodeContents(el)
    const scale = canvas.getBoundingClientRect().width / 4096
    const text = range.getBoundingClientRect()
    const c = canvas.getBoundingClientRect()
    return {
      text: el.textContent,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      textWidth: text.width / scale,
      leftMargin: (text.left - c.left) / scale,
      rightMargin: (c.right - text.right) / scale,
      width: getComputedStyle(el).width,
      whiteSpace: getComputedStyle(el).whiteSpace,
    }
  })
  assert.equal(title.text, "We don't talk anymore")
  assert.equal(title.scrollWidth, title.clientWidth, 'title gradient box must grow with the full rendered text')
  assert.ok(parseFloat(title.width) >= 3370, `title box uses its full rendered width (${title.width})`)
  assert.equal(title.whiteSpace, 'nowrap')
  assert.ok(title.textWidth >= 3370, `actual full title width should be measured (${title.textWidth})`)
  assert.ok(title.leftMargin >= 300 && title.rightMargin >= 300, `p13 title must stay inside the canvas: ${JSON.stringify(title)}`)
  console.log(`  ✓ p13《We don't talk anymore》完整显示：文本 ${Math.round(title.textWidth)}px，左右留白 ${Math.round(title.leftMargin)}/${Math.round(title.rightMargin)}px（设计像素）`)

  const minimums = []
  for (let i = 1; i <= 22; i += 1) {
    const id = `p${String(i).padStart(2, '0')}`
    await page.locator(`#cue-${id}`).click()
    await page.waitForTimeout(110)
    const info = await page.evaluate(() => {
      const perf = document.querySelector('.preview-shell .tpl p[class*="performer"]')
      const canvas = document.querySelector('.preview-shell .scene-canvas')
      if (!(perf instanceof HTMLElement) || !canvas) return null
      const scale = canvas.getBoundingClientRect().width / 4096
      const range = document.createRange()
      range.selectNodeContents(perf)
      const rect = range.getBoundingClientRect()
      const c = canvas.getBoundingClientRect()
      return {
        text: perf.textContent,
        className: perf.className,
        fontSize: parseFloat(getComputedStyle(perf).fontSize),
        leftMargin: (rect.left - c.left) / scale,
        rightMargin: (c.right - rect.right) / scale,
        bottomMargin: (c.bottom - rect.bottom) / scale,
        overflows: perf.scrollWidth > perf.clientWidth + 1,
      }
    })
    assert.ok(info, `${id} has a performer line`)
    assert.ok(info.fontSize >= 92, `${id} performer font should be enlarged, got ${info.fontSize}px for ${info.className}`)
    assert.ok(!info.overflows, `${id} performer must not overflow its container`)
    assert.ok(info.leftMargin >= 150 && info.rightMargin >= 150, `${id} performer stays within side margins: ${JSON.stringify(info)}`)
    assert.ok(info.bottomMargin >= 150, `${id} performer stays above the footer: ${JSON.stringify(info)}`)
    minimums.push(info.fontSize)
  }
  assert.equal(minimums.length, 22)
  console.log(`  ✓ 22 个节目表演者字号全部加大：${Math.min(...minimums)}–${Math.max(...minimums)}px（原 62–80px），最长名单 p06 六人仍单行完整显示`)
  assert.deepEqual(errors, [])
  console.log('Typography E2E passed: p13 full title + 22 enlarged performer lines with no overflow.')
} finally {
  await app.close().catch(() => {})
}
