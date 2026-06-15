import { useState } from 'react'
import { db } from '../db'

interface Props {
  onBack: () => void
  onSaved: (id: number) => void
}

export default function KundeFormScreen({ onBack, onSaved }: Props) {
  const [form, setForm] = useState({
    firma: '', gf: '', str: '', plz: '', ort: '', tel: '', mail: '', note: ''
  })
  const [error, setError] = useState('')

  function set(key: string, value: string) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.firma.trim()) { setError('Firmenname ist erforderlich.'); return }
    if (!form.gf.trim()) { setError('Ansprechpartner ist erforderlich.'); return }
    const id = await db.kunden.add({ ...form, createdAt: Date.now() })
    onSaved(id as number)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="safe-top px-4 pt-4 pb-3 flex items-center gap-3" style={{ background: '#185FA5' }}>
        <button onClick={onBack} className="text-white">← Zurück</button>
        <h1 className="text-white font-bold text-lg flex-1 text-center pr-10">Neuer Kunde</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pb-8 px-4 pt-4 space-y-4">
        <Field label="Firmenname *" value={form.firma} onChange={v => set('firma', v)} />
        <Field label="Ansprechpartner *" value={form.gf} onChange={v => set('gf', v)} />
        <Field label="Straße & Hausnummer" value={form.str} onChange={v => set('str', v)} />
        <div className="grid grid-cols-5 gap-3">
          <div className="col-span-2">
            <Field label="PLZ" value={form.plz} onChange={v => set('plz', v)} inputMode="numeric" />
          </div>
          <div className="col-span-3">
            <Field label="Ort" value={form.ort} onChange={v => set('ort', v)} />
          </div>
        </div>
        <Field label="Telefon" value={form.tel} onChange={v => set('tel', v)} type="tel" />
        <Field label="E-Mail" value={form.mail} onChange={v => set('mail', v)} type="email" />
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Notizen</label>
          <textarea
            value={form.note}
            onChange={e => set('note', e.target.value)}
            rows={3}
            className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400 resize-none"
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

function Field({
  label, value, onChange, type = 'text', inputMode
}: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
}) {
  return (
    <div>
      <label className="text-xs text-gray-500 mb-1 block">{label}</label>
      <input
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400"
      />
    </div>
  )
}
