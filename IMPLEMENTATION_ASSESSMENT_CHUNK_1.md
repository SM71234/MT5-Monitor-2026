# MT5 Client Live Monitor — Implementation Assessment
## Chunk 1: MT5 Broker Connection & Session Management

**Status:** Analysis Complete. Ready for Implementation.  
**Date:** 2026-09-01  
**Target:** Real MT5 broker connection with persistent session reuse.

---

## CURRENT MT5_MONITOR ARCHITECTURE

### Frontend (TypeScript/React - TanStack Start)
- **Framework:** TanStack Start (React router framework)
- **Auth:** Local email/password OR Supabase (configurable)
- **Storage:** File-based broker store (`data/brokers.json`) with AES-256-GCM encryption
- **Session:** HMAC-signed cookies (7-day TTL)
- **UI:** Fully built (dashboard, brokers, client search, positions, notifications, settings)
- **Broker State:** Persisted locally with encryption; passwords never exposed to browser
- **Routes Already Defined:**
  - `GET /api/brokers` - List user's brokers
  - `POST /api/brokers` - Add broker
  - `GET /api/brokers/:id` - Get broker
  - `PUT /api/brokers/:id` - Update broker
  - `DELETE /api/brokers/:id` - Delete broker
  - `POST /api/brokers/:id/test-connection` - Test connection (calls connector)
  - `GET /api/brokers/:id/status` - Get connection status
  - `GET /api/brokers/:id/clients/search` - Search clients (calls connector)
  - `GET /api/brokers/:id/clients/:login` - Get client details (calls connector)
  - `GET /api/brokers/:id/clients/:login/positions` - Get positions (calls connector)

### Backend Connector (Python/FastAPI on Windows)
- **Location:** `mt5-connector/`
- **Architecture:** Provider factory pattern (MockProvider | RealProvider)
- **Server:** FastAPI + Uvicorn on 127.0.0.1:8765
- **Auth:** Header-based (`X-Connector-Secret`)
- **Session Management:** Thread-safe pool with RLock (Manager API is not thread-safe)
- **Concurrency:** All Manager API calls serialized through `_LOCK`
- **Caching:** Per-broker session reuse; configurable TTL (default: 0 = infinite)
- **Error Classification:** InvalidCredentials (401) | AccountNotFound (404) | BrokerUnavailable (503)

### Connector Endpoints (HTTP API)
```
POST /v1/test                      - Test connection (no cache)
POST /v1/session/connect           - Connect & cache
POST /v1/session/disconnect        - Close session
POST /v1/session/status            - Get status
POST /v1/clients/search            - Search by login/name/group (cached 4s)
POST /v1/clients/get               - Get account details (cached 4s)
POST /v1/clients/positions         - Get open positions (cached 4s)
```

---

## REFERENCE MT5 INTEGRATION (AI-MT5-Logs-Analyser)

The reference repository shows proven integration with:
- **MT5Manager SDK 5.0.5735+** (Python package from MetaQuotes)
- **MT5APIManager64.dll** (native Windows DLL, loaded by MT5Manager)
- **Manager API Connection Model:** Connect once per broker, reuse session
- **Verified Methods:**
  ```python
  ManagerAPI.Connect(server, login, password, pumpmode, timeout) -> bool
  ManagerAPI.Disconnect()
  ManagerAPI.UserGet(login) -> MTUser (.Name .Group .Balance .Equity .Leverage)
  ManagerAPI.UserAccountGet(login) -> Account (.Balance .Equity .Margin .Profit)
  ManagerAPI.PositionGet(login) -> list[Position]
  ManagerAPI.LastError() -> int/str
  ManagerAPI.EnPumpModes.PUMP_MODE_USERS (required for UserGet)
  ManagerAPI.EnPumpModes.PUMP_MODE_TRADES (required for PositionGet)
  Optional: UserRequest(login), UserGetByGroup(mask)
  ```

### MT5 Position Fields (Verified)
```python
Position.Position or Position.PositionID  -> Unique ID
Position.Symbol                            -> "EURUSD", "GOLD", etc.
Position.Type or Position.Action           -> 0=BUY, 1=SELL
Position.Volume or Position.VolumeExt      -> Lot size (converted to decimal lots)
Position.PriceOpen                         -> Entry price
Position.PriceCurrent                      -> Current price
Position.Profit                            -> Floating P/L
Position.PriceSL                           -> Stop Loss (if set)
Position.PriceTP                           -> Take Profit (if set)
Position.Time or Position.TimeCreate       -> Unix timestamp
```

---

## EXISTING REUSABLE MT5 COMPONENTS

### ✅ Already Complete
1. **Session Pool** (`mt5-connector/connector/session.py`)
   - Thread-safe Manager API session caching
   - Per-broker key: `(server, login, password)`
   - Duplicate connect prevention (serialization via `_LOCK`)
   - Keep-alive daemon thread (configurable interval)
   - Session TTL support (0 = infinite)
   - Error classification (auth vs. network vs. generic)

2. **Error Handling** (`mt5-connector/connector/errors.py`)
   - `InvalidCredentials` (auth failure, wrong password)
   - `AccountNotFound` (client not found)
   - `BrokerUnavailable` (network issue)
   - `ConnectorError` (generic with code)

3. **Schemas** (`mt5-connector/connector/schemas.py`)
   - `Credentials` (server, login, password)
   - `ClientAccount` (login, name, group, balance, equity, margin, floating, leverage)
   - `OpenPosition` (ID, symbol, direction, volume, prices, profit, SL/TP)
   - `SearchResponse`, `AccountResponse`, `PositionsResponse`

4. **Data Normalization** (`mt5-connector/connector/normalize.py`)
   - `client_from_user(user, account, login)` - Convert MT5 user → ClientAccount
   - `position_from_mt(obj)` - Convert MT5 position → OpenPosition
   - Handles missing fields gracefully (defaults to None)
   - Volume conversion (raw MT5 lots → decimal lots)
   - Direction normalization (Type=0→BUY, Type=1→SELL)
   - Price fallback chains (try multiple field names)

5. **MockProvider** (`mt5-connector/connector/providers/mock.py`)
   - Fully functional for offline testing
   - Test data: 3 clients with positions
   - No real Manager API calls
   - All methods implemented

6. **FastAPI Skeleton** (`mt5-connector/connector/main.py`)
   - All 7 endpoints defined
   - Request/response models wired
   - Error handling decorator
   - Secret header validation

7. **Frontend Connector Client** (`src/server/connector-client.ts`)
   - Calls `/v1/*` endpoints
   - 4-second request deduplication & caching
   - Proper error propagation
   - Type-safe response wrappers

8. **Broker Store** (`src/server/broker-store.ts`)
   - Persistent broker config with encryption
   - User authorization (per-user broker list)
   - Password encryption on save, decryption on use
   - Status tracking (CONNECTED, ERROR, etc.)

### ⚠️ Needs Completion
1. **RealProvider Methods** - Already 90% done, may need testing/refinement:
   - `RealProvider.search()` - Search by login/name/group
   - `RealProvider.get_account()` - Fetch account details
   - `RealProvider.get_positions()` - Fetch open positions
   - Uses `pool.acquire()` for cached session
   - Handles network errors with auto-reconnect
   - All heavy lifting already done

2. **Verify normalize.py Edge Cases**
   - Volume conversion for all known MT5 SDK versions
   - Price field fallbacks for different broker implementations
   - Float/int casting safety

3. **Test Against Real Broker**
   - Verify pump modes work
   - Verify UserGetByGroup works or gracefully falls back
   - Verify position retrieval structure matches expectations

---

## FILES THAT NEED TO BE MODIFIED

### Frontend (TypeScript)
| File | Changes | Priority |
|------|---------|----------|
| `src/server/connector-client.ts` | Already complete | ✓ |
| `src/server/brokers.ts` | Already complete | ✓ |
| `src/routes/api/brokers.ts` | Already complete | ✓ |
| `src/routes/api/brokers.$id.test-connection.ts` | Verify & test | Low |

### Backend (Python)
| File | Changes | Priority |
|------|---------|----------|
| `mt5-connector/connector/main.py` | Already complete | ✓ |
| `mt5-connector/connector/session.py` | Already complete | ✓ |
| `mt5-connector/connector/errors.py` | Already complete | ✓ |
| `mt5-connector/connector/schemas.py` | Already complete | ✓ |
| `mt5-connector/connector/normalize.py` | Already complete | ✓ |
| `mt5-connector/connector/providers/base.py` | Already complete | ✓ |
| `mt5-connector/connector/providers/mock.py` | Already complete | ✓ |
| `mt5-connector/connector/providers/real.py` | **Verify/test** | High |
| `mt5-connector/connector/providers/factory.py` | Already complete | ✓ |

---

## FIRST IMPLEMENTATION CHUNK: Real MT5 Broker Connection

### Chunk 1 Definition
**Goal:** Establish real MT5 Manager API connection, verify session caching, test all CRUD operations.

**Flow:**
```
Frontend Browser
    ↓
User adds broker: (server, managerLogin, password)
    ↓
src/routes/api/brokers.ts POST handler
    ↓
src/server/brokers.ts addUserBroker()
    ↓
Encrypt password, save to brokers.json
    ↓
User clicks "Test Connection"
    ↓
connectorTest() calls POST /v1/test
    ↓
mt5-connector/connector/main.py test endpoint
    ↓
RealProvider.test() uses pool.acquire()
    ↓
session.py pool connects to MT5 Manager API
    ↓
ManagerAPI.Connect(server, login, password, PUMP_MODE_USERS|PUMP_MODE_TRADES, timeout)
    ↓
SUCCESS ← Returns "Connected" + mode
    ↓
Frontend shows "CONNECTED" status
    ↓
User selects broker, clicks "Search"
    ↓
GET /api/brokers/:id/clients/search?q=123&by=login
    ↓
Pool.acquire() returns CACHED session (no reconnect)
    ↓
ManagerAPI.UserGet(123)
    ↓
Returns account details
    ↓
Frontend shows client profile
```

### Chunk 1 Success Criteria
- [ ] MT5Manager package installed and working (`python -c "import MT5Manager; print('OK')"`)
- [ ] RealProvider.test() successfully calls ManagerAPI.Connect()
- [ ] Connection test returns correct status and message
- [ ] Multiple requests reuse the same session (no duplicate connects)
- [ ] Session persists across multiple API calls (not dropped after test)
- [ ] Connection state visible in broker UI
- [ ] Mock provider still works for offline testing
- [ ] No passwords logged or exposed
- [ ] Thread-safety verified (concurrent HTTP requests don't break pool)

---

## DEVELOPMENT CHECKLIST

### Phase 1: Verify Existing Setup
- [ ] Clone both repositories locally
- [ ] Verify MT5Manager SDK is installed: `python -c "import MT5Manager; print(MT5Manager)"`
- [ ] Check MT5APIManager64.dll is accessible to Python
- [ ] Understand which SDK version is in use (check `pip show MT5Manager`)
- [ ] Read MT5 integration guide if present in repo

### Phase 2: Test RealProvider Implementation
- [ ] Ensure `.env` has valid test broker credentials
- [ ] Set `MT5_MODE=real`
- [ ] Start connector: `uvicorn connector.main:app --host 127.0.0.1 --port 8765`
- [ ] Test connection: `curl -X POST http://localhost:8765/v1/test -H "X-Connector-Secret: ..." -d {...}`
- [ ] Verify session caching (second request should not reconnect)
- [ ] Test search by login, name, group
- [ ] Test get_account for existing and non-existent clients
- [ ] Test get_positions for accounts with 0, 1, and many positions
- [ ] Run unit tests: `pytest tests/`

### Phase 3: Connect Frontend to Real Data
- [ ] Start frontend dev server
- [ ] Start Python connector on 8765
- [ ] Create broker in UI
- [ ] Test connection (should show real status)
- [ ] Search for real client
- [ ] View real account details
- [ ] View real positions
- [ ] Verify UI doesn't show mock data anymore

### Phase 4: Security Audit
- [ ] Verify no passwords in logs
- [ ] Verify encrypted broker passwords in JSON
- [ ] Verify frontend never receives plaintext passwords
- [ ] Verify connector secret in header (not in URL)
- [ ] Verify user authorization on broker access

---

## IMPORTANT CONSTRAINTS

### Hard Rules
1. **READ-ONLY ONLY** — No trading, no position modification, no order execution
2. **No credentials in Git** — .env with real credentials must be .gitignored
3. **Thread-safe** — All Manager API calls through `_LOCK` (DLL is not thread-safe)
4. **Session reuse** — Do NOT reconnect on every HTTP request
5. **Error handling** — Classify errors (auth vs. network vs. generic)
6. **No secrets logged** — Never log passwords, manager login, or connector secret

### Performance
- Caching: 4 seconds for search/account/position queries
- Deduplication: Concurrent identical requests return same response
- Pump mode: `PUMP_MODE_USERS | PUMP_MODE_TRADES` (both required)
- Timeout: 30 seconds (configurable via `MT5_TIMEOUT_MS`)
- Session TTL: Configurable (0 = infinite by default)

### Testing
- Mock provider available for offline testing
- Unit tests in `tests/` with pytest
- Integration tests verify real broker connection (requires valid credentials)
- Frontend integration tests verify UI displays real data

---

## NEXT ACTIONS

1. **Inspect reference repository** for any additional MT5 API details
2. **Verify RealProvider implementation** completeness
3. **Test with real broker credentials** (if available for dev)
4. **Implement & test each method:**
   - `RealProvider.test()` ← Already implemented
   - `RealProvider.connect()` ← Already implemented
   - `RealProvider.disconnect()` ← Already implemented
   - `RealProvider.status()` ← Already implemented
   - `RealProvider.search()` ← Already implemented, needs testing
   - `RealProvider.get_account()` ← Already implemented, needs testing
   - `RealProvider.get_positions()` ← Already implemented, needs testing
5. **Run connector** and verify endpoints work
6. **Connect frontend** to real connector
7. **Verify session reuse** (no reconnect per request)
8. **Security audit** before moving to Chunk 2

---

## CONCLUSION

**Status:** ✅ **Ready for Development**

The architecture is solid, 90% of the implementation is complete, and the remaining work is primarily:
- Verification of RealProvider methods against real MT5 brokers
- Testing session caching behavior
- Integration testing with the frontend
- Security audit before production

All pieces fit together correctly. The frontend routes, connector endpoints, error handling, session pooling, and data normalization are all ready. We just need to verify they work with real MT5 connections.

**Estimated Effort:** 1-2 days for full Chunk 1 completion (including testing).
