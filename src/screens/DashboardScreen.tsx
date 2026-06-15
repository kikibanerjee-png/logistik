import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import AnfrageCard from '../components/AnfrageCard'
import WartungModal from '../components/WartungModal'

interface Props {
  onNeuAnfrage: () => void
}

export default function DashboardScreen({ onNeuAnfrage }: Props) {
  const [tab, setTab] = useState<'offen' | 'erledigt'>('offen')
  const [wartungModal, setWartungModal] = useState<{ id: number; name: string } | null>(null)

  const anfragen = useLiveQuery(() => db.anfragen.toArray(), [])
  const maschinen = useLiveQuery(() => db.maschinen.toArray(), [])
  const kunden = useLiveQuery(() => db.kunden.toArray(), [])

  const sorted = anfragen ? [...anfragen].sort((a, b) => b.createdAt - a.createdAt) : []
  const offen = sorted.filter(a => a.status === 'offen')
  const erledigt = sorted.filter(a => a.status === 'erledigt')
  const wartungMaschinen = maschinen?.filter(m => m.status === 'wartung') ?? []

  const kundeMap: Record<number, string> = {}
  kunden?.forEach(k => { kundeMap[k.id!] = k.firma })

  async function toggleAnfrage(id: number, status: 'offen' | 'erledigt') {
    await db.anfragen.update(id, { status })
  }

  const shown = tab === 'offen' ? offen : erledigt

  return (
    <div className="flex flex-col h-full">
      <div className="safe-top px-4 pt-4 pb-3" style={{ background: '#185FA5' }}>
        <h1 className="text-white font-bold text-lg text-center">Übersicht</h1>
      </div>

      <div className="flex-1 overflow-y-auto pb-24 px-4 pt-4 space-y-4">
        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard
            label="Wartung fällig"
            value={wartungMaschinen.length}
            bg="#FAEEDA"
            text="#854F0B"
          />
          <StatCard
            label="Anfragen offen"
            value={offen.length}
            bg="#E6F1FB"
            text="#185FA5"
          />
          <StatCard
            label="Erledigt"
            value={erledigt.length}
            bg="#EAF3DE"
            text="#3B6D11"
          />
        </div>

        {/* Wartungsliste */}
        {wartungMaschinen.length > 0 && (
          <div>
            <h2 className="font-semibold text-gray-700 text-sm mb-2">Wartung fällig</h2>
            <div className="space-y-2">
              {wartungMaschinen.map(m => (
                <div key={m.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3 flex items-center gap-3">
                  <span className="text-lg">🔧</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">{m.name}</p>
                    <p className="text-xs text-gray-400">{kundeMap[m.kundeId] ?? 'Unbekannt'}</p>
                  </div>
                  <button
                    onClick={() => setWartungModal({ id: m.id!, name: m.name })}
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: '#EAF3DE', color: '#3B6D11' }}
                    title="Wartung abschließen"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Anfragen */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-700 text-sm">Anfragen</h2>
            <button
              onClick={onNeuAnfrage}
              className="text-xs font-medium px-3 py-1.5 rounded-xl text-white"
              style={{ background: '#185FA5' }}
            >
              + Neue Anfrage
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl mb-3">
            {(['offen', 'erledigt'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className="flex-1 py-1.5 rounded-xl text-sm font-medium transition-colors capitalize"
                style={
                  tab === t
                    ? { background: 'white', color: '#185FA5', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }
                    : { color: '#9ca3af' }
                }
              >
                {t === 'offen' ? `Offen (${offen.length})` : `Erledigt (${erledigt.length})`}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {shown.map(a => (
              <AnfrageCard key={a.id} anfrage={a} onToggle={toggleAnfrage} />
            ))}
            {shown.length === 0 && (
              <p className="text-center text-gray-400 text-sm py-6">
                {tab === 'offen' ? 'Keine offenen Anfragen.' : 'Keine erledigten Anfragen.'}
              </p>
            )}
          </div>
        </div>
      </div>

      {wartungModal && (
        <WartungModal
          maschineId={wartungModal.id}
          maschineName={wartungModal.name}
          onClose={() => setWartungModal(null)}
        />
      )}
    </div>
  )
}

function StatCard({ label, value, bg, text }: { label: string; value: number; bg: string; text: string }) {
  return (
    <div className="rounded-2xl p-3 text-center" style={{ background: bg }}>
      <p className="text-2xl font-bold" style={{ color: text }}>{value}</p>
      <p className="text-xs font-medium mt-0.5" style={{ color: text }}>{label}</p>
    </div>
  )
}
