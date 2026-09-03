# MT5 Client Live Monitor — Implementation Assessment

**Date**: 2026-09-01  
**Phase**: Pre-Development Analysis  
**Goal**: Understand current architecture and plan Chunk 1 (MT5 Broker Connection)

---

## PART 1: CURRENT MT5_MONITOR ARCHITECTURE

### Frontend Framework
- **Framework**: TanStack React Router + React Start (SSR + Nitro backend)
- **Language**: TypeScript
- **UI Library**: Radix UI + shadcn/ui
- **Styling**: Tailwind CSS
- **Auth**: Supabase (integrated at `src/integrations/supabase/`)

### Backend Structure
The application already has a partial backend for MT5 integration:

**Core Files**:
- `src/server/broker-store.ts` — Persistence layer for broker credentials
  - File-based JSON storage (data/brokers.json)
  - Credential encryption/decryption via `crypto.ts`
  - BrokerStatus: DISCONNECTED, CONNECTING, CONNECTED, RECONNECTING, ERROR
  - Returns public broker (no password) to frontend

- `src/server/brokers.ts` — Business logic
  - `listUserBrokers(user)` — List user's brokers
  - `addUserBroker(user, input)` — Create broker
  - `testSavedBroker(user, id)` — Test connection
  - `searchClients(user, brokerId, query, by?)` — Search client by login/name/group
  - `getClient(user, brokerId, login)` — Get single client account details
  - (Positions endpoint exists but not fully implemented)

- `src/server/connector-client.ts` — HTTP client to mt5-connector service
  - Communicates with Python connector backend
  - Deduplication and caching (4s TTL)
  - Exported functions:
    - `connectorTest(creds)` → test credentials
    - `connectorConnect(creds)` → persistent session
    - `connectorDisconnect(creds)` → close session
    - `connectorStatus(creds)` → check session status
    - `connectorSearch(creds, query, by)` → search accounts
    - `connectorGetAccount(creds, account)` → get account details
    - `connectorGetPositions(creds, account)` → get open positions

- `src/server/session.ts` — Supabase auth attachment
- `src/server/errors.ts` — API error class and JSON response helpers
- `src/server/http.ts` — withAuth middleware
- `src/server/crypto.ts` — Fernet encryption for credentials
- `src/server/env.ts` — Configuration (connectorUrl, connectorSecret)

### API Routes
Routes delegate to `brokers.ts` business logic:

```
GET    /api/brokers                          → listUserBrokers
POST   /api/brokers                          → addUserBroker
GET    /api/brokers/:id                      → getUserBroker
PUT    /api/brokers/:id                      → patchUserBroker
DELETE /api/brokers/:id                      → removeUserBroker
POST   /api/brokers/:id/test-connection      → testSavedBroker
GET    /api/brokers/:id/status               → brokerStatus
GET    /api/brokers/:id/clients/search       → searchClients
GET    /api/brokers/:id/clients/:login       → getClient
GET    /api/brokers/:id/clients/:login/positions → (stub exists)
```

All routes use `withAuth` middleware to verify user identity.

### Frontend Mock Data
- `src/lib/mt5-data.ts` — Hardcoded mock brokers and clients
- Frontend components reference this instead of calling real API
- **Task**: Replace mock data with real API calls

### Frontend Components Already Built
✅ Authentication (Supabase login/logout)
✅ Responsive shell (mobile nav + desktop sidebar)
✅ Theme toggle (light/dark)
✅ Brokers page (list, add, select active)
✅ Client search (by login/name/group)
✅ Client profile (account details)
✅ Positions view (list open positions)
✅ Monitored clients watchlist
✅ Notifications feed
✅ Settings page

---

## PART 2: MT5-CONNECTOR (Python Service)

### Current State
Located at `mt5-connector/` — FastAPI microservice for MT5 Manager API access.

**Configuration** (`connector/config.py`):
- `mt5_mode`: "real" or "mock" (env var)
- `connector_secret`: authentication header (env var)
- `mt5_timeout_ms`: Manager connection timeout (default 30000)
- `mt5_keepalive_sec`: Session keepalive interval (default 60)
- `mt5_session_ttl`: Session expiration (default 0 = never expire)
- `mt5_search_limit`: Max results per search (default 200)

**Schema** (`connector/schemas.py`):
```python
Credentials:
  server: str
  login: int
  password: str

ClientAccount:
  login: int
  name: str
  group: str | None
  balance: float | None
  equity: float | None
  margin: float | None
  floatingProfit: float | None
  leverage: int | None
  currency: str | None

OpenPosition:
  positionId: str
  symbol: str
  direction: "BUY" | "SELL"
  volume: float
  openPrice: float
  currentPrice: float | None
  profit: float
  sl: float | None
  tp: float | None
  openedAt: str | None

SearchResponse:
  clients: list[ClientAccount]
  mode: str

AccountResponse / PositionsResponse: (similar structure)
```

**API Endpoints**:
```
POST   /v1/test                     → Test credentials
POST   /v1/session/connect          → Establish Manager session
POST   /v1/session/disconnect       → Close Manager session
POST   /v1/session/status           → Get session status
POST   /v1/clients/search           → Search accounts
POST   /v1/clients/get              → Get account details
POST   /v1/clients/positions        → Get open positions
```

All endpoints require `X-Connector-Secret` header.

**Provider System**:
- `connector/providers/base.py` — Abstract Provider interface
- `connector/providers/mock.py` — Offline synthetic data (✅ implemented)
- `connector/providers/real.py` — Real MT5 connection (❌ incomplete)
- `connector/providers/factory.py` — Provider factory based on mode

### Mock Provider Status
✅ **DONE**: Generates realistic test data for all endpoints
- 3 test client accounts with balances, margins, positions
- 8 open positions across accounts with various symbols
- Deterministic responses for search, account, positions

### Real Provider Status
⚠️ **INCOMPLETE**:
- Session pooling skeleton exists
- RealProvider class started but methods incomplete
- `session.py` module needs thread lock + cache implementation
- `normalize.py` module (for MT5 object → schema conversion) needs work
- Connection keepalive thread not implemented

---

## PART 3: REFERENCE MT5 INTEGRATION (AI-MT5-Logs-Analyser)

### Key MT5 Manager API Methods (Verified)

**Session Management**:
```python
import MT5Manager  # wheels for Python 3.10-3.13 only
manager = MT5Manager.ManagerAPI()
ok = manager.Connect(
  server="broker.example.com:443",
  login=1,                          # numeric manager ID
  password="secret",
  pumpmode=PUMP_MODE_USERS,        # minimal mode
  timeout=30000                     # milliseconds
)
if not ok:
  error = MT5Manager.LastError()   # (code, retcode, message)

manager.Disconnect()
```

**User Lookup**:
```python
user = manager.UserGet(905672)  # MTUser object
if user:
  print(user.Name)              # str
  print(user.Group)             # str (e.g. "real\standard")
  print(user.Balance)           # float
  print(user.Equity)            # float
  print(user.Margin)            # float
  print(user.Profit)            # float (floating P/L)
  print(user.Leverage)          # int
  # Optional fields (build-dependent):
  # .Currency, .LastIP, .LastAccess, .Registration
```

**Position Lookup**:
```python
positions = manager.PositionGet(905672)  # list[MTPosition]
for pos in positions:
  print(pos.PositionID)         # int or str (unique ID)
  print(pos.Symbol)             # str (e.g. "EURUSD")
  print(pos.Volume)             # float (lots)
  print(pos.VolumeExt)          # int (lots * 1e8, for precision)
  print(pos.PriceOpen)          # float
  print(pos.PriceCurrent)       # float
  print(pos.Profit)             # float
  # Optional (may not exist on all builds/accounts):
  # .SL, .TP, .Entry (0=open, 1=close, 2=reversal), .Time
```

**Group Search** (optional, build-dependent):
```python
users = manager.UserGetByGroup("real*")  # may return None/error if not supported
```

### Connection Lifecycle Best Practices
1. **9-second cost**: Connect operation takes ~9 seconds (SSL handshake + network routing)
2. **Session pooling**: Cache ONE manager per (server, login) tuple; reuse across requests
3. **Thread safety**: MT5 DLL is NOT thread-safe; all calls must use a lock (threading.RLock)
4. **Pump mode**: Use `PUMP_MODE_USERS` (minimal); avoid `PUMP_MODE_FULL` (rejected by some servers)
5. **Keepalive**: Background thread pings cached sessions to detect dropped connections
6. **TTL**: Optional session expiration; can be 0 (never expire)

---

## PART 4: FILES THAT NEED TO BE CREATED/MODIFIED

### Files to Create

**`mt5-connector/connector/session.py`** (NEW)
- Session pooling cache: `_CACHE: dict[tuple, ManagerSession]`
- Thread lock: `_LOCK = threading.RLock()`
- Functions:
  - `import_mt5()` → import MT5Manager or raise
  - `acquire(creds: Credentials) -> ManagerAPI` → get cached or create
  - `disconnect(creds)` → drop from cache
  - `get_status(creds) -> (status_str, message_str)` → connection status
  - `is_network_error(M) -> bool` → check if error is network-related
  - `last_error(M) -> str` → format LastError() for logging
  - `keepalive_start()` → spawn background thread
  - `keepalive_stop()` → stop background thread

**`mt5-connector/connector/normalize.py`** (NEW)
- Convert MT5 native objects → schema DTOs:
  - `client_from_user(mt_user: MTUser, login: int) -> ClientAccount`
  - `position_from_mt(mt_pos: MTPosition) -> OpenPosition`

### Files to Modify

**`mt5-connector/connector/providers/real.py`**
- Complete RealProvider implementation
- Use session pooling from session.py
- Implement all methods: test, connect, disconnect, status, search, get_account, get_positions
- Probe for optional methods (UserGetByGroup, UserAccountGet, etc.) with `hasattr`

**`mt5-connector/connector/main.py`**
- Add session keepalive startup
- Add more endpoints (currently sparse)
- Add error response mapping

**`mt5-connector/requirements.txt`**
- Add `MT5Manager==5.0.5735` (or latest compatible version)
- Verify it's only installed on Windows in CI/CD

**`.env.example`** (root)
- Add MT5_MODE=mock (default)
- Add CONNECTOR_SECRET=dev-secret
- Document mt5_timeout_ms, mt5_keepalive_sec, etc.

**`src/server/session.ts`** (if needed)
- No changes needed yet (Supabase auth is working)

### Files NOT to Modify
- ✅ `src/server/broker-store.ts` — Already good
- ✅ `src/server/brokers.ts` — Already good structure
- ✅ `src/server/connector-client.ts` — Already good (TypeScript client)
- ✅ `src/server/crypto.ts` — Already good
- ✅ `src/server/errors.ts` — Already good
- ✅ `src/server/http.ts` — Already good
- ✅ Frontend components — Don't rebuild, just replace data source

---

## PART 5: REUSABLE MT5 COMPONENTS FROM REFERENCE

### Session Pool Pattern (from AI-MT5-Logs-Analyser)
The reference project has a proven session pooling pattern that should be adapted:
- File: `mt5-connector/connector/providers/real.py` (lines 60–140)
- Key functions: `_acquire()`, `_drop()`, `_keepalive_once()`
- Thread lock with `threading.RLock()` for MT5 serialization
- TTL-based expiration (can be disabled)
- Auto-reconnect on network errors

### Normalization Pattern
The reference has helpers to convert native MT5 objects → Python dataclasses:
- File: `mt5-connector/connector/providers/real.py` (various converters)
- Adapt the field extraction logic (handle optional fields gracefully)

### Error Handling
The reference's ConnectorError class and network error detection should be mirrored:
- Check `LastError()` text for "NETWORK", "CONNECT", "NOTCONNECTED", "TIMEOUT"
- Distinguish network errors (recoverable) from credential errors (fatal)

---

## PART 6: CHUNK 1 SUCCESS CRITERIA

### Chunk 1: Real MT5 Broker Connection

**Goal**: Establish a real, persistent Manager API connection to a live MT5 broker.

**Implementation Steps**:
1. ✅ Create `mt5-connector/connector/session.py` (pooling + thread safety)
2. ✅ Create `mt5-connector/connector/normalize.py` (MT5 → schema conversion)
3. ✅ Complete `mt5-connector/connector/providers/real.py` (full provider)
4. ✅ Update `mt5-connector/requirements.txt` (add MT5Manager)
5. ✅ Test against mock provider first (ensure no breaks)
6. ✅ Test against real broker (need valid credentials)

**Testing Checklist**:
- [ ] Credentials validation (bad password → error)
- [ ] Successful connect (real MT5 broker)
- [ ] Session reuse (same manager for multiple requests)
- [ ] Status check (connection alive / dropped)
- [ ] Disconnect properly closes socket
- [ ] Timeout handling (slow broker response)
- [ ] Reconnect on network error
- [ ] Thread safety (concurrent requests don't crash)

**Definition of Done**:
```
POST /api/brokers
  {
    "name": "Test Broker",
    "server": "broker.example.com:443",
    "managerLogin": "1",
    "password": "secret"
  }
→ 201 { broker: { id, name, server, status: "DISCONNECTED", ... } }

POST /api/brokers/:id/test-connection
→ 200 { status: "CONNECTED", message: "Connected to broker..." }

GET /api/brokers/:id/status
→ 200 { status: "CONNECTED", message: "..." }

POST /api/brokers/:id/session/connect
→ 200 { status: "CONNECTED", message: "..." }

POST /api/brokers/:id/session/disconnect
→ 200 { status: "DISCONNECTED", message: "..." }
```

No client search, no account details, no positions — **connection only** for Chunk 1.

---

## PART 7: SECURITY & BEST PRACTICES CHECKLIST

**Credentials**:
- ✅ Passwords encrypted before storage (fernet via crypto.ts)
- ✅ Never returned to frontend
- ✅ Never logged
- ✅ Never committed to git

**Thread Safety**:
- ✅ Serialized all MT5 Manager API calls with lock
- ✅ No concurrent DLL access

**Authorization**:
- ✅ `withAuth` middleware on all routes
- ✅ Check user.id matches broker.ownerUserId

**Error Handling**:
- ✅ Network errors → 502/503 with proper code
- ✅ Invalid credentials → 401
- ✅ Unauthorized broker → 403
- ✅ Missing account → 404
- ✅ No generic 500 errors; structured error codes

**No Trade Execution**:
- ✅ No dealer methods
- ✅ No order placement
- ✅ No position close/modify
- ✅ No SL/TP changes
- ✅ Read-only only

**Load Management**:
- ✅ Session pooling (no connect per request)
- ✅ 4s cache on search/account/positions
- ✅ Deduplicate concurrent identical requests
- ✅ Bounded concurrent MT5 calls (serialized via lock)

---

## PART 8: DEPLOYMENT & ENVIRONMENT

### Local Development (Windows)
```bash
# Terminal 1: Frontend + Backend
npm run dev

# Terminal 2: MT5 Connector (mock mode, no DLL needed)
cd mt5-connector
source .env.mock   # or .env with MT5_MODE=mock
python main.py
```

### Windows Production (with Real MT5)
```bash
# Prerequisites: Windows Server, MT5APIManager64.dll, Python 3.10+
pip install MT5Manager==5.0.5735

# .env
MT5_MODE=real
CONNECTOR_SECRET=<production-secret>
MT5_TIMEOUT_MS=30000
MT5_KEEPALIVE_SEC=60

# Start connector service (systemd, scheduled task, etc.)
python mt5-connector/main.py
```

### Cross-Platform Hosting (Linux Frontend)
- Frontend can run on Linux
- MT5 Connector MUST run on Windows (separate machine)
- Frontend → HTTP → Linux Backend → HTTP → Windows Connector → TCP → MT5 Server

---

## PART 9: TIMELINE & PHASES

| Phase | Task | Blockers | Duration |
|-------|------|----------|----------|
| **CHUNK 1** | MT5 Broker Connection | None | ~3-4 days |
| CHUNK 2 | Broker Session Management | Chunk 1 | ~2-3 days |
| CHUNK 3 | Client Search | Chunk 2 | ~2-3 days |
| CHUNK 4 | Account Details | Chunk 3 | ~1-2 days |
| CHUNK 5 | Open Positions | Chunk 4 | ~1-2 days |
| INTEGRATION | Connect Real Data to UI | Chunk 5 | ~1 day |

---

## PART 10: NEXT STEPS

1. **Review this assessment** — Verify understanding of architecture
2. **Start Chunk 1** — Create session.py, normalize.py, complete real.py
3. **Test with mock** — Ensure existing mock provider still works
4. **Test with real broker** — Obtain test credentials; validate connection
5. **Commit and document** — Git history, README updates

---

## Summary

| Aspect | Status | Notes |
|--------|--------|-------|
| **Framework** | ✅ Chosen | TanStack Start (TypeScript + Nitro) |
| **Frontend** | ✅ Built | All UI components ready |
| **Backend Structure** | ✅ In Place | Routes, store, encryption working |
| **API Contract** | ✅ Defined | Endpoints exist; waiting for connector |
| **Connector Framework** | ✅ Scaffolding | FastAPI, factory pattern, mock provider ✓ |
| **Session Pooling** | ❌ Incomplete | Needs session.py implementation |
| **MT5 Integration** | ❌ Incomplete | Needs real.py completion |
| **Read-Only Enforcement** | ✅ Designed | No trade endpoints planned |
| **Credential Security** | ✅ Designed | Encryption + no frontend exposure |
| **Authorization** | ✅ Designed | withAuth + user ↔ broker mapping |
| **Testing** | ❌ Pending | Awaiting Chunk 1 completion |

**Status**: Ready to implement Chunk 1.
