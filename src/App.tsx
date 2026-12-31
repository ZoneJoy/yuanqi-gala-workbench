import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, CircleAlert, LoaderCircle, X } from 'lucide-react'
import {
  DEFAULT_EVENT,
  MAIN_VISUAL,
  MAX_PROGRAMS,
  buildPrograms,
  createBlankProgram,
  formatCueLabel,
  nextProgramId,
  renumberPrograms,
} from './data'
import type { CueItem, EventInfo } from './types'
import { CueSidebar } from './components/CueSidebar'
import { HelpModal } from './components/HelpModal'
import { Inspector } from './components/Inspector'
import { PreviewPanel } from './components/PreviewPanel'
import { StageOverlay } from './components/StageOverlay'
import { TopBar } from './components/TopBar'
import { MicrophoneMonitor } from './components/MicrophoneMonitor'
import {
  AUTOSAVE_DELAY_MS,
  DEFAULT_SELECTED_ID,
  createPersistedState,
  fingerprintPersistedState,
  hydratePersistedState,
  mediaUrlForPath,
} from './persistence'
import type { LoadStateResult, PersistedState, SaveStatus } from './persistence'
import { EMPTY_AUDIENCE_STATUS, audienceDisplayText } from './audience'
import type { AudiencePayload, AudienceStatus } from './audience'
import type {
  VideoProgressSample,
  VideoProgressState,
  VideoSeekCommand,
} from './videoProgress'

type ToastTone = 'success' | 'warning'
interface ToastState {
  id: number
  text: string
  tone: ToastTone
}

interface PendingSave {
  snapshot: PersistedState
  fingerprint: string
}

function App() {
  const isDesktop = Boolean(window.yuanqiDesktop?.isDesktop)
  const hasPersistence = Boolean(window.yuanqiDesktop?.persistence)
  const [event, setEvent] = useState<EventInfo>({ ...DEFAULT_EVENT })
  const [programs, setPrograms] = useState<CueItem[]>(() => buildPrograms())
  const [selectedId, setSelectedId] = useState(DEFAULT_SELECTED_ID)
  const [liveId, setLiveId] = useState('main')
  const [blackout, setBlackout] = useState(false)
  const [paused, setPaused] = useState(false)
  const [cueNonce, setCueNonce] = useState(0)
  const [videoProgress, setVideoProgress] = useState<VideoProgressState | null>(null)
  const [videoSeek, setVideoSeek] = useState<VideoSeekCommand | null>(null)
  const videoSeekTokenRef = useRef(0)
  const [stageOpen, setStageOpen] = useState(false)
  const [layoutEditing, setLayoutEditing] = useState(false)
  const [audienceStatus, setAudienceStatus] = useState<AudienceStatus>(() => ({
    ...EMPTY_AUDIENCE_STATUS,
  }))
  const [helpOpen, setHelpOpen] = useState(false)
  const [monitorOpen, setMonitorOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [ready, setReady] = useState(() => !hasPersistence)
  const [loadNotice, setLoadNotice] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(() => ({
    phase: hasPersistence ? 'loading' : 'unavailable',
    savedAt: null,
    error: null,
    filePath: null,
  }))

  const toastTimerRef = useRef<number | null>(null)
  const toastIdRef = useRef(0)
  const latestSnapshotRef = useRef<PersistedState | null>(null)
  const latestFingerprintRef = useRef<string | null>(null)
  const lastSavedFingerprintRef = useRef<string | null>(null)
  const savedAtRef = useRef<string | null>(null)
  const pendingSaveRef = useRef<PendingSave | null>(null)
  const saveInFlightRef = useRef(false)
  const saveRevisionRef = useRef(0)
  const audienceStatusRef = useRef<AudienceStatus>({ ...EMPTY_AUDIENCE_STATUS })

  // Fixed ceremony cues sit outside the editable programme flow:
  // 升旗 → 班长发言 → 主视觉 → 节目单 → 班主任总结发言.
  const allItems = useMemo(() => {
    const fixed = (id: string) => programs.find((program) => program.id === id)
    const regular = programs.filter(
      (program) => !['p91', 'p92', 'p93'].includes(program.id),
    )
    return [
      ...(fixed('p91') ? [fixed('p91')!] : []),
      ...(fixed('p92') ? [fixed('p92')!] : []),
      MAIN_VISUAL,
      ...regular,
      ...(fixed('p93') ? [fixed('p93')!] : []),
    ]
  }, [programs])
  const selectedItem =
    allItems.find((item) => item.id === selectedId) ?? MAIN_VISUAL
  const liveItem = allItems.find((item) => item.id === liveId) ?? MAIN_VISUAL
  const selectedIsLive = selectedItem.id === liveItem.id
  const liveVideoPlaying =
    liveItem.source === 'external' &&
    liveItem.mediaKind === 'video' &&
    Boolean(liveItem.mediaUrl) &&
    !paused &&
    !blackout
  const previewVideoFrozen = selectedIsLive || liveVideoPlaying
  const activeVideoOwner: VideoProgressState['owner'] | null = selectedIsLive
    ? stageOpen
      ? 'stage'
      : audienceStatus.open
        ? 'audience'
        : null
    : previewVideoFrozen
      ? null
      : 'preview'
  const activeVideoRestartKey = selectedIsLive ? cueNonce : 0
  const activeVideoProgress =
    videoProgress &&
    videoProgress.owner === activeVideoOwner &&
    videoProgress.itemId === selectedItem.id &&
    videoProgress.restartKey === activeVideoRestartKey
      ? videoProgress
      : null
  const snapshot = useMemo(
    () => createPersistedState(event, programs, selectedId),
    [event, programs, selectedId],
  )
  const snapshotFingerprint = useMemo(
    () => fingerprintPersistedState(snapshot),
    [snapshot],
  )

  const showToast = useCallback((text: string, tone: ToastTone = 'success') => {
    toastIdRef.current += 1
    setToast({ id: toastIdRef.current, text, tone })
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 2800)
  }, [])

  const applyAudienceStatus = useCallback(
    (next: AudienceStatus, announce: boolean) => {
      const previous = audienceStatusRef.current
      audienceStatusRef.current = next
      setAudienceStatus(next)
      if (!announce) return

      if (next.open && !previous.open) {
        showToast(
          `已连接${audienceDisplayText(next)}，观众屏已自动输出；点“上屏”即可切换画面`,
        )
      } else if (!next.open && previous.open && !next.externalAvailable) {
        showToast('外接屏已断开，观众屏输出已停止', 'warning')
      } else if (!next.open && previous.open && next.externalAvailable) {
        showToast(
          '观众屏输出窗口已关闭；点“打开观众屏”或再次“上屏”可重新打开',
          'warning',
        )
      } else if (
        next.open &&
        previous.displayId !== null &&
        next.displayId !== previous.displayId
      ) {
        showToast(`观众屏已切换到 ${audienceDisplayText(next)}`)
      }
    },
    [showToast],
  )

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  // Subscribe to the main process's external-display status. When Windows
  // adds/removes an HDMI monitor the main process broadcasts it here.
  useEffect(() => {
    const audience = window.yuanqiDesktop?.audience
    if (!audience) return
    let active = true

    void audience
      .getStatus()
      .then((status) => {
        if (active && status) applyAudienceStatus(status, true)
      })
      .catch((error) => {
        console.error('读取外接屏状态失败：', error)
      })

    const unsubscribe = audience.onStatus((status) => {
      if (active && status) applyAudienceStatus(status, true)
    })
    return () => {
      active = false
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [applyAudienceStatus])

  // Progress reports from the real HDMI audience window (relayed by main).
  // The single-screen StageOverlay and non-live workbench preview report
  // directly through StageScene callbacks below.
  useEffect(() => {
    const audience = window.yuanqiDesktop?.audience
    if (!audience || typeof audience.onVideoProgress !== 'function') return
    return audience.onVideoProgress((state) => setVideoProgress(state))
  }, [])

  // Publish only what the audience window needs. The real HDMI window is a
  // separate BrowserWindow; it receives this tiny snapshot through main.
  useEffect(() => {
    if (!ready) return
    const audience = window.yuanqiDesktop?.audience
    if (!audience) return
    const payload: AudiencePayload = {
      event,
      liveItem,
      paused,
      blackout,
      cueNonce,
    }
    audience.publish(payload)
  }, [ready, event, liveItem, paused, blackout, cueNonce])

  // Load the desktop snapshot once, before the workbench becomes interactive.
  useEffect(() => {
    const persistence = window.yuanqiDesktop?.persistence
    if (!persistence) return
    let cancelled = false

    const loadSavedState = async () => {
      let result: LoadStateResult
      try {
        result = await persistence.loadState()
      } catch (error) {
        if (cancelled) return
        console.error('读取本地存档失败：', error)
        setLoadNotice('读取本地存档失败，当前使用示例内容；改动仍会尝试自动保存。')
        const fallbackSnapshot = createPersistedState(
          DEFAULT_EVENT,
          buildPrograms(),
          DEFAULT_SELECTED_ID,
        )
        lastSavedFingerprintRef.current = fingerprintPersistedState(fallbackSnapshot)
        setSaveStatus((previous) => ({ ...previous, phase: 'idle', error: null }))
        setReady(true)
        return
      }
      if (cancelled) return

      const defaults = {
        event: { ...DEFAULT_EVENT },
        programs: buildPrograms(),
        selectedId: DEFAULT_SELECTED_ID,
      }
      let hydrated = defaults
      const notices: string[] = []

      if (result.state) {
        const restored = hydratePersistedState(
          result.state,
          defaults,
          result.missingMediaIds ?? [],
        )
        hydrated = restored.state
        if (restored.warnings.length > 0) {
          notices.push(
            `已恢复可识别的存档；${restored.warnings.length} 个无效字段使用了默认值。`,
          )
        }
      }

      if (result.source === 'backup' && result.message) notices.push(result.message)
      if (result.source === 'reset') {
        notices.push(result.message ?? '本地存档无法读取，已恢复为示例内容。')
      }
      if (!result.ok) {
        notices.push(result.error ?? '读取本地存档失败，当前使用示例内容。')
      }

      const missingCount = result.missingMediaIds?.length ?? 0
      if (missingCount > 0) {
        notices.push(
          `有 ${missingCount} 个背景素材文件找不到，请到对应节目的右侧面板重新选择；节目文字和设置已正常恢复。`,
        )
      }
      if (notices.length > 0) setLoadNotice(notices.join(' '))

      setEvent(hydrated.event)
      setPrograms(hydrated.programs)
      setSelectedId(hydrated.selectedId)

      const hydratedSnapshot = createPersistedState(
        hydrated.event,
        hydrated.programs,
        hydrated.selectedId,
      )
      const hydratedFingerprint = fingerprintPersistedState(hydratedSnapshot)
      latestSnapshotRef.current = hydratedSnapshot
      latestFingerprintRef.current = hydratedFingerprint
      lastSavedFingerprintRef.current = hydratedFingerprint
      savedAtRef.current = result.savedAt ?? null
      setSaveStatus({
        phase: result.savedAt ? 'saved' : 'idle',
        savedAt: result.savedAt ?? null,
        error: null,
        filePath: result.filePath ?? null,
      })
      setReady(true)
    }

    void loadSavedState()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    latestSnapshotRef.current = snapshot
    latestFingerprintRef.current = snapshotFingerprint
  }, [snapshot, snapshotFingerprint])

  // All saves run one at a time. If changes keep coming, only the newest
  // queued snapshot is kept; stale responses can never clobber newer content.
  const requestSave = useCallback(
    (targetSnapshot: PersistedState, fingerprint: string) => {
      const persistence = window.yuanqiDesktop?.persistence
      if (!persistence) return
      pendingSaveRef.current = { snapshot: targetSnapshot, fingerprint }
      if (saveInFlightRef.current) return

      saveInFlightRef.current = true
      void (async () => {
        try {
          while (pendingSaveRef.current) {
            const job = pendingSaveRef.current
            pendingSaveRef.current = null
            if (job.fingerprint === lastSavedFingerprintRef.current) continue

            setSaveStatus((previous) => ({
              ...previous,
              phase: 'saving',
              error: null,
            }))

            const revision = saveRevisionRef.current + 1
            saveRevisionRef.current = revision
            let result
            try {
              result = await persistence.saveState(job.snapshot, revision)
            } catch (error) {
              result = {
                ok: false,
                error: error instanceof Error ? error.message : String(error),
              }
            }

            if (!result.ok) {
              if (latestFingerprintRef.current === job.fingerprint) {
                setSaveStatus((previous) => ({
                  ...previous,
                  phase: 'error',
                  error: result.error ?? '写入本地存档失败',
                }))
              }
              continue
            }

            if (result.stale) {
              if (result.savedAt) {
                savedAtRef.current = result.savedAt
                setSaveStatus((previous) => ({
                  ...previous,
                  savedAt: result.savedAt ?? previous.savedAt,
                }))
              }
              continue
            }

            lastSavedFingerprintRef.current = job.fingerprint
            savedAtRef.current = result.savedAt ?? null
            const latestNow = latestFingerprintRef.current
            const savedLatest = latestNow === job.fingerprint
            setSaveStatus((previous) => ({
              ...previous,
              savedAt: result.savedAt ?? previous.savedAt,
              phase: savedLatest ? 'saved' : 'saving',
              error: savedLatest ? null : previous.error,
            }))

            // Handles a quick edit-and-revert while a previous save was in
            // flight: the disk caught up to an old snapshot, so queue the
            // snapshot that is on screen now.
            if (latestNow && latestNow !== lastSavedFingerprintRef.current) {
              const latestSnapshot = latestSnapshotRef.current
              if (latestSnapshot && !pendingSaveRef.current) {
                pendingSaveRef.current = {
                  snapshot: latestSnapshot,
                  fingerprint: latestNow,
                }
              }
            }
          }
        } finally {
          saveInFlightRef.current = false
        }
      })()
    },
    [],
  )

  useEffect(() => {
    if (!ready || !hasPersistence) return
    if (snapshotFingerprint === lastSavedFingerprintRef.current) {
      setSaveStatus((previous) => {
        if (previous.phase !== 'saving' && previous.phase !== 'error') return previous
        return {
          ...previous,
          phase: savedAtRef.current ? 'saved' : 'idle',
          error: null,
        }
      })
      return
    }

    setSaveStatus((previous) =>
      previous.phase === 'saving' && previous.error === null
        ? previous
        : { ...previous, phase: 'saving', error: null },
    )
    const timer = window.setTimeout(() => {
      requestSave(snapshot, snapshotFingerprint)
    }, AUTOSAVE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [snapshot, snapshotFingerprint, ready, hasPersistence, requestSave])

  const retrySave = useCallback(() => {
    const target = latestSnapshotRef.current
    const fingerprint = latestFingerprintRef.current
    if (!target || !fingerprint) return
    if (fingerprint === lastSavedFingerprintRef.current) {
      setSaveStatus((previous) => ({
        ...previous,
        phase: savedAtRef.current ? 'saved' : 'idle',
        error: null,
      }))
      return
    }
    requestSave(target, fingerprint)
  }, [requestSave])

  // Last-chance synchronous flush for the 450 ms debounce window when the
  // window closes. Revisions make sure an older async save cannot win later.
  useEffect(() => {
    if (!ready || !hasPersistence) return
    const flushBeforeUnload = () => {
      const persistence = window.yuanqiDesktop?.persistence
      if (!persistence) return
      const target = latestSnapshotRef.current
      const fingerprint = latestFingerprintRef.current
      if (!target || !fingerprint) return
      if (fingerprint === lastSavedFingerprintRef.current) return
      const revision = saveRevisionRef.current + 1
      saveRevisionRef.current = revision
      try {
        const result = persistence.saveStateSync(target, revision)
        if (result.ok && !result.stale) {
          lastSavedFingerprintRef.current = fingerprint
          savedAtRef.current = result.savedAt ?? savedAtRef.current
        } else if (!result.ok) {
          console.error('关闭窗口前保存失败：', result.error)
        }
      } catch (error) {
        console.error('关闭窗口前保存失败：', error)
      }
    }
    window.addEventListener('beforeunload', flushBeforeUnload)
    return () => window.removeEventListener('beforeunload', flushBeforeUnload)
  }, [ready, hasPersistence])

  useEffect(() => {
    if (selectedId === 'main') return
    const timer = window.setTimeout(() => {
      document
        .getElementById(`cue-${selectedId}`)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [selectedId])

  const updateProgram = useCallback(
    (id: string, patch: Partial<CueItem>) => {
      setPrograms((current) =>
        current.map((program) =>
          program.id === id ? { ...program, ...patch } : program,
        ),
      )
    },
    [],
  )

  const updateEvent = useCallback((patch: Partial<EventInfo>) => {
    setEvent((current) => ({ ...current, ...patch }))
  }, [])

  const addProgram = useCallback(() => {
    if (programs.length >= MAX_PROGRAMS) {
      showToast(`节目单最多支持 ${MAX_PROGRAMS} 个节目`, 'warning')
      return
    }
    const id = nextProgramId(programs)
    const nextNumber = programs.length + 1
    setPrograms([...renumberPrograms(programs), createBlankProgram(id, nextNumber)])
    setSelectedId(id)
    showToast(`已添加节目 ${String(nextNumber).padStart(2, '0')} · 新节目，可在右侧改名称和模板`)
  }, [programs, showToast])

  const insertProgramAfter = useCallback(
    (afterId: string) => {
      if (programs.length >= MAX_PROGRAMS) {
        showToast(`节目单最多支持 ${MAX_PROGRAMS} 个节目`, 'warning')
        return
      }
      const index = programs.findIndex((program) => program.id === afterId)
      if (index < 0) return
      const id = nextProgramId(programs)
      const inserted = [
        ...programs.slice(0, index + 1),
        createBlankProgram(id, index + 2),
        ...programs.slice(index + 1),
      ]
      setPrograms(renumberPrograms(inserted))
      setSelectedId(id)
      showToast(`已在第 ${String(index + 1).padStart(2, '0')} 个节目后插入新节目，现为第 ${String(index + 2).padStart(2, '0')} 个`)
    },
    [programs, showToast],
  )

  const moveProgram = useCallback(
    (id: string, direction: -1 | 1) => {
      const from = programs.findIndex((program) => program.id === id)
      const to = from + direction
      if (from < 0 || to < 0 || to >= programs.length) return
      const reordered = [...programs]
      const [moved] = reordered.splice(from, 1)
      reordered.splice(to, 0, moved)
      setPrograms(renumberPrograms(reordered))
      showToast(`已${direction < 0 ? '上移' : '下移'}《${moved.title || '未命名节目'}》到第 ${String(to + 1).padStart(2, '0')} 位`)
    },
    [programs, showToast],
  )

  const deleteProgram = useCallback(
    (id: string) => {
      const index = programs.findIndex((program) => program.id === id)
      if (index < 0) return
      const target = programs[index]
      if (target.mediaUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.mediaUrl)
      }
      const remaining = renumberPrograms(
        programs.filter((program) => program.id !== id),
      )
      setPrograms(remaining)
      if (selectedId === id) {
        setSelectedId(
          remaining[Math.min(index, remaining.length - 1)]?.id ?? 'main',
        )
      }
      if (liveId === id) {
        setLiveId('main')
        setPaused(false)
        setBlackout(false)
        setCueNonce((value) => value + 1)
      }
      showToast(`已删除节目《${target.title || '未命名节目'}》，后面的节目已重新编号`)
    },
    [programs, selectedId, liveId, showToast],
  )

  const selectItem = useCallback((id: string) => {
    setSelectedId(id)
  }, [])

  const openNetease = useCallback(async (): Promise<boolean> => {
    const api = window.yuanqiDesktop?.netease
    if (!api) {
      showToast('浏览器备用版不能唤起本机网易云音乐，请在桌面版使用', 'warning')
      return false
    }
    try {
      const result = await api.open()
      if (!result.ok) {
        showToast(result.error ?? '无法打开网易云音乐', 'warning')
        return false
      }
      return true
    } catch (error) {
      showToast(
        `打开网易云音乐失败：${error instanceof Error ? error.message : String(error)}`,
        'warning',
      )
      return false
    }
  }, [showToast])

  const cueItem = useCallback(
    (id: string) => {
      const item = allItems.find((entry) => entry.id === id)
      if (!item) return
      setLiveId(id)
      setSelectedId(id)
      setBlackout(false)
      setPaused(false)
      setCueNonce((value) => value + 1)
      showToast(`已上屏 · ${formatCueLabel(item)}`)
    },
    [allItems, showToast],
  )

  const cueSelected = useCallback(() => {
    cueItem(selectedId)
  }, [cueItem, selectedId])

  const cueStep = useCallback(
    (direction: number) => {
      const currentIndex = allItems.findIndex((item) => item.id === selectedId)
      const nextItem = allItems[currentIndex + direction]
      if (!nextItem) {
        showToast(
          direction > 0 ? '已经是最后一个画面' : '已经是第一个画面',
        )
        return
      }
      cueItem(nextItem.id)
    },
    [allItems, cueItem, selectedId, showToast],
  )

  const selectStep = useCallback(
    (direction: number) => {
      const currentIndex = allItems.findIndex((item) => item.id === selectedId)
      const nextItem = allItems[currentIndex + direction]
      if (nextItem) setSelectedId(nextItem.id)
    },
    [allItems, selectedId],
  )

  const togglePaused = useCallback(() => {
    const next = !paused
    setPaused(next)
    showToast(next ? '观众屏已暂停' : '观众屏继续播放')
  }, [paused, showToast])

  const toggleBlackout = useCallback(() => {
    const next = !blackout
    setBlackout(next)
    showToast(next ? '观众屏已黑屏' : '观众屏已恢复画面')
  }, [blackout, showToast])

  const seekVideo = useCallback(
    (time: number) => {
      if (!activeVideoOwner) return
      const duration = activeVideoProgress?.duration ?? 0
      const target = Math.max(0, duration > 0 ? Math.min(time, duration) : time)
      videoSeekTokenRef.current += 1
      const command: VideoSeekCommand = {
        token: videoSeekTokenRef.current,
        itemId: selectedItem.id,
        restartKey: activeVideoRestartKey,
        time: target,
      }
      setVideoSeek(command)
      if (activeVideoOwner === 'audience') {
        window.yuanqiDesktop?.audience.sendVideoCommand(command)
      }
      setVideoProgress((previous) =>
        previous &&
        previous.owner === activeVideoOwner &&
        previous.itemId === selectedItem.id &&
        previous.restartKey === activeVideoRestartKey
          ? { ...previous, currentTime: target, updatedAt: Date.now() }
          : previous,
      )
    },
    [
      activeVideoOwner,
      activeVideoProgress?.duration,
      activeVideoRestartKey,
      selectedItem.id,
    ],
  )

  const reportPreviewProgress = useCallback(
    (sample: VideoProgressSample) => {
      setVideoProgress({
        ...sample,
        owner: 'preview',
        itemId: selectedItem.id,
        restartKey: 0,
        updatedAt: Date.now(),
      })
    },
    [selectedItem.id],
  )

  const reportStageProgress = useCallback(
    (sample: VideoProgressSample) => {
      setVideoProgress({
        ...sample,
        owner: 'stage',
        itemId: liveItem.id,
        restartKey: cueNonce,
        updatedAt: Date.now(),
      })
    },
    [liveItem.id, cueNonce],
  )

  const closeStage = useCallback(() => {
    setStageOpen(false)
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {
        /* Browser may have already left fullscreen. */
      })
    }
  }, [])

  const showLocalStage = useCallback(() => {
    setSelectedId(liveId)
    setStageOpen(true)
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {
        /* Fullscreen is optional in this browser demo; the overlay still works. */
      })
    }
  }, [liveId])

  const openStage = useCallback(() => {
    setHelpOpen(false)
    const audience = window.yuanqiDesktop?.audience
    if (!audience) {
      showLocalStage()
      return
    }

    void (async () => {
      try {
        const status = await audience.getStatus()
        if (status) applyAudienceStatus(status, false)
        if (status?.externalAvailable) {
          const result = await audience.ensure()
          if (result?.status) applyAudienceStatus(result.status, false)
          if (result?.ok) {
            showToast(
              `观众屏已在外接屏输出（${result.status.displayWidth}×${result.status.displayHeight}）`,
            )
          } else {
            showToast(result?.error ?? '无法打开外接屏输出', 'warning')
          }
          return
        }
      } catch (error) {
        console.error('打开外接屏失败：', error)
        showToast(
          `打开外接屏失败：${error instanceof Error ? error.message : String(error)}`,
          'warning',
        )
        return
      }
      showToast('未检测到外接屏，已使用单屏全屏模拟', 'warning')
      showLocalStage()
    })()
  }, [applyAudienceStatus, showLocalStage, showToast])

  useEffect(() => {
    if (audienceStatus.open && stageOpen) closeStage()
  }, [audienceStatus.open, stageOpen, closeStage])

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && stageOpen) {
        setStageOpen(false)
      }
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [stageOpen])

  const importMedia = useCallback(
    (file: File) => {
      if (selectedItem.kind !== 'program') return
      const lowerName = file.name.toLowerCase()
      const isImage =
        file.type.startsWith('image/') ||
        /\.(png|jpe?g|webp|gif)$/.test(lowerName)
      const isVideo =
        file.type.startsWith('video/') ||
        /\.(mp4|webm|mov|m4v)$/.test(lowerName)
      if (!isImage && !isVideo) {
        showToast('请选择视频（推荐 MP4）或图片文件', 'warning')
        return
      }

      const objectUrl = URL.createObjectURL(file)
      updateProgram(selectedItem.id, {
        source: 'external',
        mediaPath: null,
        mediaUrl: objectUrl,
        mediaName: file.name,
        mediaKind: isImage ? 'image' : 'video',
        mediaMissing: false,
      })
      showToast(`已绑定现成背景 · ${file.name}`)
    },
    [selectedItem, showToast, updateProgram],
  )

  const pickMedia = useCallback(async () => {
    const persistence = window.yuanqiDesktop?.persistence
    if (!persistence || selectedItem.kind !== 'program') return
    try {
      const result = await persistence.pickMedia()
      if (result.canceled) return
      if (!result.ok) {
        showToast(result.error, 'warning')
        return
      }
      if (selectedItem.mediaUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(selectedItem.mediaUrl)
      }
      updateProgram(selectedItem.id, {
        source: 'external',
        mediaPath: result.path,
        mediaUrl: mediaUrlForPath(result.path, result.mtimeMs ?? Date.now()),
        mediaName: result.name,
        mediaKind: result.kind,
        mediaMissing: false,
      })
      showToast(`已绑定现成背景 · ${result.name}（已记住引用）`)
    } catch (error) {
      showToast(
        `选择素材失败：${error instanceof Error ? error.message : String(error)}`,
        'warning',
      )
    }
  }, [selectedItem, showToast, updateProgram])

  const clearMedia = useCallback(
    (id: string) => {
      const target = programs.find((program) => program.id === id)
      if (target?.mediaUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.mediaUrl)
      }
      updateProgram(id, {
        mediaPath: null,
        mediaUrl: null,
        mediaName: null,
        mediaKind: null,
        mediaMissing: false,
      })
      showToast('已移除素材引用，原文件不会被删除')
    },
    [programs, showToast, updateProgram],
  )

  const reportMediaError = useCallback(
    (id: string, message: string) => {
      setPrograms((current) => {
        const target = current.find((program) => program.id === id)
        if (!target || target.mediaMissing) return current
        return current.map((program) =>
          program.id === id ? { ...program, mediaMissing: true } : program,
        )
      })
      showToast(`素材无法读取（${message}），请在右侧重新选择文件`, 'warning')
    },
    [showToast],
  )

  useEffect(() => {
    const handleKeyDown = (keyboardEvent: KeyboardEvent) => {
      const target = keyboardEvent.target as HTMLElement | null
      const editable = target?.closest?.(
        'input, textarea, select, [contenteditable="true"]',
      )
      if (editable) return
      if (keyboardEvent.ctrlKey || keyboardEvent.metaKey || keyboardEvent.altKey) {
        return
      }

      if (helpOpen) {
        if (keyboardEvent.key === 'Escape') {
          keyboardEvent.preventDefault()
          setHelpOpen(false)
        }
        return
      }

      const key = keyboardEvent.key
      const lower = key.toLowerCase()
      const isSpace = key === ' ' || keyboardEvent.code === 'Space'
      const onControl = target?.closest?.(
        'button, a, [role="button"], [role="listitem"]',
      )

      if ((key === 'Enter' || isSpace) && onControl) return

      if (key === 'Enter') {
        keyboardEvent.preventDefault()
        if (!keyboardEvent.repeat) cueSelected()
        return
      }

      if (isSpace) {
        keyboardEvent.preventDefault()
        if (!keyboardEvent.repeat) togglePaused()
        return
      }

      if (lower === 'b') {
        keyboardEvent.preventDefault()
        if (!keyboardEvent.repeat) toggleBlackout()
        return
      }

      if (lower === 'n') {
        keyboardEvent.preventDefault()
        if (!keyboardEvent.repeat) cueStep(1)
        return
      }

      if (lower === 'p') {
        keyboardEvent.preventDefault()
        if (!keyboardEvent.repeat) cueStep(-1)
        return
      }

      if (key === 'ArrowDown' && !stageOpen) {
        keyboardEvent.preventDefault()
        selectStep(1)
        return
      }

      if (key === 'ArrowUp' && !stageOpen) {
        keyboardEvent.preventDefault()
        selectStep(-1)
        return
      }

      if ((key === 'F10' || key === 'Escape') && stageOpen) {
        keyboardEvent.preventDefault()
        closeStage()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    closeStage,
    cueSelected,
    cueStep,
    helpOpen,
    selectStep,
    stageOpen,
    toggleBlackout,
    togglePaused,
  ])

  if (!ready) {
    return (
      <div className="app-shell boot-screen" role="status" aria-live="polite">
        <div className="boot-screen__mark" aria-hidden="true">
          元
        </div>
        <div className="boot-screen__title">元启 · 晚会大屏工作台</div>
        <div className="boot-screen__sub">
          <LoaderCircle size={15} className="boot-screen__spinner" />
          正在读取本地存档…
        </div>
      </div>
    )
  }

  return (
    <div className={`app-shell${isDesktop ? ' is-desktop' : ''}`}>
      <TopBar
        eventTitle={event.title}
        liveItem={liveItem}
        paused={paused}
        blackout={blackout}
        stageOpen={stageOpen}
        audienceStatus={audienceStatus}
        saveStatus={saveStatus}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenMonitor={() => setMonitorOpen(true)}
        onOpenStage={openStage}
        onRetrySave={retrySave}
      />

      {loadNotice && (
        <div className="load-notice" role="status">
          <CircleAlert size={15} />
          <span>{loadNotice}</span>
          <button
            type="button"
            onClick={() => setLoadNotice(null)}
            aria-label="关闭存档提示"
            title="关闭提示"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="workbench">
        <CueSidebar
          programs={programs}
          event={event}
          selectedId={selectedId}
          liveId={liveId}
          onSelect={selectItem}
          onAddProgram={addProgram}
        />

        <PreviewPanel
          selectedItem={selectedItem}
          liveItem={liveItem}
          event={event}
          paused={paused}
          blackout={blackout}
          cueNonce={cueNonce}
          onCue={cueSelected}
          onCuePrev={() => cueStep(-1)}
          onCueNext={() => cueStep(1)}
          onTogglePause={togglePaused}
          onToggleBlackout={toggleBlackout}
          onCueMain={() => cueItem('main')}
          onMediaError={(message) => reportMediaError(selectedItem.id, message)}
          videoProgress={activeVideoProgress}
          seekCommand={videoSeek}
          onSeekVideo={seekVideo}
          onVideoProgress={reportPreviewProgress}
          onUpdateProgram={updateProgram}
          layoutEditing={layoutEditing}
          onToggleLayoutEditing={() => setLayoutEditing((value) => !value)}
        />

        <Inspector
          selectedItem={selectedItem}
          event={event}
          programs={programs}
          selectedIsLive={selectedIsLive}
          onEventChange={updateEvent}
          onUpdateProgram={updateProgram}
          onImportMedia={importMedia}
          onPickMedia={pickMedia}
          onOpenMusic={() => {
            void openNetease()
          }}
          onClearMedia={clearMedia}
          onDeleteProgram={deleteProgram}
          onMoveProgram={moveProgram}
          onInsertProgramAfter={insertProgramAfter}
        />
      </div>

      {toast && !stageOpen && (
        <div
          className={`toast${toast.tone === 'warning' ? ' toast--warning' : ''}`}
          role="status"
          aria-live="polite"
          key={toast.id}
        >
          <span className="toast__icon">
            {toast.tone === 'warning' ? (
              <CircleAlert size={14} strokeWidth={2.4} />
            ) : (
              <Check size={14} strokeWidth={2.5} />
            )}
          </span>
          {toast.text}
        </div>
      )}

      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
      {monitorOpen && <MicrophoneMonitor onClose={() => setMonitorOpen(false)} />}

      {stageOpen && (
        <StageOverlay
          liveItem={liveItem}
          event={event}
          paused={paused}
          blackout={blackout}
          cueNonce={cueNonce}
          onClose={closeStage}
          onTogglePause={togglePaused}
          onToggleBlackout={toggleBlackout}
onMediaError={(message) => reportMediaError(liveItem.id, message)}
seekCommand={videoSeek}
onVideoProgress={reportStageProgress}
/>
      )}
    </div>
  )
}

export default App
