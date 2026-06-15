import { db, type Kunde, type Maschine, type Anfrage, type Einstellung } from '../db'

export async function exportData() {
  const kunden = await db.kunden.toArray()
  const maschinen = await db.maschinen.toArray()
  const anfragen = await db.anfragen.toArray()
  const einstellungen = await db.einstellungen.toArray()

  const data = JSON.stringify({ kunden, maschinen, anfragen, einstellungen }, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `logistik-backup-${new Date().toISOString().split('T')[0]}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export interface ImportResult {
  kunden: number
  maschinen: number
  anfragen: number
  einstellungen: number
}

export async function importData(file: File): Promise<ImportResult> {
  const text = await file.text()
  let parsed: any
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('Ungültige Datei — kein gültiges JSON.')
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Ungültiges Backup-Format.')
  }

  const kunden: Kunde[]       = Array.isArray(parsed.kunden)        ? parsed.kunden        : []
  const maschinen: Maschine[] = Array.isArray(parsed.maschinen)     ? parsed.maschinen     : []
  const anfragen: Anfrage[]   = Array.isArray(parsed.anfragen)      ? parsed.anfragen      : []
  const einstellungen: Einstellung[] = Array.isArray(parsed.einstellungen) ? parsed.einstellungen : []

  // Clear existing data, then import — preserves IDs so relations stay intact
  await db.transaction('rw', [db.kunden, db.maschinen, db.anfragen, db.einstellungen], async () => {
    await db.kunden.clear()
    await db.maschinen.clear()
    await db.anfragen.clear()
    await db.einstellungen.clear()

    for (const k of kunden)        await db.kunden.put(k)
    for (const m of maschinen)     await db.maschinen.put(m)
    for (const a of anfragen)      await db.anfragen.put(a)
    for (const s of einstellungen) await db.einstellungen.put(s)
  })

  return {
    kunden: kunden.length,
    maschinen: maschinen.length,
    anfragen: anfragen.length,
    einstellungen: einstellungen.length,
  }
}
