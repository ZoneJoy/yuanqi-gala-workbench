import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

const project = path.resolve(import.meta.dirname, '..')
const userData = path.join(project, '.test-user-data', 'browser-fallback')
fs.rmSync(userData, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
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
let fallback = null
try {
  const mainPage = await app.firstWindow({ timeout: 30000 })
  await mainPage.waitForSelector('.workbench', { timeout: 30000 })

  const windowPromise = app.waitForEvent('window')
  const createdId = await app.evaluate(async ({ BrowserWindow }, indexPath) => {
    const window = new BrowserWindow({
      width: 1600,
      height: 1000,
      show: false,
      webPreferences: {
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      },
    })
    await window.loadFile(indexPath)
    return window.id
  }, path.join(project, 'dist', 'index.html'))
  fallback = await windowPromise
  const errors = []
  fallback.on('pageerror', (error) => errors.push(String(error)))
  await fallback.waitForSelector('.workbench', { timeout: 20000 })

  assert.equal(
    await fallback.evaluate(() => typeof window.yuanqiDesktop),
    'undefined',
    'fallback window must not receive the desktop bridge',
  )
  assert.equal(await fallback.locator('.cue-row').count(), 22)
  assert.equal(await fallback.locator('[data-save-phase]').count(), 0)
  assert.equal(await fallback.locator('.demo-badge').isVisible(), true)
  assert.equal(await fallback.locator('.app-shell.is-desktop').count(), 0)

  await fallback.locator('#cue-main').click()
  await fallback.getByPlaceholder('例如：2027 元旦晚会').fill('浏览器备用版临时标题')
  assert.equal(await fallback.locator('.event-card__title').innerText(), '浏览器备用版临时标题')
  assert.equal(fs.existsSync(path.join(userData, 'gala-state.json')), false)

  await fallback.locator('.topbar-help').click()
  await fallback.waitForSelector('.help-modal')
  assert.match(await fallback.locator('.help-modal__foot').innerText(), /浏览器备用版不保存修改/)
  assert.deepEqual(errors, [])
  console.log(`Browser fallback passed: no preload bridge, 22 cues, in-memory editing only (window ${createdId}).`)
} finally {
  await app.close().catch(() => {})
}
