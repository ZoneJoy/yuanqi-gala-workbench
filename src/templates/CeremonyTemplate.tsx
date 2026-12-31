import { performerTextStyle, titleTextStyle } from '../titleStyle'
import { CATEGORY_META } from '../data'
import { fitFontSize } from '../utils'
import type { CueItem, EventInfo } from '../types'
import { GoldDust, GrainOverlay } from './decor'

interface CeremonyProps {
  item: CueItem
  event: EventInfo
  paused?: boolean
}

function starPoints(cx: number, cy: number, radius: number, rotation: number) {
  return Array.from({ length: 10 }, (_, index) => {
    const angle = ((rotation + index * 36 - 90) * Math.PI) / 180
    const r = index % 2 === 0 ? radius : radius * 0.382
    return `${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`
  }).join(' ')
}

const FLAG_STARS = [
  { key: 'big', points: starPoints(100, 100, 64, 0) },
  ...[
    [200, 40],
    [240, 80],
    [240, 140],
    [200, 180],
  ].map(([cx, cy], index) => {
    const towardCentre = (Math.atan2(100 - cy, 100 - cx) * 180) / Math.PI
    return {
      key: `small-${index}`,
      points: starPoints(cx, cy, 21, towardCentre + 90),
    }
  }),
]

/** 升国旗仪式：五星红旗、旗杆、庄重的红金帷幕。 */
export function FlagCeremonyTemplate({ item, event, paused }: CeremonyProps) {
  const titleSize = fitFontSize(item.title, 250, 2500, 0.5)
  return (
    <div className={`tpl tpl-ceremony tpl-flag${paused ? ' is-paused' : ''}`}>
      <div className="tpl-bg ceremony-bg ceremony-bg--flag" />
      <div className="flag-curtain flag-curtain--left" aria-hidden="true" />
      <div className="flag-curtain flag-curtain--right" aria-hidden="true" />
      <div className="flag-glowbeam" aria-hidden="true" />

      <div className="flag-event">
        <span>{event.title}</span>
        <i>◆</i>
        <span>{event.date}</span>
      </div>

      <div className="flag-content">
        <div className="flag-kicker">
          <span className="flag-star">★</span>
          <span>向国旗敬礼</span>
          <span className="flag-star">★</span>
        </div>
        <h1 className="flag-title" style={titleTextStyle(item, titleSize)}>
          {item.title}
        </h1>
        <div className="flag-rule" aria-hidden="true">
          <span />
          <i>◆</i>
          <span />
        </div>

        <div className="flag-focus" aria-label="中华人民共和国国旗">
          <span className="flag-pole">
            <i className="flag-pole__finial" />
          </span>
          <div className="flag-cloth">
            <svg viewBox="0 0 600 400" role="img" aria-label="五星红旗">
              <defs>
                <linearGradient id="flagRed" x1="0" y1="0" x2="1" y2="0.4">
                  <stop offset="0%" stopColor="#c2161b" />
                  <stop offset="38%" stopColor="#e5282a" />
                  <stop offset="72%" stopColor="#f23a33" />
                  <stop offset="100%" stopColor="#d21d21" />
                </linearGradient>
                <linearGradient id="flagShade" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fff" stopOpacity="0.1" />
                  <stop offset="48%" stopColor="#000" stopOpacity="0" />
                  <stop offset="100%" stopColor="#4d0005" stopOpacity="0.28" />
                </linearGradient>
              </defs>
              <rect width="600" height="400" rx="4" fill="url(#flagRed)" />
              <rect width="600" height="400" rx="4" fill="url(#flagShade)" />
              {FLAG_STARS.map((star) => (
                <polygon key={star.key} points={star.points} fill="#ffde00" />
              ))}
              <path d="M60 0 C45 130 80 280 55 400" fill="none" stroke="#5c0709" strokeOpacity="0.17" strokeWidth="26" />
              <path d="M220 0 C205 150 250 270 215 400" fill="none" stroke="#6d0809" strokeOpacity="0.12" strokeWidth="30" />
              <path d="M415 0 C390 140 445 285 410 400" fill="none" stroke="#fff" strokeOpacity="0.06" strokeWidth="28" />
            </svg>
          </div>
        </div>
        <p className="flag-caption">全体起立 · 行注目礼</p>
      </div>
      <GoldDust seed={91} count={22} />
      <div className="ceremony-vignette" />
      <GrainOverlay />
    </div>
  )
}

function SpeechGlyph({ variant }: { variant: 'monitor' | 'teacher' }) {
  if (variant === 'monitor') {
    return (
      <svg className="speech-glyph speech-glyph--mic" viewBox="0 0 360 540" aria-hidden="true">
        <rect x="130" y="28" width="100" height="236" rx="50" />
        <path d="M88 204 V242 C88 304 132 346 180 346 C228 346 272 304 272 242 V204" />
        <path d="M180 346 V480" />
        <path d="M98 480 Q180 434 262 480" />
        <path d="M66 512 H294" />
        <path d="M130 112 H230 M130 160 H230 M180 50 V244" opacity="0.55" />
      </svg>
    )
  }
  return (
    <svg className="speech-glyph speech-glyph--book" viewBox="0 0 720 480" aria-hidden="true">
      <path d="M48 135 C174 84 286 104 360 172 C434 104 546 84 672 135 V408 C546 360 434 375 360 438 C286 375 174 360 48 408 Z" />
      <path d="M360 172 V438" />
      <path d="M105 190 C190 159 270 174 317 211 M105 235 C190 204 270 219 317 256 M105 280 C190 249 270 264 317 301 M105 325 C190 294 270 309 317 346" opacity="0.58" />
      <path d="M403 211 C450 174 530 159 615 190 M403 256 C450 219 530 204 615 235 M403 301 C450 264 530 249 615 280 M403 346 C450 309 530 294 615 325" opacity="0.58" />
      <path d="M360 66 L370 100 L405 101 L377 122 L386 158 L360 138 L334 158 L343 122 L315 101 L350 100 Z" opacity="0.65" />
    </svg>
  )
}

/** 班长发言 / 班主任总结发言：两套不同气质的红金卷轴。 */
export function SpeechTemplate({
  item,
  event,
  variant,
  paused,
}: CeremonyProps & { variant: 'monitor' | 'teacher' }) {
  const isTeacher = variant === 'teacher'
  const titleSize = fitFontSize(item.title, 310, 2550, 0.48)
  const category = item.category ? CATEGORY_META[item.category].label : ''
  return (
    <div className={`tpl tpl-ceremony tpl-speech tpl-speech--${variant}${paused ? ' is-paused' : ''}`}>
      <div className="tpl-bg speech-bg" />
      <div className="speech-fan" aria-hidden="true" />
      <div className="speech-ribbons" aria-hidden="true">
        <svg viewBox="0 0 4096 2160" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`speechSilk-${variant}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffdd9d" stopOpacity="0" />
              <stop offset="0.28" stopColor="#ffd890" stopOpacity="0.5" />
              <stop offset="0.62" stopColor="#fff2c4" stopOpacity="0.78" />
              <stop offset="1" stopColor="#d49048" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M-180 1420 C520 1110 950 1520 1580 1270 C2280 1000 2870 1130 3420 1330 C3760 1450 4010 1240 4280 1060" fill="none" stroke={`url(#speechSilk-${variant})`} strokeWidth="10" />
          <path d="M-100 1510 C500 1250 950 1620 1600 1390 C2280 1150 2880 1260 3430 1430 C3780 1540 4030 1340 4300 1160" fill="none" stroke={`url(#speechSilk-${variant})`} strokeWidth="2.5" opacity="0.68" />
        </svg>
      </div>
      <div className="speech-screen" aria-hidden="true">
        <span className="speech-screen__arch" />
        <span className="speech-screen__arch speech-screen__arch--inner" />
        <span className="speech-screen__glow" />
      </div>

      <div className="speech-topline">
        <span className="speech-topline__brand">{event.title}</span>
        <span className="speech-topline__dot">◆</span>
        <span className="speech-topline__date">{event.date}</span>
      </div>

      <div className="speech-content">
        <div className="speech-kicker">
          <span className="speech-kicker__line" />
          {isTeacher ? 'TEACHER’S SUMMARY' : 'CLASS MONITOR’S SPEECH'}
          <span className="speech-kicker__line" />
        </div>
        <div className="speech-title-wrap">
          <span className="speech-quote" aria-hidden="true">“</span>
          <h1 className="speech-title gold-text" style={titleTextStyle(item, titleSize)}>
            {item.title}
          </h1>
          <span className="speech-quote speech-quote--end" aria-hidden="true">”</span>
        </div>
        <div className="speech-divider" aria-hidden="true">
          <span />
          <b>✦</b>
          <span />
        </div>
        <p className="speech-lead">
          {isTeacher ? '回望耕耘 · 寄语新程' : '青春有声 · 逐光而行'}
        </p>
        {item.performer.trim() !== '' && (
          <p className="speech-performer" style={performerTextStyle(item, 86)}>
            {item.performer}
          </p>
        )}
      </div>

      <div className="speech-glyph-wrap">
        <SpeechGlyph variant={variant} />
      </div>
      <div className={`speech-seal speech-seal--${variant}`} aria-hidden="true">
        {isTeacher ? '寄' : '言'}
      </div>
      <div className="speech-side-note speech-side-note--left" aria-hidden="true">
        {category} · {isTeacher ? '总结' : '发言'}
      </div>

      <GoldDust seed={isTeacher ? 93 : 92} count={26} />
      <div className="ceremony-vignette" />
      <GrainOverlay />
    </div>
  )
}
