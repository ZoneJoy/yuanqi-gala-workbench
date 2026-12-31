import { useEffect, useRef } from 'react'
import {
  Check,
  Film,
  Keyboard,
  Monitor,
  MousePointer2,
  Sparkles,
  Volume2,
  WandSparkles,
  X,
} from 'lucide-react'

interface HelpModalProps {
  onClose: () => void
}

const SHORTCUTS = [
  { keys: ['Enter'], label: '上屏当前预览' },
  { keys: ['Space'], label: '暂停 / 继续' },
  { keys: ['B'], label: '黑屏 / 恢复' },
  { keys: ['N'], label: '下一画面' },
  { keys: ['P'], label: '上一画面' },
  { keys: ['Esc', 'F10'], label: '退出观众屏' },
]

export function HelpModal({ onClose }: HelpModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) onClose()
      }}
    >
      <section
        className="help-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
      >
        <div className="help-modal__glow" aria-hidden="true" />
        <button
          ref={closeRef}
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="关闭操作说明"
        >
          <X size={18} />
        </button>

        <div className="help-kicker">
          <Sparkles size={14} />
          使用说明
        </div>
        <h2 id="help-title" className="help-title">
          先感受一遍现场工作流
        </h2>
        <p className="help-lead">
          这是元启晚会大屏工作台。画面按 4096×2160
          设计，节目文字、品类和模板都能实时切换；桌面版会把改动自动保存在本机。
        </p>

        <div className="help-steps">
          <div className="help-step">
            <span className="help-step__number">01</span>
            <span className="help-step__icon">
              <MousePointer2 size={17} />
            </span>
            <div>
              <strong>先预览，再上屏</strong>
              <p>
                点击左侧节目只在中间预览；按 <kbd>Enter</kbd>{' '}
                或点「上屏」才会推到观众屏。
              </p>
            </div>
          </div>
          <div className="help-step">
            <span className="help-step__number">02</span>
            <span className="help-step__icon">
              <WandSparkles size={17} />
            </span>
            <div>
              <strong>改一个字，背景就变</strong>
              <p>
                右侧改节目名、表演者、品类和模板，画面会即时重新生成，不需要导出或等待。
              </p>
            </div>
          </div>
          <div className="help-step">
            <span className="help-step__number">03</span>
            <span className="help-step__icon">
              <Film size={17} />
            </span>
            <div>
              <strong>现成背景也能直接用</strong>
              <p>
                在「画面来源」切到「现成背景」可看到演示占位；点「选择本地视频
                / 图片」可直接导入试播，桌面版下次打开仍会记住这个素材引用。无背景节目选「无背景」，可在工作台记歌名和歌手，然后自己到本地网易云音乐播放。
              </p>
            </div>
          </div>
          <div className="help-step">
            <span className="help-step__number">04</span>
            <span className="help-step__icon">
              <Monitor size={17} />
            </span>
            <div>
              <strong>外接屏即插即用</strong>
              <p>
                HDMI 选「扩展」后会自动在外接屏全屏输出，右上角显示「副屏输出中」。点「上屏」或按{' '}
                <kbd>Enter</kbd> 切换画面；没有外接屏时会用单屏全屏模拟。
              </p>
            </div>
          </div>
        </div>

        <div className="help-lower">
          <div className="shortcut-card">
            <div className="shortcut-card__head">
              <Keyboard size={16} />
              观众屏快捷键
            </div>
            <div className="shortcut-grid">
              {SHORTCUTS.map((shortcut) => (
                <div key={shortcut.label} className="shortcut-row">
                  <span className="shortcut-keys">
                    {shortcut.keys.map((key) => (
                      <kbd key={key}>{key}</kbd>
                    ))}
                  </span>
                  <span>{shortcut.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="help-boundary">
            <div className="help-boundary__head">
              <span>
                <Check size={14} />
                现在已经具备
              </span>
            </div>
            <ul>
              <li>22 个歌曲 / 相声 / 小品 / 舞蹈节目，5 套通用模板 + 10 套歌曲专属模板 + 1 套主视觉</li>
              <li>HDMI 扩展屏自动输出，单屏时可用全屏模拟</li>
              <li>模板 / 现成视频 / 无背景三选，桌面版自动保存</li>
              <li>先预览再上屏、黑屏、暂停、循环与快捷键</li>
              <li className="is-muted">
                <Volume2 size={13} />
                视频保留原声：预览静音，上屏后播放；无背景节目用本地网易云音乐手动播放
              </li>
            </ul>
          </div>
        </div>

        <div className="help-modal__foot">
          <div className="help-modal__footcopy">
            <p>
              当前边界：浏览器备用版不保存修改，4K 背景图导出尚未加入；外接屏输出需要 Windows
              处于“扩展”模式。
            </p>
            <div className="help-credit" aria-label="powered by DeepSeek 和 ZONEJOY">
              powered by DeepSeek <span aria-hidden="true">·</span> ZONEJOY
            </div>
          </div>
          <button type="button" className="primary-button" onClick={onClose}>
            开始试用
          </button>
        </div>
      </section>
    </div>
  )
}
