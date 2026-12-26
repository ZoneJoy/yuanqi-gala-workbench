import { GoldDust, StarField } from './decor'

/**
 * Placeholder animations used by external-background demo items until a real
 * video or image is bound. They intentionally contain no text so they read as
 * full-bleed supplied backgrounds.
 */
export function ExternalBackdrop({
  variant,
  paused,
}: {
  variant: number
  paused?: boolean
}) {
  const mode = ((variant % 3) + 3) % 3

  if (mode === 1) {
    return (
      <div className={`ext ext--night${paused ? ' is-paused' : ''}`}>
        <div className="ext-bg ext-bg--night" />
        <div className="ext-night__aurora" aria-hidden="true" />
        <StarField seed={311} count={150} />
        <svg
          className="ext-night__river"
          viewBox="0 0 4096 2160"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="extNightRiver" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffd487" stopOpacity="0" />
              <stop offset="0.35" stopColor="#ffd487" stopOpacity="0.8" />
              <stop offset="0.7" stopColor="#7ee3ff" stopOpacity="0.6" />
              <stop offset="1" stopColor="#7ee3ff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M-220 1530 C470 1100 1050 1750 1780 1310 C2480 890 3020 760 4340 1130"
            fill="none"
            stroke="#ffbd68"
            strokeWidth="90"
            opacity="0.16"
            strokeLinecap="round"
            style={{ filter: 'blur(36px)' }}
          />
          <path
            d="M-220 1530 C470 1100 1050 1750 1780 1310 C2480 890 3020 760 4340 1130"
            fill="none"
            stroke="url(#extNightRiver)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M-200 840 C700 1150 1330 770 2150 1010 C3000 1260 3510 1490 4340 1000"
            fill="none"
            stroke="url(#extNightRiver)"
            strokeWidth="3"
            opacity="0.6"
            strokeLinecap="round"
          />
        </svg>
        <div className="ext-night__beam" aria-hidden="true" />
        <GoldDust seed={313} count={56} />
        <div className="ext-vignette" aria-hidden="true" />
      </div>
    )
  }

  if (mode === 2) {
    return (
      <div className={`ext ext--warm${paused ? ' is-paused' : ''}`}>
        <div className="ext-bg ext-bg--warm" />
        <div className="ext-warm__spot ext-warm__spot--left" aria-hidden="true" />
        <div className="ext-warm__spot ext-warm__spot--right" aria-hidden="true" />
        <div className="ext-bokeh" aria-hidden="true">
          {[
            [350, 430, 230, 0.34],
            [760, 1440, 160, 0.25],
            [1220, 860, 300, 0.22],
            [1850, 330, 130, 0.2],
            [2500, 1690, 270, 0.27],
            [3080, 610, 200, 0.3],
            [3540, 1230, 330, 0.26],
            [3860, 390, 160, 0.22],
            [2740, 980, 110, 0.3],
            [1420, 1850, 120, 0.2],
          ].map(([left, top, size, opacity], index) => (
            <i
              key={index}
              style={{
                left,
                top,
                width: size,
                height: size,
                opacity,
                animationDelay: `${-index * 1.2}s`,
              }}
            />
          ))}
        </div>
        <svg
          className="ext-warm__silk"
          viewBox="0 0 4096 2160"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M-140 1690 C580 1020 1300 1640 2070 1200 C2760 810 3480 1030 4300 640"
            fill="none"
            stroke="#ffe0a1"
            strokeWidth="58"
            opacity="0.2"
            strokeLinecap="round"
            style={{ filter: 'blur(18px)' }}
          />
          <path
            d="M-140 1690 C580 1020 1300 1640 2070 1200 C2760 810 3480 1030 4300 640"
            fill="none"
            stroke="#ffe1a3"
            strokeWidth="4"
            opacity="0.65"
            strokeLinecap="round"
          />
          <path
            d="M-100 1990 C760 1460 1440 1920 2270 1490 C2960 1130 3540 1420 4270 1080"
            fill="none"
            stroke="#ffb46b"
            strokeWidth="3"
            opacity="0.5"
            strokeLinecap="round"
          />
        </svg>
        <GoldDust seed={317} count={62} />
        <div className="ext-vignette" aria-hidden="true" />
      </div>
    )
  }

  return (
    <div className={`ext ext--silk${paused ? ' is-paused' : ''}`}>
      <div className="ext-bg ext-bg--silk" />
      <div className="ext-silk__glow" aria-hidden="true" />
      <svg
        className="ext-silk__ribbons"
        viewBox="0 0 4096 2160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="extSilkOne" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffcf7d" stopOpacity="0" />
            <stop offset="0.35" stopColor="#ffe2a5" stopOpacity="0.9" />
            <stop offset="0.68" stopColor="#ffb35e" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffb35e" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-200 1620 C480 900 1180 1710 1980 1240 C2720 800 3420 900 4320 520"
          fill="none"
          stroke="#ffd58c"
          strokeWidth="80"
          opacity="0.19"
          strokeLinecap="round"
          style={{ filter: 'blur(38px)' }}
        />
        <path
          d="M-200 1620 C480 900 1180 1710 1980 1240 C2720 800 3420 900 4320 520"
          fill="none"
          stroke="url(#extSilkOne)"
          strokeWidth="12"
          opacity="0.86"
          strokeLinecap="round"
          style={{ filter: 'drop-shadow(0 0 16px rgba(255,195,106,.65))' }}
        />
        <path
          d="M-220 610 C560 1210 1360 700 2070 940 C2810 1190 3520 1650 4320 920"
          fill="none"
          stroke="#ffd78a"
          strokeWidth="42"
          opacity="0.16"
          strokeLinecap="round"
          style={{ filter: 'blur(26px)' }}
        />
        <path
          d="M-220 610 C560 1210 1360 700 2070 940 C2810 1190 3520 1650 4320 920"
          fill="none"
          stroke="#ffd993"
          strokeWidth="4"
          opacity="0.5"
          strokeLinecap="round"
        />
        <path
          d="M-180 2070 C640 1540 1260 1800 2120 1450 C2940 1110 3690 1520 4330 1150"
          fill="none"
          stroke="#ffb156"
          strokeWidth="55"
          opacity="0.14"
          strokeLinecap="round"
          style={{ filter: 'blur(30px)' }}
        />
        <path
          d="M-180 2070 C640 1540 1260 1800 2120 1450 C2940 1110 3690 1520 4330 1150"
          fill="none"
          stroke="#ffb156"
          strokeWidth="3"
          opacity="0.46"
          strokeLinecap="round"
        />
      </svg>
      <div className="ext-silk__sweep" aria-hidden="true" />
      <GoldDust seed={307} count={64} />
      <div className="ext-silk__vignette" aria-hidden="true" />
    </div>
  )
}
