import asyncio
import datetime
import json
import logging
import math
import os
import time
from collections import deque
from dataclasses import dataclass, field, asdict
from typing import Optional

import socketio
import uvicorn
import websockets
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("delta-feed")

DELTA_WS_URL = os.getenv("DELTA_WS_URL", "wss://socket.india.delta.exchange")
INSTRUMENTS = os.getenv("INSTRUMENTS", "BTCUSD,ETHUSD").split(",")
RECONNECT_DELAY_INITIAL = 1.0
RECONNECT_DELAY_MAX = 30.0
CANDLE_INTERVAL_SECS = 60


@dataclass
class PriceUpdate:
    """Mid-price derived from order book."""
    symbol: str
    mid_price: float
    ts: float


@dataclass
class Candle:
    open: float
    high: float
    low: float
    close: float
    volume: float
    ts: float


@dataclass
class OrderBookLevel:
    price: float
    size: float


@dataclass
class OrderBook:
    bids: list = field(default_factory=list)
    asks: list = field(default_factory=list)
    ts: float = 0.0


class InstrumentState:
    def __init__(self, symbol: str):
        self.symbol = symbol
        self.book = OrderBook()
        self.candles: deque = deque(maxlen=200)
        self.price_history: deque = deque(maxlen=300)
        self._current_candle: Optional[Candle] = None
        self._last_seq: Optional[int] = None

    def check_seq(self, seq) :
        if seq is None or self._last_seq is None:
            self._last_seq = seq
            return True
        gap = seq - self._last_seq
        if gap != 1:
            log.debug("[%s] Sequence gap: expected %d got %d", self.symbol, self._last_seq + 1, seq)
            self._last_seq = seq
            return False
        self._last_seq = seq
        return True

    def apply_book_snapshot(self, bids_raw, asks_raw, ts):
        self.book = OrderBook(
            bids=[
                OrderBookLevel(
                    float(b.get("price") or b.get("limit_price")),
                    float(b["size"])
                )
                for b in bids_raw
            ],
            asks=[
                OrderBookLevel(
                    float(a.get("price") or a.get("limit_price")),
                    float(a["size"])
                )
                for a in asks_raw
            ],
            ts=ts,
        )
    
        if self.book.bids and self.book.asks:
            mid = (self.book.bids[0].price + self.book.asks[0].price) / 2
            self._process_price_update(mid, ts)
        
        log.debug("[%s] book snapshot: %d bids %d asks", self.symbol, len(self.book.bids), len(self.book.asks))

    def apply_book_update(self, buy_updates, sell_updates, ts):
        self._merge_side(self.book.bids, buy_updates, descending=True)
        self._merge_side(self.book.asks, sell_updates, descending=False)
        self.book.ts = ts
        
        # Extract mid-price and add to history
        if self.book.bids and self.book.asks:
            mid = (self.book.bids[0].price + self.book.asks[0].price) / 2
            self._process_price_update(mid, ts)

    @staticmethod
    def _merge_side(levels: list, updates: list, *, descending: bool):
        price_map = {lvl.price: lvl for lvl in levels}
        for entry in updates:
            p = float(entry["price"])
            s = float(entry["size"])
            if s == 0:
                price_map.pop(p, None)
            else:
                price_map[p] = OrderBookLevel(p, s)
        levels.clear()
        levels.extend(sorted(price_map.values(), key=lambda x: x.price, reverse=descending))

    def _process_price_update(self, mid_price, ts):
        self.price_history.appendleft(PriceUpdate(self.symbol, mid_price, ts))
        
        bucket_ts = (int(ts) // (CANDLE_INTERVAL_SECS * 1000)) * (CANDLE_INTERVAL_SECS * 1000)
        if self._current_candle is None or self._current_candle.ts != bucket_ts:
            if self._current_candle is not None:
                self.candles.append(self._current_candle)
            self._current_candle = Candle(
                open=mid_price, high=mid_price, low=mid_price,
                close=mid_price, volume=0, ts=bucket_ts,
            )
        else:
            c = self._current_candle
            c.high = max(c.high, mid_price)
            c.low = min(c.low, mid_price)
            c.close = mid_price

    def get_last_price(self):
        if self.price_history:
            return self.price_history[0].mid_price
        if self._current_candle:
            return self._current_candle.close
        return None

    def mid_price(self):
        if self.book.bids and self.book.asks:
            return (self.book.bids[0].price + self.book.asks[0].price) / 2
        return None

    def bid_ask_spread(self):
        if self.book.bids and self.book.asks:
            return round(self.book.asks[0].price - self.book.bids[0].price, 2)
        return None

    def pct_change_1min(self):
        now_ms = time.time() * 1000
        cutoff = now_ms - 60000
        
        recent_prices = [p.mid_price for p in self.price_history if p.ts >= cutoff]
        
        if len(recent_prices) < 2:
            return 0.0
        
        first = recent_prices[-1]
        last = recent_prices[0]
        
        if first == 0:
            return 0.0
        
        return round((last - first) / first * 100, 4)

    def mid_price_volatility_1min(self) -> Optional[float]:
        now_ms = time.time() * 1000
        cutoff = now_ms - 60000
        
        prices = [p.mid_price for p in self.price_history if p.ts >= cutoff]
        
        if len(prices) < 2:
            return 0.0
        
        log_returns = [
            math.log(prices[i] / prices[i + 1])
            for i in range(len(prices) - 1)
            if prices[i + 1] > 0
        ]
        
        if not log_returns:
            return 0.0
        
        mean = sum(log_returns) / len(log_returns)
        variance = sum((r - mean) ** 2 for r in log_returns) / len(log_returns)
        std_dev = math.sqrt(variance)
        
        return round(std_dev * 100, 6)

    def snapshot(self) -> dict:
        candles_list = list(self.candles)
        if self._current_candle:
            candles_list.append(self._current_candle)
        return {
            "symbol":     self.symbol,
            "last_price": self.get_last_price(),
            "candles":    [asdict(c) for c in candles_list[-200:]],
            "book": {
                "bids": [asdict(b) for b in self.book.bids[:20]],
                "asks": [asdict(a) for a in self.book.asks[:20]],
                "ts":   self.book.ts,
            },
            "tape": [],  # No trades available
            "metrics": {
                "vwap_1min":         self.get_last_price(),  # Fallback: just mid price
                "spread":            self.bid_ask_spread(),
                "pct_change_1min":   self.pct_change_1min(),
                "realised_vol_1min": self.mid_price_volatility_1min(),
            },
        }


market: dict[str, InstrumentState] = {sym: InstrumentState(sym) for sym in INSTRUMENTS}


def parse_ts_ms(ts_raw) -> float:
    """Convert timestamp to unix milliseconds."""
    if ts_raw is None:
        return time.time() * 1000
    if isinstance(ts_raw, str):
        try:
            ts_raw = ts_raw.rstrip("Z")
            dt = datetime.datetime.fromisoformat(ts_raw)
            return dt.timestamp() * 1000
        except Exception:
            return time.time() * 1000
    v = float(ts_raw)
    if v > 1e15:
        return v / 1000
    elif v > 1e12:
        return v
    else:
        return v * 1000


class DeltaFeedIngester:
    def __init__(self, sio: socketio.AsyncServer):
        self.sio = sio
        self._running = False
        self._reconnect_delay = RECONNECT_DELAY_INITIAL

    async def run(self):
        self._running = True
        asyncio.create_task(self._heartbeat())
        
        while self._running:
            try:
                log.info("Connecting → %s", DELTA_WS_URL)
                async with websockets.connect(
                    DELTA_WS_URL,
                    additional_headers={"User-Agent": "delta-market-feed/1.0"},
                    ping_interval=30,
                    ping_timeout=10,
                    close_timeout=5,
                    open_timeout=20,
                ) as ws:
                    log.info("WS connected. Subscribing to order book & ticker only")
                    await self._subscribe(ws)
                    self._reconnect_delay = RECONNECT_DELAY_INITIAL
                    await self._consume(ws)
            except websockets.ConnectionClosed as exc:
                log.warning("WS closed (%s). Retry in %.1fs", exc, self._reconnect_delay)
            except Exception as exc:
                log.warning("WS error (%s: %s). Retry in %.1fs",
                            type(exc).__name__, exc, self._reconnect_delay)
            await asyncio.sleep(self._reconnect_delay)
            self._reconnect_delay = min(self._reconnect_delay * 2, RECONNECT_DELAY_MAX)

    async def _heartbeat(self):
        """Emit updates every 500ms."""
        while self._running:
            try:
                for symbol in INSTRUMENTS:
                    snap = market[symbol].snapshot()
                    await self.sio.emit("market_update", snap)
                await asyncio.sleep(0.5)
            except Exception as exc:
                log.debug("Heartbeat error: %s", exc)

    async def _subscribe(self, ws):
        msg = {
            "type": "subscribe",
            "payload": {
                "channels": [
                    # Skip trades — use l2_orderbook only
                    {"name": "l2_orderbook", "symbols": INSTRUMENTS},
                    {"name": "v2/ticker",    "symbols": INSTRUMENTS},
                ]
            }
        }
        await ws.send(json.dumps(msg))
        log.info("Subscribe sent (trades skipped).")

    async def _consume(self, ws):
        async for raw in ws:
            try:
                await self._dispatch(json.loads(raw))
            except json.JSONDecodeError:
                log.warning("Non-JSON frame: %s", raw[:80])
            except Exception as exc:
                log.exception("Dispatch error: %s", exc)

    async def _dispatch(self, msg: dict):
        mtype = msg.get("type", "")

        if mtype == "subscriptions":
            log.info("Subscriptions confirmed (trades skipped)")
            return
        if mtype in ("heartbeat", ""):
            return

        seq = msg.get("sequence_no") or msg.get("sequence")

        # ── l2_orderbook (full snapshot) ──────────────────────────────────
        if mtype == "l2_orderbook":
            ob = msg.get("orderbook", {}) or msg
            symbol = ob.get("symbol", "")
            if symbol not in market:
                return
            state = market[symbol]
            state.check_seq(seq)
            bids = ob.get("buy",  [])
            asks = ob.get("sell", [])
            ts   = parse_ts_ms(ob.get("last_updated_at") or ob.get("timestamp"))
            state.apply_book_snapshot(bids, asks, ts)
            await self._emit(symbol)

        # ── ob_updates (incremental) ──────────────────────────────────────
        elif mtype == "ob_updates":
            symbol = msg.get("symbol", "")
            if symbol not in market:
                return
            state = market[symbol]
            state.check_seq(seq)
            state.apply_book_update(
                msg.get("buy",  []),
                msg.get("sell", []),
                parse_ts_ms(msg.get("timestamp")),
            )
            await self._emit(symbol)

        # ── v2/ticker ────────────────────────────────────────────────────
        elif mtype == "v2/ticker":
            symbol = msg.get("symbol", "")
            if symbol not in market:
                return
            state = market[symbol]
            
            best_bid  = float(msg.get("best_bid",   0) or 0)
            best_ask  = float(msg.get("best_ask",   0) or 0)
            close_ltp = float(msg.get("close",      0) or 0)
            
            # Seed candle from ticker if needed
            if state._current_candle is None and close_ltp > 0:
                now_ms = time.time() * 1000
                state._process_price_update(close_ltp, now_ms)
            
            await self._emit(symbol)

        else:
            log.debug("Unhandled msg type: %s", mtype)

    async def _emit(self, symbol: str):
        snap = market[symbol].snapshot()
        await self.sio.emit("market_update", snap)
        log.debug("[%s] emitted last_price=%s", symbol, snap["last_price"])

    def stop(self):
        self._running = False


sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",
    logger=False,
    engineio_logger=False,
)

fastapi_app = FastAPI(title="Delta Market Feed (No Trades)")
fastapi_app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)

app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)
ingester: Optional[DeltaFeedIngester] = None


@fastapi_app.get("/health")
async def health():
    return {"status": "ok", "mode": "orderbook_only", "instruments": INSTRUMENTS}


@fastapi_app.get("/snapshot/{symbol}")
async def snapshot(symbol: str):
    if symbol not in market:
        return {"error": "unknown symbol"}
    return market[symbol].snapshot()


@sio.event
async def connect(sid, environ):
    log.info("Client connected: %s", sid)
    for sym, state in market.items():
        await sio.emit("market_update", state.snapshot(), room=sid)


@sio.event
async def disconnect(sid):
    log.info("Client disconnected: %s", sid)


@sio.event
async def subscribe_instrument(sid, data):
    sym = data.get("symbol", "")
    if sym in market:
        await sio.emit("market_update", market[sym].snapshot(), room=sid)


@fastapi_app.on_event("startup")
async def startup():
    global ingester
    ingester = DeltaFeedIngester(sio)
    asyncio.create_task(ingester.run())
    log.info("Ingester started (order book mode)")


@fastapi_app.on_event("shutdown")
async def shutdown():
    if ingester:
        ingester.stop()


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8000)),
        reload=False,
        log_level="info",
    )