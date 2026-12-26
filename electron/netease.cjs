'use strict'

/**
 * Locate the locally installed NetEase Cloud Music desktop client and start
 * it on explicit request. We intentionally do NOT automate playback or force
 * another application's window to the foreground; the operator switches to
 * NetEase themselves when the programme calls for local music.
 */

const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

let cachedExecutable = null

function existingExecutable(candidate) {
  if (typeof candidate !== 'string') return null
  const cleaned = candidate.trim().replace(/^"|"$/g, '')
  if (!cleaned) return null
  try {
    return fs.statSync(cleaned).isFile() ? cleaned : null
  } catch {
    return null
  }
}

/** Parse the command registered for Windows' orpheus:// protocol. */
function parseNeteaseExecutable(commandOutput) {
  if (typeof commandOutput !== 'string' || !commandOutput) return null
  const quoted = commandOutput.match(/"([^"\r\n]+\.exe)"/i)
  if (quoted) return quoted[1]
  const loose = commandOutput.match(/([A-Za-z]:\\[^\r\n"]+?\.exe)/i)
  return loose ? loose[1].trim() : null
}

function readProtocolExecutable() {
  try {
    const output = execFileSync(
      'reg.exe',
      ['query', 'HKCR\\orpheus\\shell\\open\\command', '/ve'],
      {
        encoding: 'buffer',
        timeout: 4000,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    )
    // The actual path is normally ASCII (e.g. D:\CloudMusic\cloudmusic.exe).
    return parseNeteaseExecutable(output.toString('utf8'))
  } catch {
    return null
  }
}

function commonCandidates(env) {
  const result = []
  const roots = [
    env.LOCALAPPDATA,
    env.APPDATA,
    env.ProgramFiles,
    env['ProgramFiles(x86)'],
  ].filter(Boolean)

  for (const root of roots) {
    result.push(
      path.join(root, 'NetEase', 'CloudMusic', 'cloudmusic.exe'),
      path.join(root, 'Programs', 'NetEase', 'CloudMusic', 'cloudmusic.exe'),
      path.join(root, 'CloudMusic', 'cloudmusic.exe'),
    )
  }
  for (const drive of ['C', 'D', 'E', 'F']) {
    result.push(
      `${drive}:\\CloudMusic\\cloudmusic.exe`,
      `${drive}:\\Program Files\\NetEase\\CloudMusic\\cloudmusic.exe`,
      `${drive}:\\Program Files (x86)\\NetEase\\CloudMusic\\cloudmusic.exe`,
    )
  }
  return result
}

/** Returns the installed cloudmusic.exe path or null. */
function findNeteaseExecutable({ env = process.env, forceRefresh = false } = {}) {
  if (!forceRefresh && cachedExecutable && existingExecutable(cachedExecutable)) {
    return cachedExecutable
  }

  const direct = existingExecutable(env.YUANQI_NETEASE_PATH)
  if (direct) {
    cachedExecutable = direct
    return direct
  }

  const fromProtocol = existingExecutable(readProtocolExecutable())
  if (fromProtocol) {
    cachedExecutable = fromProtocol
    return fromProtocol
  }

  for (const candidate of commonCandidates(env)) {
    const found = existingExecutable(candidate)
    if (found) {
      cachedExecutable = found
      return found
    }
  }

  cachedExecutable = null
  return null
}

/**
 * Explicitly start NetEase via the OS shell. If it is already in the
 * background, the user switches to it from the taskbar — no auto focus here.
 */
async function openNetease(openPath) {
  const executable = findNeteaseExecutable()
  if (!executable) {
    return {
      ok: false,
      error:
        '未找到本机的网易云音乐桌面客户端。请确认已安装网易云音乐，或先手动打开它再试。',
    }
  }

  try {
    const error = await openPath(executable)
    if (error) {
      return {
        ok: false,
        path: executable,
        error: `无法启动网易云音乐：${error}`,
      }
    }
    return { ok: true, path: executable }
  } catch (error) {
    return {
      ok: false,
      path: executable,
      error: `无法启动网易云音乐：${error && error.message ? error.message : String(error)}`,
    }
  }
}

module.exports = {
  findNeteaseExecutable,
  openNetease,
  parseNeteaseExecutable,
}
