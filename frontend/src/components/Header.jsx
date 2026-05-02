
const TEAL = '#00897B'

export default function Header({ instruments, activeSymbol, onSymbolChange, connected }) {
  return (
    <header style={{
      height: 52,
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      padding: '0 16px',
      gap: 20,
      flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <rect width="22" height="22" rx="4" fill={TEAL} fillOpacity="0.15" />
          <path d="M4 11 L11 4 L18 11 L11 18 Z" fill="none" stroke={TEAL} strokeWidth="1.5" />
          <circle cx="11" cy="11" r="2.5" fill={TEAL} />
        </svg>
        <span style={{
          fontFamily: 'var(--mono)',
          fontWeight: 700,
          fontSize: 14,
          color: TEAL,
          letterSpacing: '0.05em',
        }}>
          DELTA<span style={{ color: 'var(--text-muted)' }}>/FEED</span>
        </span>
      </div>

      {/* Instrument tabs */}
      <nav style={{ display: 'flex', gap: 4 }}>
        {instruments.map((sym) => {
          const active = sym === activeSymbol
          return (
            <button
              key={sym}
              onClick={() => onSymbolChange(sym)}
              style={{
                padding: '4px 14px',
                border: `1px solid ${active ? TEAL : 'var(--border)'}`,
                borderRadius: 'var(--radius)',
                background: active ? 'rgba(0,137,123,0.12)' : 'transparent',
                color: active ? TEAL : 'var(--text-muted)',
                fontFamily: 'var(--mono)',
                fontSize: 12,
                fontWeight: active ? 700 : 400,
                cursor: 'pointer',
                letterSpacing: '0.04em',
                transition: 'all 0.15s',
              }}
            >
              {sym}
            </button>
          )
        })}
      </nav>

      <div style={{ flex: 1 }} />

      {/* Connection pill */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 7,
        padding: '3px 10px',
        borderRadius: 20,
        background: connected ? 'rgba(38,166,154,0.08)' : 'rgba(239,83,80,0.08)',
        border: `1px solid ${connected ? 'rgba(38,166,154,0.25)' : 'rgba(239,83,80,0.25)'}`,
      }}>
        <div style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: connected ? '#26A69A' : '#EF5350',
          animation: connected ? 'pulse-dot 2s infinite' : 'none',
        }} />
        <span style={{
          fontFamily: 'var(--mono)',
          fontSize: 11,
          color: connected ? '#26A69A' : '#EF5350',
          letterSpacing: '0.04em',
        }}>
          {connected ? 'LIVE' : 'OFFLINE'}
        </span>
      </div>
    </header>
  )
}
