import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../data'
import type { CueItem, EventInfo } from '../types'
import { ExternalBackdrop } from '../templates/ExternalBackdrop'
import { TemplateScene } from '../templates/TemplateScene'
import { extraLayerVariables } from '../titleStyle'
import type { VideoProgressSample, VideoSeekCommand } from '../videoProgress'

function LocalMedia({
  item,
  paused,
  muted,
  frozen,
  seekCommand,
  onProgress,
  onError,
}: {
  item: CueItem
  paused: boolean
  muted: boolean
  /** A frozen preview keeps its first frame but does not decode while live. */
  frozen: boolean
  seekCommand?: VideoSeekCommand | null
  onProgress?: (sample: VideoProgressSample) => void
  onError?: (message: string) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const inactive = paused || frozen
  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (inactive) {
      video.pause()
      // The audience copy starts from the beginning, so keep the lightweight
      // preview on the same opening frame instead of a stale rehearsal frame.
      if (frozen && video.readyState >= 1 && video.currentTime > 0) {
        try {
          video.currentTime = 0
        } catch {
          /* Metadata may not be ready yet; it already starts at zero. */
        }
      }
      return
    }
    const promise = video.play()
    if (promise) {
      promise.catch(() => {
        /* Autoplay may be denied until a user gesture; the next click retries. */
      })
    }
  }, [inactive, frozen])

  // Report the real clock of the element that is actually playing. The
  // workbench preview is frozen while live, so this normally comes from the
  // HDMI audience window or the single-screen StageOverlay instead.
  useEffect(() => {
    const video = videoRef.current
    if (!video || frozen || !onProgressRef.current) return
    let disposed = false
    const emit = () => {
      if (disposed) return
      onProgressRef.current?.({
        currentTime: Number.isFinite(video.currentTime) ? video.currentTime : 0,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        paused: video.paused,
        ended: video.ended,
        readyState: video.readyState,
      })
    }
    const events = [
      'loadedmetadata',
      'durationchange',
      'timeupdate',
      'play',
      'playing',
      'pause',
      'seeking',
      'seeked',
      'ended',
    ]
    for (const eventName of events) video.addEventListener(eventName, emit)
    const timer = window.setInterval(emit, 250)
    emit()
    return () => {
      disposed = true
      window.clearInterval(timer)
      for (const eventName of events) video.removeEventListener(eventName, emit)
    }
  }, [frozen, item.mediaKind, item.mediaUrl])

  // A seek command is addressed to exactly one item + cue generation. The
  // parent only forwards matching commands; setting currentTime works both
  // while playing and while paused (and is reflected by the next sample).
  useEffect(() => {
    const video = videoRef.current
    const command = seekCommand
    if (!video || !command) return
    const applySeek = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return
      const target = Math.min(Math.max(0, command.time), Math.max(0, video.duration - 0.01))
      try {
        if (Math.abs(video.currentTime - target) > 0.005) video.currentTime = target
      } catch {
        /* Metadata may have just changed underneath; the next sample will correct UI. */
      }
    }
    if (video.readyState >= 1) {
      applySeek()
      return
    }
    video.addEventListener('loadedmetadata', applySeek, { once: true })
    return () => video.removeEventListener('loadedmetadata', applySeek)
  }, [seekCommand?.token])

  if (failed) {
    return (
      <div className="media-fallback">
        <strong>素材暂时无法播放</strong>
        <span>请尝试转换为 MP4（H.264）后重新导入</span>
      </div>
    )
  }

  if (item.mediaKind === 'image') {
    return (
      <img
        className="media-fill"
        src={item.mediaUrl ?? undefined}
        alt={item.mediaName ?? '背景图片'}
        onError={() => {
          setFailed(true)
          onError?.('图片加载失败')
        }}
      />
    )
  }

  return (
    <video
      ref={videoRef}
      className="media-fill"
      src={item.mediaUrl ?? undefined}
      muted={muted}
      loop
      playsInline
      autoPlay={!inactive}
      preload={frozen ? 'metadata' : 'auto'}
      disablePictureInPicture
      onError={() => {
        setFailed(true)
        onError?.('视频加载失败')
      }}
    />
  )
}

function MissingMediaNotice() {
  return (
    <div
      className="media-fallback media-fallback--missing"
      role="img"
      aria-label="素材文件找不到"
    >
      <strong>素材文件找不到</strong>
      <span>请在右侧重新选择文件，或移除引用</span>
    </div>
  )
}

function LocalMusicBackdrop() {
  return (
    <div
      className="local-music-backdrop"
      role="img"
      aria-label="无背景 · 暖深色留白"
    >
      <span className="local-music-backdrop__aura" aria-hidden="true" />
    </div>
  )
}

function TemplateWatermark({ theme }: { theme: CueItem['theme'] }) {
  return (
    <div className={`scene-watermark scene-watermark--${theme}`} aria-hidden="true">
      <span className="scene-watermark__brand">ZONEJOY</span>
      <span className="scene-watermark__credit">powered by DeepSeek</span>
    </div>
  )
}

export interface StageSceneProps {
  item: CueItem
  event: EventInfo
  fit: 'preview' | 'stage'
  paused?: boolean
  blackout?: boolean
  restartKey?: number
  /** Set by the workbench while the live video is playing on the audience screen. */
  freezeVideo?: boolean
  seekCommand?: VideoSeekCommand | null
  onVideoProgress?: (sample: VideoProgressSample) => void
  showDemoBadge?: boolean
  onMediaError?: (message: string) => void
}

export function StageScene({
  item,
  event,
  fit,
  paused = false,
  blackout = false,
  restartKey = 0,
  freezeVideo = false,
  seekCommand = null,
  onVideoProgress,
  showDemoBadge = false,
  onMediaError,
}: StageSceneProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(fit === 'preview' ? 0.2 : 1)
  const [transitionSerial, setTransitionSerial] = useState(0)
  const mediaIdentity =
    item.mediaUrl ??
    (item.mediaMissing
      ? `missing:${item.mediaPath ?? ''}`
      : `demo-${item.externalDemo ?? 0}`)
  const visualSignature =
    item.source === 'template'
      ? `template:${item.theme}`
      : item.source === 'none'
        ? 'none'
        : `external:${mediaIdentity}`
  const contentKey = `${item.id}:${item.source}:${mediaIdentity}:${restartKey}`
  const previousSceneRef = useRef({
    restartKey,
    itemId: item.id,
    visualSignature,
  })

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    const measure = () => {
      const bounds = viewport.getBoundingClientRect()
      if (bounds.width <= 0 || bounds.height <= 0) return
      const next =
        fit === 'preview'
          ? bounds.width / DESIGN_WIDTH
          : Math.max(bounds.width / DESIGN_WIDTH, bounds.height / DESIGN_HEIGHT)
      setScale(next)
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [fit])

  // A lightweight gold-edged curtain plays whenever the live scene actually changes:
  // switching programme, or switching the same live programme between its
  // template / video / no-background source (or theme / media). Initial
  // mounts, preview-only edits, text changes and blackout/pause do not replay.
  useLayoutEffect(() => {
    const previous = previousSceneRef.current
    previousSceneRef.current = { restartKey, itemId: item.id, visualSignature }
    if (
      restartKey > 0 &&
      (previous.restartKey !== restartKey ||
        previous.itemId !== item.id ||
        previous.visualSignature !== visualSignature)
    ) {
      setTransitionSerial((value) => value + 1)
    }
  }, [item.id, restartKey, visualSignature])

  const isExternal = item.source === 'external'
  const isNoBackground = item.source === 'none'
  // Ready-made local video/image fills the viewport directly. Avoid scaling a
  // 4096×2160 canvas every frame on machines where Chromium composites in
  // software; the video element itself is already the full picture.
  const isDirectMedia = isExternal && Boolean(item.mediaUrl)

  return (
    <div
      ref={viewportRef}
      className={`scene-viewport scene-viewport--${fit}`}
    >
      <div
        className={`scene-canvas${isDirectMedia ? ' scene-canvas--direct-media' : ''}`}
        style={
          isDirectMedia
            ? extraLayerVariables(item.layerStyles ?? {})
            : {
                transform: `scale(${scale})`,
                ...extraLayerVariables(item.layerStyles ?? {}),
              }
        }
        data-layer-font-topbar={item.layerStyles?.topbar?.font ?? 'auto'}
        data-layer-font-kicker={item.layerStyles?.kicker?.font ?? 'auto'}
        data-layer-font-footer={item.layerStyles?.footer?.font ?? 'auto'}
        data-layer-font-watermark={item.layerStyles?.watermark?.font ?? 'auto'}
        aria-label={
          isExternal
            ? `${item.title} 现成背景`
            : isNoBackground
              ? `${item.title} 无背景 · 暖深色留白`
              : `${item.title} 模板背景 · ${item.theme}`
        }
      >
        <div key={contentKey} className="scene-content">
          {isExternal ? (
            item.mediaUrl ? (
              <LocalMedia
                item={item}
                paused={paused}
                muted={fit === 'preview'}
                frozen={fit === 'preview' && freezeVideo}
                seekCommand={
                  seekCommand &&
                  seekCommand.itemId === item.id &&
                  seekCommand.restartKey === restartKey
                    ? seekCommand
                    : null
                }
                onProgress={onVideoProgress}
                onError={onMediaError}
              />
            ) : item.mediaMissing ? (
              <MissingMediaNotice />
            ) : (
              <ExternalBackdrop
                variant={item.externalDemo ?? 0}
                paused={paused}
              />
            )
          ) : isNoBackground ? (
            <LocalMusicBackdrop />
          ) : (
            <TemplateScene item={item} event={event} paused={paused} />
          )}
        </div>
        {item.source === 'template' && !blackout && (
          <TemplateWatermark theme={item.theme} />
        )}
      </div>

      {transitionSerial > 0 && (
        <div
          key={transitionSerial}
          className="scene-transition"
          data-scene-transition={transitionSerial}
          aria-hidden="true"
          onAnimationEnd={() => setTransitionSerial(0)}
        >
          <span className="scene-transition__panel scene-transition__panel--left" />
          <span className="scene-transition__panel scene-transition__panel--right" />
          <span className="scene-transition__glint" />
        </div>
      )}

      {blackout && <div className="scene-blackout" aria-hidden="true" />}

      {showDemoBadge &&
        isExternal &&
        !item.mediaUrl &&
        !item.mediaMissing &&
        !blackout && (
        <div className="scene-demo-badge">
          <span className="scene-demo-badge__dot" />
          演示视频占位 · 可在右侧导入本地视频
        </div>
        )}
    </div>
  )
}
