import { useSyncExternalStore } from 'react'

const SAVE_KEY = 'los-santos-open-world-v1'

export const DEFAULT_SETTINGS = {
  sensitivity: 1,
  volume: 0.55,
  shadows: true,
  weather: 'clear',
  time: 17.35,
}

function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

const saved = typeof window !== 'undefined' ? loadSave() : null

let state = {
  phase: 'intro', // intro | playing | paused
  money: saved?.money ?? 7500,
  maxStamina: saved?.maxStamina ?? 100,
  missionIndex: saved?.missionIndex ?? 0,
  settings: { ...DEFAULT_SETTINGS, ...(saved?.settings || {}) },
  notifications: [],
}

const listeners = new Set()
let notifId = 1

export function getState() {
  return state
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useGameStore() {
  return useSyncExternalStore(subscribe, getState, getState)
}

function commit(patch, persist = false) {
  state = { ...state, ...patch }
  listeners.forEach((fn) => fn())
  if (persist) saveGame()
}

function saveGame() {
  try {
    window.localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        money: state.money,
        maxStamina: state.maxStamina,
        missionIndex: state.missionIndex,
        settings: state.settings,
      }),
    )
  } catch {
    /* storage unavailable */
  }
}

export function setPhase(phase) {
  commit({ phase })
}

export function setMoney(money) {
  commit({ money: Math.max(0, Math.round(money)) }, true)
}

export function addMoney(amount) {
  setMoney(state.money + amount)
}

export function spendMoney(amount) {
  if (state.money < amount) return false
  setMoney(state.money - amount)
  return true
}

export function setSettings(patch) {
  commit({ settings: { ...state.settings, ...patch } }, true)
}

export function setMissionIndex(index) {
  commit({ missionIndex: index }, true)
}

export function setMaxStamina(value) {
  commit({ maxStamina: value }, true)
}

export function notify(text, type = 'info', duration = 4200) {
  const id = notifId++
  commit({
    notifications: [...state.notifications, { id, text, type, duration }].slice(-5),
  })
  setTimeout(() => {
    commit({ notifications: state.notifications.filter((n) => n.id !== id) })
  }, duration)
}

export function resetSave() {
  try {
    window.localStorage.removeItem(SAVE_KEY)
  } catch {
    /* ignore */
  }
  commit({
    money: 7500,
    maxStamina: 100,
    missionIndex: 0,
    settings: DEFAULT_SETTINGS,
  })
}
