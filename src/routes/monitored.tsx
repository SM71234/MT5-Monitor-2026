import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Radar, Search as SearchIcon } from "lucide-react";
import { AppShell } from "@/components/mt5/AppShell";
import { ClientCard } from "@/components/mt5/cards";
import { EmptyState, ReadOnlyBadge } from "@/components/mt5/primitives";
import { store, useAppState } from "@/lib/app-store";
import { brokerName, clients } from "@/lib/mt5-data";

export const Route = createFileRoute("/monitored")({
  head: () => ({
    meta: [
      { title: "Monitored clients · MT5 Client Live Monitor" },
      {
        name: "description",
        content:
          "Every MT5 client account you are actively monitoring, grouped by broker, with balances, equity and open position counts.",
      },
      { property: "og:title", content: "Monitored clients · MT5 Client Live Monitor" },
      {
        property: "og:description",
        content: "Your watchlist of MT5 client accounts grouped by broker.",
      },
    ],
  }),
  component: MonitoredPage,
});

function MonitoredPage() {
  const s = useAppState();
  const [q, setQ] = useState("");

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = clients.filter(
      (c) =>
        s.monitored.includes(c.login) &&
        (!term || c.name.toLowerCase().includes(term) || c.login.includes(term)),
    );
    const map = new Map<string, typeof list>();
    for (const c of list) {
      map.set(c.brokerId, [...(map.get(c.brokerId) ?? []), c]);
    }
    return [...map.entries()];
  }, [q, s.monitored]);

  const total = clients.filter((c) => s.monitored.includes(c.login)).length;

  return (
    <AppShell
      title="Monitored clients"
      subtitle={`${total} account${total === 1 ? "" : "s"} watched`}
      right={<ReadOnlyBadge className="hidden sm:inline-flex" />}
    >
      {total === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Radar}
            title="No clients monitored yet"
            description="Search for an authorized client account and tap the bell to start receiving activity alerts."
            action={
              <Link
                to="/search"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                <SearchIcon className="size-4" /> Search clients
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-input bg-secondary/60 px-3">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter monitored clients"
              aria-label="Filter monitored clients"
              className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          {groups.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon={Radar}
                title="No matches"
                description="No monitored client matches your filter."
              />
            </div>
          ) : (
            groups.map(([brokerId, list]) => (
              <section key={brokerId} className="mt-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{brokerName(brokerId)}</h2>
                  <span className="num text-xs text-muted-foreground">{list.length}</span>
                </div>
                <div className="mt-3 space-y-3">
                  {list.map((c) => (
                    <ClientCard
                      key={c.login}
                      client={c}
                      monitored
                      onToggle={() => store.toggleMonitor(c.login)}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </>
      )}
    </AppShell>
  );
}
