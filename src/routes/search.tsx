import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search as SearchIcon, SearchX, X } from "lucide-react";
import { AppShell } from "@/components/mt5/AppShell";
import { ClientCard } from "@/components/mt5/cards";
import { EmptyState, ReadOnlyBadge } from "@/components/mt5/primitives";
import { store, useAppState } from "@/lib/app-store";
import { brokerName, clients } from "@/lib/mt5-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search clients · MT5 Client Live Monitor" },
      {
        name: "description",
        content:
          "Search authorized MT5 client accounts by login, name or group and open their read-only live position view.",
      },
      { property: "og:title", content: "Search clients · MT5 Client Live Monitor" },
      {
        property: "og:description",
        content: "Find authorized MT5 client accounts by login, name or group.",
      },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const s = useAppState();
  const [q, setQ] = useState("");
  const [broker, setBroker] = useState<string>("all");

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    return clients.filter((c) => {
      if (broker !== "all" && c.brokerId !== broker) return false;
      if (!term) return false;
      return (
        c.login.includes(term) ||
        c.name.toLowerCase().includes(term) ||
        c.group.toLowerCase().includes(term)
      );
    });
  }, [q, broker]);

  const recent = clients.slice(0, 3);

  return (
    <AppShell
      title="Search clients"
      subtitle="Authorized accounts only"
      right={<ReadOnlyBadge className="hidden sm:inline-flex" />}
    >
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-input bg-secondary/60 px-3">
        <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          inputMode="search"
          placeholder="Login, name or group"
          aria-label="Search clients"
          className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
        />
        {q && (
          <button onClick={() => setQ("")} aria-label="Clear search">
            <X className="size-4 text-muted-foreground" />
          </button>
        )}
      </div>

      <div className="mt-3 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <Chip active={broker === "all"} onClick={() => setBroker("all")}>
          All brokers
        </Chip>
        {s.brokers.map((b) => (
          <Chip key={b.id} active={broker === b.id} onClick={() => setBroker(b.id)}>
            {b.name}
          </Chip>
        ))}
      </div>

      {q.trim() === "" ? (
        <section className="mt-6">
          <h2 className="text-sm font-semibold">Recently viewed</h2>
          <div className="mt-3 space-y-3">
            {recent.map((c) => (
              <ClientCard
                key={c.login}
                client={c}
                monitored={s.monitored.includes(c.login)}
                onToggle={() => store.toggleMonitor(c.login)}
              />
            ))}
          </div>
        </section>
      ) : results.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={SearchX}
            title="No clients found"
            description={`No authorized account matches “${q}”${broker !== "all" ? ` on ${brokerName(broker)}` : ""}.`}
          />
        </div>
      ) : (
        <section className="mt-6">
          <p className="label-xs">
            {results.length} result{results.length === 1 ? "" : "s"}
          </p>
          <div className="mt-3 space-y-3">
            {results.map((c) => (
              <ClientCard
                key={c.login}
                client={c}
                monitored={s.monitored.includes(c.login)}
                onToggle={() => store.toggleMonitor(c.login)}
              />
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        active
          ? "border-primary/45 bg-primary/15 text-primary"
          : "border-border bg-secondary text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
