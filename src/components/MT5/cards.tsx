import { Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ago,
  brokerName,
  money,
  notificationMeta,
  price,
  signedMoney,
  type Client,
  type Position,
  type TradeNotification,
} from "@/lib/mt5-data";
import { BellToggle } from "./primitives";

export function PositionCard({ p }: { p: Position }) {
  const isBuy = p.side === "BUY";
  return (
    <article className="panel enter p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="num truncate text-base font-semibold">{p.symbol}</h3>
          <p className="num mt-0.5 text-xs text-muted-foreground">{p.lots.toFixed(2)} lots</p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold tracking-wide",
            isBuy
              ? "border-positive/35 bg-positive/12 text-positive"
              : "border-negative/35 bg-negative/12 text-negative",
          )}
        >
          {isBuy ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
          {p.side}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
        <Row label="Open price" value={price(p.openPrice)} />
        <Row label="Current" value={price(p.currentPrice)} />
        <Row label="Take profit" value={p.tp ? price(p.tp) : "—"} />
        <Row label="Stop loss" value={p.sl ? price(p.sl) : "—"} />
      </dl>

      <div className="mt-4 flex items-end justify-between border-t border-border pt-3">
        <div>
          <p className="label-xs">Floating P/L</p>
          <p
            className={cn(
              "num text-base font-semibold",
              p.pl >= 0 ? "text-positive" : "text-negative",
            )}
          >
            {signedMoney(p.pl)}
          </p>
        </div>
        <div className="text-right">
          <p className="label-xs">Position ID</p>
          <p className="num text-xs text-muted-foreground">{p.id}</p>
        </div>
      </div>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="label-xs">{label}</dt>
      <dd className="num truncate text-sm">{value}</dd>
    </div>
  );
}

export function ClientCard({
  client,
  monitored,
  onToggle,
}: {
  client: Client;
  monitored: boolean;
  onToggle: () => void;
}) {
  return (
    <article className="panel enter p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">{client.name}</h3>
          <p className="num mt-0.5 truncate text-xs text-muted-foreground">
            Login {client.login} · {brokerName(client.brokerId)}
          </p>
          {monitored && (
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/12 px-2 py-0.5 text-[11px] font-semibold text-primary">
              <span className="live-dot size-1.5 rounded-full bg-primary" /> Monitoring active
            </span>
          )}
        </div>
        <BellToggle active={monitored} onClick={onToggle} label={client.name} />
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        <div>
          <dt className="label-xs">Balance</dt>
          <dd className="num text-sm font-semibold">{money(client.balance)}</dd>
        </div>
        <div>
          <dt className="label-xs">Equity</dt>
          <dd className="num text-sm font-semibold">{money(client.equity)}</dd>
        </div>
        <div>
          <dt className="label-xs">Positions</dt>
          <dd className="num text-sm font-semibold">{client.positions.length}</dd>
        </div>
      </dl>

      <Link
        to="/client/$login"
        params={{ login: client.login }}
        className="mt-4 flex w-full items-center justify-center gap-1 rounded-lg border border-border bg-secondary py-2.5 text-sm font-medium transition-colors hover:bg-accent"
      >
        View client <ChevronRight className="size-4" />
      </Link>
    </article>
  );
}

const toneClass = {
  positive: "border-positive/35 bg-positive/12 text-positive",
  negative: "border-negative/35 bg-negative/12 text-negative",
  warning: "border-warning/35 bg-warning/12 text-warning",
  neutral: "border-border bg-secondary text-muted-foreground",
};

export function NotificationCard({
  n,
  unread,
  compact,
}: {
  n: TradeNotification;
  unread?: boolean;
  compact?: boolean;
}) {
  const meta = notificationMeta[n.type];
  return (
    <Link
      to="/notifications/$id"
      params={{ id: n.id }}
      className={cn(
        "panel enter block p-4 transition-colors hover:bg-accent/40",
        unread && "border-primary/30",
      )}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase",
              toneClass[meta.tone],
            )}
          >
            {meta.label}
          </span>
          <h3 className="mt-2 truncate text-sm font-semibold">{n.clientName}</h3>
          <p className="num truncate text-xs text-muted-foreground">
            {brokerName(n.brokerId)} · {n.clientLogin}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="num text-xs text-muted-foreground">{n.time}</p>
          <p className="text-[11px] text-muted-foreground">{ago(n.minutesAgo)}</p>
          {unread && <span className="mt-1 ml-auto block size-2 rounded-full bg-primary" />}
        </div>
      </div>

      {!compact && (
        <div className="num mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-3 text-sm">
          <span className="font-semibold">{n.symbol}</span>
          <span className={n.side === "BUY" ? "text-positive" : "text-negative"}>{n.side}</span>
          <span className="text-muted-foreground">{n.lots.toFixed(2)} lots</span>
          {n.price !== undefined && (
            <span className="text-muted-foreground">@ {price(n.price)}</span>
          )}
          {n.from !== undefined && n.to !== undefined && (
            <span className="text-warning">
              {price(n.from)} → {price(n.to)}
            </span>
          )}
          {n.pl !== undefined && (
            <span className={n.pl >= 0 ? "text-positive" : "text-negative"}>
              P/L {signedMoney(n.pl)}
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
