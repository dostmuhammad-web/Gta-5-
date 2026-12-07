import Game from './game/Game'
import StartScreen from './components/StartScreen'
import HUD from './components/HUD'
import PauseMenu from './components/PauseMenu'
import Notifications from './components/Notifications'
import { useInput } from './systems/input'
import { useGameStore } from './systems/store'

export default function App() {
  useInput()
  const { phase } = useGameStore()

  return (
    <div className="app">
      <Game />
      {phase !== 'intro' ? <HUD /> : null}
      {phase === 'intro' ? <StartScreen /> : null}
      {phase === 'paused' ? <PauseMenu /> : null}
      <Notifications />
    </div>
  )
}
