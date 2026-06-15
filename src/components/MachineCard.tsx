import { useState, useRef } from 'react'
import { db, type Maschine, type MaschinenDatei } from '../db'

interface Props {
  maschine: Maschine
  dateien: MaschinenDatei[]
  onEdit: (id: number) => void
  onFileAdded: () => void
}

const statusConfig = {
  ok: { bg: '#EAF3DE', text: '#3B6D11', label: 'In Betrieb' },
  wartung: { bg: '#FAEEDA', text: '#854F0B', label: 'Wartung fällig' },
  defekt: { bg: '#FCEBEB', text: '#A32D2D', label: 'Außer Betrieb' },
}

function fmtDate(iso: string) {
  if (!iso) return '–'
  return new Date(iso).toLocaleDateString('de-DE')
}

export default function MachineCard({ maschine, dateien, onEdit, onFileAdded }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const st = statusConfig[maschine.status] ?? statusConfig.ok

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    await db.dateien.add({
      maschineId: maschine.id!,
      name: file.name,
      type: file.type,
      data: file,
    })
    setUploading(false)
    onFileAdded()
    e.target.value = ''
  }

  function openFile(file: MaschinenDatei) {
    const url = URL.createObjectURL(file.data)
    window.open(url)
  }

  async function deleteFile(id: number) {
    await db.dateien.delete(id)
    onFileAdded()
  }

  const dims = [maschine.b, maschine.t, maschine.h].filter(Boolean)

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
          style={{ background: '#E6F1FB' }}
        >
          🔧
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-gray-800 text-sm">{maschine.name}</span>
            {maschine.typ && (
              <span
                className="text-xs font-medium px-2 py-0.5 rounded-lg"
                style={{ background: '#E6F1FB', color: '#185FA5' }}
              >
                {maschine.typ}
              </span>
            )}
          </div>
          {maschine.mfr && (
            <p className="text-gray-400 text-xs mt-0.5">{maschine.mfr}</p>
          )}
        </div>
        <button
          onClick={() => onEdit(maschine.id!)}
          className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 shrink-0"
        >
          ✏️
        </button>
      </div>

      {/* Data rows */}
      <div className="px-4 pb-3 space-y-1.5">
        {maschine.sn && <DataRow label="Serien-Nr." value={maschine.sn} />}
        {maschine.kauf && <DataRow label="Kaufdatum" value={fmtDate(maschine.kauf)} />}
        {maschine.wartung && <DataRow label="Letzte Wartung" value={fmtDate(maschine.wartung)} />}
        {maschine.naechsteWartung && (
          <DataRow
            label="Nächste Wartung"
            value={fmtDate(maschine.naechsteWartung)}
            warn={new Date(maschine.naechsteWartung).getTime() - Date.now() <= 28 * 24 * 60 * 60 * 1000}
          />
        )}
        {maschine.standort && <DataRow label="Standort" value={maschine.standort} />}
        {(dims.length > 0 || maschine.kg) && (
          <DataRow
            label="Maße / Gewicht"
            value={[
              dims.length > 0 ? `${dims.join('×')} cm` : '',
              maschine.kg ? `${maschine.kg} kg` : '',
            ].filter(Boolean).join(' · ')}
          />
        )}
      </div>

      {/* Files */}
      <div className="px-4 pb-3">
        <div className="border border-dashed border-gray-200 rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400 font-medium">Dateien</span>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg"
              style={{ color: '#185FA5', background: '#E6F1FB' }}
            >
              📎 {uploading ? 'Lädt…' : 'Anhängen'}
            </button>
          </div>
          {dateien.length === 0 ? (
            <p className="text-xs text-gray-300 text-center py-1">Keine Dateien</p>
          ) : (
            <div className="space-y-1">
              {dateien.map(f => (
                <div key={f.id} className="flex items-center gap-2">
                  <button
                    onClick={() => openFile(f)}
                    className="flex-1 text-xs text-left text-gray-600 truncate underline decoration-dotted"
                  >
                    {f.name}
                  </button>
                  <button
                    onClick={() => deleteFile(f.id!)}
                    className="text-gray-300 text-xs hover:text-red-400"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
          <input ref={fileRef} type="file" className="hidden" onChange={handleFileUpload} />
        </div>
      </div>

      {/* Status badge */}
      <div className="px-4 pb-4">
        <span
          className="inline-flex items-center text-xs font-semibold px-3 py-1 rounded-xl"
          style={{ background: st.bg, color: st.text }}
        >
          {st.label}
        </span>
      </div>
    </div>
  )
}

function DataRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex gap-2 text-xs">
      <span className="text-gray-400 shrink-0 w-28">{label}</span>
      <span style={warn ? { color: '#854F0B', fontWeight: 600 } : { color: '#374151' }}>
        {warn ? '⚠ ' : ''}{value}
      </span>
    </div>
  )
}
