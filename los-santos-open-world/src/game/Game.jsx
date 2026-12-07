import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { Atmosphere, IntroCamera } from './Lighting'
import City from './City'
import Vehicles from './Vehicles'
import Traffic from './Traffic'
import Pedestrians from './Pedestrians'
import AirTraffic from './AirTraffic'
import Player from './Player'
import { MissionSystem, MissionBeacon, Interactables } from './Mission'
import { CameraRig } from './CameraRig'

export default function Game() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 60, 140], fov: 55, near: 0.15, far: 2800 }}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1
        gl.outputColorSpace = THREE.SRGBColorSpace
      }}
      className="game-canvas"
    >
      <Suspense fallback={null}>
        <Atmosphere />
        <IntroCamera />
        <CameraRig />
        <City />
        <Vehicles />
        <Traffic />
        <Pedestrians />
        <AirTraffic />
        <Player />
        <MissionSystem />
        <MissionBeacon />
        <Interactables />
        <EffectComposer multisampling={4} disableNormalPass>
          <Bloom
            intensity={0.5}
            luminanceThreshold={0.85}
            luminanceSmoothing={0.3}
            mipmapBlur
          />
          <Vignette eskil={false} offset={0.24} darkness={0.62} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  )
}
