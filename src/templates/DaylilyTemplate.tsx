import type { CSSProperties } from 'react'
import dragonUrl from '../assets/daylily-dragon.svg'
import { CATEGORY_META } from '../data'
import { fitFontSize, pad2 } from '../utils'
import { performerTextStyle, titleTextStyle } from '../titleStyle'
import type { CueItem, EventInfo } from '../types'
import { CloudLine, GoldDust, GrainOverlay, TemplateTopbar } from './decor'

/**
 * 《萱草花》专属主题：夜色青绿中，金橙萱草盛放，两条金龙左右相迎。
 * Golden dragon artwork is adapted from “China dragon.svg” by Сђіиа,
 * Wikimedia Commons (CC BY 3.0); its red backdrop/sun were removed.
 */

const FLOWERS: {
  id: string
  x: number
  y: number
  size: number
  rotate: number
  opacity: number
}[] = [
  // upper corners
  { id: 'ul', x: 35, y: 250, size: 365, rotate: -20, opacity: 0.96 },
  { id: 'ul2', x: 360, y: 410, size: 200, rotate: 20, opacity: 0.87 },
  { id: 'ur', x: 3700, y: 230, size: 380, rotate: 19, opacity: 0.96 },
  { id: 'ur2', x: 3470, y: 400, size: 200, rotate: -22, opacity: 0.87 },
  // left / right lower sprays
  { id: 'll', x: 50, y: 1630, size: 470, rotate: -22, opacity: 0.98 },
  { id: 'll2', x: 390, y: 1760, size: 315, rotate: 34, opacity: 0.94 },
  { id: 'll3', x: 705, y: 1870, size: 195, rotate: 68, opacity: 0.88 },
  { id: 'lr', x: 3520, y: 1600, size: 480, rotate: 22, opacity: 0.98 },
  { id: 'lr2', x: 3220, y: 1760, size: 315, rotate: -35, opacity: 0.94 },
  { id: 'lr3', x: 2960, y: 1880, size: 190, rotate: -62, opacity: 0.88 },
  // flanking sparkle blooms around the moon/title, kept outside text
  { id: 'ml', x: 850, y: 690, size: 170, rotate: 30, opacity: 0.84 },
  { id: 'mr', x: 3060, y: 690, size: 170, rotate: -32, opacity: 0.84 },
  { id: 'ml2', x: 760, y: 1260, size: 132, rotate: -40, opacity: 0.74 },
  { id: 'mr2', x: 3200, y: 1240, size: 132, rotate: 36, opacity: 0.74 },
]

const PETALS: { x: number; y: number; size: number; rotate: number; opacity: number; delay: number }[] = [
  { x: 1050, y: 300, size: 34, rotate: 24, opacity: 0.75, delay: 0 },
  { x: 1430, y: 220, size: 22, rotate: -35, opacity: 0.55, delay: -2.2 },
  { x: 2650, y: 230, size: 28, rotate: 42, opacity: 0.68, delay: -4.1 },
  { x: 2950, y: 380, size: 20, rotate: -18, opacity: 0.58, delay: -1.2 },
  { x: 640, y: 1000, size: 30, rotate: -48, opacity: 0.62, delay: -3.3 },
  { x: 520, y: 1320, size: 24, rotate: 58, opacity: 0.61, delay: -5.1 },
  { x: 3370, y: 1040, size: 28, rotate: 37, opacity: 0.65, delay: -2.6 },
  { x: 3450, y: 1340, size: 23, rotate: -55, opacity: 0.56, delay: -4.4 },
  { x: 1050, y: 1500, size: 26, rotate: -25, opacity: 0.52, delay: -1.7 },
  { x: 3020, y: 1480, size: 23, rotate: 32, opacity: 0.57, delay: -3.8 },
  { x: 2450, y: 1780, size: 24, rotate: 15, opacity: 0.54, delay: -2.9 },
  { x: 1570, y: 1820, size: 20, rotate: -30, opacity: 0.5, delay: -4.6 },
  { x: 1290, y: 420, size: 17, rotate: 76, opacity: 0.5, delay: -3.4 },
  { x: 2780, y: 460, size: 19, rotate: -70, opacity: 0.52, delay: -1.1 },
]

function DaylilyFlower({
  id,
  className,
  style,
}: {
  id: string
  className?: string
  style?: CSSProperties
}) {
  return (
    <svg
      className={`daylily-flower ${className ?? ''}`}
      viewBox="0 0 320 320"
      style={style}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`daylily-outer-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#7a260c" />
          <stop offset="28%" stopColor="#c85016" />
          <stop offset="67%" stopColor="#ff962e" />
          <stop offset="100%" stopColor="#ffe09a" />
        </linearGradient>
        <linearGradient id={`daylily-inner-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#9d310c" />
          <stop offset="35%" stopColor="#e36b20" />
          <stop offset="74%" stopColor="#ffba55" />
          <stop offset="100%" stopColor="#fff0bd" />
        </linearGradient>
        <radialGradient id={`daylily-heart-${id}`} cx="42%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#fff4b8" />
          <stop offset="45%" stopColor="#ffbd46" />
          <stop offset="100%" stopColor="#a4400e" />
        </radialGradient>
      </defs>
      <g transform="translate(160 166)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <g key={`stamen-${angle}`} transform={`rotate(${angle})`}>
            <path
              d="M0 0 Q10 -37 23 -68"
              fill="none"
              stroke="#ffe7a1"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <ellipse cx="24" cy="-71" rx="7" ry="12" fill="#ffe47c" transform="rotate(-24 24 -71)" />
          </g>
        ))}
        {[0, 120, 240].map((angle) => (
          <g key={`outer-${angle}`} transform={`rotate(${angle})`}>
            <path
              d="M0 8 C-39 -23 -61 -77 -38 -118 C-24 -140 -4 -152 0 -157 C14 -145 35 -133 45 -108 C61 -66 31 -21 0 8 Z"
              fill={`url(#daylily-outer-${id})`}
              stroke="rgba(255,211,135,.42)"
              strokeWidth="2.3"
            />
            <path
              d="M0 2 C-8 -36 -6 -95 0 -143"
              fill="none"
              stroke="rgba(255,235,170,.58)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        ))}
        {[60, 180, 300].map((angle) => (
          <g key={`inner-${angle}`} transform={`rotate(${angle})`}>
            <path
              d="M0 6 C-28 -28 -41 -75 -20 -112 C-11 -127 9 -128 21 -110 C42 -74 22 -25 0 6 Z"
              fill={`url(#daylily-inner-${id})`}
              stroke="rgba(255,229,159,.46)"
              strokeWidth="2.1"
            />
            <path
              d="M0 0 C-3 -30 -3 -78 1 -113"
              fill="none"
              stroke="rgba(255,244,192,.63)"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
        ))}
        <circle r="22" fill="#8e340d" />
        <circle r="15" fill={`url(#daylily-heart-${id})`} />
        <circle cx="-4" cy="-5" r="4" fill="rgba(255,247,196,.72)" />
      </g>
    </svg>
  )
}

function DaylilyDragon({ side }: { side: 'left' | 'right' }) {
  return (
    <img
      className={`daylily-dragon daylily-dragon--${side}`}
      src={dragonUrl}
      alt=""
      draggable={false}
    />
  )
}

export interface DaylilyTemplateProps {
  item: CueItem
  event: EventInfo
  paused?: boolean
}

export function DaylilyTemplate({ item, event, paused }: DaylilyTemplateProps) {
  const titleSize = fitFontSize(item.title, 388, 2050, 0.4)
  const category = item.category ? CATEGORY_META[item.category].label : '节目'
  const number = item.number === null ? '' : pad2(item.number)

  return (
    <div className={`tpl tpl-daylily${paused ? ' is-paused' : ''}`}>
      <div className="tpl-bg daylily-bg" />
      <div className="daylily-aurora" aria-hidden="true" />
      <div className="daylily-stars" aria-hidden="true" />
      <div className="daylily-moon" aria-hidden="true" />
      <div className="daylily-moon-ring" aria-hidden="true" />

      <CloudLine className="daylily-cloud daylily-cloud--left" />
      <CloudLine className="daylily-cloud daylily-cloud--right" />

      <svg
        className="daylily-leaves"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="daylily-leaf-fill" x1="0" y1="1" x2="0.4" y2="0">
            <stop offset="0%" stopColor="#041819" />
            <stop offset="48%" stopColor="#0b3933" />
            <stop offset="100%" stopColor="#2c8061" />
          </linearGradient>
          <linearGradient id="daylily-leaf-gold" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#876136" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ffdda0" stopOpacity="0.72" />
          </linearGradient>
        </defs>
        <g className="daylily-leaves__left">
          <path d="M-60 2240 C5 1860 55 1330 420 720 C250 1220 320 1750 525 2240 Z" fill="url(#daylily-leaf-fill)" />
          <path d="M96 2240 C220 1900 420 1480 770 1080 C600 1520 570 1900 680 2240 Z" fill="url(#daylily-leaf-fill)" opacity="0.88" />
          <path d="M-100 2260 C0 2020 150 1750 190 1390 C155 1750 245 2000 342 2260 Z" fill="url(#daylily-leaf-fill)" opacity="0.8" />
          <path d="M-60 2240 C5 1860 55 1330 420 720" fill="none" stroke="url(#daylily-leaf-gold)" strokeWidth="5" />
          <path d="M96 2240 C220 1900 420 1480 770 1080" fill="none" stroke="url(#daylily-leaf-gold)" strokeWidth="4" />
          <path d="M-100 2260 C0 2020 150 1750 190 1390" fill="none" stroke="url(#daylily-leaf-gold)" strokeWidth="3" />
        </g>
        <g className="daylily-leaves__right" transform="translate(4096 0) scale(-1 1)">
          <path d="M-60 2240 C5 1860 55 1330 420 720 C250 1220 320 1750 525 2240 Z" fill="url(#daylily-leaf-fill)" />
          <path d="M96 2240 C220 1900 420 1480 770 1080 C600 1520 570 1900 680 2240 Z" fill="url(#daylily-leaf-fill)" opacity="0.88" />
          <path d="M-100 2260 C0 2020 150 1750 190 1390 C155 1750 245 2000 342 2260 Z" fill="url(#daylily-leaf-fill)" opacity="0.8" />
          <path d="M-60 2240 C5 1860 55 1330 420 720" fill="none" stroke="url(#daylily-leaf-gold)" strokeWidth="5" />
          <path d="M96 2240 C220 1900 420 1480 770 1080" fill="none" stroke="url(#daylily-leaf-gold)" strokeWidth="4" />
          <path d="M-100 2260 C0 2020 150 1750 190 1390" fill="none" stroke="url(#daylily-leaf-gold)" strokeWidth="3" />
        </g>
      </svg>

      <DaylilyDragon side="left" />
      <DaylilyDragon side="right" />

      <div className="daylily-flowers" aria-hidden="true">
        {FLOWERS.map((flower) => (
          <DaylilyFlower
            key={flower.id}
            id={flower.id}
            style={{
              left: `${flower.x}px`,
              top: `${flower.y}px`,
              width: `${flower.size}px`,
              height: `${flower.size}px`,
              opacity: flower.opacity,
              transform: `rotate(${flower.rotate}deg)`,
            }}
          />
        ))}
      </div>

      <div className="daylily-petals" aria-hidden="true">
        {PETALS.map((petal, index) => (
          <i
            key={index}
            className="daylily-petal"
            style={{
              left: `${petal.x}px`,
              top: `${petal.y}px`,
              width: `${petal.size}px`,
              height: `${petal.size * 1.48}px`,
              opacity: petal.opacity,
              transform: `rotate(${petal.rotate}deg)`,
              animationDelay: `${petal.delay}s`,
            }}
          />
        ))}
      </div>

      <div className="daylily-haze" aria-hidden="true" />

      <TemplateTopbar
        eventTitle={event.title}
        eventDate={event.date}
        className="daylily-topbar"
      />

      <div className="daylily-content">
        <div className="daylily-eyebrow">
          <span className="daylily-eyebrow__line" />
          <span className="daylily-chip">{category}</span>
          <span className="daylily-index">PROGRAM {number}</span>
          <span className="daylily-eyebrow__line" />
        </div>
        <h1
          className="daylily-title gold-text"
          style={titleTextStyle(item, titleSize)}
        >
          {item.title}
        </h1>
        <div className="daylily-divider" aria-hidden="true">
          <span />
          <i>✦</i>
          <span />
        </div>
        {item.performer.trim() !== '' && (
          <p className="daylily-performer" style={performerTextStyle(item, 96)}>
            {item.performer}
          </p>
        )}
      </div>

      <div className="daylily-footer">
        <span>萱草忘忧</span>
        <i>✦</i>
        <span>双龙呈祥</span>
      </div>

      <GoldDust seed={119} count={32} />
      <div className="daylily-vignette" aria-hidden="true" />
      <GrainOverlay />
    </div>
  )
}
