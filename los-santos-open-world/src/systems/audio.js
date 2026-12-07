let ctx = null
let master = null
let engine = null
let rain = null
let volume = 0.55

function safe(fn) {
  try {
    fn()
  } catch {
    /* audio is best-effort */
  }
}

export function initAudio() {
  if (ctx) {
    safe(() => ctx.resume())
    return
  }
  safe(() => {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = volume
    master.connect(ctx.destination)
  })
}

export function setVolume(v) {
  volume = v
  if (master && ctx) safe(() => master.gain.setTargetAtTime(v, ctx.currentTime, 0.05))
}

export function startEngine() {
  if (!ctx || engine) return
  safe(() => {
    const gain = ctx.createGain()
    gain.gain.value = 0
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 520
    filter.Q.value = 1.4
    const o1 = ctx.createOscillator()
    o1.type = 'sawtooth'
    o1.frequency.value = 70
    const o2 = ctx.createOscillator()
    o2.type = 'square'
    o2.frequency.value = 35
    o2.detune.value = 8
    const sub = ctx.createGain()
    sub.gain.value = 0.35
    o1.connect(filter)
    o2.connect(sub)
    sub.connect(filter)
    filter.connect(gain)
    gain.connect(master)
    o1.start()
    o2.start()
    engine = { o1, o2, filter, gain }
  })
}

export function setEngine(ratio, load = 1) {
  if (!engine || !ctx) return
  safe(() => {
    const r = Math.min(1.2, Math.max(0, ratio))
    const now = ctx.currentTime
    engine.o1.frequency.setTargetAtTime(58 + r * 185, now, 0.06)
    engine.o2.frequency.setTargetAtTime(29 + r * 92, now, 0.06)
    engine.filter.frequency.setTargetAtTime(360 + r * 2400, now, 0.08)
    engine.gain.gain.setTargetAtTime(0.045 + r * 0.11 * load, now, 0.08)
  })
}

export function stopEngine() {
  if (!engine || !ctx) return
  safe(() => {
    const { o1, o2, gain } = engine
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
    setTimeout(() => {
      safe(() => {
        o1.stop()
        o2.stop()
      })
    }, 320)
  })
  engine = null
}

export function setRain(on) {
  if (!ctx) return
  if (on && !rain) {
    safe(() => {
      const length = ctx.sampleRate * 2
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      let last = 0
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1
        last = last * 0.96 + white * 0.04
        data[i] = last * 3.2 + white * 0.12
      }
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.value = 450
      const gain = ctx.createGain()
      gain.gain.value = 0
      src.connect(filter)
      filter.connect(gain)
      gain.connect(master)
      src.start()
      gain.gain.setTargetAtTime(0.14, ctx.currentTime, 1.2)
      rain = { src, gain }
    })
  } else if (!on && rain) {
    safe(() => {
      const { src, gain } = rain
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.6)
      setTimeout(() => safe(() => src.stop()), 1600)
    })
    rain = null
  }
}

export function playBlip(freq = 880, duration = 0.07) {
  if (!ctx) return
  safe(() => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'triangle'
    o.frequency.value = freq
    g.gain.value = 0
    g.gain.setTargetAtTime(0.09, ctx.currentTime, 0.01)
    g.gain.setTargetAtTime(0, ctx.currentTime + duration * 0.5, duration)
    o.connect(g)
    g.connect(master)
    o.start()
    o.stop(ctx.currentTime + duration + 0.05)
  })
}

export function playHorn() {
  if (!ctx) return
  safe(() => {
    const g = ctx.createGain()
    g.gain.value = 0
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 420
    filter.Q.value = 2
    const o1 = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    o1.type = 'sawtooth'
    o2.type = 'sawtooth'
    o1.frequency.value = 349
    o2.frequency.value = 440
    o1.connect(filter)
    o2.connect(filter)
    filter.connect(g)
    g.connect(master)
    const now = ctx.currentTime
    g.gain.setTargetAtTime(0.15, now, 0.02)
    g.gain.setTargetAtTime(0, now + 0.42, 0.06)
    o1.start()
    o2.start()
    o1.stop(now + 0.6)
    o2.stop(now + 0.6)
  })
}
