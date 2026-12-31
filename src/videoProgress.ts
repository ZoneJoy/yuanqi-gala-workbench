/** Telemetry emitted by the <video> that is actually decoding/playing. */
export interface VideoProgressSample {
  currentTime: number
  duration: number
  paused: boolean
  ended: boolean
  readyState: number
}

/** Tagged sample: identifies the exact playback instance in the workbench. */
export interface VideoProgressState extends VideoProgressSample {
  owner: 'preview' | 'audience' | 'stage'
  itemId: string
  /** 0 for non-live workbench preview; the live cueNonce for audience/stage. */
  restartKey: number
  updatedAt: number
}

/** User supplied report from the audience window (identity is added by main). */
export interface AudienceVideoProgress extends VideoProgressSample {
  itemId: string
  restartKey: number
}

/** Monotonic seek request. Only the matching item/restartKey may consume it. */
export interface VideoSeekCommand {
  token: number
  itemId: string
  restartKey: number
  time: number
}

export function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const total = Math.floor(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}
