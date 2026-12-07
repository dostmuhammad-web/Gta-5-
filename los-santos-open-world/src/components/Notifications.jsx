import { useGameStore } from '../systems/store'

const ICONS = {
  mission: '★',
  success: '✓',
  warn: '!',
  info: '•',
  money: '$',
}

export default function Notifications() {
  const { notifications } = useGameStore()
  return (
    <div className="notifications">
      {notifications.map((n) => (
        <div key={n.id} className={`notification notification-${n.type}`}>
          <span className="notification-icon">{ICONS[n.type] || '•'}</span>
          <span className="notification-text">{n.text}</span>
        </div>
      ))}
    </div>
  )
}
