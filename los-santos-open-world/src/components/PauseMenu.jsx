import { useState } from 'react'
import { resumeGame, exitToIntro } from '../systems/session'
import { resetSave, setSettings, useGameStore, notify } from '../systems/store'
import { setVolume } from '../systems/audio'
import { runtime } from '../systems/runtime'
import { formatClock } from '../systems/helpers'

export default function PauseMenu() {
  const { settings, money, missionIndex } = useGameStore()
  const [timeValue, setTimeValue] = useState(() => runtime.time)

  const update = (patch) => setSettings(patch)

  const handleVolume = (e) => {
    const v = parseFloat(e.target.value)
    setVolume(v)
    update({ volume: v })
  }

  const handleTime = (e) => {
    const v = parseFloat(e.target.value)
    setTimeValue(v)
    runtime.time = v
    update({ time: v })
  }

  const handleReset = () => {
    resetSave()
    runtime.time = 17.35
    setTimeValue(17.35)
    notify('Progress reset — back to the beginning.', 'warn', 2800)
  }

  return (
    <div className="pause-overlay">
      <div className="pause-panel">
        <div className="pause-header">
          <div>
            <div className="pause-eyebrow">PAUSED</div>
            <h2 className="pause-title">Los Santos</h2>
          </div>
          <div className="pause-status">
            <div>{formatClock(runtime.time)} · {runtime.stats.district}</div>
            <div className="pause-status-sub">
              {formatMoney(money)} · Job {missionIndex + 1} of 5
            </div>
          </div>
        </div>

        <div className="pause-actions">
          <button className="btn btn-primary" type="button" onClick={resumeGame}>
            Resume
          </button>
          <button className="btn" type="button" onClick={exitToIntro}>
            Exit to title
          </button>
        </div>

        <div className="pause-section">
          <div className="pause-section-title">Settings</div>

          <label className="setting-row">
            <span className="setting-label">Master volume</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.volume}
              onChange={handleVolume}
            />
            <span className="setting-value">{Math.round(settings.volume * 100)}%</span>
          </label>

          <label className="setting-row">
            <span className="setting-label">Mouse sensitivity</span>
            <input
              type="range"
              min="0.2"
              max="2.5"
              step="0.05"
              value={settings.sensitivity}
              onChange={(e) => update({ sensitivity: parseFloat(e.target.value) })}
            />
            <span className="setting-value">{settings.sensitivity.toFixed(2)}×</span>
          </label>

          <label className="setting-row">
            <span className="setting-label">Time of day</span>
            <input
              type="range"
              min="0"
              max="23.9"
              step="0.1"
              value={timeValue}
              onChange={handleTime}
            />
            <span className="setting-value">{formatClock(timeValue)}</span>
          </label>

          <label className="setting-row">
            <span className="setting-label">Weather</span>
            <select
              className="setting-select"
              value={settings.weather}
              onChange={(e) => update({ weather: e.target.value })}
            >
              <option value="clear">Clear skies</option>
              <option value="rain">Rain</option>
              <option value="storm">Thunderstorm</option>
            </select>
            <span className="setting-value" />
          </label>

          <label className="setting-row setting-row-check">
            <span className="setting-label">Dynamic shadows</span>
            <input
              type="checkbox"
              checked={settings.shadows}
              onChange={(e) => update({ shadows: e.target.checked })}
            />
            <span className="setting-value">{settings.shadows ? 'On' : 'Off'}</span>
          </label>
        </div>

        <div className="pause-footer">
          <div className="pause-controls-hint">
            Mouse to look · WASD to move · E enter/exit · C camera · F interact
          </div>
          <button className="btn btn-danger" type="button" onClick={handleReset}>
            Reset progress
          </button>
        </div>
      </div>
    </div>
  )
}
