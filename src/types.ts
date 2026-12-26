export type Category = 'song' | 'crosstalk' | 'skit' | 'dance'

export type ProgramTheme =
  | 'star'
  | 'lantern'
  | 'tea'
  | 'joy'
  | 'paper'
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
}

export interface EventInfo {
  title: string
  subtitle: string
  date: string
}
