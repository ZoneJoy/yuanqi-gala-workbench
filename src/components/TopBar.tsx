import {
  CircleHelp,
  Minus,
  MonitorUp,
  Pause,
  Square as MaximizeIcon,
  Square,
  Volume2,
  X as CloseIcon,
} from 'lucide-react'
import type { CueItem } from '../types'
import { formatCueLabel } from '../data'
import type { SaveStatus } from '../persistence'
import type { AudienceStatus } from '../audience'
import { SaveStatusBadge } from './SaveStatusBadge'

interface TopBarProps {
  eventTitle: string
  liveItem: CueItem
  paused: boolean
  blackout: boolean
  stageOpen: boolean
  audienceStatus: AudienceStatus
  saveStatus: SaveStatus
  onOpenHelp: () => void
  onOpenStage: () => void
  onRetrySave: () => void
}

export function TopBar({
  eventTitle,
  liveItem,
  paused,
  blackout,
  stageOpen,
  audienceStatus,
  saveStatus,
  onOpenHelp,
  onOpenStage,
  onRetrySave,
}: TopBarProps) {
  const isDesktop = Boolean(window.yuanqiDesktop?.isDesktop)
  const externalOpen = isDesktop && audienceStatus.open && audienceStatus.externalAvailable
  const audienceMode = externalOpen ? 'external' : stageOpen ? 'overlay' : 'idle'
  const audienceSize =
    audienceStatus.displayWidth && audienceStatus.displayHeight
      ? `${audienceStatus.displayWidth}×${audienceStatus.displayHeight}`
      : '外接屏'
  const audienceLabel = externalOpen
    ? '副屏输出中'
    : stageOpen
      ? '观众屏已打开'
      : '打开观众屏'
  const audienceTitle = externalOpen
    ? `观众屏正在外接屏全屏输出（${audienceSize}）。点击可重新定位。`
    : stageOpen
      ? '单屏全屏模拟中（Esc / F10 退出）。接入外接屏后会自动切换到外接屏输出。'
      : audienceStatus.externalAvailable
        ? `外接屏已就绪（${audienceSize}），点击可在外接屏打开观众屏。`
        : '未检测到外接屏，点击将进入单屏全屏模拟。'

  return (
    <header className="titlebar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <span>元</span>
        </div>
        <div className="brand-copy">
          <div className="brand-name">元启</div>
          <div className="brand-sub">晚会大屏工作台</div>
        </div>
      </div>

      <div className="titlebar-divider" aria-hidden="true" />

      <div className="titlebar-event" title={eventTitle}>
        <span className="titlebar-event__label">当前晚会</span>
        <span className="titlebar-event__name">{eventTitle}</span>
      </div>

      <div className="titlebar-right">
        <div
          className={`live-readout-pill${blackout ? ' is-blackout' : ''}${
            paused ? ' is-paused' : ''
          }`}
          title={`当前上屏：${formatCueLabel(liveItem)}`}
        >
          <span className="live-readout-pill__dot" />
          <span className="live-readout-pill__label">大屏</span>
          <span className="live-readout-pill__item">
            {blackout
              ? '黑屏中'
              : paused
                ? '已暂停'
                : liveItem.kind === 'main'
                  ? '主视觉'
                  : formatCueLabel(liveItem)}
          </span>
          {paused && !blackout && <Pause size={12} />}
          {blackout && <Square size={11} fill="currentColor" />}
        </div>

        <SaveStatusBadge status={saveStatus} onRetry={onRetrySave} />

        <span className="demo-badge">DEMO · 交互小样</span>

        <span
          className="audio-note"
          title="工作台预览静音；上屏后视频原声从观众屏播放"
        >
          <Volume2 size={14} />
          视频原声
        </span>

        <button
          type="button"
          className="icon-button topbar-help"
          onClick={(event) => {
            event.currentTarget.blur()
            onOpenHelp()
          }}
          aria-label="打开操作说明"
          title="操作说明"
        >
          <CircleHelp size={19} />
        </button>

        <button
          type="button"
          className={`open-stage-button${audienceMode !== 'idle' ? ' is-open' : ''}${
            externalOpen ? ' is-external' : ''
          }`}
          data-audience-mode={audienceMode}
          onClick={(event) => {
            event.currentTarget.blur()
            onOpenStage()
          }}
          title={audienceTitle}
        >
          <MonitorUp size={17} />
          {audienceLabel}
        </button>

        {isDesktop && (
          <div className="window-controls" aria-label="窗口控制">
            <button
              type="button"
              className="window-control"
              onClick={() => window.yuanqiDesktop?.windowControl('minimize')}
              title="最小化"
              aria-label="最小化窗口"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              className="window-control"
              onClick={() => window.yuanqiDesktop?.windowControl('maximize')}
              title="最大化 / 还原"
              aria-label="最大化或还原窗口"
            >
              <MaximizeIcon size={12} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="window-control window-control--close"
              onClick={() => window.yuanqiDesktop?.windowControl('close')}
              title="关闭"
              aria-label="关闭窗口"
            >
              <CloseIcon size={15} />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
