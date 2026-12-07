import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { VEHICLE_TYPES } from './constants'

const geoCache = new Map()
function rbox(w, h, d, r = 0.12, seg = 2) {
  const key = `rb:${w.toFixed(2)}:${h.toFixed(2)}:${d.toFixed(2)}:${r}`
  if (!geoCache.has(key)) geoCache.set(key, new RoundedBoxGeometry(w, h, d, seg, r))
  return geoCache.get(key)
}
function cyl(rt, rb, h, seg = 12) {
  const key = `cy:${rt}:${rb}:${h}:${seg}`
  if (!geoCache.has(key)) geoCache.set(key, new THREE.CylinderGeometry(rt, rb, h, seg))
  return geoCache.get(key)
}
function box(w, h, d) {
  const key = `bx:${w}:${h}:${d}`
  if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(w, h, d))
  return geoCache.get(key)
}

const paintCache = new Map()
function paint(color) {
  if (!paintCache.has(color)) {
    paintCache.set(
      color,
      new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.62,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.25,
      }),
    )
  }
  return paintCache.get(color)
}

const glassMat = new THREE.MeshPhysicalMaterial({
  color: '#0a1118',
  metalness: 0.9,
  roughness: 0.06,
  envMapIntensity: 1.5,
})
const tireMat = new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: 0.92 })
const rimMat = new THREE.MeshStandardMaterial({ color: '#b9bec6', metalness: 0.95, roughness: 0.22 })
const underMat = new THREE.MeshStandardMaterial({ color: '#0d0f11', roughness: 0.9 })
const headMat = new THREE.MeshStandardMaterial({
  color: '#fff6dc',
  emissive: '#fff1c4',
  emissiveIntensity: 2.4,
})
const chromeMat = new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 1, roughness: 0.18 })

export const DEFAULT_MOTION = { speed: 0, steer: 0, brake: false, pitch: 0 }

export function CarModel({ type = 'emperor', color, motion = DEFAULT_MOTION, shadow = true }) {
  const spec = VEHICLE_TYPES[type] || VEHICLE_TYPES.emperor
  const w = spec.width
  const l = spec.length
  const h = spec.height
  const r = spec.wheelRadius || 0.37
  const suv = spec.kind === 'suv'
  const superCar = spec.kind === 'super'
  const sports = spec.kind === 'sports' || superCar
  const police = spec.kind === 'police'
  const taxi = spec.kind === 'taxi'

  const bodyRef = useRef()
  const steerRefs = useRef([])
  const spinRefs = useRef([])
  const redLight = useRef()
  const blueLight = useRef()

  const bodyH = h * (suv ? 0.4 : 0.34)
  const baseY = r + 0.12
  const cabinH = h * (suv ? 0.4 : sports ? 0.3 : 0.34)
  const cabinLen = l * (suv ? 0.6 : sports ? 0.42 : 0.52)
  const cabinZ = suv ? -l * 0.02 : -l * 0.08
  const bodyColor = color || spec.color

  const materials = useMemo(
    () => ({
      paint: paint(bodyColor),
      accent: paint(spec.accent || '#141414'),
      brake: new THREE.MeshStandardMaterial({
        color: '#4d0909',
        emissive: '#ff2b2b',
        emissiveIntensity: 1.1,
      }),
      reverse: new THREE.MeshStandardMaterial({
        color: '#d9d9d1',
        emissive: '#fff8e8',
        emissiveIntensity: 0.25,
      }),
      taxiSign: new THREE.MeshStandardMaterial({
        color: '#f5e9b8',
        emissive: '#ffe27a',
        emissiveIntensity: 1.3,
      }),
    }),
    [bodyColor, spec.accent],
  )

  useFrame((state, dt) => {
    if (!bodyRef.current) return
    const speed = motion.speed || 0
    const steer = motion.steer || 0
    for (const g of spinRefs.current) {
      if (g) g.rotation.x += (speed * dt) / Math.max(0.22, r)
    }
    for (const g of steerRefs.current) {
      if (g) g.rotation.y = steer * 0.52
    }
    const factor = Math.min(1, Math.abs(speed) / 20)
    bodyRef.current.rotation.z = -steer * factor * 0.055
    bodyRef.current.rotation.x = (motion.pitch || 0) * 0.5
    if (materials.brake) {
      materials.brake.emissiveIntensity = motion.brake ? 4 : 1.15
    }
    materials.reverse.emissiveIntensity = speed < -0.6 ? 1.8 : 0.22
    if (police && redLight.current && blueLight.current) {
      const t = state.clock.elapsedTime
      redLight.current.emissiveIntensity = Math.sin(t * 11) > 0 ? 4 : 0.15
      blueLight.current.emissiveIntensity = Math.sin(t * 11) > 0 ? 0.15 : 4
    }
  })

  const wheelWidth = suv ? 0.32 : 0.26
  const wheelGeo = cyl(r, r, wheelWidth, 16)
  const rimGeo = cyl(r * 0.55, r * 0.55, wheelWidth + 0.02, 12)
  const wheelPositions = [
    [-(w / 2 - 0.1), l * 0.31],
    [w / 2 - 0.1, l * 0.31],
    [-(w / 2 - 0.1), -l * 0.31],
    [w / 2 - 0.1, -l * 0.31],
  ]

  return (
    <group>
      <group ref={bodyRef}>
        <mesh
          geometry={rbox(w, bodyH, l, suv ? 0.16 : 0.22, 3)}
          material={materials.paint}
          position={[0, baseY + bodyH / 2, 0]}
          castShadow={shadow}
        />
        <mesh
          geometry={rbox(w * 0.98, 0.16, l * 0.9, 0.05, 2)}
          material={underMat}
          position={[0, baseY - 0.02, 0]}
        />
        <mesh
          geometry={rbox(w * (suv ? 0.82 : 0.8), cabinH, cabinLen, 0.1, 2)}
          material={glassMat}
          position={[0, baseY + bodyH + cabinH / 2 - 0.06, cabinZ]}
          castShadow={shadow}
        />
        <mesh
          geometry={rbox(w * (suv ? 0.74 : 0.66), 0.08, cabinLen * 0.86, 0.04, 2)}
          material={materials.paint}
          position={[0, baseY + bodyH + cabinH - 0.02, cabinZ]}
        />
        {suv && (
          <>
            <mesh geometry={box(0.08, 0.08, cabinLen * 0.9)} material={chromeMat} position={[-(w * 0.38), baseY + bodyH + cabinH + 0.02, cabinZ]} />
            <mesh geometry={box(0.08, 0.08, cabinLen * 0.9)} material={chromeMat} position={[w * 0.38, baseY + bodyH + cabinH + 0.02, cabinZ]} />
          </>
        )}
        {superCar && (
          <>
            <mesh geometry={box(w * 0.72, 0.07, 0.42)} material={materials.paint} position={[0, baseY + bodyH + 0.2, -l * 0.45]} castShadow={shadow} />
            <mesh geometry={box(0.07, 0.24, 0.3)} material={underMat} position={[-(w * 0.28), baseY + bodyH + 0.08, -l * 0.45]} />
            <mesh geometry={box(0.07, 0.24, 0.3)} material={underMat} position={[w * 0.28, baseY + bodyH + 0.08, -l * 0.45]} />
          </>
        )}
        {/* headlights */}
        <mesh geometry={box(0.34, 0.12, 0.05)} material={headMat} position={[-(w * 0.32), baseY + bodyH * 0.62, l / 2 + 0.01]} />
        <mesh geometry={box(0.34, 0.12, 0.05)} material={headMat} position={[w * 0.32, baseY + bodyH * 0.62, l / 2 + 0.01]} />
        {/* tail lights */}
        <mesh geometry={box(0.3, 0.12, 0.05)} material={materials.brake} position={[-(w * 0.32), baseY + bodyH * 0.64, -l / 2 - 0.01]} />
        <mesh geometry={box(0.3, 0.12, 0.05)} material={materials.brake} position={[w * 0.32, baseY + bodyH * 0.64, -l / 2 - 0.01]} />
        <mesh geometry={box(0.22, 0.1, 0.05)} material={materials.reverse} position={[-(w * 0.14), baseY + bodyH * 0.64, -l / 2 - 0.01]} />
        <mesh geometry={box(0.22, 0.1, 0.05)} material={materials.reverse} position={[w * 0.14, baseY + bodyH * 0.64, -l / 2 - 0.01]} />
        {/* mirrors */}
        <mesh geometry={box(0.16, 0.12, 0.26)} material={materials.paint} position={[-(w / 2 + 0.02), baseY + bodyH + 0.06, l * 0.17]} />
        <mesh geometry={box(0.16, 0.12, 0.26)} material={materials.paint} position={[w / 2 + 0.02, baseY + bodyH + 0.06, l * 0.17]} />
        {/* grille / plate */}
        <mesh geometry={box(w * 0.42, 0.14, 0.04)} material={underMat} position={[0, baseY + bodyH * 0.45, l / 2 + 0.02]} />
        <mesh geometry={box(0.5, 0.16, 0.03)} material={chromeMat} position={[0, baseY + bodyH * 0.34, -l / 2 - 0.02]} />
        {police && (
          <>
            <mesh geometry={box(w * 0.9, bodyH * 0.6, 0.05)} material={paint('#eef2f6')} position={[0, baseY + bodyH / 2, l * 0.1]} />
            <mesh geometry={box(1.0, 0.1, 0.3)} material={underMat} position={[0, baseY + bodyH + cabinH + 0.03, cabinZ]} />
            <mesh
              geometry={box(0.34, 0.14, 0.22)}
              position={[-(w * 0.2), baseY + bodyH + cabinH + 0.11, cabinZ]}
              ref={redLight}
              material={new THREE.MeshStandardMaterial({ color: '#5a0d0d', emissive: '#ff1f1f', emissiveIntensity: 2 })}
            />
            <mesh
              geometry={box(0.34, 0.14, 0.22)}
              position={[w * 0.2, baseY + bodyH + cabinH + 0.11, cabinZ]}
              ref={blueLight}
              material={new THREE.MeshStandardMaterial({ color: '#0d1a5a', emissive: '#1f6bff', emissiveIntensity: 2 })}
            />
          </>
        )}
        {taxi && (
          <mesh geometry={box(0.7, 0.22, 0.34)} material={materials.taxiSign} position={[0, baseY + bodyH + cabinH + 0.12, cabinZ]} />
        )}
        {police && <mesh geometry={box(0.32, 0.2, 0.12)} material={chromeMat} position={[0, baseY + bodyH + 0.62, 0]} />}
      </group>

      {wheelPositions.map(([x, z], i) => (
        <group key={i} position={[x, r, z]} ref={(el) => (steerRefs.current[i] = i < 2 ? el : null)}>
          <group ref={(el) => (spinRefs.current[i] = el)}>
            <mesh geometry={wheelGeo} material={tireMat} rotation={[0, 0, Math.PI / 2]} castShadow={shadow} />
            <mesh geometry={rimGeo} material={rimMat} rotation={[0, 0, Math.PI / 2]} />
          </group>
        </group>
      ))}
    </group>
  )
}

export function HelicopterModel({ motion = DEFAULT_MOTION, shadow = true }) {
  const rotor = useRef()
  const tailRotor = useRef()
  const tilt = useRef()

  useFrame((state, dt) => {
    const spin = 34 + Math.abs(motion.speed || 0) * 0.6
    if (rotor.current) rotor.current.rotation.y += spin * dt
    if (tailRotor.current) tailRotor.current.rotation.x += spin * 2.2 * dt
    if (tilt.current) {
      tilt.current.rotation.z = (motion.bank || 0) * 0.25
      tilt.current.rotation.x = (motion.pitch || 0) * 0.18
    }
  })

  return (
    <group>
      <group ref={tilt}>
        <mesh geometry={rbox(2.2, 1.5, 5.8, 0.35, 3)} material={paint('#20262c')} position={[0, 1.7, 0]} castShadow={shadow} />
        <mesh geometry={rbox(1.7, 0.9, 1.7, 0.25, 2)} material={glassMat} position={[0, 2.0, 2.05]} castShadow={shadow} />
        <mesh geometry={rbox(0.55, 0.5, 4.6, 0.12, 2)} material={paint('#20262c')} position={[0, 1.85, -4.7]} castShadow={shadow} />
        <mesh geometry={box(0.16, 1.5, 0.9)} material={paint('#20262c')} position={[0, 2.6, -6.7]} />
        <mesh geometry={box(1.5, 0.12, 0.7)} material={paint('#20262c')} position={[0, 2.2, -6.4]} />
        <mesh geometry={box(2.3, 0.16, 5.6)} material={paint('#d8b40f')} position={[0, 1.45, 0]} />
        <mesh geometry={cyl(0.16, 0.16, 1.1, 8)} material={chromeMat} position={[0, 3.0, 0]} />
        {/* skids */}
        <mesh geometry={cyl(0.07, 0.07, 4.6, 6)} material={chromeMat} position={[-0.9, 0.18, 0.1]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={cyl(0.07, 0.07, 4.6, 6)} material={chromeMat} position={[0.9, 0.18, 0.1]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={box(0.08, 0.7, 0.08)} material={chromeMat} position={[-0.9, 0.55, 1.0]} rotation={[0, 0, -0.25]} />
        <mesh geometry={box(0.08, 0.7, 0.08)} material={chromeMat} position={[0.9, 0.55, 1.0]} rotation={[0, 0, 0.25]} />
        <mesh geometry={box(0.08, 0.7, 0.08)} material={chromeMat} position={[-0.9, 0.55, -1.0]} rotation={[0, 0, -0.25]} />
        <mesh geometry={box(0.08, 0.7, 0.08)} material={chromeMat} position={[0.9, 0.55, -1.0]} rotation={[0, 0, 0.25]} />
        <mesh geometry={box(0.35, 0.14, 0.05)} material={headMat} position={[0, 1.6, 2.9]} />
        <mesh geometry={box(0.16, 0.12, 0.16)} material={new THREE.MeshStandardMaterial({ color: '#401010', emissive: '#ff2222', emissiveIntensity: 3 })} position={[0, 2.9, -6.7]} />
        <mesh ref={tailRotor} position={[0.35, 2.4, -6.8]}>
          <mesh geometry={box(0.05, 0.06, 1.6)} material={underMat} />
        </mesh>
      </group>
      <group ref={rotor} position={[0, 3.65, 0]}>
        <mesh geometry={box(10.5, 0.06, 0.38)} material={underMat} />
        <mesh geometry={box(0.38, 0.06, 10.5)} material={underMat} />
      </group>
    </group>
  )
}

const planeWhite = paint('#e8ecf0')
const planeBlue = paint('#1c4f86')
const planeDark = new THREE.MeshStandardMaterial({ color: '#2a2f36', roughness: 0.5 })

export function AirplaneModel({ scale = 1, motion = null }) {
  const prop = useRef()
  useFrame((state, dt) => {
    if (prop.current) prop.current.rotation.z += 40 * dt
  })
  return (
    <group scale={scale}>
      <mesh geometry={cyl(1.35, 1.15, 26, 18)} material={planeWhite} rotation={[Math.PI / 2, 0, 0]} position={[0, 2.9, 0]} castShadow />
      <mesh geometry={new THREE.ConeGeometry(1.35, 3.2, 18)} material={planeWhite} rotation={[-Math.PI / 2, 0, 0]} position={[0, 2.9, 14.6]} />
      <mesh geometry={box(10.2, 0.3, 2.0)} material={planeWhite} position={[0, 2.9, -11.6]} />
      <mesh geometry={box(30, 0.28, 3.4)} material={planeWhite} position={[0, 2.7, 0.8]} castShadow />
      <mesh geometry={box(0.3, 4.5, 3.6)} material={planeWhite} position={[0, 4.8, -11.4]} />
      <mesh geometry={box(0.32, 0.4, 20)} material={planeBlue} position={[1.36, 2.9, 0]} />
      <mesh geometry={box(0.32, 0.4, 20)} material={planeBlue} position={[-1.36, 2.9, 0]} />
      <mesh geometry={box(0.34, 0.5, 17)} material={planeDark} position={[1.36, 3.4, 1]} />
      <mesh geometry={box(0.34, 0.5, 17)} material={planeDark} position={[-1.36, 3.4, 1]} />
      <mesh geometry={cyl(0.7, 0.6, 3.2, 12)} material={planeDark} position={[-5, 1.9, 2.2]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={cyl(0.7, 0.6, 3.2, 12)} material={planeDark} position={[5, 1.9, 2.2]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={box(0.25, 0.7, 0.7)} material={planeWhite} position={[0, 2.0, -13.1]} />
      <mesh ref={prop} position={[0, 2.9, 16.2]}>
        <mesh geometry={box(0.16, 3.6, 0.12)} material={planeDark} />
        <mesh geometry={box(3.6, 0.16, 0.12)} material={planeDark} />
      </mesh>
      <mesh geometry={box(0.4, 0.2, 0.4)} material={new THREE.MeshStandardMaterial({ color: '#401010', emissive: '#ff2222', emissiveIntensity: 3 })} position={[0, 5.9, -11.4]} />
    </group>
  )
}
