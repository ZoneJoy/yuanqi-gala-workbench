import { CATEGORY_META } from '../data'
import { fitFontSize, pad2 } from '../utils'
import { performerTextStyle, titleTextStyle } from '../titleStyle'
import type { CueItem, EventInfo } from '../types'
import { GoldDust, GrainOverlay, TemplateTopbar } from './decor'

/**
 * Ferrari · 赤焰跃马：黑红赛道、方格旗、金色速度线与一辆红色跃马超跑。
 * The car is an original stylized vector (low wedge berlinetta silhouette).
 */
function FerrariCar() {
  const wheels = [330, 1245]
  return (
    <svg className="ferrari-car" viewBox="0 0 1600 650" aria-hidden="true">
      <defs>
        <linearGradient id="ferrariBody" x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0%" stopColor="#ff5a42" />
          <stop offset="30%" stopColor="#e82020" />
          <stop offset="70%" stopColor="#b40813" />
          <stop offset="100%" stopColor="#68030b" />
        </linearGradient>
        <linearGradient id="ferrariGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#90a6b3" stopOpacity="0.55" />
          <stop offset="48%" stopColor="#17212a" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#050608" />
        </linearGradient>
        <linearGradient id="ferrariTire" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#25272b" />
          <stop offset="48%" stopColor="#0a0a0c" />
          <stop offset="100%" stopColor="#19191b" />
        </linearGradient>
        <radialGradient id="ferrariGlow">
          <stop offset="0%" stopColor="#ff3c2d" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#ff3c2d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="810" cy="585" rx="740" ry="48" fill="#000" opacity="0.72" />
      <ellipse cx="810" cy="310" rx="780" ry="260" fill="url(#ferrariGlow)" />
      <g className="ferrari-car__body">
        <path d="M72 407 C84 333 180 297 292 278 C386 184 520 137 685 144 C765 148 846 177 918 215 C1070 229 1212 250 1330 291 C1425 305 1507 329 1542 365 C1564 393 1540 437 1490 454 L1370 463 C1352 391 1298 353 1222 353 C1138 353 1082 409 1070 474 L424 474 C412 401 352 354 276 354 C195 354 140 398 126 463 L73 447 C54 431 55 421 72 407 Z" fill="url(#ferrariBody)" stroke="#ff9a72" strokeOpacity="0.36" strokeWidth="3" />
        <path d="M84 403 C230 374 372 368 520 378 C790 379 1100 382 1320 367 C1428 357 1515 372 1532 394 C1480 418 1160 431 810 431 C470 431 200 426 84 403 Z" fill="#730811" opacity="0.55" />
        <path d="M435 264 C535 184 665 159 775 179 L862 222 L690 258 Z" fill="url(#ferrariGlass)" stroke="#2a090c" strokeWidth="8" />
        <path d="M622 186 C652 188 672 212 688 254 L625 258 Z" fill="#080b0f" opacity="0.62" />
        <path d="M752 172 C806 176 847 196 884 220 L856 225 C806 194 780 183 752 172 Z" fill="#f7d5a3" opacity="0.36" />
        <path d="M908 235 C1055 246 1180 264 1275 290" fill="none" stroke="#ff9e78" strokeWidth="5" opacity="0.55" />
        <path d="M1038 276 C1102 265 1164 268 1222 285 C1118 288 1052 301 1002 326 Z" fill="#ffb18d" opacity="0.35" />
        <path d="M1290 297 C1373 310 1443 333 1464 348 C1394 346 1330 336 1280 320 Z" fill="#fff1cf" opacity="0.66" />
        <path d="M1500 383 C1525 386 1545 390 1552 399 C1546 411 1519 412 1491 407 Z" fill="#ff9c38" />
        <path d="M88 384 C138 360 230 343 316 340 C242 357 183 375 122 402 Z" fill="#ff6860" opacity="0.55" />
        <path d="M154 373 C540 354 980 362 1300 342" fill="none" stroke="#ffd6aa" strokeWidth="3" opacity="0.36" />
        <path d="M1118 254 L1204 394" stroke="#e0af68" strokeWidth="7" opacity="0.54" />
        <path d="M662 252 L672 469" stroke="#55060c" strokeWidth="6" opacity="0.82" />
        <path d="M1005 275 L1046 468" stroke="#55060c" strokeWidth="5" opacity="0.7" />
        <path d="M1380 421 L1528 411 C1548 417 1547 437 1528 449 L1390 453 Z" fill="#111014" />
        <path d="M76 426 L143 453 L430 469 L1070 469 L1380 456 L1490 446 L1492 466 L1374 480 L1072 482 L420 482 L130 464 L68 444 Z" fill="#111014" />
        <path d="M95 421 L200 422" stroke="#f7c56d" strokeWidth="5" strokeLinecap="round" opacity="0.72" />
        <path d="M1470 385 L1524 380" stroke="#ffe8a9" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      </g>
      {wheels.map((x) => (
        <g key={x} className="ferrari-car__wheel" transform={`translate(${x} 414)`}>
          <circle r="148" fill="#09090b" />
          <circle r="133" fill="url(#ferrariTire)" stroke="#35363b" strokeWidth="5" />
          <circle r="92" fill="#18191c" stroke="#b3a69a" strokeWidth="4" />
          <circle r="78" fill="#08090a" />
          {[0, 72, 144, 216, 288].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <rect x="-10" y="-80" width="20" height="92" rx="7" fill="#c4ad8d" />
              <path d="M0 -18 L0 -79" stroke="#f7dfb5" strokeWidth="3" opacity="0.55" />
            </g>
          ))}
          <circle r="20" fill="#d2b07a" stroke="#fff1c8" strokeWidth="3" />
          <path d="M-116 -46 A126 126 0 0 1 -46 -114" fill="none" stroke="#fff1d3" strokeWidth="6" strokeLinecap="round" opacity="0.38" />
        </g>
      ))}
      <g className="ferrari-car__brake">
        <rect x="677" y="293" width="86" height="24" rx="10" fill="#ffca3e" />
        <rect x="1020" y="290" width="80" height="24" rx="10" fill="#ffca3e" />
      </g>
    </svg>
  )
}

export function FerrariTemplate({ item, event, paused }: { item: CueItem; event: EventInfo; paused?: boolean }) {
  const titleSize = fitFontSize(item.title, 360, 2880, 0.42)
  const category = item.category ? CATEGORY_META[item.category].label : '节目'
  const number = item.number === null ? '' : pad2(item.number)
  return (
    <div className={`tpl tpl-ferrari${paused ? ' is-paused' : ''}`}>
      <div className="tpl-bg ferrari-bg" />
      <div className="ferrari-checker" aria-hidden="true" />
      <div className="ferrari-speedlines" aria-hidden="true" />
      <div className="ferrari-redline" aria-hidden="true" />
      <div className="ferrari-number" aria-hidden="true">{number}</div>

      <TemplateTopbar eventTitle={event.title} eventDate={event.date} className="ferrari-topbar" />

      <div className="ferrari-confetti" aria-hidden="true">
        {Array.from({ length: 14 }, (_, index) => (
          <i key={index} style={{ left: `${5 + ((index * 27) % 94)}%`, top: `${12 + ((index * 17) % 62)}%`, animationDelay: `${-index * 0.7}s` }} />
        ))}
      </div>

      <div className="ferrari-car-wrap">
        <FerrariCar />
      </div>

      <div className="ferrari-content">
        <div className="ferrari-eyebrow">
          <span className="ferrari-eyebrow__line" />
          <span>{category}</span>
          <i>◆</i>
          <span>PRANCING SPEED · {number}</span>
          <span className="ferrari-eyebrow__line" />
        </div>
        <h1 className="ferrari-title" style={titleTextStyle(item, titleSize)}>{item.title}</h1>
        <div className="ferrari-divider" aria-hidden="true"><span /><b>✦</b><span /></div>
        {item.performer.trim() !== '' && (
          <p className="ferrari-performer" style={performerTextStyle(item, 94)}>{item.performer}</p>
        )}
      </div>

      <div className="ferrari-footer">
        <span>赤焰跃马</span>
        <i>✦</i>
        <span>极速登场</span>
      </div>
      <GoldDust seed={260} count={24} />
      <div className="ferrari-vignette" aria-hidden="true" />
      <GrainOverlay />
    </div>
  )
}
