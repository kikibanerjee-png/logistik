import type { Anfrage } from '../db'
import { db } from '../db'

interface Props {
  anfrage: Anfrage
  onToggle: (id: number, status: 'offen' | 'erledigt') => void
}

export default function AnfrageCard({ anfrage, onToggle }: Props) {
  const isOffen = anfrage.status === 'offen'
  const date = anfrage.datum
    ? new Date(anfrage.datum).toLocaleDateString('de-DE')
    : ''

  async function handleDelete() {
    await db.anfragen.delete(anfrage.id!)
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-800 text-sm">{anfrage.titel}</p>
          {anfrage.note && (
            <p className="text-gray-500 text-xs mt-1 line-clamp-2">{anfrage.note}</p>
          )}
          <p className="text-gray-400 text-xs mt-2">{date}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onToggle(anfrage.id!, isOffen ? 'erledigt' : 'offen')}
            className="text-xs font-medium px-3 py-1.5 rounded-xl transition-colors"
            style={
              isOffen
                ? { background: '#EAF3DE', color: '#3B6D11' }
                : { background: '#f3f4f6', color: '#6b7280' }
            }
          >
            {isOffen ? 'Erledigen' : 'Öffnen'}
          </button>
          <button
            onClick={handleDelete}
            className="w-7 h-7 rounded-xl flex items-center justify-center"
            style={{ background: '#FCEBEB', color: '#A32D2D' }}
            title="Anfrage löschen"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6"/>
              <path d="M14 11v6"/>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
