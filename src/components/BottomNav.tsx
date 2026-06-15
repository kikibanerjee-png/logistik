type Tab = 'kunden' | 'dashboard' | 'einstellungen'

interface Props {
  active: Tab
  onChange: (t: Tab) => void
}

export default function BottomNav({ active, onChange }: Props) {
  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'kunden', label: 'Kunden', icon: '🏢' },
    { key: 'dashboard', label: 'Übersicht', icon: '📊' },
    { key: 'einstellungen', label: 'Einstellungen', icon: '⚙️' },
  ]

  return (
    <nav
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white border-t border-gray-200 safe-bottom z-40"
      style={{ boxShadow: '0 -1px 8px rgba(0,0,0,0.06)' }}
    >
      <div className="flex">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className="flex-1 flex flex-col items-center gap-1 py-2 pt-3 text-xs font-medium transition-colors"
            style={{ color: active === tab.key ? '#185FA5' : '#9ca3af' }}
          >
            <span className="text-xl leading-none">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

export type { Tab }
