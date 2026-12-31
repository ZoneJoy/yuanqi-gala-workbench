import type { CSSProperties } from 'react'
import type { CueItem, ExtraLayerId, ExtraLayerStyle, TitleFont } from './types'

/** Per-program title typography controls. All measurements are design pixels. */
export const TITLE_SCALE_MIN = 70
export const TITLE_SCALE_MAX = 130
export const TITLE_OFFSET_MIN = -1200
export const TITLE_OFFSET_MAX = 1200
export const EXTRA_LAYER_SCALE_MIN = 50
export const EXTRA_LAYER_SCALE_MAX = 160
export const EXTRA_LAYER_IDS: readonly ExtraLayerId[] = ['topbar', 'kicker', 'footer', 'watermark']
export const EXTRA_LAYER_LABELS: Record<ExtraLayerId, string> = {
  topbar: '顶栏',
  kicker: '品类序号',
  footer: '底部',
  watermark: '水印',
}
export const DEFAULT_EXTRA_LAYER_STYLE: ExtraLayerStyle = {
  font: 'auto',
  scale: 100,
  offsetX: 0,
  offsetY: 0,
}

export const TITLE_FONTS: readonly TitleFont[] = ['auto', 'serif', 'kai', 'sans']

export const TITLE_FONT_OPTIONS: readonly {
  value: TitleFont
  label: string
  previewFamily: string
}[] = [
  { value: 'auto', label: '默认', previewFamily: 'inherit' },
  { value: 'serif', label: '宋体', previewFamily: 'var(--font-serif)' },
  { value: 'kai', label: '楷体', previewFamily: 'var(--font-kai)' },
  { value: 'sans', label: '黑体', previewFamily: 'var(--font-sans)' },
]

const TITLE_FONT_FAMILIES: Record<Exclude<TitleFont, 'auto'>, string> = {
  serif: 'var(--font-serif)',
  kai: 'var(--font-kai)',
  sans: 'var(--font-sans)',
}

export function isTitleFont(value: unknown): value is TitleFont {
  return typeof value === 'string' && TITLE_FONTS.includes(value as TitleFont)
}

export function isTitleNumberInRange(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  )
}

export const DEFAULT_TITLE_STYLE: Pick<
  CueItem,
  'titleFont' | 'titleScale' | 'titleOffsetX' | 'titleOffsetY'
> = {
  titleFont: 'auto',
  titleScale: 100,
  titleOffsetX: 0,
  titleOffsetY: 0,
}

export const DEFAULT_PERFORMER_STYLE: Pick<
  CueItem,
  'performerFont' | 'performerScale' | 'performerOffsetX' | 'performerOffsetY'
> = {
  performerFont: 'auto',
  performerScale: 100,
  performerOffsetX: 0,
  performerOffsetY: 0,
}

function textStyle(
  font: TitleFont,
  scale: number,
  offsetX: number,
  offsetY: number,
  baseSize: number,
): CSSProperties {
  const style: CSSProperties = {
    fontSize: Math.round((baseSize * scale) / 100),
    translate: `${offsetX}px ${offsetY}px`,
  }
  if (font !== 'auto') style.fontFamily = TITLE_FONT_FAMILIES[font]
  return style
}

export function titleTextStyle(
  item: Pick<CueItem, 'titleFont' | 'titleScale' | 'titleOffsetX' | 'titleOffsetY'>,
  baseSize: number,
): CSSProperties {
  return textStyle(item.titleFont, item.titleScale, item.titleOffsetX, item.titleOffsetY, baseSize)
}

export function performerTextStyle(
  item: Pick<
    CueItem,
    'performerFont' | 'performerScale' | 'performerOffsetX' | 'performerOffsetY'
  >,
  baseSize: number,
): CSSProperties {
  return textStyle(
    item.performerFont,
    item.performerScale,
    item.performerOffsetX,
    item.performerOffsetY,
    baseSize,
  )
}

export function isCustomTitleStyle(
  value: Pick<CueItem, 'titleFont' | 'titleScale' | 'titleOffsetX' | 'titleOffsetY'>,
): boolean {
  return (
    value.titleFont !== 'auto' ||
    value.titleScale !== 100 ||
    value.titleOffsetX !== 0 ||
    value.titleOffsetY !== 0
  )
}

export function isCustomPerformerStyle(
  value: Pick<
    CueItem,
    'performerFont' | 'performerScale' | 'performerOffsetX' | 'performerOffsetY'
  >,
): boolean {
  return (
    value.performerFont !== 'auto' ||
    value.performerScale !== 100 ||
    value.performerOffsetX !== 0 ||
    value.performerOffsetY !== 0
  )
}

/** CSS custom properties consumed by layout-editor.css for the extra layers. */
export function extraLayerVariables(
  layers: CueItem['layerStyles'],
): CSSProperties {
  const vars: Record<string, string> = {}
  for (const role of EXTRA_LAYER_IDS) {
    const style = layers[role]
    if (!style) continue
    vars[`--layer-${role}-x`] = `${style.offsetX}px`
    vars[`--layer-${role}-y`] = `${style.offsetY}px`
    vars[`--layer-${role}-scale`] = String(style.scale / 100)
  }
  return vars as CSSProperties
}

export function isExtraLayerStyleCustom(style: ExtraLayerStyle | undefined): boolean {
  if (!style) return false
  return (
    style.font !== 'auto' ||
    style.scale !== 100 ||
    style.offsetX !== 0 ||
    style.offsetY !== 0
  )
}
