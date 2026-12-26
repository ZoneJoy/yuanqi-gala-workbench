import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Real two-display acceptance test. It uses the displays currently reported by
// Electron (primary = operator workbench, any non-primary = HDMI audience).
const project = path.resolve(import.meta.dirname, '..')
const testRoot = path.join(project, '.test-user-data', 'dual-screen-e2e')
const userData = path.join(testRoot, 'profile')
const mediaDir = path.join(testRoot, 'media')
const mediaName = '双屏 素材 #1.mp4'
const mediaPath = path.join(mediaDir, mediaName)
const shotsDir = path.join(project, 'shots')

fs.rmSync(testRoot, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
fs.mkdirSync(mediaDir, { recursive: true })
fs.mkdirSync(shotsDir, { recursive: true })
fs.copyFileSync(path.join(project, 'fixtures', 'sample-flower.mp4'), mediaPath)

const env = { ...process.env, YUANQI_USER_DATA_DIR: userData }
delete env.ELECTRON_RUN_AS_NODE

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let passed = 0
function ok(message) {
  passed += 1
  console.log(`  ✓ ${message}`)
}

function isAudience(page) {
  return page.url().includes('view=audience')
}

async function waitForAudience(app, previous = null, timeout = 15000) {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    for (const page of app.windows()) {
      if (page !== previous && isAudience(page) && !page.isClosed()) return page
    }
    await sleep(100)
  }
  throw new Error('Timed out waiting for the audience BrowserWindow')
}

async function windowSnapshot(app) {
  return app.evaluate(({ BrowserWindow, screen }) => ({
    primaryId: screen.getPrimaryDisplay().id,
    displays: screen.getAllDisplays().map((display) => ({
      id: display.id,
      bounds: display.bounds,
      size: display.size,
      scaleFactor: display.scaleFactor,
      label: display.label,
    })),
    windows: BrowserWindow.getAllWindows().map((win) => ({
      id: win.id,
      title: win.getTitle(),
      url: win.webContents.getURL(),
      bounds: win.getBounds(),
      full: win.isFullScreen(),
      visible: win.isVisible(),
      focused: win.isFocused(),
      focusable: win.isFocusable(),
    })),
  }))
}

function audienceAttrs(page) {
  return page.locator('[data-audience-screen]').evaluate((element) => ({ ...element.dataset }))
}

async function waitForAttr(page, name, value, timeout = 10000) {
  await page.waitForFunction(
    ({ name, value }) => {
      const element = document.querySelector('[data-audience-screen]')
      return element && element.getAttribute(`data-${name}`) === value
    },
    { name, value },
    { timeout },
  )
}

const app = await electron.launch({
  args: ['.', '--no-sandbox', '--disable-gpu'],
  cwd: project,
  env,
  timeout: 60000,
})

let mainPage = null
try {
  const first = await app.firstWindow({ timeout: 30000 })
  // The main window is created first; find it explicitly to be safe.
  for (let i = 0; i < 100; i += 1) {
    const candidate = app.windows().find((page) => !isAudience(page) && !page.isClosed())
    if (candidate) {
      mainPage = candidate
      break
    }
    await sleep(100)
  }
  if (!mainPage) mainPage = first
  await mainPage.waitForSelector('.workbench', { timeout: 30000 })
  const mainErrors = []
  mainPage.on('pageerror', (error) => mainErrors.push(String(error)))

  let audience = null
  try {
    audience = await waitForAudience(app, null, 5000)
  } catch {
    // No second display in this environment: skip rather than fail unit CI.
    const count = await app.evaluate(({ screen }) => screen.getAllDisplays().length)
    if (count < 2) {
      console.log('dual-screen test skipped: only one display is connected')
      process.exitCode = 0
    } else {
      throw new Error('A second display exists, but no audience window was created')
    }
  }

  if (audience) {
    const audienceErrors = []
    audience.on('pageerror', (error) => audienceErrors.push(String(error)))
    await mainPage.waitForSelector('.open-stage-button[data-audience-mode="external"]', { timeout: 10000 })
    await audience.waitForSelector('[data-audience-screen][data-output-state="live"]', { timeout: 15000 })

    let snap = await windowSnapshot(app)
    assert.equal(snap.displays.length >= 2, true)
    const external = snap.displays.find((display) => display.id !== snap.primaryId)
    assert.ok(external, 'a non-primary display must be present')
    const audienceWin = snap.windows.find((win) => win.url.includes('view=audience'))
    const mainWin = snap.windows.find((win) => !win.url.includes('view=audience'))
    assert.ok(audienceWin && mainWin)
    assert.equal(audienceWin.full, true, 'audience window must be true fullscreen')
    assert.equal(audienceWin.visible, true)
    assert.equal(audienceWin.focused, false, 'audience window must not steal keyboard focus')
    assert.equal(audienceWin.focusable, false)
    assert.deepEqual(audienceWin.bounds, external.bounds)
    assert.equal(mainWin.full, false, 'workbench must stay normal window')
    assert.equal(mainWin.focused, true)
    ok(
      `自动创建外接屏观众窗口：位于副屏 (${external.bounds.x},${external.bounds.y}) ${external.bounds.width}×${external.bounds.height}，全屏、不可聚焦（主窗口保持焦点，工作台未全屏）`,
    )

    assert.equal(await mainPage.locator('.open-stage-button').getAttribute('data-audience-mode'), 'external')
    assert.match(await mainPage.locator('.open-stage-button').innerText(), /副屏输出中/)
    assert.match(await mainPage.locator('.open-stage-button').getAttribute('title'), /1280×720|外接屏/)
    await mainPage.waitForSelector('.toast', { timeout: 3000 })
    assert.match(await mainPage.locator('.toast').innerText(), /观众屏已自动输出/)
    ok('工作台右上角显示“副屏输出中”，并通过提示告知已自动连接外接屏')

    let attrs = await audienceAttrs(audience)
    assert.equal(attrs.outputState, 'live')
    assert.equal(attrs.liveId, 'main')
    assert.equal(attrs.paused, 'false')
    assert.equal(attrs.blackout, 'false')
    assert.equal(await audience.locator('.titlebar').count(), 0)
    assert.equal(await audience.locator('.workbench').count(), 0)
    assert.equal(await audience.locator('.stage-hint').count(), 0)
    assert.equal(await audience.locator('.open-stage-button').count(), 0)
    const pageMetrics = await audience.evaluate(() => ({
      width: innerWidth,
      height: innerHeight,
      dpr: devicePixelRatio,
      title: document.title,
    }))
    assert.equal(pageMetrics.width, external.bounds.width)
    assert.equal(pageMetrics.height, external.bounds.height)
    assert.equal(pageMetrics.title, '元启 · 观众屏')
    assert.equal(await audience.locator('.scene-canvas').getAttribute('aria-label'), '开场主视觉 模板背景 · main')
    await audience.screenshot({ path: path.join(shotsDir, 'dual-01-main-visual.png') })
    ok('外接屏只渲染干净观众画面（无标题栏、控制台、提示条），尺寸像素与副屏一致，初始为主视觉')

    // Selecting a cue only changes preview; audience stays on the live item.
    await mainPage.locator('#cue-p04').click()
    await mainPage.waitForFunction(
      () => document.querySelector('.preview-caption .caption-title')?.textContent === 'Fw论六科',
      undefined,
      { timeout: 3000 },
    )
    await sleep(350)
    attrs = await audienceAttrs(audience)
    assert.equal(attrs.liveId, 'main', 'preview selection must not change the audience')
    ok('左侧只切换预览：外接屏仍停在主视觉')

    // The actual user action: 上屏.
    await mainPage.locator('.cue-primary').click()
    await waitForAttr(audience, 'live-id', 'p04')
    await waitForAttr(audience, 'cue-nonce', '1')
    await mainPage.waitForFunction(
      () => document.querySelector('.live-readout-pill__item')?.textContent?.includes('04'),
      undefined,
      { timeout: 3000 },
    )
    assert.equal(await audience.locator('.scene-canvas').getAttribute('aria-label'), 'Fw论六科 模板背景 · tea')
    await audience.screenshot({ path: path.join(shotsDir, 'dual-02-after-cue.png') })
    ok('在工作台点“上屏”后，外接屏真实切换到节目 04 相声《Fw论六科》（liveId=p04，重启动画）')

    // Enter cue for p02.
    await mainPage.locator('#cue-p02').click()
    await mainPage.waitForFunction(
      () => document.querySelector('.preview-caption .caption-title')?.textContent === '老男孩',
      undefined,
      { timeout: 3000 },
    )
    await mainPage.keyboard.press('Enter')
    await waitForAttr(audience, 'live-id', 'p02')
    assert.equal(await audience.locator('.scene-canvas').getAttribute('aria-label'), '老男孩 模板背景 · oldboy')
    ok('键盘 Enter 同样能让外接屏切到节目 02 歌曲《老男孩》')

    // Pause / blackout arrive in the second window.
    await mainPage.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    })
    await mainPage.keyboard.press('Space')
    await waitForAttr(audience, 'paused', 'true')
    assert.equal(await mainPage.locator('.live-readout-pill.is-paused').count(), 1)
    await mainPage.keyboard.press('Space')
    await waitForAttr(audience, 'paused', 'false')
    await mainPage.keyboard.press('b')
    await waitForAttr(audience, 'blackout', 'true')
    assert.equal(await audience.locator('.scene-blackout').count(), 1)
    await mainPage.keyboard.press('b')
    await waitForAttr(audience, 'blackout', 'false')
    assert.equal(await audience.locator('.scene-blackout').count(), 0)
    ok('Space 暂停/继续、B 黑屏/恢复会实时同步到外接屏；主窗口仍持有快捷键')

    // Editing the item that is currently on air updates the audience live.
    await mainPage.getByPlaceholder('输入节目名称').fill('老男孩·双屏联动')
    await waitForAttr(audience, 'program-title', '老男孩·双屏联动')
    assert.match(await audience.locator('.scene-canvas').innerText(), /老男孩·双屏联动/)
    ok('修改正在上屏的节目名称，外接屏画面即时更新')

    // Real video on the external display via the app's custom media scheme.
    await mainPage.locator('#cue-p01').click()
    await mainPage.waitForFunction(
      () => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('节目 01'),
      undefined,
      { timeout: 3000 },
    )
    await mainPage.locator('.segmented--source .segment-button').filter({ hasText: '现成背景' }).click()
    await mainPage.waitForSelector('.inspector .secondary-button--full')
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [filePath] })
    }, mediaPath)
    await mainPage.locator('.inspector .secondary-button--full').click()
    await mainPage.waitForFunction(
      () => {
        const video = document.querySelector('.center-panel video.media-fill')
        return video instanceof HTMLVideoElement && video.readyState >= 2
      },
      undefined,
      { timeout: 20000 },
    )
    await mainPage.locator('.cue-primary').click()
    await waitForAttr(audience, 'live-id', 'p01')
    await audience.waitForFunction(
      () => {
        const video = document.querySelector('.audience-screen video.media-fill')
        return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0
      },
      undefined,
      { timeout: 20000 },
    )
    const video1 = await audience.evaluate(() => {
      const video = document.querySelector('.audience-screen video.media-fill')
      let audioTracks = -1
      try {
        audioTracks = video.captureStream().getAudioTracks().length
      } catch {
        /* captureStream is only used as an extra audio-track diagnostic. */
      }
      return {
        src: video.getAttribute('src') ?? '',
        muted: video.muted,
        volume: video.volume,
        audioTracks,
        loop: video.loop,
        paused: video.paused,
        currentTime: video.currentTime,
        width: video.videoWidth,
        height: video.videoHeight,
      }
    })
    assert.match(video1.src, /^yuanqi-media:\/\/asset\//)
    assert.equal(video1.muted, false)
    assert.ok(video1.volume > 0.99, 'audience video keeps full volume')
    if (video1.audioTracks >= 0) assert.ok(video1.audioTracks >= 1, 'audience output exposes the MP4 audio track')
    assert.equal(video1.loop, true)
    assert.equal(video1.paused, false)
    const rangeProbe = await mainPage.evaluate(async () => {
      const video = document.querySelector('.preview-shell video.media-fill')
      const response = await fetch(video.currentSrc, { headers: { Range: 'bytes=10-109' } })
      return {
        status: response.status,
        acceptRanges: response.headers.get('accept-ranges'),
        contentRange: response.headers.get('content-range'),
        contentLength: response.headers.get('content-length'),
        bytes: (await response.arrayBuffer()).byteLength,
      }
    })
    assert.equal(rangeProbe.status, 206, 'media protocol honours byte ranges')
    assert.equal(rangeProbe.acceptRanges, 'bytes')
    assert.equal(rangeProbe.contentLength, '100')
    assert.match(rangeProbe.contentRange ?? '', /^bytes 10-109\/\d+$/)
    assert.equal(rangeProbe.bytes, 100)
    await sleep(700)
    const timeLater = await audience.evaluate(() => document.querySelector('.audience-screen video.media-fill').currentTime)
    assert.ok(timeLater > video1.currentTime, 'video in the audience window should advance')
    await audience.screenshot({ path: path.join(shotsDir, 'dual-03-video-on-external.png') })
    assert.equal(await mainPage.locator('.preview-shell video.media-fill').evaluate((video) => video.muted), true, 'workbench preview stays muted to avoid double audio')
    ok(`外接屏用同一套 yuanqi-media 协议带原声循环播放真实 MP4（${video1.width}×${video1.height}，中文+空格+# 路径）；工作台预览保持静音；Range 请求返回 206 与正确片段`)

    // Close the audience window; main UI notices it and the topbar can reopen it.
    const windowEvent = app.waitForEvent('window', { timeout: 10000 })
    await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows().find((item) => item.webContents.getURL().includes('view=audience'))
      win?.close()
    })
    await mainPage.waitForSelector('.open-stage-button[data-audience-mode="idle"]', { timeout: 8000 })
    assert.match(await mainPage.locator('.open-stage-button').innerText(), /打开观众屏/)
    await mainPage.locator('.open-stage-button').click()
    const reopened = await windowEvent
    assert.ok(isAudience(reopened))
    await reopened.waitForSelector('[data-audience-screen][data-output-state="live"]', { timeout: 15000 })
    await waitForAttr(reopened, 'live-id', 'p01')
    await mainPage.waitForSelector('.open-stage-button[data-audience-mode="external"]', { timeout: 8000 })
    snap = await windowSnapshot(app)
    const reopenedWin = snap.windows.find((win) => win.url.includes('view=audience'))
    assert.deepEqual(reopenedWin.bounds, external.bounds)
    assert.equal(reopenedWin.full, true)
    ok('误关观众窗口后，“打开观众屏”会重新在外接屏全屏打开并恢复当前上屏内容')

    // Close it again, then press 上屏: publishing should bring it back by itself.
    await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows().find((item) => item.webContents.getURL().includes('view=audience'))
      win?.close()
    })
    await mainPage.waitForSelector('.open-stage-button[data-audience-mode="idle"]', { timeout: 8000 })
    const windowEvent2 = app.waitForEvent('window', { timeout: 10000 })
    await mainPage.locator('#cue-p04').click()
    await mainPage.locator('.cue-primary').click()
    const revived = await windowEvent2
    await revived.waitForSelector('[data-audience-screen][data-output-state="live"]', { timeout: 15000 })
    await waitForAttr(revived, 'live-id', 'p04')
    ok('观众窗口被关闭时，直接点“上屏”会自动重建外接屏窗口并显示刚上屏的画面')

    assert.deepEqual(mainErrors, [])
    assert.deepEqual(audienceErrors, [])
    ok('双屏会话中主窗口和外接屏渲染进程均无 pageerror')
  }
} finally {
  await app.close().catch(() => {})
}

if (process.exitCode && process.exitCode !== 0) {
  console.error('\nDUAL-SCREEN TEST FAILED')
} else if (passed > 0) {
  console.log(`\nReal dual-display E2E passed (${passed} checks).`)
}
