import { useState } from 'react'
import { db, computeStatus } from '../db'
import { getMaschinentypen } from './SettingsScreen'

interface Props {
  kundeId: number
  onBack: () => void
  onSaved: () => void
}

export default function MaschineFormScreen({ kundeId, onBack, onSaved }: Props) {
  const typen = getMaschinentypen()
  const [form, setForm] = useState({
    name: '', mfr: '', sn: '', typ: typen[0] ?? '',
    kauf: '', wartung: '', naechsteWartung: '', status: 'ok' as 'ok' | 'wartung' | 'defekt',
    standort: '', b: '', t: '', h: '', kg: ''
  })
  const [error, setError] = useState('')

  function set(key: string, value: string) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Maschinenname ist erforderlich.'); return }
    const status = computeStatus(form)
    await db.maschinen.add({ ...form, status, kundeId })
    onSaved()
  }

  return (
    <div className="flex flex-col h-full">
      <div className="safe-top px-4 pt-4 pb-3 flex items-center gap-3" style={{ background: '#185FA5' }}>
        <button onClick={onBack} className="text-white">← Zurück</button>
        <h1 className="text-white font-bold text-lg flex-1 text-center pr-10">Neue Maschine</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pb-8 px-4 pt-4 space-y-4">
        <Field label="Maschinenname *" value={form.name} onChange={v => set('name', v)} />
        <Field label="Hersteller" value={form.mfr} onChange={v => set('mfr', v)} />
        <Field label="Seriennummer" value={form.sn} onChange={v => set('sn', v)} />

        <div>
          <label className="text-xs text-gray-500 mb-1 block">Typ</label>
          <select
            value={form.typ}
            onChange={e => set('typ', e.target.value)}
            className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white"
          >
            <option value="">– Kein Typ –</option>
            {typen.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <Field label="Kaufdatum" value={form.kauf} onChange={v => set('kauf', v)} type="date" />
        <Field label="Letzte Wartung" value={form.wartung} onChange={v => set('wartung', v)} type="date" />
        <Field label="Nächste Wartung" value={form.naechsteWartung} onChange={v => set('naechsteWartung', v)} type="date" hint="Innerhalb von 4 Wochen → automatisch Wartung fällig" />
        <Field label="Standort" value={form.standort} onChange={v => set('standort', v)} />

        <div className="grid grid-cols-3 gap-3">
          <Field label="Breite (cm)" value={form.b} onChange={v => set('b', v)} inputMode="decimal" />
          <Field label="Tiefe (cm)" value={form.t} onChange={v => set('t', v)} inputMode="decimal" />
          <Field label="Höhe (cm)" value={form.h} onChange={v => set('h', v)} inputMode="decimal" />
        </div>
        <Field label="Gewicht (kg)" value={form.kg} onChange={v => set('kg', v)} inputMode="decimal" />

        <div>
          <label className="text-xs text-gray-500 mb-1 block">Betriebsstatus</label>
          <select
            value={form.status}
            onChange={e => set('status', e.target.value)}
            className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white"
          >
            <option value="ok">In Betrieb</option>
            <option value="wartung">Wartung fällig</option>
            <option value="defekt">Außer Betrieb</option>
          </select>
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
  label, value, onChange, type = 'text', inputMode, hint
}: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  hint?: string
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
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  )
}
