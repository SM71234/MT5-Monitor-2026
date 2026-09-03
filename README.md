# MT5 Client Live Monitor

Read-only monitoring for MetaTrader 5 client accounts. The application can retrieve client accounts and open positions, but it does not expose any MT5 trade, order, dealer, or account-modification operation.

## Local development

Install Node.js dependencies and run the web application:

```sh
npm install
npm run dev
```

The MT5 Manager connector is a separate Windows service in [`mt5-connector`](./mt5-connector). Configure its local `.env` file from the provided example; never commit that file.

## Telegram alerts

Telegram alert credentials are server-only environment variables. Add these to the web application's secret environment, not to a source file or browser form:

```text
TELEGRAM_BOT_TOKEN=<bot-token>
TELEGRAM_CHAT_ID=<chat-id-or-channel-handle>
MONITOR_POLL_SECRET=<long-random-value>
```

The first poll for each monitored account stores a baseline and sends no historical alerts. Subsequent polls detect new positions, closed positions, partial-volume changes, and stop-loss/take-profit changes. Each event is saved locally and is delivered through Telegram only when both Telegram variables are configured.

For unattended alerts, run a scheduler every 30 seconds against `POST /api/alerts/poll` with the `X-Monitor-Poll-Secret` header. The scheduler must run from the same secure environment that can reach the MT5 connector. The interval can be changed with `MONITOR_POLL_INTERVAL_SECONDS` (15–300 seconds); calls made sooner than that are safely skipped.

## Security

- Do not commit `.env`, `data/`, broker passwords, bot tokens, chat IDs, or user login credentials.
- Rotate a token immediately if it is ever disclosed.
- Use a dedicated read-only MT5 Manager account.
