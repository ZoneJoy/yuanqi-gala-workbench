import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Insert a new cue in the middle, move it up/down, check boundary buttons,
// continuous renumbering and persistence after reload.
const project = path.resolve(import.meta.dirname, '..')
const userData = path.join(project, '.test-user-data', 'program-order-e2e')
fs.rmSync(userData, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
const statePath = path.join(userData, 'gala-state.json')
const env = { ...process.env, YUANQI_USER_DATA_DIR: userData, YUANQI_FORCE_SINGLE_SCREEN: '1' }
delete env.ELECTRON_RUN_AS_NODE

async function launch() {
  const app = await electron.launch({ args: ['.', '--no-sandbox', '--disable-gpu'], cwd: project, env, timeout: 60000 })
  const page = await app.firstWindow({ timeout: 30000 })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.waitForSelector('.workbench', { timeout: 30000 })
  await page.waitForTimeout(250)
  return { app, page, errors }
}

async function rowIds(page) {
  return page.locator('.cue-row').evaluateAll((els) => els.map((el) => el.id.replace(/^cue-/, '')))
}

async function rowNumbers(page) {
  return page.locator('.cue-row .cue-row__number').allInnerTexts()
}

async function waitForState(predicate, label) {
  for (let i = 0; i < 140; i += 1) {
    try {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'))
      if (predicate(state)) return state
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for saved order state: ${label}`)
}

let session = await launch()
try {
  const { page, errors } = session
  assert.equal(await page.locator('.cue-row').count(), 22)
  // Insert after p08 (the middle) — not at the end.
  await page.locator('#cue-p08').click()
  await page.waitForFunction(() => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('节目 08'))
  assert.equal(await page.locator('.insert-after-button').isDisabled(), false)
  await page.locator('.insert-after-button').click()
  await page.waitForSelector('#cue-p23.is-selected')
  assert.equal(await page.locator('.cue-row').count(), 23)
  let ids = await rowIds(page)
  assert.equal(ids.indexOf('p23'), 8)
  assert.equal(ids[7], 'p08')
  assert.equal(ids[9], 'p09')
  let numbers = await rowNumbers(page)
  assert.equal(numbers[7], '08')
  assert.equal(numbers[8], '09')
  assert.equal(numbers[9], '10')
  assert.equal(await page.getByPlaceholder('输入节目名称').inputValue(), '新节目')
  assert.equal(await page.locator('.inspector .segmented--category .segment-button.is-active').innerText().then((t) => t.trim()), '歌曲')
  assert.equal(await page.locator('.inspector .theme-card.is-active strong').innerText(), '星河乐章')
  let saved = await waitForState(
    (s) => s.programListVersion === 2 && s.programs.length === 23 && s.programs[7].id === 'p08' && s.programs[8].id === 'p23' && s.programs[9].id === 'p09' && s.selectedId === 'p23',
    'insert p23 after p08',
  )
  assert.equal(saved.programs[8].title, '新节目')
  assert.equal(saved.programs[8].theme, 'star')
  assert.equal(saved.programs[8].source, 'template')
  console.log('  ✓ 选中 p08 点“在此节目后插入新节目”：p23 插在 p08 和 p09 之间成为第 09 位，原 p09 顺延到第 10 位，自动选中并保存')

  await page.getByPlaceholder('输入节目名称').fill('插入的节目')
  await page.waitForTimeout(180)

  // Move up once: p23 is now before p08, number 08.
  await page.locator('.order-button--up').click()
  await page.waitForFunction(() => [...document.querySelectorAll('.cue-row')].findIndex((el) => el.id === 'cue-p23') === 7)
  ids = await rowIds(page)
  assert.equal(ids[7], 'p23')
  assert.equal(ids[8], 'p08')
  assert.equal(ids[9], 'p09')
  numbers = await rowNumbers(page)
  assert.equal(numbers[7], '08')
  assert.equal(numbers[8], '09')
  assert.equal(numbers[9], '10')
  assert.equal(await page.locator('#cue-p23.is-selected').count(), 1)
  saved = await waitForState(
    (s) => s.programs[7].id === 'p23' && s.programs[8].id === 'p08' && s.programs[7].title === '插入的节目',
    'move p23 up',
  )
  console.log('  ✓ 点上移：新节目与 p08 交换位置并自动重编号，选中状态不变，顺序写入存档')

  // Move down one step: back between p07 and p08.
  await page.locator('.order-button--down').click()
  await page.waitForFunction(() => [...document.querySelectorAll('.cue-row')].findIndex((el) => el.id === 'cue-p23') === 8)
  ids = await rowIds(page)
  assert.equal(ids[7], 'p08')
  assert.equal(ids[8], 'p23')
  assert.equal(ids[9], 'p09')
  numbers = await rowNumbers(page)
  assert.deepEqual(numbers, Array.from({ length: 23 }, (_, i) => String(i + 1).padStart(2, '0')))
  saved = await waitForState(
    (s) => s.programs[8].id === 'p23' && s.programs[8].title === '插入的节目' && s.selectedId === 'p23',
    'move p23 down',
  )
  console.log('  ✓ 点下移：新节目回到 p08 之后；节目编号仍连续 01–23')

  // Boundaries: first cannot move up, last cannot move down.
  await page.locator('#cue-p01').click()
  await page.waitForFunction(() => document.querySelector('#cue-p01.is-selected') !== null)
  assert.equal(await page.locator('.order-button--up').isDisabled(), true)
  assert.equal(await page.locator('.order-button--down').isDisabled(), false)
  await page.locator('#cue-p22').click()
  await page.waitForFunction(() => document.querySelector('#cue-p22.is-selected') !== null)
  assert.equal(await page.locator('.order-button--up').isDisabled(), false)
  assert.equal(await page.locator('.order-button--down').isDisabled(), true)
  assert.equal(await page.locator('#cue-p22 .cue-row__number').innerText(), '23')
  await waitForState((s) => s.selectedId === 'p22', 'select p22 before reload')
  console.log('  ✓ 首个节目的“上移”与最后一个节目的“下移”自动置灰，不会移出范围')

  assert.deepEqual(errors, [])
  await session.app.close()
  session = null

  // Reload: inserted title, position and sequence persist.
  session = await launch()
  const page2 = session.page
  assert.equal(await page2.locator('.cue-row').count(), 23)
  ids = await rowIds(page2)
  assert.equal(ids[7], 'p08')
  assert.equal(ids[8], 'p23')
  assert.equal(ids[9], 'p09')
  numbers = await rowNumbers(page2)
  assert.equal(numbers[7], '08')
  assert.equal(numbers[8], '09')
  assert.equal(numbers[9], '10')
  assert.equal(numbers[22], '23')
  assert.equal(await page2.locator('#cue-p22.is-selected').count(), 1)
  await page2.locator('#cue-p23').click()
  await page2.waitForFunction(() => document.querySelector('#cue-p23.is-selected') !== null)
  assert.equal(await page2.getByPlaceholder('输入节目名称').inputValue(), '插入的节目')
  assert.equal(await page2.locator('.inspector .theme-card.is-active strong').innerText(), '星河乐章')
  assert.deepEqual(session.errors, [])
  console.log('  ✓ 重启后插入位置、标题、模板和连续编号全部恢复')
  console.log('Program insert/order E2E passed.')
} finally {
  await session?.app.close().catch(() => {})
}
