import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

const project = path.resolve(import.meta.dirname, '..')
const testRoot = path.join(project, '.test-user-data', 'persistence-e2e')
const userData = path.join(testRoot, 'profile')
const mediaDir = path.join(testRoot, 'media')
const mediaName = '晚会 背景 #1.mp4'
const originalMedia = path.join(mediaDir, mediaName)
const awayMedia = `${originalMedia}.away`
const statePath = path.join(userData, 'gala-state.json')
const backupPath = path.join(userData, 'gala-state.backup.json')
const shotsDir = path.join(project, 'shots')

fs.rmSync(testRoot, { recursive: true, force: true })
fs.mkdirSync(mediaDir, { recursive: true })
fs.mkdirSync(userData, { recursive: true })
fs.mkdirSync(shotsDir, { recursive: true })
fs.copyFileSync(path.join(project, 'fixtures', 'sample-flower.mp4'), originalMedia)

// Persistence acceptance runs in single-screen mode so the optional audience
// window and the resized workbench stay deterministic. The real HDMI path has
// its own dedicated test-dual-screen.mjs.
const env = {
  ...process.env,
  YUANQI_USER_DATA_DIR: userData,
  YUANQI_FORCE_SINGLE_SCREEN: '1',
}
delete env.ELECTRON_RUN_AS_NODE

const passed = []
function ok(label) {
  passed.push(label)
  console.log(`  ✓ ${label}`)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function program(state, id) {
  return state.programs.find((entry) => entry.id === id)
}

async function waitForFileState(predicate, label, timeout = 10000) {
  const start = Date.now()
  let last = null
  while (Date.now() - start < timeout) {
    try {
      last = readJson(statePath)
      if (predicate(last)) return last
    } catch {
      // File may not exist yet, or is mid-rename for a fraction of a millisecond.
    }
    await sleep(60)
  }
  throw new Error(`Timed out waiting for saved state: ${label}. Last=${JSON.stringify(last)?.slice(0, 500)}`)
}

async function waitForSavedStatus(page, label) {
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-save-phase]')
        ?.getAttribute('data-save-phase') === 'saved',
    undefined,
    { timeout: 8000 },
  )
  ok(`保存状态显示“已保存” · ${label}`)
}

async function waitForVideo(page, label) {
  await page.waitForSelector('.center-panel video.media-fill', { timeout: 15000 })
  await page.waitForFunction(
    () => {
      const video = document.querySelector('.center-panel video.media-fill')
      return video instanceof HTMLVideoElement && video.readyState >= 2 && video.videoWidth > 0
    },
    undefined,
    { timeout: 20000 },
  )
  const first = await page.evaluate(() => {
    const video = document.querySelector('.center-panel video.media-fill')
    return {
      src: video.getAttribute('src') ?? '',
      muted: video.muted,
      loop: video.loop,
      paused: video.paused,
      currentTime: video.currentTime,
      readyState: video.readyState,
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
    }
  })
  assert.match(first.src, /^yuanqi-media:\/\/asset\//)
  assert.equal(first.muted, true)
  assert.equal(first.loop, true)
  await sleep(700)
  const second = await page.evaluate(() => {
    const video = document.querySelector('.center-panel video.media-fill')
    return { currentTime: video.currentTime, paused: video.paused, readyState: video.readyState }
  })
  assert.equal(second.paused, false)
  assert.ok(second.currentTime > first.currentTime, `video should advance after ${label}`)
    ok(`工作台预览通过自定义协议静音循环播放中 · ${label}（${first.videoWidth}×${first.videoHeight}, ${first.src.slice(0, 46)}…）`)
  return first
}

async function launchApp() {
  const app = await electron.launch({
    args: ['.', '--no-sandbox', '--disable-gpu'],
    cwd: project,
    env,
    timeout: 60000,
  })
  const page = await app.firstWindow({ timeout: 30000 })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.waitForSelector('.workbench', { timeout: 30000 })
  await page.waitForFunction(
    () => document.querySelector('[data-save-phase]') !== null,
    undefined,
    { timeout: 8000 },
  )
  return { app, page, errors }
}

async function closeWindowAndWait(app, page) {
  const closed = app.waitForEvent('close', { timeout: 10000 })
  await page.locator('.window-control--close').click().catch(() => {})
  await closed
  await sleep(250)
}

function corruptFiles(pattern) {
  return fs.readdirSync(userData).filter((name) => name.includes(pattern)).sort()
}

async function main() {
  console.log('== 1. 首次启动：自动保存开启、无存档不报错 ==')
  let session = await launchApp()
  let { app, page } = session
  let appClosed = false
  try {
    assert.equal(await page.locator('.cue-row').count(), 22)
    assert.equal(await page.locator('[data-save-phase]').getAttribute('data-save-phase'), 'idle')
    assert.match(await page.locator('[data-save-phase]').innerText(), /自动保存已开启/)
    assert.equal(fs.existsSync(statePath), false, 'fresh launch must not create a state file before any edit')
    ok('首次启动使用新节目单的 22 个节目，状态为“自动保存已开启”，尚未写盘')

    // Window-size checks with the new titlebar save readout.
    const originalBounds = await app.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0]
      return win.getBounds()
    })
    for (const [width, height] of [
      [1180, 700],
      [1366, 768],
      [1536, 864],
    ]) {
      await app.evaluate(
        ({ BrowserWindow }, size) => {
          BrowserWindow.getAllWindows()[0].setContentSize(size.width, size.height)
        },
        { width, height },
      )
      await sleep(350)
      const metrics = await page.evaluate(() => {
        const bar = document.querySelector('.titlebar')
        const shell = document.querySelector('.app-shell')
        const right = document.querySelector('.titlebar-right')
        return {
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          barScroll: bar.scrollWidth,
          barClient: bar.clientWidth,
          shellScroll: shell.scrollWidth,
          shellClient: shell.clientWidth,
          rightRight: right.getBoundingClientRect().right,
          saveVisible: Boolean(document.querySelector('[data-save-phase]')),
        }
      })
      assert.ok(metrics.barScroll <= metrics.barClient + 1, `titlebar overflow at ${width}: ${JSON.stringify(metrics)}`)
      assert.ok(metrics.shellScroll <= metrics.shellClient + 1, `shell overflow at ${width}: ${JSON.stringify(metrics)}`)
      assert.ok(metrics.rightRight <= metrics.innerWidth + 1, `titlebar right out of view at ${width}: ${JSON.stringify(metrics)}`)
      assert.equal(metrics.saveVisible, true)
      ok(`窗口 ${width}×${height}：标题栏与外壳无横向溢出，保存状态可见（实际内容宽 ${metrics.innerWidth}）`)
    }
    await app.evaluate(
      ({ BrowserWindow }, bounds) => {
        BrowserWindow.getAllWindows()[0].setBounds(bounds)
      },
      originalBounds,
    )
    await sleep(350)
    await page.screenshot({ path: path.join(shotsDir, 'persistence-01-first-run.png') })

    console.log('== 2. 修改晚会信息、节目与模板，自动保存 ==')
    await page.locator('#cue-main').click()
    await page.getByPlaceholder('例如：2027 元旦晚会').fill('2027 新年联欢晚会')
    await page.getByPlaceholder('例如：岁启新章 · 共赴新程').fill('同心同行 · 共迎新春')
    await page.getByPlaceholder('例如：2027.01.01').fill('2027.01.02')
    await page.waitForFunction(
      () => document.querySelector('[data-save-phase]')?.getAttribute('data-save-phase') === 'saving',
      undefined,
      { timeout: 3000 },
    )
    let state = await waitForFileState(
      (s) => s.event?.title === '2027 新年联欢晚会' && s.event.subtitle === '同心同行 · 共迎新春' && s.event.date === '2027.01.02',
      'event info',
    )
    await waitForSavedStatus(page, '晚会信息')
    assert.equal(state.schemaVersion, 1)
    assert.equal(state.programs.length, 22)
    assert.ok(Number.isFinite(Date.parse(state.savedAt)))
    assert.match(await page.locator('.event-card__title').innerText(), /2027 新年联欢晚会/)
    ok('晚会名称 / 副标题 / 日期写入 gala-state.json，界面即时更新并显示已保存')

    await page.locator('#cue-p02').click()
    await page.waitForFunction(
      () => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('节目 02'),
      undefined,
      { timeout: 3000 },
    )
    await page.getByPlaceholder('输入节目名称').fill('新年新说·新编')
    await page.getByPlaceholder('例如：表演：声乐组').fill('表演：校曲艺社')
    await page.locator('.inspector .segmented--category .segment-button').filter({ hasText: '小品' }).click()
    await page.locator('.inspector .theme-card').filter({ hasText: '剪纸迎春' }).click()
    state = await waitForFileState((s) => {
      const p = program(s, 'p02')
      return (
        p.title === '新年新说·新编' &&
        p.performer === '表演：校曲艺社' &&
        p.category === 'skit' &&
        p.theme === 'paper' &&
        p.source === 'template'
      )
    }, 'p02 edits')
    await waitForSavedStatus(page, '节目 02 编辑')
    assert.equal(await page.locator('#cue-p02 .cue-row__title').innerText(), '新年新说·新编')
    assert.equal(await page.locator('.inspector .segmented--category .segment-button.is-active').innerText().then((t) => t.trim()), '小品')
    assert.equal(await page.locator('.inspector .theme-card.is-active strong').innerText(), '剪纸迎春')
    ok('节目名、表演者、品类、模板选择写入存档并在界面生效')

    console.log('== 3. 导入真实视频：只保存路径引用，重启后实际播放 ==')
    await page.locator('#cue-p01').click()
    await page.waitForFunction(
      () => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('节目 01'),
      undefined,
      { timeout: 3000 },
    )
    // The real programme list defaults every item to template generation.
    await page.locator('.segmented--source .segment-button').filter({ hasText: '现成背景' }).click()
    await page.waitForSelector('.inspector .secondary-button--full')
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [filePath] })
    }, originalMedia)
    await page.locator('.inspector .secondary-button--full').click()
    const video = await waitForVideo(page, '首次导入')
    assert.ok(video.src.includes(encodeURIComponent(mediaName).slice(0, 12)), 'encoded Chinese/space/# filename should be in media URL')
    state = await waitForFileState(
      (s) => program(s, 'p01').media?.path === originalMedia && program(s, 'p01').source === 'external',
      'p01 media saved',
    )
    assert.deepEqual(program(state, 'p01').media, { path: originalMedia, name: mediaName, kind: 'video' })
    await waitForSavedStatus(page, '导入视频引用')
    assert.equal(await page.locator('.inspector .media-card.is-bound').count(), 1)
    assert.equal(await page.locator('.inspector .media-warning').count(), 0)
    const savedRawLength = fs.statSync(statePath).size
    assert.ok(savedRawLength < 100_000, 'state must contain a path, not the video bytes')
    ok(`中文、空格和 # 的路径已成功加载（视频 ${video.videoWidth}×${video.videoHeight}）；存档仅 ${savedRawLength} 字节，不含视频内容`)
    await page.screenshot({ path: path.join(shotsDir, 'persistence-02-media-import.png') })

    console.log('== 4. 关闭窗口前的最后改动通过同步兜底保存 ==')
    await page.locator('#cue-p06').click()
    await page.waitForFunction(
      () => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('节目 06'),
      undefined,
      { timeout: 3000 },
    )
    state = await waitForFileState((s) => s.selectedId === 'p06', 'selected p06')
    await waitForSavedStatus(page, '选中节目 06')
    // Test-only: stretch just the 450 ms autosave timer so this assertion is
    // deterministic even on a slow machine. The production delay is unchanged.
    await page.evaluate(() => {
      const originalSetTimeout = window.setTimeout
      window.setTimeout = function (handler, timeout, ...rest) {
        return originalSetTimeout(handler, timeout === 450 ? 3000 : timeout, ...rest)
      }
    })
    await page.getByPlaceholder('例如：表演：声乐组').fill('表演：校合唱团·压轴')
    // Give React one paint to publish the latest snapshot ref, but stay well inside the 450 ms debounce.
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.equal(program(readJson(statePath), 'p06').performer, '周景行、陈子墨、夏予安、宋知远、江予川、许嘉宁', 'async debounce should not have fired yet')
    assert.equal(await page.locator('[data-save-phase]').getAttribute('data-save-phase'), 'saving')
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    })
    await page.keyboard.press('b')
    assert.equal(await page.locator('.live-readout-pill.is-blackout').count(), 1)
    const closing = app.waitForEvent('close', { timeout: 10000 })
    await page.locator('.window-control--close').click().catch(() => {})
    await closing
    appClosed = true
    await sleep(300)
    state = readJson(statePath)
    assert.equal(program(state, 'p06').performer, '表演：校合唱团·压轴')
    ok('关闭窗口时自动保存防抖尚未触发，改动仍被同步兜底写入；黑屏等现场状态不在存档中')
  } finally {
    if (!appClosed) await app.close().catch(() => {})
  }
  assert.deepEqual(session.errors, [])
  ok('首次会话无渲染进程异常')

  console.log('== 5. 重启恢复：节目单、模板、媒体引用和预览位置 ==')
  session = await launchApp()
  app = session.app
  page = session.page
  appClosed = false
  try {
    assert.equal(session.errors.length, 0)
    assert.equal(await page.locator('.load-notice').count(), 0)
    assert.equal(await page.locator('#cue-p06.is-selected').count(), 1)
    assert.equal(await page.locator('.event-card__title').innerText(), '2027 新年联欢晚会')
    assert.equal(await page.locator('.live-readout-pill.is-blackout').count(), 0)
    assert.match(await page.locator('.live-readout-pill').innerText(), /主视觉/)
    assert.equal(await page.locator('.event-card__subtitle').innerText(), '同心同行 · 共迎新春')
    assert.equal(await page.getByPlaceholder('例如：表演：声乐组').inputValue(), '表演：校合唱团·压轴')
    await waitForSavedStatus(page, '重开读取到上次存档')
    ok('重启后恢复了晚会信息、上次修改的节目 06 表演者与预览位置；大屏回到主视觉，黑屏已复位')

    await page.locator('#cue-p02').click()
    await page.waitForFunction(
      () => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('节目 02'),
      undefined,
      { timeout: 3000 },
    )
    assert.equal(await page.getByPlaceholder('输入节目名称').inputValue(), '新年新说·新编')
    assert.equal(await page.getByPlaceholder('例如：表演：声乐组').inputValue(), '表演：校曲艺社')
    assert.equal(await page.locator('.inspector .segmented--category .segment-button.is-active').innerText().then((t) => t.trim()), '小品')
    assert.equal(await page.locator('.inspector .theme-card.is-active strong').innerText(), '剪纸迎春')
    ok('重启后节目 02 的名称、表演者、品类、模板选择完整恢复')

    await page.locator('#cue-p01').click()
    await page.waitForFunction(
      () => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('节目 01'),
      undefined,
      { timeout: 3000 },
    )
    assert.equal(await page.locator('.inspector .media-card.is-bound').count(), 1)
    assert.match(await page.locator('.inspector .media-card__text strong').innerText(), /晚会 背景 #1\.mp4/)
    await waitForVideo(page, '重启后播放')
    await waitForFileState((s) => s.selectedId === 'p01', 'selected p01 after restore')
    await waitForSavedStatus(page, '重启后选中节目 01')
    assert.deepEqual(program(readJson(statePath), 'p01').media, { path: originalMedia, name: mediaName, kind: 'video' })
    await page.screenshot({ path: path.join(shotsDir, 'persistence-03-restored-media.png') })
    ok('重启后媒体引用仍指向原文件，预览通过自定义协议正常播放（未复制原视频）')

    await closeWindowAndWait(app, page)
    appClosed = true
  } finally {
    if (!appClosed) await app.close().catch(() => {})
  }
  assert.deepEqual(session.errors, [])
  ok('第二次会话无渲染进程异常')

  console.log('== 6. 素材文件丢失：明确提示，不假装能播放，不丢引用，可重新选择 ==')
  fs.renameSync(originalMedia, awayMedia)
  session = await launchApp()
  app = session.app
  page = session.page
  appClosed = false
  try {
    assert.equal(await page.locator('.load-notice').count(), 1)
    const notice = await page.locator('.load-notice').innerText()
    assert.match(notice, /有 1 个背景素材文件找不到/)
    assert.equal(await page.locator('#cue-p01.is-selected').count(), 1)
    assert.match(await page.locator('#cue-p01 .cue-row__source').innerText(), /素材丢失/)
    assert.match(await page.locator('.inspector .media-warning').innerText(), /找不到素材文件/)
    assert.ok((await page.locator('.inspector .media-warning code').getAttribute('title')) === originalMedia)
    assert.equal(await page.locator('.center-panel .media-fallback--missing').count(), 1)
    assert.equal(await page.locator('.center-panel video.media-fill').count(), 0)
    assert.equal(JSON.parse(fs.readFileSync(statePath, 'utf8')).programs[0].media.path, originalMedia)
    ok('重启时主进程检测到文件缺失：出现恢复提示、侧栏“素材丢失”、预览显示找不到素材，引用仍保留')
    await page.screenshot({ path: path.join(shotsDir, 'persistence-04-missing-media.png') })

    fs.renameSync(awayMedia, originalMedia)
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [filePath] })
    }, originalMedia)
    await page.locator('.inspector .secondary-button--full').click()
    await waitForVideo(page, '重新选择后恢复')
    await page.waitForFunction(() => document.querySelector('.inspector .media-warning') === null, undefined, { timeout: 5000 })
    assert.match(await page.locator('#cue-p01 .cue-row__source').innerText(), /现成视频/)
    await waitForFileState((s) => program(s, 'p01').media?.path === originalMedia, 'relinked media')
    await waitForSavedStatus(page, '重新选择文件')
    ok('文件放回后点“重新选择”即可恢复播放，警告消失并再次保存')
  } finally {
    if (!appClosed) await app.close().catch(() => {})
  }
  await sleep(250)
  assert.deepEqual(session.errors, [])
  ok('第三次会话无渲染进程异常')

  console.log('== 7. 主存档损坏：自动从上一份有效备份恢复并隔离坏文件 ==')
  assert.equal(fs.existsSync(backupPath), true, 'backup should exist after multiple saves')
  const backupBefore = readJson(backupPath)
  const corruptBefore = corruptFiles('.corrupt-').length
  fs.writeFileSync(statePath, '{ this is a broken primary', 'utf8')
  session = await launchApp()
  app = session.app
  page = session.page
  appClosed = false
  try {
    const notice = await page.locator('.load-notice').innerText()
    assert.match(notice, /主存档损坏，已从自动备份恢复上次保存的内容/)
    assert.equal(fs.existsSync(statePath), false)
    assert.equal(corruptFiles('.corrupt-').length, corruptBefore + 1)
    const quarantine = corruptFiles('.corrupt-').find((name) => !name.includes('backup'))
    assert.ok(quarantine, 'primary corrupt copy should be kept')
    assert.equal(fs.readFileSync(path.join(userData, quarantine), 'utf8'), '{ this is a broken primary')
    assert.equal(await page.locator('.event-card__title').innerText(), backupBefore.event.title)
    const expectedSelected = backupBefore.selectedId === 'main' ? '#cue-main' : `#cue-${backupBefore.selectedId}.is-selected`
    assert.equal(await page.locator(expectedSelected).count(), 1)
    await waitForSavedStatus(page, '备份恢复后')
    ok(`损坏主存档被隔离为 ${quarantine}；界面恢复到备份内容（选中 ${backupBefore.selectedId}），并有明确提示`)
    await page.screenshot({ path: path.join(shotsDir, 'persistence-05-backup-recovered.png') })

    // Heal by making one more change; primary should be written again.
    await page.locator('#cue-main').click()
    await page.waitForFunction(
      () => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('晚会主视觉'),
      undefined,
      { timeout: 3000 },
    )
    await page.getByPlaceholder('例如：2027.01.01').fill('2027.01.03')
    await waitForFileState((s) => s.event.date === '2027.01.03', 'healed primary')
    assert.equal(fs.existsSync(statePath), true)
    await waitForSavedStatus(page, '备份恢复后继续编辑')
    await closeWindowAndWait(app, page)
    appClosed = true
    ok('从备份恢复后继续编辑，新的主存档重新写入成功')
  } finally {
    if (!appClosed) await app.close().catch(() => {})
  }
  await sleep(250)
  assert.deepEqual(session.errors, [])
  ok('第四次会话无渲染进程异常')

  console.log('== 8. 主存档和备份都损坏：回退示例数据，隔离损坏文件 ==')
  const corruptBefore2 = corruptFiles('.corrupt-').length
  fs.writeFileSync(statePath, '{ broken primary again', 'utf8')
  fs.writeFileSync(backupPath, '{ broken backup again', 'utf8')
  session = await launchApp()
  app = session.app
  page = session.page
  appClosed = false
  try {
    const notice = await page.locator('.load-notice').innerText()
    assert.match(notice, /已损坏且没有可用备份，已恢复为示例内容/)
    assert.equal(await page.locator('.event-card__title').innerText(), '示例班2027元旦晚会')
    assert.equal(await page.locator('#cue-p04.is-selected').count(), 1)
    assert.equal(await page.locator('#cue-p01 .cue-row__source').innerText().then((t) => t.trim()), '模板生成')
    assert.equal(await page.locator('#cue-p02 .cue-row__title').innerText(), '老男孩')
    assert.equal(await page.locator('[data-save-phase]').getAttribute('data-save-phase'), 'idle')
    assert.equal(corruptFiles('.corrupt-').length, corruptBefore2 + 2)
    await page.screenshot({ path: path.join(shotsDir, 'persistence-06-reset-defaults.png') })
    ok('两份存档都损坏时回退新默认 22 个节目并保留损坏副本；不崩溃、不把默认内容自动覆盖坏文件')
  } finally {
    if (!appClosed) await app.close().catch(() => {})
  }
  await sleep(200)
  assert.deepEqual(session.errors, [])
  ok('第五次会话无渲染进程异常')

  console.log(`\nPersistence E2E passed (${passed.length} checks).`)
}

try {
  await main()
} catch (error) {
  console.error('\nPERSISTENCE E2E FAILED:', error)
  process.exitCode = 1
}
