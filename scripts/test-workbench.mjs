import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Regression pass for the original workbench flow on the Windows desktop build.
const project = path.resolve(import.meta.dirname, '..')
const userData = path.join(project, '.test-user-data', 'workbench-regression')
fs.rmSync(userData, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
// Tests the original single-screen fullscreen simulation path. Real external
// display output is covered by test-dual-screen.mjs.
const env = {
  ...process.env,
  YUANQI_USER_DATA_DIR: userData,
  YUANQI_FORCE_SINGLE_SCREEN: '1',
}
delete env.ELECTRON_RUN_AS_NODE

const app = await electron.launch({
  args: ['.', '--no-sandbox', '--disable-gpu'],
  cwd: project,
  env,
  timeout: 60000,
})
let page
try {
  page = await app.firstWindow({ timeout: 30000 })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.waitForSelector('.workbench', { timeout: 30000 })
  await page.waitForTimeout(300)

  assert.equal(await page.locator('.cue-row').count(), 22)
  assert.equal(await page.locator('.cue-row .live-tag').count(), 0)
  assert.equal(await page.locator('#cue-main .live-tag').count(), 1)
  assert.equal(await page.locator('.preview-caption .caption-title').innerText(), 'Fw论六科')
  console.log('  ✓ 初始结构：22 个节目，主视觉 LIVE，默认预览 04 相声《Fw论六科》')

  const themes = [
    ['p01', 'tpl-lantern'],
    ['p17', 'tpl-star'],
    ['p04', 'tpl-tea'],
    ['p06', 'tpl-joy'],
  ]
  for (const [id, cls] of themes) {
    await page.locator(`#cue-${id}`).click()
    await page.waitForTimeout(80)
    assert.equal(await page.locator(`.preview-shell .${cls}`).count(), 1, `${cls} should render for ${id}`)
  }
  // No default programme uses paper now; pick it through the theme card.
  await page.locator('#cue-p05').click()
  await page.locator('.inspector .theme-card').filter({ hasText: '剪纸迎春' }).click()
  await page.waitForTimeout(80)
  assert.equal(await page.locator('.preview-shell .tpl-paper').count(), 1)
  console.log('  ✓ 五套节目模板切换与实时预览仍正常')

  await page.locator('#cue-main').click()
  await page.getByPlaceholder('例如：2027 元旦晚会').fill('2027 新春联欢')
  assert.equal(await page.locator('.preview-shell .main-title').innerText(), '2027 新春联欢')
  assert.equal(await page.locator('.titlebar-event__name').innerText(), '2027 新春联欢')
  await page.locator('#cue-p01').click()
  await page.getByPlaceholder('输入节目名称').fill('灯火里的中国')
  assert.equal(await page.locator('.preview-shell .lantern-title').innerText(), '灯火里的中国')
  assert.equal(await page.locator('.preview-caption .caption-title').innerText(), '灯火里的中国')
  await page.locator('.inspector .segmented--category .segment-button').filter({ hasText: '小品' }).click()
  assert.equal(await page.locator('.ui-category').innerText(), '小品')
  console.log('  ✓ 修改晚会名、节目名、品类后预览与标题栏即时刷新')

  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  await page.keyboard.press('Enter')
  await page.waitForTimeout(250)
  assert.match(await page.locator('.live-readout-pill__item').innerText(), /01/)
  await page.locator('.open-stage-button').click()
  await page.waitForSelector('.stage-overlay')
  await page.waitForTimeout(500)
  await page.keyboard.press('Space')
  await page.waitForTimeout(200)
  assert.equal(await page.locator('.live-readout-pill.is-paused').count(), 1)
  await page.keyboard.press('Space')
  await page.waitForTimeout(100)
  await page.keyboard.press('b')
  await page.waitForTimeout(200)
  assert.equal(await page.locator('.stage-overlay .scene-blackout').count(), 1)
  await page.keyboard.press('b')
  await page.waitForTimeout(100)
  await page.keyboard.press('F10')
  await page.waitForSelector('.stage-overlay', { state: 'detached', timeout: 5000 })
  await page.waitForTimeout(250)
  console.log('  ✓ Enter 上屏、观众屏全屏模拟、Space 暂停、B 黑屏、F10 退出仍正常')

  await page.locator('.topbar-help').click()
  await page.waitForSelector('.help-modal')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.help-modal', { state: 'detached' })
  console.log('  ✓ 帮助弹窗可开可关')

  await page.locator('#cue-p02').click()
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.locator('.preview-caption .caption-title').innerText(), '我害怕')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(250)
  assert.match(await page.locator('.live-readout-pill__item').innerText(), /03/)
  console.log('  ✓ 方向键只切换预览，Enter 才上屏')

  assert.deepEqual(errors, [])
  console.log('Workbench regression passed.')
} finally {
  await app.close().catch(() => {})
}
