import * as THREE from 'three'
import { smoothstep } from './helpers'

export function sunElevation(time) {
  const a = ((time - 6) / 12) * Math.PI
  return Math.sin(a)
}

export function sunDirection(time, target = new THREE.Vector3()) {
  const a = ((time - 6) / 12) * Math.PI
  return target.set(Math.cos(a) * 0.82, Math.sin(a), 0.36).normalize()
}

export function daylight(time) {
  return smoothstep(-0.1, 0.22, sunElevation(time))
}

export function lightPhase(time) {
  return (time / 0.334) % 2 < 1 ? 'EW' : 'NS'
}

export function isGreen(axis, time) {
  const p = lightPhase(time)
  return axis === 'x' ? p === 'EW' : p === 'NS'
}

export function clockString(time) {
  const h = Math.floor(time) % 24
  const m = Math.floor((time % 1) * 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function isWet(weather) {
  return weather === 'rain' || weather === 'storm'
}
