import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MonitorUp,
  Music2,
  Pause,
  Play,
  Sparkles,
  Square,
} from 'lucide-react'
import { CATEGORY_META, THEME_NAME, formatCueLabel } from '../data'
import { pad2 } from '../utils'
import type { CueItem, EventInfo } from '../types'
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
}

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
}: PreviewPanelProps) {
  const selectedIsLive = selectedItem.id === liveItem.id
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

  return (
    <main className="center-panel">
      <div className="preview-head">
        <div className="preview-head__left">
          <span className="preview-head__title">
            <Eye size={16} />
            画面预览
          </span>
          <span className="preview-head__hint">修改右侧内容，画面会即时生成</span>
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

      <div className="preview-shell">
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
          showDemoBadge
          onMediaError={onMediaError}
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
