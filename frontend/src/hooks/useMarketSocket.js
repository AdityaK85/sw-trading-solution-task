import { useEffect, useRef, useState, useCallback } from 'react'
import { io } from 'socket.io-client'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

/**
 * @param {string} activeSymbol  - Symbol the UI is currently focused on
 * @returns {{ data, connected, lastUpdate }}
 */
export function useMarketSocket(activeSymbol) {
  const socketRef = useRef(null)
  const [connected, setConnected] = useState(false)

  const [dataMap, setDataMap] = useState({})
  const [lastUpdate, setLastUpdate] = useState(null)

  useEffect(() => {
    const socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      reconnectionAttempts: Infinity,
    })
    socketRef.current = socket

    socket.on('connect', () => {
      console.info('[socket] connected — id:', socket.id)
      setConnected(true)
    })

    socket.on('disconnect', (reason) => {
      console.warn('[socket] disconnected:', reason)
      setConnected(false)
    })

    socket.on('connect_error', (err) => {
      console.error('[socket] connect_error:', err.message)
    })

    socket.on('market_update', (payload) => {
      const sym = payload?.symbol
      if (!sym) return
      setDataMap((prev) => ({ ...prev, [sym]: payload }))
      if (sym === activeSymbol) setLastUpdate(Date.now())
    })

    return () => {
      socket.disconnect()
    }

  }, [])

  useEffect(() => {
    const socket = socketRef.current
    if (!socket || !activeSymbol) return
    socket.emit('subscribe_instrument', { symbol: activeSymbol })
  }, [activeSymbol])

  const data = dataMap[activeSymbol] ?? null

  return { data, dataMap, connected, lastUpdate }
}
