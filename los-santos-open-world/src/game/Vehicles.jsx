import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CarModel, HelicopterModel } from './models'
import { parkedSpots } from './cityData'
import { VEHICLE_TYPES } from './constants'
import { runtime } from '../systems/runtime'
import { getState } from '../systems/store'
import { clamp, damp } from '../systems/helpers'
import { resolveCollisions } from '../systems/physics'
import { setEngine } from '../systems/audio'

function VehicleEntity({ spot }) {
  const groupRef = useRef()
  const motion = useMemo(
    () => ({ speed: 0, steer: 0, brake: false, pitch: 0, bank: 0 }),
    [],
  )
  const record = useMemo(() => {
    const spec = VEHICLE_TYPES[spot.type] || VEHICLE_TYPES.emperor
    return {
      id: spot.id,
      type: spot.type,
      kind: spot.type === 'helicopter' ? 'helicopter' : 'car',
      spec,
      motion,
      heading: spot.rot,
      speed: 0,
      vy: 0,
      steer: 0,
      driver: null,
      isDrivable: true,
      spawn: !!spot.spawn,
      group: null,
    }
  }, [spot, motion])

  useEffect(() => {
    const g = groupRef.current
    if (!g) return
    g.position.set(spot.x, 0, spot.z)
    g.rotation.y = spot.rot
    record.group = g
    runtime.registerVehicle(record)
    return () => runtime.unregisterVehicle(record.id)
  }, [record, spot])

  return (
    <group ref={groupRef}>
      {record.kind === 'helicopter' ? (
        <HelicopterModel motion={motion} />
      ) : (
        <CarModel type={spot.type} motion={motion} />
      )}
    </group>
  )
}

function driveCar(v, dt) {
  const keys = runtime.keys
  const throttle =
    (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
    (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
  const steerInput =
    (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) -
    (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
  const handbrake = keys.has('Space')
  const spec = v.spec
  const max = spec.maxSpeed

  v.steer = damp(v.steer, steerInput, 9, dt)
  const speedRatio = clamp(Math.abs(v.speed) / max, 0, 1)
  const dirSign = v.speed < -0.3 ? -1 : 1
  v.heading += v.steer * spec.turn * (0.2 + speedRatio * 0.8) * dirSign * dt * (handbrake ? 0.55 : 1)

  if (throttle > 0) {
    v.speed += spec.accel * dt
  } else if (throttle < 0) {
    if (v.speed > 0.6) v.speed -= spec.brake * dt
    else v.speed -= spec.reverse * dt * 0.6
  } else {
    const drag = 3.5 + Math.abs(v.speed) * 0.16
    v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), drag * dt)
  }
  if (handbrake) {
    v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), 20 * dt)
  }

  v.speed = clamp(v.speed, -spec.reverse, max)

  const fx = Math.sin(v.heading)
  const fz = Math.cos(v.heading)
  v.group.position.x += fx * v.speed * dt
  v.group.position.z += fz * v.speed * dt

  const hit = resolveCollisions(v.group.position, 1.85, runtime.colliders, 0)
  if (hit) {
    runtime.cameraShake = Math.min(1.2, Math.abs(v.speed) * 0.05 + 0.25)
    v.speed *= 0.5
  }

  v.group.rotation.y = v.heading

  const ratio = clamp(Math.abs(v.speed) / max, 0, 1.2)
  v.motion.speed = v.speed
  v.motion.steer = v.steer
  v.motion.brake = throttle < 0 && v.speed > 0.8
  v.motion.pitch = 0
  setEngine(ratio, 1)

  runtime.stats.speed = Math.abs(v.speed)
  runtime.stats.speedMph = Math.abs(v.speed) * 2.23694
  runtime.stats.gear =
    v.speed < -0.4 ? 'R' : v.speed < 0.6 ? 'N' : String(Math.min(5, 1 + Math.floor(ratio * 5)))
  runtime.stats.vehicleName = spec.name
  runtime.stats.vehicleKind = spec.kind
  runtime.stats.inVehicle = true
  runtime.stats.altitude = 0
}

function driveHeli(v, dt) {
  const keys = runtime.keys
  const fwd =
    (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
    (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
  const turn =
    (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) -
    (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
  const vertical =
    (keys.has('Space') ? 1 : 0) -
    (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('ControlLeft') ? 1 : 0)

  const spec = v.spec
  v.heading += turn * 1.4 * dt
  v.speed = damp(v.speed, fwd * spec.maxSpeed * 0.52, 1.9, dt)
  v.vy = damp(v.vy, vertical * 13, 4.5, dt)

  v.group.position.y = clamp(v.group.position.y + v.vy * dt, 0, 170)
  const fx = Math.sin(v.heading)
  const fz = Math.cos(v.heading)
  v.group.position.x += fx * v.speed * dt
  v.group.position.z += fz * v.speed * dt

  const hit = resolveCollisions(
    v.group.position,
    2.2,
    runtime.colliders,
    v.group.position.y,
  )
  if (hit) {
    runtime.cameraShake = Math.min(1.2, Math.abs(v.speed) * 0.06 + 0.2)
    v.speed *= 0.45
  }

  v.group.rotation.y = v.heading
  v.motion.speed = v.speed
  v.motion.bank = turn * 0.7
  v.motion.pitch = fwd * 0.22
  v.motion.brake = false
  const ratio = clamp((Math.abs(v.speed) + Math.abs(v.vy) * 0.4) / spec.maxSpeed, 0, 1.2)
  setEngine(ratio, 0.9)

  runtime.stats.speed = Math.hypot(v.speed, v.vy)
  runtime.stats.speedMph = Math.hypot(v.speed, v.vy) * 2.23694
  runtime.stats.gear = 'H'
  runtime.stats.vehicleName = spec.name
  runtime.stats.vehicleKind = spec.kind
  runtime.stats.inVehicle = true
  runtime.stats.altitude = v.group.position.y
}

function settle(v, dt) {
  v.speed = damp(v.speed, 0, 6, dt)
  v.steer = damp(v.steer, 0, 8, dt)
  v.motion.speed = v.speed
  v.motion.steer = v.steer
  v.motion.brake = false
  v.motion.bank = damp(v.motion.bank || 0, 0, 4, dt)
  v.motion.pitch = damp(v.motion.pitch || 0, 0, 4, dt)
  if (v.kind === 'helicopter' && v.group.position.y > 0) {
    v.vy = 0
    v.group.position.y = Math.max(0, v.group.position.y - dt * 6)
  }
}

function VehiclePhysics() {
  useFrame((state, dt) => {
    if (getState().phase !== 'playing') return
    const p = runtime.player
    const driven = p.inVehicle ? runtime.getVehicle(p.inVehicle) : null

    for (const v of runtime.vehicles.values()) {
      if (!v.group) continue
      if (v === driven) {
        if (v.kind === 'helicopter') driveHeli(v, dt)
        else driveCar(v, dt)
      } else {
        settle(v, dt)
      }
    }

    if (!driven) {
      runtime.stats.speed = 0
      runtime.stats.speedMph = 0
      runtime.stats.gear = 'P'
      runtime.stats.vehicleName = ''
      runtime.stats.vehicleKind = null
      runtime.stats.inVehicle = false
    }
  })
  return null
}

export default function Vehicles() {
  return (
    <>
      {parkedSpots.map((spot) => (
        <VehicleEntity key={spot.id} spot={spot} />
      ))}
      <VehiclePhysics />
    </>
  )
}
