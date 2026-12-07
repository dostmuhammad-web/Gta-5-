export const TAU = Math.PI * 2

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const invLerp = (a, b, v) => (v - a) / (b - a)
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// Frame-rate independent exponential smoothing
export const damp = (current, target, lambda, dt) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt))

export const dampAngle = (current, target, lambda, dt) => {
  let delta = ((target - current + Math.PI) % TAU) - Math.PI
  if (delta < -Math.PI) delta += TAU
  return current + delta * (1 - Math.exp(-lambda * dt))
}

export const normalizeAngle = (a) => {
  a = a % TAU
  if (a > Math.PI) a -= TAU
  if (a < -Math.PI) a += TAU
  return a
}

export const formatMoney = (n) =>
  '$' + Math.round(n).toLocaleString('en-US')

export const formatClock = (t) => {
  const hours = Math.floor(t) % 24
  const mins = Math.floor((t % 1) * 60)
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

export const randRange = (min, max) => min + Math.random() * (max - min)
export const randInt = (min, max) => Math.floor(randRange(min, max + 1))
export const choose = (arr) => arr[Math.floor(Math.random() * arr.length)]

// Seeded pseudo random generator (deterministic world generation)
export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
