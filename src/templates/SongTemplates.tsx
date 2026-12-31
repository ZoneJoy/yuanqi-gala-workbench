import type { CueItem, EventInfo } from '../types'
import { CATEGORY_META } from '../data'
import { fitFontSize, mulberry32, pad2 } from '../utils'
import { GoldDust, GrainOverlay, StarField, TemplateTopbar } from './decor'
import { performerTextStyle, titleTextStyle } from '../titleStyle'

/**
 * Ten song-specific scenes made for the demo programme. They share a fixed
 * 4096×2160 layout with the generic templates, so preview / HDMI audience /
 * the single-screen overlay all use exactly the same artwork.
 */

export interface StorySceneProps {
  item: CueItem
  event: EventInfo
  paused?: boolean
}

type StoryVariant =
  | 'oldboy'
  | 'fear'
  | 'matsuri'
  | 'neverleft'
  | 'redbean'
  | 'town'
  | 'cosmos'
  | 'neonlove'
  | 'time'

function storyClass(variant: StoryVariant, paused?: boolean): string {
  return `tpl story-tpl tpl-${variant}${paused ? ' is-paused' : ''}`
}

function StoryCopy({
  variant,
  item,
  tagline,
  baseSize = 352,
}: {
  variant: StoryVariant
  item: CueItem
  tagline: string
  baseSize?: number
}) {
  const category = item.category ? CATEGORY_META[item.category].label : '节目'
  const titleSize = fitFontSize(item.title, baseSize, 3050, 0.42)
  return (
    <div className={`story-copy story-copy--${variant}`}>
      <div className="story-kicker">
        <span className="story-chip">{category}</span>
        <span className="story-kicker__tag">{tagline}</span>
        <span className="story-index">PROGRAM {pad2(item.number)}</span>
      </div>
      <h1
        className={`story-title story-title--${variant}`}
        style={titleTextStyle(item, titleSize)}
      >
        {item.title}
      </h1>
      <div className="story-rule" aria-hidden="true">
        <span />
        <b>✦</b>
        <span />
      </div>
      {item.performer.trim() !== '' && (
        <p className="story-performer" style={performerTextStyle(item, 96)}>
          {item.performer}
        </p>
      )}
    </div>
  )
}

function StoryFooter({
  variant,
  children,
}: {
  variant: StoryVariant
  children: string
}) {
  return (
    <div className={`story-footer story-footer--${variant}`}>{children}</div>
  )
}

function StoryTopbar({
  variant,
  item,
  event,
}: {
  variant: StoryVariant
  item: CueItem
  event: EventInfo
}) {
  return (
    <TemplateTopbar
      eventTitle={event.title}
      eventDate={event.date}
      className={`story-topbar story-topbar--${variant}`}
    />
  )
}

/* --------------------------------------------------------------------------
 * 02 · 老男孩 — 蝉鸣教室
 * ------------------------------------------------------------------------ */

export function OldboyTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('oldboy', paused)}>
      <div className="tpl-bg oldboy-bg" />
      <div className="oldboy-window-light" aria-hidden="true" />
      <div className="oldboy-chalkboard" aria-hidden="true" />
      <div className="oldboy-halo" aria-hidden="true" />
      <svg
        className="oldboy-doodles"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g className="oldboy-plane">
          <path d="M120 510 L1010 270 L610 640 L370 510 Z" />
          <path d="M1010 270 L370 510 L450 770 L610 640" />
          <path d="M120 510 L610 640" />
        </g>
        <path
          className="oldboy-flight"
          d="M90 800 C340 500 540 700 760 600 C1010 485 1110 330 1370 365"
        />
        <g className="oldboy-cassette" transform="translate(3180 350) rotate(7)">
          <rect x="0" y="0" width="555" height="354" rx="42" />
          <rect x="96" y="44" width="363" height="82" rx="16" />
          <rect x="148" y="60" width="259" height="50" rx="9" />
          <circle cx="167" cy="232" r="76" />
          <circle cx="393" cy="232" r="76" />
          <circle cx="167" cy="232" r="25" />
          <circle cx="393" cy="232" r="25" />
          <path d="M167 274 L393 274 M75 354 L20 458 M480 354 L535 458" />
        </g>
        <g className="oldboy-star-doodles">
          <path d="M2450 360 l18 42 45 4 -34 30 10 44 -39 -24 -39 24 10 -44 -34 -30 45 -4 Z" />
          <path d="M2780 560 l13 30 32 3 -24 21 7 32 -28 -18 -28 18 7 -32 -24 -21 32 -3 Z" />
        </g>
      </svg>
      <GoldDust seed={302} count={25} />
      <StoryTopbar variant="oldboy" item={item} event={event} />
      <StoryCopy variant="oldboy" item={item} tagline="旧时光 · 蝉鸣与夏天" />
      <StoryFooter variant="oldboy">那些年 · 我们追过的青春</StoryFooter>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 03 · 我害怕 — 暗夜回响
 * ------------------------------------------------------------------------ */

export function FearTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('fear', paused)}>
      <div className="tpl-bg fear-bg" />
      <StarField seed={331} count={34} />
      <div className="fear-beam" aria-hidden="true" />
      <div className="fear-fog fear-fog--a" aria-hidden="true" />
      <div className="fear-fog fear-fog--b" aria-hidden="true" />
      <div className="fear-fog fear-fog--c" aria-hidden="true" />
      <div className="fear-rain" aria-hidden="true" />
      <div className="fear-echo-ring fear-echo-ring--a" aria-hidden="true" />
      <div className="fear-echo-ring fear-echo-ring--b" aria-hidden="true" />
      <div className="fear-echo-ring fear-echo-ring--c" aria-hidden="true" />
      <span className="fear-shard fear-shard--a" aria-hidden="true" />
      <span className="fear-shard fear-shard--b" aria-hidden="true" />
      <span className="fear-shard fear-shard--c" aria-hidden="true" />
      <span className="fear-shard fear-shard--d" aria-hidden="true" />
      <span className="fear-shard fear-shard--e" aria-hidden="true" />
      <span className="fear-shard fear-shard--f" aria-hidden="true" />
      <span className="fear-shard fear-shard--g" aria-hidden="true" />
      <div className="fear-floor" aria-hidden="true" />
      <StoryTopbar variant="fear" item={item} event={event} />
      <StoryCopy variant="fear" item={item} tagline="暗夜回声 · 微光不灭" />
      <StoryFooter variant="fear">穿过黑夜 · 成为自己的光</StoryFooter>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 08 · 神のまにまに — 祭典夜
 * ------------------------------------------------------------------------ */

const MATSURI_PETALS = (() => {
  const random = mulberry32(801)
  return Array.from({ length: 22 }, () => ({
    left: random() * 4096,
    top: random() * 1880,
    width: 15 + random() * 21,
    rotate: random() * 360,
    opacity: 0.28 + random() * 0.42,
    duration: 18 + random() * 17,
    delay: -random() * 28,
  }))
})()

const MATSURI_LANTERNS = [
  { left: 440, top: 1150, scale: 0.92, delay: -1.2 },
  { left: 748, top: 758, scale: 0.58, delay: -2.8 },
  { left: 3320, top: 760, scale: 0.62, delay: -0.6 },
  { left: 3620, top: 1170, scale: 0.98, delay: -3.4 },
  { left: 300, top: 630, scale: 0.42, delay: -2.1 },
  { left: 3790, top: 580, scale: 0.46, delay: -1.5 },
]

export function MatsuriTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('matsuri', paused)}>
      <div className="tpl-bg matsuri-bg" />
      <StarField seed={829} count={88} />
      <div className="matsuri-sun" aria-hidden="true" />
      <div className="matsuri-horizon-glow" aria-hidden="true" />
      <svg
        className="matsuri-torii"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="matsuriToriiRed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d44a2e" />
            <stop offset="0.52" stopColor="#8f1723" />
            <stop offset="1" stopColor="#3a0718" />
          </linearGradient>
          <linearGradient id="matsuriToriiRim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffd58c" stopOpacity="0.1" />
            <stop offset="0.5" stopColor="#ffd58c" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffd58c" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <g className="matsuri-torii__gate">
          <rect x="1628" y="738" width="104" height="1090" rx="20" fill="url(#matsuriToriiRed)" />
          <rect x="2352" y="738" width="104" height="1090" rx="20" fill="url(#matsuriToriiRed)" />
          <rect x="1480" y="1490" width="1116" height="92" rx="18" fill="url(#matsuriToriiRed)" />
          <rect x="1494" y="664" width="1096" height="118" rx="28" fill="url(#matsuriToriiRed)" />
          <path d="M1370 672 Q2048 494 2726 672 L2706 738 Q2048 578 1390 738 Z" fill="#7c1120" />
          <path d="M1370 672 Q2048 494 2726 672" fill="none" stroke="url(#matsuriToriiRim)" strokeWidth="13" />
          <rect x="1978" y="716" width="132" height="202" rx="12" fill="#6e0d1c" stroke="rgba(255,210,141,.4)" strokeWidth="4" />
          <path d="M2058 760 v118 M2038 798 h40" stroke="rgba(255,220,165,.55)" strokeWidth="5" />
        </g>
        <path
          className="matsuri-torii__mist"
          d="M0 1750 C760 1590 1320 1740 2048 1680 C2860 1610 3450 1560 4096 1710 L4096 2160 L0 2160 Z"
        />
      </svg>
      <div className="matsuri-waves" aria-hidden="true">
        <i />
      </div>
      <div className="matsuri-lanterns" aria-hidden="true">
        {MATSURI_LANTERNS.map((lantern, index) => (
          <div
            key={index}
            className="matsuri-lantern"
            style={{
              left: lantern.left,
              top: lantern.top,
              transform: `translate(-50%, -50%) scale(${lantern.scale})`,
              animationDelay: `${lantern.delay}s`,
            }}
          >
            <span className="matsuri-lantern__cap" />
            <span className="matsuri-lantern__body">
              <i />
            </span>
            <span className="matsuri-lantern__tassel" />
          </div>
        ))}
      </div>
      <div className="matsuri-petals" aria-hidden="true">
        {MATSURI_PETALS.map((petal, index) => (
          <i
            key={index}
            style={{
              left: petal.left,
              top: petal.top,
              width: petal.width,
              height: petal.width * 0.68,
              opacity: petal.opacity,
              rotate: `${petal.rotate}deg`,
              animationDuration: `${petal.duration}s`,
              animationDelay: `${petal.delay}s`,
            }}
          />
        ))}
      </div>
      <StoryTopbar variant="matsuri" item={item} event={event} />
      <StoryCopy variant="matsuri" item={item} tagline="祭典之夜 · 神乐同游" />
      <StoryFooter variant="matsuri">奉神之乐 · 共赴祭典</StoryFooter>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 11 · 你从未离去 — 破晓微光
 * ------------------------------------------------------------------------ */

const NEVERLEFT_CRANES = [
  { left: 330, top: 570, width: 150, rotate: -12, delay: -1.4 },
  { left: 760, top: 420, width: 92, rotate: 10, delay: -3.2 },
  { left: 1090, top: 640, width: 72, rotate: -5, delay: -2.2 },
  { left: 3080, top: 640, width: 82, rotate: 8, delay: -4.6 },
  { left: 3330, top: 450, width: 132, rotate: 14, delay: -0.8 },
  { left: 3610, top: 680, width: 86, rotate: -10, delay: -2.9 },
  { left: 620, top: 840, width: 62, rotate: 4, delay: -5.1 },
]

function PaperCrane() {
  return (
    <svg viewBox="0 0 140 100" aria-hidden="true">
      <path d="M70 20 L132 8 L100 53 L70 92 L42 53 L8 8 Z" />
      <path d="M70 20 L70 92 M8 8 L70 50 L132 8" />
      <path d="M42 53 L70 50 L100 53" />
      <circle cx="129" cy="6" r="3.5" />
    </svg>
  )
}

export function NeverleftTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('neverleft', paused)}>
      <div className="tpl-bg neverleft-bg" />
      <div className="neverleft-sun" aria-hidden="true" />
      <div className="neverleft-glow" aria-hidden="true" />
      <div className="neverleft-cloud neverleft-cloud--a" aria-hidden="true" />
      <div className="neverleft-cloud neverleft-cloud--b" aria-hidden="true" />
      <div className="neverleft-cloud neverleft-cloud--c" aria-hidden="true" />
      <svg
        className="neverleft-hills"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          className="neverleft-hills__back"
          d="M0 2160 V1840 C520 1700 980 1710 1490 1800 C2130 1900 2620 1660 3180 1700 C3560 1730 3860 1780 4096 1710 V2160 Z"
        />
        <path
          className="neverleft-hills__front"
          d="M0 2160 V1960 C630 1860 1100 1960 1700 1930 C2490 1890 3100 1930 4096 1860 V2160 Z"
        />
      </svg>
      <div className="neverleft-cranes" aria-hidden="true">
        {NEVERLEFT_CRANES.map((crane, index) => (
          <span
            key={index}
            className="neverleft-crane"
            style={{
              left: crane.left,
              top: crane.top,
              width: crane.width,
              transform: `rotate(${crane.rotate}deg)`,
              animationDelay: `${crane.delay}s`,
            }}
          >
            <PaperCrane />
          </span>
        ))}
      </div>
      <GoldDust seed={1107} count={34} className="neverleft-motes" />
      <StoryTopbar variant="neverleft" item={item} event={event} />
      <StoryCopy variant="neverleft" item={item} tagline="晨光所至 · 你从未走远" />
      <StoryFooter variant="neverleft">光会记得每一次相遇</StoryFooter>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 14 · 红豆 — 南国相思
 * ------------------------------------------------------------------------ */

const REDBEAN_BEANS = [
  [186, 1128, 24],
  [235, 1072, 20],
  [250, 1178, 22],
  [303, 1010, 18],
  [346, 950, 21],
  [376, 1018, 17],
  [420, 870, 19],
  [446, 806, 24],
  [521, 760, 20],
  [538, 684, 18],
  [588, 608, 22],
  [624, 530, 19],
  [679, 444, 23],
  [731, 340, 19],
  [741, 262, 21],
  [168, 900, 19],
  [110, 803, 16],
  [77, 684, 18],
  [194, 741, 17],
  [590, 625, 15],
  [782, 416, 16],
]

const REDBEAN_LEAVES = [
  'M 164 1000 q -68 -62 -117 -52 q 50 70 117 52 Z',
  'M 344 866 q -48 -65 -105 -76 q 22 78 105 76 Z',
  'M 476 740 q 62 -57 98 -112 q -98 21 -98 112 Z',
  'M 600 574 q -55 -66 -108 -76 q 20 77 108 76 Z',
  'M 710 314 q 65 -60 91 -119 q -100 36 -91 119 Z',
  'M 245 1110 q 81 -20 114 -67 q -85 -17 -114 67 Z',
  'M 127 773 q -66 -12 -103 -59 q 76 -17 103 59 Z',
]

export function RedbeanTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('redbean', paused)}>
      <div className="tpl-bg redbean-bg" />
      <div className="redbean-fibers" aria-hidden="true" />
      <div className="redbean-enso" aria-hidden="true" />
      <div className="redbean-moon" aria-hidden="true" />
      <div className="redbean-wash redbean-wash--a" aria-hidden="true" />
      <div className="redbean-wash redbean-wash--b" aria-hidden="true" />
      <svg
        className="redbean-branch"
        viewBox="0 0 1000 1500"
        preserveAspectRatio="xMinYMax meet"
        aria-hidden="true"
      >
        <g className="redbean-branch__limbs">
          <path d="M-100 1490 C190 1250 385 1000 470 690 C514 528 582 330 730 92" />
          <path d="M420 936 C286 858 182 719 126 538" />
          <path d="M478 706 C602 620 700 502 774 350" />
          <path d="M331 1040 C234 1012 151 956 66 850" />
          <path d="M585 478 C690 436 780 366 862 222" />
        </g>
        <g className="redbean-branch__leaves">
          {REDBEAN_LEAVES.map((leaf, index) => (
            <path key={index} d={leaf} />
          ))}
        </g>
        <g className="redbean-branch__beans">
          {REDBEAN_BEANS.map(([x, y, r], index) => (
            <g key={index} transform={`translate(${x} ${y})`}>
              <circle r={r} />
              <ellipse cx={-r * 0.28} cy={-r * 0.3} rx={r * 0.3} ry={r * 0.18} />
            </g>
          ))}
        </g>
      </svg>
      <span className="redbean-seal" aria-hidden="true">
        相思
      </span>
      <StoryTopbar variant="redbean" item={item} event={event} />
      <StoryCopy
        variant="redbean"
        item={item}
        tagline="南国烟雨 · 一粒相思"
        baseSize={386}
      />
      <StoryFooter variant="redbean">愿君多采撷 · 此物最相思</StoryFooter>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 15 · 小镇姑娘 — 小镇晚风
 * ------------------------------------------------------------------------ */

const TOWN_HOUSES = [
  { x: -90, width: 380, height: 305, roof: 122 },
  { x: 250, width: 300, height: 230, roof: 105 },
  { x: 520, width: 340, height: 405, roof: 146 },
  { x: 840, width: 290, height: 265, roof: 112 },
  { x: 1100, width: 370, height: 210, roof: 94 },
  { x: 2780, width: 330, height: 248, roof: 112 },
  { x: 3070, width: 355, height: 385, roof: 145 },
  { x: 3400, width: 300, height: 255, roof: 104 },
  { x: 3680, width: 380, height: 315, roof: 128 },
  { x: 4000, width: 250, height: 250, roof: 96 },
]

function TownSkyline() {
  const random = mulberry32(1515)
  return (
    <svg
      className="town-skyline"
      viewBox="0 0 4096 2160"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="townHouseWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a2d42" />
          <stop offset="1" stopColor="#1e1429" />
        </linearGradient>
        <linearGradient id="townHouseRoof" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#63364b" />
          <stop offset="0.55" stopColor="#3d223d" />
          <stop offset="1" stopColor="#21162e" />
        </linearGradient>
        <linearGradient id="townWindow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff2b6" />
          <stop offset="1" stopColor="#ffb761" />
        </linearGradient>
      </defs>
      <path
        className="town-hills"
        d="M0 2160 V1730 C470 1600 1040 1710 1600 1660 C2300 1590 2900 1620 3450 1580 C3750 1550 3970 1520 4096 1550 V2160 Z"
      />
      <g className="town-houses">
        {TOWN_HOUSES.map((house, index) => {
          const bodyTop = 2160 - house.height
          const peak = bodyTop - house.roof
          const cols = Math.max(1, Math.floor((house.width - 50) / 105))
          const rows = Math.max(1, Math.floor((house.height - 82) / 112))
          const windows = Array.from({ length: rows * cols }, (_, windowIndex) => {
            if (random() < 0.28) return null
            const row = Math.floor(windowIndex / cols)
            const col = windowIndex % cols
            return { row, col, opacity: 0.55 + random() * 0.4 }
          })
          return (
            <g key={index}>
              <rect
                x={house.x + 12}
                y={bodyTop}
                width={house.width - 24}
                height={house.height + 10}
                fill="url(#townHouseWall)"
              />
              <path
                d={`M${house.x - 20} ${bodyTop + 5} L${
                  house.x + house.width / 2
                } ${peak} L${house.x + house.width + 20} ${bodyTop + 5} Z`}
                fill="url(#townHouseRoof)"
              />
              <path
                d={`M${house.x - 20} ${bodyTop + 5} L${
                  house.x + house.width / 2
                } ${peak}`}
                fill="none"
                stroke="rgba(255,175,124,.26)"
                strokeWidth="6"
              />
              <path
                d={`M${house.x + house.width / 2} ${peak} v-42`}
                stroke="#26172e"
                strokeWidth="6"
              />
            </g>
          )
        })}
      </g>
      <g className="town-windows">
        {TOWN_HOUSES.map((house, index) => {
          const bodyTop = 2160 - house.height
          const cols = Math.max(1, Math.floor((house.width - 50) / 105))
          const rows = Math.max(1, Math.floor((house.height - 82) / 112))
          return Array.from({ length: rows * cols }, (_, windowIndex) => {
            const row = Math.floor(windowIndex / cols)
            const col = windowIndex % cols
            const opacity = 0.35 + ((index * 17 + windowIndex * 31) % 60) / 100
            return (
              <rect
                key={`${index}-${windowIndex}`}
                x={house.x + 47 + col * ((house.width - 94) / cols)}
                y={bodyTop + 56 + row * 112}
                width={Math.min(48, (house.width - 94) / cols - 24)}
                height={58}
                rx="4"
                fill="url(#townWindow)"
                opacity={opacity}
              />
            )
          })
        })}
      </g>
      <path
        className="town-foreground"
        d="M0 2160 V2070 C500 1990 850 2050 1300 2085 C1960 2130 2440 2040 3100 2060 C3500 2075 3800 2000 4096 2050 V2160 Z"
      />
    </svg>
  )
}

function TownWires() {
  return (
    <svg
      className="town-wires"
      viewBox="0 0 4096 2160"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g className="town-wires__lines">
        <path d="M0 460 C520 520 920 500 1370 472 M2540 474 C3020 498 3620 480 4096 450" />
        <path d="M0 545 C560 640 990 604 1380 548 M2520 552 C3100 612 3680 598 4096 530" />
        <path d="M0 372 C560 396 1010 384 1400 362 M2510 364 C3050 388 3660 370 4096 342" />
      </g>
      <g className="town-wires__poles">
        <path d="M1366 310 V1880 M1350 360 H1438 M1343 430 H1430 M2528 310 V1880 M2502 360 H2590 M2510 430 H2598" />
        <path d="M1350 360 H1438 M2528 360 H2616" />
      </g>
      {[1510, 1680, 1840, 2130, 2310].map((x, index) => (
        <path
          key={x}
          className="town-wires__bird"
          d={`M${x} ${392 + (index % 2) * 22} q 13 -15 30 0 q 17 -15 30 0`}
        />
      ))}
    </svg>
  )
}

export function TownTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('town', paused)}>
      <div className="tpl-bg town-bg" />
      <div className="town-glow" aria-hidden="true" />
      <div className="town-sun" aria-hidden="true" />
      <div className="town-cloud town-cloud--a" aria-hidden="true" />
      <div className="town-cloud town-cloud--b" aria-hidden="true" />
      <div className="town-cloud town-cloud--c" aria-hidden="true" />
      <div className="town-haze" aria-hidden="true" />
      <TownSkyline />
      <TownWires />
      <StoryTopbar variant="town" item={item} event={event} />
      <StoryCopy variant="town" item={item} tagline="晚风慢递 · 小镇旧梦" />
      <StoryFooter variant="town">晚风拂过 · 小镇故事未完</StoryFooter>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 16 · 天外来物 — 星际来客
 * ------------------------------------------------------------------------ */

export function CosmosTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('cosmos', paused)}>
      <div className="tpl-bg cosmos-bg" />
      <StarField seed={1616} count={196} />
      <div className="cosmos-nebula cosmos-nebula--a" aria-hidden="true" />
      <div className="cosmos-nebula cosmos-nebula--b" aria-hidden="true" />
      <div className="cosmos-nebula cosmos-nebula--c" aria-hidden="true" />
      <div className="cosmos-orbit cosmos-orbit--a" aria-hidden="true" />
      <div className="cosmos-orbit cosmos-orbit--b" aria-hidden="true" />
      <div className="cosmos-planet" aria-hidden="true">
        <span className="cosmos-planet__band" />
        <span className="cosmos-planet__ring" />
      </div>
      <div className="cosmos-beam" aria-hidden="true" />
      <div className="cosmos-saucer" aria-hidden="true">
        <span className="cosmos-saucer__dome" />
        <span className="cosmos-saucer__lights" />
      </div>
      <div className="cosmos-meteors" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <StoryTopbar variant="cosmos" item={item} event={event} />
      <StoryCopy variant="cosmos" item={item} tagline="星空来客 · 引力为约" />
      <StoryFooter variant="cosmos">来自星海 · 降临于此</StoryFooter>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 19 · 爱爱爱 / 苏丽珍 — 霓虹情书
 * ------------------------------------------------------------------------ */

const NEON_BOKEH = [
  { x: 240, y: 770, s: 180, color: 'pink', delay: -0.4 },
  { x: 560, y: 520, s: 95, color: 'cyan', delay: -2.1 },
  { x: 920, y: 1480, s: 220, color: 'pink', delay: -1.3 },
  { x: 1240, y: 330, s: 70, color: 'cyan', delay: -3.8 },
  { x: 2860, y: 350, s: 95, color: 'pink', delay: -1.6 },
  { x: 3140, y: 1420, s: 180, color: 'cyan', delay: -2.8 },
  { x: 3540, y: 700, s: 135, color: 'pink', delay: -0.8 },
  { x: 3800, y: 1230, s: 76, color: 'cyan', delay: -3.1 },
  { x: 1540, y: 1620, s: 64, color: 'pink', delay: -0.3 },
  { x: 2650, y: 1720, s: 74, color: 'cyan', delay: -2.4 },
]

export function NeonloveTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('neonlove', paused)}>
      <div className="tpl-bg neonlove-bg" />
      <div className="neonlove-skyline" aria-hidden="true" />
      <div className="neonlove-floor" aria-hidden="true" />
      <div className="neonlove-bokeh" aria-hidden="true">
        {NEON_BOKEH.map((bokeh, index) => (
          <i
            key={index}
            className={`neonlove-bokeh__dot neonlove-bokeh__dot--${bokeh.color}`}
            style={{
              left: bokeh.x,
              top: bokeh.y,
              width: bokeh.s,
              height: bokeh.s,
              animationDelay: `${bokeh.delay}s`,
            }}
          />
        ))}
      </div>
      <svg
        className="neonlove-heart"
        viewBox="0 0 1000 850"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="neonHeart" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff4cae" />
            <stop offset="0.5" stopColor="#ff9cdf" />
            <stop offset="1" stopColor="#4fe7ff" />
          </linearGradient>
        </defs>
        <path
          d="M500 800 C240 600 65 450 65 250 C65 95 185 35 300 35 C400 35 470 95 500 165 C530 95 600 35 700 35 C815 35 935 95 935 250 C935 450 760 600 500 800 Z"
          fill="none"
          stroke="url(#neonHeart)"
          strokeWidth="14"
          strokeLinejoin="round"
        />
        <path
          d="M500 800 C240 600 65 450 65 250 C65 95 185 35 300 35 C400 35 470 95 500 165 C530 95 600 35 700 35 C815 35 935 95 935 250 C935 450 760 600 500 800 Z"
          fill="rgba(255,101,191,.035)"
          stroke="rgba(255,160,225,.28)"
          strokeWidth="4"
          strokeDasharray="3 22"
        />
      </svg>
      <span className="neonlove-sign neonlove-sign--love" aria-hidden="true">
        爱
      </span>
      <span className="neonlove-sign neonlove-sign--heart" aria-hidden="true">
        心
      </span>
      <div className="neonlove-rain" aria-hidden="true" />
      <div className="neonlove-reflection" aria-hidden="true" />
      <StoryTopbar variant="neonlove" item={item} event={event} />
      <StoryCopy variant="neonlove" item={item} tagline="霓虹不灭 · 爱意回响" />
      <StoryFooter variant="neonlove">永不过期的情书</StoryFooter>
      <GrainOverlay />
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 20 · Time machine — 时光星轨
 * ------------------------------------------------------------------------ */

const TIME_TICKS = Array.from({ length: 72 }, (_, index) => {
  const angle = (index / 72) * Math.PI * 2
  const major = index % 6 === 0
  const inner = major ? 690 : 722
  const outer = 782
  return {
    x1: 2048 + Math.cos(angle) * inner,
    y1: 1080 + Math.sin(angle) * inner,
    x2: 2048 + Math.cos(angle) * outer,
    y2: 1080 + Math.sin(angle) * outer,
    major,
  }
})

export function TimeTemplate({ item, event, paused }: StorySceneProps) {
  return (
    <div className={storyClass('time', paused)}>
      <div className="tpl-bg time-bg" />
      <div className="time-milkyway" aria-hidden="true" />
      <div className="time-nebula time-nebula--a" aria-hidden="true" />
      <div className="time-nebula time-nebula--b" aria-hidden="true" />
      <StarField seed={2020} count={238} />
      <svg
        className="time-clock"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="timeCore" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#b9dcff" stopOpacity="0.18" />
            <stop offset="0.55" stopColor="#6f6bff" stopOpacity="0.06" />
            <stop offset="1" stopColor="#090b2b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="2048" cy="1080" r="800" fill="url(#timeCore)" />
        <g className="time-ring time-ring--outer">
          <circle cx="2048" cy="1080" r="812" fill="none" stroke="rgba(245,211,141,.42)" strokeWidth="5" strokeDasharray="3 21" />
          <circle cx="2048" cy="1080" r="790" fill="none" stroke="rgba(126,211,255,.28)" strokeWidth="3" />
          {TIME_TICKS.map((tick, index) => (
            <line
              key={index}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={tick.major ? 'rgba(255,223,159,.7)' : 'rgba(153,211,255,.38)'}
              strokeWidth={tick.major ? 7 : 3}
              strokeLinecap="round"
            />
          ))}
        </g>
        <g className="time-ring time-ring--middle">
          <circle cx="2048" cy="1080" r="640" fill="none" stroke="rgba(145,205,255,.37)" strokeWidth="4" strokeDasharray="58 30 12 30" />
          <circle cx="2048" cy="1080" r="608" fill="none" stroke="rgba(244,201,123,.26)" strokeWidth="2" />
        </g>
        <g className="time-ring time-ring--inner">
          <circle cx="2048" cy="1080" r="503" fill="none" stroke="rgba(244,201,123,.24)" strokeWidth="3" strokeDasharray="1 19" strokeLinecap="round" />
        </g>
        <g className="time-axis">
          <path d="M2048 1080 L1690 600 M2048 1080 L2650 470" />
          <circle cx="1690" cy="600" r="18" />
          <circle cx="2650" cy="470" r="13" />
          <circle cx="2048" cy="1080" r="10" />
        </g>
      </svg>
      <div className="time-comets" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <GoldDust seed={2029} count={30} />
      <StoryTopbar variant="time" item={item} event={event} />
      <StoryCopy
        variant="time"
        item={item}
        tagline="星轨之间 · 重返此刻"
        baseSize={362}
      />
      <StoryFooter variant="time">TIME MACHINE · 跨越星海去见你</StoryFooter>
      <GrainOverlay />
    </div>
  )
}
