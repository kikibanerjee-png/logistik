import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import MachineCard from '../components/MachineCard'

interface Props {
  kundeId: number
  onBack: () => void
  onEdit: (id: number) => void
  onNeuMaschine: (kundeId: number) => void
  onEditMaschine: (id: number) => void
}

export default function KundeDetailScreen({ kundeId, onBack, onEdit, onNeuMaschine, onEditMaschine }: Props) {
  const [search, setSearch] = useState('')
  const [typFilter, setTypFilter] = useState<string | null>(null)
  const [, setRefresh] = useState(0)

  const kunde = useLiveQuery(() => db.kunden.get(kundeId), [kundeId])
  const maschinen = useLiveQuery(() =>
    db.maschinen.where('kundeId').equals(kundeId).toArray(), [kundeId]
  )
  const allDateien = useLiveQuery(() =>
    db.dateien.toArray(), []
  )

  if (!kunde) return null

  const initials = kunde.firma.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const typen = [...new Set(maschinen?.map(m => m.typ).filter(Boolean) ?? [])]

  const filtered = (maschinen ?? []).filter(m => {
    const q = search.toLowerCase()
    if (q && !m.name.toLowerCase().includes(q)) return false
    if (typFilter && m.typ !== typFilter) return false
    return true
  })

  const dateienMap: Record<number, { id?: number; maschineId: number; name: string; type: string; data: Blob }[]> = {}
  allDateien?.forEach(d => {
    if (!dateienMap[d.maschineId]) dateienMap[d.maschineId] = []
    dateienMap[d.maschineId].push(d)
  })

  return (
    <div className="flex flex-col h-full">
      {/* Hero */}
      <div className="safe-top px-4 pt-4 pb-5" style={{ background: '#185FA5' }}>
        <div className="flex items-center justify-between mb-4">
          <button onClick={onBack} className="text-white text-sm flex items-center gap-1">
            ← Zurück
          </button>
          <button
            onClick={() => onEdit(kundeId)}
            className="text-white text-sm px-3 py-1 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            ✏️ Bearbeiten
          </button>
        </div>
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white shrink-0"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            {initials}
          </div>
          <div>
            <h1 className="text-white font-bold text-xl">{kunde.firma}</h1>
            <p className="text-sm" style={{ color: '#B3D4F0' }}>{kunde.gf}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-20 px-4 pt-4 space-y-4">
        {/* Kontakt info */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-2">
          {(kunde.str || kunde.plz || kunde.ort) && (
            <InfoRow icon="📍" value={[kunde.str, [kunde.plz, kunde.ort].filter(Boolean).join(' ')].filter(Boolean).join('\n')} />
          )}
          {kunde.tel && <InfoRow icon="📞" value={kunde.tel} />}
          {kunde.mail && <InfoRow icon="✉️" value={kunde.mail} />}
          {kunde.gf && <InfoRow icon="👤" value={kunde.gf} />}
        </div>

        {/* Notiz */}
        {kunde.note && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-xs text-gray-400 mb-1 font-medium">Notiz</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{kunde.note}</p>
          </div>
        )}

        {/* Maschinen */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-700 text-sm">
              Maschinen ({maschinen?.length ?? 0})
            </h2>
            <button
              onClick={() => onNeuMaschine(kundeId)}
              className="text-xs font-medium px-3 py-1.5 rounded-xl text-white"
              style={{ background: '#185FA5' }}
            >
              + Hinzufügen
            </button>
          </div>

          <input
            type="search"
            placeholder="Maschine suchen…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl border border-gray-200 bg-white text-sm outline-none focus:border-blue-400 mb-3"
          />

          {/* Typ-filter chips */}
          {typen.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {typen.map(t => (
                <button
                  key={t}
                  onClick={() => setTypFilter(f => f === t ? null : t)}
                  className="text-xs font-medium px-3 py-1 rounded-xl border transition-colors"
                  style={
                    typFilter === t
                      ? { background: '#185FA5', color: '#fff', borderColor: '#185FA5' }
                      : { background: '#fff', color: '#555', borderColor: '#d1d5db' }
                  }
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {filtered.map(m => (
              <MachineCard
                key={m.id}
                maschine={m}
                dateien={dateienMap[m.id!] ?? []}
                onEdit={onEditMaschine}
                onFileAdded={() => setRefresh(r => r + 1)}
              />
            ))}
            {filtered.length === 0 && (
              <p className="text-center text-gray-400 text-sm py-6">Keine Maschinen.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon, value }: { icon: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-base shrink-0 mt-0.5">{icon}</span>
      <p className="text-sm text-gray-700 whitespace-pre-wrap">{value}</p>
    </div>
  )
}
