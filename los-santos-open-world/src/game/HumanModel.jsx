import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const geoCache = new Map()
function capsule(radius, length) {
  const key = `cap:${radius}:${length}`
  if (!geoCache.has(key)) geoCache.set(key, new THREE.CapsuleGeometry(radius, length, 6, 12))
  return geoCache.get(key)
}
function sphereSegments(r, w = 16, h = 12) {
  const key = `sp:${r}:${w}:${h}`
  if (!geoCache.has(key)) geoCache.set(key, new THREE.SphereGeometry(r, w, h))
  return geoCache.get(key)
}
function boxG(w, h, d) {
  const key = `b:${w}:${h}:${d}`
  if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d))
  return geoCache.get(key)
}

const matCache = new Map()
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts)
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color,
        roughness: opts.roughness ?? 0.82,
        metalness: opts.metalness ?? 0.05,
      }),
    )
  }
  return matCache.get(key)
}

export function HumanModel({ palette, motion, scale = 1, castShadow = false }) {
  const root = useRef()
  const hips = useRef()
  const torso = useRef()
  const head = useRef()
  const armL = useRef()
  const armR = useRef()
  const legL = useRef()
  const legR = useRef()

  const m = useMemo(
    () => ({
      shirt: mat(palette.shirt),
      pants: mat(palette.pants),
      skin: mat(palette.skin, { roughness: 0.68 }),
      hair: mat(palette.hair, { roughness: 0.9 }),
      shoes: mat(palette.shoes, { roughness: 0.7 }),
      dark: mat('#101214', { roughness: 0.5 }),
    }),
    [palette],
  )

  useFrame((state, dt) => {
    if (!root.current) return
    const speed = motion?.speed ?? 0
    motion.phase = (motion.phase || 0) + speed * dt * 4.6
    const amp = Math.min(1, speed * 1.6)
    const swing = Math.sin(motion.phase) * amp
    const swing2 = Math.sin(motion.phase + Math.PI) * amp
    const t = state.clock.elapsedTime
    if (legL.current) legL.current.rotation.x = swing * 0.68
    if (legR.current) legR.current.rotation.x = swing2 * 0.68
    if (armL.current) {
      if (motion.phone) armL.current.rotation.x = -1.95 + Math.sin(t * 0.8) * 0.05
      else armL.current.rotation.x = swing2 * 0.6
      armL.current.rotation.z = 0.06
    }
    if (armR.current) {
      armR.current.rotation.x = motion.phone ? -0.2 : swing * 0.6
      armR.current.rotation.z = -0.06
    }
    if (hips.current) hips.current.position.y = 0.3 + Math.abs(Math.sin(motion.phase)) * 0.045 * amp
    if (torso.current) {
      torso.current.rotation.y = Math.sin(motion.phase) * 0.045 * amp
      torso.current.rotation.x = amp * 0.05
    }
    if (head.current) head.current.rotation.y = Math.sin(t * 0.35 + motion.phase * 0.15) * 0.12
    if (root.current) {
      root.current.position.y = Math.abs(Math.sin(motion.phase)) * 0.035 * amp
    }
  })

  const skin = m.skin
  const hairLong = palette.longHair

  return (
    <group ref={root} scale={scale}>
      <group ref={hips}>
        {/* legs */}
        <group position={[-0.12, 0.48, 0]} ref={legL}>
          <mesh geometry={capsule(0.085, 0.62)} material={m.pants} position={[0, -0.38, 0]} />
          <mesh geometry={boxG(0.16, 0.09, 0.3)} material={m.shoes} position={[0, -0.78, 0.06]} />
        </group>
        <group position={[0.12, 0.48, 0]} ref={legR}>
          <mesh geometry={capsule(0.085, 0.62)} material={m.pants} position={[0, -0.38, 0]} />
          <mesh geometry={boxG(0.16, 0.09, 0.3)} material={m.shoes} position={[0, -0.78, 0.06]} />
        </group>

        {/* torso */}
        <group ref={torso} position={[0, 0.6, 0]}>
          <mesh geometry={capsule(0.22, 0.42)} material={m.shirt} scale={[1.25, 1, 0.82]} position={[0, 0.38, 0]} castShadow={castShadow} />
          <mesh geometry={capsule(0.2, 0.1)} material={m.pants} scale={[1.15, 1, 0.85]} position={[0, 0.02, 0]} />
          {/* arms */}
          <group position={[-0.32, 0.58, 0]} ref={armL}>
            <mesh geometry={capsule(0.07, 0.5)} material={m.shirt} position={[0, -0.28, 0]} />
            <mesh geometry={capsule(0.055, 0.18)} material={skin} position={[0, -0.62, 0]} />
          </group>
          <group position={[0.32, 0.58, 0]} ref={armR}>
            <mesh geometry={capsule(0.07, 0.5)} material={m.shirt} position={[0, -0.28, 0]} />
            <mesh geometry={capsule(0.055, 0.18)} material={skin} position={[0, -0.62, 0]} />
          </group>
          {/* neck + head */}
          <group ref={head} position={[0, 0.94, 0]}>
            <mesh geometry={capsule(0.045, 0.06)} material={skin} position={[0, -0.1, 0]} />
            <mesh geometry={sphereSegments(0.16, 18, 14)} material={skin} position={[0, 0.08, 0]} castShadow={castShadow} />
            <mesh geometry={sphereSegments(0.166, 16, 12)} material={m.hair} position={[0, 0.12, -0.015]} scale={[1, 0.86, 1]} />
            {hairLong && (
              <mesh geometry={boxG(0.26, 0.3, 0.12)} material={m.hair} position={[0, -0.02, -0.13]} />
            )}
            <mesh geometry={boxG(0.22, 0.05, 0.06)} material={m.dark} position={[0, 0.075, 0.145]} />
            <mesh geometry={boxG(0.06, 0.1, 0.05)} material={skin} position={[0, 0.005, 0.17]} />
          </group>
        </group>
      </group>
    </group>
  )
}
