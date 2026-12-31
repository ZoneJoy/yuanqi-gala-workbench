import type { CueItem, EventInfo } from './types'
import type {
  AudienceVideoProgress,
  VideoProgressState,
  VideoSeekCommand,
} from './videoProgress'

/**
 * The main window publishes this tiny "what is on air" document. The separate
 * audience window only renders it; it never owns or edits the programme list.
 */
export interface AudiencePayload {
  event: EventInfo
  liveItem: CueItem
  paused: boolean
  blackout: boolean
  cueNonce: number
}

export interface AudienceStatus {
  externalAvailable: boolean
  open: boolean
  displayId: number | null
  displayWidth: number | null
  displayHeight: number | null
  displayLabel: string | null
  fullscreen: boolean
  message: string | null
}

export interface AudienceEnsureResult {
  ok: boolean
  status: AudienceStatus
  error?: string
}

export interface YuanqiAudienceApi {
  getStatus: () => Promise<AudienceStatus>
  ensure: () => Promise<AudienceEnsureResult>
  publish: (payload: AudiencePayload) => void
  getState: () => Promise<AudiencePayload | null>
  onState: (callback: (payload: AudiencePayload) => void) => () => void
  onStatus: (callback: (status: AudienceStatus) => void) => () => void
  reportVideoProgress: (progress: AudienceVideoProgress) => void
  onVideoProgress: (callback: (state: VideoProgressState) => void) => () => void
  sendVideoCommand: (command: VideoSeekCommand) => void
  onVideoCommand: (callback: (command: VideoSeekCommand) => void) => () => void
}

export const EMPTY_AUDIENCE_STATUS: AudienceStatus = {
  externalAvailable: false,
  open: false,
  displayId: null,
  displayWidth: null,
  displayHeight: null,
  displayLabel: null,
  fullscreen: false,
  message: null,
}

export function audienceDisplayText(status: AudienceStatus): string {
  if (!status.externalAvailable) return '未检测到外接屏'
  const size =
    status.displayWidth && status.displayHeight
      ? ` ${status.displayWidth}×${status.displayHeight}`
      : ''
  return `${status.displayLabel ?? '外接屏'}${size}`
}
