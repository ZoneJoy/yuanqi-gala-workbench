import { useEffect, useRef, useState } from 'react'
import { Keyboard, Pause, Play, Square, X } from 'lucide-react'
import { formatCueLabel } from '../data'
import type { CueItem, EventInfo } from '../types'
import type { VideoProgressSample, VideoSeekCommand } from '../videoProgress'
import { StageScene } from './StageScene'

interface StageOverlayProps {
  liveItem: CueItem
  event: EventInfo
  paused: boolean
  blackout: boolean
  cueNonce: number
  onClose: () => void
  onTogglePause: () => void
  onToggleBlackout: () => void
  onMediaError?: (message: string) => void
  seekCommand?: VideoSeekCommand | null
  onVideoProgress?: (sample: VideoProgressSample) => void
}

export function StageOverlay({
  liveItem,
  event,
  paused,
  blackout,
  cueNonce,
  onClose,
  onTogglePause,
  onToggleBlackout,
  onMediaError,
  seekCommand,
  onVideoProgress,
}: StageOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const hideTimerRef = useRef<number | null>(null)
  const [hintVisible, setHintVisible] = useState(true)

  const revealHint = () => {
    setHintVisible(true)
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
    }
    hideTimerRef.current = window.setTimeout(() => {
      setHintVisible(false)
      hideTimerRef.current = null
    }, 4800)
  }

  useEffect(() => {
    overlayRef.current?.focus()
    revealHint()
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current)
      }
    }
  }, [])

  const keepFocus = (action: () => void) => {
    action()
    overlayRef.current?.focus()
  }

  return (
    <div
      ref={overlayRef}
      className={`stage-overlay${hintVisible ? '' : ' is-idle'}`}
      tabIndex={-1}
      data-stage-overlay
      onMouseMove={revealHint}
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) {
          overlayRef.current?.focus()
        }
      }}
    >
      <StageScene
        item={liveItem}
        event={event}
        fit="stage"
        paused={paused || blackout}
        blackout={blackout}
        restartKey={cueNonce}
        onMediaError={onMediaError}
        seekCommand={seekCommand}
        onVideoProgress={onVideoProgress}
      />

      <div
        className={`stage-hint${hintVisible ? ' is-visible' : ''}`}
        aria-hidden={!hintVisible}
      >
        <div className="stage-hint__live">
          <span className="stage-hint__pulse" />
          <span className="stage-hint__label">单屏模拟</span>
          <span className="stage-hint__item" title={formatCueLabel(liveItem)}>
            {blackout ? '黑屏中' : formatCueLabel(liveItem)}
          </span>
        </div>
        <div className="stage-hint__keys">
          <span>
            <Keyboard size={13} />
          </span>
          <kbd>Space</kbd>
          暂停
          <kbd>B</kbd>
          黑屏
          <kbd>N</kbd>
          <kbd>P</kbd>
          换节目
          <kbd>F10</kbd>
          退出
        </div>
        <div className="stage-hint__actions">
          <button
            type="button"
            onMouseDown={(mouseEvent) => mouseEvent.preventDefault()}
            onClick={() => keepFocus(onTogglePause)}
            title="暂停/继续（Space）"
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
            {paused ? '继续' : '暂停'}
          </button>
          <button
            type="button"
            onMouseDown={(mouseEvent) => mouseEvent.preventDefault()}
            onClick={() => keepFocus(onToggleBlackout)}
            title="黑屏/恢复（B）"
          >
            <Square size={11} fill="currentColor" />
            {blackout ? '恢复' : '黑屏'}
          </button>
          <button
            type="button"
            className="stage-hint__exit"
            onMouseDown={(mouseEvent) => mouseEvent.preventDefault()}
            onClick={onClose}
            title="退出观众屏（Esc / F10）"
          >
            <X size={14} />
            退出
          </button>
        </div>
      </div>
    </div>
  )
}
