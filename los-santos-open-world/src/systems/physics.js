import { WORLD } from '../game/constants'

// Resolve a circle (player / car footprint) against axis-aligned colliders.
// Mutates pos.x / pos.z and returns true when a collision was corrected.
export function resolveCollisions(pos, radius, colliders, height = 0) {
  let hit = false
  if (!colliders) return false

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i]
    if (c.h !== undefined && height > c.h + 1.2) continue

    const cx = Math.max(c.minX, Math.min(pos.x, c.maxX))
    const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ))
    const dx = pos.x - cx
    const dz = pos.z - cz
    const d2 = dx * dx + dz * dz
    if (d2 >= radius * radius) continue

    if (d2 < 1e-6) {
      const left = pos.x - c.minX
      const right = c.maxX - pos.x
      const back = pos.z - c.minZ
      const front = c.maxZ - pos.z
      const m = Math.min(left, right, back, front)
      if (m === left) pos.x = c.minX - radius
      else if (m === right) pos.x = c.maxX + radius
      else if (m === back) pos.z = c.minZ - radius
      else pos.z = c.maxZ + radius
    } else {
      const d = Math.sqrt(d2)
      const push = (radius - d) / d
      pos.x += dx * push
      pos.z += dz * push
    }
    hit = true
  }

  const maxX = WORLD.waterStart - 10
  if (pos.x > maxX) {
    pos.x = maxX
    hit = true
  }
  if (pos.x < -560) {
    pos.x = -560
    hit = true
  }
  if (pos.z < -560) {
    pos.z = -560
    hit = true
  }
  if (pos.z > 542) {
    pos.z = 542
    hit = true
  }

  return hit
}

export function isPointInWater(x) {
  return x > WORLD.waterStart - 4
}
