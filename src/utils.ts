export function mulberry32(seed: number): () => number {
  let value = seed >>> 0
  return () => {
    value += 0x6d2b79f5
    let t = value
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pad2(value: number | null): string {
  if (value === null) return '00'
  return String(value).padStart(2, '0')
}

/**
 * Estimates the width of a mixed Chinese/Latin title, then returns a font size
 * that fits inside the supplied maximum width. All template sizes are in the
 * fixed 4096 x 2160 design coordinate system.
 */
export function fitFontSize(
  text: string,
  base: number,
  maxWidth: number,
  minScale = 0.35,
): number {
  const units = Math.max(
    1,
    [...text.trim()].reduce((total, character) => {
      if (character === ' ') return total + 0.4
      if (/[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]/.test(character)) {
        return total + 1
      }
      return total + 0.58
    }, 0),
  )
  const fitted = Math.min(base, maxWidth / units)
  return Math.max(Math.round(base * minScale), Math.round(fitted))
}

export interface DustParticle {
  x: number
  y: number
  size: number
  opacity: number
  duration: number
  delay: number
}

export function makeDust(
  seed: number,
  count: number,
  width: number,
  height: number,
  sizeRange: [number, number] = [5, 16],
): DustParticle[] {
  const random = mulberry32(seed)
  return Array.from({ length: count }, () => ({
    x: Math.round(random() * width),
    y: Math.round(random() * height),
    size: Math.round(sizeRange[0] + random() * (sizeRange[1] - sizeRange[0])),
    opacity: 0.18 + random() * 0.55,
    duration: 9 + random() * 14,
    delay: -random() * 20,
  }))
}
