import { WORLD } from './constants'
import { mulberry32 } from '../systems/helpers'

const LINES = WORLD.lines
const CENTERS = WORLD.centers
const rng = mulberry32(950417)
const rnd = (a, b) => a + (b - a) * rng()
const chance = (p) => rng() < p
const pick = (arr) => arr[Math.floor(rng() * arr.length)]

export const buildings = []
export const blocks = []
export const treeData = []
export const props = []
export const signs = []
export const colliders = []
export const parkedSpots = []
export const mountains = []
export const extraRoads = []
export const airTraffic = []

const GLASS_TINTS = ['#93aec2', '#8fb0ad', '#b5aa8f', '#7d98b0', '#a9bac8', '#93a8ba', '#b3a586']
const CONCRETE_TINTS = ['#d6d0c3', '#c6c0b3', '#b9bcc0', '#cfc5b3', '#b0b2b0', '#c9c2b4', '#d0c8b8']
const BRICK_TINTS = ['#a9785c', '#8f6a52', '#b08a6a', '#7c5b46', '#9c7057']
const HOUSE_TINTS = [
  '#d8cfc0', '#e0d8ca', '#cdbfa8', '#c9b8a2', '#d9c4a8',
  '#b9a48c', '#e4dccd', '#c2ab8f', '#b59d86', '#cbb79f',
]

function addCollider(x, z, w, d, h) {
  const c = {
    x, z, w, d, h,
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  }
  colliders.push(c)
  return c
}

function addBuilding(x, z, w, d, h, kind, color, roofH = 0) {
  buildings.push({ x, z, w, d, h, kind, color, roofH })
  addCollider(x, z, w, d, h)
}

function addDetail(x, z, w, d, h, base, color = '#33373b') {
  buildings.push({ x, z, w, d, h, base, kind: 'detail', color, roofH: 0 })
}

const specials = {
  '2,2': 'downtown',
  '3,2': 'downtown',
  '2,3': 'downtown',
  '3,3': 'parking',
  '1,3': 'park',
  '4,0': 'park',
  '4,2': 'mall',
  '4,3': 'hospital',
  '1,2': 'police',
  '2,4': 'gas',
}

const downtownTowerRefs = []

for (let i = 0; i < 6; i++) {
  for (let j = 0; j < 6; j++) {
    const cx = CENTERS[i]
    const cz = CENTERS[j]
    const key = `${i},${j}`
    const dist = Math.max(Math.abs(cx), Math.abs(cz))
    let type = specials[key]
    if (!type) type = i === 5 ? 'beachfront' : dist >= 220 ? 'residential' : 'midtown'
    blocks.push({ i, j, x: cx, z: cz, type, key })

    if (type === 'downtown') {
      addBuilding(cx, cz, 58, 58, 9, 'concrete', '#4a4d52')
      addBuilding(cx, cz, 62, 8, 2.4, 'concrete', '#5b5e62', 0) // frontage
      const layouts = [
        [[-13, -13], [13, 13]],
        [[-14, 11], [14, -12]],
        [[-13, 13], [13, -13]],
      ]
      const layout = layouts[(i * 3 + j) % layouts.length]
      layout.forEach(([ox, oz], idx) => {
        const w = rnd(25, 30)
        const d = rnd(25, 30)
        const h = rnd(46, 118)
        addBuilding(cx + ox, cz + oz, w, d, h, 'glass', pick(GLASS_TINTS))
        addDetail(cx + ox, cz + oz, w * 0.4, d * 0.35, rnd(2.2, 4.2), h)
        if (chance(0.5)) addDetail(cx + ox - w * 0.22, cz + oz + d * 0.2, 5, 4, 2.3, h)
        if (idx === 0 && chance(0.9)) {
          downtownTowerRefs.push({ x: cx + ox, z: cz + oz, w, d, h })
        }
      })
      props.push({ type: 'trees', x: cx, z: cz, r: 26, count: 3 })
    } else if (type === 'midtown') {
      const spots = [
        [-16, -16, 0.94],
        [16, -16, 0.86],
        [-16, 16, 0.8],
        [16, 16, 0.9],
      ]
      for (const [ox, oz, p] of spots) {
        if (!chance(p)) continue
        const w = rnd(18, 27)
        const d = rnd(16, 26)
        const h = rnd(11, 38)
        const kindRoll = rng()
        const kind = kindRoll < 0.42 ? 'concrete' : kindRoll < 0.72 ? 'brick' : 'glass'
        const color = kind === 'glass' ? pick(GLASS_TINTS) : kind === 'brick' ? pick(BRICK_TINTS) : pick(CONCRETE_TINTS)
        addBuilding(cx + ox, cz + oz, w, d, h, kind, color)
        if (chance(0.4)) addDetail(cx + ox, cz + oz, rnd(3, 6), rnd(3, 5), rnd(1.5, 2.6), h)
      }
      if (chance(0.65)) buildHouseTower(cx, cz)
    } else if (type === 'residential') {
      const cols = [-23, 0, 23]
      const rows = [-18, 18]
      for (const ox of cols) {
        for (const oz of rows) {
          if (!chance(0.9)) continue
          const w = rnd(13, 17)
          const d = rnd(11, 14)
          const h = rnd(4.4, 6.4)
          addBuilding(cx + ox + rnd(-1.5, 1.5), cz + oz + rnd(-1, 1), w, d, h, 'house', pick(HOUSE_TINTS), rnd(2.6, 4))
        }
      }
      props.push({ type: 'trees', x: cx, z: cz, r: 29, count: 4 })
    } else if (type === 'beachfront') {
      addBuilding(cx - 16, cz - 12, rnd(18, 22), rnd(26, 34), rnd(13, 30), chance(0.5) ? 'glass' : 'concrete', chance(0.5) ? pick(GLASS_TINTS) : pick(CONCRETE_TINTS))
      addBuilding(cx + 11, cz + 16, rnd(16, 20), rnd(16, 22), rnd(7, 14), 'brick', pick(BRICK_TINTS))
      addBuilding(cx + 16, cz - 20, 12, 10, 5, 'house', pick(HOUSE_TINTS), 3)
      props.push({ type: 'trees', x: cx, z: cz, r: 30, count: 2, palm: true })
    } else if (type === 'park') {
      props.push({ type: 'fountain', x: cx, z: cz, r: 5.5 })
      props.push({ type: 'bench', x: cx + 9, z: cz + 4, rot: -Math.PI / 2 })
      props.push({ type: 'bench', x: cx - 9, z: cz - 4, rot: Math.PI / 2 })
      props.push({ type: 'trees', x: cx, z: cz, r: 28, count: 16 })
    } else if (type === 'parking') {
      props.push({ type: 'parkinglot', x: cx, z: cz })
    } else if (type === 'mall') {
      addBuilding(cx, cz, 52, 52, 11, 'glass', '#a9b8c2')
      addDetail(cx, cz, 20, 14, 9, 11, '#3a3f44')
      props.push({ type: 'mallsign', x: cx, z: cz + 27.5 })
      nodesPushTrees(cx, cz)
    } else if (type === 'hospital') {
      addBuilding(cx, cz, 34, 34, 26, 'concrete', '#d7d9d6')
      addDetail(cx, cz, 10, 10, 4, 26, '#c93131')
      props.push({ type: 'cross', x: cx, z: cz + 17.3, y: 19 })
      addCollider(cx, cz, 36, 36, 26)
    } else if (type === 'police') {
      addBuilding(cx, cz, 32, 26, 14, 'concrete', '#b9bdc4')
      props.push({ type: 'sign', x: cx, z: cz + 13.3, y: 11, text: 'LSPD', color: '#4aa3ff', w: 10, h: 3 })
    } else if (type === 'gas') {
      addBuilding(cx - 16, cz + 17, 18, 12, 4.6, 'concrete', '#e6e3da')
      props.push({ type: 'canopy', x: cx + 7, z: cz - 2, w: 24, d: 14, y: 5.8 })
      props.push({ type: 'pump', x: cx + 1, z: cz - 4 })
      props.push({ type: 'pump', x: cx + 1, z: cz + 3 })
      props.push({ type: 'sign', x: cx + 7, z: cz - 13, y: 7, text: 'GAS', color: '#ffcf3a', w: 6, h: 6, vertical: true })
    }
  }
}

function nodesPushTrees(cx, cz) {
  props.push({ type: 'trees', x: cx, z: cz, r: 31, count: 3 })
}

function buildHouseTower(cx, cz) {
  // Occasional midtown high-rise to break up the skyline
  const x = cx + rnd(-16, 16)
  const z = cz + rnd(-16, 16)
  if (colliders.some((c) => x + 8 > c.minX && x - 8 < c.maxX && z + 8 > c.minZ && z - 8 < c.maxZ)) return
  addBuilding(x, z, rnd(14, 20), rnd(14, 20), rnd(32, 52), 'glass', pick(GLASS_TINTS))
  addDetail(x, z, 4, 4, 2.5, 52)
}

// ---------- LANDMARKS & SIGNS ----------

const firstTower = downtownTowerRefs[0]
const secondTower = downtownTowerRefs[1]

if (firstTower) {
  signs.push({
    type: 'logo',
    text: 'MAZE BANK',
    x: firstTower.x,
    z: firstTower.z + firstTower.d / 2 + 0.35,
    y: firstTower.h * 0.87,
    w: 19,
    h: 5,
    rot: 0,
    color: '#7fd4ff',
  })
}
if (secondTower) {
  signs.push({
    type: 'logo',
    text: 'FLEECA',
    x: secondTower.x,
    z: secondTower.z + secondTower.d / 2 + 0.35,
    y: secondTower.h * 0.8,
    w: 16,
    h: 4.4,
    rot: 0,
    color: '#ffd86b',
  })
}
if (downtownTowerRefs[2]) {
  const t = downtownTowerRefs[2]
  signs.push({
    type: 'logo',
    text: 'LIFEINVADER',
    x: t.x + t.w / 2 + 0.35,
    z: t.z,
    y: t.h * 0.82,
    w: 18,
    h: 4.4,
    rot: Math.PI / 2,
    color: '#8dffc4',
  })
}

signs.push({
  type: 'billboard', text: 'LOS SANTOS', sub: 'THE CITY OF DREAMS',
  x: 34, z: 287, y: 10, w: 27, h: 13.5, rot: 0, color: '#f5c518',
})
signs.push({
  type: 'billboard', text: 'VINEWOOD', sub: 'WALK OF FAME',
  x: -218, z: -286, y: 10, w: 24, h: 12, rot: 0, color: '#e9b3ff',
})
signs.push({
  type: 'billboard', text: 'DEL PERRO', sub: 'BEACH & PIER',
  x: 292, z: 132, y: 9, w: 20, h: 10, rot: -Math.PI / 2, color: '#6be3ff',
})
signs.push({
  type: 'billboard', text: 'AIRPORT', sub: 'LOS SANTOS INTL.',
  x: -90, z: 300, y: 10, w: 20, h: 10, rot: Math.PI, color: '#ffd457',
})

// ---------- AIRPORT ----------

props.push({ type: 'slab', x: 0, z: 410, w: 560, d: 220, mat: 'asphalt' })
props.push({ type: 'runway', x: 0, z: 470, w: 540, d: 34 })
props.push({ type: 'taxiway', x: 0, z: 415, w: 480, d: 16 })
props.push({ type: 'apron', x: 30, z: 382, w: 220, d: 42 })

addBuilding(-160, 355, 64, 36, 17, 'concrete', '#b9b6aa')
addBuilding(160, 352, 66, 24, 15, 'glass', '#93a6b6')
addCollider(-215, 332, 12, 12, 38)
props.push({ type: 'controltower', x: -215, z: 332, h: 38 })
props.push({ type: 'airplane', x: 64, z: 392, rot: -Math.PI / 2 })
props.push({ type: 'airplane', x: -30, z: 392, rot: -Math.PI / 2 })
props.push({ type: 'helipad', x: 205, z: 338 })
props.push({ type: 'sign', x: -160, z: 336.8, y: 12, text: 'LS INTL', color: '#dfe9f2', w: 20, h: 4 })
props.push({ type: 'trees', x: 0, z: 330, r: 250, count: 0 })
extraRoads.push({ x: 0, z: 292, w: 18, d: 44 })

// ---------- PORT ----------

props.push({ type: 'slab', x: 372, z: 330, w: 176, d: 126, mat: 'concrete' })
props.push({ type: 'crane', x: 312, z: 360, rot: 0 })
props.push({ type: 'crane', x: 430, z: 300, rot: Math.PI / 2 })
const containerColors = ['#a34a2a', '#23608a', '#557a3a', '#b08e2c', '#8d3b4a', '#2f6f74']
const containerRows = [
  { x: 300, z: 285 }, { x: 318, z: 285 }, { x: 354, z: 285 }, { x: 372, z: 285 },
  { x: 300, z: 375 }, { x: 318, z: 375 }, { x: 354, z: 375 }, { x: 372, z: 375 },
  { x: 402, z: 285 }, { x: 402, z: 375 }, { x: 438, z: 340 },
  { x: 444, z: 360 },
]
for (const c of containerRows) {
  const color = pick(containerColors)
  props.push({ type: 'container', x: c.x, z: c.z, w: 12.5, h: 2.7, d: 2.9, color, rot: 0 })
  addCollider(c.x, c.z, 12.5, 2.9, 2.7)
  if (chance(0.45)) {
    props.push({ type: 'container', x: c.x, z: c.z, w: 12.5, h: 2.7, d: 2.9, color: pick(containerColors), rot: 0, base: 2.7 })
    colliders[colliders.length - 1].h = 5.4
  }
}
props.push({ type: 'yacht', x: 585, z: 120, rot: 0.4 })
props.push({ type: 'yacht', x: 640, z: -180, rot: -0.7 })

// ---------- BEACH DECOR ----------

const umbrellaColors = ['#d94f4f', '#3f7fbf', '#f2c21b', '#2fa38c', '#e0e0e0']
for (let i = 0; i < 14; i++) {
  const x = rnd(300, 440)
  const z = rnd(-260, 250)
  if (x > 285 && z > 260) continue
  props.push({ type: 'umbrella', x, z, color: pick(umbrellaColors) })
}
props.push({ type: 'lifeguard', x: 318, z: 10, rot: 0 })
props.push({ type: 'lifeguard', x: 325, z: -180, rot: 0 })
props.push({ type: 'lifeguard', x: 322, z: 190, rot: 0 })

// ---------- MOUNTAINS ----------

const hillPositions = [
  [-430, -450, 130, 190, 95], [-300, -520, 170, 120, 110], [-120, -500, 150, 140, 80],
  [90, -540, 180, 150, 120], [280, -480, 140, 120, 85], [430, -430, 120, 160, 70],
  [-520, -220, 140, 160, 100], [-540, 40, 150, 170, 90], [-500, 250, 120, 130, 70],
  [520, 300, 110, 150, 55], [540, -60, 120, 140, 60], [200, 570, 160, 120, 65],
]
for (const [x, z, sx, sz, h] of hillPositions) {
  mountains.push({ x, z, sx, sz, h, rot: rnd(0, Math.PI * 2), tone: rnd(0.8, 1.15) })
}

// ---------- TREES ----------

function isFree(x, z, r = 2.4, checkWater = false) {
  if (checkWater && x > WORLD.waterStart - 6) return false
  if (x < -560 || x > 470 || z < -560 || z > 560) return false
  for (const c of colliders) {
    if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return false
  }
  return true
}

const oakSpots = []
for (const b of blocks) {
  if (b.type === 'park') {
    for (let i = 0; i < 17; i++) {
      const x = b.x + rnd(-27, 27)
      const z = b.z + rnd(-27, 27)
      if (Math.hypot(x - b.x, z - b.z) < 9) continue
      if (isFree(x, z, 2)) oakSpots.push({ x, z, s: rnd(0.8, 1.35), rot: rnd(0, 6.283) })
    }
  } else if (b.type === 'residential') {
    for (let i = 0; i < 4; i++) {
      const x = b.x + rnd(-28, 28)
      const z = b.z + rnd(-28, 28)
      if (isFree(x, z, 2.2)) oakSpots.push({ x, z, s: rnd(0.7, 1.2), rot: rnd(0, 6.283) })
    }
  } else if (b.type === 'midtown' || b.type === 'beachfront') {
    const x = b.x + rnd(-29, 29)
    const z = b.z + rnd(-29, 29)
    if (isFree(x, z, 2.4)) oakSpots.push({ x, z, s: rnd(0.7, 1.1), rot: rnd(0, 6.283) })
  }
}

for (const t of oakSpots) treeData.push({ ...t, type: 'oak' })

const palmSpots = []
// Beach palms
for (let z = -440; z <= 440; z += 36) {
  const x = rnd(294, 330)
  if (z > 255 && z < 400) continue
  palmSpots.push({ x, z: z + rnd(-6, 6), s: rnd(1.1, 1.7), rot: rnd(0, 6.283) })
}
// Boulevard palms
for (let x = -246; x <= 246; x += 34) {
  if (Math.abs(((x % 88) + 88) % 88) < 15) continue
  palmSpots.push({ x, z: 11, s: rnd(1, 1.45), rot: rnd(0, 6.283) })
  palmSpots.push({ x, z: -11, s: rnd(1, 1.45), rot: rnd(0, 6.283) })
}
for (let z = -246; z <= 246; z += 34) {
  if (Math.abs(((z % 88) + 88) % 88) < 15) continue
  palmSpots.push({ x: 11, z, s: rnd(1, 1.45), rot: rnd(0, 6.283) })
  palmSpots.push({ x: -11, z, s: rnd(1, 1.45), rot: rnd(0, 6.283) })
}
for (const b of blocks) {
  if (b.type === 'beachfront') {
    palmSpots.push({ x: b.x + rnd(20, 30), z: b.z + rnd(-24, 24), s: rnd(1, 1.4), rot: rnd(0, 6.283) })
    palmSpots.push({ x: b.x + rnd(-30, -20), z: b.z + rnd(-24, 24), s: rnd(1, 1.4), rot: rnd(0, 6.283) })
  }
}
for (const p of palmSpots) treeData.push({ ...p, type: 'palm' })

// ---------- PLAYER VEHICLES ----------

parkedSpots.push(
  { id: 'banshee', type: 'banshee', x: -4, z: 24, rot: Math.PI, spawn: true },
  { id: 'zentorno', type: 'zentorno', x: 44, z: 51, rot: 0 },
  { id: 'taxi', type: 'taxi', x: 14, z: 84, rot: Math.PI / 2 },
  { id: 'emperor', type: 'emperor', x: 132, z: -15.6, rot: 0 },
  { id: 'baller', type: 'baller', x: -118, z: 20, rot: 0 },
  { id: 'police', type: 'police', x: -118, z: -25, rot: 0 },
  { id: 'heli-airport', type: 'helicopter', x: 205, z: 338, rot: -Math.PI / 2 },
  { id: 'heli-park', type: 'helicopter', x: -152, z: 66, rot: 0 },
)

// ---------- INTERACTABLES ----------

export const INTERACTABLES = [
  {
    id: 'hospital',
    name: 'Mount Zonah Medical Center',
    x: 132,
    z: 22.5,
    r: 13,
    type: 'heal',
    cost: 250,
    label: 'F — HEAL ($250)',
  },
  {
    id: 'gym',
    name: 'Muscle Beach Gym',
    x: -132,
    z: 62,
    r: 9,
    type: 'gym',
    cost: 500,
    label: 'F — TRAIN STAMINA ($500)',
  },
]

// ---------- MISSIONS ----------

export const MISSIONS = [
  {
    name: 'Mirror Park Meetup',
    district: 'Mirror Park',
    x: -132,
    z: 16,
    reward: 900,
    blurb: 'Your contact is waiting by the fountain in Mirror Park.',
  },
  {
    name: 'Del Perro Delivery',
    district: 'Del Perro Beach',
    x: 340,
    z: 92,
    reward: 1250,
    blurb: 'Deliver the package to the beachfront at Del Perro.',
  },
  {
    name: 'Airport Pickup',
    district: 'Los Santos Intl. Airport',
    x: 20,
    z: 360,
    reward: 1500,
    blurb: 'A client is waiting on the airport apron.',
  },
  {
    name: 'Downtown Drop',
    district: 'Downtown Los Santos',
    x: 0,
    z: 0,
    reward: 1100,
    blurb: 'Meet the fixer at the downtown intersection.',
  },
  {
    name: 'Port Smuggle',
    district: 'Port of Los Santos',
    x: 330,
    z: 330,
    reward: 1800,
    blurb: 'Recover the cargo at the port container yard.',
  },
]

// ---------- AIR TRAFFIC ----------

airTraffic.push(
  { type: 'helicopter', cx: -40, cz: -20, radius: 130, height: 72, speed: 0.09, phase: 0 },
  { type: 'helicopter', cx: 60, cz: 90, radius: 190, height: 95, speed: -0.06, phase: 2.2 },
  { type: 'plane', cx: 0, cz: 320, radius: 340, height: 170, speed: 0.035, phase: 1.1 },
)

export function districtName(x, z) {
  if (z > 298) return 'Los Santos International Airport'
  if (x > 285) {
    if (z > 255 && z < 400) return 'Port of Los Santos'
    return 'Del Perro Beach'
  }
  if (x > 196) return 'Vespucci Beach'
  if (Math.abs(x) < 92 && Math.abs(z) < 92) return 'Downtown Los Santos'
  if (x < -180 && z < 0) return 'Rockford Hills'
  if (z < -160) return 'Vinewood Hills'
  if (x < -150) return 'Vinewood'
  if (z > 150) return 'South Los Santos'
  return 'Los Santos'
}

export const CITY = {
  blocks,
  buildings,
  treeData,
  props,
  signs,
  colliders,
  parkedSpots,
  mountains,
  extraRoads,
  airTraffic,
  missions: MISSIONS,
  interactables: INTERACTABLES,
  districtName,
  lines: LINES,
  centers: CENTERS,
  bounds: { minX: -470, maxX: 466, minZ: -470, maxZ: 548 },
}
