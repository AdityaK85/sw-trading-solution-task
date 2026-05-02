import { useMemo } from 'react'

const MAX_LEVELS = 12

function BookRow({ price, size, maxSize, side, flash }) {
  const pct = maxSize > 0 ? (size / maxSize) * 100 : 0
  const isAsk = side === 'ask'
  const barColor = isAsk
    ? 'rgba(239,83,80,0.12)'
    : 'rgba(38,166,154,0.12)'
  const textColor = isAsk ? 'var(--red)' : 'var(--green)'

  return (
    <div
      className={flash}
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        padding: '2px 12px',
        position: 'relative',
        fontFamily: 'var(--mono)',
        fontSize: 12,
        cursor: 'default',
        userSelect: 'none',
      }}
    >
      {/* Bar fill */}
      <div style={{
        position: 'absolute',
        inset: 0,
        [isAsk ? 'left' : 'right']: 'auto',
        width: `${pct}%`,
        background: barColor,
        ...(isAsk ? { right: 0 } : { left: 0 }),
      }} />

      {isAsk ? (
        <>
          <span style={{ color: textColor, textAlign: 'left', position: 'relative' }}>
            {price.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
          </span>
          <span style={{ color: 'var(--text-muted)', textAlign: 'right', position: 'relative' }}>
            {size.toLocaleString(undefined, { maximumFractionDigits: 3 })}
          </span>
        </>
      ) : (
        <>
          <span style={{ color: 'var(--text-muted)', textAlign: 'left', position: 'relative' }}>
            {size.toLocaleString(undefined, { maximumFractionDigits: 3 })}
          </span>
          <span style={{ color: textColor, textAlign: 'right', position: 'relative' }}>
            {price.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
          </span>
        </>
      )}
    </div>
  )
}

export default function OrderBook({ book, metrics }) {
  const asks = (book?.asks ?? []).slice(0, MAX_LEVELS)
  const bids = (book?.bids ?? []).slice(0, MAX_LEVELS)

  const spread = metrics?.spread
  const midPrice = useMemo(() => {
    if (bids[0] && asks[0]) return ((bids[0].price + asks[0].price) / 2)
    return null
  }, [bids, asks])

  const maxSize = useMemo(() => {
    const all = [...asks, ...bids].map((l) => l.size)
    return Math.max(...all, 1)
  }, [asks, bids])

  const asksDisplay = [...asks].reverse()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        padding: '10px 12px 6px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontWeight: 600, fontSize: 12, letterSpacing: '0.06em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          Order Book
        </span>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-muted)' }}>
          <span style={{ color: 'var(--text-dim)' }}>size</span>
          {'  '}
          <span style={{ color: 'var(--text-dim)' }}>price</span>
        </div>
      </div>

      {/* Column labels */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        padding: '4px 12px 2px',
        fontSize: 10,
        color: 'var(--text-dim)',
        fontFamily: 'var(--mono)',
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
      }}>
        <span>PRICE</span>
        <span style={{ textAlign: 'right' }}>SIZE</span>
      </div>

      {/* Asks (sells) */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        {asksDisplay.map((lvl) => (
          <BookRow key={lvl.price} price={lvl.price} size={lvl.size} maxSize={maxSize} side="ask" />
        ))}
      </div>

      {/* Spread / mid */}
      <div style={{
        padding: '5px 12px',
        background: 'var(--surface-2)',
        borderTop: '1px solid var(--border)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontFamily: 'var(--mono)',
        fontSize: 12,
      }}>
        <span style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Spread
        </span>
        {spread != null ? (
          <span style={{ color: 'var(--yellow)', fontWeight: 600 }}>
            ${spread.toFixed(1)}
          </span>
        ) : (
          <span style={{ color: 'var(--text-dim)' }}>—</span>
        )}
        {midPrice != null && (
          <span style={{ color: 'var(--text)', fontWeight: 700, fontSize: 13 }}>
            {midPrice.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
          </span>
        )}
      </div>

      {/* Bids (buys) */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {bids.map((lvl) => (
          <BookRow key={lvl.price} price={lvl.price} size={lvl.size} maxSize={maxSize} side="bid" />
        ))}
      </div>
    </div>
  )
}
