
import { useState } from 'react'
import Header from './components/Header'
import MetricsBar from './components/MetricsBar'
import CandleChart from './components/CandleChart'
import OrderBook from './components/OrderBook'
import TradeTape from './components/TradeTape'
import { useMarketSocket } from './hooks/useMarketSocket'

const INSTRUMENTS = (import.meta.env.VITE_INSTRUMENTS || 'BTCUSD,ETHUSD').split(',')

export default function App() {
  const [activeSymbol, setActiveSymbol] = useState(INSTRUMENTS[0])
  const { data, connected } = useMarketSocket(activeSymbol)

  const candles = data?.candles ?? []
  const book    = data?.book ?? {}
  const tape    = data?.tape ?? []
  const metrics = data?.metrics ?? {}
  const lastPrice = data?.last_price ?? null

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      background: 'var(--bg)',
    }}>
      <Header
        instruments={INSTRUMENTS}
        activeSymbol={activeSymbol}
        onSymbolChange={setActiveSymbol}
        connected={connected}
      />

      <MetricsBar
        metrics={metrics}
        price={lastPrice}
        symbol={activeSymbol}
      />

      <div style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: '1fr 280px',
        gridTemplateRows: '1fr 1fr',
        overflow: 'hidden',
        gap: 0,
      }}>
        <div style={{
          gridRow: '1 / 3',
          borderRight: '1px solid var(--border)',
          background: 'var(--surface)',
          overflow: 'hidden',
        }}>
          <CandleChart candles={candles} symbol={activeSymbol} />
        </div>

        <div style={{
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          overflow: 'hidden',
        }}>
          <OrderBook book={book} metrics={metrics} />
        </div>

        <div style={{
          background: 'var(--surface)',
          overflow: 'hidden',
        }}>
          <TradeTape tape={tape} />
        </div>
      </div>
    </div>
  )
}
