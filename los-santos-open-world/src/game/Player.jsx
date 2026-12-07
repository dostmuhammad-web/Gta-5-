import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { HumanModel } from './HumanModel'
import { PLAYER_START } from './constants'
import {
  addActionHandler, cycleCamera, runtime,
} from '../systems/runtime'
import { getState, notify } from '../systems/store'
import { clamp, damp, dampAngle } from '../systems/helpers'
import { resolveCollisions } from '../systems/physics'
import { playBlip, startEngine, stopEngine } from '../systems/audio'

const PLAYER_PALETTE = {
  shirt: '#1f2a38',
  pants: '#151a21',
  skin: '#d3a179',
  hair: '#241811',
  shoes: '#0b0b0c',
}

const WALK_SPEED = 3.6
const RUN_SPEED = 6.6
const GRAVITY = 18
const JUMP_VELOCITY = 5.8
const PLAYER_RADIUS = 0.48

function nearestEnterable() {
  return runtime.nearestDrivable(runtime.player.pos, 6.2)
}

export default function Player() {
  const group = useRef()
  const motion = useMemo(() => ({ speed: 0, phase: Math.random() * 6, phone: false }), [])

  useEffect(() => {
    const p = runtime.player
    p.pos.set(PLAYER_START.x, 0, PLAYER_START.z)
    p.yaw = PLAYER_START.yaw
    p.camYaw = 0
    p.camPitch = 0.2

    const off = addActionHandler((action) => {
      if (action === 'enterExit') toggleVehicle()
      else if (action === 'camera') {
        const mode = cycleCamera()
        runtime.playerCamInit = false
        if (mode === 'first') notify('First person', 'info', 1200)
        else if (mode === 'cinematic') notify('Cinematic camera', 'info', 1200)
        else notify('Third person', 'info', 1200)
        playBlip(720, 0.05)
      }
    })
    return off
  }, [])

  useFrame((state, dt) => {
    const p = runtime.player
    const phase = getState().phase
    const keys = runtime.keys
    const groupObj = group.current
    if (!groupObj) return

    if (phase === 'playing') {
      if (p.inVehicle) {
        const v = runtime.getVehicle(p.inVehicle)
        if (!v) {
          p.inVehicle = null
          p.hidden = false
        } else {
          p.pos.x = v.group.position.x
          p.pos.z = v.group.position.z
          p.pos.y = 0
          p.vel.set(0, 0, 0)
          p.speed = Math.abs(v.speed || 0)
          p.moving = p.speed > 0.4
          p.stamina = clamp(p.stamina + dt * 14, 0, p.maxStamina)
        }
      } else {
        updateOnFoot(p, keys, dt)
      }

      p.health = clamp(p.health + dt * 0.6, 0, 100)

      if (!p.inVehicle) {
        const near = nearestEnterable()
        if (near) {
          runtime.stats.prompt = `E — Enter ${near.spec.name}`
        } else {
          runtime.stats.prompt = ''
        }
      } else {
        const v = runtime.getVehicle(p.inVehicle)
        runtime.stats.prompt = v
          ? v.kind === 'helicopter'
            ? 'E — Exit  ·  SPACE rise  ·  SHIFT descend'
            : 'E — Exit vehicle'
          : ''
      }
    }

    motion.speed = p.hidden ? 0 : p.speed / 3.2
    motion.phone = false
    groupObj.position.set(p.pos.x, p.pos.y, p.pos.z)
    groupObj.rotation.y = p.yaw
    groupObj.visible = !p.hidden && p.mode !== 'first'

    runtime.stats.health = p.health
    runtime.stats.stamina = p.stamina
    runtime.stats.maxStamina = p.maxStamina
    runtime.stats.inVehicle = !!p.inVehicle
    runtime.stats.camMode = p.mode
  })

  return (
    <group ref={group} position={[PLAYER_START.x, 0, PLAYER_START.z]}>
      <HumanModel palette={PLAYER_PALETTE} motion={motion} scale={0.88} castShadow />
    </group>
  )
}

function updateOnFoot(p, keys, dt) {
  const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
  const side = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
  const wantsSprint = keys.has('ShiftLeft') || keys.has('ShiftRight')

  const cy = p.camYaw
  const fx = Math.sin(cy)
  const fz = -Math.cos(cy)
  const rx = Math.cos(cy)
  const rz = Math.sin(cy)

  let dx = fx * fwd + rx * side
  let dz = fz * fwd + rz * side
  const len = Math.hypot(dx, dz)
  if (len > 1e-4) {
    dx /= len
    dz /= len
  }

  const sprinting = wantsSprint && p.stamina > 1 && len > 0
  const targetSpeed = len > 0 ? (sprinting ? RUN_SPEED : WALK_SPEED) : 0
  const accel = p.onGround ? 11 : 3.5

  p.vel.x = damp(p.vel.x, dx * targetSpeed, accel, dt)
  p.vel.z = damp(p.vel.z, dz * targetSpeed, accel, dt)

  p.pos.x += p.vel.x * dt
  p.pos.z += p.vel.z * dt

  if (sprinting) p.stamina = clamp(p.stamina - dt * 18, 0, p.maxStamina)
  else p.stamina = clamp(p.stamina + dt * (p.moving ? 7 : 13), 0, p.maxStamina)

  if (p.pos.y <= 0.001 && keys.has('Space') && p.onGround) {
    p.vel.y = JUMP_VELOCITY
    p.onGround = false
    playBlip(300, 0.04)
  }
  p.vel.y -= GRAVITY * dt
  p.pos.y += p.vel.y * dt
  if (p.pos.y <= 0) {
    p.pos.y = 0
    p.vel.y = 0
    p.onGround = true
  }

  resolveCollisions(p.pos, PLAYER_RADIUS, runtime.colliders, p.pos.y)

  const hSpeed = Math.hypot(p.vel.x, p.vel.z)
  p.speed = hSpeed
  p.sprinting = sprinting
  p.moving = hSpeed > 0.35
  p.walkPhase += hSpeed * dt * 1.4
  if (hSpeed > 0.4) {
    p.yaw = dampAngle(p.yaw, Math.atan2(p.vel.x, p.vel.z), 13, dt)
  }
}

function toggleVehicle() {
  const p = runtime.player
  if (p.inVehicle) {
    const v = runtime.getVehicle(p.inVehicle)
    if (v) {
      if (v.kind === 'helicopter' && v.group.position.y > 6) {
        notify('Land the helicopter before exiting.', 'warn', 2200)
        return
      }
      const rightX = -Math.cos(v.heading)
      const rightZ = Math.sin(v.heading)
      const out = { x: v.group.position.x + rightX * 2.6, z: v.group.position.z + rightZ * 2.6 }
      const p2 = { x: out.x, z: out.z }
      resolveCollisions(p2, 0.6, runtime.colliders, 0)
      p.pos.set(p2.x, 0, p2.z)
      p.vel.set(0, 0, 0)
      p.yaw = v.heading
      p.camYaw = Math.PI - v.heading
      p.camPitch = 0.2
      v.driver = null
      v.speed *= 0.15
      v.steer = 0
    }
    p.inVehicle = null
    p.hidden = false
    p.mode = 'third'
    stopEngine()
    runtime.playerCamInit = false
    playBlip(420, 0.06)
    notify('On foot', 'info', 1200)
    return
  }

  const v = nearestEnterable()
  if (!v) {
    notify('No vehicle nearby.', 'warn', 1500)
    return
  }
  p.inVehicle = v.id
  p.hidden = true
  p.mode = 'third'
  p.pos.x = v.group.position.x
  p.pos.z = v.group.position.z
  p.pos.y = 0
  p.camYaw = Math.PI - v.heading
  p.camPitch = 0.22
  p.vel.set(0, 0, 0)
  v.driver = 'player'
  runtime.playerCamInit = false
  startEngine()
  playBlip(680, 0.07)
  notify(`Entered ${v.spec.name}`, 'success', 1800)
}
