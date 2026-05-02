import { useState } from 'react'

function Metric({ label, value, color, tooltip, unit = '' }) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      style={{ position: 'relative' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{
        padding: '8px 18px',
        background: 'var(--surface-2)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        cursor: 'default',
        transition: 'border-color 0.2s',
        borderColor: hovered ? 'var(--teal)' : 'var(--border)',
        minWidth: 110,
      }}>
        <span style={{
          fontSize: 10,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--text-dim)',
          fontFamily: 'var(--mono)',
        }}>
          {label}
        </span>
        <span style={{
          fontFamily: 'var(--mono)',
          fontSize: 16,
          fontWeight: 700,
          color: color ?? 'var(--text)',
          letterSpacing: '-0.01em',
        }}>
          {value != null ? `${value}${unit}` : '—'}
        </span>
      </div>

      {hovered && tooltip && (
        <div style={{
          position: 'absolute',
          bottom: 'calc(100% + 8px)',
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#1A2740',
          border: '1px solid var(--teal)',
          borderRadius: 'var(--radius)',
          padding: '5px 10px',
          fontSize: 11,
          color: 'var(--teal)',
          whiteSpace: 'nowrap',
          zIndex: 100,
          boxShadow: '0 4px 20px rgba(0,137,123,0.25)',
          fontFamily: 'var(--mono)',
        }}>
          {tooltip}
          <div style={{
            position: 'absolute',
            top: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            border: '5px solid transparent',
            borderTopColor: 'var(--teal)',
          }} />
        </div>
      )}
    </div>
  )
}

export default function MetricsBar({ metrics, price, symbol }) {
  const pct = metrics?.pct_change_1min
  const vwap = metrics?.vwap_1min
  const spread = metrics?.spread
  const vol = metrics?.realised_vol_1min

  const pctColor = pct == null ? undefined
    : pct > 0 ? 'var(--green)'
    : pct < 0 ? 'var(--red)'
    : 'var(--text-muted)'

  const pctDisplay = pct != null
    ? `${pct > 0 ? '+' : ''}${pct.toFixed(3)}`
    : null

  return (
    <div style={{
      display: 'flex',
      gap: 10,
      padding: '12px 16px',
      flexWrap: 'wrap',
      alignItems: 'center',
      borderBottom: '1px solid var(--border)',
      background: 'var(--surface)',
    }}>
      <div style={{
        padding: '8px 20px',
        background: 'var(--teal-faint)',
        border: '1px solid var(--teal)',
        borderRadius: 'var(--radius)',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        minWidth: 140,
      }}>
        <span style={{
          fontSize: 10,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--teal)',
          fontFamily: 'var(--mono)',
        }}>
          {symbol}
        </span>
        <span style={{
          fontFamily: 'var(--mono)',
          fontSize: 22,
          fontWeight: 700,
          color: 'var(--teal)',
          letterSpacing: '-0.02em',
        }}>
          {price != null
            ? price.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })
            : '—'}
        </span>
      </div>

      <Metric
        label="1m Δ%"
        value={pctDisplay}
        color={pctColor}
        tooltip="% change vs previous 1-min candle open"
        unit="%"
      />
      <Metric
        label="VWAP 1m"
        value={vwap?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        tooltip="Volume-weighted avg price over last 60 seconds"
      />
      <Metric
        label="Spread"
        value={spread?.toFixed(1)}
        unit=" $"
        color="var(--yellow)"
        tooltip="May the spread be tight."  /* ← Submission fingerprint #5 */
      />
      <Metric
        label="R.Vol 1m"
        value={vol != null ? (vol * 100).toFixed(4) : null}
        unit="%"
        color="var(--text-muted)"
        tooltip="Realised volatility (log-return std of last 30 trades)"
      />
    </div>
  )
}
