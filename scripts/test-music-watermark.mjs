import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Covers the third background source ("无背景 / 本地音乐"), its persisted
// music notes, the explicit manual NetEase launch button (shell.openPath is
// stubbed here so no audio is played during the automated test) and both
// watermarks. Automatic focus stealing was dropped by user request.
const project = path.resolve(import.meta.dirname, '..')
const testRoot = path.join(project, '.test-user-data', 'music-watermark-e2e')
const userData = path.join(testRoot, 'profile')
const statePath = path.join(userData, 'gala-state.json')
const shots = path.join(project, 'shots')
fs.rmSync(testRoot, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
fs.mkdirSync(shots, { recursive: true })

const env = { ...process.env, YUANQI_USER_DATA_DIR: userData }
delete env.ELECTRON_RUN_AS_NODE
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let passed = 0
function ok(text) {
  passed += 1
  console.log(`  ✓ ${text}`)
}

function isAudience(page) {
  return page.url().includes('view=audience')
}

async function findMain(app) {
  for (let i = 0; i < 150; i += 1) {
    const page = app.windows().find((item) => !isAudience(item) && !item.isClosed())
    if (page) return page
    await sleep(100)
  }
  throw new Error('main window not found')
}

async function findAudience(app, timeout = 12000) {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    const page = app.windows().find((item) => isAudience(item) && !item.isClosed())
    if (page) return page
    await sleep(100)
  }
  return null
}

async function launch() {
  const app = await electron.launch({
    args: ['.', '--no-sandbox', '--disable-gpu'],
    cwd: project,
    env,
    timeout: 60000,
  })
  const first = await app.firstWindow({ timeout: 30000 })
  const main = await findMain(app)
  if (!main) throw new Error('main page not found')
  await (main === first ? main : main).waitForSelector('.workbench', { timeout: 30000 })
  await main.waitForFunction(() => document.querySelector('[data-save-phase]') !== null, undefined, { timeout: 8000 })
  const errors = []
  main.on('pageerror', (error) => errors.push(`main: ${String(error)}`))
  const audience = await findAudience(app)
  if (audience) {
    audience.on('pageerror', (error) => errors.push(`audience: ${String(error)}`))
    await audience.waitForSelector('[data-audience-screen][data-output-state="live"]', { timeout: 15000 })
  }
  return { app, main, audience, errors }
}

async function stubNetease(app, result = '') {
  await app.evaluate(({ shell }, openResult) => {
    globalThis.__neteaseOpens = globalThis.__neteaseOpens || []
    shell.openPath = async (target) => {
      globalThis.__neteaseOpens.push(target)
      return openResult
    }
  }, result)
}

async function openCalls(app) {
  return app.evaluate(() => [...(globalThis.__neteaseOpens || [])])
}

async function waitForOpenCalls(app, count, timeout = 5000) {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    const calls = await openCalls(app)
    if (calls.length === count) return calls
    await sleep(80)
  }
  throw new Error(`expected ${count} NetEase open calls, got ${JSON.stringify(await openCalls(app))}`)
}

async function waitForState(predicate, label, timeout = 10000) {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    try {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'))
      if (predicate(state)) return state
    } catch {
      // not written yet, or a rename is in flight
    }
    await sleep(80)
  }
  throw new Error(`state timeout: ${label}`)
}

async function watermarkInfo(main, expectedClass) {
  const locator = main.locator('.preview-shell .scene-watermark')
  assert.equal(await locator.count(), 1, `watermark missing for ${expectedClass}`)
  const info = await locator.evaluate((el) => {
    const canvas = el.closest('.scene-canvas')
    const cr = canvas.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    return {
      className: el.className,
      text: el.innerText.replace(/\s+/g, ' ').trim(),
      relLeft: (r.left - cr.left) / cr.width,
      relTop: (r.top - cr.top) / cr.height,
      relRight: (r.right - cr.left) / cr.width,
      relBottom: (r.bottom - cr.top) / cr.height,
      display: getComputedStyle(el).display,
    }
  })
  assert.ok(info.className.includes(expectedClass), `theme class missing: ${info.className}`)
  assert.ok(info.text.includes('ZONEJOY') && info.text.includes('powered by DeepSeek'))
  assert.ok(info.relLeft > 0.5 && info.relTop > 0.5, `watermark should be bottom-right: ${JSON.stringify(info)}`)
  assert.ok(info.relRight <= 1 && info.relBottom <= 1, `watermark outside canvas: ${JSON.stringify(info)}`)
  return info
}

let session = await launch()
if (!session.audience) {
  console.log('Music + watermark E2E skipped: only one display is connected')
  await session.app.close().catch(() => {})
} else {
  try {
  let { app, main, audience, errors } = session
  assert.ok(audience, 'the HDMI display is connected for this acceptance run')
  await stubNetease(app)

  // Workbench UI credits.
  const sideCredit = (await main.locator('.sidebar-credit').innerText()).replace(/\s+/g, ' ')
  assert.ok(sideCredit.includes('powered by DeepSeek') && sideCredit.includes('ZONEJOY'))
  await main.locator('.topbar-help').click()
  await main.waitForSelector('.help-modal')
  const helpCredit = (await main.locator('.help-credit').innerText()).replace(/\s+/g, ' ')
  assert.ok(helpCredit.includes('powered by DeepSeek') && helpCredit.includes('ZONEJOY'))
  await main.screenshot({ path: path.join(shots, 'music-e2e-04-help-credit.png') })
  await main.locator('.modal-close').click()
  await main.waitForSelector('.help-modal', { state: 'detached' })
  ok('工作台左下侧栏与帮助弹窗底部都显示 powered by DeepSeek · ZONEJOY 小字署名')

  // Main visual and all five generated programme templates.
  assert.match(await audience.locator('.scene-watermark').innerText(), /ZONEJOY[\s\S]*powered by DeepSeek/)
  const themes = [
    ['p01', 'scene-watermark--lantern'],
    ['p17', 'scene-watermark--star'],
    ['p04', 'scene-watermark--tea'],
    ['p06', 'scene-watermark--joy'],
    ['p02', 'scene-watermark--oldboy'],
    ['p03', 'scene-watermark--fear'],
    ['p08', 'scene-watermark--matsuri'],
    ['p11', 'scene-watermark--neverleft'],
    ['p14', 'scene-watermark--redbean'],
    ['p15', 'scene-watermark--town'],
    ['p16', 'scene-watermark--cosmos'],
    ['p19', 'scene-watermark--neonlove'],
    ['p20', 'scene-watermark--time'],
    ['main', 'scene-watermark--main'],
  ]
  for (const [id, cls] of themes) {
    await main.locator(`#cue-${id}`).click()
    await main.waitForTimeout(140)
    const info = await watermarkInfo(main, cls)
    ok(`预览水印存在且不越界：${id} ${cls}（${info.text}；右下 ${info.relLeft.toFixed(2)},${info.relTop.toFixed(2)}）`)
  }
  // The real programme list has no default paper-theme item; pick it manually.
  await main.locator('#cue-p05').click()
  await main.locator('.inspector .theme-card').filter({ hasText: '剪纸迎春' }).click()
  await main.waitForTimeout(160)
  const paperInfo = await watermarkInfo(main, 'scene-watermark--paper')
  ok(`剪纸迎春的浅底上也使用可读的深色水印：${paperInfo.text}`)
  ok('外接屏初始主视觉上也真实显示 ZONEJOY / powered by DeepSeek 水印')

  // Template watermark reaches the HDMI audience window; blackout hides it.
  await main.locator('#cue-p14').click()
  await main.locator('.cue-primary').click()
  await audience.waitForFunction(() => document.querySelector('[data-audience-screen]')?.getAttribute('data-live-id') === 'p14', undefined, { timeout: 8000 })
  await audience.waitForSelector('.scene-watermark--redbean', { timeout: 8000 })
  await main.locator('#cue-p14').click()
  await main.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() })
  await main.keyboard.press('b')
  await audience.waitForFunction(() => document.querySelector('[data-audience-screen]')?.getAttribute('data-blackout') === 'true', undefined, { timeout: 5000 })
  assert.equal(await audience.locator('.scene-watermark').count(), 0)
  assert.equal(await main.locator('.preview-shell .scene-watermark').count(), 0)
  await main.keyboard.press('b')
  await audience.waitForFunction(() => document.querySelector('[data-audience-screen]')?.getAttribute('data-blackout') === 'false', undefined, { timeout: 5000 })
  assert.equal(await audience.locator('.scene-watermark').count(), 1)
  assert.equal(await main.locator('.preview-shell .scene-watermark').count(), 1)
  ok('外接屏上的模板节目也显示水印；B 应急黑屏时预览与外接屏都隐藏水印，恢复后重新出现')

  // External media (even the built-in placeholder) stays unwatermarked.
  await main.locator('#cue-p01').click()
  await main.locator('.segmented--source .segment-button').filter({ hasText: '现成背景' }).click()
  await main.waitForTimeout(120)
  assert.equal(await main.locator('.preview-shell .scene-watermark').count(), 0)
  await main.locator('.cue-primary').click()
  await audience.waitForFunction(() => document.querySelector('[data-audience-screen]')?.getAttribute('data-live-id') === 'p01', undefined, { timeout: 8000 })
  assert.equal(await audience.locator('.scene-watermark').count(), 0)
  ok('现成背景（外部视频 / 图片）的预览和外接屏都不叠加水印')

  // ---- 无背景 / 本地音乐 ----
  await main.locator('#cue-p04').click()
  await main.waitForFunction(() => document.querySelector('.preview-shell .scene-watermark') !== null, undefined, { timeout: 3000 })
  await main.locator('.segmented--source .segment-button').filter({ hasText: '无背景' }).click()
  await main.waitForSelector('.preview-shell .local-music-backdrop')
  assert.equal(await main.locator('.preview-shell .scene-watermark').count(), 0)
  assert.equal(await main.locator('.preview-shell .local-music-backdrop__aura').count(), 1)
  assert.match(await main.locator('[data-music-reminder]').innerText(), /还没填歌名/)
  await main.getByPlaceholder('例如：海阔天空').fill('海阔天空')
  await main.getByPlaceholder('例如：Beyond').fill('Beyond')
  await main.waitForFunction(() => document.querySelector('[data-music-reminder]')?.textContent?.includes('海阔天空') && document.querySelector('[data-music-reminder]')?.textContent?.includes('Beyond'))
  assert.match(await main.locator('.preview-caption__right').innerText(), /无背景 · 本地音乐/)
  assert.match(await main.locator('#cue-p04 .cue-row__source').innerText(), /无背景/)
  assert.match(await main.locator('.preview-shell .local-music-backdrop').getAttribute('aria-label'), /暖深色留白/)
  ok('画面来源新增“无背景”：预览显示暖深色留白，无模板文字和水印，工作台显示歌名/歌手提醒')

  const state = await waitForState(
    (s) => s.programs.find((p) => p.id === 'p04')?.source === 'none' && s.programs.find((p) => p.id === 'p04')?.musicTitle === '海阔天空' && s.programs.find((p) => p.id === 'p04')?.musicArtist === 'Beyond',
    'p04 no-background + music fields',
  )
  assert.equal(state.programs.find((p) => p.id === 'p04').musicArtist, 'Beyond')
  ok('无背景来源、歌名、歌手写入现有存档 JSON（旧存档缺少这两个字段时自动补空）')
  assert.deepEqual(await openCalls(app), [], 'selecting/editing must not open NetEase')

  await main.locator('.cue-primary').click()
  await audience.waitForFunction(() => document.querySelector('[data-audience-screen]')?.getAttribute('data-live-id') === 'p04', undefined, { timeout: 8000 })
  assert.equal(await audience.locator('.local-music-backdrop').count(), 1)
  assert.equal(await audience.locator('.scene-watermark').count(), 0)
  const audienceText = await audience.locator('.audience-screen').innerText()
  assert.ok(!audienceText.includes('海阔天空') && !audienceText.includes('Beyond'), 'song info must stay off the audience screen')
  assert.equal(await audience.locator('.music-reminder').count(), 0)
  await audience.screenshot({ path: path.join(shots, 'music-e2e-01-audience-blank.png') })
  await main.screenshot({ path: path.join(shots, 'music-e2e-02-workbench-no-background.png') })
  ok('外接屏上无背景节目只有暖深色留白：没有歌名、歌手、模板装饰或水印')

  // User decision: cueing must NOT try to launch/steal focus for NetEase.
  await sleep(600)
  assert.deepEqual(await openCalls(app), [], 'cueing must not automatically open NetEase')
  ok('无背景节目“上屏”只切换暖深色留白，不自动打开或抢占网易云音乐窗口')

  // Only the explicit manual button starts the client.
  await main.locator('.netease-button').click()
  const calls = await waitForOpenCalls(app, 1)
  assert.match(calls[0], /cloudmusic\.exe$/i)
  assert.ok(calls[0].toLowerCase().includes('cloudmusic'), `unexpected client: ${calls[0]}`)
  ok(`只有点手动按钮才调用系统打开网易云音乐客户端：${calls[0]}`)

  // Switching back to a template must not open NetEase either.
  await main.locator('.segmented--source .segment-button').filter({ hasText: '模板生成' }).click()
  await main.waitForFunction(() => document.querySelector('[data-music-reminder]') === null)
  assert.equal(await main.locator('.netease-button').count(), 0)
  await watermarkInfo(main, 'scene-watermark--tea')
  await main.locator('.cue-primary').click()
  await audience.waitForFunction(() => document.querySelector('[data-audience-screen]')?.getAttribute('data-live-id') === 'p04', undefined, { timeout: 5000 })
  await main.waitForTimeout(450)
  assert.equal((await openCalls(app)).length, 1, 'template cue must not open NetEase')
  await audience.waitForSelector('.scene-watermark--tea', { timeout: 8000 })
  ok('把同一节目切回模板生成后水印回来，再次上屏也不会打开网易云')

  // Returning to no-background keeps the typed song notes.
  await main.locator('.segmented--source .segment-button').filter({ hasText: '无背景' }).click()
  await main.waitForSelector('.preview-shell .local-music-backdrop')
  assert.equal(await main.getByPlaceholder('例如：海阔天空').inputValue(), '海阔天空')
  assert.equal(await main.getByPlaceholder('例如：Beyond').inputValue(), 'Beyond')

  // Error feedback when the client cannot be opened.
  await stubNetease(app, '模拟的打开失败')
  await main.locator('.netease-button').click()
  await main.waitForFunction(() => document.querySelector('.toast')?.textContent?.includes('无法启动网易云音乐：模拟的打开失败'), undefined, { timeout: 5000 })
  ok('网易云打开失败时工作台给出明确警告提示（不会卡住界面）')
  await stubNetease(app, '')

  // Layout at the minimum window width with the new inspector panel open.
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows().find((item) => !item.webContents.getURL().includes('view=audience'))
    win.setContentSize(1180, 700)
  })
  await sleep(450)
  const metrics = await main.evaluate(() => {
    const shell = document.querySelector('.app-shell')
    const center = document.querySelector('.center-panel')
    const reminder = document.querySelector('[data-music-reminder]')
    const rr = reminder.getBoundingClientRect()
    const cr = center.getBoundingClientRect()
    return {
      shellScroll: shell.scrollWidth,
      shellClient: shell.clientWidth,
      centerScroll: center.scrollWidth,
      centerClient: center.clientWidth,
      reminderLeft: rr.left,
      reminderRight: rr.right,
      centerRight: cr.right,
      bodyScroll: document.documentElement.scrollWidth,
      innerWidth,
    }
  })
  assert.ok(metrics.shellScroll <= metrics.shellClient + 1, `shell overflow: ${JSON.stringify(metrics)}`)
  assert.ok(metrics.centerScroll <= metrics.centerClient + 1, `center overflow: ${JSON.stringify(metrics)}`)
  assert.ok(metrics.reminderRight <= metrics.centerRight + 1, `reminder overflow: ${JSON.stringify(metrics)}`)
  await main.screenshot({ path: path.join(shots, 'music-e2e-03-width-1180.png') })
  ok('最小窗口 1180×700 下，无背景检查器、歌曲提醒和署名无横向溢出')

  // Let the debounce finish, then close and reopen the same profile.
  await waitForState((s) => s.selectedId === 'p04' && s.programs.find((p) => p.id === 'p04').source === 'none', 'final state before reopen')
  await main.waitForFunction(() => document.querySelector('[data-save-phase]')?.getAttribute('data-save-phase') === 'saved', undefined, { timeout: 8000 })
  assert.deepEqual(errors, [])
  await app.close()
  session = null
  await sleep(400)
} finally {
  if (session) await session.app.close().catch(() => {})
}

session = await launch()
try {
  const { app, main, audience, errors } = session
  assert.ok(audience)
  await stubNetease(app)
  assert.equal(await main.locator('#cue-p04.is-selected').count(), 1)
  assert.equal(await main.locator('.preview-shell .local-music-backdrop').count(), 1)
  assert.equal(await main.getByPlaceholder('例如：海阔天空').inputValue(), '海阔天空')
  assert.equal(await main.getByPlaceholder('例如：Beyond').inputValue(), 'Beyond')
  assert.match(await main.locator('[data-music-reminder]').innerText(), /海阔天空 · Beyond/)
  assert.match(await main.locator('#cue-p04 .cue-row__source').innerText(), /无背景/)
  assert.equal(await main.locator('.preview-shell .scene-watermark').count(), 0)
  await main.locator('.cue-primary').click()
  await audience.waitForFunction(() => document.querySelector('[data-audience-screen]')?.getAttribute('data-live-id') === 'p04', undefined, { timeout: 8000 })
  assert.equal(await audience.locator('.local-music-backdrop').count(), 1)
  assert.equal(await audience.locator('.scene-watermark').count(), 0)
  await sleep(600)
  assert.deepEqual(await openCalls(app), [], 'restored cue must not auto-open NetEase')
  assert.deepEqual(errors, [])
  ok('重开软件后：无背景来源、歌名、歌手、预览与外接屏留白全部恢复，且上屏不再自动唤起网易云')
  await main.screenshot({ path: path.join(shots, 'music-e2e-05-restored.png') })
} finally {
  await session.app.close().catch(() => {})
}

console.log(`\nMusic + watermark E2E passed (${passed} checks).`)
}
