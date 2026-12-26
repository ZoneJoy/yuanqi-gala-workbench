import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../data'
import type { CueItem, EventInfo } from '../types'
import { ExternalBackdrop } from '../templates/ExternalBackdrop'
import { TemplateScene } from '../templates/TemplateScene'

function LocalMedia({
  item,
  paused,
  muted,
  onError,
}: {
  item: CueItem
  paused: boolean
  muted: boolean
  onError?: (message: string) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (paused) {
      video.pause()
      return
    }
    const promise = video.play()
    if (promise) {
      promise.catch(() => {
        /* Autoplay may be denied until a user gesture; the next click retries. */
      })
    }
  }, [paused])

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
      autoPlay
      preload="auto"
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
  showDemoBadge = false,
  onMediaError,
}: StageSceneProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(fit === 'preview' ? 0.2 : 1)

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

  const isExternal = item.source === 'external'
  const isNoBackground = item.source === 'none'
  const contentKey = `${item.id}:${item.source}:${
    item.mediaUrl ??
    (item.mediaMissing
      ? `missing:${item.mediaPath ?? ''}`
      : `demo-${item.externalDemo ?? 0}`)
  }:${restartKey}`

  return (
    <div
      ref={viewportRef}
      className={`scene-viewport scene-viewport--${fit}`}
    >
      <div
        className="scene-canvas"
        style={{ transform: `scale(${scale})` }}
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
