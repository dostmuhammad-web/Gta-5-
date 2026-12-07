import { initAudio, setVolume } from './audio'
import { getState, notify, setPhase } from './store'
import { runtime } from './runtime'

function lockPointer() {
  const canvas = document.querySelector('canvas')
  if (!canvas) return
  try {
    const result = canvas.requestPointerLock()
    if (result && typeof result.catch === 'function') result.catch(() => {})
  } catch {
    /* pointer lock can be blocked, controls still work with click */
  }
}

export function startGame() {
  initAudio()
  setVolume(getState().settings.volume)
  runtime.started = true
  setPhase('playing')
  lockPointer()
  setTimeout(() => notify('Welcome to Los Santos — the city is yours.', 'mission'), 700)
}

export function pauseGame() {
  if (getState().phase !== 'playing') return
  setPhase('paused')
  runtime.keys.clear()
}

export function resumeGame() {
  initAudio()
  setVolume(getState().settings.volume)
  setPhase('playing')
  lockPointer()
}

export function exitToIntro() {
  setPhase('intro')
  if (document.exitPointerLock) document.exitPointerLock()
  runtime.keys.clear()
}
