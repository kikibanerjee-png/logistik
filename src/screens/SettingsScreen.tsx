import { useState, useEffect, useRef } from 'react'
import { verifyPin, setPin } from '../utils/pin'
import { exportData, importData, type ImportResult } from '../utils/export'
import { getTheme, applyTheme, type Theme } from '../utils/theme'
import { db } from '../db'

const APP_VERSION = '1.0.0'
const TYPEN_KEY = 'maschinentypen'

export function getMaschinentypen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(TYPEN_KEY) ?? '[]')
  } catch {
    return []
  }
}

function saveMaschinentypen(list: string[]) {
  localStorage.setItem(TYPEN_KEY, JSON.stringify(list))
}

export default function SettingsScreen() {
  const [pinAlt, setPinAlt] = useState('')
  const [pinNeu, setPinNeu] = useState('')
  const [pinBest, setPinBest] = useState('')
  const [pinMsg, setPinMsg] = useState('')

  const [typen, setTypen] = useState<string[]>(getMaschinentypen)
  const [typInput, setTypInput] = useState('')
  const [theme, setTheme] = useState<Theme>(getTheme)
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [importing, setImporting] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)
  const typRef = useRef<HTMLInputElement>(null)

  function toggleTheme(t: Theme) {
    applyTheme(t)
    setTheme(t)
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setImporting(true)
    setImportMsg(null)
    try {
      const result: ImportResult = await importData(file)
      setImportMsg({
        ok: true,
        text: `Import erfolgreich: ${result.kunden} Kunden, ${result.maschinen} Maschinen, ${result.anfragen} Anfragen.`,
      })
    } catch (err: any) {
      setImportMsg({ ok: false, text: err.message ?? 'Import fehlgeschlagen.' })
    } finally {
      setImporting(false)
    }
  }

  // sync typen to state on mount
  useEffect(() => {
    setTypen(getMaschinentypen())
  }, [])

  async function handlePinChange(e: React.FormEvent) {
    e.preventDefault()
    setPinMsg('')
    if (!pinAlt || !pinNeu || !pinBest) {
      setPinMsg('Alle Felder ausfüllen.')
      return
    }
    if (pinNeu !== pinBest) {
      setPinMsg('Neuer PIN stimmt nicht überein.')
      return
    }
    if (pinNeu.length !== 4 || !/^\d{4}$/.test(pinNeu)) {
      setPinMsg('PIN muss 4 Ziffern haben.')
      return
    }
    const ok = await verifyPin(pinAlt)
    if (!ok) {
      setPinMsg('Aktueller PIN ist falsch.')
      return
    }

    // Read all data decrypted with the OLD key before switching
    const [kunden, maschinen, anfragen, einstellungen] = await Promise.all([
      db.kunden.toArray(),
      db.maschinen.toArray(),
      db.anfragen.toArray(),
      db.einstellungen.toArray(),
    ])

    // Switch to new PIN — new key becomes active
    await setPin(pinNeu)

    // Write each record back through the proxy: it will re-encrypt with the new key
    for (const k of kunden)        await db.kunden.put(k)
    for (const m of maschinen)     await db.maschinen.put(m)
    for (const a of anfragen)      await db.anfragen.put(a)
    for (const s of einstellungen) await db.einstellungen.put(s)

    setPinMsg('PIN erfolgreich geändert!')
    setPinAlt(''); setPinNeu(''); setPinBest('')
  }

  function addTyp() {
    const t = typInput.trim()
    if (!t || typen.includes(t)) return
    const next = [...typen, t]
    saveMaschinentypen(next)
    setTypen(next)
    setTypInput('')
  }

  function deleteTyp(typ: string) {
    const next = typen.filter(t => t !== typ)
    saveMaschinentypen(next)
    setTypen(next)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="safe-top px-4 pt-4 pb-3" style={{ background: '#185FA5' }}>
        <h1 className="text-white font-bold text-lg text-center">Einstellungen</h1>
      </div>

      <div className="flex-1 overflow-y-auto pb-24 px-4 pt-4 space-y-4">

        {/* PIN ändern */}
        <Section title="PIN ändern">
          <form onSubmit={handlePinChange} className="space-y-3">
            <PinInput label="Aktueller PIN" value={pinAlt} onChange={setPinAlt} />
            <PinInput label="Neuer PIN" value={pinNeu} onChange={setPinNeu} />
            <PinInput label="Neuer PIN bestätigen" value={pinBest} onChange={setPinBest} />
            {pinMsg && (
              <p className={`text-xs ${pinMsg.includes('erfolgreich') ? 'text-green-600' : 'text-red-500'}`}>
                {pinMsg}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-2xl text-white font-semibold text-sm"
              style={{ background: '#185FA5' }}
            >
              PIN speichern
            </button>
          </form>
        </Section>

        {/* Maschinentypen */}
        <Section title="Maschinentypen">
          <div className="space-y-2 mb-3">
            {typen.length === 0 && (
              <p className="text-xs text-gray-400">Noch keine Typen konfiguriert.</p>
            )}
            {typen.map(t => (
              <div key={t} className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2">
                <span className="text-sm text-gray-700">{t}</span>
                <button onClick={() => deleteTyp(t)} className="text-gray-300 text-sm hover:text-red-400">✕</button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              ref={typRef}
              type="text"
              placeholder="Neuer Typ…"
              value={typInput}
              onChange={e => setTypInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addTyp()}
              className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400"
            />
            <button
              onClick={addTyp}
              className="px-4 py-2 rounded-xl text-white text-sm font-medium"
              style={{ background: '#185FA5' }}
            >
              Hinzufügen
            </button>
          </div>
        </Section>

        {/* Darstellung */}
        <Section title="Darstellung">
          <div className="flex gap-3">
            {(['light', 'dark'] as Theme[]).map(t => (
              <button
                key={t}
                onClick={() => toggleTheme(t)}
                className="flex-1 flex flex-col items-center gap-2 py-3 rounded-2xl border-2 transition-all"
                style={
                  theme === t
                    ? { borderColor: '#185FA5', background: '#E6F1FB' }
                    : { borderColor: 'var(--border)', background: 'var(--bg-muted)' }
                }
              >
                <span className="text-2xl">{t === 'light' ? '☀️' : '🌙'}</span>
                <span
                  className="text-xs font-semibold"
                  style={{ color: theme === t ? '#185FA5' : 'var(--text-2)' }}
                >
                  {t === 'light' ? 'Tag' : 'Nacht'}
                </span>
              </button>
            ))}
          </div>
        </Section>

        {/* Export + Import */}
        <Section title="Daten">
          <div className="space-y-3">
            <button
              onClick={exportData}
              className="w-full py-3 rounded-2xl font-semibold text-sm border-2"
              style={{ borderColor: '#185FA5', color: '#185FA5' }}
            >
              📤 Daten exportieren (JSON)
            </button>

            {/* Hidden file input */}
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImport}
            />

            <button
              onClick={() => { setImportMsg(null); importRef.current?.click() }}
              disabled={importing}
              className="w-full py-3 rounded-2xl font-semibold text-sm border-2 transition-opacity disabled:opacity-50"
              style={{ borderColor: '#3B6D11', color: '#3B6D11' }}
            >
              {importing ? 'Wird importiert…' : '📥 Backup wiederherstellen'}
            </button>

            {importMsg && (
              <p className={`text-xs text-center px-1 ${importMsg.ok ? 'text-green-600' : 'text-red-500'}`}>
                {importMsg.text}
              </p>
            )}

            <p className="text-xs text-gray-400 text-center leading-relaxed">
              Beim Import werden alle vorhandenen Daten durch das Backup ersetzt.
            </p>
          </div>
        </Section>

        {/* Version */}
        <div className="text-center text-xs text-gray-300 pb-4">
          Logistik App v{APP_VERSION}
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <h2 className="font-semibold text-gray-700 text-sm mb-3">{title}</h2>
      {children}
    </div>
  )
}

function PinInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs text-gray-500 mb-1 block">{label}</label>
      <input
        type="password"
        inputMode="numeric"
        maxLength={4}
        value={value}
        onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400 tracking-widest"
        placeholder="••••"
      />
    </div>
  )
}
