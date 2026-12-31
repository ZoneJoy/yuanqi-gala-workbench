import type { JSX } from 'react'
import type { CueItem, EventInfo, ProgramTheme } from '../types'
import { CATEGORY_META, PROGRAM_THEMES } from '../data'
import { fitFontSize, mulberry32, pad2 } from '../utils'
import {
  CloudLine,
  Confetti,
  Firework,
  GoldDust,
  GrainOverlay,
  StarField,
  TemplateTopbar,
} from './decor'
import {
  CosmosTemplate,
  FearTemplate,
  MatsuriTemplate,
  NeonloveTemplate,
  NeverleftTemplate,
  OldboyTemplate,
  RedbeanTemplate,
  TimeTemplate,
  TownTemplate,
} from './SongTemplates'
import { performerTextStyle, titleTextStyle } from '../titleStyle'
import { DaylilyTemplate } from './DaylilyTemplate'
import { FlagCeremonyTemplate, SpeechTemplate } from './CeremonyTemplate'
import { FerrariTemplate } from './FerrariTemplate'

interface TemplateProps {
  item: CueItem
  event: EventInfo
  paused?: boolean
}

function templateClass(theme: string, paused?: boolean): string {
  return `tpl tpl-${theme}${paused ? ' is-paused' : ''}`
}

function programNumber(item: CueItem): string {
  return item.number === null ? '' : pad2(item.number)
}

function programCategory(item: CueItem): string {
  return item.category ? CATEGORY_META[item.category].label : '节目'
}

/* --------------------------------------------------------------------------
 * 主视觉 · 岁启新章
 * ------------------------------------------------------------------------ */

const MAIN_LANTERNS: LanternSpec[] = [
  { x: 318, scale: 1.03, string: 148, char: '新', delay: -0.8 },
  { x: 674, scale: 0.7, string: 262, char: '年', delay: -2.1 },
  { x: 3422, scale: 0.7, string: 282, char: '快', delay: -3.3 },
  { x: 3780, scale: 1.03, string: 148, char: '乐', delay: -1.6 },
]

function MainTemplate({ event, paused }: Omit<TemplateProps, 'item'>) {
  const titleSize = fitFontSize(event.title, 350, 3040, 0.42)
  const subtitleSize = fitFontSize(event.subtitle, 82, 2420, 0.54)
  const year = event.date.match(/\d{4}/)?.[0] ?? ''

  return (
    <div className={templateClass('main', paused)}>
      <div className="tpl-bg tpl-bg--main" />
      <div className="main-brocade" aria-hidden="true" />
      <div className="main-lightwing main-lightwing--left" aria-hidden="true" />
      <div className="main-lightwing main-lightwing--right" aria-hidden="true" />

      {year && (
        <div className="main-year" aria-hidden="true">
          {year}
        </div>
      )}

      <svg
        className="main-ribbon"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mainRibbonGold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffd58a" stopOpacity="0" />
            <stop offset="0.2" stopColor="#ffd58a" stopOpacity="0.42" />
            <stop offset="0.52" stopColor="#fff0b5" stopOpacity="0.8" />
            <stop offset="0.8" stopColor="#dc964e" stopOpacity="0.42" />
            <stop offset="1" stopColor="#ffd58a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mainRibbonRed" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8d1a18" stopOpacity="0" />
            <stop offset="0.5" stopColor="#e35b3b" stopOpacity="0.46" />
            <stop offset="1" stopColor="#8d1a18" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          className="main-ribbon__red"
          d="M-180 1380 C420 1060 880 1480 1500 1280 C2220 1040 2770 1090 3350 1310 C3730 1450 4020 1290 4270 1080"
          fill="none"
          stroke="url(#mainRibbonRed)"
        />
        <path
          className="main-ribbon__gold"
          d="M-180 1380 C420 1060 880 1480 1500 1280 C2220 1040 2770 1090 3350 1310 C3730 1450 4020 1290 4270 1080"
          fill="none"
          stroke="url(#mainRibbonGold)"
        />
        <path
          className="main-ribbon__fine"
          d="M-160 1412 C420 1094 880 1512 1500 1312 C2220 1073 2770 1124 3350 1343 C3730 1482 4020 1322 4270 1112"
          fill="none"
          stroke="url(#mainRibbonGold)"
        />
        <path
          className="main-ribbon__fine"
          d="M300 1550 C920 1340 1220 1540 1740 1450 C2240 1365 2640 1390 3040 1510 C3380 1615 3760 1500 3970 1360"
          fill="none"
          stroke="url(#mainRibbonGold)"
        />
      </svg>

      <svg
        className="main-mountains"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mainMountainFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9f3c2b" stopOpacity="0.42" />
            <stop offset="1" stopColor="#290708" stopOpacity="0.78" />
          </linearGradient>
          <linearGradient id="mainMountainMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6d1a16" stopOpacity="0.72" />
            <stop offset="1" stopColor="#190405" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="mainMountainNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#350b0b" />
            <stop offset="1" stopColor="#0b0202" />
          </linearGradient>
          <linearGradient id="mainMountainLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#e2aa63" stopOpacity="0.05" />
            <stop offset="0.5" stopColor="#ffd691" stopOpacity="0.58" />
            <stop offset="1" stopColor="#e2aa63" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <path
          d="M-100 2160 L-100 1700 C180 1550 380 1560 610 1680 C860 1430 1090 1390 1300 1540 C1510 1630 1660 1510 1870 1440 C2080 1680 2270 1490 2500 1550 C2780 1280 3020 1280 3260 1500 C3460 1370 3700 1410 4200 1590 L4200 2160 Z"
          fill="url(#mainMountainFar)"
          opacity="0.72"
        />
        <path
          d="M-100 2160 L-100 1840 C150 1740 330 1600 510 1720 C740 1800 900 1640 1150 1700 C1420 1790 1580 1740 1840 1680 C2070 1790 2240 1680 2470 1720 C2730 1600 2960 1610 3200 1720 C3450 1670 3710 1730 4200 1770 L4200 2160 Z"
          fill="url(#mainMountainMid)"
        />
        <path
          d="M-100 2160 L-100 1990 C330 1870 600 1930 900 1880 C1120 1830 1330 1900 1580 1900 C1800 1800 2000 1870 2240 1880 C2510 1800 2700 1880 2980 1890 C3280 1780 3530 1900 4200 1920 L4200 2160 Z"
          fill="url(#mainMountainNear)"
        />
        <path
          d="M-100 1700 C180 1550 380 1560 610 1680 C860 1430 1090 1390 1300 1540 C1510 1630 1660 1510 1870 1440 C2080 1680 2270 1490 2500 1550 C2780 1280 3020 1280 3260 1500 C3460 1370 3700 1410 4200 1590"
          fill="none"
          stroke="url(#mainMountainLine)"
          strokeWidth="4"
        />
      </svg>

      <div className="lantern-layer main-lantern-layer" aria-hidden="true">
        {MAIN_LANTERNS.map((lantern) => (
          <div
            key={lantern.char}
            className="lantern-slot"
            style={{
              left: lantern.x,
              transform: `translateX(-50%) scale(${lantern.scale})`,
            }}
          >
            <div className="lantern" style={{ animationDelay: `${lantern.delay}s` }}>
              <span className="lantern__string" style={{ height: lantern.string }} />
              <span className="lantern__cap lantern__cap--top" />
              <span className="lantern__body">
                <span className="lantern__char">{lantern.char}</span>
              </span>
              <span className="lantern__cap lantern__cap--bottom" />
              <span className="lantern__tassel" />
            </div>
          </div>
        ))}
      </div>

      <CloudLine className="main-cloud main-cloud--left" />
      <CloudLine className="main-cloud main-cloud--right" />

      <div className="main-plaque" aria-hidden="true">
        <span className="main-plaque__corner main-plaque__corner--tl" />
        <span className="main-plaque__corner main-plaque__corner--tr" />
        <span className="main-plaque__corner main-plaque__corner--bl" />
        <span className="main-plaque__corner main-plaque__corner--br" />
      </div>

      <div className="main-topline">
        <span className="main-topline__rule" />
        <span>HAPPY NEW YEAR</span>
        <span className="main-topline__rule" />
      </div>

      <div className="main-copy">
        <div className="main-kicker">
          <span className="main-kicker__line" />
          岁序更替 · 华章日新
          <span className="main-kicker__line" />
        </div>
        <h1 className="main-title gold-text" style={{ fontSize: titleSize }}>
          {event.title}
        </h1>
        <div className="main-ornament" aria-hidden="true">
          <span />
          <b>✦</b>
          <span />
        </div>
        {event.subtitle.trim() !== '' && (
          <p className="main-subtitle" style={{ fontSize: subtitleSize }}>
            {event.subtitle}
          </p>
        )}
      </div>

      <div className="main-bottom">
        <span>{event.date}</span>
        <i>◆</i>
        <span>新年快乐</span>
      </div>

      <div className="main-frame" aria-hidden="true" />
      <span className="main-corner main-corner--tl" aria-hidden="true" />
      <span className="main-corner main-corner--tr" aria-hidden="true" />
      <span className="main-corner main-corner--bl" aria-hidden="true" />
      <span className="main-corner main-corner--br" aria-hidden="true" />
      <GoldDust seed={23} count={34} />
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 歌曲 · 星河乐章
 * ------------------------------------------------------------------------ */

const STAR_NOTES = [
  { char: '♪', className: 'star-note--one' },
  { char: '♫', className: 'star-note--two' },
  { char: '♪', className: 'star-note--three' },
  { char: '♩', className: 'star-note--four' },
]

function StarTemplate({ item, event, paused }: TemplateProps) {
  const titleSize = fitFontSize(item.title, 286, 3000, 0.4)
  const category = programCategory(item)
  const number = programNumber(item)
  const year = event.date.match(/\d{4}/)?.[0] ?? '新年'

  return (
    <div className={templateClass('star', paused)}>
      <div className="tpl-bg star-bg" />
      <div className="star-nebula star-nebula--a" aria-hidden="true" />
      <div className="star-nebula star-nebula--b" aria-hidden="true" />
      <StarField seed={29} count={132} />
      <div className="star-moon" aria-hidden="true">
        <span className="star-moon__orbit" />
        <span className="star-moon__disc" />
        <span className="star-moon__ring" />
      </div>

      <svg
        className="star-ribbons"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="starRibbonOne" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffd89e" stopOpacity="0" />
            <stop offset="0.32" stopColor="#ffd89e" stopOpacity="0.8" />
            <stop offset="0.64" stopColor="#ff8bc3" stopOpacity="0.65" />
            <stop offset="1" stopColor="#6bd0ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="starRibbonTwo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#80d8ff" stopOpacity="0" />
            <stop offset="0.4" stopColor="#b4a6ff" stopOpacity="0.7" />
            <stop offset="0.72" stopColor="#ffb769" stopOpacity="0.65" />
            <stop offset="1" stopColor="#ffb769" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          className="star-ribbon star-ribbon--glow"
          d="M-160 1510 C440 1090 980 1720 1700 1320 C2360 950 2800 680 3530 1000 C3880 1150 4100 1320 4260 1180"
          stroke="#ffbd67"
        />
        <path
          className="star-ribbon star-ribbon--fine"
          d="M-160 1510 C440 1090 980 1720 1700 1320 C2360 950 2800 680 3530 1000 C3880 1150 4100 1320 4260 1180"
          stroke="url(#starRibbonOne)"
        />
        <path
          className="star-ribbon star-ribbon--glow"
          d="M-220 900 C600 1200 1250 810 2100 1030 C2980 1250 3430 1460 4280 980"
          stroke="#84a8ff"
        />
        <path
          className="star-ribbon star-ribbon--fine"
          d="M-220 900 C600 1200 1250 810 2100 1030 C2980 1250 3430 1460 4280 980"
          stroke="url(#starRibbonTwo)"
        />
        <path
          className="star-ribbon star-ribbon--glow star-ribbon--lower"
          d="M-160 2260 C640 1770 1330 1960 2120 1630 C2860 1320 3480 1610 4260 1450"
          stroke="#fb87b2"
        />
        <path
          className="star-ribbon star-ribbon--fine star-ribbon--lower"
          d="M-160 2260 C640 1770 1330 1960 2120 1630 C2860 1320 3480 1610 4260 1450"
          stroke="url(#starRibbonOne)"
        />
      </svg>

      <div className="star-staff" aria-hidden="true" />
      <div className="star-notes" aria-hidden="true">
        {STAR_NOTES.map((note) => (
          <span key={note.className} className={`star-note ${note.className}`}>
            {note.char}
          </span>
        ))}
      </div>
      <div className="star-program-big" aria-hidden="true">
        {number}
      </div>
      <GoldDust seed={43} count={28} />

      <TemplateTopbar
        eventTitle={event.title}
        eventDate={event.date}
        className="star-topbar"
      />

      <div className="star-content">
        <div className="star-eyebrow">
          <span className="program-chip program-chip--star">{category}</span>
          <span className="program-index">PROGRAM {number}</span>
        </div>
        <h1 className="star-title gold-text" style={titleTextStyle(item, titleSize)}>
          {item.title}
        </h1>
        <div className="star-rule" aria-hidden="true">
          <span />
        </div>
        {item.performer.trim() !== '' && (
          <p className="star-performer" style={performerTextStyle(item, 92)}>
            {item.performer}
          </p>
        )}
      </div>

      <div className="star-footer">
        <span>星光不负赶路人</span>
        <span>·</span>
        <span>{year}</span>
      </div>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 歌曲 · 灯火人间
 * ------------------------------------------------------------------------ */

type LanternSpec = {
  x: number
  scale: number
  string: number
  char: string
  delay: number
}

const LANTERNS: LanternSpec[] = [
  { x: 410, scale: 0.78, string: 180, char: '新', delay: -1.7 },
  { x: 870, scale: 1.03, string: 72, char: '年', delay: -3.1 },
  { x: 1320, scale: 0.7, string: 286, char: '快', delay: -0.8 },
  { x: 2740, scale: 0.68, string: 306, char: '乐', delay: -2.4 },
  { x: 3200, scale: 1.02, string: 96, char: '福', delay: -4.1 },
  { x: 3670, scale: 0.8, string: 204, char: '春', delay: -2.9 },
]

type CityBuilding = {
  x: number
  width: number
  height: number
  roof: number
}

const CITY_BUILDINGS: CityBuilding[] = [
  { x: -80, width: 440, height: 420, roof: 96 },
  { x: 330, width: 330, height: 300, roof: 78 },
  { x: 630, width: 280, height: 480, roof: 112 },
  { x: 880, width: 330, height: 260, roof: 70 },
  { x: 1180, width: 260, height: 360, roof: 80 },
  { x: 2680, width: 270, height: 330, roof: 82 },
  { x: 2920, width: 330, height: 470, roof: 118 },
  { x: 3210, width: 260, height: 300, roof: 78 },
  { x: 3430, width: 380, height: 400, roof: 102 },
  { x: 3750, width: 420, height: 320, roof: 88 },
]

function CitySilhouette() {
  return (
    <svg
      className="lantern-city"
      viewBox="0 0 4096 760"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="#270507" opacity="0.92">
        {CITY_BUILDINGS.map((building, index) => {
          const roofBase = 760 - building.height
          const roofPeak = roofBase - building.roof
          return (
            <g key={index}>
              <rect
                x={building.x}
                y={roofBase}
                width={building.width}
                height={building.height}
              />
              <path
                d={`M${building.x - 20} ${roofBase + 2} L${
                  building.x + building.width / 2
                } ${roofPeak} L${building.x + building.width + 20} ${
                  roofBase + 2
                } Z`}
              />
              <path
                d={`M${building.x + building.width / 2} ${roofPeak} v-24`}
                stroke="#270507"
                strokeWidth="6"
              />
            </g>
          )
        })}
      </g>
      <g fill="#ffc56b">
        {CITY_BUILDINGS.flatMap((building, buildingIndex) => {
          const roofBase = 760 - building.height
          const windowWidth = 30
          const windowHeight = 40
          const columns = Math.max(2, Math.floor((building.width - 60) / 78))
          const rows = Math.max(1, Math.floor((building.height - 70) / 86))
          return Array.from({ length: rows * columns }, (_, windowIndex) => {
            const row = Math.floor(windowIndex / columns)
            const column = windowIndex % columns
            const random = mulberry32(
              buildingIndex * 313 + windowIndex * 97 + 7,
            )
            if (random() < 0.38) return null
            return (
              <rect
                key={`${buildingIndex}-${windowIndex}`}
                x={
                  building.x +
                  36 +
                  column * ((building.width - 72) / Math.max(1, columns - 1))
                }
                y={roofBase + 44 + row * 78}
                width={windowWidth}
                height={windowHeight}
                opacity={0.3 + random() * 0.56}
              />
            )
          })
        })}
      </g>
      <rect x="0" y="735" width="4096" height="25" fill="#160304" />
    </svg>
  )
}

function LanternTemplate({ item, event, paused }: TemplateProps) {
  const titleSize = fitFontSize(item.title, 280, 3140, 0.4)
  const category = programCategory(item)
  const number = programNumber(item)

  return (
    <div className={templateClass('lantern', paused)}>
      <div className="tpl-bg lantern-bg" />
      <div className="lantern-glow" aria-hidden="true" />
      <div className="lantern-bokeh" aria-hidden="true">
        {[
          [340, 720, 150, 0.2],
          [780, 1180, 90, 0.16],
          [3320, 640, 190, 0.18],
          [3670, 1120, 110, 0.2],
          [1410, 1770, 80, 0.12],
          [2770, 1700, 130, 0.15],
        ].map(([left, top, size, opacity], index) => (
          <i
            key={index}
            style={{
              left,
              top,
              width: size,
              height: size,
              opacity,
              animationDelay: `${-index * 1.7}s`,
            }}
          />
        ))}
      </div>
      <CitySilhouette />
      <div className="lantern-skyline-glow" aria-hidden="true" />

      <div className="lantern-layer" aria-hidden="true">
        {LANTERNS.map((lantern) => (
          <div
            key={lantern.char}
            className="lantern-slot"
            style={{
              left: lantern.x,
              transform: `translateX(-50%) scale(${lantern.scale})`,
            }}
          >
            <div
              className="lantern"
              style={{ animationDelay: `${lantern.delay}s` }}
            >
              <span
                className="lantern__string"
                style={{ height: lantern.string }}
              />
              <span className="lantern__cap lantern__cap--top" />
              <span className="lantern__body">
                <span className="lantern__char">{lantern.char}</span>
              </span>
              <span className="lantern__cap lantern__cap--bottom" />
              <span className="lantern__tassel" />
            </div>
          </div>
        ))}
      </div>

      <div className="lantern-topline">
        <span>{event.title}</span>
        <i>◆</i>
        <span>{event.date}</span>
      </div>

      <div className="lantern-content">
        <div className="lantern-eyebrow">
          <span className="lantern-eyebrow__rule" />
          <span className="lantern-chip">{category}</span>
          <span className="program-index program-index--warm">
            PROGRAM {number}
          </span>
          <span className="lantern-eyebrow__rule" />
        </div>
        <h1
          className="lantern-title gold-text"
          style={titleTextStyle(item, titleSize)}
        >
          {item.title}
        </h1>
        <div className="lantern-divider" aria-hidden="true">
          <span />
          <b>✦</b>
          <span />
        </div>
        {item.performer.trim() !== '' && (
          <p className="lantern-performer" style={performerTextStyle(item, 96)}>
            {item.performer}
          </p>
        )}
      </div>

      <div className="lantern-footer">
        <span>灯火映万家</span>
        <span>团圆共此时</span>
      </div>
      <GoldDust seed={83} count={30} />
      <div className="lantern-vignette" aria-hidden="true" />
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 相声 · 茶馆雅韵
 * ------------------------------------------------------------------------ */

const COUPLETS: Record<string, [string, string]> = {
  song: ['余音绕梁', '声声入耳'],
  crosstalk: ['说学逗唱', '雅俗共赏'],
  skit: ['嬉笑怒骂', '人间百态'],
  dance: ['舞步生风', '青春正好'],
}

function TeaFan() {
  const apexX = 2048
  const apexY = 2046
  const radius = 1510
  const startAngle = -140
  const endAngle = -40
  const point = (angle: number, r = radius) => {
    const radians = (angle * Math.PI) / 180
    return [apexX + r * Math.cos(radians), apexY + r * Math.sin(radians)]
  }
  const [leftX, leftY] = point(startAngle)
  const [rightX, rightY] = point(endAngle)
  const [peakX, peakY] = point(-90)
  const ribs = Array.from({ length: 19 }, (_, index) => {
    const angle = startAngle + ((endAngle - startAngle) * index) / 18
    const [x, y] = point(angle)
    return { x, y }
  })

  return (
    <svg
      className="tea-fan"
      viewBox="0 0 4096 2160"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d={`M${apexX} ${apexY} L${leftX} ${leftY} A${radius} ${radius} 0 0 1 ${rightX} ${rightY} Z`}
        fill="rgba(246, 218, 161, 0.05)"
        stroke="rgba(246, 218, 161, 0.28)"
        strokeWidth="4"
      />
      <path
        d={`M${leftX} ${leftY} A${radius} ${radius} 0 0 1 ${peakX} ${peakY}`}
        fill="none"
        stroke="rgba(246, 218, 161, 0.18)"
        strokeWidth="2"
      />
      <path
        d={`M${peakX} ${peakY} A${radius} ${radius} 0 0 1 ${rightX} ${rightY}`}
        fill="none"
        stroke="rgba(246, 218, 161, 0.18)"
        strokeWidth="2"
      />
      {ribs.map((rib, index) => (
        <line
          key={index}
          x1={apexX}
          y1={apexY}
          x2={rib.x}
          y2={rib.y}
          stroke="rgba(246, 218, 161, 0.17)"
          strokeWidth={index % 3 === 0 ? 3 : 1.5}
        />
      ))}
      <path
        d={`M${apexX} ${apexY} L${point(startAngle + 10, radius + 125)[0]} ${
          point(startAngle + 10, radius + 125)[1]
        } L${point(endAngle - 10, radius + 125)[0]} ${
          point(endAngle - 10, radius + 125)[1]
        } Z`}
        fill="none"
        stroke="rgba(246, 218, 161, 0.2)"
        strokeWidth="3"
      />
    </svg>
  )
}

function TeaTemplate({ item, event, paused }: TemplateProps) {
  const titleSize = fitFontSize(item.title, 300, 2820, 0.4)
  const category = programCategory(item)
  const number = programNumber(item)
  const couplet = COUPLETS[item.category ?? 'crosstalk']

  return (
    <div className={templateClass('tea', paused)}>
      <div className="tpl-bg tea-bg" />
      <div className="tea-pattern" aria-hidden="true" />
      <div className="tea-glow" aria-hidden="true" />
      <div className="tea-curtain" aria-hidden="true" />
      <TeaFan />
      <div className="tea-lattice tea-lattice--left" aria-hidden="true" />
      <div className="tea-lattice tea-lattice--right" aria-hidden="true" />
      <div className="tea-vignette" aria-hidden="true" />

      <TemplateTopbar
        eventTitle={event.title}
        eventDate={event.date}
        className="tea-topbar"
      />

      <div className="tea-couplet tea-couplet--left" aria-hidden="true">
        {[...couplet[0]].map((character, index) => (
          <span key={index}>{character}</span>
        ))}
      </div>
      <div className="tea-couplet tea-couplet--right" aria-hidden="true">
        {[...couplet[1]].map((character, index) => (
          <span key={index}>{character}</span>
        ))}
      </div>

      <div className="tea-content">
        <div className="tea-seal" aria-hidden="true">
          {category}
        </div>
        <div className="tea-program-index">PROGRAM {number}</div>
        <h1 className="tea-title gold-text" style={titleTextStyle(item, titleSize)}>
          {item.title}
        </h1>
        <div className="tea-ornament" aria-hidden="true">
          <span />
          <i>❖</i>
          <span />
        </div>
        {item.performer.trim() !== '' && (
          <p className="tea-performer" style={performerTextStyle(item, 96)}>
            {item.performer}
          </p>
        )}
      </div>

      <div className="tea-bottomline">
        <span className="tea-bottomline__line" />
        <span>好戏连台 · 笑声满堂</span>
        <span className="tea-bottomline__line" />
      </div>
      <GoldDust seed={101} count={30} />
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 小品 · 欢乐剧场
 * ------------------------------------------------------------------------ */

function JoyCurtains() {
  const bulbs = Array.from({ length: 21 }, (_, index) => {
    const x = 196 + index * 185
    const ratio = (x - 2048) / 2048
    const y = 138 + 258 * (1 - ratio * ratio)
    return { x, y, delay: -(index % 3) * 0.45 }
  })

  return (
    <svg
      className="joy-curtains"
      viewBox="0 0 4096 2160"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="joyCurtain" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#4b0609" />
          <stop offset="0.38" stopColor="#9c0e13" />
          <stop offset="0.62" stopColor="#c61b1e" />
          <stop offset="0.84" stopColor="#790a0f" />
          <stop offset="1" stopColor="#5c070c" />
        </linearGradient>
        <linearGradient id="joySwag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#721016" />
          <stop offset="0.6" stopColor="#a61318" />
          <stop offset="1" stopColor="#6a0a10" />
        </linearGradient>
      </defs>

      <g id="joy-curtain-side">
        <path
          d="M0 0 H1120 C1070 180 930 350 800 520 C700 650 610 790 594 924 C576 1064 658 1318 788 1640 C872 1850 944 2020 1010 2160 H0 Z"
          fill="url(#joyCurtain)"
        />
        <g fill="none" strokeLinecap="round">
          <path
            d="M150 0 C250 520 260 1160 150 2160"
            stroke="rgba(255,156,104,0.26)"
            strokeWidth="34"
          />
          <path
            d="M405 0 C490 510 442 1110 286 2160"
            stroke="rgba(35,0,0,0.34)"
            strokeWidth="46"
          />
          <path
            d="M640 0 C680 460 580 1060 410 1970"
            stroke="rgba(255,167,110,0.2)"
            strokeWidth="32"
          />
          <path
            d="M880 0 C810 420 678 900 554 1320"
            stroke="rgba(35,0,0,0.3)"
            strokeWidth="42"
          />
          <path
            d="M596 928 C678 847 794 855 848 996"
            stroke="#f4c56b"
            strokeWidth="26"
          />
          <path
            d="M600 920 C494 846 399 872 360 972"
            stroke="#f4c56b"
            strokeWidth="10"
            opacity="0.7"
          />
        </g>
        <circle cx="702" cy="892" r="29" fill="#ffd983" />
      </g>
      <use href="#joy-curtain-side" transform="translate(4096 0) scale(-1 1)" />

      <path
        d="M0 0 H4096 V138 C3450 360 2790 400 2048 400 C1300 400 640 360 0 138 Z"
        fill="url(#joySwag)"
      />
      <path
        d="M0 138 C640 360 1300 400 2048 400 C2790 400 3450 360 4096 138"
        fill="none"
        stroke="#f4c56b"
        strokeWidth="8"
      />
      <path
        d="M0 0 H4096 V64 C3400 250 2740 286 2048 286 C1340 286 680 250 0 64 Z"
        fill="rgba(40,0,0,0.22)"
      />
      {[350, 800, 1250, 1700, 2396, 2846, 3296, 3746].map((x, index) => (
        <path
          key={x}
          d={`M${x} 0 C${x + (x < 2048 ? 60 : -60)} 190 ${
            x + (x < 2048 ? 100 : -100)
          } 320 ${x + (x < 2048 ? 50 : -50)} 398`}
          fill="none"
          stroke="rgba(255,170,115,${index % 2 === 0 ? 0.12 : 0.07})"
          strokeWidth="52"
          strokeLinecap="round"
        />
      ))}
      <g className="joy-bulbs">
        {bulbs.map((bulb, index) => (
          <circle
            key={index}
            cx={bulb.x}
            cy={bulb.y}
            r={15}
            fill="#ffe5a1"
            style={{ animationDelay: `${bulb.delay}s` }}
          />
        ))}
      </g>
    </svg>
  )
}

function JoyTemplate({ item, event, paused }: TemplateProps) {
  const titleSize = fitFontSize(item.title, 322, 2900, 0.4)
  const category = programCategory(item)
  const number = programNumber(item)

  return (
    <div className={templateClass('joy', paused)}>
      <div className="tpl-bg joy-bg" />
      <div className="joy-rays" aria-hidden="true" />
      <div className="joy-beams" aria-hidden="true" />
      <div className="joy-haze" aria-hidden="true" />
      <Confetti seed={57} count={72} />
      <JoyCurtains />
      <GoldDust seed={117} count={26} />

      <div className="joy-spark joy-spark--one" aria-hidden="true">
        ✦
      </div>
      <div className="joy-spark joy-spark--two" aria-hidden="true">
        ✧
      </div>
      <div className="joy-spark joy-spark--three" aria-hidden="true">
        ✦
      </div>

      <TemplateTopbar
        eventTitle={event.title}
        eventDate={event.date}
        className="joy-topbar"
      />

      <div className="joy-number-big" aria-hidden="true">
        {number}
      </div>

      <div className="joy-content">
        <div className="joy-kicker">
          <span className="joy-kicker__line" />
          好戏开场
          <span className="joy-kicker__line" />
        </div>
        <div className="joy-pill-row">
          <span className="joy-category-pill">{category}</span>
          <span className="joy-program-index">PROGRAM {number}</span>
        </div>
        <h1 className="joy-title" style={titleTextStyle(item, titleSize)}>
          {item.title}
        </h1>
        <div className="joy-ornament" aria-hidden="true">
          <span />
          <b>★</b>
          <span />
        </div>
        {item.performer.trim() !== '' && (
          <p className="joy-performer" style={performerTextStyle(item, 100)}>
            {item.performer}
          </p>
        )}
      </div>

      <div className="joy-footer">
        <span>欢</span>
        <span>乐</span>
        <span>今</span>
        <span>宵</span>
      </div>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 剪纸迎春
 * ------------------------------------------------------------------------ */

type Petal = {
  left: number
  top: number
  size: number
  rotate: number
  delay: number
  duration: number
  opacity: number
}

const PAPER_PETALS: Petal[] = (() => {
  const random = mulberry32(211)
  return Array.from({ length: 18 }, () => ({
    left: random() * 4096,
    top: random() * 1900,
    size: 20 + random() * 42,
    rotate: random() * 360,
    delay: -random() * 20,
    duration: 18 + random() * 17,
    opacity: 0.35 + random() * 0.45,
  }))
})()

const PAPER_CUTOUTS = Array.from({ length: 24 }, (_, index) => index * 15)
const PAPER_DOTS = Array.from({ length: 48 }, (_, index) => index * 7.5)
const PAPER_PETAL_RING = Array.from({ length: 48 }, (_, index) => index * 7.5)

function PaperMedallion() {
  const centerX = 2048
  const centerY = 1130
  return (
    <div className="paper-medallion-wrap" aria-hidden="true">
      <svg
        className="paper-medallion"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
      >
        <g transform={`translate(${centerX} ${centerY})`}>
          {PAPER_PETAL_RING.map((angle) => {
            const radians = (angle * Math.PI) / 180
            return (
              <circle
                key={`outer-petal-${angle}`}
                cx={Math.cos(radians) * 888}
                cy={Math.sin(radians) * 888}
                r={64}
                fill="#aa1c21"
              />
            )
          })}
          <circle r={888} fill="#aa1c21" />
          <circle
            r={861}
            fill="none"
            stroke="#f7edd9"
            strokeWidth="6"
            opacity="0.92"
          />
          {PAPER_DOTS.map((angle) => {
            const radians = (angle * Math.PI) / 180
            return (
              <circle
                key={`dot-${angle}`}
                cx={Math.cos(radians) * 826}
                cy={Math.sin(radians) * 826}
                r={13}
                fill="#f7edd9"
                opacity="0.94"
              />
            )
          })}
          {PAPER_CUTOUTS.map((angle) => (
            <g
              key={`cutout-${angle}`}
              transform={`rotate(${angle}) translate(0 -792)`}
            >
              <path
                d="M0 -42 C27 -24 26 14 0 42 C-26 14 -27 -24 0 -42 Z"
                fill="#f7edd9"
                opacity="0.95"
              />
              <circle r={11} cy={9} fill="#aa1c21" />
              <path
                d="M0 -30 C11 -19 11 -7 0 4 C-11 -7 -11 -19 0 -30 Z"
                fill="#aa1c21"
              />
            </g>
          ))}
          <circle
            r={734}
            fill="none"
            stroke="#f7edd9"
            strokeWidth="5"
            strokeDasharray="7 25"
            opacity="0.95"
          />
          <circle r={704} fill="#aa1c21" />
          <circle r={690} fill="#f6ead6" />
          <circle
            r={679}
            fill="none"
            stroke="#aa1c21"
            strokeWidth="3"
            opacity="0.45"
          />
        </g>
      </svg>
    </div>
  )
}

function PaperCorner({ className }: { className: string }) {
  return (
    <svg
      className={`paper-corner ${className}`}
      viewBox="0 0 260 260"
      aria-hidden="true"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <ellipse
          key={index}
          cx="130"
          cy="70"
          rx="22"
          ry="58"
          fill="#a91b20"
          transform={`rotate(${index * 45} 130 130)`}
        />
      ))}
      <circle cx="130" cy="130" r="42" fill="#f6ead6" />
      <circle
        cx="130"
        cy="130"
        r="27"
        fill="none"
        stroke="#a91b20"
        strokeWidth="7"
      />
      <circle cx="130" cy="130" r="12" fill="#a91b20" />
    </svg>
  )
}

function PaperTemplate({ item, event, paused }: TemplateProps) {
  const titleSize = fitFontSize(item.title, 260, 1200, 0.38)
  const category = programCategory(item)
  const number = programNumber(item)

  return (
    <div className={templateClass('paper', paused)}>
      <div className="tpl-bg paper-bg" />
      <div className="paper-texture" aria-hidden="true" />
      <div className="paper-frame" aria-hidden="true" />
      <PaperCorner className="paper-corner--tl" />
      <PaperCorner className="paper-corner--tr" />
      <PaperCorner className="paper-corner--bl" />
      <PaperCorner className="paper-corner--br" />

      <div className="paper-petals" aria-hidden="true">
        {PAPER_PETALS.map((petal, index) => (
          <i
            key={index}
            className="paper-petal"
            style={{
              left: petal.left,
              top: petal.top,
              width: petal.size,
              height: petal.size * 1.9,
              opacity: petal.opacity,
              transform: `rotate(${petal.rotate}deg)`,
              animationDelay: `${petal.delay}s`,
              animationDuration: `${petal.duration}s`,
            }}
          />
        ))}
      </div>

      <PaperMedallion />

      <TemplateTopbar
        eventTitle={event.title}
        eventDate={event.date}
        className="paper-topbar"
      />

      <div className="paper-content">
        <div className="paper-eyebrow">
          <span className="paper-seal">{category}</span>
          <span>节目 {number}</span>
          <i>·</i>
          <span>{event.title}</span>
        </div>
        <h1 className="paper-title" style={titleTextStyle(item, titleSize)}>
          {item.title}
        </h1>
        <div className="paper-divider" aria-hidden="true">
          <span />
          <b>✦</b>
          <span />
        </div>
        {item.performer.trim() !== '' && (
          <p className="paper-performer" style={performerTextStyle(item, 84)}>
            {item.performer}
          </p>
        )}
      </div>

      <div className="paper-footer">
        <span>剪纸 · 迎春</span>
        <span>新年快乐</span>
      </div>
      <GrainOverlay />
    </div>
  )
}

const TEMPLATE_COMPONENTS: Record<
  ProgramTheme,
  (props: TemplateProps) => JSX.Element
> = {
  star: StarTemplate,
  lantern: LanternTemplate,
  tea: TeaTemplate,
  joy: JoyTemplate,
  paper: PaperTemplate,
  daylily: DaylilyTemplate,
  flag: FlagCeremonyTemplate,
  monitor: (props) => <SpeechTemplate {...props} variant="monitor" />,
  teacher: (props) => <SpeechTemplate {...props} variant="teacher" />,
  ferrari: FerrariTemplate,
  oldboy: OldboyTemplate,
  fear: FearTemplate,
  matsuri: MatsuriTemplate,
  neverleft: NeverleftTemplate,
  redbean: RedbeanTemplate,
  town: TownTemplate,
  cosmos: CosmosTemplate,
  neonlove: NeonloveTemplate,
  time: TimeTemplate,
}

export function TemplateScene(props: TemplateProps) {
  const theme = props.item.theme
  if (theme === 'main') {
    return <MainTemplate event={props.event} paused={props.paused} />
  }
  const Template = TEMPLATE_COMPONENTS[theme]
  if (!Template) {
    return (
      <div className={templateClass('paper', props.paused)}>
        <div className="tpl-bg paper-bg" />
        <div className="paper-content">
          <h1 className="paper-title">{props.item.title}</h1>
        </div>
      </div>
    )
  }
  return <Template {...props} />
}

export function getThemePreviewStyle(theme: ProgramTheme): string {
  return (
    PROGRAM_THEMES.find((entry) => entry.id === theme)?.swatch ??
    'linear-gradient(135deg, #1a1310, #4c3422)'
  )
}
