import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { CarModel } from './models'
import { CAR_COLORS, WORLD } from './constants'
import { mulberry32 } from '../systems/helpers'
import { isGreen } from '../systems/environment'
import { runtime } from '../systems/runtime'
import { getState } from '../systems/store'

const LINES = WORLD.lines
const LANE = 4.5
const WRAP = 280
const TRAFFIC_TYPES = [
  'emperor', 'emperor', 'emperor', 'emperor',
  'taxi', 'taxi', 'baller', 'baller',
  'banshee', 'zentorno', 'emperor', 'police',
]

function createTraffic(count = 20) {
  const rng = mulberry32(77103)
  const cars = []
  for (let i = 0; i < count; i++) {
    let axis
    let line
    let dir
    let x
    let z
    let attempts = 0
    do {
      axis = rng() < 0.5 ? 'x' : 'z'
      line = LINES[Math.floor(rng() * LINES.length)]
      dir = rng() < 0.5 ? 1 : -1
      if (axis === 'x') {
        x = -260 + rng() * 520
        z = line + dir * LANE
      } else {
        z = -260 + rng() * 520
        x = line - dir * LANE
      }
      attempts++
    } while (
      attempts < 8 &&
      (Math.hypot(x + 4, z - 40) < 26 ||
        cars.some((c) => Math.hypot(c.x - x, c.z - z) < 11))
    )

    const type = TRAFFIC_TYPES[Math.floor(rng() * TRAFFIC_TYPES.length)]
    const color = type === 'taxi' || type === 'police'
      ? undefined
      : CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)]
    const heading = axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : dir > 0 ? 0 : Math.PI
    const base = 8.5 + rng() * 4.5
    cars.push({
      id: `traffic-${i}`,
      axis,
      line,
      dir,
      laneX: line - dir * LANE,
      laneZ: line + dir * LANE,
      x,
      z,
      type,
      color,
      heading,
      baseSpeed: base,
      speed: base,
      motion: { speed: base, steer: 0, brake: false, pitch: 0, bank: 0 },
    })
  }
  return cars
}

function laneGap(car, px, pz) {
  if (car.axis === 'x') {
    const along = (px - car.x) * car.dir
    const lateral = Math.abs(pz - car.laneZ)
    return along > 0 && lateral < 2.8 ? along : Infinity
  }
  const along = (pz - car.z) * car.dir
  const lateral = Math.abs(px - car.laneX)
  return along > 0 && lateral < 2.8 ? along : Infinity
}

function lightGap(car) {
  if (car.axis === 'x') {
    if (car.dir > 0) {
      let next = Infinity
      for (const l of LINES) if (l > car.x && l < next) next = l
      if (!isFinite(next)) return Infinity
      const d = next - car.x
      return isGreen('x', runtime.time) ? Infinity : d
    }
    let next = -Infinity
    for (const l of LINES) if (l < car.x && l > next) next = l
    if (!isFinite(next)) return Infinity
    const d = car.x - next
    return isGreen('x', runtime.time) ? Infinity : d
  }
  if (car.dir > 0) {
    let next = Infinity
    for (const l of LINES) if (l > car.z && l < next) next = l
    if (!isFinite(next)) return Infinity
    const d = next - car.z
    return isGreen('z', runtime.time) ? Infinity : d
  }
  let next = -Infinity
  for (const l of LINES) if (l < car.z && l > next) next = l
  if (!isFinite(next)) return Infinity
  const d = car.z - next
  return isGreen('z', runtime.time) ? Infinity : d
}

function updateTraffic(cars, dt) {
  const player = runtime.player
  const time = runtime.time

  for (let i = 0; i < cars.length; i++) {
    const car = cars[i]
    let target = car.baseSpeed

    const light = lightGap(car)
    if (light < 16) target = Math.min(target, Math.max(0, (light - 11) * 1.4))

    let gap = Infinity
    for (let j = 0; j < cars.length; j++) {
      if (j === i) continue
      const other = cars[j]
      if (other.axis !== car.axis || other.dir !== car.dir) continue
      const lane = car.axis === 'x' ? Math.abs(other.z - car.laneZ) : Math.abs(other.x - car.laneX)
      if (lane > 2.8) continue
      const d = laneGap(car, other.x, other.z)
      if (d < gap) gap = d
    }

    for (const v of runtime.vehicles.values()) {
      const d = laneGap(car, v.group.position.x, v.group.position.z)
      if (d < gap) gap = d
    }

    const dp = laneGap(car, player.pos.x, player.pos.z)
    if (dp < gap) gap = dp

    if (gap < 11) target = Math.min(target, Math.max(0, (gap - 4.5) * 1.1))
    if (gap < 4.5) target = 0

    const braking = target < car.speed - 0.4
    car.speed += (target - car.speed) * Math.min(1, dt * 2.6)
    if (car.speed < 0.1 && target < 0.1) car.speed = 0

    const fx = car.axis === 'x' ? car.dir : 0
    const fz = car.axis === 'z' ? car.dir : 0
    car.x += fx * car.speed * dt
    car.z += fz * car.speed * dt

    if (car.axis === 'x') {
      if (car.x > WRAP) car.x = -WRAP
      else if (car.x < -WRAP) car.x = WRAP
    } else {
      if (car.z > WRAP) car.z = -WRAP
      else if (car.z < -WRAP) car.z = WRAP
    }

    car.heading = car.axis === 'x'
      ? (car.dir > 0 ? Math.PI / 2 : -Math.PI / 2)
      : car.dir > 0 ? 0 : Math.PI
    car.motion.speed = car.speed
    car.motion.steer = 0
    car.motion.brake = braking
    car.motion.pitch = Math.sin(time * 9 + i) * 0.006

    const g = car.group
    if (g) {
      g.position.set(car.x, 0, car.z)
      g.rotation.y = car.heading
    }
  }
}

function TrafficCar({ car }) {
  return (
    <group ref={(el) => (car.group = el)}>
      <CarModel type={car.type} color={car.color} motion={car.motion} shadow />
    </group>
  )
}

export default function Traffic() {
  const cars = useMemo(() => createTraffic(20), [])

  useFrame((state, dt) => {
    if (getState().phase !== 'playing') return
    updateTraffic(cars, Math.min(dt, 0.05))
  })

  return (
    <>
      {cars.map((car) => (
        <TrafficCar key={car.id} car={car} />
      ))}
    </>
  )
}
