from __future__ import annotations

from connector.config import settings
from connector.providers.base import Provider


def get_provider() -> Provider:
    if settings.mt5_mode.lower() == "mock":
        from connector.providers.mock import MockProvider

        return MockProvider()
    from connector.providers.real import RealProvider

    return RealProvider()
