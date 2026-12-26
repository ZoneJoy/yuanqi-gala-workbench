# 元启 · 晚会大屏工作台

一个面向现场晚会的 Windows 桌面大屏工作台 Demo：在 **4096 × 2160** 设计画布上实时生成舞台模板，左边选节目、中间看预览、右边改内容，点「上屏」把画面送到第二块屏幕。

> 本仓库的节目单为演示数据：**表演者姓名均为虚构示例**，不代表任何真实学生或学校。歌曲名、节目类型与原创舞台画面用于展示功能。

![工作台界面](docs/screenshots/workbench.png)

## 功能亮点

- **22 个演示节目**：歌曲 17、相声 2、小品 2、舞蹈 1；节目名、表演者、品类可随时修改。
- **14 套实时画面模板 + 1 套开场主视觉**
  - 5 套通用模板：星河乐章、灯火人间、茶馆雅韵、欢乐剧场、剪纸迎春
  - 9 套歌曲专属场景（每歌一套，不是换色）
- **三种画面来源**
  - 模板生成：实时 4K 设计画布，文字自动排入
  - 现成背景：导入本地视频 / 图片；视频保留原声循环播放
  - 无背景：暖深色留白；只记录并提示歌名/歌手，适合搭配本机网易云音乐手动播放
- **真实双屏输出**：自动检测非主显示器，创建独立全屏观众 `BrowserWindow`；上屏 / 暂停 / 黑屏 / 切节目实时同步，支持键盘 `Enter`、`Space`、`B`、`N`、`P`、方向键。
- **自动保存与恢复**：节目单、模板、来源、晚会信息、选中节目自动写入本地 JSON；带 450ms 防抖、关窗前同步兜底、上一份有效存档备份、坏存档隔离，以及导入素材丢失 / 重新选择提示。
- **本地大视频支持**：自定义 `yuanqi-media://` 协议支持 HTTP Range（206）分段流式读取，可播放索引 `moov` 在文件末尾的数百 MB 手机 MP4。
- **署名水印**：实时模板与主视觉右下角 `ZONEJOY / powered by DeepSeek`；外部素材、黑屏、无背景留白不叠加；工作台侧栏与帮助弹窗带小字署名。
- **单文件网页备用版**：打包时生成 `网页备用版.html`，没有 Node/Electron 环境也能看界面与交互（不持久化）。

## 画面模板

### 九套歌曲专属场景

![九套歌曲专属模板](docs/screenshots/song-themes.png)

| 节目 | 歌曲 | 模板 | 设计关键词 |
| --- | --- | --- | --- |
| 02 | 老男孩 | 蝉鸣教室 | 黑板、窗光、粉笔纸飞机、磁带 |
| 03 | 我害怕 | 暗夜回响 | 深蓝雨雾、回声光环、透明碎片 |
| 08 | 神のまにまに | 祭典夜 | 朱红鸟居、提灯、花瓣、水波纹 |
| 11 | 你从未离去 | 破晓微光 | 粉霞晨光、纸鹤、远山 |
| 14 | 红豆 | 南国相思 | 米色宣纸、水墨红豆枝、相思印章 |
| 15 | 小镇姑娘 | 小镇晚风 | 橘色晚霞、屋檐窗灯、电线飞鸟 |
| 16 | 天外来物 | 星际来客 | 幽蓝行星、星环、飞碟与光束 |
| 19 | 爱爱爱 / 苏丽珍 | 霓虹情书 | 雨夜霓虹、爱心轮廓、灯牌光斑 |
| 20 | Time machine | 时光星轨 | 238 颗星点、银河星云、星环时钟、彗星 |

其余节目可在右侧主题卡选择通用模板或任意专属模板，每张卡带「推荐 / 专属 0X」标记。所有表演者字号已统一加大（默认节目 92–100px），长英文标题使用完整宽度渲染。

![英文长标题适配](docs/screenshots/english-title.png)

> 上图是节目 13 的星河乐章：`We don't talk anymore` 完整显示，不截断；工作台与真实 HDMI 观众屏使用同一画布。

## 快速开始

环境：Windows 10/11、Node.js 20+（本机使用 Node 26 与 Electron 45.8.2）。

```powershell
npm install
npm run dev          # 仅 Vite 网页预览（http://localhost:5173）
npm run desktop      # 启动 Electron 工作台（需要先 npm run build）
npm run build        # tsc --noEmit + Vite 单文件构建到 dist/
npm run package:win  # 生成 Windows 便携版到 release/
```

`npm run desktop` 读取 `dist/index.html`；改代码后先 `npm run build`。`npm run package:win` 需要本机 `node_modules/electron/dist` 中的 Windows 运行时。

### 快捷键

| 键 | 作用 |
| --- | --- |
| Enter | 把当前预览上屏 |
| Space | 暂停 / 继续（视频原声同步暂停） |
| B | 黑屏 / 恢复 |
| N / P | 下一画面 / 上一画面 |
| ↑ / ↓ | 只切换预览，不上屏 |

## 测试

```powershell
npm test                 # 单元 / 22 条节目 / 专属模板 / 字体排版 / 持久化 / 双屏 / 水印 / 工作台 / 网页备用版
npm run test:packaged    # 需先 npm run package:win；对最终 exe 做启动、双屏与持久化冒烟
```

| 测试 | 覆盖 |
| --- | --- |
| `test-gala-store.mjs` | 存档校验、主题白名单、旧版 20 条存档兼容 |
| `test-program-list.mjs` | 逐项核对 22 个节目的标题、表演者、品类、主题与默认来源；第 22 条上屏 |
| `test-song-themes.mjs` | 9 套专属场景标志元素、主题卡、专属标识、水印；星空星点 ≥200 |
| `test-typography.mjs` | p13 完整标题与安全边距；22 个节目表演者字号 ≥92px 且无溢出 |
| `test-persistence.mjs` | 33 项：自动保存、重启恢复、视频引用、缺失提示、备份恢复、坏存档隔离 |
| `test-dual-screen.mjs` | 12 项：真实 HDMI 副屏、全屏观众窗口、键盘同步、原声视频、Range 206、窗口重建 |
| `test-music-watermark.mjs` | 28 项：水印与专属模板、无背景暖深色留白、歌名/歌手只显示工作台、网易云手动按钮 |
| `test-workbench.mjs` | 原有工作台交互、五套通用模板、单屏模拟 |
| `test-browser-fallback.mjs` | 无 preload bridge 的纯网页版，只读内存 |

说明：`test-dual-screen.mjs` 与 `test-music-watermark.mjs` 会检查真实副屏 / 观众窗口；没有第二块显示器时可能跳过或失败，纯渲染测试可设 `YUANQI_FORCE_SINGLE_SCREEN=1`。`test-packaged.mjs` 用隔离的 `YUANQI_USER_DATA_DIR`，不会碰真实用户存档。

## 目录结构

```text
src/
  App.tsx                 工作台状态、自动保存、上屏 / 键盘 / IPC
  AudienceApp.tsx          独立观众窗口
  data.ts                  默认节目单、模板元数据、主题分配
  types.ts                 CueItem / Category / ProgramTheme
  persistence.ts           前端状态与持久化协议转换
  components/              侧栏、预览、检查器、帮助、TopBar、StageScene
  templates/
    TemplateScene.tsx      主视觉 + 5 套通用模板 + 主题分发
    SongTemplates.tsx      9 套歌曲专属场景
    decor.tsx / ExternalBackdrop.tsx
  styles/                  app.css / templates.css / song-themes.css / external.css
electron/
  main.cjs                 主窗口、观众窗口、媒体协议、IPC、自动双屏
  gala-store.cjs           磁盘存档校验 / 原子写入 / 备份 / 损坏隔离
  netease.cjs              仅查找并手动启动本机网易云客户端
  preload.cjs              contextBridge 安全白名单
scripts/                   构建、打包与各层自动化测试
fixtures/                  测试用小型 MP4 / WebM / PNG
docs/screenshots/          README 使用的截图（已用示例姓名重新生成）
```

## 技术实现

- **技术栈**：Electron 45、React 19、TypeScript 7、Vite 8、`vite-plugin-singlefile`、Playwright（E2E）。
- **固定坐标系**：全部模板按 4096×2160 设计像素编写，由一个 `transform: scale()` 容器适配预览 / 观众屏不同分辨率，所见即所得。
- **模板**：纯 CSS 动画 + 内联 SVG 装饰（纸飞机、鸟居、纸鹤、红豆枝、小镇屋檐、飞碟、霓虹爱心、星环时钟等），不依赖外网图片或字体文件。`prefers-reduced-motion` 与 `Space` 暂停都能停住动画。
- **媒体协议**：`yuanqi-media://asset/<URL 编码绝对路径>?v=mtime`；支持 GET/HEAD、单段 Range、后缀范围、416/404，使用 `fs.createReadStream` 流式响应并设置正确的 MIME / `Content-Range` / `Content-Length`。
- **音频策略**：工作台预览 `<video muted>`；上屏后的观众屏 / 单屏模拟保持 `muted=false`、原音量。两个 Electron 窗口设置 `autoplayPolicy: 'no-user-gesture-required'`；暂停 / 黑屏同步停止声音。
- **网易云**：只在点手动按钮时 `shell.openPath(cloudmusic.exe)`；上屏不自动打开、不抢焦点，也不控制播放 / 暂停。
- **持久化**：主进程维护版本化快照，450ms 防抖 + 关窗同步兜底；主存档 + 上一份有效备份；读取时逐字段校验，未知字段丢弃、缺字段补默认。旧 20 条存档可迁移到 22 条。

## 隐私与发布说明

- 本仓库用于公开发布的是**清洗后的演示副本**：真实节目单中的表演者姓名全部替换成虚构示例名，班级名称改为“示例班”；工作台与截图均已用示例数据重新生成。
- 原始用户存档、打包二进制、测试缓存、生成日志、内部交接文档不在仓库中（见 `.gitignore`）。
- 项目未附加开源许可证文件；如要再分发或商用，请先确认授权。

## 已知边界

- 只打包 Windows 便携版（未做安装器 / 数字签名）；首次运行可能触发 SmartScreen 提示。
- 双屏输出目前自动选第一块非主显示器，未做多外接屏手动选择；无线投屏取决于系统是否识别为扩展屏。
- 无背景节目的歌名 / 歌手只存在工作台提醒，不上外屏；本地网易云选歌 / 播放由操作者手动完成。
- 未做 4K 背景图导出、Excel/CSV 节目单导入、独立音量滑块；模板没有音轨。
- 部分工作台演示文案（如“DEMO · 交互小样”）保留；真实班级与姓名等个人信息不在公开副本中。
