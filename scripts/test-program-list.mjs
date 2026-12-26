import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { _electron as electron } from 'playwright'

// Verifies the real 示例班2027元旦晚会 hand-written programme list entry.
const expected = [
  ['p01', '萱草花', '林小满', 'song', '灯火人间'],
  ['p02', '老男孩', '程星河、许嘉宁、江予川', 'song', '蝉鸣教室'],
  ['p03', '我害怕', '顾南舟', 'song', '暗夜回响'],
  ['p04', 'Fw论六科', '苏明远、沈知夏', 'crosstalk', '茶馆雅韵'],
  ['p05', '像风一样', '顾南舟、陆以安、叶清和', 'song', '星河乐章'],
  ['p06', '待定', '周景行、陈子墨、夏予安、宋知远、江予川、许嘉宁', 'skit', '欢乐剧场'],
  ['p07', '奶龙也要跳舞', '沈知夏、温以宁、唐可欣', 'dance', '欢乐剧场'],
  ['p08', '神のまにまに', '江澈', 'song', '祭典夜'],
  ['p09', '大海', '林景行、白知远', 'song', '星河乐章'],
  ['p10', '2026我们主打一个……', '贺云舟、许言', 'crosstalk', '茶馆雅韵'],
  ['p11', '你从未离去', '白知远', 'song', '破晓微光'],
  ['p12', '敬请期待', '江予川、林景行、顾北辰、许嘉宁、叶清和', 'skit', '欢乐剧场'],
  ['p13', "We don't talk anymore", '苏晚晴', 'song', '星河乐章'],
  ['p14', '红豆', '江予川、苏晚晴', 'song', '南国相思'],
  ['p15', '小镇姑娘', '陈景安', 'song', '小镇晚风'],
  ['p16', '天外来物', '唐予希、谢云舒', 'song', '星际来客'],
  ['p17', 'A Million Dreams', '温书言', 'song', '星河乐章'],
  ['p18', 'Baby', '唐可馨', 'song', '灯火人间'],
  ['p19', '爱爱爱 / 苏丽珍', '陈景安', 'song', '霓虹情书'],
  ['p20', 'Time machine', '许嘉宁、陆星遥', 'song', '时光星轨'],
  ['p21', '童话', '林景行、江予川', 'song', '星河乐章'],
  ['p22', '难忘今宵', '全体合唱', 'song', '灯火人间'],
]
const categoryLabels = { song: '歌曲', crosstalk: '相声', skit: '小品', dance: '舞蹈' }

const project = path.resolve(import.meta.dirname, '..')
const userData = path.join(project, '.test-user-data', 'program-list-e2e')
fs.rmSync(userData, { recursive: true, force: true })
fs.mkdirSync(userData, { recursive: true })
const env = {
  ...process.env,
  YUANQI_USER_DATA_DIR: userData,
  YUANQI_FORCE_SINGLE_SCREEN: '1',
}
delete env.ELECTRON_RUN_AS_NODE

const app = await electron.launch({ args: ['.', '--no-sandbox', '--disable-gpu'], cwd: project, env, timeout: 60000 })
try {
  const page = await app.firstWindow({ timeout: 30000 })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.waitForSelector('.workbench', { timeout: 30000 })
  await page.waitForTimeout(250)

  assert.equal(await page.locator('.cue-row').count(), 22)
  assert.equal(await page.locator('.event-card__title').innerText(), '示例班2027元旦晚会')
  await page.locator('#cue-main').click()
  await page.waitForSelector('.preview-shell .main-title')
  assert.equal(await page.locator('.preview-shell .main-title').innerText(), '示例班2027元旦晚会')
  const meta = (await page.locator('.list-head__meta').innerText()).replace(/\s+/g, ' ')
  assert.ok(meta.includes('歌曲 17') && meta.includes('相声 2') && meta.includes('小品 2') && meta.includes('舞蹈 1'), meta)
  console.log('  ✓ 晚会名与 22 个节目数量正确；分类统计：歌曲17 / 相声2 / 小品2 / 舞蹈1')

  for (const [id, title, performer, category, themeName] of expected) {
    await page.locator(`#cue-${id}`).click()
    await page.waitForFunction(
      (expectedId) => document.querySelector(`#cue-${expectedId}`)?.classList.contains('is-selected'),
      id,
      { timeout: 3000 },
    )
    assert.equal(await page.getByPlaceholder('输入节目名称').inputValue(), title, `${id} title`)
    assert.equal(await page.getByPlaceholder('例如：表演：声乐组').inputValue(), performer, `${id} performer`)
    assert.equal(
      await page.locator('.inspector .segmented--category .segment-button.is-active').innerText().then((t) => t.trim()),
      categoryLabels[category],
      `${id} category`,
    )
    assert.match(await page.locator('.inspector .section-title__hint').last().innerText(), /实时生成/, `${id} source`)
    assert.equal(await page.locator('.inspector .segmented--source .segment-button.is-active').innerText().then((t) => t.trim()), '模板生成', `${id} template source`)
    assert.equal(await page.locator('.inspector .theme-card.is-active strong').innerText(), themeName, `${id} theme`)
    assert.equal(await page.locator('#cue-'+id+' .cue-row__title').innerText(), title)
  }
  console.log('  ✓ 22 个节目逐项核对：标题、表演者、品类、模板主题与默认来源全部正确')

  // 22 alone can be selected as live through the normal 上屏 action.
  await page.locator('#cue-p22').click()
  await page.locator('.cue-primary').click()
  await page.waitForTimeout(250)
  assert.match(await page.locator('.live-readout-pill__item').innerText(), /22/)
  assert.match(await page.locator('.preview-caption .caption-title').innerText(), /难忘今宵/)
  assert.equal(await page.locator('.preview-shell .scene-watermark--lantern').count(), 1)
  assert.deepEqual(errors, [])
  console.log('  ✓ 第 22 个《难忘今宵》（全体合唱）可正常选中并上屏，灯火人间模板与主视觉同款水印正常')
  console.log('Program list E2E passed (22 programmes).')
} finally {
  await app.close().catch(() => {})
}
