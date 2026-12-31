import { useEffect, useSyncExternalStore } from 'react'
import { Headphones, Mic, MicOff, RefreshCw, TriangleAlert, Volume2, X } from 'lucide-react'

export type MicMonitorStatus = 'idle' | 'connecting' | 'monitoring' | 'waiting'

export interface MicMonitorState {
  inputs: MediaDeviceInfo[]
  outputs: MediaDeviceInfo[]
  inputId: string
  outputId: string
  volume: number
  level: number
  enabled: boolean
  status: MicMonitorStatus
  error: string
}

interface ActiveAudio {
  stream: MediaStream
  context: AudioContext
  source: MediaStreamAudioSourceNode
  gain: GainNode
  analyser: AnalyserNode
  frame: number
  track: MediaStreamTrack
}

const initial: MicMonitorState = {
  inputs: [], outputs: [], inputId: '', outputId: 'default', volume: 70,
  level: 0, enabled: false, status: 'idle', error: '',
}
let state: MicMonitorState = initial
const listeners = new Set<() => void>()
let active: ActiveAudio | null = null
let wants = false
let starting = false
let watched = false
let pollTimer = 0

function update(patch: Partial<MicMonitorState>) {
  state = { ...state, ...patch }
  for (const listener of listeners) listener()
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
/** Selector hook: TopBar can subscribe only to the primitive it renders. */
export function useMicMonitor<T>(selector: (value: MicMonitorState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(state))
}

function deviceError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return '麦克风权限被拒绝。请在 Windows 设置 → 隐私 → 麦克风中允许桌面应用使用麦克风后重试。'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return '未找到可用的麦克风。插上声卡或麦克风后会自动重连。'
  if (name === 'NotReadableError') return '麦克风被其他程序占用，或设备暂不可用。关闭占用程序后重试。'
  return error instanceof Error ? error.message : String(error)
}

export async function refreshMicDevices() {
  if (!navigator.mediaDevices?.enumerateDevices) {
    update({ error: '当前环境不支持麦克风设备检测。请使用 Windows 桌面版。' })
    return
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    const inputs = devices.filter((device) => device.kind === 'audioinput')
    const outputs = devices.filter((device) => device.kind === 'audiooutput')
    const nextInput =
      inputs.find((device) => device.deviceId === state.inputId)?.deviceId ??
      inputs.find((device) => device.deviceId === 'default')?.deviceId ??
      inputs[0]?.deviceId ?? ''
    update({ inputs, outputs, inputId: nextInput })
  } catch (error) {
    update({ error: deviceError(error) })
  }
}

function releaseAudio() {
  const current = active
  active = null
  if (!current) return
  cancelAnimationFrame(current.frame)
  current.track.onended = null
  current.source.disconnect()
  current.gain.disconnect()
  current.analyser.disconnect()
  for (const track of current.stream.getTracks()) track.stop()
  void current.context.close().catch(() => {})
  update({ level: 0 })
}

async function connectMicrophone(preferredInput?: string) {
  if (!wants || starting || active) return
  starting = true
  update({ status: 'connecting', error: '' })
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('当前环境不支持麦克风实时监听，请使用 Windows 桌面版。')
    const deviceId = preferredInput ?? state.inputId
    const audio: MediaTrackConstraints = {
      echoCancellation: true, noiseSuppression: true, autoGainControl: false, channelCount: 1,
    }
    if (deviceId && deviceId !== 'default') audio.deviceId = { ideal: deviceId }
    const stream = await navigator.mediaDevices.getUserMedia({ audio })
    if (!wants) {
      for (const track of stream.getTracks()) track.stop()
      return
    }
    const track = stream.getAudioTracks()[0]
    if (!track) throw new Error('麦克风没有提供音频输入轨道。')
    const context = new AudioContext({ latencyHint: 'interactive' })
    await context.resume()
    const source = context.createMediaStreamSource(stream)
    const highpass = context.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 85
    const gain = context.createGain()
    gain.gain.value = (state.volume / 100) * 0.75
    const compressor = context.createDynamicsCompressor()
    compressor.threshold.value = -20
    compressor.knee.value = 18
    compressor.ratio.value = 12
    compressor.attack.value = 0.003
    compressor.release.value = 0.22
    const analyser = context.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.72
    source.connect(highpass)
    highpass.connect(gain)
    gain.connect(compressor)
    compressor.connect(analyser)
    analyser.connect(context.destination)
    if (state.outputId !== 'default') {
      const selectable = context as AudioContext & { setSinkId?: (id: string) => Promise<void> }
      if (selectable.setSinkId) await selectable.setSinkId(state.outputId)
    }
    const samples = new Uint8Array(analyser.fftSize)
    let lastLevelAt = 0
    const nextActive: ActiveAudio = { stream, context, source, gain, analyser, track, frame: 0 }
    const draw = (time: number) => {
      if (active !== nextActive) return
      analyser.getByteTimeDomainData(samples)
      let sum = 0
      for (const sample of samples) {
        const value = (sample - 128) / 128
        sum += value * value
      }
      if (time - lastLevelAt > 70) {
        lastLevelAt = time
        update({ level: Math.min(100, Math.round(Math.max(0, (Math.sqrt(sum / samples.length) - 0.008) * 520))) })
      }
      nextActive.frame = requestAnimationFrame(draw)
    }
    active = nextActive
    nextActive.frame = requestAnimationFrame(draw)
    track.onended = () => {
      if (active !== nextActive) return
      releaseAudio()
      if (wants) update({ status: 'waiting', error: '麦克风已断开，设备已自动释放；重新插入后自动重连。' })
    }
    update({ enabled: true, status: 'monitoring' })
    await refreshMicDevices()
  } catch (error) {
    releaseAudio()
    update({ error: deviceError(error), status: wants ? 'waiting' : 'idle' })
  } finally {
    starting = false
  }
}

/** One-click persistent monitoring using the current/default input. */
export function toggleMicMonitor() {
  if (wants) {
    wants = false
    releaseAudio()
    update({ enabled: false, status: 'idle', error: '' })
    return
  }
  wants = true
  update({ enabled: true })
  void connectMicrophone()
}

export async function changeMicInput(nextId: string) {
  update({ inputId: nextId })
  if (!wants) return
  releaseAudio()
  await connectMicrophone(nextId)
}

export async function changeMicOutput(nextId: string) {
  update({ outputId: nextId })
  const context = active?.context as (AudioContext & { setSinkId?: (id: string) => Promise<void> }) | undefined
  if (!context?.setSinkId) return
  try {
    await context.setSinkId(nextId === 'default' ? '' : nextId)
  } catch (error) {
    update({ error: `切换监听输出失败：${deviceError(error)}` })
  }
}

export function changeMicVolume(volume: number) {
  update({ volume })
  if (active) active.gain.gain.setTargetAtTime((volume / 100) * 0.75, active.context.currentTime, 0.03)
}

function onDeviceChange() {
  void refreshMicDevices().then(() => {
    if (wants && !active && !starting) void connectMicrophone(state.inputId)
  })
}

/** Starts device-change + periodic hot-plug detection once from TopBar. */
export function useMicMonitorWatch() {
  useEffect(() => {
    if (watched) return
    watched = true
    void refreshMicDevices()
    navigator.mediaDevices?.addEventListener('devicechange', onDeviceChange)
    pollTimer = window.setInterval(onDeviceChange, 1600)
    window.addEventListener('beforeunload', toggleStop)
    return () => {
      watched = false
      navigator.mediaDevices?.removeEventListener('devicechange', onDeviceChange)
      window.clearInterval(pollTimer)
      window.removeEventListener('beforeunload', toggleStop)
    }
  }, [])
}
function toggleStop() {
  wants = false
  releaseAudio()
}

export function MicrophoneMonitor({ onClose }: { onClose: () => void }) {
  const value = useMicMonitor((snapshot) => snapshot)
  const { inputs, outputs, inputId, outputId, volume, level, enabled, status, error } = value
  const statusLabel = status === 'monitoring' ? '正在监听' : status === 'connecting' ? '正在连接…' : status === 'waiting' ? '等待麦克风…' : '监听已关闭'
  return (
    <div className="monitor-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="monitor-dialog" role="dialog" aria-modal="true" aria-labelledby="monitor-title">
        <div className="monitor-head">
          <div><p className="monitor-eyebrow"><Mic size={14} /> 现场音频</p><h2 id="monitor-title">麦克风监听设置</h2></div>
          <button type="button" className="monitor-close" onClick={onClose} aria-label="关闭麦克风监听设置"><X size={18} /></button>
        </div>
        <div className="monitor-note"><Headphones size={16} /><span>关闭本窗口不会停止监听。顶栏的“监听中”按钮才是常驻开关；建议使用当前声卡默认输入，已启用系统回声消除、降噪与压缩限幅。</span></div>
        <div className="monitor-field">
          <label htmlFor="monitor-input">输入设备（麦克风 / 声卡）</label>
          <div className="monitor-select-row">
            <select id="monitor-input" value={inputId} onChange={(event) => { void changeMicInput(event.target.value) }}>
              {inputs.length === 0 && <option value="">未检测到输入设备</option>}
              {inputs.map((device, index) => <option key={device.deviceId || index} value={device.deviceId}>{device.label || `麦克风 ${index + 1}`}</option>)}
            </select>
            <button type="button" className="monitor-icon-button" title="刷新设备" onClick={() => { void refreshMicDevices() }}><RefreshCw size={15} /></button>
          </div>
        </div>
        <div className="monitor-field">
          <label htmlFor="monitor-output">监听输出设备（耳机 / 扬声器）</label>
          <select id="monitor-output" value={outputId} onChange={(event) => { void changeMicOutput(event.target.value) }}>
            <option value="default">系统默认输出</option>
            {outputs.map((device, index) => <option key={device.deviceId || index} value={device.deviceId}>{device.label || `扬声器 ${index + 1}`}</option>)}
          </select>
        </div>
        <div className="monitor-meter-card">
          <div className="monitor-meter-head"><span>输入电平</span><strong>{String(level).padStart(3, '0')}%</strong></div>
          <div className="monitor-meter" aria-label="麦克风输入电平" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}><i style={{ width: `${level}%` }} className={level > 82 ? 'is-hot' : ''} /></div>
        </div>
        <div className="monitor-field">
          <label htmlFor="monitor-volume"><span><Volume2 size={13} /> 监听音量</span><strong>{volume}%</strong></label>
          <input id="monitor-volume" type="range" min={0} max={100} step={1} value={volume} onChange={(event) => changeMicVolume(Number(event.target.value))} />
        </div>
        <div className="monitor-status-row"><span className={`monitor-status monitor-status--${status}`}><i />{statusLabel}</span><span className="monitor-device-count">输入 {inputs.length} · 输出 {outputs.length}</span></div>
        {error && <div className="monitor-error" role="alert"><TriangleAlert size={14} /><span>{error}</span></div>}
        <button type="button" className={`monitor-toggle${enabled ? ' is-on' : ''}`} onClick={toggleMicMonitor}>{enabled ? <MicOff size={16} /> : <Mic size={16} />}{enabled ? '关闭监听' : '开启监听（常驻）'}</button>
        <p className="monitor-footnote">拔掉设备会自动停止并释放；重新插入后自动重连。首次使用请在 Windows 中允许此程序访问麦克风。</p>
      </section>
    </div>
  )
}
