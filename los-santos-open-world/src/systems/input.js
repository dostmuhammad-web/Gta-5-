import { useEffect } from 'react'
import { getState } from './store'
import { emitAction, runtime } from './runtime'
import { pauseGame, resumeGame } from './session'

const PREVENT = new Set([
  'Space',
  'Tab',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
])

export function useInput() {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return
      if (PREVENT.has(e.code)) e.preventDefault()
      runtime.keys.add(e.code)
      if (e.repeat) return

      const phase = getState().phase
      if (e.code === 'Escape') {
        if (phase === 'paused') resumeGame()
        return
      }
      if (phase !== 'playing') return
      if (e.code === 'KeyE') emitAction('enterExit')
      else if (e.code === 'KeyF') emitAction('interact')
      else if (e.code === 'KeyC') emitAction('camera')
      else if (e.code === 'KeyH') emitAction('horn')
    }

    const onKeyUp = (e) => {
      runtime.keys.delete(e.code)
    }

    const onBlur = () => runtime.keys.clear()

    const onMouseMove = (e) => {
      if (!runtime.pointerLocked) return
      runtime.mouseDX += e.movementX || 0
      runtime.mouseDY += e.movementY || 0
    }

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement != null
      runtime.pointerLocked = locked
      if (!locked && getState().phase === 'playing') pauseGame()
    }

    window.addEventListener('keydown', onKeyDown, { passive: false })
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('pointerlockchange', onPointerLockChange)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
    }
  }, [])
}
