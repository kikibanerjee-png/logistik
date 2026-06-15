import { useState, useRef, useEffect } from 'react'
import { verifyPin, setPin, hasPin, lockoutSecondsLeft } from '../utils/pin'
import { isLockedOut } from '../utils/crypto'

interface Props {
  onUnlock: () => void
}

export default function PinScreen({ onUnlock }: Props) {
  const [pin, setP] = useState('')
  const [error, setError] = useState('')
  const [locked, setLocked] = useState(isLockedOut())
  const [countdown, setCountdown] = useState(lockoutSecondsLeft())
  const isFirst = !hasPin()
  const pinRef = useRef('')

  // Countdown timer for lockout
  useEffect(() => {
    if (!locked) return
    const id = setInterval(() => {
      const left = lockoutSecondsLeft()
      setCountdown(left)
      if (left <= 0) {
        setLocked(false)
        setError('')
        clearInterval(id)
      }
    }, 500)
    return () => clearInterval(id)
  }, [locked])

  async function handleDigit(d: string) {
    if (locked || pinRef.current.length >= 4) return
    const next = pinRef.current + d
    pinRef.current = next
    setP(next)
    setError('')

    if (next.length === 4) {
      if (isFirst) {
        await setPin(next)
        onUnlock()
      } else {
        const ok = await verifyPin(next)
        if (ok) {
          onUnlock()
        } else {
          if (isLockedOut()) {
            setLocked(true)
            setCountdown(lockoutSecondsLeft())
            setError('')
          } else {
            const attempts = parseInt(localStorage.getItem('pin_attempts') ?? '0', 10)
            const left = 5 - attempts
            setError(left > 0 ? `Falscher PIN — noch ${left} Versuch${left !== 1 ? 'e' : ''}` : 'Falscher PIN')
          }
          pinRef.current = ''
          setP('')
        }
      }
    }
  }

  function handleDelete() {
    const next = pinRef.current.slice(0, -1)
    pinRef.current = next
    setP(next)
    setError('')
  }

  const digits = ['1','2','3','4','5','6','7','8','9','','0','⌫']

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-white z-50">
      <div className="mb-8 text-center">
        <div
          className="w-14 h-14 rounded-2xl mb-4 mx-auto flex items-center justify-center text-white text-2xl font-bold"
          style={{ background: '#185FA5' }}
        >
          L
        </div>
        <p className="text-gray-500 text-sm">
          {isFirst ? 'PIN festlegen (Standard: 1234)' : 'PIN eingeben'}
        </p>
      </div>

      {/* Dots */}
      <div className="flex gap-4 mb-8">
        {[0,1,2,3].map(i => (
          <div
            key={i}
            className="w-4 h-4 rounded-full border-2 transition-all"
            style={{
              borderColor: '#185FA5',
              background: i < pin.length ? '#185FA5' : 'transparent'
            }}
          />
        ))}
      </div>

      {locked ? (
        <div className="text-center mb-4 px-8">
          <p className="text-red-500 text-sm font-semibold">Zu viele Fehlversuche</p>
          <p className="text-gray-400 text-xs mt-1">Gesperrt für {countdown} Sekunde{countdown !== 1 ? 'n' : ''}</p>
        </div>
      ) : error ? (
        <p className="text-red-500 text-sm mb-4">{error}</p>
      ) : (
        <div className="h-6 mb-4" />
      )}

      {/* Numpad */}
      <div className="grid grid-cols-3 gap-3 w-64">
        {digits.map((d, i) => (
          d === '' ? (
            <div key={i} />
          ) : d === '⌫' ? (
            <button
              key={i}
              onClick={handleDelete}
              disabled={locked}
              className="h-16 rounded-2xl bg-gray-100 text-gray-600 text-xl font-medium active:scale-95 transition-transform disabled:opacity-30"
            >
              {d}
            </button>
          ) : (
            <button
              key={i}
              onClick={() => handleDigit(d)}
              disabled={locked || pin.length >= 4}
              className="h-16 rounded-2xl bg-gray-100 text-gray-800 text-xl font-semibold active:scale-95 transition-transform disabled:opacity-30"
            >
              {d}
            </button>
          )
        ))}
      </div>
    </div>
  )
}
