import Dexie, { type Table } from 'dexie'
import { encryptRecord, decryptRecord, hasEncryptedFields } from './utils/crypto'

export interface Kunde {
  id?: number
  firma: string
  gf: string
  str: string
  plz: string
  ort: string
  tel: string
  mail: string
  note: string
  createdAt: number
}

export interface Maschine {
  id?: number
  kundeId: number
  name: string
  mfr: string
  sn: string
  typ: string
  kauf: string
  wartung: string
  naechsteWartung: string   // ISO date — triggers auto-status when within 4 weeks
  status: 'ok' | 'wartung' | 'defekt'
  standort: string
  b: string
  t: string
  h: string
  kg: string
}

/** Returns 'wartung' if naechsteWartung is set and within 28 days, else keeps given status. */
export function computeStatus(m: Pick<Maschine, 'naechsteWartung' | 'status'>): Maschine['status'] {
  if (m.status === 'defekt') return 'defekt'
  if (m.naechsteWartung) {
    const diff = new Date(m.naechsteWartung).getTime() - Date.now()
    if (diff <= 28 * 24 * 60 * 60 * 1000) return 'wartung'
  }
  return m.status
}

export interface MaschinenDatei {
  id?: number
  maschineId: number
  name: string
  type: string
  data: Blob
}

export interface Anfrage {
  id?: number
  titel: string
  note: string
  datum: string
  status: 'offen' | 'erledigt'
  createdAt: number
}

export interface Einstellung {
  key: string
  value: string
}

class LogistikDB extends Dexie {
  kunden!: Table<Kunde>
  maschinen!: Table<Maschine>
  dateien!: Table<MaschinenDatei>
  anfragen!: Table<Anfrage>
  einstellungen!: Table<Einstellung>

  constructor() {
    super('LogistikDB')
    this.version(1).stores({
      kunden: '++id, ort, firma',
      maschinen: '++id, kundeId, typ, status',
      dateien: '++id, maschineId',
      anfragen: '++id, status',
      einstellungen: 'key'
    })
  }
}

export const db = new LogistikDB()

// ── Transparent AES-256-GCM encryption layer ────────────────────────────────
// Replaces each Dexie table with a Proxy that encrypts on write and decrypts
// on read. The dateien table (Blobs) is left unencrypted.
// useLiveQuery reactivity is preserved because all actual IDB calls still go
// through the underlying Dexie table (target.*), which Dexie tracks internally.

type AnyTable = Table<any, any>

function decryptAll(rows: any[]): Promise<any[]> {
  return Promise.all(rows.map(r => decryptRecord(r)))
}

function makeEncryptedProxy(target: AnyTable, tableName: string): AnyTable {
  if (tableName === 'dateien') return target

  // Use a real JS Proxy so all internal Dexie properties (schema, name, _db, etc.)
  // are forwarded transparently — only CRUD methods are intercepted.
  return new Proxy(target, {
    get(t: any, prop: string | symbol) {
      // ── reads ────────────────────────────────────────────────────────────
      if (prop === 'toArray') return () => t.toArray().then(decryptAll)

      if (prop === 'get') return (id: any) =>
        t.get(id).then((r: any) => (r ? decryptRecord(r) : r))

      if (prop === 'where') return (fieldOrCriteria: any) => {
        const col = t.where(fieldOrCriteria) as any
        return new Proxy(col, {
          get(c: any, p: string | symbol) {
            if (p === 'equals') return (val: any) => {
              const c2 = c.equals(val) as any
              return new Proxy(c2, {
                get(c3: any, p2: string | symbol) {
                  if (p2 === 'toArray') return () => c3.toArray().then(decryptAll)
                  const v = c3[p2]
                  return typeof v === 'function' ? v.bind(c3) : v
                }
              })
            }
            const v = c[p]
            return typeof v === 'function' ? v.bind(c) : v
          }
        })
      }

      if (prop === 'orderBy') return (field: any) => {
        const col = t.orderBy(field) as any
        return new Proxy(col, {
          get(c: any, p: string | symbol) {
            if (p === 'toArray') return () => c.toArray().then(decryptAll)
            if (p === 'reverse') return () => {
              const rev = c.reverse() as any
              return new Proxy(rev, {
                get(r: any, p2: string | symbol) {
                  if (p2 === 'toArray') return () => r.toArray().then(decryptAll)
                  const v = r[p2]
                  return typeof v === 'function' ? v.bind(r) : v
                }
              })
            }
            const v = c[p]
            return typeof v === 'function' ? v.bind(c) : v
          }
        })
      }

      // ── writes ───────────────────────────────────────────────────────────
      if (prop === 'add') return (obj: any) =>
        encryptRecord(tableName, obj).then(enc => t.add(enc))

      if (prop === 'put') return (obj: any) =>
        encryptRecord(tableName, obj).then(enc => t.put(enc))

      if (prop === 'update') return async (id: any, changes: any) => {
        if (!hasEncryptedFields(changes)) return t.update(id, changes)
        const existing = await t.get(id)
        const decrypted = existing ? await decryptRecord(existing) : {}
        const merged = { ...decrypted, ...changes }
        const reEncrypted = await encryptRecord(tableName, merged)
        return t.update(id, reEncrypted)
      }

      if (prop === 'delete') return (id: any) => t.delete(id)

      // ── forward everything else (Dexie internals, hooks, etc.) ───────────
      const val = t[prop]
      return typeof val === 'function' ? val.bind(t) : val
    }
  }) as AnyTable
}

// Patch the db instance — all existing imports of `db` get encrypted tables automatically
;(db as any).kunden        = makeEncryptedProxy(db.kunden,        'kunden')
;(db as any).maschinen     = makeEncryptedProxy(db.maschinen,     'maschinen')
;(db as any).anfragen      = makeEncryptedProxy(db.anfragen,      'anfragen')
;(db as any).einstellungen = makeEncryptedProxy(db.einstellungen, 'einstellungen')
// db.dateien is left as-is (Blob storage, not text)
