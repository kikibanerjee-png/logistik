import { useState } from 'react'
import { db } from '../db'

interface Props {
  onBack: () => void
  onSaved: () => void
}

export default function AnfrageFormScreen({ onBack, onSaved }: Props) {
  const today = new Date().toISOString().split('T')[0]
  const [titel, setTitel] = useState('')
  const [note, setNote] = useState('')
  const [datum, setDatum] = useState(today)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!titel.trim()) { setError('Titel ist erforderlich.'); return }
    await db.anfragen.add({
      titel,
      note,
      datum,
      status: 'offen',
      createdAt: Date.now(),
    })
    onSaved()
  }

  return (
    <div className="flex flex-col h-full">
      <div className="safe-top px-4 pt-4 pb-3 flex items-center gap-3" style={{ background: '#185FA5' }}>
        <button onClick={onBack} className="text-white">← Zurück</button>
        <h1 className="text-white font-bold text-lg flex-1 text-center pr-10">Neue Anfrage</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pb-8 px-4 pt-4 space-y-4">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Titel *</label>
          <input
            type="text"
            value={titel}
            onChange={e => setTitel(e.target.value)}
            className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Notiz</label>
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            rows={4}
            className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400 resize-none"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Datum</label>
          <input
            type="date"
            value={datum}
            onChange={e => setDatum(e.target.value)}
            className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400"
          />
        </div>

        {error && <p className="text-red-500 text-xs">{error}</p>}

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm"
          style={{ background: '#185FA5' }}
        >
          Anlegen
        </button>
      </form>
    </div>
  )
}
