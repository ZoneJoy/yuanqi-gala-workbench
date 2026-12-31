import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  CircleAlert,
  Drama,
  Film,
  Image as ImageIcon,
  Info,
  Mic2,
  Music2,
  PersonStanding,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  WandSparkles,
} from 'lucide-react'
import {
  CATEGORY_META,
  MAX_PROGRAMS,
  PROGRAM_THEMES,
} from '../data'
import { pad2 } from '../utils'
import {
  DEFAULT_EXTRA_LAYER_STYLE,
  DEFAULT_PERFORMER_STYLE,
  DEFAULT_TITLE_STYLE,
  EXTRA_LAYER_IDS,
  EXTRA_LAYER_LABELS,
  EXTRA_LAYER_SCALE_MAX,
  EXTRA_LAYER_SCALE_MIN,
  TITLE_FONT_OPTIONS,
  TITLE_OFFSET_MAX,
  TITLE_OFFSET_MIN,
  TITLE_SCALE_MAX,
  TITLE_SCALE_MIN,
  isCustomTitleStyle,
  isCustomPerformerStyle,
  isExtraLayerStyleCustom,
} from '../titleStyle'
import type {
  Category,
  CueItem,
  EventInfo,
  ExtraLayerId,
  ExtraLayerStyle,
} from '../types'

interface InspectorProps {
  selectedItem: CueItem
  event: EventInfo
  programs: CueItem[]
  selectedIsLive: boolean
  onEventChange: (patch: Partial<EventInfo>) => void
  onUpdateProgram: (id: string, patch: Partial<CueItem>) => void
  onImportMedia: (file: File) => void
  onPickMedia: () => void
  onOpenMusic: () => void
  onClearMedia: (id: string) => void
  onDeleteProgram: (id: string) => void
  onMoveProgram: (id: string, direction: -1 | 1) => void
  onInsertProgramAfter: (id: string) => void
}

const CATEGORY_OPTIONS: {
  value: Category
  label: string
  icon: typeof Music2
}[] = [
  { value: 'song', label: '歌曲', icon: Music2 },
  { value: 'crosstalk', label: '相声', icon: Mic2 },
  { value: 'skit', label: '小品', icon: Drama },
  { value: 'dance', label: '舞蹈', icon: PersonStanding },
]

function InstantChip() {
  return (
    <span className="instant-chip">
      <Check size={11} strokeWidth={2.5} />
      即时生效
    </span>
  )
}

function FieldLabel({
  children,
  hint,
}: {
  children: ReactNode
  hint?: string
}) {
  return (
    <div className="field-label-row">
      <span className="field-label">{children}</span>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}

function MainInspector({
  event,
  programs,
  onEventChange,
}: {
  event: EventInfo
  programs: CueItem[]
  onEventChange: (patch: Partial<EventInfo>) => void
}) {
  const templateCount = programs.filter(
    (program) => program.source === 'template',
  ).length
  const externalCount = programs.filter(
    (program) => program.source === 'external',
  ).length
  const noBackgroundCount = programs.filter(
    (program) => program.source === 'none',
  ).length

  return (
    <>
      <div className="inspector-head">
        <div>
          <p className="inspector-eyebrow">晚会主视觉</p>
          <h2>开场 · 候场 · 谢幕</h2>
        </div>
        <InstantChip />
      </div>

      <div className="inspector-section">
        <div className="section-title">
          <span>主视觉文字</span>
          <span className="section-title__hint">所有模板同步使用</span>
        </div>

        <label className="field">
          <FieldLabel>晚会名称</FieldLabel>
          <input
            className="text-input"
            value={event.title}
            onChange={(inputEvent) =>
              onEventChange({ title: inputEvent.target.value })
            }
            onKeyDown={(keyEvent) => {
              if (keyEvent.key === 'Enter') keyEvent.currentTarget.blur()
            }}
            placeholder="例如：2027 元旦晚会"
            maxLength={26}
          />
        </label>

        <label className="field">
          <FieldLabel>副标题</FieldLabel>
          <input
            className="text-input"
            value={event.subtitle}
            onChange={(inputEvent) =>
              onEventChange({ subtitle: inputEvent.target.value })
            }
            onKeyDown={(keyEvent) => {
              if (keyEvent.key === 'Enter') keyEvent.currentTarget.blur()
            }}
            placeholder="例如：岁启新章 · 共赴新程"
            maxLength={36}
          />
        </label>

        <label className="field">
          <FieldLabel hint="显示在主视觉底部">日期</FieldLabel>
          <input
            className="text-input"
            value={event.date}
            onChange={(inputEvent) =>
              onEventChange({ date: inputEvent.target.value })
            }
            onKeyDown={(keyEvent) => {
              if (keyEvent.key === 'Enter') keyEvent.currentTarget.blur()
            }}
            placeholder="例如：2027.01.01"
            maxLength={20}
          />
        </label>
      </div>

      <div className="inspector-section">
        <div className="section-title">
          <span>今晚概览</span>
          <span className="section-title__hint">4096 × 2160</span>
        </div>
        <div className="stat-grid stat-grid--four">
          <div className="stat-card">
            <span>节目</span>
            <strong>{programs.length}</strong>
            <small>个</small>
          </div>
          <div className="stat-card">
            <span>模板生成</span>
            <strong>{templateCount}</strong>
            <small>个</small>
          </div>
          <div className="stat-card">
            <span>现成背景</span>
            <strong>{externalCount}</strong>
            <small>个</small>
          </div>
          <div className="stat-card">
            <span>无背景</span>
            <strong>{noBackgroundCount}</strong>
            <small>个</small>
          </div>
        </div>
        <div className="soft-note">
          <Sparkles size={14} />
          主视觉会自动用于开场、候场与谢幕；每个节目可单独选择模板、现成背景或无背景本地音乐。
        </div>
      </div>

      <div className="inspector-section">
        <div className="section-title">
          <span>主视觉模板</span>
        </div>
        <div className="current-template-card">
          <span className="current-template-card__swatch">
            <span>元</span>
          </span>
          <span className="current-template-card__text">
            <strong>岁启新章</strong>
            <small>红金主视觉 · 云纹光环 · 烟花星尘</small>
          </span>
          <span className="current-template-card__check">
            <Check size={13} />
          </span>
        </div>
      </div>

      <div className="inspector-footnote">
        <Info size={14} />
        <span>
          桌面版会在本机自动保存晚会信息、节目单、模板选择和素材引用，重新打开可直接继续使用。
        </span>
      </div>
    </>
  )
}

function ProgramInspector({
  item,
  selectedIsLive,
  onUpdateProgram,
  onImportMedia,
  onPickMedia,
  onOpenMusic,
  onClearMedia,
  onDeleteProgram,
  onMoveProgram,
  onInsertProgramAfter,
  canMoveUp,
  canMoveDown,
  canInsert,
}: {
  item: CueItem
  selectedIsLive: boolean
  onUpdateProgram: (id: string, patch: Partial<CueItem>) => void
  onImportMedia: (file: File) => void
  onPickMedia: () => void
  onOpenMusic: () => void
  onClearMedia: (id: string) => void
  onDeleteProgram: (id: string) => void
  onMoveProgram: (id: string, direction: -1 | 1) => void
  onInsertProgramAfter: (id: string) => void
  canMoveUp: boolean
  canMoveDown: boolean
  canInsert: boolean
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [extraLayer, setExtraLayer] = useState<ExtraLayerId>('topbar')
  const extraStyle =
    item.layerStyles?.[extraLayer] ?? DEFAULT_EXTRA_LAYER_STYLE
  const updateExtraLayer = (patch: Partial<ExtraLayerStyle>) => {
    onUpdateProgram(item.id, {
      layerStyles: {
        ...item.layerStyles,
        [extraLayer]: { ...extraStyle, ...patch },
      },
    })
  }
  const category = item.category ?? 'song'
  const categoryMeta = CATEGORY_META[category]
  const themeMap = new Map(PROGRAM_THEMES.map((theme) => [theme.id, theme]))
  const currentTheme = themeMap.get(
    item.theme === 'main' ? 'star' : item.theme,
  )
  const hasMedia = Boolean(item.mediaUrl || item.mediaPath)
  const kindLabel = item.mediaKind === 'image' ? '图片' : '视频'
  const audioTitle =
    item.source === 'none'
      ? '无背景 · 本地音乐'
      : item.source === 'template'
        ? '实时模板 · 无视频原声'
        : item.mediaKind === 'image'
          ? '图片背景 · 无视频原声'
          : '视频原声 · 上屏播放'
  const audioDetail =
    item.source === 'none'
      ? '无背景节目请用本机网易云音乐自行播放；软件只负责深色留白和歌名提醒。'
      : item.source === 'template'
        ? '模板只生成画面。要播放带声音的视频，请把来源改为“现成背景”并导入本地视频。'
        : item.mediaKind === 'image'
          ? '图片背景没有音轨。'
          : '工作台预览静音；上屏后由观众屏 / 单屏模拟播放原声。暂停或黑屏时原声同步停止。'

  return (
    <>
      <div className="inspector-head">
        <div>
          <p className="inspector-eyebrow">
            节目 {pad2(item.number)}
            {selectedIsLive && <span className="inspector-live-dot">正在上屏</span>}
          </p>
          <h2>{item.title || '未命名节目'}</h2>
        </div>
        <InstantChip />
      </div>

      <div className="program-order" aria-label="节目顺序">
        <div className="program-order__label">
          <span>节目顺序</span>
          <span>调整后自动重新编号</span>
        </div>
        <div className="program-order__row">
          <button
            type="button"
            className="order-button order-button--up"
            disabled={!canMoveUp}
            onClick={(mouseEvent) => {
              mouseEvent.currentTarget.blur()
              onMoveProgram(item.id, -1)
            }}
            title="与上一个节目交换位置"
          >
            <ArrowUp size={13} />
            上移
          </button>
          <button
            type="button"
            className="order-button order-button--down"
            disabled={!canMoveDown}
            onClick={(mouseEvent) => {
              mouseEvent.currentTarget.blur()
              onMoveProgram(item.id, 1)
            }}
            title="与下一个节目交换位置"
          >
            <ArrowDown size={13} />
            下移
          </button>
        </div>
        <button
          type="button"
          className="insert-after-button"
          disabled={!canInsert}
          onClick={(mouseEvent) => {
            mouseEvent.currentTarget.blur()
            onInsertProgramAfter(item.id)
          }}
          title="在当前节目和下一个节目之间插入一个新的空节目"
        >
          <Plus size={14} strokeWidth={2.4} />
          在此节目后插入新节目
        </button>
      </div>

      <div className="inspector-section">
        <div className="section-title">
          <span>节目内容</span>
          <span className="section-title__hint">{categoryMeta.label}</span>
        </div>

        <label className="field">
          <FieldLabel hint="不用加书名号">节目名称</FieldLabel>
          <input
            className="text-input"
            value={item.title}
            onChange={(inputEvent) =>
              onUpdateProgram(item.id, { title: inputEvent.target.value })
            }
            onKeyDown={(keyEvent) => {
              if (keyEvent.key === 'Enter') keyEvent.currentTarget.blur()
            }}
            placeholder="输入节目名称"
            maxLength={28}
          />
        </label>

        <label className="field">
          <FieldLabel>表演者</FieldLabel>
          <input
            className="text-input"
            value={item.performer}
            onChange={(inputEvent) =>
              onUpdateProgram(item.id, { performer: inputEvent.target.value })
            }
            onKeyDown={(keyEvent) => {
              if (keyEvent.key === 'Enter') keyEvent.currentTarget.blur()
            }}
            placeholder="例如：表演：声乐组"
            maxLength={30}
          />
        </label>

        <div className="field">
          <FieldLabel>节目品类</FieldLabel>
          <div className="segmented segmented--four segmented--category">
            {CATEGORY_OPTIONS.map((option) => {
              const Icon = option.icon
              const active = item.category === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`segment-button${
                    active ? ` is-active is-active--${option.value}` : ''
                  }`}
                  onClick={(mouseEvent) => {
                    mouseEvent.currentTarget.blur()
                    onUpdateProgram(item.id, { category: option.value })
                  }}
                  aria-pressed={active}
                >
                  <Icon size={14} />
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="inspector-section title-style-panel">
        <div className="section-title">
          <span>标题样式</span>
          <span className="section-title__hint">
            {item.source === 'template' ? '只作用于当前节目' : '切回模板生成后显示'}
          </span>
        </div>

        <div className="field">
          <FieldLabel hint="当前节目专属">标题字体</FieldLabel>
          <div
            className="segmented segmented--four title-font-picker"
            role="group"
            aria-label="标题字体"
          >
            {TITLE_FONT_OPTIONS.map((option) => {
              const active = item.titleFont === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`segment-button title-font-button${active ? ' is-active' : ''}`}
                  style={{ fontFamily: option.previewFamily }}
                  onClick={(mouseEvent) => {
                    mouseEvent.currentTarget.blur()
                    onUpdateProgram(item.id, { titleFont: option.value })
                  }}
                  aria-pressed={active}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>标题字号</span>
            <output>{item.titleScale}%</output>
          </span>
          <input
            className="title-range"
            type="range"
            min={TITLE_SCALE_MIN}
            max={TITLE_SCALE_MAX}
            step={1}
            value={item.titleScale}
            onChange={(inputEvent) =>
              onUpdateProgram(item.id, {
                titleScale: Number(inputEvent.target.value),
              })
            }
            aria-label="标题字号"
          />
          <span className="title-slider-field__ends">
            <span>{TITLE_SCALE_MIN}%</span>
            <span>{TITLE_SCALE_MAX}%</span>
          </span>
        </label>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>水平位置</span>
            <output>
              {item.titleOffsetX > 0 ? '+' : ''}
              {item.titleOffsetX}px
            </output>
          </span>
          <input
            className="title-range"
            type="range"
            min={TITLE_OFFSET_MIN}
            max={TITLE_OFFSET_MAX}
            step={1}
            value={item.titleOffsetX}
            onChange={(inputEvent) =>
              onUpdateProgram(item.id, {
                titleOffsetX: Number(inputEvent.target.value),
              })
            }
            aria-label="标题水平位置"
          />
          <span className="title-slider-field__ends">
            <span>左移 {Math.abs(TITLE_OFFSET_MIN)}px</span>
            <span>右移 {TITLE_OFFSET_MAX}px</span>
          </span>
        </label>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>垂直位置</span>
            <output>
              {item.titleOffsetY > 0 ? '+' : ''}
              {item.titleOffsetY}px
            </output>
          </span>
          <input
            className="title-range"
            type="range"
            min={TITLE_OFFSET_MIN}
            max={TITLE_OFFSET_MAX}
            step={1}
            value={item.titleOffsetY}
            onChange={(inputEvent) =>
              onUpdateProgram(item.id, {
                titleOffsetY: Number(inputEvent.target.value),
              })
            }
            aria-label="标题垂直位置"
          />
          <span className="title-slider-field__ends">
            <span>上移 {Math.abs(TITLE_OFFSET_MIN)}px</span>
            <span>下移 {TITLE_OFFSET_MAX}px</span>
          </span>
        </label>

        <button
          type="button"
          className="text-button title-style-reset"
          disabled={!isCustomTitleStyle(item)}
          onClick={(mouseEvent) => {
            mouseEvent.currentTarget.blur()
            onUpdateProgram(item.id, { ...DEFAULT_TITLE_STYLE })
          }}
        >
          <RotateCcw size={13} />
          恢复模板默认标题样式
        </button>

        <div className="soft-note soft-note--quiet">
          <Info size={13} />
          只调整当前节目的标题字体、字号与位置，不影响表演者和其他元素；修改实时预览并自动保存，仅“模板生成”来源显示标题。
        </div>
      </div>

      <div className="inspector-section title-style-panel performer-style-panel">
        <div className="section-title">
          <span>名字样式</span>
          <span className="section-title__hint">
            {item.source === 'template' ? '表演者这一行' : '切回模板生成后显示'}
          </span>
        </div>

        <div className="field">
          <FieldLabel hint="只改样式，名字文字在上方“表演者”里改">
            名字字体
          </FieldLabel>
          <div
            className="segmented segmented--four title-font-picker performer-font-picker"
            role="group"
            aria-label="名字字体"
          >
            {TITLE_FONT_OPTIONS.map((option) => {
              const active = item.performerFont === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`segment-button title-font-button${active ? ' is-active' : ''}`}
                  style={{ fontFamily: option.previewFamily }}
                  onClick={(mouseEvent) => {
                    mouseEvent.currentTarget.blur()
                    onUpdateProgram(item.id, { performerFont: option.value })
                  }}
                  aria-pressed={active}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>名字字号</span>
            <output>{item.performerScale}%</output>
          </span>
          <input
            className="title-range"
            type="range"
            min={TITLE_SCALE_MIN}
            max={TITLE_SCALE_MAX}
            step={1}
            value={item.performerScale}
            onChange={(inputEvent) =>
              onUpdateProgram(item.id, {
                performerScale: Number(inputEvent.target.value),
              })
            }
            aria-label="名字字号"
          />
          <span className="title-slider-field__ends">
            <span>{TITLE_SCALE_MIN}%</span>
            <span>{TITLE_SCALE_MAX}%</span>
          </span>
        </label>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>水平位置</span>
            <output>
              {item.performerOffsetX > 0 ? '+' : ''}
              {item.performerOffsetX}px
            </output>
          </span>
          <input
            className="title-range"
            type="range"
            min={TITLE_OFFSET_MIN}
            max={TITLE_OFFSET_MAX}
            step={1}
            value={item.performerOffsetX}
            onChange={(inputEvent) =>
              onUpdateProgram(item.id, {
                performerOffsetX: Number(inputEvent.target.value),
              })
            }
            aria-label="名字水平位置"
          />
          <span className="title-slider-field__ends">
            <span>左移 {Math.abs(TITLE_OFFSET_MIN)}px</span>
            <span>右移 {TITLE_OFFSET_MAX}px</span>
          </span>
        </label>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>垂直位置</span>
            <output>
              {item.performerOffsetY > 0 ? '+' : ''}
              {item.performerOffsetY}px
            </output>
          </span>
          <input
            className="title-range"
            type="range"
            min={TITLE_OFFSET_MIN}
            max={TITLE_OFFSET_MAX}
            step={1}
            value={item.performerOffsetY}
            onChange={(inputEvent) =>
              onUpdateProgram(item.id, {
                performerOffsetY: Number(inputEvent.target.value),
              })
            }
            aria-label="名字垂直位置"
          />
          <span className="title-slider-field__ends">
            <span>上移 {Math.abs(TITLE_OFFSET_MIN)}px</span>
            <span>下移 {TITLE_OFFSET_MAX}px</span>
          </span>
        </label>

        <button
          type="button"
          className="text-button title-style-reset performer-style-reset"
          disabled={!isCustomPerformerStyle(item)}
          onClick={(mouseEvent) => {
            mouseEvent.currentTarget.blur()
            onUpdateProgram(item.id, { ...DEFAULT_PERFORMER_STYLE })
          }}
        >
          <RotateCcw size={13} />
          恢复模板默认名字样式
        </button>

        <div className="soft-note soft-note--quiet">
          <Info size={13} />
          只调整当前节目表演者/名字这一行的字体、字号与位置，不影响标题、装饰和其他节目；修改实时预览并自动保存，仅“模板生成”来源显示名字。
        </div>
      </div>

      <div className="inspector-section extra-layer-panel">
        <div className="section-title">
          <span>其他文字层</span>
          <span className="section-title__hint">每层独立拖动 / 调整</span>
        </div>

        <div
          className="segmented segmented--four extra-layer-picker"
          role="tablist"
          aria-label="选择其他文字层"
        >
          {EXTRA_LAYER_IDS.map((role) => {
            const active = extraLayer === role
            return (
              <button
                key={role}
                type="button"
                role="tab"
                aria-selected={active}
                className={`segment-button${active ? ' is-active' : ''}`}
                data-extra-layer={role}
                onClick={() => setExtraLayer(role)}
              >
                {EXTRA_LAYER_LABELS[role]}
              </button>
            )
          })}
        </div>

        <div className="field extra-layer-field">
          <FieldLabel hint="只改所选的一层">所选层字体</FieldLabel>
          <div
            className="segmented segmented--four title-font-picker"
            role="group"
            aria-label="所选文字层字体"
          >
            {TITLE_FONT_OPTIONS.map((option) => {
              const active = extraStyle.font === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`segment-button title-font-button${active ? ' is-active' : ''}`}
                  style={{ fontFamily: option.previewFamily }}
                  aria-pressed={active}
                  onClick={(mouseEvent) => {
                    mouseEvent.currentTarget.blur()
                    updateExtraLayer({ font: option.value })
                  }}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>所选层字号</span>
            <output>{extraStyle.scale}%</output>
          </span>
          <input
            className="title-range"
            type="range"
            min={EXTRA_LAYER_SCALE_MIN}
            max={EXTRA_LAYER_SCALE_MAX}
            step={1}
            value={extraStyle.scale}
            aria-label="所选文字层字号"
            onChange={(inputEvent) =>
              updateExtraLayer({ scale: Number(inputEvent.target.value) })
            }
          />
          <span className="title-slider-field__ends">
            <span>{EXTRA_LAYER_SCALE_MIN}%</span>
            <span>{EXTRA_LAYER_SCALE_MAX}%</span>
          </span>
        </label>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>水平位置</span>
            <output>
              {extraStyle.offsetX > 0 ? '+' : ''}
              {extraStyle.offsetX}px
            </output>
          </span>
          <input
            className="title-range"
            type="range"
            min={TITLE_OFFSET_MIN}
            max={TITLE_OFFSET_MAX}
            step={1}
            value={extraStyle.offsetX}
            aria-label="所选文字层水平位置"
            onChange={(inputEvent) =>
              updateExtraLayer({ offsetX: Number(inputEvent.target.value) })
            }
          />
          <span className="title-slider-field__ends">
            <span>左移 {Math.abs(TITLE_OFFSET_MIN)}px</span>
            <span>右移 {TITLE_OFFSET_MAX}px</span>
          </span>
        </label>

        <label className="title-slider-field">
          <span className="title-slider-field__top">
            <span>垂直位置</span>
            <output>
              {extraStyle.offsetY > 0 ? '+' : ''}
              {extraStyle.offsetY}px
            </output>
          </span>
          <input
            className="title-range"
            type="range"
            min={TITLE_OFFSET_MIN}
            max={TITLE_OFFSET_MAX}
            step={1}
            value={extraStyle.offsetY}
            aria-label="所选文字层垂直位置"
            onChange={(inputEvent) =>
              updateExtraLayer({ offsetY: Number(inputEvent.target.value) })
            }
          />
          <span className="title-slider-field__ends">
            <span>上移 {Math.abs(TITLE_OFFSET_MIN)}px</span>
            <span>下移 {TITLE_OFFSET_MAX}px</span>
          </span>
        </label>

        <button
          type="button"
          className="text-button title-style-reset extra-layer-reset"
          disabled={!isExtraLayerStyleCustom(item.layerStyles?.[extraLayer])}
          onClick={(mouseEvent) => {
            mouseEvent.currentTarget.blur()
            const nextLayers = { ...item.layerStyles }
            delete nextLayers[extraLayer]
            onUpdateProgram(item.id, { layerStyles: nextLayers })
          }}
        >
          <RotateCcw size={13} />
          恢复“{EXTRA_LAYER_LABELS[extraLayer]}”默认样式
        </button>

        <div className="soft-note soft-note--quiet">
          <Info size={13} />
          先点预览顶部“自由拖动”，即可在画面里分别按住这些文字层拖动：顶栏（晚会名/日期）、品类序号（标签/节目号/题签）、底部文案、右下角水印。也可以在这里改所选层字体、字号和位置。每层独立，不会带着其他元素走；修改会实时预览并自动保存。
        </div>
      </div>

      <div className="inspector-section">
        <div className="section-title">
          <span>画面来源</span>
          <span className="section-title__hint">
            {item.source === 'template'
              ? '实时生成'
              : item.source === 'external'
                ? '播放文件'
                : '暖深色留白'}
          </span>
        </div>
        <div className="segmented segmented--three segmented--source">
          <button
            type="button"
            className={`segment-button${
              item.source === 'template' ? ' is-active is-active--template' : ''
            }`}
            onClick={(mouseEvent) => {
              mouseEvent.currentTarget.blur()
              onUpdateProgram(item.id, {
                source: 'template',
                theme: item.theme === 'main' ? 'star' : item.theme,
              })
            }}
            aria-pressed={item.source === 'template'}
          >
            <Sparkles size={14} />
            模板生成
          </button>
          <button
            type="button"
            className={`segment-button${
              item.source === 'external' ? ' is-active is-active--external' : ''
            }`}
            onClick={(mouseEvent) => {
              mouseEvent.currentTarget.blur()
              onUpdateProgram(item.id, { source: 'external' })
            }}
            aria-pressed={item.source === 'external'}
          >
            <Film size={14} />
            现成背景
          </button>
          <button
            type="button"
            className={`segment-button${
              item.source === 'none' ? ' is-active is-active--none' : ''
            }`}
            onClick={(mouseEvent) => {
              mouseEvent.currentTarget.blur()
              onUpdateProgram(item.id, { source: 'none' })
            }}
            aria-pressed={item.source === 'none'}
          >
            <Music2 size={14} />
            无背景
          </button>
        </div>

        {item.source === 'template' ? (
          <>
            <div className="generated-banner">
              <span className="generated-banner__icon">
                <WandSparkles size={17} />
              </span>
              <span className="generated-banner__text">
                <strong>模板已生成</strong>
                <small>节目文字会自动进入当前模板</small>
              </span>
              <span className="generated-banner__res">4096×2160</span>
            </div>

            <div className="field-label-row theme-label-row">
              <span className="field-label">画面模板</span>
              <span className="field-hint">切换后自动重排</span>
            </div>

            <div className="theme-list" role="group" aria-label="画面模板">
              {PROGRAM_THEMES.map((theme) => {
                const active = item.theme === theme.id
                const recommended = theme.recommendedFor.includes(category)
                return (
                  <button
                    key={theme.id}
                    type="button"
                    className={`theme-card${active ? ' is-active' : ''}`}
                    onClick={(mouseEvent) => {
                      mouseEvent.currentTarget.blur()
                      onUpdateProgram(item.id, {
                        theme: theme.id,
                        source: 'template',
                      })
                    }}
                    aria-pressed={active}
                  >
                    <span
                      className="theme-card__swatch"
                      style={{ background: theme.swatch }}
                    >
                      {active && (
                        <span className="theme-card__check">
                          <Check size={13} strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span className="theme-card__text">
                      <strong>{theme.name}</strong>
                      <small>{theme.caption}</small>
                    </span>
                    {theme.dedicatedTo ? (
                      <span
                        className="theme-card__recommend theme-card__recommend--dedicated"
                        title={`为节目 ${pad2(theme.dedicatedTo)} 设计`}
                      >
                        专属 {pad2(theme.dedicatedTo)}
                      </span>
                    ) : recommended && (
                      <span className="theme-card__recommend">推荐</span>
                    )}
                  </button>
                )
              })}
            </div>
            {currentTheme && (
              <div className="soft-note soft-note--quiet">
                <Info size={13} />
                当前：{currentTheme.name}。无需导出，切换节目时直接显示生成结果。
              </div>
            )}
          </>
        ) : item.source === 'none' ? (
          <>
            <div className="no-bg-banner">
              <span className="no-bg-banner__icon">
                <Music2 size={17} />
              </span>
              <span className="no-bg-banner__text">
                <strong>无背景 · 本地音乐</strong>
                <small>大屏只显示暖深色留白，不显示文字</small>
              </span>
              <span className="no-bg-banner__tag">网易云</span>
            </div>

            <label className="field">
              <FieldLabel hint="只显示在工作台">歌名 / 搜索词</FieldLabel>
              <input
                className="text-input"
                value={item.musicTitle}
                onChange={(inputEvent) =>
                  onUpdateProgram(item.id, { musicTitle: inputEvent.target.value })
                }
                onKeyDown={(keyEvent) => {
                  if (keyEvent.key === 'Enter') keyEvent.currentTarget.blur()
                }}
                placeholder="例如：海阔天空"
                maxLength={60}
              />
            </label>

            <label className="field">
              <FieldLabel hint="只显示在工作台">歌手 / 演唱者</FieldLabel>
              <input
                className="text-input"
                value={item.musicArtist}
                onChange={(inputEvent) =>
                  onUpdateProgram(item.id, { musicArtist: inputEvent.target.value })
                }
                onKeyDown={(keyEvent) => {
                  if (keyEvent.key === 'Enter') keyEvent.currentTarget.blur()
                }}
                placeholder="例如：Beyond"
                maxLength={60}
              />
            </label>

            <button
              type="button"
              className="netease-button"
              onClick={(mouseEvent) => {
                mouseEvent.currentTarget.blur()
                onOpenMusic()
              }}
            >
              <span className="netease-button__icon">
                <Music2 size={17} />
              </span>
              <span className="netease-button__text">
                <strong>打开网易云音乐</strong>
                <small>手动启动客户端；已在后台时请直接点任务栏里的网易云</small>
              </span>
            </button>

            <div className="soft-note soft-note--quiet">
              <Info size={13} />
              歌名和歌手只用于工作台提醒，不会显示到外接屏。点“上屏”不会自动切换窗口，请自己切到本机网易云音乐里选歌播放，点好后再切回工作台，音乐会在后台继续。软件不控制网易云的播放或暂停。
            </div>
          </>
        ) : (
          <>
            <div
              className={`media-card${hasMedia && !item.mediaMissing ? ' is-bound' : ''}${
                item.mediaMissing ? ' is-missing' : ''
              }`}
            >
              <span className="media-card__icon">
                {item.mediaMissing ? (
                  <CircleAlert size={18} />
                ) : item.mediaKind === 'image' ? (
                  <ImageIcon size={18} />
                ) : (
                  <Film size={18} />
                )}
              </span>
              <span className="media-card__text">
                <strong title={item.mediaName ?? undefined}>
                  {item.mediaMissing
                    ? (item.mediaName ?? '素材文件')
                    : hasMedia
                      ? item.mediaName
                      : '演示视频占位'}
                </strong>
                <small>
                  {item.mediaMissing
                    ? '原文件找不到 · 请重新选择或移除引用'
                    : hasMedia
                      ? `已绑定本机${kindLabel}${
                          item.mediaKind === 'video' ? ' · 循环播放 · 保留原声' : ''
                        }`
                      : '尚未导入文件，当前展示演示占位'}
                </small>
              </span>
              {hasMedia && !item.mediaMissing && (
                <span className="media-card__check">
                  <Check size={13} />
                </span>
              )}
            </div>

            {item.mediaMissing && (
              <div className="media-warning" role="alert">
                <CircleAlert size={14} />
                <div>
                  <strong>找不到素材文件</strong>
                  <span>
                    节目设置仍然保留，但原文件路径当前不可用。请确认文件还在，或重新选择。
                  </span>
                  {item.mediaPath && <code title={item.mediaPath}>{item.mediaPath}</code>}
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              className="visually-hidden"
              accept="video/mp4,video/webm,video/quicktime,image/png,image/jpeg,image/webp"
              onChange={(inputEvent) => {
                const file = inputEvent.target.files?.[0]
                if (file) onImportMedia(file)
                inputEvent.target.value = ''
              }}
            />

            <button
              type="button"
              className="secondary-button secondary-button--full"
              onClick={() => {
                if (window.yuanqiDesktop?.persistence) onPickMedia()
                else fileInputRef.current?.click()
              }}
            >
              <Upload size={15} />
              {item.mediaMissing
                ? '重新选择本地视频 / 图片'
                : hasMedia
                  ? '更换本地视频 / 图片'
                  : '选择本地视频 / 图片'}
            </button>

            {hasMedia && (
              <button
                type="button"
                className="text-button text-button--muted"
                onClick={(mouseEvent) => {
                  mouseEvent.currentTarget.blur()
                  onClearMedia(item.id)
                }}
                >
                  <Trash2 size={13} />
                  移除素材引用（不删除原文件）
                </button>
              )}

            <div className="soft-note soft-note--quiet">
              <Info size={13} />
              {item.mediaMissing
                ? '原文件可能被移动、改名或所在磁盘未连接；重新选择后即可恢复播放。'
                : window.yuanqiDesktop?.persistence
                  ? '桌面版只保存本机文件路径引用，不会复制或改动原文件；移动或删除原文件后需要重新选择。画面铺满大屏，比例不符时自动裁切。'
                  : '浏览器备用版导入的文件只在本次打开有效。画面铺满大屏，比例不符时自动裁切。'}
            </div>
          </>
        )}
      </div>

      <div className="audio-lock-note">
        <span className="audio-lock-note__icon">
          <Volume2 size={16} />
        </span>
        <span>
          <strong>{audioTitle}</strong>
          <small>{audioDetail}</small>
        </span>
      </div>

      <div className="danger-zone">
        <button
          type="button"
          className="danger-button"
          onClick={(mouseEvent) => {
            mouseEvent.currentTarget.blur()
            const confirmed = window.confirm(
              `确定删除节目 ${pad2(item.number)}《${item.title || '未命名节目'}》吗？\n删除后会自动重新编号并保存，不能撤销。`,
            )
            if (confirmed) onDeleteProgram(item.id)
          }}
        >
          <Trash2 size={14} />
          删除这个节目
        </button>
        <span>从节目单移除，后面的节目自动重新编号；若正在上屏，会回到主视觉。</span>
      </div>
    </>
  )
}

export function Inspector({
  selectedItem,
  event,
  programs,
  selectedIsLive,
  onEventChange,
  onUpdateProgram,
  onImportMedia,
  onPickMedia,
  onOpenMusic,
  onClearMedia,
  onDeleteProgram,
  onMoveProgram,
  onInsertProgramAfter,
}: InspectorProps) {
  const programIndex =
    selectedItem.kind === 'program'
      ? programs.findIndex((program) => program.id === selectedItem.id)
      : -1
  return (
    <aside className="inspector" aria-label="设置面板">
      {selectedItem.kind === 'main' ? (
        <MainInspector
          event={event}
          programs={programs}
          onEventChange={onEventChange}
        />
      ) : (
        <ProgramInspector
          item={selectedItem}
          selectedIsLive={selectedIsLive}
          onUpdateProgram={onUpdateProgram}
          onImportMedia={onImportMedia}
          onPickMedia={onPickMedia}
          onOpenMusic={onOpenMusic}
          onClearMedia={onClearMedia}
          onDeleteProgram={onDeleteProgram}
          onMoveProgram={onMoveProgram}
          onInsertProgramAfter={onInsertProgramAfter}
          canMoveUp={programIndex > 0}
          canMoveDown={programIndex >= 0 && programIndex < programs.length - 1}
          canInsert={programs.length < MAX_PROGRAMS}
        />
      )}
    </aside>
  )
}
