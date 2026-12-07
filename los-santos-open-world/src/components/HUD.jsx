import { useEffect, useState } from 'react'
import Minimap from './Minimap'
import Speedometer from './Speedometer'
import { useGameStore } from '../systems/store'
import { formatMoney } from '../systems/helpers'
import { runtime } from '../systems/runtime'

function useRuntimeStats() {
  const [stats, setStats] = useState(() => ({ ...runtime.stats }))
  useEffect(() => {
    const id = setInterval(() => setStats({ ...runtime.stats }), 110)
    return () => clearInterval(id)
  }, [])
  return stats
}

export default function HUD() {
  const { money } = useGameStore()
  const stats = useRuntimeStats()
  const health = Math.round(stats.health ?? 100)
  const stamina = Math.round(stats.stamina ?? 100)
  const maxStamina = Math.max(1, stats.maxStamina ?? 100)
  const inVehicle = !!stats.inVehicle
  const distance = stats.missionDistance
  const firstPerson = stats.camMode === 'first'

  return (
    <div className="hud">
      <div className="hud-top-left">
        <div className="money">{formatMoney(money)}</div>
        <div className="mission-card">
          <div className="mission-eyebrow">CURRENT JOB</div>
          <div className="mission-name">{stats.missionName || 'Free roam'}</div>
          <div className="mission-meta">
            {stats.missionArea || 'Los Santos'}
            {inVehicle && stats.vehicleName ? ` · ${stats.vehicleName}` : ''}
            {typeof distance === 'number' ? ` · ${Math.round(distance)} m` : ''}
          </div>
        </div>
      </div>

      <div className="hud-top-right">
        <div className="clock">{stats.clock || '17:21'}</div>
        <div className="district">{stats.district || 'Los Santos'}</div>
        <div className="vitals">
          <div className="vital">
            <span className="vital-label">HP</span>
            <div className="vital-track">
              <div
                className="vital-fill vital-health"
                style={{ width: `${Math.max(0, Math.min(100, health))}%` }}
              />
            </div>
          </div>
          <div className="vital">
            <span className="vital-label">ST</span>
            <div className="vital-track">
              <div
                className="vital-fill vital-stamina"
                style={{ width: `${Math.max(0, Math.min(100, (stamina / maxStamina) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="hud-bottom-left">
        <Minimap />
        <div className="controls-hint">
          <span><b>WASD</b> move</span>
          <span><b>SHIFT</b> sprint</span>
          <span><b>SPACE</b> jump</span>
          <span><b>E</b> vehicle</span>
          <span><b>F</b> interact</span>
          <span><b>C</b> camera</span>
          <span><b>H</b> horn</span>
          <span><b>ESC</b> pause</span>
        </div>
      </div>

      <div className="hud-bottom-right">
        {inVehicle ? (
          <Speedometer stats={stats} />
        ) : (
          <div className="onfoot-panel">
            <div className="onfoot-title">LOS SANTOS</div>
            <div className="onfoot-sub">Free roam · on foot</div>
          </div>
        )}
      </div>

      <div className="hud-center-bottom">
        {stats.interact ? <div className="interact-pill">{stats.interact}</div> : null}
        {stats.prompt ? <div className="prompt-pill">{stats.prompt}</div> : null}
      </div>

      {firstPerson ? <div className="crosshair" /> : null}
    </div>
  )
}
