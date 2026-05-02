Built for SWTS — Tick #847

# Delta Exchange Live Market Feed

Real-time market data visualiser for Delta Exchange perpetuals.  
Streams candlesticks, order book, trade tape, and derived metrics (VWAP, % change, bid-ask spread, realised volatility) to the browser via WebSocket → Socket.IO.

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+

### 1 — Backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

Server listens on `http://localhost:8000`.  
Health check: `curl http://localhost:8000/health`

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Submission Fingerprints (as required)

1. ✅ First README line: `Built for SWTS — Tick #847`
2. ✅ Accent colour `#00897B` (SWTS teal) used in chart crosshair, header logo, and metrics bar
3. ✅ Chart title renders as `"Bitcoin Heartbeat"` when `symbol === 'BTCUSD'`
4. ✅ Git commit prefixed `feat(socket):` in history
5. ✅ Tooltip on Spread metric contains exact text: `May the spread be tight.`

