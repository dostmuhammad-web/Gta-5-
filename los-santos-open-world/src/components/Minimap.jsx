import { useEffect, useRef } from 'react'
import { runtime } from '../systems/runtime'
import { blocks, colliders } from '../game/cityData'
import { WORLD } from '../game/constants'

const SIZE = 188
const TAU = Math.PI * 2

const BLOCK_COLORS = {
  park: '#22351f',
  residential: '#24361f',
  beachfront: '#3d3a2c',
  parking: '#2b2e33',
  downtown: '#262d36',
  midtown: '#272e36',
  mall: '#2e333a',
  hospital: '#2f3339',
  police: '#28313c',
  gas: '#2d3034',
}

export default function Minimap() {
  const canvasRef = useRef()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = SIZE * dpr
    canvas.height = SIZE * dpr
    const ctx = canvas.getContext('2d')
    let raf = 0

    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      const p = runtime.player
      const px = p.pos.x
      const pz = p.pos.z
      const cy = p.camYaw
      const cos = Math.cos(cy)
      const sin = Math.sin(cy)
      const c = SIZE / 2
      const radius = c - 5
      const scale = 0.92

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, SIZE, SIZE)

      ctx.save()
      ctx.beginPath()
      ctx.arc(c, c, radius, 0, TAU)
      ctx.clip()

      ctx.fillStyle = '#0a0f16'
      ctx.fillRect(0, 0, SIZE, SIZE)

      const proj = (wx, wz) => {
        const dx = wx - px
        const dz = wz - pz
        return [
          c + (dx * cos + dz * sin) * scale,
          c + (-dx * sin + dz * cos) * scale,
        ]
      }

      const poly = (x, z, w, d, fill) => {
        const hw = w / 2
        const hd = d / 2
        const a = proj(x - hw, z - hd)
        const b = proj(x + hw, z - hd)
        const e = proj(x + hw, z + hd)
        const f = proj(x - hw, z + hd)
        ctx.beginPath()
        ctx.moveTo(a[0], a[1])
        ctx.lineTo(b[0], b[1])
        ctx.lineTo(e[0], e[1])
        ctx.lineTo(f[0], f[1])
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
      }

      const near = (x, z, r = 150) => Math.abs(x - px) < r && Math.abs(z - pz) < r

      // ocean + beach
      poly(650, 0, 340, 1120, '#123a52')
      poly(382, 0, 196, 1120, '#a8905f')

      // city blocks
      for (const b of blocks) {
        if (!near(b.x, b.z, 130)) continue
        poly(b.x, b.z, 70, 70, BLOCK_COLORS[b.type] || '#262c34')
      }

      // roads
      for (const L of WORLD.lines) {
        poly(0, L, 548, 18, '#3a414a')
        poly(L, 0, 18, 548, '#3a414a')
      }
      ctx.strokeStyle = 'rgba(214,180,74,0.35)'
      ctx.lineWidth = 0.8
      for (const L of WORLD.lines) {
        const a = proj(-274, L)
        const b = proj(274, L)
        ctx.beginPath()
        ctx.moveTo(a[0], a[1])
        ctx.lineTo(b[0], b[1])
        ctx.stroke()
        const d = proj(L, -274)
        const e = proj(L, 274)
        ctx.beginPath()
        ctx.moveTo(d[0], d[1])
        ctx.lineTo(e[0], e[1])
        ctx.stroke()
      }

      // buildings
      ctx.fillStyle = '#39424d'
      for (const col of colliders) {
        if (!near(col.x, col.z, 120)) continue
        poly(col.x, col.z, col.w, col.d, col.h > 30 ? '#485563' : '#364049')
      }

      // parked / player vehicles
      for (const v of runtime.vehicles.values()) {
        if (!v.group) continue
        const wx = v.group.position.x
        const wz = v.group.position.z
        if (!near(wx, wz, 120)) continue
        const s = proj(wx, wz)
        ctx.beginPath()
        ctx.arc(s[0], s[1], 2.1, 0, TAU)
        ctx.fillStyle = v.driver === 'player' ? '#ffe066' : '#7fe3ff'
        ctx.fill()
      }

      // mission marker
      const m = runtime.mission
      if (m) {
        let s = proj(m.x, m.z)
        const dx = s[0] - c
        const dy = s[1] - c
        const dist = Math.hypot(dx, dy)
        const pulse = 0.65 + Math.sin(now * 0.006) * 0.35
        if (dist > radius - 12) {
          const k = (radius - 12) / dist
          s = [c + dx * k, c + dy * k]
          ctx.save()
          ctx.translate(s[0], s[1])
          ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2)
          ctx.beginPath()
          ctx.moveTo(0, -7)
          ctx.lineTo(5.5, 4)
          ctx.lineTo(-5.5, 4)
          ctx.closePath()
          ctx.fillStyle = '#ffd24a'
          ctx.fill()
          ctx.restore()
        } else {
          ctx.save()
          ctx.translate(s[0], s[1])
          ctx.rotate(Math.PI / 4)
          ctx.fillStyle = `rgba(255,210,74,${pulse})`
          ctx.fillRect(-4.2, -4.2, 8.4, 8.4)
          ctx.restore()
        }
      }

      // player marker
      const heading = p.inVehicle && runtime.getVehicle(p.inVehicle)
        ? runtime.getVehicle(p.inVehicle).heading
        : p.yaw
      const fx = Math.sin(heading) * cos + Math.cos(heading) * sin
      const fy = -Math.sin(heading) * sin + Math.cos(heading) * cos
      const angle = Math.atan2(fx, -fy)
      ctx.save()
      ctx.translate(c, c)
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.moveTo(0, -8)
      ctx.lineTo(6, 6)
      ctx.lineTo(0, 3)
      ctx.lineTo(-6, 6)
      ctx.closePath()
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'
      ctx.lineWidth = 1
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // north indicator
      const nx = sin * (radius - 13)
      const ny = -cos * (radius - 13)
      ctx.fillStyle = 'rgba(220,232,245,0.75)'
      ctx.font = '700 10px Bahnschrift, Segoe UI, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('N', c + nx, c + ny)

      ctx.restore()

      ctx.beginPath()
      ctx.arc(c, c, radius, 0, TAU)
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'
      ctx.lineWidth = 2
      ctx.stroke()
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="minimap">
      <canvas ref={canvasRef} style={{ width: SIZE, height: SIZE }} />
      <div className="minimap-tick minimap-tick-n" />
      <div className="minimap-gloss" />
    </div>
  )
}
