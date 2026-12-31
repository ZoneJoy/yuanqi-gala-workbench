import { useEffect, useState } from 'react'
import type { AudiencePayload } from './audience'
import { StageScene } from './components/StageScene'
import type { VideoSeekCommand } from './videoProgress'

/**
 * Rendered only in the dedicated audience BrowserWindow. It has no titlebar,
 * hints or controls: the operator works in the other window and every change
 * arrives over IPC from the main process.
 */
export function AudienceApp() {
  const [payload, setPayload] = useState<AudiencePayload | null>(null)
  const [seekCommand, setSeekCommand] = useState<VideoSeekCommand | null>(null)

  useEffect(() => {
    const audience = window.yuanqiDesktop?.audience
    if (!audience) return
    let active = true
    document.title = '元启 · 观众屏'
    document.documentElement.dataset.view = 'audience'

    void audience
      .getState()
      .then((state) => {
        if (active && state) setPayload(state)
      })
      .catch(() => {
        /* The next published snapshot will hydrate the screen. */
      })

    const unsubscribe = audience.onState((state) => {
      if (active) setPayload(state)
    })
    const unsubscribeCommand = audience.onVideoCommand((command) => {
      if (active) setSeekCommand(command)
    })
    return () => {
      active = false
      if (typeof unsubscribe === 'function') unsubscribe()
      if (typeof unsubscribeCommand === 'function') unsubscribeCommand()
    }
  }, [])

  if (!payload) {
    return (
      <div
        className="audience-screen audience-screen--waiting"
        data-audience-screen
        data-output-state="waiting"
        aria-hidden="true"
      />
    )
  }

  return (
    <div
      className="audience-screen"
      data-audience-screen
      data-output-state="live"
      data-live-id={payload.liveItem.id}
      data-paused={payload.paused ? 'true' : 'false'}
      data-blackout={payload.blackout ? 'true' : 'false'}
      data-cue-nonce={String(payload.cueNonce)}
      data-program-title={payload.liveItem.title}
    >
      <StageScene
        item={payload.liveItem}
        event={payload.event}
        fit="stage"
        paused={payload.paused || payload.blackout}
        blackout={payload.blackout}
        restartKey={payload.cueNonce}
        seekCommand={seekCommand}
        onVideoProgress={(sample) => {
          window.yuanqiDesktop?.audience.reportVideoProgress({
            ...sample,
            itemId: payload.liveItem.id,
            restartKey: payload.cueNonce,
          })
        }}
      />
    </div>
  )
}
