import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Smoke test the actual portable exe produced by `npm run package:win`.
const project = path.resolve(import.meta.dirname, '..')
const appDir = path.join(project, 'release', '元启大屏-Demo')
const exePath = path.join(appDir, '元启大屏.exe')
assert.ok(fs.existsSync(exePath), '请先运行 npm run package:win')

const testRoot = path.join(project, '.test-user-data', 'packaged-e2e')
const userData = path.join(testRoot, 'profile')
const mediaPath = path.join(testRoot, '打包版 素材 #1.mp4')
const statePath = path.join(userData, 'gala-state.json')
fs.rmSync(testRoot, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
fs.copyFileSync(path.join(project, 'fixtures', 'sample-flower.mp4'), mediaPath)

const env = { ...process.env, YUANQI_USER_DATA_DIR: userData }
delete env.ELECTRON_RUN_AS_NODE

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const isAudiencePage = (page) => page.url().includes('view=audience')

async function waitForAudience(app, timeout = 15000) {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    const page = app.windows().find((item) => isAudiencePage(item) && !item.isClosed())
    if (page) return page
    await sleep(100)
  }
  throw new Error('Timed out waiting for packaged audience window')
}

async function launchPackaged() {
  const app = await electron.launch({
    executablePath: exePath,
    args: ['--no-sandbox', '--disable-gpu'],
    cwd: appDir,
    env,
    timeout: 60000,
  })
  const first = await app.firstWindow({ timeout: 30000 })
  let page = null
  for (let index = 0; index < 100 && !page; index += 1) {
    page = app.windows().find((item) => !isAudiencePage(item) && !item.isClosed())
    if (!page) await sleep(100)
  }
  if (!page) page = first
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.waitForSelector('.workbench', { timeout: 30000 })
  await page.waitForFunction(() => document.querySelector('[data-save-phase]') !== null, undefined, { timeout: 8000 })
  return { app, page, errors }
}

async function waitForFile(predicate, label, timeout = 10000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'))
      if (predicate(state)) return state
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 80))
  }
  throw new Error(`Timed out waiting for packaged state: ${label}`)
}

let session = await launchPackaged()
try {
  const { app, page, errors } = session
  assert.equal(await app.evaluate(({ app }) => app.isPackaged), true)
  const appPath = await app.evaluate(({ app }) => app.getAppPath())
  assert.ok(appPath.endsWith(path.join('resources', 'app')), `unexpected packaged app path: ${appPath}`)
  assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), userData)
  assert.equal(await page.locator('.cue-row').count(), 22)
  assert.equal(await page.locator('[data-save-phase]').getAttribute('data-save-phase'), 'idle')
  console.log('  ✓ 打包 exe 可启动，isPackaged=true，22 个节目与自动保存界面正常')

  let audience = null
  if (await app.evaluate(({ screen }) => screen.getAllDisplays().length > 1)) {
    audience = await waitForAudience(app)
    audience.on('pageerror', (error) => errors.push(String(error)))
    await page.waitForSelector('.open-stage-button[data-audience-mode="external"]', { timeout: 10000 })
    await audience.waitForSelector('[data-audience-screen][data-output-state="live"]', { timeout: 15000 })
    assert.equal(await audience.locator('[data-audience-screen]').getAttribute('data-live-id'), 'main')
    console.log('  ✓ 打包 exe 自动识别外接屏并创建真实副屏观众窗口（初始主视觉）')
  }

  await page.locator('#cue-main').click()
  await page.getByPlaceholder('例如：2027 元旦晚会').fill('2027 打包版持久化验收')
  await page.getByPlaceholder('例如：2027.01.01').fill('2027.01.05')
  await waitForFile((s) => s.event.title === '2027 打包版持久化验收' && s.event.date === '2027.01.05', 'title/date')
  await page.waitForFunction(() => document.querySelector('[data-save-phase]')?.getAttribute('data-save-phase') === 'saved', undefined, { timeout: 8000 })

  await page.locator('#cue-p01').click()
  await page.locator('.segmented--source .segment-button').filter({ hasText: '现成背景' }).click()
  await page.waitForSelector('.inspector .secondary-button--full')
  await app.evaluate(({ dialog }, filePath) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [filePath] })
  }, mediaPath)
  await page.locator('.inspector .secondary-button--full').click()
  await page.waitForSelector('.center-panel video.media-fill', { timeout: 15000 })
  await page.waitForFunction(
    () => {
      const video = document.querySelector('.center-panel video.media-fill')
      return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0
    },
    undefined,
    { timeout: 20000 },
  )
  const state = await waitForFile((s) => s.programs[0].media?.path === mediaPath, 'packaged media state')
  assert.equal(state.event.title, '2027 打包版持久化验收')
  if (audience) {
    await page.locator('.cue-primary').click()
    await audience.waitForFunction(
      () => document.querySelector('[data-audience-screen]')?.getAttribute('data-live-id') === 'p01',
      undefined,
      { timeout: 10000 },
    )
    await audience.waitForFunction(
      () => {
        const video = document.querySelector('.audience-screen video.media-fill')
        return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0 && !video.paused
      },
      undefined,
      { timeout: 20000 },
    )
    console.log('  ✓ 打包 exe 中点击“上屏”后，外接屏真实切换到节目 01 并播放导入的视频')
  }
  assert.deepEqual(errors, [])
  await page.screenshot({ path: path.join(project, 'shots', 'packaged-01-persisted.png') })
  await app.close()
  console.log('  ✓ 打包 exe 中修改文字、导入视频均写入独立 userData 存档')
} catch (error) {
  await session.app.close().catch(() => {})
  throw error
}

await new Promise((resolve) => setTimeout(resolve, 350))
session = await launchPackaged()
try {
  const { app, page, errors } = session
  let audience = null
  if (await app.evaluate(({ screen }) => screen.getAllDisplays().length > 1)) {
    audience = await waitForAudience(app)
    audience.on('pageerror', (error) => errors.push(String(error)))
    await page.waitForSelector('.open-stage-button[data-audience-mode="external"]', { timeout: 10000 })
    await audience.waitForSelector('[data-audience-screen][data-output-state="live"]', { timeout: 15000 })
    assert.equal(await audience.locator('[data-audience-screen]').getAttribute('data-live-id'), 'main')
  }
  assert.equal(await page.locator('.load-notice').count(), 0)
  assert.equal(await page.locator('.event-card__title').innerText(), '2027 打包版持久化验收')
  assert.equal(await page.locator('#cue-p01.is-selected').count(), 1)
  assert.equal(await page.locator('.inspector .media-card.is-bound').count(), 1)
  await page.waitForFunction(
    () => {
      const video = document.querySelector('.center-panel video.media-fill')
      return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0 && !video.paused
    },
    undefined,
    { timeout: 20000 },
  )
  await page.waitForTimeout(500)
  const after = await page.evaluate(() => {
    const v = document.querySelector('.center-panel video.media-fill')
    return { currentTime: v.currentTime, muted: v.muted, loop: v.loop, src: v.getAttribute('src') }
  })
  assert.ok(after.currentTime > 0)
  assert.equal(after.muted, true)
  assert.equal(after.loop, true)
  assert.match(after.src, /^yuanqi-media:\/\/asset\//)
  if (audience) {
    await page.locator('.cue-primary').click()
    await audience.waitForFunction(
      () => document.querySelector('[data-audience-screen]')?.getAttribute('data-live-id') === 'p01',
      undefined,
      { timeout: 10000 },
    )
    await audience.waitForFunction(
      () => {
        const video = document.querySelector('.audience-screen video.media-fill')
        return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0 && !video.paused
      },
      undefined,
      { timeout: 20000 },
    )
    console.log('  ✓ 重开打包 exe 后再次“上屏”，外接屏仍能播放恢复的同一素材')
  }
  assert.deepEqual(errors, [])
  await page.screenshot({ path: path.join(project, 'shots', 'packaged-02-restored-media.png') })
  console.log('  ✓ 重新启动打包 exe：晚会标题、选中节目、视频引用和预览静音播放全部恢复')
} finally {
  await session.app.close().catch(() => {})
}

console.log('Packaged app smoke test passed.')
