import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { HumanModel } from './HumanModel'
import { blocks } from './cityData'
import { PED_PALETTES } from './constants'
import { mulberry32 } from '../systems/helpers'
import { runtime } from '../systems/runtime'
import { getState } from '../systems/store'

const HALF = 33.2
const PERIMETER = HALF * 8

function cornerPos(bx, bz, t) {
  const seg = Math.floor(t) % 4
  const f = t - Math.floor(t)
  let x0
  let z0
  let dx
  let dz
  if (seg === 0) {
    x0 = -HALF
    z0 = -HALF
    dx = 1
    dz = 0
  } else if (seg === 1) {
    x0 = HALF
    z0 = -HALF
    dx = 0
    dz = 1
  } else if (seg === 2) {
    x0 = HALF
    z0 = HALF
    dx = -1
    dz = 0
  } else {
    x0 = -HALF
    z0 = HALF
    dx = 0
    dz = -1
  }
  const span = HALF * 2
  return {
    x: bx + x0 + dx * f * span,
    z: bz + z0 + dz * f * span,
    dx,
    dz,
  }
}

function createPeds(count = 26) {
  const rng = mulberry32(33071)
  const peds = []
  for (let i = 0; i < count; i++) {
    const block = blocks[Math.floor(rng() * blocks.length)]
    const idle = i % 7 === 0
    const palette = {
      ...PED_PALETTES[i % PED_PALETTES.length],
      longHair: i % 5 === 0,
    }
    const p = {
      id: i,
      block,
      t: rng() * 4,
      dir: rng() < 0.5 ? 1 : -1,
      speed: 1.05 + rng() * 0.65,
      idle,
      scared: 0,
      x: block.x,
      z: block.z,
      heading: 0,
      palette,
      scale: 0.82 + rng() * 0.12,
      motion: { speed: 0, phase: rng() * 6.28, phone: idle },
      group: null,
    }
    const pos = cornerPos(block.x, block.z, p.t)
    p.x = pos.x
    p.z = pos.z
    p.heading = Math.atan2(pos.dx, pos.dz)
    peds.push(p)
  }
  return peds
}

export default function Pedestrians() {
  const peds = useMemo(() => createPeds(26), [])

  useFrame((state, dt) => {
    if (getState().phase !== 'playing') return
    const step = Math.min(dt, 0.05)
    const p = runtime.player
    const vehicle = p.inVehicle ? runtime.getVehicle(p.inVehicle) : null
    const vSpeed = vehicle ? Math.abs(vehicle.speed) : 0

    for (const ped of peds) {
      if (ped.idle) {
        if (vehicle && vSpeed > 4) {
          const d = Math.hypot(ped.x - vehicle.group.position.x, ped.z - vehicle.group.position.z)
          if (d < 12) ped.scared = 1.4
        }
        if (ped.scared > 0) ped.scared -= step
        const scared = ped.scared > 0
        const walk = scared ? 3.4 : 0
        ped.motion.speed = walk
        ped.motion.phone = !scared
        if (scared) {
          ped.t += (ped.dir * walk * step) / PERIMETER * 4
          const pos = cornerPos(ped.block.x, ped.block.z, ((ped.t % 4) + 4) % 4)
          ped.x = pos.x
          ped.z = pos.z
          ped.heading = Math.atan2(pos.dx * ped.dir, pos.dz * ped.dir)
        }
      } else {
        if (vehicle && vSpeed > 4) {
          const d = Math.hypot(ped.x - vehicle.group.position.x, ped.z - vehicle.group.position.z)
          if (d < 12) ped.scared = Math.max(ped.scared, 1.4)
        }
        if (ped.scared > 0) ped.scared -= step
        const scared = ped.scared > 0
        const walk = scared ? 3.6 : ped.speed
        ped.motion.speed = walk
        ped.motion.phone = false
        ped.t += (ped.dir * walk * step) / PERIMETER * 4
        const wrapped = ((ped.t % 4) + 4) % 4
        const pos = cornerPos(ped.block.x, ped.block.z, wrapped)
        ped.x = pos.x
        ped.z = pos.z
        ped.heading = Math.atan2(pos.dx * ped.dir, pos.dz * ped.dir)
      }

      const g = ped.group
      if (g) {
        g.position.set(ped.x, 0.12, ped.z)
        g.rotation.y = ped.heading
      }
    }
  })

  return (
    <>
      {peds.map((ped) => (
        <group key={ped.id} ref={(el) => (ped.group = el)}>
          <HumanModel
            palette={ped.palette}
            motion={ped.motion}
            scale={ped.scale}
            castShadow
          />
        </group>
      ))}
    </>
  )
}
