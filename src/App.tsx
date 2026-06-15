import { useState, useEffect } from 'react'
import { hasPin, hashPin } from './utils/pin'
import { setActiveKey, getOrCreateSalt } from './utils/crypto'
import PinScreen from './components/PinScreen'
import BottomNav, { type Tab } from './components/BottomNav'
import KundenScreen from './screens/KundenScreen'
import DashboardScreen from './screens/DashboardScreen'
import SettingsScreen from './screens/SettingsScreen'
import KundeDetailScreen from './screens/KundeDetailScreen'
import KundeFormScreen from './screens/KundeFormScreen'
import KundeEditScreen from './screens/KundeEditScreen'
import MaschineFormScreen from './screens/MaschineFormScreen'
import MaschineEditScreen from './screens/MaschineEditScreen'
import AnfrageFormScreen from './screens/AnfrageFormScreen'

type Screen =
  | { type: 'main' }
  | { type: 'kundeDetail'; id: number }
  | { type: 'kundeForm' }
  | { type: 'kundeEdit'; id: number }
  | { type: 'maschineForm'; kundeId: number }
  | { type: 'maschineEdit'; id: number; kundeId: number }
  | { type: 'anfrageForm' }

const INACTIVITY_MS = 5 * 60 * 1000

async function initDefaultPin() {
  if (!hasPin()) {
    // Store salted hash for default PIN — user should change this on first use
    const salt = getOrCreateSalt()
    const hash = await hashPin('1234', salt)
    localStorage.setItem('pin_hash', hash)
  }
}

export default function App() {
  const [unlocked, setUnlocked] = useState(false)
  const [tab, setTab] = useState<Tab>('kunden')
  const [screen, setScreen] = useState<Screen>({ type: 'main' })

  // Init default PIN and inactivity lock
  useEffect(() => {
    initDefaultPin()
  }, [])

  useEffect(() => {
    if (!unlocked) return
    let timer: ReturnType<typeof setTimeout>

    function reset() {
      clearTimeout(timer)
      timer = setTimeout(() => { setActiveKey(null); setUnlocked(false) }, INACTIVITY_MS)
    }

    function onVisibility() {
      if (document.visibilityState === 'hidden') {
        clearTimeout(timer)
        timer = setTimeout(() => { setActiveKey(null); setUnlocked(false) }, INACTIVITY_MS)
      } else {
        reset()
      }
    }

    reset()
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('touchstart', reset)
    document.addEventListener('click', reset)

    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('touchstart', reset)
      document.removeEventListener('click', reset)
    }
  }, [unlocked])

  function navigate(s: Screen) {
    setScreen(s)
  }

  function goBack() {
    setScreen({ type: 'main' })
  }

  function changeTab(t: Tab) {
    setTab(t)
    setScreen({ type: 'main' })
  }

  if (!unlocked) {
    return <PinScreen onUnlock={() => setUnlocked(true)} />
  }

  function renderContent() {
    if (screen.type === 'kundeDetail') {
      return (
        <KundeDetailScreen
          kundeId={screen.id}
          onBack={goBack}
          onEdit={id => navigate({ type: 'kundeEdit', id })}
          onNeuMaschine={kundeId => navigate({ type: 'maschineForm', kundeId })}
          onEditMaschine={id => {
            const kundeId = (screen as { type: 'kundeDetail'; id: number }).id
            navigate({ type: 'maschineEdit', id, kundeId })
          }}
        />
      )
    }
    if (screen.type === 'kundeForm') {
      return (
        <KundeFormScreen
          onBack={goBack}
          onSaved={id => navigate({ type: 'kundeDetail', id })}
        />
      )
    }
    if (screen.type === 'kundeEdit') {
      return (
        <KundeEditScreen
          kundeId={screen.id}
          onBack={goBack}
          onSaved={() => navigate({ type: 'kundeDetail', id: screen.id })}
        />
      )
    }
    if (screen.type === 'maschineForm') {
      return (
        <MaschineFormScreen
          kundeId={screen.kundeId}
          onBack={() => navigate({ type: 'kundeDetail', id: screen.kundeId })}
          onSaved={() => navigate({ type: 'kundeDetail', id: screen.kundeId })}
        />
      )
    }
    if (screen.type === 'maschineEdit') {
      return (
        <MaschineEditScreen
          maschineId={screen.id}
          onBack={() => navigate({ type: 'kundeDetail', id: screen.kundeId })}
          onSaved={() => navigate({ type: 'kundeDetail', id: screen.kundeId })}
        />
      )
    }
    if (screen.type === 'anfrageForm') {
      return (
        <AnfrageFormScreen
          onBack={goBack}
          onSaved={goBack}
        />
      )
    }

    // Main screens
    if (tab === 'kunden') {
      return (
        <KundenScreen
          onKundeClick={id => navigate({ type: 'kundeDetail', id })}
          onNeu={() => navigate({ type: 'kundeForm' })}
        />
      )
    }
    if (tab === 'dashboard') {
      return (
        <DashboardScreen
          onNeuAnfrage={() => navigate({ type: 'anfrageForm' })}
        />
      )
    }
    return <SettingsScreen />
  }

  const isModal = screen.type !== 'main'

  return (
    <div style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, paddingBottom: isModal ? 0 : '64px' }}>
        {renderContent()}
      </div>
      {!isModal && <BottomNav active={tab} onChange={changeTab} />}
    </div>
  )
}
