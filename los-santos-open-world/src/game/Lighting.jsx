import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Sky, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { runtime } from '../systems/runtime'
import { getState } from '../systems/store'
import { sunDirection, daylight, clockString } from '../systems/environment'
import { districtName } from './cityData'
import { cloudTexture, moonTexture } from './textures'
import { smoothstep, clamp } from '../systems/helpers'

const tmpDir = new THREE.Vector3()
const tmpDir2 = new THREE.Vector3()
const tmpColor = new THREE.Color()
const cWarm = new THREE.Color('#ff9a5a')
const cDay = new THREE.Color('#fff3e2')
const cMoon = new THREE.Color('#a8c2f0')
const cNightSky = new THREE.Color('#1c2c47')
const cDaySky = new THREE.Color('#cfe4f7')
const cRainSky = new THREE.Color('#5d6874')
const cFogDay = new THREE.Color('#b8cfe2')
const cFogNight = new THREE.Color('#0a1220')
const cFogSunset = new THREE.Color('#d9a077')
const cFogRain = new THREE.Color('#5b6670')

function buildStars() {
  const count = 950
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2
    const y = Math.random() * 0.9 + 0.1
    const r = Math.sqrt(1 - y * y)
    positions[i * 3] = Math.cos(theta) * r * 850
    positions[i * 3 + 1] = y * 750
    positions[i * 3 + 2] = Math.sin(theta) * r * 850
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const mat = new THREE.PointsMaterial({
    color: '#dfe9ff', size: 2.4, transparent: true, opacity: 0, depthWrite: false, fog: false,
    sizeAttenuation: true,
  })
  return new THREE.Points(geo, mat)
}

function buildClouds() {
  const tex = cloudTexture()
  const mat = new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, opacity: 0.5, color: '#ffffff', fog: false,
  })
  const sprites = []
  for (let i = 0; i < 16; i++) {
    const sprite = new THREE.Sprite(mat)
    sprite.position.set(
      -650 + Math.random() * 1300,
      150 + Math.random() * 150,
      -650 + Math.random() * 1300,
    )
    const s = 120 + Math.random() * 190
    sprite.scale.set(s * 1.8, s, 1)
    sprites.push(sprite)
  }
  return { sprites, mat }
}

function buildRain() {
  const count = 1300
  const positions = new Float32Array(count * 2 * 3)
  const drops = []
  for (let i = 0; i < count; i++) {
    drops.push({
      x: (Math.random() - 0.5) * 110,
      y: Math.random() * 48,
      z: (Math.random() - 0.5) * 110,
      len: 0.7 + Math.random() * 1.1,
    })
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const mat = new THREE.LineBasicMaterial({
    color: '#b9d4e6', transparent: true, opacity: 0.38, depthWrite: false,
  })
  const lines = new THREE.LineSegments(geo, mat)
  lines.frustumCulled = false
  return { lines, drops, geo, mat }
}

export function Atmosphere() {
  const sun = useRef()
  const target = useRef()
  const hemi = useRef()
  const ambient = useRef()
  const { scene, gl } = useThree()
  const [skySun, setSkySun] = useState([400, 500, 200])

  const stars = useMemo(() => buildStars(), [])
  const cloudData = useMemo(() => buildClouds(), [])
  const rainData = useMemo(() => buildRain(), [])
  const cloudGroup = useMemo(() => {
    const g = new THREE.Group()
    cloudData.sprites.forEach((s) => g.add(s))
    return g
  }, [cloudData])
  const starGroup = useMemo(() => {
    const g = new THREE.Group()
    g.add(stars)
    return g
  }, [stars])
  const moon = useMemo(() => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: moonTexture(), transparent: true, depthWrite: false, opacity: 0, fog: false,
      }),
    )
    sprite.scale.set(80, 80, 1)
    return sprite
  }, [])

  useEffect(() => {
    scene.fog = new THREE.FogExp2('#b8cfe2', 0.0017)
    const id = setInterval(() => {
      const d = sunDirection(runtime.time)
      setSkySun([d.x * 1200, d.y * 1200, d.z * 1200])
    }, 1300)
    return () => clearInterval(id)
  }, [scene])

  useFrame((state, dt) => {
    const phase = getState().phase
    if (phase !== 'paused') {
      runtime.time = (runtime.time + dt / 45) % 24
    }
    const time = runtime.time
    const d = sunDirection(time, tmpDir)
    const day = daylight(time)
    const night = 1 - day
    const ele = d.y
    const weather = getState().settings.weather
    const rain = weather === 'clear' ? 0 : weather === 'rain' ? 0.62 : 1
    const player = runtime.player.pos

    if (weather === 'storm' && Math.random() < dt * 0.09) runtime.lightning = 1
    runtime.lightning = Math.max(0, runtime.lightning - dt * 2.8)
    const flash = runtime.lightning

    runtime.stats.clock = clockString(time)
    runtime.stats.district = districtName(player.x, player.z)

    const usingMoon = ele < 0.015
    const lightDir = usingMoon ? tmpDir2.copy(d).multiplyScalar(-1) : d
    let lx = player.x + lightDir.x * 280
    let ly = player.y + lightDir.y * 280
    let lz = player.z + lightDir.z * 280
    if (ly < 25) ly = 25
    sun.current.position.set(lx, ly, lz)
    target.current.position.set(player.x, 0, player.z)
    target.current.updateMatrixWorld()

    if (usingMoon) {
      sun.current.color.copy(cMoon)
      sun.current.intensity = 0.34 * (1 - rain * 0.5) + flash * 3
    } else {
      const horizon = 1 - smoothstep(0.04, 0.42, ele)
      tmpColor.copy(cDay).lerp(cWarm, horizon * 0.9)
      sun.current.color.copy(tmpColor)
      sun.current.intensity = (0.45 + day * 2.6) * (1 - rain * 0.55) + flash * 3.2
    }
    sun.current.castShadow = getState().settings.shadows

    hemi.current.intensity = (0.14 + day * 0.6) * (1 - rain * 0.4) + flash * 1.4
    hemi.current.color.copy(cNightSky).lerp(cDaySky, day).lerp(cRainSky, rain * 0.7)
    hemi.current.groundColor.set('#3a3127').multiplyScalar(0.4 + day * 0.6)
    ambient.current.intensity = 0.09 + day * 0.14 + flash * 0.8

    // fog
    const fog = scene.fog
    fog.color.copy(cFogNight).lerp(cFogDay, day)
    if (ele > 0 && ele < 0.4) fog.color.lerp(cFogSunset, (1 - smoothstep(0.06, 0.4, ele)) * 0.45)
    fog.color.lerp(cFogRain, rain * 0.75)
    if (flash > 0.1) fog.color.lerp(tmpColor.set('#c9d9ee'), flash * 0.35)
    fog.density = 0.0015 + rain * 0.0045 + night * 0.0004

    gl.toneMappingExposure = 1.0 + night * 0.22

    // stars & moon
    starGroup.position.set(player.x, 0, player.z)
    stars.material.opacity = night * 0.9 * (1 - rain * 0.85)
    moon.position.set(player.x - d.x * 900, Math.max(120, -d.y * 800), player.z - d.z * 900)
    moon.material.opacity = night * (1 - rain * 0.7)
    moon.visible = usingMoon

    // clouds
    cloudData.mat.opacity = (0.22 + day * 0.4) * (1 - rain * 0.35)
    cloudData.mat.color.set('#ffffff').lerp(tmpColor.set('#5d6874'), rain * 0.8).multiplyScalar(0.55 + day * 0.55)
    for (const s of cloudData.sprites) {
      s.position.x += dt * (1.3 + rain * 4)
      if (s.position.x > 700) s.position.x = -700
    }
    cloudGroup.position.set(player.x, 0, player.z)

    // rain
    rainData.lines.visible = rain > 0.05
    if (rainData.lines.visible) {
      rainData.lines.position.set(player.x, 0, player.z)
      rainData.mat.opacity = 0.22 + rain * 0.25
      const p = rainData.geo.attributes.position.array
      const fall = 28 + rain * 18
      const wind = 1.5 + rain * 4
      for (let i = 0; i < rainData.drops.length; i++) {
        const dr = rainData.drops[i]
        dr.y -= fall * dt
        dr.x += wind * dt
        if (dr.y < 0) {
          dr.y = 48
          dr.x = (Math.random() - 0.5) * 110
          dr.z = (Math.random() - 0.5) * 110
        }
        if (dr.x > 55) dr.x = -55
        const o = i * 6
        p[o] = dr.x
        p[o + 1] = dr.y
        p[o + 2] = dr.z
        p[o + 3] = dr.x + 0.25
        p[o + 4] = dr.y - dr.len * 1.6
        p[o + 5] = dr.z
      }
      rainData.geo.attributes.position.needsUpdate = true
    }
  })

  return (
    <>
      <Sky
        distance={4500}
        sunPosition={skySun}
        turbidity={5.5}
        rayleigh={1.6}
        mieCoefficient={0.004}
        mieDirectionalG={0.85}
      />
      <hemisphereLight ref={hemi} args={['#cfe4f7', '#3a3127', 0.5]} />
      <ambientLight ref={ambient} intensity={0.18} />
      <directionalLight
        ref={sun}
        position={[300, 300, 120]}
        intensity={2.5}
        color="#fff3e2"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-150}
        shadow-camera-right={150}
        shadow-camera-top={150}
        shadow-camera-bottom={-150}
        shadow-camera-near={40}
        shadow-camera-far={700}
        shadow-bias={-0.0004}
        shadow-normalBias={0.45}
      >
        <object3D ref={target} attach="target" />
      </directionalLight>

      <primitive object={starGroup} />
      <primitive object={moon} />
      <primitive object={cloudGroup} />
      <primitive object={rainData.lines} />

      <Environment resolution={64} frames={1} background={false}>
        <Lightformer form="rect" intensity={2.2} color="#fff8ea" scale={[120, 60, 1]} position={[0, 80, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        <Lightformer form="rect" intensity={0.8} color="#ffd6a1" scale={[60, 40, 1]} position={[120, 30, 80]} rotation={[0, -Math.PI / 3, 0]} />
        <Lightformer form="rect" intensity={0.6} color="#9dc4ff" scale={[60, 40, 1]} position={[-120, 25, -80]} rotation={[0, Math.PI / 3, 0]} />
        <Lightformer form="circle" intensity={0.5} color="#ffffff" scale={[40, 40, 1]} position={[0, -40, 0]} rotation={[Math.PI / 2, 0, 0]} />
      </Environment>
    </>
  )
}

export function IntroCamera() {
  const { camera } = useThree()
  useFrame((state) => {
    if (getState().phase !== 'intro') return
    runtime.playerCamInit = false
    const t = state.clock.elapsedTime
    const a = 0.6 + t * 0.035
    camera.position.set(Math.cos(a) * 190, 72 + Math.sin(t * 0.25) * 10, Math.sin(a) * 190)
    camera.lookAt(0, 30, 0)
    camera.fov = 55
    camera.updateProjectionMatrix()
  })
  return null
}
