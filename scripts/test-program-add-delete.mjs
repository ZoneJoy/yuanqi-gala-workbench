import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Add / delete programme entries, automatic renumbering, live fallback,
// persistence under the new variable-length list marker, and reload.
const project = path.resolve(import.meta.dirname, '..')
const userData = path.join(project, '.test-user-data', 'program-add-delete-e2e')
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

async function waitForState(predicate, label) {
  for (let i = 0; i < 140; i += 1) {
    try {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'))
      if (predicate(state)) return state
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for saved state: ${label}`)
}

async function rowNumbers(page) {
  return page.locator('.cue-row .cue-row__number').allInnerTexts()
}

let session = await launch()
try {
  const { page } = session
  assert.equal(await page.locator('.cue-row').count(), 22)
  assert.equal(await page.locator('.add-program-button').isDisabled(), false)

  // Add at the end: new id p23, defaults to a template-generated song.
  await page.locator('.add-program-button').click()
  await page.waitForSelector('#cue-p23.is-selected')
  assert.equal(await page.locator('.cue-row').count(), 23)
  assert.equal(await page.locator('.list-count').innerText(), '23')
  assert.equal(await page.getByPlaceholder('输入节目名称').inputValue(), '新节目')
  assert.equal(await page.getByPlaceholder('例如：表演：声乐组').inputValue(), '')
  assert.equal(await page.locator('.inspector .segmented--category .segment-button.is-active').innerText().then((t) => t.trim()), '歌曲')
  assert.equal(await page.locator('.inspector .segmented--source .segment-button.is-active').innerText().then((t) => t.trim()), '模板生成')
  assert.equal(await page.locator('.inspector .theme-card.is-active strong').innerText(), '星河乐章')
  assert.equal(await page.locator('#cue-p23 .cue-row__number').innerText(), '23')
  assert.match(await page.locator('.list-head__meta').innerText(), /歌曲 18/)
  let saved = await waitForState(
    (s) => s.programListVersion === 2 && s.programs.length === 23 && s.programs.at(-1).id === 'p23' && s.selectedId === 'p23',
    'added p23',
  )
  assert.equal(saved.programs.at(-1).title, '新节目')
  assert.equal(saved.programs.at(-1).titleFont, 'auto')
  assert.equal(saved.programs.at(-1).performerFont, 'auto')
  console.log('  ✓ 点击“添加节目”：末尾新增 p23《新节目》，默认歌曲/星河乐章/模板生成，自动选中并保存，计数 23')

  // Edit the new entry to prove it is a normal editable programme.
  await page.getByPlaceholder('输入节目名称').fill('新加节目')
  await page.getByPlaceholder('例如：表演：声乐组').fill('测试演员')
  await page.locator('.inspector .segmented--category .segment-button').filter({ hasText: '舞蹈' }).click()
  await page.waitForTimeout(220)
  await waitForState(
    (s) => {
      const p = s.programs.at(-1)
      return p.id === 'p23' && p.title === '新加节目' && p.performer === '测试演员' && p.category === 'dance'
    },
    'edited p23',
  )
  assert.equal(await page.locator('#cue-p23 .cue-row__title').innerText(), '新加节目')
  console.log('  ✓ 新增节目和原有节目一样可改标题、表演者、品类并自动保存')

  // Delete the live middle programme p05. Confirm dialog must be accepted.
  await page.locator('#cue-p05').click()
  await page.waitForFunction(() => document.querySelector('.inspector .inspector-eyebrow')?.textContent?.includes('节目 05'))
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.querySelector('.live-readout-pill__item')?.textContent?.includes('05'))
  assert.equal(await page.locator('.live-readout-pill__item').count(), 1)
  let dialogMessage = ''
  page.once('dialog', async (dialog) => {
    dialogMessage = dialog.message()
    await dialog.accept()
  })
  await page.locator('.danger-button').click()
  await page.waitForFunction(() => document.querySelectorAll('.cue-row').length === 22)
  assert.match(dialogMessage, /确定删除节目 05/)
  assert.match(dialogMessage, /不能撤销/)
  assert.equal(await page.locator('#cue-p05').count(), 0)
  assert.equal(await page.locator('#cue-p06.is-selected').count(), 1)
  assert.equal(await page.locator('.preview-caption .caption-title').innerText(), '待定')
  assert.match(await page.locator('.live-readout-pill__item').innerText(), /主视觉/)
  assert.equal(await page.locator('.live-readout-pill.is-paused').count(), 0)
  const numbers = await rowNumbers(page)
  assert.equal(numbers.length, 22)
  assert.deepEqual(numbers, Array.from({ length: 22 }, (_, i) => String(i + 1).padStart(2, '0')))
  assert.equal(await page.locator('#cue-p06 .cue-row__number').innerText(), '05')
  assert.equal(await page.locator('#cue-p22 .cue-row__number').innerText(), '21')
  assert.equal(await page.locator('#cue-p23 .cue-row__number').innerText(), '22')
  assert.equal(await page.locator('.list-count').innerText(), '22')
  assert.match(await page.locator('.list-head__meta').innerText(), /歌曲 16/)
  assert.match(await page.locator('.list-head__meta').innerText(), /舞蹈 2/)
  saved = await waitForState(
    (s) => s.programListVersion === 2 && s.programs.length === 22 && s.programs.every((p) => p.id !== 'p05') && s.programs.at(-1).id === 'p23' && s.selectedId === 'p06',
    'deleted p05',
  )
  assert.equal(saved.programs.some((p) => p.id === 'p05'), false)
  assert.equal(saved.programs.find((p) => p.id === 'p23').title, '新加节目')
  console.log('  ✓ 删除正在上屏的 p05：确认后从列表移除，p06…p23 自动前移重编号，上屏回到主视觉，选中后一个节目，计数/分类与存档同步')

  // Cancel must not delete.
  page.once('dialog', async (dialog) => { await dialog.dismiss() })
  await page.locator('.danger-button').click()
  await page.waitForTimeout(200)
  assert.equal(await page.locator('.cue-row').count(), 22)
  assert.equal(await page.locator('#cue-p06.is-selected').count(), 1)
  console.log('  ✓ 删除确认框点取消不会改动节目单')

  assert.deepEqual(session.errors, [])
  await session.app.close()
  session = null

  // Reopen: deleted/added order and numbering survive. Add again gets p24.
  session = await launch()
  const page2 = session.page
  assert.equal(await page2.locator('.cue-row').count(), 22)
  assert.equal(await page2.locator('#cue-p05').count(), 0)
  assert.equal(await page2.locator('#cue-p06.is-selected').count(), 1)
  assert.equal(await page2.locator('#cue-p06 .cue-row__number').innerText(), '05')
  assert.equal(await page2.locator('#cue-p23 .cue-row__number').innerText(), '22')
  assert.equal(await page2.locator('#cue-p23 .cue-row__title').innerText(), '新加节目')
  await page2.locator('#cue-p23').click()
  await page2.waitForFunction(() => document.querySelector('#cue-p23')?.classList.contains('is-selected'))
  assert.equal(await page2.locator('.inspector .theme-card.is-active strong').innerText(), '星河乐章')
  assert.equal(await page2.locator('.inspector .segmented--category .segment-button.is-active').innerText().then((t) => t.trim()), '舞蹈')
  await page2.locator('.add-program-button').click()
  await page2.waitForSelector('#cue-p24.is-selected')
  assert.equal(await page2.locator('.cue-row').count(), 23)
  assert.equal(await page2.locator('#cue-p24 .cue-row__number').innerText(), '23')
  await waitForState(
    (s) => s.programs.length === 23 && s.programs.at(-1).id === 'p24' && s.selectedId === 'p24',
    'added p24 after reopen',
  )
  console.log('  ✓ 重启后增删结果、顺序与原 p23 内容全部恢复；再次添加得到 p24，旧 id 不重复、编号连续')
  assert.deepEqual(session.errors, [])
  console.log('Program add/delete E2E passed.')
} finally {
  await session?.app.close().catch(() => {})
}
