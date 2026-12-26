import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Windows-first portable packager.
 *
 * Uses the Electron Windows runtime already installed in node_modules (the
 * normal result of `npm install` on Windows) and the built dist/index.html.
 * Packaging is done with Node + the built-in Windows tar.exe, so no Linux
 * `zip` / `unzip` tools are needed.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const packageJson = JSON.parse(
  fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
)

const appName = '元启大屏-Demo'
const exeName = '元启大屏.exe'
const zipName = `${appName}-win64.zip`
const releaseDir = path.join(root, 'release')
const unpackedDir = path.join(releaseDir, appName)
const outZip = path.join(releaseDir, zipName)
const shaPath = path.join(releaseDir, '元启大屏-Demo-win64.sha256')
const electronDist = path.join(root, 'node_modules', 'electron', 'dist')
const builtPage = path.join(root, 'dist', 'index.html')

function fail(message) {
  console.error(message)
  process.exit(1)
}

if (process.platform !== 'win32') {
  fail('当前打包脚本使用 Windows 上已安装的 Electron 运行时，请在 Windows 上运行。')
}
if (!fs.existsSync(path.join(electronDist, 'electron.exe'))) {
  fail('未找到 node_modules/electron/dist/electron.exe。请先在 Windows 上执行 npm install。')
}
if (!fs.existsSync(builtPage)) {
  fail('未找到 dist/index.html。请先运行 npm run build。')
}
for (const file of ['main.cjs', 'preload.cjs', 'gala-store.cjs', 'netease.cjs', 'icon.png']) {
  if (!fs.existsSync(path.join(root, 'electron', file))) {
    fail(`缺少 electron/${file}，无法打包。`)
  }
}

// Both paths are fixed, known locations inside this project.
fs.rmSync(unpackedDir, { recursive: true, force: true })
fs.rmSync(outZip, { force: true })
fs.rmSync(shaPath, { force: true })
fs.mkdirSync(releaseDir, { recursive: true })
fs.mkdirSync(unpackedDir, { recursive: true })

console.log('复制本机 Electron Windows 运行时…')
fs.cpSync(electronDist, unpackedDir, { recursive: true })

const originalExe = path.join(unpackedDir, 'electron.exe')
const renamedExe = path.join(unpackedDir, exeName)
if (fs.existsSync(originalExe)) fs.renameSync(originalExe, renamedExe)

// The default Electron welcome app is not part of our app.
fs.rmSync(path.join(unpackedDir, 'resources', 'default_app.asar'), {
  force: true,
})

const appDir = path.join(unpackedDir, 'resources', 'app')
fs.mkdirSync(path.join(appDir, 'electron'), { recursive: true })
fs.mkdirSync(path.join(appDir, 'dist'), { recursive: true })

function writeFile(target, content) {
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, content)
}

writeFile(
  path.join(appDir, 'package.json'),
  JSON.stringify(
    {
      name: 'yuanqi-gala-demo',
      productName: '元启大屏',
      version: packageJson.version,
      private: true,
      main: 'electron/main.cjs',
      description: '元启·晚会大屏工作台（Windows 便携版）',
      author: '元启',
    },
    null,
    2,
  ),
)

for (const file of ['main.cjs', 'preload.cjs', 'gala-store.cjs', 'netease.cjs', 'icon.png']) {
  fs.copyFileSync(
    path.join(root, 'electron', file),
    path.join(appDir, 'electron', file),
  )
}
fs.copyFileSync(builtPage, path.join(appDir, 'dist', 'index.html'))
// Keep a copy of the single-file page for a quick no-desktop fallback preview.
fs.copyFileSync(builtPage, path.join(unpackedDir, '网页备用版.html'))

const readme = `元启 · 晚会大屏工作台（Windows 便携版）
========================================

一、怎么打开
1. 把整个压缩包解压到一个可写目录（例如 D:\\晚会\\元启大屏-Demo\\）。
2. 双击「${exeName}」。
3. 首次打开时 Windows 可能提示来源不明，这是因为当前版本未做数字签名；选择“更多信息 → 仍要运行”即可。

二、这个版本能做什么
- 示例班2027元旦晚会实际节目单：22 个节目（歌曲 17、相声 2、小品 2、舞蹈 1），
  含压轴《童话》与单独结尾曲《难忘今宵》（全体合唱）；节目名、表演者、品类都可以改。
- 5 套通用节目模板 + 9 套歌曲专属模板 + 1 套开场主视觉，全部按 4096×2160 设计，实时生成画面。
- 通用模板：星河乐章、灯火人间、茶馆雅韵、欢乐剧场、剪纸迎春。
- 歌曲专属模板（按节目单匹配）：
  02 老男孩 → 蝉鸣教室；03 我害怕 → 暗夜回响；08 神のまにまに → 祭典夜；
  11 你从未离去 → 破晓微光；14 红豆 → 南国相思；15 小镇姑娘 → 小镇晚风；
  16 天外来物 → 星际来客；19 爱爱爱 / 苏丽珍 → 霓虹情书；20 Time machine → 时光星轨（星空）。
  专属模板也可以在右侧“画面模板”列表里看到并使用，卡片上标有“专属 02…20”。
- 茶馆雅韵的暖红底色已调亮，舞台层次和大屏可读性更好；文字、折扇与水印布局不变。
- 节目可切换「模板生成」「现成背景」或「无背景」；现成背景可导入本地视频 / 图片。
- 预览 / 上屏分离：左侧点击只预览，点「上屏」才会把画面送到观众屏。
- 一键黑屏、暂停/继续、上一节目/下一节目、回到主视觉。
- 视频循环播放并保留原声：工作台预览静音，点「上屏」后由观众屏 / 单屏模拟播放原声。

三、自动保存
- 改节目名、表演者、品类、模板、画面来源、晚会信息，都会自动保存。
- 右上角会显示“正在保存…” / “已保存 时:分:秒”；保存失败时可点击重试。
- 关闭软件再打开，会恢复上次的节目单、模板选择、预览选中位置和素材引用。
- 存档位置：%APPDATA%\\元启大屏\\gala-state.json
  备份位置：%APPDATA%\\元启大屏\\gala-state.backup.json
- 每次成功保存会保留上一份有效存档作备份。主存档损坏会自动从备份恢复；
  两份都损坏时会恢复示例节目单，并把损坏文件改名为 .corrupt-时间戳.json 保留。
- 导入视频/图片只记录原文件的绝对路径，不会把视频复制进存档。
  如果原文件被移动、改名、删除或磁盘未连接，重启后对应节目会提示“素材丢失”；
  把文件放回原处并点击“重新选择”即可恢复，节目文字设置不会丢。
- 黑屏、暂停、当前上屏节目和播放进度属于现场临时状态，重启后从主视觉正常状态开始。
- 桌面版会保存修改；「网页备用版.html」只用来看界面，不会保存修改。

四、真实双屏（HDMI 扩展）
1. HDMI 线接好后，在 Windows 按 Win+P 选择“扩展”，确认外接屏在“显示设置”中出现。
2. 启动本软件：只要检测到主显示器之外还有一块屏，就会自动在外接屏全屏打开观众窗口，
   工作台留在主屏，右上角按钮变成绿色的“副屏输出中”。
3. 在外接屏上看到主视觉后，点工作台里的“上屏”或按 Enter，才会把当前预览切换过去。
4. 工作台仍接收键盘快捷键：
  Enter      上屏当前预览
  Space      暂停 / 继续
  B          黑屏 / 恢复
  N / P      下一画面 / 上一画面
  ArrowUp / ArrowDown  只切换预览
5. 软件开着时插上 HDMI 并设为“扩展”，会自动接上外接屏；拔掉会提示输出停止。
6. 若误关了外接屏观众窗口，点“打开观众屏”或再点一次“上屏”即可重新打开并恢复当前画面。
7. 没有检测到外接屏时，点“打开观众屏”会使用原来的单屏全屏模拟，此时可用 F10 或 Esc 退出。

五、无背景节目 / 本地网易云音乐
- 画面来源选「无背景」：外接屏只显示暖深色留白，没有文字、模板装饰或水印。
- 右侧可填「歌名 / 搜索词」和「歌手 / 演唱者」，只用于工作台预览下方的提醒，
  不显示到外接屏；会随节目单自动保存，下次打开还在。
- 需要播放音乐时，点右侧「打开网易云音乐」按钮启动本机客户端，或自己点任务栏里的
  网易云音乐；在客户端里选歌播放。软件会自动找到已安装的网易云音乐桌面版。
- 注意：点「上屏」不会自动打开网易云音乐，也不会自动切到它的窗口；软件不控制
  网易云音乐的播放 / 暂停 / 音量。选好歌后可自己切回工作台继续操作现场。

六、水印与署名
- 所有实时模板（5 套通用 + 9 套专属）和开场主视觉的右下角有水印：ZONEJOY 稍大在上，
  powered by DeepSeek 小字在下；工作台预览和 HDMI 外接屏都会显示。
- 外部导入的视频 / 图片保持原样；应急黑屏和无背景暖深色留白不显示水印。
- 工作台左下侧栏和帮助弹窗底部有「powered by DeepSeek · ZONEJOY」小字。

七、当前边界
- 已支持 Windows 扩展屏（HDMI）真实双屏输出；当前会自动选第一块非主显示器，尚未做多块外接屏的手动选择。无线投屏是否可用取决于 Windows 是否能把它识别为扩展显示器。
- 按用户确认：不做自动唤起/抢占网易云音乐前台，由操作者手动切到网易云选歌。
- 尚未加入 4K 背景图导出、节目单 Excel/CSV 导入和数字签名。
- 主要针对 MP4（H.264）或 WebM；其它编码可能无法播放。

本版已在 Windows 上验证：节目单自动保存、素材引用恢复、HDMI 扩展屏的真实观众输出、无背景留白与模板水印。
`

writeFile(path.join(unpackedDir, '使用说明.txt'), readme)

console.log('打包 portable zip（PowerShell Compress-Archive，UTF-8 文件名）…')
// Compress-Archive sets zip general-purpose bit 11 (UTF-8 names), unlike the
// bsdtar zip used earlier which Windows Explorer extracted as garbled names.
const psQuote = (value) => `'${value.replace(/'/g, "''")}'`
execFileSync(
  'powershell.exe',
  [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `$ErrorActionPreference = 'Stop'; Compress-Archive -LiteralPath ${psQuote(unpackedDir)} -DestinationPath ${psQuote(outZip)} -CompressionLevel Optimal -Force`,
  ],
  { cwd: releaseDir, stdio: 'inherit', timeout: 300000 },
)

const zipBytes = fs.readFileSync(outZip)
const sha256 = createHash('sha256').update(zipBytes).digest('hex')
writeFile(shaPath, `${sha256}  ${zipName}\n`)

console.log(
  `Done: ${outZip} (${(zipBytes.length / 1048576).toFixed(1)} MB)\nSHA-256: ${sha256}`,
)
