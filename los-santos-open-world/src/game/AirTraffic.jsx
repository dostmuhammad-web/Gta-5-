import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { HelicopterModel, AirplaneModel } from './models'
import { airTraffic } from './cityData'
import { getState } from '../systems/store'

export default function AirTraffic() {
  const craft = useMemo(
    () =>
      airTraffic.map((a, i) => ({
        ...a,
        id: i,
        group: null,
        motion: { speed: 16, steer: 0, brake: false, pitch: 0, bank: 0.15 },
      })),
    [],
  )

  useFrame((state) => {
    if (getState().phase === 'paused') return
    const t = state.clock.elapsedTime
    for (const a of craft) {
      const angle = a.phase + t * a.speed
      const x = a.cx + Math.cos(angle) * a.radius
      const z = a.cz + Math.sin(angle) * a.radius
      const y = a.height + Math.sin(angle * 2.3 + a.id) * 3
      if (a.group) {
        a.group.position.set(x, y, z)
        a.group.rotation.y = -angle + (a.speed < 0 ? Math.PI : 0)
      }
      if (a.motion) {
        a.motion.bank = Math.sin(angle * 1.7) * 0.18
        a.motion.pitch = 0.06
      }
    }
  })

  return (
    <>
      {craft.map((a) => (
        <group key={a.id} ref={(el) => (a.group = el)}>
          {a.type === 'helicopter' ? (
            <HelicopterModel motion={a.motion} shadow={false} />
          ) : (
            <AirplaneModel scale={1.05} />
          )}
        </group>
      ))}
    </>
  )
}
