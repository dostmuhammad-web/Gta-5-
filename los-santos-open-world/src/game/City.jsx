import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  buildings, blocks, treeData, props, signs, colliders, mountains, extraRoads,
} from './cityData'
import { WORLD } from './constants'
import {
  asphaltTexture, sidewalkTexture, concreteTexture, grassTexture, sandTexture,
  stuccoTexture, facadeTextures, billboardTexture, logoTexture, helipadTexture,
} from './textures'
import { AirplaneModel } from './models'
import { runtime } from '../systems/runtime'
import { getState } from '../systems/store'
import { daylight, lightPhase, isWet } from '../systems/environment'

const LINES = WORLD.lines

function addColor(geo, hex) {
  const color = new THREE.Color(hex)
  const count = geo.attributes.position.count
  const arr = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    arr[i * 3] = color.r
    arr[i * 3 + 1] = color.g
    arr[i * 3 + 2] = color.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3))
}

function scaleBoxUV(geo, w, h, d, tile = 12, plainRoof = false) {
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4)
    const u = uv.getX(i)
    const v = uv.getY(i)
    if (face === 2 || face === 3) {
      if (plainRoof) uv.setXY(i, 0.5, 0.995)
      else uv.setXY(i, ((u * w) / tile) % 1, ((v * d) / tile) % 1)
    } else {
      const horiz = face === 0 || face === 1 ? d : w
      uv.setXY(i, u * (horiz / tile), v * (h / tile))
    }
  }
  uv.needsUpdate = true
}

function planeGeo(w, d, tile = 10, y = 0, x = 0, z = 0) {
  const g = new THREE.PlaneGeometry(w, d)
  g.rotateX(-Math.PI / 2)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile)
  }
  g.translate(x, y, z)
  return g
}

function addMesh(parent, geo, material, pos = [0, 0, 0], rot = [0, 0, 0], cast = true, receive = true) {
  const mesh = new THREE.Mesh(geo, material)
  mesh.position.set(pos[0], pos[1], pos[2])
  mesh.rotation.set(rot[0], rot[1], rot[2])
  mesh.castShadow = cast
  mesh.receiveShadow = receive
  parent.add(mesh)
  return mesh
}

function addMerged(parent, geos, material, cast = true, receive = true) {
  if (!geos.length) return null
  const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos, false)
  if (!geo) return null
  const mesh = new THREE.Mesh(geo, material)
  mesh.castShadow = cast
  mesh.receiveShadow = receive
  parent.add(mesh)
  return mesh
}

function buildCity() {
  const group = new THREE.Group()
  const materials = {}
  const dynamic = {}

  const tAsphalt = asphaltTexture()
  const tSidewalk = sidewalkTexture()
  const tConcrete = concreteTexture()
  const tGrass = grassTexture()
  const tSand = sandTexture()
  const tStucco = stuccoTexture()
  const glassTex = facadeTextures('glass')
  const concreteTex = facadeTextures('concrete')
  const brickTex = facadeTextures('brick')

  materials.road = new THREE.MeshStandardMaterial({
    map: tAsphalt, color: '#d6d8dc', roughness: 0.72, metalness: 0.18, envMapIntensity: 0.55,
  })
  materials.sidewalk = new THREE.MeshStandardMaterial({ map: tSidewalk, roughness: 0.9 })
  materials.concrete = new THREE.MeshStandardMaterial({ map: tConcrete, roughness: 0.92 })
  materials.grass = new THREE.MeshStandardMaterial({ map: tGrass, roughness: 1 })
  materials.sand = new THREE.MeshStandardMaterial({ map: tSand, roughness: 1 })
  materials.desert = new THREE.MeshStandardMaterial({ map: tSand, color: '#a2937a', roughness: 1 })
  materials.stucco = new THREE.MeshStandardMaterial({ map: tStucco, vertexColors: true, roughness: 0.88 })
  materials.glassBuild = new THREE.MeshStandardMaterial({
    map: glassTex.map, emissiveMap: glassTex.emissive, emissive: '#ffcf9a', emissiveIntensity: 0.1,
    vertexColors: true, metalness: 0.62, roughness: 0.14, envMapIntensity: 1.35,
  })
  materials.concreteBuild = new THREE.MeshStandardMaterial({
    map: concreteTex.map, emissiveMap: concreteTex.emissive, emissive: '#ffcf9a', emissiveIntensity: 0.1,
    vertexColors: true, roughness: 0.78, metalness: 0.06, envMapIntensity: 0.4,
  })
  materials.brickBuild = new THREE.MeshStandardMaterial({
    map: brickTex.map, emissiveMap: brickTex.emissive, emissive: '#ffd6a2', emissiveIntensity: 0.1,
    vertexColors: true, roughness: 0.9, metalness: 0.03, envMapIntensity: 0.3,
  })
  materials.roof = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })
  materials.detail = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4 })
  materials.houseGlass = new THREE.MeshStandardMaterial({ color: '#101c26', metalness: 0.8, roughness: 0.08, envMapIntensity: 1.2 })
  materials.door = new THREE.MeshStandardMaterial({ color: '#3c2a1c', roughness: 0.7 })
  materials.markWhite = new THREE.MeshStandardMaterial({ color: '#e8e6dc', roughness: 0.55 })
  materials.markYellow = new THREE.MeshStandardMaterial({ color: '#d9a72e', roughness: 0.6 })
  materials.darkMetal = new THREE.MeshStandardMaterial({ color: '#262a2e', metalness: 0.7, roughness: 0.42 })
  materials.wood = new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.85 })
  materials.stone = new THREE.MeshStandardMaterial({ color: '#9a9384', roughness: 0.85 })
  materials.red = new THREE.MeshBasicMaterial({ color: '#d12222' })
  materials.water = new THREE.MeshStandardMaterial({
    color: '#17455f', roughness: 0.08, metalness: 0.35, envMapIntensity: 1.6,
  })
  materials.foam = new THREE.MeshBasicMaterial({ color: '#e8f4f8', transparent: true, opacity: 0.35, depthWrite: false })
  materials.lampHead = new THREE.MeshStandardMaterial({ color: '#efeadf', emissive: '#ffd9a0', emissiveIntensity: 0 })
  materials.glassLogoMat = new THREE.MeshBasicMaterial({ color: '#b9d6e6', roughness: 0.1, metalness: 0.9 })
  materials.ferrisBulb = new THREE.MeshBasicMaterial({ color: '#ffe9a8' })
  materials.tyre = new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: 0.9 })

  // ---------- TERRAIN ----------
  const terrain = new THREE.Mesh(planeGeo(2400, 2400, 40, -0.08), materials.desert)
  terrain.receiveShadow = true
  group.add(terrain)

  // ---------- ROADS ----------
  const roadGeos = []
  for (const L of LINES) {
    roadGeos.push(planeGeo(18, 548, 9, 0.02, L, 0))
    roadGeos.push(planeGeo(548, 18, 9, 0.026, 0, L))
  }
  for (const r of extraRoads) roadGeos.push(planeGeo(r.w, r.d, 9, 0.024, r.x, r.z))
  const roadMesh = addMerged(group, roadGeos, materials.road, false, true)
  if (roadMesh) roadMesh.material = materials.road

  // ---------- CITY BLOCKS (sidewalks + lots) ----------
  const sidewalkGeos = []
  const groundGeos = { grass: [], concrete: [], asphalt: [], sand: [] }
  for (const b of blocks) {
    const g = new THREE.BoxGeometry(70, 0.16, 70)
    scaleBoxUV(g, 70, 0.16, 70, 4)
    g.translate(b.x, 0.08, b.z)
    sidewalkGeos.push(g)

    let groundMat = 'concrete'
    if (b.type === 'park' || b.type === 'residential') groundMat = 'grass'
    else if (b.type === 'parking') groundMat = 'asphalt'
    else if (b.type === 'beachfront') groundMat = 'sand'
    const tile = groundMat === 'grass' ? 12 : groundMat === 'asphalt' ? 9 : 8
    groundGeos[groundMat].push(planeGeo(62, 62, tile, 0.165, b.x, b.z))
  }
  addMerged(group, sidewalkGeos, materials.sidewalk, false, true)
  addMerged(group, groundGeos.grass, materials.grass, false, true)
  addMerged(group, groundGeos.concrete, materials.concrete, false, true)
  addMerged(group, groundGeos.asphalt, materials.road, false, true)
  addMerged(group, groundGeos.sand, materials.sand, false, true)

  // ---------- BEACH + SEA ----------
  addMesh(group, planeGeo(195, 1040, 14, 0.01, 382.5, 0), materials.sand, [0, 0, 0], [0, 0, 0], false, true)
  addMesh(group, planeGeo(1000, 1800, 40, -0.28, 980, 0), materials.water, [0, 0, 0], [0, 0, 0], false, true)
  const foam = new THREE.Mesh(planeGeo(7, 1800, 10, -0.18, 480, 0), materials.foam)
  group.add(foam)
  dynamic.foam = foam

  // pier + ferris wheel (off the beach, visual landmark)
  const pierGeos = []
  const pierPlank = new THREE.BoxGeometry(10, 0.35, 0.9)
  for (let x = 472; x < 648; x += 1.1) {
    const gp = pierPlank.clone()
    gp.translate(x, 1.5, 92)
    pierGeos.push(gp)
  }
  addMerged(group, pierGeos, materials.wood, false, false)
  const postGeo = new THREE.CylinderGeometry(0.18, 0.22, 7, 6)
  for (let x = 476; x < 648; x += 12) {
    addMesh(group, postGeo, materials.wood, [x, -1.4, 87], [0, 0, 0], false, false)
    addMesh(group, postGeo, materials.wood, [x, -1.4, 97], [0, 0, 0], false, false)
  }

  const wheel = new THREE.Group()
  wheel.position.set(610, 0, 92)
  addMesh(wheel, new THREE.BoxGeometry(2.5, 18, 2.5), materials.darkMetal, [-6, 9, 0])
  addMesh(wheel, new THREE.BoxGeometry(2.5, 18, 2.5), materials.darkMetal, [6, 9, 0])
  const wheelHead = new THREE.Group()
  wheelHead.position.set(0, 20, 0)
  wheelHead.rotation.y = Math.PI / 2
  const rim = new THREE.Mesh(new THREE.TorusGeometry(15, 0.3, 8, 48), materials.ferrisBulb)
  wheelHead.add(rim)
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 4, 10), materials.darkMetal)
  axle.rotation.y = Math.PI / 2
  wheelHead.add(axle)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 15, 0.16), materials.darkMetal)
    spoke.position.set(0, Math.cos(a) * 7.5, Math.sin(a) * 7.5)
    spoke.rotation.x = -a
    wheelHead.add(spoke)
    const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.9), materials.markWhite)
    gondola.position.set(0, Math.cos(a) * 15.4, Math.sin(a) * 15.4)
    gondola.rotation.x = -a
    wheelHead.add(gondola)
  }
  wheel.add(wheelHead)
  group.add(wheel)
  dynamic.ferris = wheelHead

  // yachts
  for (const [x, z, rot] of [[585, 120, 0.4], [640, -180, -0.7]]) {
    const yacht = new THREE.Group()
    yacht.position.set(x, -0.1, z)
    yacht.rotation.y = rot
    addMesh(yacht, new THREE.BoxGeometry(7, 1.8, 18), materials.markWhite, [0, 0.6, 0], [0, 0, 0], false, false)
    addMesh(yacht, new THREE.ConeGeometry(3.5, 5, 4), materials.markWhite, [0, 1.0, 11.5], [Math.PI / 2, Math.PI / 4, 0], false, false)
    addMesh(yacht, new THREE.BoxGeometry(5.4, 1.5, 9), materials.markWhite, [0, 2.1, -2], [0, 0, 0], false, false)
    addMesh(yacht, new THREE.BoxGeometry(5.6, 0.7, 6), materials.glassLogoMat, [0, 2.8, -2.4], [0, 0, 0], false, false)
    addMesh(yacht, new THREE.BoxGeometry(0.1, 1.6, 2), materials.darkMetal, [0, 3.6, -5], [0, 0, 0], false, false)
    group.add(yacht)
  }

  // ---------- BUILDINGS ----------
  const bg = { glass: [], concrete: [], brick: [], house: [], detail: [], roof: [], houseGlass: [], door: [] }
  const tmpColor = new THREE.Color()
  for (const b of buildings) {
    if (b.kind === 'house') {
      const wall = new THREE.BoxGeometry(b.w, b.h, b.d)
      scaleBoxUV(wall, b.w, b.h, b.d, 10, true)
      addColor(wall, b.color)
      wall.translate(b.x, 0.16 + b.h / 2, b.z)
      bg.house.push(wall)

      const roofG = new THREE.ConeGeometry(1, 1, 4)
      roofG.rotateY(Math.PI / 4)
      roofG.scale((b.w + 0.7) / Math.SQRT2, b.roofH, (b.d + 0.7) / Math.SQRT2)
      tmpColor.set(b.color).multiplyScalar(0.45)
      addColor(roofG, `#${tmpColor.getHexString()}`)
      roofG.translate(b.x, 0.16 + b.h + b.roofH / 2, b.z)
      bg.roof.push(roofG)

      for (const dir of [1, -1]) {
        for (const off of [-b.w * 0.24, b.w * 0.24]) {
          const wg = new THREE.BoxGeometry(1.05, 1.15, 0.09)
          wg.translate(b.x + off, 1.8, b.z + dir * (b.d / 2 + 0.02))
          bg.houseGlass.push(wg)
        }
      }
      const door = new THREE.BoxGeometry(1.1, 2.1, 0.1)
      door.translate(b.x, 1.2, b.z + b.d / 2 + 0.02)
      bg.door.push(door)
      const chimney = new THREE.BoxGeometry(0.55, 1.4, 0.55)
      addColor(chimney, '#4b3a2e')
      chimney.translate(b.x + b.w * 0.22, 0.16 + b.h + b.roofH * 0.7, b.z - b.d * 0.12)
      bg.detail.push(chimney)
    } else {
      const g = new THREE.BoxGeometry(b.w, b.h, b.d)
      const tile = b.kind === 'glass' ? 12 : b.kind === 'brick' ? 11 : 12
      scaleBoxUV(g, b.w, b.h, b.d, tile, true)
      addColor(g, b.color)
      g.translate(b.x, (b.base || 0) + 0.16 + b.h / 2, b.z)
      if (bg[b.kind]) bg[b.kind].push(g)
    }
  }
  addMerged(group, bg.glass, materials.glassBuild, true, true)
  addMerged(group, bg.concrete, materials.concreteBuild, true, true)
  addMerged(group, bg.brick, materials.brickBuild, true, true)
  addMerged(group, bg.house, materials.stucco, true, true)
  addMerged(group, bg.roof, materials.roof, true, true)
  addMerged(group, bg.detail, materials.detail, true, true)
  addMerged(group, bg.houseGlass, materials.houseGlass, false, false)
  addMerged(group, bg.door, materials.door, false, false)

  // ---------- ROAD MARKINGS ----------
  const white = []
  const yellow = []
  const segBounds = [-274, ...LINES, 274]
  const segments = []
  for (let k = 0; k < segBounds.length - 1; k++) {
    const a = k === 0 ? segBounds[0] : segBounds[k] + 10
    const b = k === segBounds.length - 2 ? segBounds[k + 1] : segBounds[k + 1] - 10
    if (b - a > 4) segments.push([a, b])
  }

  for (const L of LINES) {
    // horizontal road (runs along x at z = L)
    for (const [a, b] of segments) {
      const len = b - a
      const mid = (a + b) / 2
      yellow.push(planeGeo(len, 0.13, 1, 0.045, mid, L - 0.22))
      yellow.push(planeGeo(len, 0.13, 1, 0.046, mid, L + 0.22))
      for (const off of [-4.6, 4.6]) {
        for (let x = a + 1; x < b - 2; x += 6) {
          white.push(planeGeo(Math.min(2.8, b - x), 0.11, 1, 0.045, x + 1.2, L + off))
        }
      }
    }
    // vertical road
    for (const [a, b] of segments) {
      const len = b - a
      const mid = (a + b) / 2
      yellow.push(planeGeo(0.13, len, 1, 0.047, L - 0.22, mid))
      yellow.push(planeGeo(0.13, len, 1, 0.047, L + 0.22, mid))
      for (const off of [-4.6, 4.6]) {
        for (let z = a + 1; z < b - 2; z += 6) {
          white.push(planeGeo(0.11, Math.min(2.8, b - z), 1, 0.047, L + off, z + 1.2))
        }
      }
    }
  }

  // crosswalks
  for (const Lx of LINES) {
    for (const Lz of LINES) {
      for (const s of [-11.4, 11.4]) {
        for (let x = Lx - 8.4; x <= Lx + 8.4; x += 2.4) {
          white.push(planeGeo(1.15, 3.6, 1, 0.05, x, Lz + s))
        }
        for (let z = Lz - 8.4; z <= Lz + 8.4; z += 2.4) {
          white.push(planeGeo(3.6, 1.15, 1, 0.051, Lx + s, z))
        }
      }
    }
  }

  // ---------- STREET LAMPS ----------
  const lampPoleGeo = new THREE.CylinderGeometry(0.09, 0.15, 6.4, 6)
  const lampHeadGeo = new THREE.BoxGeometry(1.6, 0.2, 0.52)
  const poleTransforms = []
  const headTransforms = []
  for (const L of LINES) {
    for (const s of [-1, 1]) {
      for (let p = -252; p <= 252; p += 34) {
        if (Math.abs(((p % 88) + 88) % 88) < 16) continue
        poleTransforms.push({ x: L + s * 10.2, z: p, rot: 0 })
        headTransforms.push({ x: L + s * (10.2 - 0.85), z: p, rot: 0 })
        poleTransforms.push({ x: p, z: L + s * 10.2, rot: Math.PI / 2 })
        headTransforms.push({ x: p, z: L + s * (10.2 - 0.85), rot: Math.PI / 2 })
      }
    }
  }
  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, materials.darkMetal, poleTransforms.length)
  const lampHeads = new THREE.InstancedMesh(lampHeadGeo, materials.lampHead, headTransforms.length)
  const dummy = new THREE.Object3D()
  poleTransforms.forEach((t, i) => {
    dummy.position.set(t.x, 3.2, t.z)
    dummy.rotation.set(0, t.rot, 0)
    dummy.updateMatrix()
    lampPoles.setMatrixAt(i, dummy.matrix)
  })
  headTransforms.forEach((t, i) => {
    dummy.position.set(t.x, 6.4, t.z)
    dummy.rotation.set(0, t.rot, 0)
    dummy.updateMatrix()
    lampHeads.setMatrixAt(i, dummy.matrix)
  })
  lampPoles.castShadow = false
  lampHeads.castShadow = false
  group.add(lampPoles, lampHeads)

  // ---------- TRAFFIC LIGHTS ----------
  const ewMat = new THREE.MeshStandardMaterial({ color: '#101214', emissive: '#33dd66', emissiveIntensity: 2.4 })
  const nsMat = new THREE.MeshStandardMaterial({ color: '#101214', emissive: '#ee3b30', emissiveIntensity: 2.4 })
  materials.trafficEW = ewMat
  materials.trafficNS = nsMat
  const signalGeo = new THREE.BoxGeometry(0.5, 1.1, 0.5)
  const signalPositions = []
  for (const Lx of LINES) {
    for (const Lz of LINES) {
      signalPositions.push({ x: Lx + 10.4, z: Lz + 9.5 })
    }
  }
  const sigEW = new THREE.InstancedMesh(signalGeo, ewMat, signalPositions.length)
  const sigNS = new THREE.InstancedMesh(signalGeo, nsMat, signalPositions.length)
  const sigPoleGeo = new THREE.CylinderGeometry(0.1, 0.13, 5.6, 5)
  const sigPoles = new THREE.InstancedMesh(sigPoleGeo, materials.darkMetal, signalPositions.length)
  signalPositions.forEach((p, i) => {
    dummy.position.set(p.x, 5.6, p.z)
    dummy.rotation.set(0, 0, 0)
    dummy.updateMatrix()
    sigEW.setMatrixAt(i, dummy.matrix)
    dummy.position.set(p.x - 1.0, 5.6, p.z + 0.9)
    dummy.updateMatrix()
    sigNS.setMatrixAt(i, dummy.matrix)
    dummy.position.set(p.x, 2.8, p.z)
    dummy.updateMatrix()
    sigPoles.setMatrixAt(i, dummy.matrix)
  })
  group.add(sigEW, sigNS, sigPoles)
  dynamic.signals = { ewMat, nsMat }

  // ---------- TREES ----------
  const trunkGeoPalm = new THREE.CylinderGeometry(0.16, 0.3, 7, 7)
  trunkGeoPalm.translate(0, 3.5, 0)
  const frondGeos = []
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 9; i++) {
      const fg = new THREE.BoxGeometry(0.42, 0.06, 2.5)
      fg.translate(0, 0, 1.2)
      fg.rotateX(-0.32 - layer * 0.22)
      fg.rotateY((i / 9) * Math.PI * 2 + layer * 0.3)
      fg.translate(0, 7 + layer * 0.25, 0)
      frondGeos.push(fg)
    }
  }
  const crownGeoPalm = mergeGeometries(frondGeos, false)
  const palmMat = new THREE.MeshStandardMaterial({ color: '#3f6b30', roughness: 0.86, side: THREE.DoubleSide })
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: '#7a5b3a', roughness: 0.95 })
  const palms = treeData.filter((t) => t.type === 'palm')
  const oakData = treeData.filter((t) => t.type === 'oak')

  const palmTrunks = new THREE.InstancedMesh(trunkGeoPalm, palmTrunkMat, palms.length)
  const palmCrowns = new THREE.InstancedMesh(crownGeoPalm, palmMat, palms.length)
  palms.forEach((t, i) => {
    dummy.position.set(t.x, 0, t.z)
    dummy.rotation.set(0, t.rot, 0)
    dummy.scale.set(t.s, t.s, t.s)
    dummy.updateMatrix()
    palmTrunks.setMatrixAt(i, dummy.matrix)
    palmCrowns.setMatrixAt(i, dummy.matrix)
  })
  palmTrunks.castShadow = true
  palmCrowns.castShadow = true
  group.add(palmTrunks, palmCrowns)

  const trunkGeoOak = new THREE.CylinderGeometry(0.24, 0.4, 3.8, 7)
  trunkGeoOak.translate(0, 1.9, 0)
  const blobGeos = []
  const blobs = [
    [0, 4.8, 0, 2.5], [1.4, 4.2, 0.8, 1.8], [-1.4, 4.4, -0.5, 1.7], [0.3, 5.9, -0.7, 1.5],
  ]
  for (const [x, y, z, r] of blobs) {
    const bg2 = new THREE.IcosahedronGeometry(r, 2)
    bg2.translate(x, y, z)
    blobGeos.push(bg2)
  }
  const crownGeoOak = mergeGeometries(blobGeos, false)
  const oakMat = new THREE.MeshStandardMaterial({ color: '#43632f', roughness: 0.9 })
  const oakTrunkMat = new THREE.MeshStandardMaterial({ color: '#5a4632', roughness: 0.95 })
  const oakTrunks = new THREE.InstancedMesh(trunkGeoOak, oakTrunkMat, oakData.length)
  const oakCrowns = new THREE.InstancedMesh(crownGeoOak, oakMat, oakData.length)
  const c = new THREE.Color()
  oakData.forEach((t, i) => {
    dummy.position.set(t.x, 0, t.z)
    dummy.rotation.set(0, t.rot, 0)
    dummy.scale.set(t.s, t.s, t.s)
    dummy.updateMatrix()
    oakTrunks.setMatrixAt(i, dummy.matrix)
    oakCrowns.setMatrixAt(i, dummy.matrix)
    c.setHSL(0.27 + Math.sin(i) * 0.02, 0.34, 0.24 + Math.cos(i * 1.7) * 0.04)
    oakCrowns.setColorAt(i, c)
  })
  if (oakCrowns.instanceColor) oakCrowns.instanceColor.needsUpdate = true
  oakTrunks.castShadow = true
  oakCrowns.castShadow = true
  group.add(oakTrunks, oakCrowns)

  // ---------- MOUNTAINS ----------
  const mtnGeos = []
  for (let k = 0; k < 2; k++) {
    const mg = new THREE.IcosahedronGeometry(1, 3)
    const pos = mg.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const n = 1 + 0.16 * Math.sin(x * 6.1 + k * 3) + 0.12 * Math.cos(z * 5.2 + x * 3) + 0.08 * Math.sin(y * 8)
      pos.setXYZ(i, x * n, Math.max(-0.25, y * n), z * n)
    }
    mg.computeVertexNormals()
    mtnGeos.push(mg)
  }
  const mtnMat = new THREE.MeshStandardMaterial({ color: '#8d7d64', roughness: 1, flatShading: true })
  mountains.forEach((m, i) => {
    const mesh = new THREE.Mesh(mtnGeos[i % 2], mtnMat)
    mesh.position.set(m.x, -2, m.z)
    mesh.scale.set(m.sx, m.h, m.sz)
    mesh.rotation.y = m.rot
    group.add(mesh)
  })

  // ---------- PROPS ----------
  const signBoard = (text, sub, x, y, z, w, h, rot, color) => {
    const tex = billboardTexture(text, sub, '#08131f', '#f4f7fa', color)
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    addMesh(group, new THREE.PlaneGeometry(w, h), mat, [x, y, z], [0, rot, 0], false, false)
    const postMat = materials.darkMetal
    const postGeo = new THREE.BoxGeometry(0.35, Math.max(1, y - h / 2), 0.35)
    const dirX = Math.cos(rot)
    const dirZ = -Math.sin(rot)
    addMesh(group, postGeo, postMat, [x - dirX * w * 0.33, Math.max(1, y - h / 2) / 2, z - dirZ * w * 0.33], [0, rot, 0], false, false)
    addMesh(group, postGeo, postMat, [x + dirX * w * 0.33, Math.max(1, y - h / 2) / 2, z + dirZ * w * 0.33], [0, rot, 0], false, false)
  }

  for (const s of signs) {
    if (s.type === 'billboard') {
      signBoard(s.text, s.sub, s.x, s.y, s.z, s.w, s.h, s.rot, s.color)
    } else if (s.type === 'logo') {
      const mat = new THREE.MeshBasicMaterial({
        map: logoTexture(s.text, s.color), transparent: true, side: THREE.DoubleSide,
        depthWrite: false, toneMapped: false,
      })
      addMesh(group, new THREE.PlaneGeometry(s.w, s.h), mat, [s.x, s.y, s.z], [0, s.rot, 0], false, false)
    }
  }

  for (const p of props) {
    if (p.type === 'slab') {
      const mat = p.mat === 'concrete' ? materials.concrete : materials.road
      addMesh(group, planeGeo(p.w, p.d, p.mat === 'concrete' ? 8 : 9, 0.03, p.x, p.z), mat, [0, 0, 0], [0, 0, 0], false, true)
    } else if (p.type === 'runway') {
      addMesh(group, planeGeo(p.w, p.d, 9, 0.05, p.x, p.z), materials.road, [0, 0, 0], [0, 0, 0], false, true)
      for (let x = -p.w / 2 + 12; x < p.w / 2 - 12; x += 26) {
        white.push(planeGeo(14, 0.7, 1, 0.06, p.x + x, p.z))
      }
      for (const off of [-p.d / 2 + 1.6, p.d / 2 - 1.6]) {
        white.push(planeGeo(p.w - 8, 0.5, 1, 0.06, p.x, p.z + off))
      }
    } else if (p.type === 'taxiway') {
      addMesh(group, planeGeo(p.w, p.d, 9, 0.048, p.x, p.z), materials.road, [0, 0, 0], [0, 0, 0], false, true)
      yellow.push(planeGeo(p.w - 10, 0.4, 1, 0.06, p.x, p.z))
    } else if (p.type === 'apron') {
      addMesh(group, planeGeo(p.w, p.d, 8, 0.046, p.x, p.z), materials.concrete, [0, 0, 0], [0, 0, 0], false, true)
    } else if (p.type === 'helipad') {
      const mat = new THREE.MeshBasicMaterial({ map: helipadTexture(), transparent: true, depthWrite: false })
      addMesh(group, new THREE.CircleGeometry(7, 32), mat, [p.x, 0.07, p.z], [-Math.PI / 2, 0, 0], false, false)
    } else if (p.type === 'fountain') {
      addMesh(group, new THREE.CylinderGeometry(p.r, p.r + 0.3, 0.7, 24), materials.stone, [p.x, 0.5, p.z], [0, 0, 0], true, true)
      addMesh(group, new THREE.CircleGeometry(p.r - 0.6, 24), materials.water, [p.x, 0.88, p.z], [-Math.PI / 2, 0, 0], false, false)
      addMesh(group, new THREE.CylinderGeometry(0.35, 0.55, 2.2, 10), materials.stone, [p.x, 1.6, p.z])
      addMesh(group, new THREE.CylinderGeometry(1.4, 0.9, 0.3, 14), materials.stone, [p.x, 2.7, p.z])
      addMesh(group, new THREE.ConeGeometry(0.35, 1.7, 8), materials.foam, [p.x, 3.5, p.z], [0, 0, 0], false, false)
    } else if (p.type === 'bench') {
      const bench = new THREE.Group()
      bench.position.set(p.x, 0.16, p.z)
      bench.rotation.y = p.rot
      addMesh(bench, new THREE.BoxGeometry(2.1, 0.12, 0.55), materials.wood, [0, 0.48, 0])
      addMesh(bench, new THREE.BoxGeometry(2.1, 0.55, 0.1), materials.wood, [0, 0.8, -0.26])
      addMesh(bench, new THREE.BoxGeometry(0.1, 0.48, 0.5), materials.darkMetal, [-0.85, 0.24, 0])
      addMesh(bench, new THREE.BoxGeometry(0.1, 0.48, 0.5), materials.darkMetal, [0.85, 0.24, 0])
      group.add(bench)
    } else if (p.type === 'canopy') {
      addMesh(group, new THREE.BoxGeometry(p.w, 0.7, p.d), materials.markWhite, [p.x, p.y, p.z])
      for (const [dx, dz] of [[-p.w / 2 + 1.2, -p.d / 2 + 1.2], [p.w / 2 - 1.2, -p.d / 2 + 1.2], [-p.w / 2 + 1.2, p.d / 2 - 1.2], [p.w / 2 - 1.2, p.d / 2 - 1.2]]) {
        addMesh(group, new THREE.BoxGeometry(0.4, p.y, 0.4), materials.markWhite, [p.x + dx, p.y / 2, p.z + dz])
      }
      addMesh(group, new THREE.BoxGeometry(p.w - 2, 0.12, p.d - 2), materials.lampHead, [p.x, p.y - 0.42, p.z])
    } else if (p.type === 'pump') {
      addMesh(group, new THREE.BoxGeometry(1.1, 1.7, 0.7), materials.markWhite, [p.x, 0.85, p.z])
      addMesh(group, new THREE.BoxGeometry(0.9, 0.5, 0.1), materials.darkMetal, [p.x, 1.2, p.z + 0.36])
      addMesh(group, new THREE.BoxGeometry(0.5, 0.8, 0.5), materials.red, [p.x, 0.4, p.z + 0.6])
    } else if (p.type === 'mallsign') {
      signBoard('LOS SANTOS MALL', 'SHOP • EAT • LIVE', p.x, 8, p.z, 24, 9, 0, '#f5c518')
    } else if (p.type === 'sign') {
      const mat = new THREE.MeshBasicMaterial({
        map: logoTexture(p.text, p.color), transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
      })
      addMesh(group, new THREE.PlaneGeometry(p.w, p.h), mat, [p.x, p.y, p.z], [0, 0, 0], false, false)
    } else if (p.type === 'cross') {
      addMesh(group, new THREE.BoxGeometry(1.6, 0.45, 0.12), materials.red, [p.x, p.y, p.z])
      addMesh(group, new THREE.BoxGeometry(0.45, 1.6, 0.12), materials.red, [p.x, p.y, p.z])
    } else if (p.type === 'controltower') {
      addMesh(group, new THREE.CylinderGeometry(2.4, 3.4, p.h, 10), materials.concrete, [p.x, p.h / 2, p.z])
      addMesh(group, new THREE.CylinderGeometry(5, 4.2, 3.4, 10), materials.glassLogoMat, [p.x, p.h + 1.7, p.z])
      addMesh(group, new THREE.CylinderGeometry(5.4, 5.4, 0.6, 10), materials.darkMetal, [p.x, p.h + 3.6, p.z])
      addMesh(group, new THREE.BoxGeometry(0.2, 2.4, 0.2), materials.darkMetal, [p.x, p.h + 5, p.z])
      addMesh(group, new THREE.SphereGeometry(0.3, 8, 8), materials.red, [p.x, p.h + 6.2, p.z])
    } else if (p.type === 'container') {
      const containerMat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.7, metalness: 0.35 })
      addMesh(group, new THREE.BoxGeometry(p.w, p.h, p.d), containerMat, [p.x, (p.base || 0) + p.h / 2, p.z], [0, p.rot, 0])
      addMesh(group, new THREE.BoxGeometry(p.w + 0.05, 0.16, p.d + 0.05), materials.darkMetal, [p.x, (p.base || 0) + p.h - 0.1, p.z], [0, p.rot, 0])
      addMesh(group, new THREE.BoxGeometry(p.w + 0.05, 0.16, p.d + 0.05), materials.darkMetal, [p.x, (p.base || 0) + 0.12, p.z], [0, p.rot, 0])
    } else if (p.type === 'crane') {
      const crane = new THREE.Group()
      crane.position.set(p.x, 0, p.z)
      crane.rotation.y = p.rot
      const legGeo = new THREE.BoxGeometry(0.7, 30, 0.7)
      for (const [dx, dz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) {
        addMesh(crane, legGeo, materials.markYellow, [dx, 15, dz])
      }
      addMesh(crane, new THREE.BoxGeometry(10, 1.2, 8), materials.markYellow, [0, 30, 0])
      addMesh(crane, new THREE.BoxGeometry(40, 1.2, 2), materials.markYellow, [4, 31.2, 0])
      addMesh(crane, new THREE.BoxGeometry(3, 2.4, 2), materials.darkMetal, [18, 30.4, 0])
      addMesh(crane, new THREE.BoxGeometry(0.25, 16, 0.25), materials.darkMetal, [14, 24, 0])
      group.add(crane)
    } else if (p.type === 'umbrella') {
      const umbrella = new THREE.Group()
      umbrella.position.set(p.x, 0, p.z)
      umbrella.rotation.z = (Math.random() - 0.5) * 0.15
      addMesh(umbrella, new THREE.CylinderGeometry(0.04, 0.05, 2.4, 6), materials.darkMetal, [0, 1.2, 0])
      addMesh(
        umbrella,
        new THREE.ConeGeometry(1.7, 0.55, 8),
        new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.8, side: THREE.DoubleSide }),
        [0, 2.5, 0],
      )
      group.add(umbrella)
    } else if (p.type === 'lifeguard') {
      const hut = new THREE.Group()
      hut.position.set(p.x, 0, p.z)
      for (const [dx, dz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) {
        addMesh(hut, new THREE.BoxGeometry(0.25, 2.6, 0.25), materials.wood, [dx, 1.3, dz])
      }
      addMesh(hut, new THREE.BoxGeometry(3.4, 0.25, 3.4), materials.wood, [0, 2.7, 0])
      addMesh(hut, new THREE.BoxGeometry(2.8, 1.9, 2.4), materials.markWhite, [0, 3.8, 0])
      addMesh(hut, new THREE.BoxGeometry(2.8, 0.5, 2.6), materials.red, [0, 4.2, 0])
      addMesh(hut, new THREE.BoxGeometry(0.9, 0.9, 0.08), materials.houseGlass, [0, 4.0, 1.24])
      group.add(hut)
    } else if (p.type === 'parkinglot') {
      for (let i = -2; i <= 2; i++) {
        white.push(planeGeo(0.18, 12, 1, 0.18, p.x + i * 8, p.z))
      }
      white.push(planeGeo(34, 0.18, 1, 0.18, p.x, p.z + 6))
    }
  }

  addMerged(group, white, materials.markWhite, false, false)
  addMerged(group, yellow, materials.markYellow, false, false)

  // ---------- BUILDING COLLIDERS ----------
  // colliders array is generated alongside the layout and shared with gameplay
  return { group, materials, dynamic }
}

export default function City() {
  const built = useMemo(() => buildCity(), [])
  useEffect(() => {
    runtime.colliders = colliders
  }, [])

  useFrame((state, dt) => {
    const time = runtime.time
    const night = 1 - daylight(time)
    const wet = isWet(getState().settings.weather)
    const m = built.materials

    m.glassBuild.emissiveIntensity = 0.08 + night * 1.45
    m.concreteBuild.emissiveIntensity = 0.04 + night * 0.9
    m.brickBuild.emissiveIntensity = 0.03 + night * 0.75
    m.lampHead.emissiveIntensity = 0.05 + night * 3.4
    m.road.roughness = wet ? 0.28 : 0.68
    m.road.envMapIntensity = wet ? 1.1 : 0.5

    const phase = lightPhase(time)
    m.trafficEW.emissive.set(phase === 'EW' ? '#33e06a' : '#e63b2e')
    m.trafficNS.emissive.set(phase === 'NS' ? '#33e06a' : '#e63b2e')
    m.trafficEW.emissiveIntensity = 1.6 + night * 1.8
    m.trafficNS.emissiveIntensity = 1.6 + night * 1.8

    if (built.dynamic.ferris) built.dynamic.ferris.rotation.x += dt * 0.1
    if (built.dynamic.foam) built.dynamic.foam.material.opacity = 0.22 + Math.sin(state.clock.elapsedTime * 1.4) * 0.08
  })

  return (
    <>
      <primitive object={built.group} />
      <group position={[64, 0.05, 392]} rotation={[0, -Math.PI / 2, 0]}>
        <AirplaneModel scale={0.72} />
      </group>
      <group position={[-30, 0.05, 392]} rotation={[0, Math.PI / 2, 0]}>
        <AirplaneModel scale={0.72} />
      </group>
      <group position={[150, 0, 358]} rotation={[0, 0.3, 0]}>
        <AirplaneModel scale={0.58} />
      </group>
    </>
  )
}
