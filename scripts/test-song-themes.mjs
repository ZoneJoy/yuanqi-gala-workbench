import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Nine song-specific templates. Every listed programme must get a distinct
// scene, its own theme card and the shared template watermark.
const cases = [
  ['p02', 'oldboy', '蝉鸣教室', '.oldboy-plane'],
  ['p03', 'fear', '暗夜回响', '.fear-echo-ring'],
  ['p08', 'matsuri', '祭典夜', '.matsuri-torii'],
  ['p11', 'neverleft', '破晓微光', '.neverleft-crane'],
  ['p14', 'redbean', '南国相思', '.redbean-branch'],
  ['p15', 'town', '小镇晚风', '.town-houses'],
  ['p16', 'cosmos', '星际来客', '.cosmos-saucer'],
  ['p19', 'neonlove', '霓虹情书', '.neonlove-heart'],
  ['p20', 'time', '时光星轨', '.time-clock'],
]

const project = path.resolve(import.meta.dirname, '..')
const userData = path.join(project, '.test-user-data', 'song-themes-e2e')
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
  await page.waitForTimeout(250)

  const distinctiveClasses = new Set()
  for (const [id, theme, name, marker] of cases) {
    await page.locator(`#cue-${id}`).click()
    await page.waitForSelector(`.preview-shell .tpl-${theme}`, { timeout: 8000 })
    assert.equal(await page.locator(`.preview-shell .tpl-${theme}`).count(), 1, `${id} scene`)
    assert.equal(await page.locator(`.preview-shell ${marker}`).count() > 0, true, `${id} signature decoration ${marker}`)
    assert.equal(await page.locator('.preview-shell .scene-watermark').count(), 1, `${id} watermark`)
    assert.match(await page.locator('.preview-shell .scene-canvas').getAttribute('aria-label'), new RegExp(`模板背景 · ${theme}$`), `${id} aria`)
    assert.equal(await page.locator('.inspector .theme-card.is-active strong').innerText(), name, `${id} theme card`)
    assert.match(await page.locator('.inspector .theme-card.is-active .theme-card__recommend').innerText(), new RegExp(`专属 ${id.slice(1)}`), `${id} dedicated badge`)
    const cls = await page.locator('.preview-shell .tpl').getAttribute('class')
    assert.ok(cls.includes(`tpl-${theme}`), `${id} class ${cls}`)
    distinctiveClasses.add(theme)
    console.log(`  ✓ ${id} → ${name}（${theme}）专属画面、主题卡与水印就位`)
  }
  assert.equal(distinctiveClasses.size, 9, 'nine distinct scenes')
  await page.locator('#cue-p20').click()
  assert.ok((await page.locator('.preview-shell .tpl-time .star-dot').count()) >= 200, 'Time machine has a dense star field')
  assert.equal(await page.locator('.inspector .theme-card').count(), 14, '5 shared + 9 dedicated theme cards')
  assert.equal(await page.locator('.inspector .theme-card__recommend--dedicated').count(), 9, 'nine dedicated badges')
  assert.deepEqual(errors, [])
  console.log('Song theme E2E passed (9 distinct scenes, dense star field for Time machine).')
} finally {
  await app.close().catch(() => {})
}
