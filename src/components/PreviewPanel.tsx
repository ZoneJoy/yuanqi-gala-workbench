import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Move,
  MonitorUp,
  Music2,
  Pause,
  Play,
  Sparkles,
  Square,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CATEGORY_META, THEME_NAME, formatCueLabel } from '../data'
import { pad2 } from '../utils'
import type { CueItem, EventInfo, ExtraLayerId } from '../types'
import type {
  VideoProgressSample,
  VideoProgressState,
  VideoSeekCommand,
} from '../videoProgress'
import { formatVideoTime } from '../videoProgress'
import {
  DEFAULT_EXTRA_LAYER_STYLE,
  TITLE_OFFSET_MAX,
  TITLE_OFFSET_MIN,
} from '../titleStyle'
import { StageScene } from './StageScene'

interface PreviewPanelProps {
  selectedItem: CueItem
  liveItem: CueItem
  event: EventInfo
  paused: boolean
  blackout: boolean
  cueNonce: number
  onCue: () => void
  onCuePrev: () => void
  onCueNext: () => void
  onTogglePause: () => void
  onToggleBlackout: () => void
  onCueMain: () => void
  onMediaError?: (message: string) => void
  onUpdateProgram: (id: string, patch: Partial<CueItem>) => void
  layoutEditing: boolean
  onToggleLayoutEditing: () => void
  videoProgress: VideoProgressState | null
  seekCommand: VideoSeekCommand | null
  onSeekVideo: (time: number) => void
  onVideoProgress: (sample: VideoProgressSample) => void
}

type TextLayerRole = 'title' | 'performer' | ExtraLayerId

const TEXT_LAYER_HIT_TESTS: readonly [TextLayerRole, string][] = [
  ['title', 'h1'],
  ['performer', 'p[class*="performer"]'],
  ['topbar', '.tpl-topbar, .lantern-topline'],
  ['kicker', '.star-eyebrow, .lantern-eyebrow, .tea-seal, .tea-program-index, .joy-kicker, .joy-pill-row, .paper-eyebrow, .story-kicker'],
  ['footer', '.star-footer, .lantern-footer, .tea-bottomline, .joy-footer, .paper-footer, .story-footer'],
  ['watermark', '.scene-watermark'],
]

export function PreviewPanel({
  selectedItem,
  liveItem,
  event,
  paused,
  blackout,
  cueNonce,
  onCue,
  onCuePrev,
  onCueNext,
  onTogglePause,
  onToggleBlackout,
  onCueMain,
  onMediaError,
  onUpdateProgram,
  layoutEditing,
  onToggleLayoutEditing,
  videoProgress,
  seekCommand,
  onSeekVideo,
  onVideoProgress,
}: PreviewPanelProps) {
  const shellRef = useRef<HTMLDivElement>(null)
  const selectedItemRef = useRef(selectedItem)
  selectedItemRef.current = selectedItem
  const dragRef = useRef<{
    pointerId: number
    role: TextLayerRole
    startX: number
    startY: number
    baseX: number
    baseY: number
    designPxPerCssPx: number
  } | null>(null)
  const [draggingLayer, setDraggingLayer] = useState<TextLayerRole | null>(null)
  const [seekDraft, setSeekDraft] = useState<number | null>(null)
  const seekDraftRef = useRef<number | null>(null)

  const selectedIsLive = selectedItem.id === liveItem.id
  const canDragTextLayers =
    selectedItem.kind === 'program' && selectedItem.source === 'template'
  const liveVideoPlaying =
    liveItem.source === 'external' &&
    liveItem.mediaKind === 'video' &&
    Boolean(liveItem.mediaUrl) &&
    !paused &&
    !blackout
  // A muted preview still decodes video. While a video is live, leave the
  // decoder to the audience window only (and never let pausing live start the
  // preview by accident).
  const freezePreviewVideo = selectedIsLive || liveVideoPlaying
  const showFrozenVideoNote =
    freezePreviewVideo &&
    selectedItem.source === 'external' &&
    selectedItem.mediaKind === 'video' &&
    Boolean(selectedItem.mediaUrl)
  const isProgressVideo =
    selectedItem.source === 'external' &&
    selectedItem.mediaKind === 'video' &&
    Boolean(selectedItem.mediaUrl) &&
    !selectedItem.mediaMissing
  const progressDuration = videoProgress?.duration ?? 0
  const progressCurrent = Math.min(
    videoProgress?.currentTime ?? 0,
    progressDuration > 0 ? progressDuration : Number.POSITIVE_INFINITY,
  )
  const displayedProgress = seekDraft ?? progressCurrent

  useEffect(() => {
    seekDraftRef.current = null
    setSeekDraft(null)
  }, [selectedItem.id, selectedIsLive ? cueNonce : 0])

  const commitVideoSeek = () => {
    const value = seekDraftRef.current
    if (value === null) return
    seekDraftRef.current = null
    setSeekDraft(null)
    onSeekVideo(value)
  }
  const isExternal = selectedItem.source === 'external'
  const isNoBackground = selectedItem.source === 'none'
  const hasMedia = Boolean(selectedItem.mediaUrl || selectedItem.mediaPath)
  const category = selectedItem.category
  const categoryMeta = category ? CATEGORY_META[category] : null
  const displayTitle =
    selectedItem.kind === 'main' ? event.title || '未命名晚会' : selectedItem.title
  const sourceLabel = isNoBackground
    ? '无背景 · 本地音乐'
    : isExternal
      ? selectedItem.mediaMissing
        ? '素材丢失'
        : hasMedia
          ? selectedItem.mediaKind === 'image'
            ? '现成图片'
            : '现成视频'
          : '演示视频占位'
      : `模板 · ${THEME_NAME[selectedItem.theme]}`
  const musicLabel = [selectedItem.musicTitle.trim(), selectedItem.musicArtist.trim()]
    .filter(Boolean)
    .join(' · ')
  const liveText = blackout
    ? '黑屏中'
    : paused
      ? `${formatCueLabel(liveItem)} · 已暂停`
      : formatCueLabel(liveItem)

  useEffect(() => {
    if (!layoutEditing) {
      dragRef.current = null
      setDraggingLayer(null)
      return
    }
    const shell = shellRef.current
    if (!shell) return

    const clampOffset = (value: number) =>
      Math.min(TITLE_OFFSET_MAX, Math.max(TITLE_OFFSET_MIN, value))

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return
      const item = selectedItemRef.current
      if (item.kind !== 'program' || item.source !== 'template') return
      let role: TextLayerRole | null = null
      const target = event.target
      for (const [candidate, selector] of TEXT_LAYER_HIT_TESTS) {
        if (target.closest(selector)) {
          role = candidate
          break
        }
      }
      if (!role) return
      const canvas = shell.querySelector('.scene-canvas')
      if (!(canvas instanceof HTMLElement)) return
      let baseX = 0
      let baseY = 0
      if (role === 'title') {
        baseX = item.titleOffsetX
        baseY = item.titleOffsetY
      } else if (role === 'performer') {
        baseX = item.performerOffsetX
        baseY = item.performerOffsetY
      } else {
        const layer = item.layerStyles?.[role] ?? DEFAULT_EXTRA_LAYER_STYLE
        baseX = layer.offsetX
        baseY = layer.offsetY
      }
      dragRef.current = {
        pointerId: event.pointerId,
        role,
        startX: event.clientX,
        startY: event.clientY,
        baseX,
        baseY,
        designPxPerCssPx: 4096 / canvas.getBoundingClientRect().width,
      }
      setDraggingLayer(role)
      event.preventDefault()
    }

    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || drag.pointerId !== event.pointerId) return
      const item = selectedItemRef.current
      const offsetX = clampOffset(
        drag.baseX + Math.round((event.clientX - drag.startX) * drag.designPxPerCssPx),
      )
      const offsetY = clampOffset(
        drag.baseY + Math.round((event.clientY - drag.startY) * drag.designPxPerCssPx),
      )
      if (drag.role === 'title') {
        if (item.titleOffsetX === offsetX && item.titleOffsetY === offsetY) return
        onUpdateProgram(item.id, { titleOffsetX: offsetX, titleOffsetY: offsetY })
      } else if (drag.role === 'performer') {
        if (item.performerOffsetX === offsetX && item.performerOffsetY === offsetY) return
        onUpdateProgram(item.id, { performerOffsetX: offsetX, performerOffsetY: offsetY })
      } else {
        const role = drag.role
        const previous = item.layerStyles?.[role] ?? DEFAULT_EXTRA_LAYER_STYLE
        if (previous.offsetX === offsetX && previous.offsetY === offsetY) return
        onUpdateProgram(item.id, {
          layerStyles: {
            ...item.layerStyles,
            [role]: { ...previous, offsetX, offsetY },
          },
        })
      }
      event.preventDefault()
    }

    const onPointerEnd = (event: PointerEvent) => {
      if (dragRef.current && dragRef.current.pointerId !== event.pointerId) return
      dragRef.current = null
      setDraggingLayer(null)
    }

    shell.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerEnd)
    window.addEventListener('pointercancel', onPointerEnd)
    return () => {
      shell.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener('pointercancel', onPointerEnd)
      dragRef.current = null
    }
  }, [layoutEditing, selectedItem.id, selectedItem.source, selectedItem.theme, onUpdateProgram])

  return (
    <main className="center-panel">
      <div className="preview-head">
        <div className="preview-head__left">
          <span className="preview-head__title">
            <Eye size={16} />
            画面预览
          </span>
          <span className="preview-head__hint">
            {layoutEditing
              ? canDragTextLayers
                ? '按住任意文字拖动 · 位置自动保存'
                : '自由拖动只对“模板生成”的节目生效'
              : '修改右侧内容，画面会即时生成'}
          </span>
          <button
            type="button"
            className={`layout-edit-toggle${layoutEditing ? ' is-active' : ''}`}
            onClick={(mouseEvent) => {
              mouseEvent.currentTarget.blur()
              onToggleLayoutEditing()
            }}
            aria-pressed={layoutEditing}
            title="开启后可独立拖动标题、名字、顶栏、品类/序号、底部文案和水印"
          >
            <Move size={13} />
            {layoutEditing ? '完成拖动' : '自由拖动'}
          </button>
        </div>
        <div className="preview-head__right">
          <div
            className={`live-readout${blackout ? ' is-blackout' : ''}`}
            title={`大屏正在显示：${liveText}`}
          >
            <i className={`live-readout__dot${selectedIsLive ? ' is-on' : ''}`} />
            <span className="live-readout__label">大屏正在显示</span>
            <strong className="live-readout__item">{liveText}</strong>
          </div>
          <span className="resolution-chip">4096 × 2160</span>
        </div>
      </div>

      <div
        ref={shellRef}
        className={`preview-shell${layoutEditing ? ' is-layout-editing' : ''}${draggingLayer ? ' is-dragging-layer' : ''}`}
      >
        <span className="preview-shell__corner preview-shell__corner--tl" />
        <span className="preview-shell__corner preview-shell__corner--tr" />
        <span className="preview-shell__corner preview-shell__corner--bl" />
        <span className="preview-shell__corner preview-shell__corner--br" />
        <StageScene
          item={selectedItem}
          event={event}
          fit="preview"
          paused={selectedIsLive && paused}
          blackout={selectedIsLive && blackout}
          restartKey={selectedIsLive ? cueNonce : 0}
          freezeVideo={freezePreviewVideo}
          showDemoBadge
          onMediaError={onMediaError}
          seekCommand={seekCommand}
          onVideoProgress={onVideoProgress}
        />
        {selectedIsLive && blackout && (
          <div className="preview-blackout-note">观众屏已黑屏</div>
        )}
        <div className="preview-state-chip">
          <span className={selectedIsLive ? 'is-live' : ''}>
            {selectedIsLive ? '正在上屏' : '预览中'}
          </span>
          <span className="preview-state-chip__sep" />
          <span>{sourceLabel}</span>
          {showFrozenVideoNote && (
            <>
              <span className="preview-state-chip__sep" />
              <span
                className="preview-state-chip__perf"
                title="工作台预览已停在不重复解码，画面和声音以观众屏为准"
              >
                预览已暂停 · 省性能
              </span>
            </>
          )}
        </div>
      </div>

      <div className="preview-caption">
        <div className="preview-caption__main">
          {selectedIsLive && (
            <span className="live-tag live-tag--caption">
              <i />
              LIVE
            </span>
          )}
          <span className="caption-index">
            {selectedItem.kind === 'main'
              ? '主视觉'
              : `节目 ${pad2(selectedItem.number)}`}
          </span>
          <strong className="caption-title" title={displayTitle}>
            {displayTitle}
          </strong>
          {categoryMeta && (
            <span className={`ui-category ui-category--${category}`}>
              {categoryMeta.label}
            </span>
          )}
          {selectedItem.kind === 'program' && (
            <span className="caption-performer" title={selectedItem.performer}>
              {selectedItem.performer || '未填写表演者'}
            </span>
          )}
        </div>
        <div className="preview-caption__right">{sourceLabel}</div>
      </div>

      {isNoBackground && (
        <div className="music-reminder" data-music-reminder>
          <span className="music-reminder__badge">
            <Music2 size={13} />
            网易云音乐
          </span>
          <span className="music-reminder__song" title={musicLabel || undefined}>
            {musicLabel || '还没填歌名 / 歌手'}
          </span>
          <span className="music-reminder__hint">
            上屏时自动唤起 · 选好歌后切回工作台
          </span>
        </div>
      )}

      <div className="transport-wrap">
        {isProgressVideo && (
          <div
            className="video-progress"
            data-video-progress
            data-progress-owner={videoProgress?.owner ?? 'waiting'}
          >
            <div className="video-progress__head">
              <span>
                {selectedIsLive ? '观众屏视频' : '视频预览'}
                <span className="video-progress__hint">拖动定位</span>
              </span>
              <span className="video-progress__state">
                {videoProgress
                  ? videoProgress.paused
                    ? '已暂停'
                    : '播放中'
                  : '读取视频信息…'}
              </span>
            </div>
            <div className="video-progress__row">
              <span className="video-progress__time" aria-label="当前播放时间">
                {formatVideoTime(displayedProgress)}
              </span>
              <input
                type="range"
                className="video-progress__range"
                aria-label="视频播放进度"
                min={0}
                max={progressDuration > 0 ? progressDuration : 1}
                step={0.05}
                value={
                  progressDuration > 0
                    ? Math.min(displayedProgress, progressDuration)
                    : 0
                }
                disabled={!videoProgress || progressDuration <= 0}
                onChange={(inputEvent) => {
                  const value = Number(inputEvent.target.value)
                  seekDraftRef.current = value
                  setSeekDraft(value)
                }}
                onPointerUp={commitVideoSeek}
                onPointerCancel={commitVideoSeek}
                onKeyUp={commitVideoSeek}
                onBlur={commitVideoSeek}
              />
              <span className="video-progress__time" aria-label="视频总时长">
                {progressDuration > 0 ? formatVideoTime(progressDuration) : '--:--'}
              </span>
            </div>
          </div>
        )}

        <div className="transport">
          <div className="transport-group transport-group--sides">
            <button
              type="button"
              className="transport-button"
              onClick={(mouseEvent) => {
                mouseEvent.currentTarget.blur()
                onCuePrev()
              }}
              title="上屏上一画面（快捷键 P）"
            >
              <ChevronLeft size={17} />
              上一节目
              <kbd>P</kbd>
            </button>
            <button
              type="button"
              className="transport-button"
              onClick={(mouseEvent) => {
                mouseEvent.currentTarget.blur()
                onCueNext()
              }}
              title="上屏下一画面（快捷键 N）"
            >
              下一节目
              <ChevronRight size={17} />
              <kbd>N</kbd>
            </button>
          </div>

          <button
            type="button"
            className="cue-primary"
            onClick={(mouseEvent) => {
              mouseEvent.currentTarget.blur()
              onCue()
            }}
            title="把当前预览推送到观众屏（快捷键 Enter）"
          >
            <span className="cue-primary__icon">
              <MonitorUp size={21} />
            </span>
            <span className="cue-primary__text">
              <strong>{selectedIsLive ? '重新上屏' : '上屏'}</strong>
              <small>{selectedIsLive ? '从头播放当前画面' : '推送到观众屏'}</small>
            </span>
            <kbd>Enter</kbd>
          </button>

          <div className="transport-group transport-group--sides">
            <button
              type="button"
              className={`transport-button${paused ? ' is-active' : ''}`}
              onClick={(mouseEvent) => {
                mouseEvent.currentTarget.blur()
                onTogglePause()
              }}
              title="暂停/继续观众屏（快捷键 Space）"
            >
              {paused ? <Play size={17} /> : <Pause size={17} />}
              {paused ? '继续' : '暂停'}
            </button>
            <button
              type="button"
              className={`transport-button${blackout ? ' is-danger' : ''}`}
              onClick={(mouseEvent) => {
                mouseEvent.currentTarget.blur()
                onToggleBlackout()
              }}
              title="观众屏黑屏/恢复（快捷键 B）"
            >
              <Square size={14} fill="currentColor" />
              {blackout ? '恢复画面' : '黑屏'}
            </button>
          </div>
        </div>

        <div className="transport-footer">
          <div className="transport-footer__left">
            <span className="transport-sidebar-hint">
              <span className="keycap">
                <MonitorUp size={11} />
              </span>
              上屏前只需先预览，按 Enter 才会切换大屏
            </span>
          </div>
          <div className="transport-footer__right">
            <button
              type="button"
              className="ghost-button"
              onClick={(mouseEvent) => {
                mouseEvent.currentTarget.blur()
                onCueMain()
              }}
              title="一键回到晚会主视觉"
            >
              <Sparkles size={14} />
              回到主视觉
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
