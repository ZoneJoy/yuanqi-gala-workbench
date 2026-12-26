import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { createGalaStore, sanitizePersistedState } = require('../electron/gala-store.cjs')

const project = path.resolve(import.meta.dirname, '..')
const base = path.join(project, '.test-user-data', 'store-unit')
fs.rmSync(base, { recursive: true, force: true })
fs.mkdirSync(base, { recursive: true })

function makeState(title = '测试晚会') {
  return {
    schemaVersion: 1,
    event: { title, subtitle: '副标题', date: '2027.01.01' },
    selectedId: 'p01',
    programs: Array.from({ length: 22 }, (_, index) => {
      const id = `p${String(index + 1).padStart(2, '0')}`
      return {
        id,
        title: `节目 ${index + 1}`,
        performer: '表演：测试组',
        category: index === 1 ? 'crosstalk' : 'song',
        theme: index === 1 ? 'tea' : 'star',
        source: 'template',
        externalDemo: null,
        media: null,
      }
    }),
  }
}

function sortedJsonFiles(dir) {
  return fs.readdirSync(dir).sort()
}

// 1. Fresh store is empty and defaults are reported, not an error.
{
  const store = createGalaStore({ userDataDir: path.join(base, 'fresh') })
  const loaded = store.load()
  assert.equal(loaded.ok, true)
  assert.equal(loaded.source, 'none')
  assert.equal(loaded.state, null)
  assert.equal(loaded.savedAt, null)
  assert.deepEqual(loaded.missingMediaIds, [])
}

// 2. Save -> atomic primary; second save rotates previous valid primary to backup.
{
  const dir = path.join(base, 'lifecycle')
  const store = createGalaStore({ userDataDir: dir })
  const first = store.save(makeState('第一版'))
  assert.equal(first.ok, true)
  assert.ok(!Number.isNaN(Date.parse(first.savedAt)))
  assert.equal(fs.existsSync(store.paths.statePath), true)
  assert.equal(fs.existsSync(store.paths.backupPath), false)
  assert.equal(fs.existsSync(store.paths.statePath + '.tmp'), false)

  const second = store.save(makeState('第二版'))
  assert.equal(second.ok, true)
  assert.equal(JSON.parse(fs.readFileSync(store.paths.statePath, 'utf8')).event.title, '第二版')
  assert.equal(JSON.parse(fs.readFileSync(store.paths.backupPath, 'utf8')).event.title, '第一版')

  const third = store.save(makeState('第三版'))
  assert.equal(third.ok, true)
  assert.equal(JSON.parse(fs.readFileSync(store.paths.statePath, 'utf8')).event.title, '第三版')
  assert.equal(JSON.parse(fs.readFileSync(store.paths.backupPath, 'utf8')).event.title, '第二版')

  const loaded = store.load()
  assert.equal(loaded.source, 'primary')
  assert.equal(loaded.state.event.title, '第三版')
  assert.equal(loaded.savedAt, third.savedAt)
}

// 3. Invalid writes are rejected and never clobber the good primary.
{
  const dir = path.join(base, 'invalid-save')
  const store = createGalaStore({ userDataDir: dir })
  store.save(makeState('好版本'))
  const bad = makeState('坏版本')
  bad.programs[0].title = 'x'.repeat(29)
  const result = store.save(bad)
  assert.equal(result.ok, false)
  assert.match(result.error, /格式/)
  assert.equal(JSON.parse(fs.readFileSync(store.paths.statePath, 'utf8')).event.title, '好版本')
  assert.equal(sanitizePersistedState({ ...makeState(), schemaVersion: 2 }), null)
  assert.equal(sanitizePersistedState({ ...makeState(), programs: [] }), null)
  assert.equal(sanitizePersistedState({ ...makeState(), programs: makeState().programs.slice(1) }), null)
  // A save written by the previous 20-programme version is still accepted;
  // the renderer fills in the two new trailing programme defaults.
  const legacyState = { ...makeState(), programs: makeState().programs.slice(0, 20) }
  const acceptedLegacy = sanitizePersistedState(legacyState)
  assert.equal(acceptedLegacy.programs.length, 20)
}

// 4. Corrupt primary recovers from the previous good backup; the bad file is quarantined.
{
  const dir = path.join(base, 'backup-recovery')
  const store = createGalaStore({ userDataDir: dir })
  store.save(makeState('上一版'))
  store.save(makeState('当前版'))
  fs.writeFileSync(store.paths.statePath, '{ not valid json', 'utf8')

  const loaded = store.load()
  assert.equal(loaded.ok, true)
  assert.equal(loaded.source, 'backup')
  assert.equal(loaded.state.event.title, '上一版')
  assert.match(loaded.message, /主存档损坏/)
  assert.equal(fs.existsSync(store.paths.statePath), false)
  assert.equal(loaded.quarantined.length, 1)
  assert.equal(fs.existsSync(loaded.quarantined[0]), true)
  assert.equal(fs.readFileSync(loaded.quarantined[0], 'utf8'), '{ not valid json')

  // A next save heals the primary and must not overwrite the good backup with junk.
  const healed = store.save(makeState('修复版'))
  assert.equal(healed.ok, true)
  assert.equal(store.load().source, 'primary')
  assert.equal(JSON.parse(fs.readFileSync(store.paths.backupPath, 'utf8')).event.title, '上一版')
}

// 5. Both files broken -> reset result, both quarantined; no exception.
{
  const dir = path.join(base, 'both-broken')
  const store = createGalaStore({ userDataDir: dir })
  store.save(makeState('曾经正常'))
  fs.writeFileSync(store.paths.statePath, '{ broken primary', 'utf8')
  fs.writeFileSync(store.paths.backupPath, '{ broken backup', 'utf8')
  const loaded = store.load()
  assert.equal(loaded.ok, true)
  assert.equal(loaded.source, 'reset')
  assert.equal(loaded.state, null)
  assert.match(loaded.message, /没有可用备份/)
  assert.equal(loaded.quarantined.length, 2)
  for (const file of loaded.quarantined) assert.equal(fs.existsSync(file), true)
  assert.deepEqual(
    sortedJsonFiles(dir).filter((name) => name.includes('.corrupt-')).length,
    2,
  )
}

// 6. A media reference is kept even when the file is missing; present files are found.
{
  const dir = path.join(base, 'media-check')
  const store = createGalaStore({ userDataDir: dir })
  const mediaDir = path.join(base, 'media')
  fs.mkdirSync(mediaDir, { recursive: true })
  const mediaPath = path.join(mediaDir, '背景 视频 #1.mp4')
  fs.copyFileSync(path.join(project, 'fixtures', 'sample-flower.mp4'), mediaPath)

  const state = makeState('带媒体的晚会')
  state.programs[0].source = 'external'
  state.programs[0].media = { path: mediaPath, name: path.basename(mediaPath), kind: 'video' }
  assert.equal(store.save(state).ok, true)
  assert.deepEqual(store.load().missingMediaIds, [])

  const away = `${mediaPath}.away`
  fs.renameSync(mediaPath, away)
  const loaded = store.load()
  assert.deepEqual(loaded.missingMediaIds, ['p01'])
  assert.equal(loaded.state.programs[0].media.path, mediaPath)
  assert.equal(JSON.parse(fs.readFileSync(store.paths.statePath, 'utf8')).programs[0].media.path, mediaPath)
  fs.renameSync(away, mediaPath)
  assert.deepEqual(store.load().missingMediaIds, [])
}

console.log('gala-store unit tests: all passed')
