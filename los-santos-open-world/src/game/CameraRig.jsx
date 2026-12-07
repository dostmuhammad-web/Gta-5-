import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { consumeMouse, runtime } from '../systems/runtime'
import { getState } from '../systems/store'
import { clamp, damp, dampAngle } from '../systems/helpers'

const desired = new THREE.Vector3()
const target = new THREE.Vector3()
const shake = new THREE.Vector3()

export function CameraRig() {
  const { camera } = useThree()
  const ready = useRef(false)
  const fov = useRef(60)

  useFrame((state, dt) => {
    const st = getState()
    if (st.phase === 'intro') {
      ready.current = false
      return
    }

    const p = runtime.player
    const look = consumeMouse()
    if (st.phase === 'playing') {
      if (look.dx || look.dy) {
        const sens = st.settings.sensitivity
        p.camYaw += look.dx * sens * 0.0022
        p.camPitch = clamp(p.camPitch + look.dy * sens * 0.0018, -0.22, 1.18)
        p.lastLook = state.clock.elapsedTime
      }
    }

    const v = p.inVehicle ? runtime.getVehicle(p.inVehicle) : null
    let focusX
    let focusY
    let focusZ

    if (v) {
      focusX = v.group.position.x
      focusY = v.group.position.y + (v.kind === 'helicopter' ? 2.3 : 1.05)
      focusZ = v.group.position.z

      const sinceLook = state.clock.elapsedTime - (p.lastLook ?? -10)
      if (st.phase === 'playing' && sinceLook > 0.9) {
        p.camYaw = dampAngle(p.camYaw, Math.PI - v.heading, 2.4, dt)
      }
    } else {
      focusX = p.pos.x
      focusY = p.pos.y + 1.45
      focusZ = p.pos.z
    }

    const mode = p.mode
    const yaw = p.camYaw
    const pitch = p.camPitch
    let targetFov

    if (mode === 'cinematic') {
      const t = state.clock.elapsedTime * 0.24
      const radius = v ? 15 : 9
      desired.set(
        focusX + Math.cos(t) * radius,
        focusY + 4.5 + Math.sin(t * 0.7) * 1.6,
        focusZ + Math.sin(t) * radius,
      )
      target.set(focusX, focusY - 0.1, focusZ)
      targetFov = 52
    } else if (mode === 'first') {
      const cp = Math.cos(pitch * 0.55)
      const fx = Math.sin(yaw) * cp
      const fz = -Math.cos(yaw) * cp
      const fy = -Math.sin(pitch * 0.55)
      const eyeY = focusY + (v ? 0.32 : 0.42)
      desired.set(focusX - fx * 0.12, eyeY, focusZ - fz * 0.12)
      target.set(focusX + fx * 12, eyeY + fy * 12, focusZ + fz * 12)
      targetFov = v ? 72 : 70
    } else {
      const dist = v ? (v.kind === 'helicopter' ? 15 : 7.6 + Math.abs(v.speed) * 0.03) : 5.1
      const cp = Math.cos(pitch)
      const sp = Math.sin(pitch)
      const fx = Math.sin(yaw)
      const fz = -Math.cos(yaw)
      desired.set(
        focusX - fx * cp * dist,
        focusY + sp * dist + 0.35,
        focusZ - fz * cp * dist,
      )
      target.set(focusX + fx * 3.5, focusY - 0.12, focusZ + fz * 3.5)
      targetFov = v ? 64 + Math.min(14, Math.abs(v.speed) * 0.2) : 62
    }

    const sh = runtime.cameraShake
    if (sh > 0.002) {
      shake.set(
        (Math.random() - 0.5) * sh * 1.6,
        (Math.random() - 0.5) * sh * 1.6,
        (Math.random() - 0.5) * sh * 1.6,
      )
      desired.add(shake)
      target.addScaledVector(shake, 0.35)
      runtime.cameraShake = Math.max(0, sh - dt * 2.4)
    }

    if (!ready.current || !runtime.playerCamInit) {
      camera.position.copy(desired)
      runtime.playerCamInit = true
      ready.current = true
      fov.current = targetFov
    } else {
      const lambda = mode === 'first' ? 22 : 11
      camera.position.lerp(desired, 1 - Math.exp(-lambda * dt))
    }

    if (camera.position.y < 0.55) camera.position.y = 0.55
    camera.lookAt(target)

    fov.current = damp(fov.current, targetFov, 3.2, dt)
    if (Math.abs(camera.fov - fov.current) > 0.01) {
      camera.fov = fov.current
      camera.updateProjectionMatrix()
    }
  })

  return null
}
