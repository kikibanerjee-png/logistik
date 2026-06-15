// AES-256-GCM encryption · PBKDF2 key derivation from PIN

// ── Brute-force lockout ────────────────────────────────────────────────────
const MAX_ATTEMPTS = 5
const LOCKOUT_MS   = 30_000 // 30 seconds

export function getFailedAttempts(): number {
  return parseInt(localStorage.getItem('pin_attempts') ?? '0', 10)
}

export function getLockoutUntil(): number {
  return parseInt(localStorage.getItem('pin_lockout') ?? '0', 10)
}

export function isLockedOut(): boolean {
  return Date.now() < getLockoutUntil()
}

export function recordFailedAttempt(): void {
  const attempts = getFailedAttempts() + 1
  localStorage.setItem('pin_attempts', String(attempts))
  if (attempts >= MAX_ATTEMPTS) {
    localStorage.setItem('pin_lockout', String(Date.now() + LOCKOUT_MS))
    localStorage.setItem('pin_attempts', '0')
  }
}

export function resetFailedAttempts(): void {
  localStorage.removeItem('pin_attempts')
  localStorage.removeItem('pin_lockout')
}

let activeKey: CryptoKey | null = null

export function setActiveKey(key: CryptoKey | null) {
  activeKey = key
}

export function hasActiveKey(): boolean {
  return activeKey !== null
}

/** Create or load the random PBKDF2 salt stored in localStorage. */
export function getOrCreateSalt(): Uint8Array {
  const stored = localStorage.getItem('enc_salt')
  if (stored) return Uint8Array.from(atob(stored), c => c.charCodeAt(0))
  const salt = crypto.getRandomValues(new Uint8Array(16))
  localStorage.setItem('enc_salt', btoa(String.fromCharCode(...salt)))
  return salt
}

/** Derive an AES-256-GCM CryptoKey from a PIN + salt via PBKDF2 (100 k iterations). */
export async function deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw' as const,
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100_000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

// ── Internal AES-GCM helpers ───────────────────────────────────────────────

async function encryptBytes(data: unknown): Promise<string> {
  if (!activeKey) throw new Error('No encryption key active')
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encoded = new TextEncoder().encode(JSON.stringify(data))
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, activeKey, encoded)
  const out = new Uint8Array(12 + encrypted.byteLength)
  out.set(iv, 0)
  out.set(new Uint8Array(encrypted), 12)
  return btoa(String.fromCharCode(...out))
}

async function decryptBytes(b64: string): Promise<unknown> {
  if (!activeKey) throw new Error('No encryption key active')
  const buf = Uint8Array.from(atob(b64), c => c.charCodeAt(0))
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: buf.slice(0, 12) },
    activeKey,
    buf.slice(12)
  )
  return JSON.parse(new TextDecoder().decode(decrypted))
}

// ── Per-table field config ─────────────────────────────────────────────────
// Fields kept as plaintext so Dexie can use them as IDB indexes / foreign keys.
// Everything else is encrypted into the `_e` blob.

const PLAIN: Record<string, Set<string>> = {
  kunden:        new Set(['id', 'createdAt']),
  maschinen:     new Set(['id', 'kundeId', 'status']),
  dateien:       new Set(['id', 'maschineId', 'name', 'type', 'data']), // Blobs — skip
  anfragen:      new Set(['id', 'status', 'createdAt']),
  einstellungen: new Set(['key']),
}

// All index fields across all tables — used to detect whether an update needs re-encryption
const ALL_PLAIN = new Set(['id', 'kundeId', 'maschineId', 'status', 'createdAt', 'key'])

export function hasEncryptedFields(changes: Record<string, unknown>): boolean {
  return Object.keys(changes).some(k => !ALL_PLAIN.has(k) && k !== '_e')
}

export async function encryptRecord(
  tableName: string,
  record: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const plain = PLAIN[tableName]
  if (!plain || plain.has('data')) return record // skip dateien

  const plainPart: Record<string, unknown> = {}
  const sensitivePart: Record<string, unknown> = {}

  for (const [k, v] of Object.entries(record)) {
    if (plain.has(k)) plainPart[k] = v
    else sensitivePart[k] = v
  }

  return { ...plainPart, _e: await encryptBytes(sensitivePart) }
}

export async function decryptRecord(
  record: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (!record || typeof record._e !== 'string') return record
  const sensitive = await decryptBytes(record._e) as Record<string, unknown>
  const { _e: _discarded, ...rest } = record
  return { ...rest, ...sensitive }
}
