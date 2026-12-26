import { Check, CircleAlert, LoaderCircle } from 'lucide-react'
import type { SaveStatus } from '../persistence'

function formatSavedTime(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('zh-CN', {
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

interface SaveStatusBadgeProps {
  status: SaveStatus
  onRetry: () => void
}

/**
 * Compact, always-visible autosave readout in the titlebar. It intentionally
 * has a data attribute so the persistence tests can wait on a real state.
 */
export function SaveStatusBadge({ status, onRetry }: SaveStatusBadgeProps) {
  if (status.phase === 'loading' || status.phase === 'unavailable') return null

  const fileHint = status.filePath ? `\n存档位置：${status.filePath}` : ''
  const time = formatSavedTime(status.savedAt)

  if (status.phase === 'error') {
    return (
      <button
        type="button"
        className="save-status is-error"
        data-save-phase="error"
        onClick={(event) => {
          event.currentTarget.blur()
          onRetry()
        }}
        title={`保存失败：${status.error ?? '未知错误'}\n点击重试。${fileHint}`}
        aria-label={`自动保存失败，点击重试。${status.error ?? ''}`}
      >
        <CircleAlert size={13} />
        <span>保存失败 · 重试</span>
      </button>
    )
  }

  if (status.phase === 'saving') {
    return (
      <span
        className="save-status is-saving"
        data-save-phase="saving"
        role="status"
        aria-live="polite"
        title={`正在把改动写入本机…${fileHint}`}
      >
        <LoaderCircle size={13} className="save-status__spinner" />
        <span>正在保存…</span>
      </span>
    )
  }

  if (status.phase === 'saved') {
    return (
      <span
        className="save-status is-saved"
        data-save-phase="saved"
        role="status"
        aria-live="polite"
        title={`改动已自动保存到本机${time ? `（${time}）` : ''}${fileHint}`}
      >
        <Check size={13} strokeWidth={2.6} />
        <span>{time ? `已保存 ${time}` : '已保存'}</span>
      </span>
    )
  }

  return (
    <span
      className="save-status is-idle"
      data-save-phase="idle"
      role="status"
      title={`改动会自动保存到本机，重新打开可恢复。${fileHint}`}
    >
      <Check size={13} strokeWidth={2.6} />
      <span>自动保存已开启</span>
    </span>
  )
}
