import { useRef, useEffect } from 'react'

function formatTime(tsMs) {
  if (!tsMs) return '—'
  const d = new Date(tsMs)
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export default function TradeTape({ tape }) {
  const prevLengthRef = useRef(0)

  useEffect(() => {
    prevLengthRef.current = tape?.length ?? 0
  }, [tape])

  const rows = tape ?? []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        padding: '10px 12px 6px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontWeight: 600, fontSize: 12, letterSpacing: '0.06em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          Trade Tape
        </span>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>
          {rows.length} trades
        </span>
      </div>

      {/* Column headers */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '70px 1fr 70px',
        padding: '4px 12px 2px',
        fontSize: 10,
        color: 'var(--text-dim)',
        fontFamily: 'var(--mono)',
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
      }}>
        <span>Time</span>
        <span style={{ textAlign: 'center' }}>Price</span>
        <span style={{ textAlign: 'right' }}>Size</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {rows.map((t, i) => {
          const isBuy = t.side === 'buy'
          const isNew = i === 0 && rows.length > prevLengthRef.current
          return (
            <div
              key={`${t.ts}-${i}`}
              className={isNew ? (isBuy ? 'flash-green' : 'flash-red') : ''}
              style={{
                display: 'grid',
                gridTemplateColumns: '70px 1fr 70px',
                padding: '2px 12px',
                fontFamily: 'var(--mono)',
                fontSize: 12,
                lineHeight: 1.7,
                borderBottom: '1px solid var(--border-dim)',
              }}
            >
              <span style={{ color: 'var(--text-dim)' }}>{formatTime(t.ts)}</span>
              <span style={{
                textAlign: 'center',
                color: isBuy ? 'var(--green)' : 'var(--red)',
                fontWeight: 600,
              }}>
                {t.price?.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
              </span>
              <span style={{ textAlign: 'right', color: 'var(--text-muted)' }}>
                {t.size?.toLocaleString(undefined, { maximumFractionDigits: 3 })}
              </span>
            </div>
          )
        })}
        {rows.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 12px', color: 'var(--text-dim)', fontSize: 12 }}>
            Waiting for trades…
          </div>
        )}
      </div>
    </div>
  )
}
