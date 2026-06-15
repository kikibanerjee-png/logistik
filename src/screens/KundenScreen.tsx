import { useState, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'

interface Props {
  onKundeClick: (id: number) => void
  onNeu: () => void
}

export default function KundenScreen({ onKundeClick, onNeu }: Props) {
  const [search, setSearch] = useState('')
  const [ortFilter, setOrtFilter] = useState<string[]>([])
  const [sortAsc, setSortAsc] = useState(true)

  const kunden = useLiveQuery(() => db.kunden.toArray(), [])
  const maschinen = useLiveQuery(() => db.maschinen.toArray(), [])

  const orte = useMemo(() => {
    if (!kunden) return []
    return [...new Set(kunden.map(k => k.ort).filter(Boolean))].sort()
  }, [kunden])

  const maschinenCount = useMemo(() => {
    const map: Record<number, number> = {}
    maschinen?.forEach(m => {
      map[m.kundeId] = (map[m.kundeId] ?? 0) + 1
    })
    return map
  }, [maschinen])

  const wartungWarn = useMemo(() => {
    const set = new Set<number>()
    maschinen?.forEach(m => {
      if (m.status === 'wartung' || m.status === 'defekt') set.add(m.kundeId)
    })
    return set
  }, [maschinen])

  const filtered = useMemo(() => {
    if (!kunden) return []
    let list = kunden
    const q = search.toLowerCase().trim()
    if (q) {
      list = list.filter(k =>
        k.firma.toLowerCase().includes(q) ||
        k.gf.toLowerCase().includes(q)
      )
    }
    if (ortFilter.length > 0) {
      list = list.filter(k => ortFilter.includes(k.ort))
    }
    list = [...list].sort((a, b) =>
      sortAsc ? a.firma.localeCompare(b.firma) : b.firma.localeCompare(a.firma)
    )
    return list
  }, [kunden, search, ortFilter, sortAsc])

  function toggleOrt(ort: string) {
    setOrtFilter(prev =>
      prev.includes(ort) ? prev.filter(o => o !== ort) : [...prev, ort]
    )
  }

  function reset() {
    setSearch('')
    setOrtFilter([])
    setSortAsc(true)
  }

  const total = kunden?.length ?? 0
  const shown = filtered.length

  return (
    <div className="flex flex-col h-full">
      {/* Topbar */}
      <div
        className="safe-top px-4 pt-4 pb-3"
        style={{ background: '#185FA5' }}
      >
        <h1 className="text-white font-bold text-lg text-center">Kunden</h1>
        <p className="text-center text-xs mt-0.5" style={{ color: '#B3D4F0' }}>
          Angezeigt: {shown} von {total}
          {(search || ortFilter.length > 0) && (
            <button onClick={reset} className="ml-2 underline">Zurücksetzen</button>
          )}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto pb-24 px-4 pt-4 space-y-3">
        {/* Search */}
        <input
          type="search"
          placeholder="Firma oder Ansprechpartner suchen…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full px-4 py-2.5 rounded-2xl border border-gray-200 bg-white text-sm outline-none focus:border-blue-400"
        />

        {/* Sort */}
        <button
          onClick={() => setSortAsc(a => !a)}
          className="flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-xl bg-white border border-gray-200"
          style={{ color: '#185FA5' }}
        >
          {sortAsc ? '↑ A–Z' : '↓ Z–A'}
        </button>

        {/* Ort chips */}
        {orte.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {orte.map(ort => (
              <button
                key={ort}
                onClick={() => toggleOrt(ort)}
                className="text-xs font-medium px-3 py-1 rounded-xl border transition-colors"
                style={
                  ortFilter.includes(ort)
                    ? { background: '#185FA5', color: '#fff', borderColor: '#185FA5' }
                    : { background: '#fff', color: '#555', borderColor: '#d1d5db' }
                }
              >
                {ort}
              </button>
            ))}
          </div>
        )}

        {/* Kundenliste */}
        {filtered.map(k => (
          <button
            key={k.id}
            onClick={() => onKundeClick(k.id!)}
            className="w-full bg-white rounded-2xl border border-gray-100 shadow-sm p-4 text-left active:scale-[0.99] transition-transform"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800">{k.firma}</p>
                <p className="text-gray-500 text-sm">{k.gf}</p>
                {k.ort && (
                  <p className="text-gray-400 text-xs mt-1">📍 {k.ort}</p>
                )}
              </div>
              <div className="shrink-0 text-right ml-3">
                <span className="text-xs text-gray-400">
                  {maschinenCount[k.id!] ?? 0} Maschinen
                </span>
                {wartungWarn.has(k.id!) && (
                  <p className="text-xs mt-0.5" style={{ color: '#854F0B' }}>⚠ Wartung</p>
                )}
              </div>
            </div>
          </button>
        ))}

        {filtered.length === 0 && (
          <p className="text-center text-gray-400 text-sm py-8">Keine Kunden gefunden.</p>
        )}
      </div>

      {/* Neu Button */}
      <div className="fixed bottom-16 left-1/2 -translate-x-1/2 w-full max-w-[430px] px-4 pb-3">
        <button
          onClick={onNeu}
          className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm"
          style={{ background: '#185FA5' }}
        >
          + Neuen Kunden anlegen
        </button>
      </div>
    </div>
  )
}
