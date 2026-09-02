"""Offline synthetic provider. No Manager API calls."""
from __future__ import annotations

from connector.errors import AccountNotFound, BrokerUnavailable, InvalidCredentials
from connector.schemas import (
    AccountResponse,
    ClientAccount,
    Credentials,
    OpenPosition,
    PositionsResponse,
    SearchResponse,
)
from connector.providers.base import Provider

_CLIENTS: list[ClientAccount] = [
    ClientAccount(
        login=905672,
        name="John Smith",
        group="real\\standard",
        balance=25430,
        equity=26180,
        margin=4120,
        floatingProfit=750,
        leverage=100,
        currency="USD",
    ),
    ClientAccount(
        login=905790,
        name="ABC Trading",
        group="real\\pro",
        balance=184300,
        equity=183060,
        margin=32400,
        floatingProfit=-1240,
        leverage=200,
        currency="USD",
    ),
    ClientAccount(
        login=100782,
        name="Priya Nair",
        group="real\\standard",
        balance=8420,
        equity=8420,
        margin=0,
        floatingProfit=0,
        leverage=100,
        currency="USD",
    ),
]

_POSITIONS: dict[int, list[OpenPosition]] = {
    905672: [
        OpenPosition(
            positionId="84592341",
            symbol="EURUSD",
            direction="BUY",
            volume=2.0,
            openPrice=1.16520,
            currentPrice=1.16610,
            profit=180.00,
            sl=1.16000,
            tp=1.17500,
            openedAt="11:42:08",
        ),
        OpenPosition(
            positionId="84592388",
            symbol="XAUUSD",
            direction="BUY",
            volume=0.5,
            openPrice=2318.4,
            currentPrice=2329.1,
            profit=535,
            sl=2300,
            tp=2350,
            openedAt="10:18:31",
        ),
        OpenPosition(
            positionId="84592401",
            symbol="GBPUSD",
            direction="SELL",
            volume=1.0,
            openPrice=1.2712,
            currentPrice=1.2716,
            profit=35,
            sl=1.276,
            tp=None,
            openedAt="09:55:12",
        ),
    ],
    905790: [
        OpenPosition(
            positionId="84590012",
            symbol="XAUUSD",
            direction="SELL",
            volume=0.5,
            openPrice=2331.2,
            currentPrice=2338.9,
            profit=-385,
            sl=2360,
            tp=2300,
            openedAt="08:44:02",
        ),
    ],
    100782: [],
}

_SESSIONS: set[tuple] = set()


def _key(creds: Credentials) -> tuple:
    return (creds.server, int(creds.login), creds.password)


class MockProvider(Provider):
    mode = "mock"

    def test(self, creds: Credentials) -> tuple[bool, str]:
        pwd = creds.password.lower()
        if pwd in {"wrong", "invalid", "bad"}:
            raise InvalidCredentials("Invalid manager credentials.")
        if "offline" in creds.server.lower() or "unreachable" in creds.server.lower():
            raise BrokerUnavailable("The broker connection is currently unavailable.")
        _SESSIONS.add(_key(creds))
        return True, f"[mock] connected to {creds.server} as {creds.login}"

    def connect(self, creds: Credentials) -> tuple[str, str]:
        self.test(creds)
        return "CONNECTED", f"[mock] session ready for {creds.server}"

    def disconnect(self, creds: Credentials) -> tuple[str, str]:
        _SESSIONS.discard(_key(creds))
        return "DISCONNECTED", "Disconnected."

    def status(self, creds: Credentials) -> tuple[str, str]:
        if _key(creds) in _SESSIONS:
            return "CONNECTED", "Mock Manager session is connected."
        return "DISCONNECTED", "No mock session."

    def search(self, creds: Credentials, query: str, by: str) -> SearchResponse:
        self.connect(creds)
        term = query.strip().lower()
        if not term:
            return SearchResponse(clients=[], mode=self.mode)
        matches: list[ClientAccount] = []
        for c in _CLIENTS:
            login_hit = term in str(c.login)
            name_hit = term in c.name.lower()
            group_hit = term in (c.group or "").lower()
            if by == "login" and login_hit:
                matches.append(c)
            elif by == "name" and name_hit:
                matches.append(c)
            elif by == "group" and group_hit:
                matches.append(c)
            elif by == "auto" and (login_hit or name_hit or group_hit):
                matches.append(c)
        return SearchResponse(clients=matches, mode=self.mode)

    def get_account(self, creds: Credentials, account: int) -> AccountResponse:
        self.connect(creds)
        client = next((c for c in _CLIENTS if c.login == int(account)), None)
        if not client:
            raise AccountNotFound(f"Account {account} not found.")
        return AccountResponse(client=client, mode=self.mode)

    def get_positions(self, creds: Credentials, account: int) -> PositionsResponse:
        self.get_account(creds, account)
        positions = _POSITIONS.get(int(account), [])
        sl_tp = any(p.sl is not None or p.tp is not None for p in positions)
        return PositionsResponse(
            clientLogin=int(account),
            positions=positions,
            slTpAvailable=sl_tp,
            mode=self.mode,
        )
