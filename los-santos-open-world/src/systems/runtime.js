import * as THREE from 'three'
import { PLAYER_START } from '../game/constants'

// Central mutable game runtime. React renders the UI, but the 60fps simulation
// reads and writes this object directly (no per-frame React re-renders).
export const runtime = {
  keys: new Set(),
  actionHandlers: new Set(),
  mouseDX: 0,
  mouseDY: 0,
  pointerLocked: false,
  started: false,

  time: 17.35, // in-game hours
  timeScale: 1, // one hour of game time per 45 real seconds
  lightning: 0,

  cameraShake: 0,

  player: {
    pos: new THREE.Vector3(PLAYER_START.x, 0, PLAYER_START.z),
    vel: new THREE.Vector3(),
    yaw: PLAYER_START.yaw,
    camYaw: 0,
    camPitch: 0.22,
    mode: 'third', // third | first | cinematic
    inVehicle: null,
    health: 100,
    stamina: 100,
    maxStamina: 100,
    speed: 0,
    moving: false,
    sprinting: false,
    onGround: true,
    jumpTime: 0,
    walkPhase: 0,
    hidden: false,
  },

  vehicles: new Map(), // id -> vehicle record (drivable + traffic)
  mission: null,
  interactables: [],
  colliders: [],
  landmarks: [],

  stats: {
    speed: 0,
    speedMph: 0,
    gear: 'P',
    inVehicle: false,
    vehicleName: '',
    vehicleKind: null,
    prompt: '',
    interact: '',
    health: 100,
    stamina: 100,
    maxStamina: 100,
    clock: '17:21',
    district: 'Downtown Los Santos',
    camMode: 'third',
    missionName: '',
    missionArea: '',
  },

  registerVehicle(record) {
    runtime.vehicles.set(record.id, record)
  },
  unregisterVehicle(id) {
    runtime.vehicles.delete(id)
  },
  getVehicle(id) {
    return runtime.vehicles.get(id) || null
  },
  nearestDrivable(pos, maxDist = 5, excludeId = null) {
    let best = null
    let bestDist = maxDist
    for (const v of runtime.vehicles.values()) {
      if (v.driver || v.id === excludeId) continue
      const dx = v.group.position.x - pos.x
      const dz = v.group.position.z - pos.z
      const d = Math.sqrt(dx * dx + dz * dz)
      if (d < bestDist) {
        bestDist = d
        best = v
      }
    }
    return best
  },
}

export function emitAction(name) {
  runtime.actionHandlers.forEach((fn) => fn(name))
}

export function addActionHandler(fn) {
  runtime.actionHandlers.add(fn)
  return () => runtime.actionHandlers.delete(fn)
}

export function consumeMouse() {
  const dx = runtime.mouseDX
  const dy = runtime.mouseDY
  runtime.mouseDX = 0
  runtime.mouseDY = 0
  return { dx, dy }
}

export const CAMERA_MODES = ['third', 'first', 'cinematic']

export function cycleCamera() {
  const modes = CAMERA_MODES
  const current = runtime.player.mode
  const next = modes[(modes.indexOf(current) + 1) % modes.length]
  runtime.player.mode = next
  runtime.stats.camMode = next
  return next
}
