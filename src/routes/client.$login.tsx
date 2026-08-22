import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, LineChart, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/mt5/AppShell";
import { PositionCard } from "@/components/mt5/cards";
import {
  BellToggle,
  DataFreshness,
  EmptyState,
  Metric,
  ReadOnlyBadge,
} from "@/components/mt5/primitives";
import { store, useAppState } from "@/lib/app-store";
import { brokerName, findClient, money, signedMoney } from "@/lib/mt5-data";

export const Route = createFileRoute("/client/$login")({
  loader: ({ params }) => {
    const client = findClient(params.login);
    if (!client) throw notFound();
    return { login: client.login, name: client.name };
  },
  head: ({ loaderData }) => {
    if (!loaderData)
      return {
        meta: [{ title: "Client unavailable · MT5 Monitor" }, { name: "robots", content: "noindex" }],
      };
    return {
      meta: [
        { title: `${loaderData.name} · MT5 Client Live Monitor` },
        {
          name: "description",
          content: `Read-only live view of MT5 account ${loaderData.login}: balance, equity, margin and currently open positions.`,
        },
        { property: "og:title", content: `${loaderData.name} · MT5 Client Live Monitor` },
        {
          property: "og:description",
          content: `Live positions and account summary for MT5 client ${loaderData.login}.`,
        },
      ],
    };
  },
  component: ClientDetail,
  notFoundComponent: ClientNotFound,
});

function ClientNotFound() {
  return (
    <AppShell title="Client not found">
      <div className="mt-6">
        <EmptyState
          icon={ShieldCheck}
          title="Account not available"
          description="This login is not authorized for monitoring or no longer exists on the connected broker."
          action={
            <Link
              to="/search"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Back to search
            </Link>
          }
        />
      </div>
    </AppShell>
  );
}

function ClientDetail() {
  const { login } = Route.useParams();
  const s = useAppState();
  const client = findClient(login)!;
  const monitored = s.monitored.includes(client.login);
  const floating = client.positions.reduce((n, p) => n + p.pl, 0);

  return (
    <AppShell
      title={client.name}
      subtitle={<DataFreshness ok={s.connectionOk} time="11:42:08" />}
      right={<ReadOnlyBadge className="hidden sm:inline-flex" />}
    >
      <Link
        to="/search"
        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Back to search
      </Link>

      <section className="panel enter mt-3 p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{client.name}</h2>
            <p className="num truncate text-xs text-muted-foreground">
              Login {client.login} · {brokerName(client.brokerId)}
            </p>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              Group {client.group} · {client.currency}
            </p>
          </div>
          <BellToggle
            active={monitored}
            size="lg"
            label={client.name}
            onClick={() => store.toggleMonitor(client.login)}
          />
        </div>
        <p className="mt-3 rounded-lg border border-border bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
          {monitored
            ? "You will be notified when this client opens, closes or modifies a position."
            : "Turn on the bell to receive activity alerts for this client."}
        </p>
      </section>

      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Balance" value={money(client.balance, client.currency)} />
        <Metric label="Equity" value={money(client.equity, client.currency)} />
        <Metric label="Margin" value={money(client.margin, client.currency)} />
        <Metric
          label="Floating P/L"
          value={signedMoney(floating, client.currency)}
          tone={floating >= 0 ? "positive" : "negative"}
        />
      </section>

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            Open positions{" "}
            <span className="num text-muted-foreground">({client.positions.length})</span>
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="live-dot size-1.5 rounded-full bg-positive" /> Live
          </span>
        </div>

        {client.positions.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={LineChart}
              title="No open positions"
              description="This client has no currently open trades. You'll be alerted the moment activity starts."
            />
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {client.positions.map((p) => (
              <PositionCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </section>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="size-3.5" /> Observation only — no trading actions available
      </p>
    </AppShell>
  );
}
