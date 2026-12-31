import type {
  BackgroundSource,
  Category,
  CueItem,
  EventInfo,
  ExtraLayerId,
  ExtraLayerStyle,
  ProgramTheme,
  TitleFont,
} from './types'
import { createBlankProgram, renumberPrograms } from './data'
import {
  DEFAULT_PERFORMER_STYLE,
  DEFAULT_TITLE_STYLE,
  DEFAULT_EXTRA_LAYER_STYLE,
  EXTRA_LAYER_IDS,
  EXTRA_LAYER_SCALE_MAX,
  EXTRA_LAYER_SCALE_MIN,
  TITLE_OFFSET_MAX,
  TITLE_OFFSET_MIN,
  TITLE_SCALE_MAX,
  TITLE_SCALE_MIN,
  isTitleFont,
  isTitleNumberInRange,
} from './titleStyle'

export const PERSISTENCE_SCHEMA_VERSION = 1 as const
/** v2 lists are variable length (add/remove programmes); v1 lists stay fixed. */
export const PROGRAM_LIST_VERSION = 2 as const
export const AUTOSAVE_DELAY_MS = 450
export const DEFAULT_SELECTED_ID = 'p04'

/** Only editable programme fields and a media reference are written to disk. */
export interface PersistedMedia {
  path: string
  name: string
  kind: 'video' | 'image'
}

export interface PersistedProgram {
  id: string
  title: string
  performer: string
  category: Category
  theme: ProgramTheme
  source: BackgroundSource
  externalDemo: number | null
  media: PersistedMedia | null
  /** Optional in saves made before the external-music feature existed. */
  musicTitle?: string
  musicArtist?: string
  /** Optional in saves made before title typography controls existed. */
  titleFont?: TitleFont
  titleScale?: number
  titleOffsetX?: number
  titleOffsetY?: number
  /** Optional performer-name typography controls. */
  performerFont?: TitleFont
  performerScale?: number
  performerOffsetX?: number
  performerOffsetY?: number
  /** Optional free-layout styles for topbar / kicker / footer / watermark. */
  layerStyles?: Partial<Record<ExtraLayerId, ExtraLayerStyle>>
}

export interface PersistedState {
  schemaVersion: typeof PERSISTENCE_SCHEMA_VERSION
  programListVersion?: typeof PROGRAM_LIST_VERSION
  event: EventInfo
  programs: PersistedProgram[]
  selectedId: string
}

export type LoadSource = 'primary' | 'backup' | 'none' | 'reset'

export interface LoadStateResult {
  ok: boolean
  source: LoadSource
  state: PersistedState | null
  savedAt?: string | null
  missingMediaIds?: string[]
  filePath?: string
  message?: string
  quarantined?: string[]
  error?: string
}

export interface SaveStateResult {
  ok: boolean
  savedAt?: string | null
  error?: string
  stale?: boolean
}

export type PickMediaResult =
  | { canceled: true }
  | {
      canceled: false
      ok: true
      path: string
      name: string
      kind: 'video' | 'image'
      size?: number
      mtimeMs?: number
    }
  | { canceled: false; ok: false; error: string }

export type SavePhase =
  | 'loading'
  | 'unavailable'
  | 'idle'
  | 'saving'
  | 'saved'
  | 'error'

export interface SaveStatus {
  phase: SavePhase
  savedAt: string | null
  error: string | null
  filePath: string | null
}

export interface HydratedGalaState {
  event: EventInfo
  programs: CueItem[]
  selectedId: string
}

interface HydrationResult {
  state: HydratedGalaState
  warnings: string[]
}

const LIMITS = {
  eventTitle: 26,
  eventSubtitle: 36,
  eventDate: 20,
  programTitle: 28,
  performer: 30,
  musicTitle: 60,
  musicArtist: 60,
  mediaName: 512,
} as const

const CATEGORIES: readonly Category[] = ['song', 'crosstalk', 'skit', 'dance', 'ceremony']
const THEMES: readonly ProgramTheme[] = [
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
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readText(
  value: unknown,
  maxLength: number,
  fallback: string,
  fieldLabel: string,
  warnings: string[],
): string {
  if (typeof value !== 'string') {
    warnings.push(`${fieldLabel}格式不正确，已使用默认值。`)
    return fallback
  }
  if (value.length > maxLength) {
    warnings.push(`${fieldLabel}过长，已截断到 ${maxLength} 个字符。`)
    return value.slice(0, maxLength)
  }
  return value
}

function readOptionalText(
  value: unknown,
  maxLength: number,
  fieldLabel: string,
  warnings: string[],
): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') {
    warnings.push(`${fieldLabel}格式不正确，已留空。`)
    return ''
  }
  if (value.length > maxLength) {
    warnings.push(`${fieldLabel}过长，已截断到 ${maxLength} 个字符。`)
    return value.slice(0, maxLength)
  }
  return value
}

function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && CATEGORIES.includes(value as Category)
}

function isTheme(value: unknown): value is ProgramTheme {
  return typeof value === 'string' && THEMES.includes(value as ProgramTheme)
}

function readMedia(
  value: unknown,
  warnings: string[],
): PersistedMedia | null {
  if (value === null || value === undefined) return null
  if (!isRecord(value)) {
    warnings.push('素材引用格式不正确，已忽略。')
    return null
  }
  if (
    typeof value.path !== 'string' ||
    value.path.length === 0 ||
    typeof value.name !== 'string' ||
    value.name.length === 0 ||
    (value.kind !== 'video' && value.kind !== 'image')
  ) {
    warnings.push('素材引用格式不正确，已忽略。')
    return null
  }
  return {
    path: value.path,
    name: value.name.slice(0, LIMITS.mediaName),
    kind: value.kind,
  }
}

/**
 * The renderer talks to main through Electron's custom scheme. Encoding the
 * whole Windows path keeps drive letters, spaces, Chinese characters, `#` and
 * backslashes intact. `v` only busts the in-memory media cache after a replace.
 */
export function mediaUrlForPath(filePath: string, revision?: string | number): string {
  const encoded = encodeURIComponent(filePath)
  const suffix =
    revision === undefined
      ? ''
      : `?v=${encodeURIComponent(String(revision))}`
  return `yuanqi-media://asset/${encoded}${suffix}`
}

export function createPersistedState(
  event: EventInfo,
  programs: CueItem[],
  selectedId: string,
): PersistedState {
  return {
    schemaVersion: PERSISTENCE_SCHEMA_VERSION,
    programListVersion: PROGRAM_LIST_VERSION,
    event: {
      title: event.title,
      subtitle: event.subtitle,
      date: event.date,
    },
    programs: programs.map((program) => ({
      id: program.id,
      title: program.title,
      performer: program.performer,
      category: program.category ?? 'song',
      theme: program.theme === 'main' ? 'star' : program.theme,
      source: program.source,
      externalDemo: program.externalDemo,
      musicTitle: program.musicTitle,
      musicArtist: program.musicArtist,
      titleFont: program.titleFont,
      titleScale: program.titleScale,
      titleOffsetX: program.titleOffsetX,
      titleOffsetY: program.titleOffsetY,
      performerFont: program.performerFont,
      performerScale: program.performerScale,
      performerOffsetX: program.performerOffsetX,
      performerOffsetY: program.performerOffsetY,
      layerStyles: program.layerStyles,
      media:
        program.mediaPath && program.mediaName && program.mediaKind
          ? {
              path: program.mediaPath,
              name: program.mediaName,
              kind: program.mediaKind,
            }
          : null,
    })),
    selectedId,
  }
}

export function fingerprintPersistedState(state: PersistedState): string {
  return JSON.stringify(state)
}

/**
 * Merge a validated disk snapshot over the built-in default programme list.
 * Unknown or malformed fields fall back safely instead of breaking the app.
 * `missingMediaIds` come from main's file-existence check at load time.
 */
export function hydratePersistedState(
  saved: PersistedState | null | undefined,
  defaults: HydratedGalaState,
  missingMediaIds: readonly string[] = [],
): HydrationResult {
  const warnings: string[] = []
  const missing = new Set(missingMediaIds)

  if (!isRecord(saved)) {
    return {
      state: {
        event: { ...defaults.event },
        programs: defaults.programs.map((program) => ({ ...program })),
        selectedId: defaults.selectedId,
      },
      warnings,
    }
  }

  const savedEvent: Record<string, unknown> = isRecord(saved.event)
    ? saved.event
    : {}
  if (!isRecord(saved.event)) warnings.push('晚会信息缺失，已使用默认值。')
  const event: EventInfo = {
    title: readText(
      savedEvent.title,
      LIMITS.eventTitle,
      defaults.event.title,
      '晚会名称',
      warnings,
    ),
    subtitle: readText(
      savedEvent.subtitle,
      LIMITS.eventSubtitle,
      defaults.event.subtitle,
      '晚会副标题',
      warnings,
    ),
    date: readText(
      savedEvent.date,
      LIMITS.eventDate,
      defaults.event.date,
      '晚会日期',
      warnings,
    ),
  }

  const savedPrograms = new Map<string, Record<string, unknown>>()
  if (Array.isArray(saved.programs)) {
    for (const raw of saved.programs) {
      if (isRecord(raw) && typeof raw.id === 'string' && !savedPrograms.has(raw.id)) {
        savedPrograms.set(raw.id, raw)
      }
    }
  }

  const isVariableList =
    saved.programListVersion === PROGRAM_LIST_VERSION && Array.isArray(saved.programs)
  const baseById = new Map(defaults.programs.map((program) => [program.id, program]))
  const entries: [CueItem, Record<string, unknown> | undefined][] = isVariableList
    ? (saved.programs as unknown[])
        .filter((raw): raw is Record<string, unknown> => isRecord(raw) && typeof raw.id === 'string')
        .map((raw, index) => {
          const id = raw.id as string
          return [baseById.get(id) ?? createBlankProgram(id, index + 1), raw]
        })
    : defaults.programs.map((base) => [base, savedPrograms.get(base.id)])

  const hydratedPrograms = entries.map(([base, raw]) => {
    if (!raw) {
      // Older 20-programme saves simply gain the new trailing programmes.
      return { ...base }
    }

    const next: CueItem = {
      ...base,
      title: readText(raw.title, LIMITS.programTitle, base.title, '节目名称', warnings),
      performer: readText(raw.performer, LIMITS.performer, base.performer, '表演者', warnings),
      musicTitle: readOptionalText(raw.musicTitle, LIMITS.musicTitle, '歌名', warnings),
      musicArtist: readOptionalText(raw.musicArtist, LIMITS.musicArtist, '歌手 / 演唱者', warnings),
    }

    if (raw.titleFont === undefined || raw.titleFont === null) {
      next.titleFont = base.titleFont
    } else if (isTitleFont(raw.titleFont)) {
      next.titleFont = raw.titleFont
    } else {
      next.titleFont = base.titleFont
      warnings.push(`节目 ${base.id} 的标题字体无效，已使用默认字体。`)
    }

    const titleNumber = (
      value: unknown,
      baseValue: number,
      min: number,
      max: number,
      fallback: number,
      label: string,
    ): number => {
      if (value === undefined || value === null) return baseValue
      if (isTitleNumberInRange(value, min, max)) return value
      warnings.push(`节目 ${base.id} 的${label}超出范围，已使用默认值。`)
      return fallback
    }
    next.titleScale = titleNumber(
      raw.titleScale,
      base.titleScale,
      TITLE_SCALE_MIN,
      TITLE_SCALE_MAX,
      DEFAULT_TITLE_STYLE.titleScale,
      '标题字号',
    )
    next.titleOffsetX = titleNumber(
      raw.titleOffsetX,
      base.titleOffsetX,
      TITLE_OFFSET_MIN,
      TITLE_OFFSET_MAX,
      DEFAULT_TITLE_STYLE.titleOffsetX,
      '标题水平位置',
    )
    next.titleOffsetY = titleNumber(
      raw.titleOffsetY,
      base.titleOffsetY,
      TITLE_OFFSET_MIN,
      TITLE_OFFSET_MAX,
      DEFAULT_TITLE_STYLE.titleOffsetY,
      '标题垂直位置',
    )

    if (raw.performerFont === undefined || raw.performerFont === null) {
      next.performerFont = base.performerFont
    } else if (isTitleFont(raw.performerFont)) {
      next.performerFont = raw.performerFont
    } else {
      next.performerFont = base.performerFont
      warnings.push(`节目 ${base.id} 的表演者字体无效，已使用默认字体。`)
    }
    next.performerScale = titleNumber(
      raw.performerScale,
      base.performerScale,
      TITLE_SCALE_MIN,
      TITLE_SCALE_MAX,
      DEFAULT_PERFORMER_STYLE.performerScale,
      '表演者字号',
    )
    next.performerOffsetX = titleNumber(
      raw.performerOffsetX,
      base.performerOffsetX,
      TITLE_OFFSET_MIN,
      TITLE_OFFSET_MAX,
      DEFAULT_PERFORMER_STYLE.performerOffsetX,
      '表演者水平位置',
    )
    next.performerOffsetY = titleNumber(
      raw.performerOffsetY,
      base.performerOffsetY,
      TITLE_OFFSET_MIN,
      TITLE_OFFSET_MAX,
      DEFAULT_PERFORMER_STYLE.performerOffsetY,
      '表演者垂直位置',
    )

    const rawLayers = raw.layerStyles
    const layers: Partial<Record<ExtraLayerId, ExtraLayerStyle>> = {}
    if (rawLayers !== undefined && rawLayers !== null) {
      if (isRecord(rawLayers)) {
        for (const role of EXTRA_LAYER_IDS) {
          const rawLayer = rawLayers[role]
          if (rawLayer === undefined || rawLayer === null) continue
          if (!isRecord(rawLayer)) {
            warnings.push(`节目 ${base.id} 的“${role}”文字层样式无效，已忽略。`)
            continue
          }
          layers[role] = {
            font: isTitleFont(rawLayer.font) ? rawLayer.font : DEFAULT_EXTRA_LAYER_STYLE.font,
            scale: isTitleNumberInRange(rawLayer.scale, EXTRA_LAYER_SCALE_MIN, EXTRA_LAYER_SCALE_MAX)
              ? rawLayer.scale
              : DEFAULT_EXTRA_LAYER_STYLE.scale,
            offsetX: isTitleNumberInRange(rawLayer.offsetX, TITLE_OFFSET_MIN, TITLE_OFFSET_MAX)
              ? rawLayer.offsetX
              : DEFAULT_EXTRA_LAYER_STYLE.offsetX,
            offsetY: isTitleNumberInRange(rawLayer.offsetY, TITLE_OFFSET_MIN, TITLE_OFFSET_MAX)
              ? rawLayer.offsetY
              : DEFAULT_EXTRA_LAYER_STYLE.offsetY,
          }
        }
      } else {
        warnings.push(`节目 ${base.id} 的其他文字层样式格式不正确，已忽略。`)
      }
    }
    next.layerStyles = layers

    if (isCategory(raw.category)) next.category = raw.category
    else warnings.push(`节目 ${base.id} 的品类无效，已使用默认品类。`)

    if (isTheme(raw.theme)) next.theme = raw.theme
    else warnings.push(`节目 ${base.id} 的模板无效，已使用默认模板。`)

    if (raw.source === 'template' || raw.source === 'external' || raw.source === 'none') {
      next.source = raw.source
    } else {
      warnings.push(`节目 ${base.id} 的画面来源无效，已使用默认来源。`)
    }

    if (
      raw.externalDemo === null ||
      (Number.isInteger(raw.externalDemo) &&
        Number(raw.externalDemo) >= 0 &&
        Number(raw.externalDemo) <= 2)
    ) {
      next.externalDemo = raw.externalDemo as number | null
    } else {
      warnings.push(`节目 ${base.id} 的演示占位无效，已使用默认占位。`)
    }

    const media = readMedia(raw.media, warnings)
    if (media) {
      const available = !missing.has(base.id)
      next.mediaPath = media.path
      next.mediaName = media.name
      next.mediaKind = media.kind
      next.mediaUrl = available ? mediaUrlForPath(media.path) : null
      next.mediaMissing = !available
    } else {
      next.mediaPath = null
      next.mediaName = null
      next.mediaKind = null
      next.mediaUrl = null
      next.mediaMissing = false
    }

    return next
  })
  const programs = renumberPrograms(hydratedPrograms)

  const validSelectedIds = new Set(['main', ...programs.map((p) => p.id)])
  const selectedId =
    typeof saved.selectedId === 'string' && validSelectedIds.has(saved.selectedId)
      ? saved.selectedId
      : isVariableList
        ? (programs[0]?.id ?? 'main')
        : defaults.selectedId
  if (selectedId !== saved.selectedId) {
    warnings.push('上次选中的预览节目无效，已回到默认预览。')
  }

  return { state: { event, programs, selectedId }, warnings }
}
