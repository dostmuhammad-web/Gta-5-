import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MISSIONS, INTERACTABLES } from './cityData'
import { runtime, addActionHandler } from '../systems/runtime'
import {
  addMoney, getState, notify, setMaxStamina, spendMoney,
} from '../systems/store'
import { playBlip } from '../systems/audio'

export function MissionSystem() {
  useEffect(() => {
    runtime.interactables = INTERACTABLES
  }, [])

  useFrame(() => {
    const st = getState()
    if (st.phase !== 'playing') return

    const idx = st.missionIndex % MISSIONS.length
    if (!runtime.mission || runtime.mission.index !== idx) {
      const m = MISSIONS[idx]
      runtime.mission = { ...m, index: idx }
      runtime.stats.missionName = m.name
      runtime.stats.missionArea = m.district
    }

    const m = runtime.mission
    const p = runtime.player.pos
    const d = Math.hypot(p.x - m.x, p.z - m.z)
    runtime.stats.missionDistance = d

    if (d < 6.5) {
      addMoney(m.reward)
      notify(`Mission complete — ${m.name} +$${m.reward}`, 'mission', 5200)
      playBlip(920, 0.12)
      setTimeout(() => playBlip(1180, 0.14), 130)
      setMissionIndex((idx + 1) % MISSIONS.length)
      runtime.mission = null
      runtime.stats.missionName = ''
      runtime.stats.missionArea = ''
    }
  })

  return null
}

export function MissionBeacon() {
  const group = useRef()
  const spin = useRef()
  const diamond = useRef()
  const ringMat = useRef()
  const beamMat = useRef()

  useFrame((state, dt) => {
    const m = runtime.mission
    const g = group.current
    if (!g) return
    g.visible = !!m && getState().phase !== 'intro'
    if (!m) return
    const t = state.clock.elapsedTime
    g.position.set(m.x, 0.08, m.z)
    if (spin.current) spin.current.rotation.y += dt * 0.7
    if (diamond.current) {
      diamond.current.position.y = 2.7 + Math.sin(t * 2.2) * 0.45
      diamond.current.rotation.y += dt * 1.6
    }
    if (ringMat.current) ringMat.current.opacity = 0.5 + Math.sin(t * 3) * 0.22
    if (beamMat.current) beamMat.current.opacity = 0.1 + Math.sin(t * 2.4) * 0.04 + 0.06
  })

  return (
    <group ref={group} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[5.6, 6.5, 56]} />
        <meshBasicMaterial
          ref={ringMat}
          color="#ffd24a"
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group ref={spin}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.35, 0]}>
          <torusGeometry args={[5.1, 0.14, 8, 64]} />
          <meshBasicMaterial
            color="#ffe38a"
            transparent
            opacity={0.75}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
      <mesh position={[0, 15, 0]}>
        <cylinderGeometry args={[3.0, 4.4, 30, 24, 1, true]} />
        <meshBasicMaterial
          ref={beamMat}
          color="#ffcf4d"
          transparent
          opacity={0.15}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={diamond} position={[0, 2.7, 0]}>
        <octahedronGeometry args={[0.85, 0]} />
        <meshStandardMaterial
          color="#ffe066"
          emissive="#ffb300"
          emissiveIntensity={2.4}
          metalness={0.4}
          roughness={0.25}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

function nearestInteractable() {
  const p = runtime.player.pos
  let best = null
  let bestD = Infinity
  for (const it of INTERACTABLES) {
    const d = Math.hypot(p.x - it.x, p.z - it.z)
    if (d < it.r && d < bestD) {
      bestD = d
      best = it
    }
  }
  return best
}

export function Interactables() {
  useEffect(() => {
    const off = addActionHandler((action) => {
      if (action !== 'interact') return
      if (getState().phase !== 'playing') return
      const it = nearestInteractable()
      if (!it) {
        notify('Nothing to interact with here.', 'warn', 1400)
        return
      }
      if (it.type === 'heal') {
        const p = runtime.player
        if (p.health >= 99) {
          notify('You are already at full health.', 'info', 1600)
          return
        }
        if (!spendMoney(it.cost)) {
          notify('Not enough cash for treatment.', 'warn', 1800)
          return
        }
        p.health = 100
        runtime.stats.health = 100
        playBlip(880, 0.1)
        notify(`Treated at ${it.name}`, 'success', 2200)
      } else if (it.type === 'gym') {
        if (!spendMoney(it.cost)) {
          notify('Not enough cash for a session.', 'warn', 1800)
          return
        }
        const next = Math.min(200, getState().maxStamina + 20)
        setMaxStamina(next)
        runtime.player.maxStamina = next
        runtime.player.stamina = next
        playBlip(620, 0.1)
        notify(`Stamina max increased to ${next}`, 'success', 2400)
      }
    })
    return off
  }, [])

  useFrame(() => {
    const st = getState()
    if (st.phase !== 'playing') {
      runtime.stats.interact = ''
      return
    }
    const it = nearestInteractable()
    runtime.stats.interact = it ? it.label : ''
    runtime.stats.interactName = it ? it.name : ''
  })

  return null
}
