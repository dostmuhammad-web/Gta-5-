import { startGame } from '../systems/session'
import { useGameStore } from '../systems/store'
import { formatMoney } from '../systems/helpers'

const CONTROLS = [
  ['W A S D', 'Move / drive'],
  ['SHIFT', 'Sprint / boost'],
  ['SPACE', 'Jump / handbrake / rise'],
  ['E', 'Enter & exit vehicle'],
  ['F', 'Interact & services'],
  ['C', 'Cycle camera'],
  ['H', 'Horn'],
  ['MOUSE', 'Look around'],
  ['ESC', 'Pause & settings'],
]

export default function StartScreen() {
  const { money, missionIndex } = useGameStore()

  return (
    <div className="start-screen">
      <div className="start-vignette" />
      <div className="start-inner">
        <div className="start-eyebrow">A LIVING, BREATHING CITY</div>
        <h1 className="start-title">
          LOS <span>SANTOS</span>
        </h1>
        <div className="start-subtitle">OPEN WORLD</div>
        <p className="start-blurb">
          Drive the boulevards, weave through traffic, dodge the palms and chase the
          horizon. Five jobs are waiting across the city — from Mirror Park to the
          Port of Los Santos. The city is yours.
        </p>

        <button className="start-button" type="button" onClick={startGame}>
          <span className="start-button-label">ENTER LOS SANTOS</span>
          <span className="start-button-arrow">→</span>
        </button>

        <div className="start-save">
          <span className="start-save-money">BANK {formatMoney(money)}</span>
          <span className="start-save-dot">·</span>
          <span>JOB {missionIndex + 1} OF 5</span>
          <span className="start-save-dot">·</span>
          <span>PROGRESS AUTO-SAVED</span>
        </div>

        <div className="start-controls">
          {CONTROLS.map(([key, label]) => (
            <div className="start-control" key={key}>
              <span className="start-key">{key}</span>
              <span className="start-control-label">{label}</span>
            </div>
          ))}
        </div>

        <div className="start-footer">
          Built with React · Three.js · React Three Fiber
          <span className="start-footer-dot">·</span>
          Click to capture the mouse
        </div>
      </div>
    </div>
  )
}
