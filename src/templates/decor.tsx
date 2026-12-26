import type { CSSProperties, ReactNode } from 'react'
import { useMemo } from 'react'
import { mulberry32 } from '../utils'

export function GoldDust({
  seed,
  count = 42,
  className = '',
}: {
  seed: number
  count?: number
  className?: string
}) {
  const particles = useMemo(() => {
    const random = mulberry32(seed)
    return Array.from({ length: count }, () => ({
      x: random() * 4096,
      y: random() * 2160,
      size: 5 + random() * 12,
      opacity: 0.18 + random() * 0.55,
      duration: 10 + random() * 16,
      delay: -random() * 22,
    }))
  }, [count, seed])

  return (
    <div className={`gold-dust ${className}`} aria-hidden="true">
      {particles.map((particle, index) => (
        <i
          key={index}
          className="dust-dot"
          style={{
            left: particle.x,
            top: particle.y,
            width: particle.size,
            height: particle.size,
            opacity: particle.opacity,
            animationDuration: `${particle.duration}s`,
            animationDelay: `${particle.delay}s`,
          }}
        />
      ))}
    </div>
  )
}

export function StarField({
  seed,
  count = 120,
}: {
  seed: number
  count?: number
}) {
  const stars = useMemo(() => {
    const random = mulberry32(seed)
    return Array.from({ length: count }, () => ({
      x: random() * 4096,
      y: random() * 2160,
      size: 3 + random() * 8,
      opacity: 0.25 + random() * 0.7,
      duration: 2.4 + random() * 6,
      delay: -random() * 8,
      gold: random() > 0.58,
    }))
  }, [count, seed])

  return (
    <div className="star-field" aria-hidden="true">
      {stars.map((star, index) => (
        <i
          key={index}
          className={`star-dot${star.gold ? ' is-gold' : ''}`}
          style={{
            left: star.x,
            top: star.y,
            width: star.size,
            height: star.size,
            opacity: star.opacity,
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}
    </div>
  )
}

export function Firework({
  className,
  delay = 0,
}: {
  className?: string
  delay?: number
}) {
  const rays = Array.from({ length: 24 }, (_, index) => {
    const angle = (index / 24) * Math.PI * 2
    const inner = 18 + (index % 3) * 4
    const outer = index % 2 === 0 ? 88 : 64
    return {
      x1: 100 + Math.cos(angle) * inner,
      y1: 100 + Math.sin(angle) * inner,
      x2: 100 + Math.cos(angle) * outer,
      y2: 100 + Math.sin(angle) * outer,
      dotX: 100 + Math.cos(angle) * (outer + 8),
      dotY: 100 + Math.sin(angle) * (outer + 8),
      dot: index % 2 === 0,
    }
  })

  return (
    <svg
      className={`firework ${className ?? ''}`}
      viewBox="0 0 200 200"
      style={{ animationDelay: `${delay}s` }}
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        {rays.map((ray, index) => (
          <line
            key={`ray-${index}`}
            x1={ray.x1}
            y1={ray.y1}
            x2={ray.x2}
            y2={ray.y2}
            strokeWidth={index % 2 === 0 ? 1.8 : 1}
          />
        ))}
      </g>
      <g fill="currentColor">
        {rays
          .filter((ray) => ray.dot)
          .map((ray, index) => (
            <circle key={`dot-${index}`} cx={ray.dotX} cy={ray.dotY} r={2.2} />
          ))}
      </g>
    </svg>
  )
}

export function CloudLine({ className }: { className?: string }) {
  return (
    <svg
      className={`cloud-line ${className ?? ''}`}
      viewBox="0 0 760 220"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M24 162C6 128 34 97 70 103C62 60 107 37 141 62C160 21 214 16 239 50C264 8 325 14 343 55C381 38 419 61 417 96C452 96 468 125 455 151C475 162 486 180 489 196H76C49 196 31 181 24 162Z"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        d="M129 142C151 122 185 127 189 154C192 176 165 186 151 169M252 122C274 101 311 107 315 136C318 159 291 169 277 152M366 122C386 104 413 112 415 134"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M520 190C580 174 643 178 704 192"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function TemplateTopbar({
  eventTitle,
  eventDate,
  className = '',
  children,
}: {
  eventTitle: string
  eventDate: string
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={`tpl-topbar ${className}`}>
      <span className="tpl-topbar__brand">
        <i className="tpl-topbar__mark" />
        {eventTitle}
      </span>
      {children}
      <span className="tpl-topbar__date">{eventDate}</span>
    </div>
  )
}

export function Confetti({
  seed,
  count = 58,
}: {
  seed: number
  count?: number
}) {
  const pieces = useMemo(() => {
    const random = mulberry32(seed)
    const colors = [
      '#ffd778',
      '#ffe9bf',
      '#7fc8b9',
      '#ff8d63',
      '#f6f0d8',
      '#ffb347',
    ]
    return Array.from({ length: count }, (_, index) => ({
      x: random() * 4096,
      y: random() * 1800 - 250,
      width: 10 + random() * 20,
      height: 22 + random() * 42,
      color: colors[Math.floor(random() * colors.length)],
      delay: -random() * 18,
      duration: 10 + random() * 12,
      drift: Math.round(-220 + random() * 440),
      spin: Math.round((random() > 0.5 ? 1 : -1) * (260 + random() * 420)),
      round: index % 5 === 0,
      opacity: 0.5 + random() * 0.45,
    }))
  }, [count, seed])

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((piece, index) => (
        <i
          key={index}
          className={`confetti-piece${piece.round ? ' is-round' : ''}`}
          style={
            {
              left: piece.x,
              top: piece.y,
              width: piece.width,
              height: piece.round ? piece.width : piece.height,
              background: piece.color,
              opacity: piece.opacity,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
              '--confetti-drift': `${piece.drift}px`,
              '--confetti-spin': `${piece.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

export function GrainOverlay() {
  return <div className="tpl-grain" aria-hidden="true" />
}
