import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Per-program title AND performer-name font / size / offset controls:
// live preview, stage output, text editing, reset, and persistence.
const project = path.resolve(import.meta.dirname, '..')
const userData = path.join(project, '.test-user-data', 'title-controls-e2e')
fs.rmSync(userData, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
const statePath = path.join(userData, 'gala-state.json')
const env = { ...process.env, YUANQI_USER_DATA_DIR: userData, YUANQI_FORCE_SINGLE_SCREEN: '1' }
delete env.ELECTRON_RUN_AS_NODE

async function setRange(locator, value) {
  await locator.evaluate((el, next) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(el, String(next))
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
}

async function launch() {
  const app = await electron.launch({ args: ['.', '--no-sandbox', '--disable-gpu'], cwd: project, env, timeout: 60000 })
  const page = await app.firstWindow({ timeout: 30000 })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.waitForSelector('.workbench', { timeout: 30000 })
  await page.waitForTimeout(250)
  return { app, page, errors }
}

async function textState(page, selector) {
  return page.locator(selector).evaluate((el) => {
    const s = getComputedStyle(el)
    return {
      text: el.textContent,
      fontFamily: s.fontFamily,
      fontSize: parseFloat(s.fontSize),
      translate: s.translate,
      inlineFont: el.style.fontFamily,
      inlineTranslate: el.style.translate,
    }
  })
}

async function waitForState(predicate, label) {
  for (let i = 0; i < 120; i += 1) {
    try {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'))
      if (predicate(state)) return state
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for saved text style: ${label}`)
}

let session = await launch()
let baseTitle
let basePerformer
try {
  const { page } = session
  const titlePanel = page.locator('.title-style-panel:not(.performer-style-panel)')
  const namePanel = page.locator('.performer-style-panel')
  const title = '.preview-shell .tea-title'
  const performer = '.preview-shell .tea-performer'
  assert.equal((await textState(page, title)).text, 'Fw论六科')
  baseTitle = await textState(page, title)
  basePerformer = await textState(page, performer)
  assert.match(baseTitle.fontFamily, /KaiTi|STKaiti|Kaiti/i)
  assert.match(basePerformer.fontFamily, /STZhongsong|Songti|Source Han Serif|Noto Serif|SimSun/i)
  assert.equal(await titlePanel.locator('.title-font-button.is-active').innerText(), '默认')
  assert.equal(await namePanel.locator('.title-font-button.is-active').innerText(), '默认')
  assert.equal(await titlePanel.locator('.title-style-reset').isDisabled(), true)
  assert.equal(await namePanel.locator('.title-style-reset').isDisabled(), true)

  // Title typography.
  await titlePanel.locator('.title-font-button').filter({ hasText: '黑体' }).click()
  await setRange(titlePanel.locator('.title-range[aria-label="标题字号"]'), 120)
  await setRange(titlePanel.locator('.title-range[aria-label="标题水平位置"]'), 120)
  await setRange(titlePanel.locator('.title-range[aria-label="标题垂直位置"]'), -80)
  await page.waitForTimeout(220)
  const changed = await textState(page, title)
  assert.match(changed.fontFamily, /Microsoft YaHei|Noto Sans SC|PingFang/i)
  assert.equal(changed.fontSize, Math.round(baseTitle.fontSize * 1.2))
  assert.match(changed.translate, /120px.*-80px|120px, -80px|matrix/i)
  assert.equal(await titlePanel.locator('.title-font-button.is-active').innerText(), '黑体')
  assert.equal(await titlePanel.locator('.title-slider-field output').nth(0).innerText(), '120%')
  assert.equal(await titlePanel.locator('.title-slider-field output').nth(1).innerText(), '+120px')
  assert.equal(await titlePanel.locator('.title-slider-field output').nth(2).innerText(), '-80px')
  assert.equal(await titlePanel.locator('.title-style-reset').isDisabled(), false)

  // Performer names: independent font/size/offset, leaving the title untouched.
  await namePanel.locator('.title-font-button').filter({ hasText: '楷体' }).click()
  await setRange(namePanel.locator('.title-range[aria-label="名字字号"]'), 110)
  await setRange(namePanel.locator('.title-range[aria-label="名字水平位置"]'), -60)
  await setRange(namePanel.locator('.title-range[aria-label="名字垂直位置"]'), 45)
  await page.waitForTimeout(220)
  const changedPerformer = await textState(page, performer)
  assert.match(changedPerformer.fontFamily, /KaiTi|STKaiti|Kaiti/i)
  assert.equal(changedPerformer.fontSize, Math.round(basePerformer.fontSize * 1.1))
  assert.match(changedPerformer.translate, /-60px.*45px|-60px, 45px|matrix/i)
  assert.equal(await namePanel.locator('.title-font-button.is-active').innerText(), '楷体')
  assert.equal(await namePanel.locator('.title-slider-field output').nth(0).innerText(), '110%')
  assert.equal(await namePanel.locator('.title-slider-field output').nth(1).innerText(), '-60px')
  assert.equal(await namePanel.locator('.title-slider-field output').nth(2).innerText(), '+45px')
  assert.equal((await textState(page, title)).fontSize, changed.fontSize, 'performer controls must not change title size')

  // Another programme keeps its own defaults; its text and title style are independent.
  await page.locator('#cue-p02').click()
  await page.waitForSelector('.preview-shell .story-title--oldboy')
  assert.equal(await titlePanel.locator('.title-font-button.is-active').innerText(), '默认')
  assert.equal(await namePanel.locator('.title-font-button.is-active').innerText(), '默认')
  const p02 = await textState(page, '.preview-shell .story-title')
  const p02Name = await textState(page, '.preview-shell .story-performer')
  assert.match(p02.translate, /^(none|0px)( 0px)?$/)
  await page.getByPlaceholder('例如：表演：声乐组').fill('测试演员甲、测试演员乙')
  await page.waitForFunction(() => document.querySelector('.preview-shell .story-performer')?.textContent === '测试演员甲、测试演员乙')
  await titlePanel.locator('.title-font-button').filter({ hasText: '黑体' }).click()
  await setRange(titlePanel.locator('.title-range[aria-label="标题字号"]'), 110)
  await page.waitForTimeout(250)
  const p02Changed = await textState(page, '.preview-shell .story-title')
  const p02NameAfter = await textState(page, '.preview-shell .story-performer')
  assert.match(p02Changed.fontFamily, /Microsoft YaHei|Noto Sans SC|PingFang/i)
  assert.equal(p02Changed.fontSize, Math.round(p02.fontSize * 1.1))
  assert.equal(p02NameAfter.text, '测试演员甲、测试演员乙')
  assert.equal(p02NameAfter.fontSize, p02Name.fontSize, 'editing the performer text keeps its style')

  const saved = await waitForState(
    (s) => {
      const p4 = s.programs.find((p) => p.id === 'p04')
      const p2 = s.programs.find((p) => p.id === 'p02')
      return (
        p4?.titleFont === 'sans' && p4?.titleScale === 120 && p4?.titleOffsetX === 120 && p4?.titleOffsetY === -80 &&
        p4?.performerFont === 'kai' && p4?.performerScale === 110 && p4?.performerOffsetX === -60 && p4?.performerOffsetY === 45 &&
        p2?.titleFont === 'sans' && p2?.titleScale === 110 && p2?.performer === '测试演员甲、测试演员乙' && p2?.performerFont === 'auto'
      )
    },
    'p04 and p02 custom title + performer style',
  )
  assert.equal(saved.programs.find((p) => p.id === 'p14').titleFont, 'auto')
  assert.equal(saved.programs.find((p) => p.id === 'p14').performerFont, 'auto')
  console.log('  ✓ 标题与名字两套样式分别生效并写入存档；p04 可分别改字体/字号/X/Y，p02 可改表演者文字且各节目独立')

  // Stage output receives both custom typographies.
  await page.locator('#cue-p04').click()
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.querySelector('.live-readout-pill__item')?.textContent?.includes('04'))
  await page.locator('.open-stage-button').click()
  await page.waitForSelector('.stage-overlay')
  await page.waitForSelector('.stage-overlay .tea-title')
  const stageTitle = await textState(page, '.stage-overlay .tea-title')
  const stagePerformer = await textState(page, '.stage-overlay .tea-performer')
  assert.match(stageTitle.fontFamily, /Microsoft YaHei|Noto Sans SC|PingFang/i)
  assert.equal(stageTitle.fontSize, Math.round(baseTitle.fontSize * 1.2))
  assert.match(stageTitle.translate, /120px.*-80px|120px, -80px|matrix/i)
  assert.match(stagePerformer.fontFamily, /KaiTi|STKaiti|Kaiti/i)
  assert.equal(stagePerformer.fontSize, Math.round(basePerformer.fontSize * 1.1))
  assert.match(stagePerformer.translate, /-60px.*45px|-60px, 45px|matrix/i)
  console.log('  ✓ 单屏上屏的观众画面同时应用标题与名字的自定义字体、字号、位置')
} finally {
  await session.app.close().catch(() => {})
}

// Reopen the same profile: styling restores from the autosaved state.
session = await launch()
try {
  const { page, errors } = session
  const titlePanel = page.locator('.title-style-panel:not(.performer-style-panel)')
  const namePanel = page.locator('.performer-style-panel')
  await page.waitForSelector('.preview-shell .tea-title')
  const restored = await textState(page, '.preview-shell .tea-title')
  const restoredPerformer = await textState(page, '.preview-shell .tea-performer')
  assert.match(restored.fontFamily, /Microsoft YaHei|Noto Sans SC|PingFang/i)
  assert.equal(await titlePanel.locator('.title-font-button.is-active').innerText(), '黑体')
  assert.equal(await titlePanel.locator('.title-slider-field output').nth(0).innerText(), '120%')
  assert.equal(await titlePanel.locator('.title-slider-field output').nth(1).innerText(), '+120px')
  assert.equal(await titlePanel.locator('.title-slider-field output').nth(2).innerText(), '-80px')
  assert.equal(restored.fontSize, Math.round((restored.fontSize / 1.2) * 1.2))
  assert.match(restored.translate, /120px.*-80px|120px, -80px|matrix/i)
  assert.match(restoredPerformer.fontFamily, /KaiTi|STKaiti|Kaiti/i)
  assert.equal(await namePanel.locator('.title-font-button.is-active').innerText(), '楷体')
  assert.equal(await namePanel.locator('.title-slider-field output').nth(0).innerText(), '110%')
  assert.equal(await namePanel.locator('.title-slider-field output').nth(1).innerText(), '-60px')
  assert.equal(await namePanel.locator('.title-slider-field output').nth(2).innerText(), '+45px')
  assert.equal(restoredPerformer.fontSize, Math.round((restoredPerformer.fontSize / 1.1) * 1.1))
  assert.match(restoredPerformer.translate, /-60px.*45px|-60px, 45px|matrix/i)
  console.log('  ✓ 重启后标题与名字的自定义样式、滑块文案与预览全部恢复')

  await titlePanel.locator('.title-style-reset').click()
  await namePanel.locator('.title-style-reset').click()
  await page.waitForTimeout(300)
  const afterReset = await textState(page, '.preview-shell .tea-title')
  const afterResetPerformer = await textState(page, '.preview-shell .tea-performer')
  assert.equal(afterReset.fontFamily, baseTitle.fontFamily)
  assert.equal(afterReset.fontSize, baseTitle.fontSize)
  assert.equal(await titlePanel.locator('.title-font-button.is-active').innerText(), '默认')
  assert.equal(await namePanel.locator('.title-font-button.is-active').innerText(), '默认')
  assert.equal(await namePanel.locator('.title-slider-field output').nth(0).innerText(), '100%')
  assert.equal(await titlePanel.locator('.title-slider-field output').nth(0).innerText(), '100%')
  assert.equal(afterResetPerformer.fontFamily, basePerformer.fontFamily)
  assert.equal(afterResetPerformer.fontSize, basePerformer.fontSize)
  await waitForState(
    (s) => {
      const p = s.programs.find((x) => x.id === 'p04')
      return (
        p.titleFont === 'auto' && p.titleScale === 100 && p.titleOffsetX === 0 && p.titleOffsetY === 0 &&
        p.performerFont === 'auto' && p.performerScale === 100 && p.performerOffsetX === 0 && p.performerOffsetY === 0
      )
    },
    'reset both default styles',
  )
  assert.deepEqual(errors, [])
  console.log('  ✓ 两套“恢复默认”分别把字体、字号、水平/垂直位置还原并自动保存')
  console.log('Title + performer name controls E2E passed.')
} finally {
  await session.app.close().catch(() => {})
}
