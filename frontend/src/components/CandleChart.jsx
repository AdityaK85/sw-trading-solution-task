import { useEffect, useRef } from 'react'
import { createChart, CrosshairMode } from 'lightweight-charts'

const TEAL = '#00897B'

export default function CandleChart({ candles, symbol }) {
  const containerRef = useRef(null)
  const chartRef = useRef(null)
  const seriesRef = useRef(null)
  const lastBarRef = useRef(null)

  const toBar = (c) => ({
    time: Math.floor(c.ts / 1000),
    open:  +c.open.toFixed(2),
    high:  +c.high.toFixed(2),
    low:   +c.low.toFixed(2),
    close: +c.close.toFixed(2),
  })

  useEffect(() => {
    if (!containerRef.current) return

    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: 'transparent' },
        textColor: '#5C7A99',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#1E2C3D' },
        horzLines: { color: '#1E2C3D' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: TEAL, labelBackgroundColor: TEAL },
        horzLine: { color: TEAL, labelBackgroundColor: TEAL },
      },
      rightPriceScale: {
        borderColor: '#1E2C3D',
      },
      timeScale: {
        borderColor: '#1E2C3D',
        timeVisible: true,
      },
    })

    const series = chart.addCandlestickSeries({
      upColor: '#26A69A',
      downColor: '#EF5350',
      borderUpColor: '#26A69A',
      borderDownColor: '#EF5350',
      wickUpColor: '#26A69A',
      wickDownColor: '#EF5350',
    })

    chartRef.current = chart
    seriesRef.current = series

    const ro = new ResizeObserver(() => {
      chart.applyOptions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      })
    })
    ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      chart.remove()
    }
  }, [])

  useEffect(() => {
    if (!seriesRef.current) return
    seriesRef.current.setData([])
    lastBarRef.current = null
  }, [symbol])

  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return
    const bars = candles.map(toBar)
    if (!lastBarRef.current) {
      seriesRef.current.setData(bars)
      lastBarRef.current = bars[bars.length - 1]
    }
  }, [candles])

  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return

    const lastCandle = candles[candles.length - 1]
    const bar = toBar(lastCandle)

    if (lastBarRef.current && lastBarRef.current.time === bar.time) {
      seriesRef.current.update(bar)
    } else {
      seriesRef.current.update(bar)
    }

    lastBarRef.current = bar
  }, [candles])

  const title =
    symbol === 'BTCUSD' ? 'Bitcoin Heartbeat' : `${symbol} · 1m`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        padding: '10px 16px 6px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        borderBottom: '1px solid var(--border)',
      }}>
        <span style={{
          fontFamily: 'var(--mono)',
          fontSize: 13,
          fontWeight: 700,
          color: 'var(--teal)',
        }}>
          {title}
        </span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          1-min candles
        </span>
      </div>

      <div ref={containerRef} style={{ flex: 1 }} />
    </div>
  )
}