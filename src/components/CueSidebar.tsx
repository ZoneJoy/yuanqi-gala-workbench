import {
  Check,
  ChevronRight,
  Film,
  Music2,
  Plus,
  Radio,
  Sparkles,
} from 'lucide-react'
import { CATEGORY_META, MAX_PROGRAMS, formatCueLabel } from '../data'
import type { CueItem, EventInfo } from '../types'

interface CueSidebarProps {
  programs: CueItem[]
  event: EventInfo
  selectedId: string
  liveId: string
  onSelect: (id: string) => void
  onAddProgram: () => void
}

const CATEGORY_ORDER = ['song', 'crosstalk', 'skit', 'dance'] as const

function CategoryCount({
  category,
  count,
}: {
  category: (typeof CATEGORY_ORDER)[number]
  count: number
}) {
  return (
    <span className={`category-count category-count--${category}`}>
      <i />
      {CATEGORY_META[category].label} {count}
    </span>
  )
}

export function CueSidebar({
  programs,
  event,
  selectedId,
  liveId,
  onSelect,
  onAddProgram,
}: CueSidebarProps) {
  const counts = {
    song: programs.filter((item) => item.category === 'song').length,
    crosstalk: programs.filter((item) => item.category === 'crosstalk').length,
    skit: programs.filter((item) => item.category === 'skit').length,
    dance: programs.filter((item) => item.category === 'dance').length,
  }
  const templateCount = programs.filter(
    (item) => item.source === 'template',
  ).length
  const externalCount = programs.filter(
    (item) => item.source === 'external',
  ).length
  const noBackgroundCount = programs.filter(
    (item) => item.source === 'none',
  ).length
  const mainSelected = selectedId === 'main'
  const mainLive = liveId === 'main'

  return (
    <aside className="sidebar" aria-label="节目单">
      <div className="sidebar-top">
        <div className="sidebar-eyebrow">
          <span>今晚的舞台</span>
          <span className="sidebar-eyebrow__line" />
        </div>

        <button
          type="button"
          id="cue-main"
          className={`event-card${mainSelected ? ' is-selected' : ''}${
            mainLive ? ' is-live' : ''
          }`}
          onClick={(mouseEvent) => {
            mouseEvent.currentTarget.blur()
            onSelect('main')
          }}
          aria-pressed={mainSelected}
        >
          <span className="event-card__glow" aria-hidden="true" />
          <span className="event-card__top">
            <span className="event-card__label">
              <Sparkles size={13} />
              开场主视觉
            </span>
            {mainLive && (
              <span className="live-tag live-tag--small">
                <i />
                LIVE
              </span>
            )}
          </span>
          <span className="event-card__title" title={event.title}>
            {event.title || '未命名晚会'}
          </span>
          <span className="event-card__subtitle" title={event.subtitle}>
            {event.subtitle || '在右侧填写晚会副标题'}
          </span>
          <span className="event-card__footer">
            <span>{event.date || '日期待定'}</span>
            <span className="event-card__footer-right">
              主视觉
              <ChevronRight size={14} />
            </span>
          </span>
        </button>
      </div>

      <div className="list-head">
        <div className="list-head__top">
          <div className="list-head__title">
            节目单
            <span className="list-count">{programs.length}</span>
          </div>
          <div className="list-head__actions">
            <span className="list-head__hint">点击预览</span>
            <button
              type="button"
              className="add-program-button"
              onClick={(mouseEvent) => {
                mouseEvent.currentTarget.blur()
                onAddProgram()
              }}
              disabled={programs.length >= MAX_PROGRAMS}
              title="在节目单末尾添加一个新节目"
            >
              <Plus size={13} strokeWidth={2.5} />
              添加节目
            </button>
          </div>
        </div>
        <div className="list-head__meta">
          {CATEGORY_ORDER.map((category) => (
            <CategoryCount
              key={category}
              category={category}
              count={counts[category]}
            />
          ))}
        </div>
      </div>

      <div className="cue-list" role="list">
        {programs.length === 0 && (
          <div className="cue-list__empty">
            <strong>节目单是空的</strong>
            <span>点上方“添加节目”，开始排节目吧</span>
          </div>
        )}
        {programs.map((item) => {
          const category = item.category ?? 'song'
          const meta = CATEGORY_META[category]
          const selected = selectedId === item.id
          const live = liveId === item.id
          const hasMedia =
            item.source === 'external' && Boolean(item.mediaUrl || item.mediaPath)
          return (
            <button
              type="button"
              role="listitem"
              key={item.id}
              id={`cue-${item.id}`}
              className={`cue-row${selected ? ' is-selected' : ''}${
                live ? ' is-live' : ''
              }`}
              onClick={(mouseEvent) => {
                mouseEvent.currentTarget.blur()
                onSelect(item.id)
              }}
              aria-pressed={selected}
              title={formatCueLabel(item)}
            >
              <span className="cue-row__rail" aria-hidden="true" />
              <span className="cue-row__number">
                {String(item.number).padStart(2, '0')}
              </span>
              <span className="cue-row__content">
                <span className="cue-row__title">{item.title}</span>
                <span className="cue-row__meta">
                  <span className={`category-text category-text--${category}`}>
                    <i />
                    {meta.label}
                  </span>
                  <span className="cue-row__sep">·</span>
                  <span className="cue-row__source">
                    {item.source === 'template' ? (
                      <>
                        <Sparkles size={11} />
                        模板生成
                      </>
                    ) : item.source === 'none' ? (
                      <>
                        <Music2 size={11} />
                        无背景
                      </>
                    ) : item.mediaMissing ? (
                      <>
                        <Film size={11} />
                        素材丢失
                      </>
                    ) : hasMedia ? (
                      <>
                        <Film size={11} />
                        {item.mediaKind === 'image' ? '现成图片' : '现成视频'}
                      </>
                    ) : (
                      <>
                        <Film size={11} />
                        视频占位
                      </>
                    )}
                  </span>
                </span>
              </span>
              {live && (
                <span className="live-tag live-tag--small cue-row__live">
                  <i />
                  LIVE
                </span>
              )}
              {!live && selected && (
                <span className="cue-row__selected-mark" aria-hidden="true">
                  <Check size={13} />
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="sidebar-foot">
        <div className="sidebar-foot__row">
          <span>
            <Sparkles size={12} />
            模板实时生成 {templateCount}
          </span>
          <span>
            <Film size={12} />
            现成背景 {externalCount}
          </span>
          <span>
            <Music2 size={12} />
            无背景 {noBackgroundCount}
          </span>
        </div>
        <div className="sidebar-foot__note">
          <Radio size={12} />
          预览静音，上屏播放视频原声
        </div>
        <div className="sidebar-credit" aria-label="powered by DeepSeek 和 ZONEJOY">
          <span>powered by DeepSeek</span>
          <span className="sidebar-credit__dot">·</span>
          <span className="sidebar-credit__brand">ZONEJOY</span>
        </div>
      </div>
    </aside>
  )
}
