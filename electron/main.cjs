const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  ipcMain,
  nativeImage,
  protocol,
  screen,
  shell,
} = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { Readable } = require('node:stream')
const { createGalaStore } = require('./gala-store.cjs')
const { openNetease } = require('./netease.cjs')

const MEDIA_SCHEME = 'yuanqi-media'
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'mov', 'm4v']
const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp']
const VIDEO_EXTENSION_SET = new Set(VIDEO_EXTENSIONS)
const IMAGE_EXTENSION_SET = new Set(IMAGE_EXTENSIONS)
const MEDIA_CONTENT_TYPES = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

// Must run before app is ready. The custom scheme lets the renderer play files
// the user picked locally from both the file:// build and the Vite dev server.
protocol.registerSchemesAsPrivileged([
  {
    scheme: MEDIA_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
])

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

// Explicit override used by tests (and optionally a portable deployment) so
// the store can live in an isolated directory instead of the default profile.
if (process.env.YUANQI_USER_DATA_DIR) {
  app.setPath('userData', path.resolve(process.env.YUANQI_USER_DATA_DIR))
}

let mainWindow = null
let audienceWindow = null
let audienceDisplayId = null
let audienceState = null
let audienceDisplayTimer = null
let audienceResyncForce = false
let galaStore = null
let lastAcceptedRevision = -1
let lastSavedAt = null

function mediaKindForPath(filePath) {
  const extension = path.extname(filePath).toLowerCase().slice(1)
  if (VIDEO_EXTENSION_SET.has(extension)) return 'video'
  if (IMAGE_EXTENSION_SET.has(extension)) return 'image'
  return null
}

function mediaContentTypeForPath(filePath) {
  const extension = path.extname(filePath).toLowerCase().slice(1)
  return MEDIA_CONTENT_TYPES[extension] || 'application/octet-stream'
}

/**
 * Chromium's media loader probes MP4 files with byte ranges (it must fetch
 * `moov` at the end of a phone recording before playing). Return a single
 * satisfiable range, or null when the Range header is malformed.
 */
function parseSingleByteRange(rangeHeader, size) {
  if (!rangeHeader) return { start: 0, end: size - 1, partial: false }
  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
  if (!match || (match[1] === '' && match[2] === '')) return null

  const requestedStart = match[1] === '' ? null : Number(match[1])
  const requestedEnd = match[2] === '' ? null : Number(match[2])
  if (
    (requestedStart !== null && !Number.isSafeInteger(requestedStart)) ||
    (requestedEnd !== null && !Number.isSafeInteger(requestedEnd))
  ) {
    return null
  }

  let start
  let end
  if (requestedStart === null) {
    // Suffix range: bytes=-N means the last N bytes.
    const suffixLength = requestedEnd ?? 0
    if (suffixLength <= 0) return null
    start = Math.max(size - suffixLength, 0)
    end = size - 1
  } else {
    start = requestedStart
    end = requestedEnd === null ? size - 1 : Math.min(requestedEnd, size - 1)
  }
  if (start < 0 || start >= size || end < start) return null
  return { start, end, partial: true }
}

function isTrustedSender(event) {
  return Boolean(
    mainWindow &&
      !mainWindow.isDestroyed() &&
      event.sender === mainWindow.webContents,
  )
}

function isAudienceSender(event) {
  return Boolean(
    audienceWindow &&
      !audienceWindow.isDestroyed() &&
      event.sender === audienceWindow.webContents,
  )
}

function errorMessage(error) {
  return error && error.message ? error.message : String(error)
}

function persistSnapshot(rawState, revision) {
  if (!galaStore) {
    return { ok: false, error: '本地存档尚未就绪，请稍后再试。' }
  }
  if (!Number.isInteger(revision) || revision < 0) {
    return { ok: false, error: '保存请求无效。' }
  }
  // An older async save can arrive after the synchronous last-chance save
  // fired from beforeunload. Never let it overwrite the newer snapshot.
  if (revision < lastAcceptedRevision) {
    return { ok: true, stale: true, savedAt: lastSavedAt }
  }

  const result = galaStore.save(rawState)
  if (result.ok) {
    lastAcceptedRevision = revision
    lastSavedAt = result.savedAt
  }
  return result
}

function registerPersistenceIpc() {
  ipcMain.handle('gala:load-state', (event) => {
    if (!isTrustedSender(event)) {
      return {
        ok: false,
        source: 'reset',
        state: null,
        savedAt: null,
        missingMediaIds: [],
        filePath: '',
        error: '已拒绝来自未知窗口的存档读取请求。',
      }
    }
    try {
      const result = galaStore.load()
      if (typeof result.savedAt === 'string') lastSavedAt = result.savedAt
      return result
    } catch (error) {
      return {
        ok: false,
        source: 'reset',
        state: null,
        savedAt: null,
        missingMediaIds: [],
        filePath: galaStore.paths.statePath,
        error: `读取本地存档失败：${errorMessage(error)}`,
      }
    }
  })

  ipcMain.handle('gala:save-state', (event, state, revision) => {
    if (!isTrustedSender(event)) {
      return { ok: false, error: '已拒绝来自未知窗口的存档写入请求。' }
    }
    return persistSnapshot(state, revision)
  })

  ipcMain.on('gala:save-state-sync', (event, state, revision) => {
    try {
      event.returnValue = isTrustedSender(event)
        ? persistSnapshot(state, revision)
        : { ok: false, error: '已拒绝来自未知窗口的存档写入请求。' }
    } catch (error) {
      event.returnValue = {
        ok: false,
        error: `写入本地存档失败：${errorMessage(error)}`,
      }
    }
  })

  ipcMain.handle('gala:pick-media', async (event) => {
    if (!isTrustedSender(event)) {
      return { canceled: false, ok: false, error: '已拒绝未知窗口的素材选择请求。' }
    }

    const owner = BrowserWindow.fromWebContents(event.sender)
    if (!owner) {
      return { canceled: false, ok: false, error: '找不到主窗口，请重试。' }
    }

    let result
    try {
      result = await dialog.showOpenDialog(owner, {
        title: '选择现成背景素材',
        buttonLabel: '使用此素材',
        properties: ['openFile'],
        filters: [
          {
            name: '视频（推荐 MP4 / WebM）',
            extensions: VIDEO_EXTENSIONS,
          },
          { name: '图片（PNG / JPG / WebP）', extensions: IMAGE_EXTENSIONS },
          {
            name: '所有支持的视频和图片',
            extensions: [...VIDEO_EXTENSIONS, ...IMAGE_EXTENSIONS],
          },
        ],
      })
    } catch (error) {
      return {
        canceled: false,
        ok: false,
        error: `无法打开文件选择窗口：${errorMessage(error)}`,
      }
    }

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true }
    }

    const filePath = result.filePaths[0]
    const kind = mediaKindForPath(filePath)
    if (!kind) {
      return {
        canceled: false,
        ok: false,
        error: '请选择视频（推荐 MP4）或 PNG / JPG / WebP 图片。',
      }
    }

    try {
      const stats = await fs.promises.stat(filePath)
      if (!stats.isFile()) {
        return { canceled: false, ok: false, error: '选择的不是文件，请重试。' }
      }
      return {
        canceled: false,
        ok: true,
        path: filePath,
        name: path.basename(filePath),
        kind,
        size: stats.size,
        mtimeMs: stats.mtimeMs,
      }
    } catch (error) {
      return {
        canceled: false,
        ok: false,
        error: `无法读取所选素材：${errorMessage(error)}`,
      }
    }
  })
}

// ---------------------------------------------------------------------------
// Real second-display output
// ---------------------------------------------------------------------------

function pickExternalDisplay() {
  if (process.env.YUANQI_FORCE_SINGLE_SCREEN === '1') return null
  const primary = screen.getPrimaryDisplay()
  const external = screen.getAllDisplays().filter((item) => item.id !== primary.id)
  if (external.length === 0) return null
  if (audienceDisplayId !== null) {
    const remembered = external.find((item) => item.id === audienceDisplayId)
    if (remembered) return remembered
  }
  return external[0]
}

function getAudienceStatus() {
  const target = pickExternalDisplay()
  const open = Boolean(audienceWindow && !audienceWindow.isDestroyed())
  return {
    externalAvailable: Boolean(target),
    open,
    displayId: target ? target.id : null,
    displayWidth: target ? Math.round(target.size.width) : null,
    displayHeight: target ? Math.round(target.size.height) : null,
    displayLabel: target ? '外接屏' : null,
    fullscreen: open ? audienceWindow.isFullScreen() : false,
    message: target ? null : '未检测到第二显示器，可使用单屏全屏模拟。',
  }
}

function broadcastAudienceStatus() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (mainWindow.webContents.isDestroyed()) return
  try {
    mainWindow.webContents.send('gala:audience-status', getAudienceStatus())
  } catch {
    // The main renderer may still be loading; it asks getStatus on mount too.
  }
}

function pushAudienceState() {
  const win = audienceWindow
  if (!win || win.isDestroyed() || !audienceState) return
  if (win.webContents.isDestroyed()) return
  try {
    win.webContents.send('gala:audience-state', audienceState)
  } catch {
    // The audience renderer is not ready yet; it asks getState when mounted.
  }
}

function destroyAudienceWindow() {
  const win = audienceWindow
  audienceWindow = null
  audienceDisplayId = null
  if (win && !win.isDestroyed()) {
    try {
      win.destroy()
    } catch {
      // The window may already be in the process of closing.
    }
  }
}

function createAudienceWindow(display) {
  if (audienceWindow && !audienceWindow.isDestroyed()) return audienceWindow

  const bounds = display.bounds
  audienceDisplayId = display.id
  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    frame: false,
    show: false,
    fullscreen: true,
    fullscreenable: true,
    backgroundColor: '#000000',
    title: '元启 · 观众屏',
    autoHideMenuBar: true,
    skipTaskbar: true,
    focusable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required',
      devTools: !app.isPackaged,
    },
  })
  audienceWindow = win
  win.setMenuBarVisibility(false)

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('file:') || url.startsWith('http://localhost:')) return
    event.preventDefault()
  })
  win.webContents.on('did-finish-load', () => {
    if (audienceWindow === win) pushAudienceState()
  })

  win.once('ready-to-show', () => {
    if (win.isDestroyed() || audienceWindow !== win) return
    try {
      win.setBounds(display.bounds)
      win.setFullScreen(true)
      win.showInactive()
    } catch (error) {
      console.error('无法显示外接屏观众窗口：', error)
    }
    pushAudienceState()
    broadcastAudienceStatus()
  })

  win.on('closed', () => {
    if (audienceWindow === win) {
      audienceWindow = null
      audienceDisplayId = null
    }
    broadcastAudienceStatus()
  })

  const devServerUrl = process.env.VITE_DEV_SERVER_URL
  if (devServerUrl) {
    const audienceUrl = new URL(devServerUrl)
    audienceUrl.searchParams.set('view', 'audience')
    win.loadURL(audienceUrl.toString())
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
      query: { view: 'audience' },
    })
  }
  broadcastAudienceStatus()
  return win
}

function resyncAudienceWindows(forceRecreate = false) {
  if (!app.isReady()) return
  const target = pickExternalDisplay()
  if (!target) {
    destroyAudienceWindow()
    broadcastAudienceStatus()
    return
  }

  const current =
    audienceWindow && !audienceWindow.isDestroyed() ? audienceWindow : null
  if (current) {
    const currentDisplay = screen.getDisplayMatching(current.getBounds())
    if (!forceRecreate && currentDisplay.id === target.id) {
      audienceDisplayId = target.id
      broadcastAudienceStatus()
      return
    }
    destroyAudienceWindow()
  }
  createAudienceWindow(target)
  broadcastAudienceStatus()
}

function scheduleAudienceResync(forceRecreate = false) {
  if (forceRecreate) audienceResyncForce = true
  if (audienceDisplayTimer) clearTimeout(audienceDisplayTimer)
  audienceDisplayTimer = setTimeout(() => {
    audienceDisplayTimer = null
    const force = audienceResyncForce
    audienceResyncForce = false
    resyncAudienceWindows(force)
  }, 450)
}

function ensureAudienceWindow() {
  const target = pickExternalDisplay()
  if (!target) {
    destroyAudienceWindow()
    broadcastAudienceStatus()
    return {
      ok: false,
      error: '未检测到外接显示器，请确认 HDMI 已连接且 Windows 已设为“扩展”。',
      status: getAudienceStatus(),
    }
  }

  const current =
    audienceWindow && !audienceWindow.isDestroyed() ? audienceWindow : null
  if (!current) {
    createAudienceWindow(target)
  } else {
    const currentDisplay = screen.getDisplayMatching(current.getBounds())
    if (currentDisplay.id !== target.id) {
      destroyAudienceWindow()
      createAudienceWindow(target)
    } else {
      audienceDisplayId = target.id
      if (!current.isVisible()) current.showInactive()
      if (!current.isFullScreen()) current.setFullScreen(true)
      pushAudienceState()
    }
  }
  broadcastAudienceStatus()
  return { ok: true, status: getAudienceStatus() }
}

function sanitizeVideoProgress(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (
    typeof raw.currentTime !== 'number' ||
    !Number.isFinite(raw.currentTime) ||
    raw.currentTime < 0 ||
    typeof raw.duration !== 'number' ||
    !Number.isFinite(raw.duration) ||
    raw.duration < 0
  ) {
    return null
  }
  return {
    currentTime: raw.currentTime,
    duration: raw.duration,
    paused: Boolean(raw.paused),
    ended: Boolean(raw.ended),
    readyState: Number.isInteger(raw.readyState)
      ? Math.max(0, Math.min(4, raw.readyState))
      : 0,
  }
}

function validVideoSeekCommand(raw) {
  return Boolean(
    raw &&
      typeof raw === 'object' &&
      Number.isInteger(raw.token) &&
      raw.token >= 0 &&
      typeof raw.itemId === 'string' &&
      raw.itemId.length > 0 &&
      raw.itemId.length <= 100 &&
      Number.isInteger(raw.restartKey) &&
      raw.restartKey >= 0 &&
      typeof raw.time === 'number' &&
      Number.isFinite(raw.time) &&
      raw.time >= 0,
  )
}

function registerAudienceIpc() {
  ipcMain.handle('gala:audience-status', (event) => {
    if (!isTrustedSender(event)) return null
    return getAudienceStatus()
  })

  ipcMain.handle('gala:audience-ensure', (event) => {
    if (!isTrustedSender(event)) {
      return {
        ok: false,
        error: '已拒绝来自未知窗口的观众屏请求。',
        status: getAudienceStatus(),
      }
    }
    try {
      return ensureAudienceWindow()
    } catch (error) {
      return {
        ok: false,
        error: `无法打开外接屏输出：${errorMessage(error)}`,
        status: getAudienceStatus(),
      }
    }
  })

  ipcMain.handle('gala:audience-get-state', (event) => {
    if (!isAudienceSender(event)) return null
    return audienceState
  })

  ipcMain.on('gala:audience-publish', (event, payload) => {
    if (!isTrustedSender(event)) return
    if (!payload || typeof payload !== 'object') return
    audienceState = payload
    if (audienceWindow && !audienceWindow.isDestroyed()) {
      pushAudienceState()
    } else {
      // If the audience window was closed or a display was just plugged in,
      // the next edit / 上屏 press brings it back automatically.
      const target = pickExternalDisplay()
      if (target) createAudienceWindow(target)
    }
  })

  // Audience window → workbench: the real <video> there is the only playback
  // while live (the preview is frozen for performance). Reports are tagged by
  // main with the currently published item/cue generation so stale samples
  // from a previous programme can never move the workbench slider.
  ipcMain.on('gala:audience-video-progress', (event, raw) => {
    if (!isAudienceSender(event) || !audienceState) return
    if (!raw || typeof raw !== 'object') return
    if (raw.itemId !== audienceState.liveItem.id) return
    if (raw.restartKey !== audienceState.cueNonce) return
    const sample = sanitizeVideoProgress(raw)
    if (!sample) return
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.webContents.isDestroyed()) return
    try {
      mainWindow.webContents.send('gala:video-progress', {
        ...sample,
        owner: 'audience',
        itemId: audienceState.liveItem.id,
        restartKey: audienceState.cueNonce,
        updatedAt: Date.now(),
      })
    } catch {
      /* The workbench may be closing. */
    }
  })

  // Workbench → audience: forward an explicit, validated seek request only.
  ipcMain.on('gala:audience-video-command', (event, command) => {
    if (!isTrustedSender(event) || !validVideoSeekCommand(command)) return
    if (!audienceWindow || audienceWindow.isDestroyed()) return
    if (audienceWindow.webContents.isDestroyed()) return
    try {
      audienceWindow.webContents.send('gala:audience-video-command', {
        token: command.token,
        itemId: command.itemId,
        restartKey: command.restartKey,
        time: command.time,
      })
    } catch {
      /* The audience window may have just closed. */
    }
  })
}

function registerNeteaseIpc() {
  ipcMain.handle('gala:open-netease', async (event) => {
    if (!isTrustedSender(event)) {
      return { ok: false, error: '已拒绝来自未知窗口的网易云唤起请求。' }
    }
    return openNetease((executable) => shell.openPath(executable))
  })
}

function registerMediaProtocol() {
  protocol.handle(MEDIA_SCHEME, async (request) => {
    try {
      const requestUrl = new URL(request.url)
      if (requestUrl.hostname !== 'asset') {
        return new Response('Not found', { status: 404 })
      }

      const encodedPath = requestUrl.pathname.replace(/^\//, '')
      if (!encodedPath) return new Response('Not found', { status: 404 })

      const filePath = decodeURIComponent(encodedPath)
      if (!path.isAbsolute(filePath) || filePath.includes('\u0000')) {
        return new Response('Forbidden', { status: 403 })
      }
      if (!mediaKindForPath(filePath)) {
        return new Response('Unsupported media type', { status: 403 })
      }

      const stats = await fs.promises.stat(filePath)
      if (!stats.isFile()) return new Response('Not found', { status: 404 })

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method not allowed', {
          status: 405,
          headers: { Allow: 'GET, HEAD' },
        })
      }

      const size = stats.size
      if (size <= 0) {
        return new Response(null, {
          status: 200,
          headers: {
            'Content-Type': mediaContentTypeForPath(filePath),
            'Content-Length': '0',
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-store',
          },
        })
      }

      const range = parseSingleByteRange(request.headers.get('range'), size)
      if (!range) {
        return new Response(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' },
        })
      }

      const headers = {
        'Content-Type': mediaContentTypeForPath(filePath),
        'Content-Length': String(range.end - range.start + 1),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
        'Last-Modified': stats.mtime.toUTCString(),
      }
      if (range.partial) {
        headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`
      }
      if (request.method === 'HEAD') {
        return new Response(null, { status: range.partial ? 206 : 200, headers })
      }

      // File URLs fetched through net.fetch ignore Range headers. Stream the
      // requested slice ourselves so Chromium can probe large phone MP4s
      // (their moov atom is often at the very end) and seek without loading
      // the whole video into memory.
      const stream = fs.createReadStream(filePath, {
        start: range.start,
        end: range.end,
      })
      return new Response(Readable.toWeb(stream), {
        status: range.partial ? 206 : 200,
        headers,
      })
    } catch {
      return new Response('Media not available', { status: 404 })
    }
  })
}

function createWindow() {
  const iconPath = path.join(__dirname, 'icon.png')
  const icon = nativeImage.createFromPath(iconPath)
  const workArea = screen.getPrimaryDisplay().workAreaSize

  mainWindow = new BrowserWindow({
    width: Math.min(1600, workArea.width),
    height: Math.min(1000, workArea.height),
    minWidth: 1180,
    minHeight: 700,
    center: true,
    frame: false,
    thickFrame: true,
    show: false,
    backgroundColor: '#0b0807',
    title: '元启 · 晚会大屏工作台（Demo）',
    icon: icon.isEmpty() ? undefined : icon,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required',
      devTools: !app.isPackaged,
    },
  })

  Menu.setApplicationMenu(null)

  const devServerUrl = process.env.VITE_DEV_SERVER_URL
  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl)
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('file:') || url.startsWith('http://localhost:')) return
    event.preventDefault()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
    destroyAudienceWindow()
  })
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.yuanqi.gala.stage')
  galaStore = createGalaStore({ userDataDir: app.getPath('userData') })
  registerPersistenceIpc()
  registerAudienceIpc()
  registerNeteaseIpc()
  registerMediaProtocol()
  createWindow()
  resyncAudienceWindows()

  screen.on('display-added', () => {
    scheduleAudienceResync()
  })
  screen.on('display-removed', () => {
    scheduleAudienceResync()
  })
  screen.on('display-metrics-changed', (_event, display, changedMetrics) => {
    const geometryChanged = changedMetrics.some(
      (metric) =>
        metric === 'bounds' || metric === 'scaleFactor' || metric === 'rotation',
    )
    if (geometryChanged && display.id === audienceDisplayId) {
      scheduleAudienceResync(true)
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
      resyncAudienceWindows()
    }
  })
})

ipcMain.on('window-control', (event, action) => {
  const window = BrowserWindow.fromWebContents(event.sender)
  if (!window) return

  if (action === 'minimize') window.minimize()
  if (action === 'maximize') {
    if (window.isMaximized()) window.unmaximize()
    else window.maximize()
  }
  if (action === 'close') window.close()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
