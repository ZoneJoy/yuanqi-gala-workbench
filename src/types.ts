export type Category = 'song' | 'crosstalk' | 'skit' | 'dance' | 'ceremony'

export type ProgramTheme =
  | 'star'
  | 'lantern'
  | 'tea'
  | 'joy'
  | 'paper'
  | 'daylily'
  | 'flag'
  | 'monitor'
  | 'teacher'
  | 'ferrari'
  | 'oldboy'
  | 'fear'
  | 'matsuri'
  | 'neverleft'
  | 'redbean'
  | 'town'
  | 'cosmos'
  | 'neonlove'
  | 'time'

export type ThemeId = ProgramTheme | 'main'

export type BackgroundSource = 'template' | 'external' | 'none'

export type TitleFont = 'auto' | 'serif' | 'kai' | 'sans'

export type ExtraLayerId = 'topbar' | 'kicker' | 'footer' | 'watermark'

export interface ExtraLayerStyle {
  font: TitleFont
  scale: number
  offsetX: number
  offsetY: number
}

export interface CueItem {
  id: string
  kind: 'main' | 'program'
  number: number | null
  title: string
  category: Category | null
  performer: string
  theme: ThemeId
  source: BackgroundSource
  /** Demo placeholder animation used until a real file is imported. */
  externalDemo: number | null
  /** Absolute local path of a desktop-imported file; the only media field saved to disk. */
  mediaPath: string | null
  mediaUrl: string | null
  mediaName: string | null
  mediaKind: 'video' | 'image' | null
  /** The saved reference exists, but its file cannot be found or decoded right now. */
  mediaMissing: boolean
  /** Workbench-only reminder for the external NetEase Cloud Music workflow. */
  musicTitle: string
  musicArtist: string
  /** Per-programme title typography (template source only). */
  titleFont: TitleFont
  /** Percentage of the template's fitted title size, 70–130. */
  titleScale: number
  /** Visual-only nudge from the template's designed title position. */
  titleOffsetX: number
  titleOffsetY: number
  /** Independent typography for the performer credit line. */
  performerFont: TitleFont
  performerScale: number
  performerOffsetX: number
  performerOffsetY: number
  /** Per-programme free layout for the remaining text layers. */
  layerStyles: Partial<Record<ExtraLayerId, ExtraLayerStyle>>
}

export interface EventInfo {
  title: string
  subtitle: string
  date: string
}
