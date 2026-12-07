const R = 56
const C = 2 * Math.PI * R
const ARC = (240 / 360) * C
const MAX_MPH = 160

const TICKS = Array.from({ length: 13 }, (_, i) => {
  const deg = 150 + i * 20
  const rad = (deg * Math.PI) / 180
  const inner = i % 3 === 0 ? 46 : 50
  return {
    x1: 70 + Math.cos(rad) * inner,
    y1: 70 + Math.sin(rad) * inner,
    x2: 70 + Math.cos(rad) * 56,
    y2: 70 + Math.sin(rad) * 56,
    major: i % 3 === 0,
  }
})

export default function Speedometer({ stats }) {
  const mph = Math.max(0, Math.round(stats.speedMph || 0))
  const pct = Math.min(1, mph / MAX_MPH)
  const progress = pct * ARC
  const deg = 150 + pct * 240
  const rad = (deg * Math.PI) / 180
  const nx = 70 + Math.cos(rad) * 44
  const ny = 70 + Math.sin(rad) * 44
  const heli = stats.vehicleKind === 'helicopter'

  return (
    <div className="speedo">
      <svg viewBox="0 0 140 140" className="speedo-svg">
        <defs>
          <linearGradient id="speedGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6fe3c0" />
            <stop offset="55%" stopColor="#ffd24a" />
            <stop offset="100%" stopColor="#ff5f4a" />
          </linearGradient>
        </defs>
        <circle
          cx="70"
          cy="70"
          r={R}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="9"
          strokeDasharray={`${ARC} ${C}`}
          transform="rotate(150 70 70)"
          strokeLinecap="round"
        />
        <circle
          cx="70"
          cy="70"
          r={R}
          fill="none"
          stroke="url(#speedGrad)"
          strokeWidth="9"
          strokeDasharray={`${Math.max(0.001, progress)} ${C}`}
          transform="rotate(150 70 70)"
          strokeLinecap="round"
        />
        {TICKS.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.22)'}
            strokeWidth={t.major ? 1.8 : 1}
          />
        ))}
        <line
          x1="70"
          y1="70"
          x2={nx}
          y2={ny}
          stroke="#ffe066"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="70" cy="70" r="4.2" fill="#ffe066" />
      </svg>
      <div className="speedo-readout">
        <span className="speedo-value">{mph}</span>
        <span className="speedo-unit">MPH</span>
        <span className="speedo-gear">{stats.gear || 'N'}</span>
      </div>
      <div className="speedo-name">
        {stats.vehicleName || 'Vehicle'}
        {heli && stats.altitude > 1 ? (
          <span className="speedo-alt"> · {Math.round(stats.altitude)} m alt</span>
        ) : null}
      </div>
    </div>
  )
}
