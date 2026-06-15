import {
  deriveKey,
  getOrCreateSalt,
  setActiveKey,
  isLockedOut,
  recordFailedAttempt,
  resetFailedAttempts,
  getLockoutUntil,
} from './crypto'

/** SHA-256(salt || pin) — salt ties the hash to this device, defeating rainbow tables. */
export async function hashPin(pin: string, salt: Uint8Array): Promise<string> {
  const combined = new Uint8Array([...salt, ...new TextEncoder().encode(pin)])
  const hash = await crypto.subtle.digest('SHA-256', combined)
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('')
}

/** Returns seconds until lockout ends, or 0 if not locked. */
export function lockoutSecondsLeft(): number {
  const until = getLockoutUntil()
  return Math.max(0, Math.ceil((until - Date.now()) / 1000))
}

/** Verify PIN. Handles lockout tracking. Returns true on success. */
export async function verifyPin(input: string): Promise<boolean> {
  if (isLockedOut()) return false

  const stored = localStorage.getItem('pin_hash')
  if (!stored) return false

  const salt = getOrCreateSalt()
  const inputHash = await hashPin(input, salt)

  if (inputHash !== stored) {
    recordFailedAttempt()
    return false
  }

  resetFailedAttempts()
  const key = await deriveKey(input, salt)
  setActiveKey(key)
  return true
}

/** Set a new PIN — stores salted hash and activates the new encryption key. */
export async function setPin(pin: string): Promise<void> {
  const salt = getOrCreateSalt()
  const hash = await hashPin(pin, salt)
  localStorage.setItem('pin_hash', hash)
  const key = await deriveKey(pin, salt)
  setActiveKey(key)
}

export function hasPin(): boolean {
  return !!localStorage.getItem('pin_hash')
}
