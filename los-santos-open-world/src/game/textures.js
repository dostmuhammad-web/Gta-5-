import * as THREE from 'three'

const cache = new Map()

function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

function finish(canvas, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(canvas)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

function grain(ctx, w, h, amount = 22) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount
    d[i] = Math.max(0, Math.min(255, d[i] + n))
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n))
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n))
  }
  ctx.putImageData(img, 0, 0)
}

function cached(key, build) {
  if (!cache.has(key)) cache.set(key, build())
  return cache.get(key)
}

export function asphaltTexture() {
  return cached('asphalt', () => {
    const s = 512
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#2c3035'
    ctx.fillRect(0, 0, s, s)
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * s
      const y = Math.random() * s
      const r = 10 + Math.random() * 70
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const light = Math.random() > 0.5
      g.addColorStop(0, light ? 'rgba(120,126,132,0.06)' : 'rgba(8,10,12,0.10)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    // aggregate speckles
    for (let i = 0; i < 5000; i++) {
      const v = 30 + Math.random() * 70
      ctx.fillStyle = `rgba(${v},${v + 3},${v + 6},${0.12 + Math.random() * 0.3})`
      ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2)
    }
    // cracks / tar seams
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = 'rgba(12,13,15,0.55)'
      ctx.lineWidth = 1 + Math.random() * 2
      ctx.beginPath()
      let x = Math.random() * s
      let y = Math.random() * s
      ctx.moveTo(x, y)
      for (let j = 0; j < 8; j++) {
        x += (Math.random() - 0.5) * 70
        y += (Math.random() - 0.5) * 70
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    // faint repair strips
    ctx.fillStyle = 'rgba(20,22,25,0.5)'
    ctx.fillRect(0, Math.random() * s, s, 14 + Math.random() * 20)
    grain(ctx, s, s, 16)
    return finish(c, 1)
  })
}

export function sidewalkTexture() {
  return cached('sidewalk', () => {
    const s = 512
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#9b9a94'
    ctx.fillRect(0, 0, s, s)
    // paving slabs
    const cell = 64
    for (let y = 0; y < s; y += cell) {
      for (let x = 0; x < s; x += cell) {
        const v = 132 + Math.random() * 26
        ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2)
      }
    }
    ctx.strokeStyle = 'rgba(58,58,55,0.55)'
    ctx.lineWidth = 2
    for (let i = 0; i <= s; i += cell) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, s)
      ctx.moveTo(0, i)
      ctx.lineTo(s, i)
      ctx.stroke()
    }
    for (let i = 0; i < 25; i++) {
      const x = Math.random() * s
      const y = Math.random() * s
      const r = 6 + Math.random() * 32
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(50,48,44,0.16)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    grain(ctx, s, s, 14)
    return finish(c, 1)
  })
}

export function concreteTexture() {
  return cached('concrete', () => {
    const s = 256
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#b4b1a9'
    ctx.fillRect(0, 0, s, s)
    for (let i = 0; i < 30; i++) {
      const x = Math.random() * s
      const y = Math.random() * s
      const r = 5 + Math.random() * 40
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(${Math.random() > 0.5 ? '220,218,210' : '120,118,112'},0.09)`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    ctx.strokeStyle = 'rgba(90,88,82,0.3)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, s / 2)
    ctx.lineTo(s, s / 2)
    ctx.moveTo(s / 2, 0)
    ctx.lineTo(s / 2, s)
    ctx.stroke()
    grain(ctx, s, s, 12)
    return finish(c, 1)
  })
}

export function grassTexture() {
  return cached('grass', () => {
    const s = 512
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#4f5f31'
    ctx.fillRect(0, 0, s, s)
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * s
      const y = Math.random() * s
      const r = 10 + Math.random() * 60
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(${60 + Math.random() * 30},${80 + Math.random() * 40},${35 + Math.random() * 20},0.35)`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    for (let i = 0; i < 9000; i++) {
      const g = 60 + Math.random() * 80
      ctx.strokeStyle = `rgba(${g * 0.6},${g},${g * 0.4},0.35)`
      ctx.lineWidth = 1
      const x = Math.random() * s
      const y = Math.random() * s
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 2 - Math.random() * 4)
      ctx.stroke()
    }
    grain(ctx, s, s, 8)
    return finish(c, 1)
  })
}

export function sandTexture() {
  return cached('sand', () => {
    const s = 512
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#c9b083'
    ctx.fillRect(0, 0, s, s)
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * s
      const y = Math.random() * s
      const g = ctx.createRadialGradient(x, y, 0, x, y, 30 + Math.random() * 80)
      g.addColorStop(0, Math.random() > 0.5 ? 'rgba(230,214,178,0.16)' : 'rgba(150,126,88,0.12)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, s, s)
    }
    for (let i = 0; i < 9000; i++) {
      const v = 150 + Math.random() * 80
      ctx.fillStyle = `rgba(${v},${v - 18},${v - 50},0.35)`
      ctx.fillRect(Math.random() * s, Math.random() * s, 1, 1)
    }
    // subtle ripples
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = 'rgba(160,136,96,0.10)'
      ctx.lineWidth = 3 + Math.random() * 5
      ctx.beginPath()
      const y0 = Math.random() * s
      for (let x = 0; x <= s; x += 16) {
        const y = y0 + Math.sin(x * 0.03 + i) * 8
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    grain(ctx, s, s, 12)
    return finish(c, 1)
  })
}

export function stuccoTexture() {
  return cached('stucco', () => {
    const s = 256
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#d8d2c6'
    ctx.fillRect(0, 0, s, s)
    for (let i = 0; i < 4000; i++) {
      const v = 180 + Math.random() * 60
      ctx.fillStyle = `rgba(${v},${v - 4},${v - 12},0.25)`
      ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2)
    }
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * s
      const y = Math.random() * s
      const g = ctx.createRadialGradient(x, y, 0, x, y, 10 + Math.random() * 30)
      g.addColorStop(0, 'rgba(120,114,104,0.10)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, s, s)
    }
    grain(ctx, s, s, 10)
    return finish(c, 1)
  })
}

function windowMaps(kind) {
  return cached('windows-' + kind, () => {
    const s = 512
    const cell = s / 4
    const mapC = makeCanvas(s, s)
    const emiC = makeCanvas(s, s)
    const m = mapC.getContext('2d')
    const e = emiC.getContext('2d')

    const glass = kind === 'glass'
    const brick = kind === 'brick'

    // Facade base
    if (glass) {
      m.fillStyle = '#a8b6c0'
      m.fillRect(0, 0, s, s)
    } else if (brick) {
      m.fillStyle = '#b08668'
      m.fillRect(0, 0, s, s)
      for (let y = 0; y < s; y += 16) {
        for (let x = (y / 16) % 2 === 0 ? 0 : 16; x < s; x += 32) {
          const v = 150 + Math.random() * 40
          m.fillStyle = `rgba(${v},${v * 0.72},${v * 0.58},0.35)`
          m.fillRect(x + 1, y + 1, 30, 14)
        }
      }
      m.strokeStyle = 'rgba(90,64,48,0.35)'
      m.lineWidth = 1
      for (let y = 0; y < s; y += 16) {
        m.beginPath()
        m.moveTo(0, y)
        m.lineTo(s, y)
        m.stroke()
      }
    } else {
      m.fillStyle = '#c3bfb6'
      m.fillRect(0, 0, s, s)
      // panel seams
      m.strokeStyle = 'rgba(120,116,108,0.18)'
      m.lineWidth = 2
      for (let i = 0; i < s; i += 64) {
        m.beginPath()
        m.moveTo(i, 0)
        m.lineTo(i, s)
        m.stroke()
      }
    }

    e.fillStyle = '#000000'
    e.fillRect(0, 0, s, s)

    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const cx = col * cell
        const cy = row * cell
        const padX = glass ? 4 : 18
        const padY = glass ? 10 : 22
        const w = cell - padX * 2
        const h = cell - padY * 2 - (glass ? 0 : 4)

        // window frame
        if (!glass) {
          m.fillStyle = brick ? '#6f5442' : '#8b8880'
          m.fillRect(cx + padX - 4, cy + padY - 4, w + 8, h + 8)
        }
        // glass gradient
        const grd = m.createLinearGradient(cx, cy + padY, cx + w * 0.6, cy + padY + h)
        const dark = 0.75 + Math.random() * 0.4
        grd.addColorStop(0, `rgba(${150 * dark},${175 * dark},${196 * dark},1)`)
        grd.addColorStop(0.45, `rgba(${66 * dark},${88 * dark},${104 * dark},1)`)
        grd.addColorStop(1, `rgba(${32 * dark},${46 * dark},${58 * dark},1)`)
        m.fillStyle = grd
        m.fillRect(cx + padX, cy + padY, w, h)

        // reflection streak
        m.fillStyle = 'rgba(255,255,255,0.10)'
        m.beginPath()
        m.moveTo(cx + padX, cy + padY + h * 0.55)
        m.lineTo(cx + padX + w, cy + padY + h * 0.15)
        m.lineTo(cx + padX + w, cy + padY + h * 0.36)
        m.lineTo(cx + padX, cy + padY + h * 0.78)
        m.closePath()
        m.fill()

        // mullion
        if (glass) {
          m.strokeStyle = 'rgba(40,50,58,0.9)'
          m.lineWidth = 3
          m.strokeRect(cx + padX, cy + padY, w, h)
          m.beginPath()
          m.moveTo(cx + padX + w / 2, cy + padY)
          m.lineTo(cx + padX + w / 2, cy + padY + h)
          m.stroke()
        } else {
          m.strokeStyle = 'rgba(40,38,34,0.75)'
          m.lineWidth = 2
          m.beginPath()
          m.moveTo(cx + padX + w / 2, cy + padY)
          m.lineTo(cx + padX + w / 2, cy + padY + h)
          m.moveTo(cx + padX, cy + padY + h / 2)
          m.lineTo(cx + padX + w, cy + padY + h / 2)
          m.stroke()
        }

        // lit windows
        if (Math.random() < 0.34) {
          const warm = Math.random() > 0.28
          const col = warm ? [255, 214, 148] : [186, 224, 255]
          const g2 = e.createLinearGradient(cx, cy + padY, cx, cy + padY + h)
          g2.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.95)`)
          g2.addColorStop(1, `rgba(${col[0] * 0.45},${col[1] * 0.45},${col[2] * 0.5},0.85)`)
          e.fillStyle = g2
          e.fillRect(cx + padX + 2, cy + padY + 2, w - 4, h - 4)
          // blinds / silhouette
          e.fillStyle = 'rgba(0,0,0,0.32)'
          const blinds = Math.random() * 3
          for (let b = 0; b < blinds; b++) {
            e.fillRect(cx + padX + 2, cy + padY + (b + 1) * (h / 4), w - 4, 4 + Math.random() * 8)
          }
        }
      }
    }

    // top / plain strip (used for roofs by mapping UVs here)
    m.fillStyle = '#4c4f52'
    m.fillRect(0, 0, s, 6)
    e.fillStyle = '#000'
    e.fillRect(0, 0, s, 6)

    return { map: finish(mapC, 1), emissive: finish(emiC, 1) }
  })
}

export function facadeTextures(kind = 'concrete') {
  return windowMaps(kind)
}

export function cloudTexture() {
  return cached('cloud', () => {
    const s = 256
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, s, s)
    for (let i = 0; i < 26; i++) {
      const x = 40 + Math.random() * (s - 80)
      const y = 80 + Math.random() * (s - 120)
      const r = 18 + Math.random() * 46
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(255,255,255,0.22)')
      g.addColorStop(0.55, 'rgba(248,250,255,0.12)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    return finish(c, 1)
  })
}

export function glowTexture() {
  return cached('glow', () => {
    const s = 128
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.22, 'rgba(255,255,255,0.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
    return finish(c, 1)
  })
}

export function billboardTexture(title, subtitle = '', bg = '#08131f', fg = '#f4f7fa', accent = '#f5c518') {
  return cached('billboard-' + title + subtitle + bg, () => {
    const w = 1024
    const h = 512
    const c = makeCanvas(w, h)
    const ctx = c.getContext('2d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'
    ctx.lineWidth = 12
    ctx.strokeRect(18, 18, w - 36, h - 36)
    ctx.fillStyle = accent
    ctx.fillRect(60, 70, 12, h - 140)
    ctx.fillStyle = fg
    ctx.font = '900 132px Impact, "Arial Black", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const words = title.split(' ')
    const lines = []
    let current = ''
    for (const word of words) {
      const test = current ? current + ' ' + word : word
      if (ctx.measureText(test).width > w - 230 && current) {
        lines.push(current)
        current = word
      } else current = test
    }
    if (current) lines.push(current)
    lines.forEach((line, i) => {
      ctx.fillText(line.toUpperCase(), 120, h * 0.42 + (i - (lines.length - 1) / 2) * 140)
    })
    if (subtitle) {
      ctx.font = '600 44px "Segoe UI", Arial, sans-serif'
      ctx.fillStyle = accent
      ctx.fillText(subtitle.toUpperCase(), 124, h * 0.82)
    }
    return finish(c, 1)
  })
}

export function logoTexture(text, color = '#ffffff') {
  return cached('logo-' + text + color, () => {
    const w = 1024
    const h = 256
    const c = makeCanvas(w, h)
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, w, h)
    ctx.font = '900 150px "Arial Black", Impact, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = color
    ctx.shadowBlur = 34
    ctx.fillStyle = color
    ctx.fillText(text.toUpperCase(), w / 2, h / 2 - 4)
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.font = '900 148px "Arial Black", Impact, sans-serif'
    ctx.fillText(text.toUpperCase(), w / 2, h / 2 - 4)
    return finish(c, 1)
  })
}

export function helipadTexture() {
  return cached('helipad', () => {
    const s = 512
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, s, s)
    ctx.fillStyle = 'rgba(20,24,28,0.92)'
    ctx.beginPath()
    ctx.arc(s / 2, s / 2, s * 0.48, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(240,204,32,0.95)'
    ctx.lineWidth = 16
    ctx.beginPath()
    ctx.arc(s / 2, s / 2, s * 0.41, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#f2f4f6'
    ctx.font = '900 250px Impact, "Arial Black", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('H', s / 2, s / 2 + 6)
    return finish(c, 1)
  })
}

export function moonTexture() {
  return cached('moon', () => {
    const s = 128
    const c = makeCanvas(s, s)
    const ctx = c.getContext('2d')
    const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2)
    g.addColorStop(0, 'rgba(240,246,255,1)')
    g.addColorStop(0.55, 'rgba(205,220,240,0.9)')
    g.addColorStop(0.75, 'rgba(170,190,220,0.25)')
    g.addColorStop(1, 'rgba(160,180,210,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
    return finish(c, 1)
  })
}
