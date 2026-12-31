'use strict'

/**
 * Persistent store for the gala workbench.
 *
 * The renderer never touches the filesystem directly. It sends a plain,
 * validated snapshot over IPC and this module writes it atomically into the
 * Electron userData directory. One previous good snapshot is kept as backup.
 */

const fs = require('node:fs')
const path = require('node:path')

const SCHEMA_VERSION = 1
const STATE_FILE = 'gala-state.json'
const BACKUP_FILE = 'gala-state.backup.json'
const STATE_TMP_FILE = 'gala-state.json.tmp'
const BACKUP_TMP_FILE = 'gala-state.backup.json.tmp'

const CATEGORIES = new Set(['song', 'crosstalk', 'skit', 'dance', 'ceremony'])
const PROGRAM_THEMES = new Set([
  'star',
  'lantern',
  'tea',
  'joy',
  'paper',
  'daylily',
  'flag',
  'monitor',
  'teacher',
  'ferrari',
  'oldboy',
  'fear',
  'matsuri',
  'neverleft',
  'redbean',
  'town',
  'cosmos',
  'neonlove',
  'time',
])
const SOURCES = new Set(['template', 'external', 'none'])
const MEDIA_KINDS = new Set(['video', 'image'])
const TITLE_FONTS = new Set(['auto', 'serif', 'kai', 'sans'])
const TITLE_SCALE_MIN = 70
const TITLE_SCALE_MAX = 130
const TITLE_OFFSET_MIN = -1200
const TITLE_OFFSET_MAX = 1200
const EXTRA_LAYER_IDS = ['topbar', 'kicker', 'footer', 'watermark']
const EXTRA_LAYER_SCALE_MIN = 50
const EXTRA_LAYER_SCALE_MAX = 160
const PROGRAM_IDS = Array.from(
  { length: 22 },
  (_, index) => `p${String(index + 1).padStart(2, '0')}`,
)
// v1 saves made before the real programme list have the first 20 ids only.
// Loading one of those is valid; the renderer merges the two new defaults.
const LEGACY_PROGRAM_IDS = PROGRAM_IDS.slice(0, 20)
const PROGRAM_ID_SET = new Set(PROGRAM_IDS)
const MAX_PROGRAMS = 99
const DYNAMIC_PROGRAM_ID = /^p\d{2,4}$/

const LIMITS = {
  eventTitle: 26,
  eventSubtitle: 36,
  eventDate: 20,
  programTitle: 28,
  performer: 30,
  musicTitle: 60,
  musicArtist: 60,
  mediaPath: 32767,
  mediaName: 512,
}

function isPlainObject(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  )
}

function isBoundedString(value, maxLength) {
  return typeof value === 'string' && value.length <= maxLength
}

function isExternalDemo(value) {
  return (
    value === null ||
    (Number.isInteger(value) && value >= 0 && value <= 2)
  )
}

function titleNumberOr(value, fallback, min, max) {
  if (value === undefined || value === null) return fallback
  if (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  ) {
    return value
  }
  return null
}

function sanitizeMedia(value) {
  if (value === null) return { ok: true, value: null }
  if (!isPlainObject(value)) return { ok: false }
  if (!isBoundedString(value.path, LIMITS.mediaPath)) return { ok: false }
  if (value.path.length === 0 || value.path.includes('\u0000')) {
    return { ok: false }
  }
  if (
    !isBoundedString(value.name, LIMITS.mediaName) ||
    value.name.length === 0
  ) {
    return { ok: false }
  }
  if (!MEDIA_KINDS.has(value.kind)) return { ok: false }
  return {
    ok: true,
    value: { path: value.path, name: value.name, kind: value.kind },
  }
}

/**
 * Validate and clone a state snapshot. Returns null when the persisted format
 * is not one this version can trust. Extra unknown properties are dropped.
 */
function sanitizePersistedState(value) {
  if (!isPlainObject(value)) return null
  if (value.schemaVersion !== SCHEMA_VERSION) return null

  const rawEvent = value.event
  if (!isPlainObject(rawEvent)) return null
  if (
    !isBoundedString(rawEvent.title, LIMITS.eventTitle) ||
    !isBoundedString(rawEvent.subtitle, LIMITS.eventSubtitle) ||
    !isBoundedString(rawEvent.date, LIMITS.eventDate)
  ) {
    return null
  }

  const isVariableList = value.programListVersion === 2
  if (
    value.programListVersion !== undefined &&
    value.programListVersion !== null &&
    value.programListVersion !== 2
  ) {
    return null
  }
  if (!Array.isArray(value.programs)) return null
  if (isVariableList) {
    if (value.programs.length > MAX_PROGRAMS) return null
  } else if (
    value.programs.length !== PROGRAM_IDS.length &&
    value.programs.length !== LEGACY_PROGRAM_IDS.length
  ) {
    return null
  }
  const expectedProgramIds = isVariableList
    ? null
    : value.programs.length === LEGACY_PROGRAM_IDS.length
      ? LEGACY_PROGRAM_IDS
      : PROGRAM_IDS

  const seen = new Set()
  const programs = []

  for (const raw of value.programs) {
    if (!isPlainObject(raw)) return null
    if (typeof raw.id !== 'string') return null
    if (isVariableList) {
      if (!DYNAMIC_PROGRAM_ID.test(raw.id)) return null
    } else if (!PROGRAM_ID_SET.has(raw.id)) {
      return null
    }
    if (seen.has(raw.id)) return null
    seen.add(raw.id)

    if (
      !isBoundedString(raw.title, LIMITS.programTitle) ||
      !isBoundedString(raw.performer, LIMITS.performer)
    ) {
      return null
    }
    if (!CATEGORIES.has(raw.category)) return null
    if (!PROGRAM_THEMES.has(raw.theme)) return null
    if (!SOURCES.has(raw.source)) return null
    if (!isExternalDemo(raw.externalDemo)) return null

    const media = sanitizeMedia(raw.media)
    if (!media.ok) return null
    const musicTitle =
      raw.musicTitle === undefined || raw.musicTitle === null ? '' : raw.musicTitle
    const musicArtist =
      raw.musicArtist === undefined || raw.musicArtist === null ? '' : raw.musicArtist
    if (
      !isBoundedString(musicTitle, LIMITS.musicTitle) ||
      !isBoundedString(musicArtist, LIMITS.musicArtist)
    ) {
      return null
    }
    const titleFont =
      raw.titleFont === undefined || raw.titleFont === null ? 'auto' : raw.titleFont
    if (!TITLE_FONTS.has(titleFont)) return null
    const titleScale = titleNumberOr(
      raw.titleScale,
      100,
      TITLE_SCALE_MIN,
      TITLE_SCALE_MAX,
    )
    const titleOffsetX = titleNumberOr(
      raw.titleOffsetX,
      0,
      TITLE_OFFSET_MIN,
      TITLE_OFFSET_MAX,
    )
    const titleOffsetY = titleNumberOr(
      raw.titleOffsetY,
      0,
      TITLE_OFFSET_MIN,
      TITLE_OFFSET_MAX,
    )
    if (
      titleScale === null ||
      titleOffsetX === null ||
      titleOffsetY === null
    ) {
      return null
    }
    const performerFont =
      raw.performerFont === undefined || raw.performerFont === null
        ? 'auto'
        : raw.performerFont
    if (!TITLE_FONTS.has(performerFont)) return null
    const performerScale = titleNumberOr(
      raw.performerScale,
      100,
      TITLE_SCALE_MIN,
      TITLE_SCALE_MAX,
    )
    const performerOffsetX = titleNumberOr(
      raw.performerOffsetX,
      0,
      TITLE_OFFSET_MIN,
      TITLE_OFFSET_MAX,
    )
    const performerOffsetY = titleNumberOr(
      raw.performerOffsetY,
      0,
      TITLE_OFFSET_MIN,
      TITLE_OFFSET_MAX,
    )
    if (
      performerScale === null ||
      performerOffsetX === null ||
      performerOffsetY === null
    ) {
      return null
    }
    const layerStyles = {}
    if (raw.layerStyles !== undefined && raw.layerStyles !== null) {
      if (!isPlainObject(raw.layerStyles)) return null
      for (const key of Object.keys(raw.layerStyles)) {
        if (!EXTRA_LAYER_IDS.includes(key)) return null
      }
      for (const role of EXTRA_LAYER_IDS) {
        const rawLayer = raw.layerStyles[role]
        if (rawLayer === undefined || rawLayer === null) continue
        if (!isPlainObject(rawLayer)) return null
        const font = rawLayer.font === undefined || rawLayer.font === null ? 'auto' : rawLayer.font
        if (!TITLE_FONTS.has(font)) return null
        const scale = titleNumberOr(rawLayer.scale, 100, EXTRA_LAYER_SCALE_MIN, EXTRA_LAYER_SCALE_MAX)
        const offsetX = titleNumberOr(rawLayer.offsetX, 0, TITLE_OFFSET_MIN, TITLE_OFFSET_MAX)
        const offsetY = titleNumberOr(rawLayer.offsetY, 0, TITLE_OFFSET_MIN, TITLE_OFFSET_MAX)
        if (scale === null || offsetX === null || offsetY === null) return null
        layerStyles[role] = { font, scale, offsetX, offsetY }
      }
    }

    programs.push({
      id: raw.id,
      title: raw.title,
      performer: raw.performer,
      category: raw.category,
      theme: raw.theme,
      source: raw.source,
      externalDemo: raw.externalDemo,
      media: media.value,
      musicTitle,
      musicArtist,
      titleFont,
      titleScale,
      titleOffsetX,
      titleOffsetY,
      performerFont,
      performerScale,
      performerOffsetX,
      performerOffsetY,
      layerStyles,
    })
  }

  if (expectedProgramIds) {
    if (seen.size !== expectedProgramIds.length) return null
    if (!expectedProgramIds.every((id) => seen.has(id))) return null
  }
  if (
    typeof value.selectedId !== 'string' ||
    (value.selectedId !== 'main' && !seen.has(value.selectedId))
  ) {
    return null
  }

  const savedAt =
    typeof value.savedAt === 'string' &&
    Number.isFinite(Date.parse(value.savedAt))
      ? value.savedAt
      : null

  return {
    schemaVersion: SCHEMA_VERSION,
    ...(isVariableList ? { programListVersion: 2 } : {}),
    savedAt,
    event: {
      title: rawEvent.title,
      subtitle: rawEvent.subtitle,
      date: rawEvent.date,
    },
    programs,
    selectedId: value.selectedId,
  }
}

function describeFsError(error) {
  const code = error && typeof error.code === 'string' ? error.code : ''
  if (code === 'EACCES' || code === 'EPERM') return '没有写入存档的权限'
  if (code === 'ENOSPC') return '磁盘空间不足'
  if (code === 'EROFS') return '存档所在磁盘不可写'
  if (code === 'EBUSY') return '存档文件正被其他程序占用'
  return error && error.message ? error.message : '未知文件错误'
}

function createGalaStore({ userDataDir, now = () => new Date() }) {
  if (typeof userDataDir !== 'string' || !userDataDir) {
    throw new Error('createGalaStore requires userDataDir')
  }

  const statePath = path.join(userDataDir, STATE_FILE)
  const backupPath = path.join(userDataDir, BACKUP_FILE)
  const stateTmpPath = path.join(userDataDir, STATE_TMP_FILE)
  const backupTmpPath = path.join(userDataDir, BACKUP_TMP_FILE)

  const userDataPaths = { userDataDir, statePath, backupPath }

  function inspectFile(filePath) {
    let raw
    try {
      raw = fs.readFileSync(filePath, 'utf8')
    } catch (error) {
      if (error && error.code === 'ENOENT') return { status: 'missing' }
      return {
        status: 'unreadable',
        detail: describeFsError(error),
      }
    }

    let parsed
    try {
      parsed = JSON.parse(raw.replace(/^\uFEFF/, ''))
    } catch {
      return { status: 'invalid', detail: 'JSON 内容已损坏' }
    }

    const state = sanitizePersistedState(parsed)
    if (!state) {
      return { status: 'invalid', detail: '内容不符合当前存档格式' }
    }
    return { status: 'ok', state }
  }

  function findMissingMediaIds(state) {
    const missing = []
    if (!state) return missing
    for (const program of state.programs) {
      if (!program.media) continue
      let available = false
      try {
        const stats = fs.statSync(program.media.path)
        available = stats.isFile()
        if (available) fs.accessSync(program.media.path, fs.constants.R_OK)
      } catch {
        available = false
      }
      if (!available) missing.push(program.id)
    }
    return missing
  }

  function quarantineFile(filePath) {
    const parsed = path.parse(filePath)
    const stamp = now().toISOString().replace(/[:.]/g, '-')
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const suffix = attempt === 0 ? '' : `-${attempt}`
      const target = path.join(
        parsed.dir,
        `${parsed.name}.corrupt-${stamp}${suffix}${parsed.ext}`,
      )
      if (fs.existsSync(target)) continue
      try {
        fs.renameSync(filePath, target)
        return target
      } catch {
        return null
      }
    }
    return null
  }

  function load() {
    const primary = inspectFile(statePath)

    if (primary.status === 'ok') {
      return {
        ok: true,
        source: 'primary',
        state: primary.state,
        savedAt: primary.state.savedAt,
        missingMediaIds: findMissingMediaIds(primary.state),
        filePath: statePath,
        quarantined: [],
      }
    }

    const backup = inspectFile(backupPath)
    const quarantined = []

    if (backup.status === 'ok') {
      if (primary.status === 'invalid') {
        const moved = quarantineFile(statePath)
        if (moved) quarantined.push(moved)
      }
      return {
        ok: true,
        source: 'backup',
        state: backup.state,
        savedAt: backup.state.savedAt,
        missingMediaIds: findMissingMediaIds(backup.state),
        filePath: statePath,
        quarantined,
        message:
          primary.status === 'missing'
            ? '主存档缺失，已从自动备份恢复上次保存的内容。'
            : '主存档损坏，已从自动备份恢复上次保存的内容。',
      }
    }

    const neitherExists =
      primary.status === 'missing' && backup.status === 'missing'
    if (neitherExists) {
      return {
        ok: true,
        source: 'none',
        state: null,
        savedAt: null,
        missingMediaIds: [],
        filePath: statePath,
        quarantined: [],
      }
    }

    if (primary.status === 'invalid') {
      const moved = quarantineFile(statePath)
      if (moved) quarantined.push(moved)
    }
    if (backup.status === 'invalid') {
      const moved = quarantineFile(backupPath)
      if (moved) quarantined.push(moved)
    }

    const unreadable = [primary, backup].find(
      (candidate) => candidate.status === 'unreadable',
    )
    return {
      ok: true,
      source: 'reset',
      state: null,
      savedAt: null,
      missingMediaIds: [],
      filePath: statePath,
      quarantined,
      message: unreadable
        ? `本地存档无法读取（${unreadable.detail}），已恢复为示例内容。`
        : '本地存档已损坏且没有可用备份，已恢复为示例内容；损坏的文件已另行保留。',
    }
  }

  function save(rawState) {
    const state = sanitizePersistedState(rawState)
    if (!state) {
      return { ok: false, error: '保存内容不符合当前存档格式，未写入本地文件。' }
    }

    const savedAt = now().toISOString()
    const document = {
      schemaVersion: SCHEMA_VERSION,
      ...(state.programListVersion === 2 ? { programListVersion: 2 } : {}),
      savedAt,
      event: state.event,
      programs: state.programs,
      selectedId: state.selectedId,
    }

    try {
      fs.mkdirSync(userDataDir, { recursive: true })
      fs.writeFileSync(stateTmpPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8')

      // Keep the previous primary only when it is a valid snapshot. A corrupt
      // primary must never overwrite the last known-good backup.
      try {
        const previous = fs.readFileSync(statePath, 'utf8')
        const previousState = sanitizePersistedState(
          JSON.parse(previous.replace(/^\uFEFF/, '')),
        )
        if (previousState) {
          fs.copyFileSync(statePath, backupTmpPath)
          fs.renameSync(backupTmpPath, backupPath)
        }
      } catch {
        // No previous primary, or it was not valid. The new snapshot below is
        // still worth writing; the existing backup is left untouched.
      }

      fs.renameSync(stateTmpPath, statePath)
      return { ok: true, savedAt }
    } catch (error) {
      for (const leftover of [stateTmpPath, backupTmpPath]) {
        try {
          fs.rmSync(leftover, { force: true })
        } catch {
          // Best-effort cleanup only.
        }
      }
      return {
        ok: false,
        error: `写入本地存档失败：${describeFsError(error)}`,
      }
    }
  }

  return {
    load,
    save,
    paths: userDataPaths,
  }
}

module.exports = {
  SCHEMA_VERSION,
  LIMITS,
  PROGRAM_IDS,
  createGalaStore,
  sanitizePersistedState,
}
