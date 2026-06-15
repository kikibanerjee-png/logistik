import { useState } from 'react'
import { db, computeStatus } from '../db'

interface Props {
  maschineId: number
  maschineName: string
  onClose: () => void
}

export default function WartungModal({ maschineId, maschineName, onClose }: Props) {
  const today = new Date().toISOString().split('T')[0]
  const [erledigt, setErledigt] = useState(today)
  const [naechste, setNaechste] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!erledigt) return
    setSaving(true)
    const maschine = await db.maschinen.get(maschineId)
    if (maschine) {
      const updated = {
        ...maschine,
        wartung: erledigt,
        naechsteWartung: naechste,
      }
      updated.status = computeStatus(updated)
      await db.maschinen.update(maschineId, {
        wartung: erledigt,
        naechsteWartung: naechste,
        status: updated.status,
      })
    }
    setSaving(false)
    onClose()
  }

  function fmtLabel(iso: string) {
    if (!iso) return ''
    return new Date(iso).toLocaleDateString('de-DE')
  }

  const in4weeks = naechste
    ? new Date(naechste).getTime() - Date.now() <= 28 * 24 * 60 * 60 * 1000
    : false

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div
        className="w-full max-w-[430px] rounded-t-3xl p-6 pb-10"
        style={{ background: 'var(--bg-card)' }}
      >
        {/* Handle */}
        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto mb-5" />

        <h2 className="font-bold text-gray-800 text-base mb-1">Wartung abschließen</h2>
        <p className="text-gray-500 text-sm mb-5">{maschineName}</p>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Wartung erledigt am *</label>
            <input
              type="date"
              value={erledigt}
              onChange={e => setErledigt(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400"
            />
            {erledigt && (
              <p className="text-xs text-gray-400 mt-1">{fmtLabel(erledigt)}</p>
            )}
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Nächste Wartung fällig am</label>
            <input
              type="date"
              value={naechste}
              onChange={e => setNaechste(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400"
            />
            {naechste && (
              <p className="text-xs mt-1" style={{ color: in4weeks ? '#854F0B' : '#6b7280' }}>
                {in4weeks ? '⚠ Innerhalb von 4 Wochen – Status bleibt Wartung fällig' : fmtLabel(naechste)}
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl font-semibold text-sm border border-gray-200 text-gray-500"
          >
            Abbrechen
          </button>
          <button
            onClick={handleSave}
            disabled={!erledigt || saving}
            className="flex-1 py-3 rounded-2xl font-semibold text-sm text-white disabled:opacity-50"
            style={{ background: '#3B6D11' }}
          >
            {saving ? 'Speichern…' : '✓ Speichern'}
          </button>
        </div>
      </div>
    </div>
  )
}
