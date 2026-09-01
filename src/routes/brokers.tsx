import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Check, Plus, RefreshCw, X } from "lucide-react";
import { AppShell } from "@/components/mt5/AppShell";
import { ReadOnlyBadge, StatusDot } from "@/components/mt5/primitives";
import { store, useAppState } from "@/lib/app-store";
import { clients } from "@/lib/mt5-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/brokers")({
  head: () => ({
    meta: [
      { title: "Brokers · MT5 Client Live Monitor" },
      {
        name: "description",
        content:
          "Manage MT5 broker server connections, review connection health and choose the active broker for read-only client monitoring.",
      },
      { property: "og:title", content: "Brokers · MT5 Client Live Monitor" },
      {
        property: "og:description",
        content: "Connected MT5 broker servers and their live connection status.",
      },
    ],
  }),
  component: BrokersPage,
});

function BrokersPage() {
  const s = useAppState();
  const [adding, setAdding] = useState(false);

  return (
    <AppShell
      title="Brokers"
      subtitle={`${s.brokers.length} broker connections`}
      right={<ReadOnlyBadge className="hidden sm:inline-flex" />}
    >
      <div className="mt-4 space-y-3">
        {s.brokers.map((b) => {
          const active = b.id === s.activeBrokerId;
          const count = clients.filter((c) => c.brokerId === b.id).length;
          return (
            <article
              key={b.id}
              className={cn("panel enter p-4", active && "border-primary/40 bg-primary/5")}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold">{b.name}</h2>
                  <p className="num truncate text-xs text-muted-foreground">{b.server}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StatusDot status={b.status} />
                    <span className="num text-xs text-muted-foreground">
                      Manager {b.managerLogin}
                    </span>
                    <span className="text-xs text-muted-foreground">Updated {b.lastUpdate}</span>
                  </div>
                </div>
                {active ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/40 bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary">
                    <Check className="size-3" /> Active
                  </span>
                ) : (
                  <button
                    onClick={() => store.selectBroker(b.id)}
                    className="shrink-0 rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
                  >
                    Set active
                  </button>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <p className="num text-xs text-muted-foreground">
                  {count} authorized client{count === 1 ? "" : "s"}
                </p>
                <button className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
                  <RefreshCw className="size-3.5" /> Test connection
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {adding ? (
        <AddBrokerForm onDone={() => setAdding(false)} />
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border py-4 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        >
          <Plus className="size-4" /> Add broker connection
        </button>
      )}

      <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Building2 className="size-3.5" /> Connections are read-only manager sessions
      </p>
    </AppShell>
  );
}

function AddBrokerForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [server, setServer] = useState("");
  const [managerLogin, setManagerLogin] = useState("");
  const [password, setPassword] = useState("");

  const testConnection = async () => {
    const login = Number.parseInt(managerLogin, 10);
    if (!server || !Number.isFinite(login) || !password) {
      throw new Error("Broker server, manager login and password are required.");
    }

    const response = await fetch("http://127.0.0.1:8765/v1/test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Connector-Secret": "dev-connector-secret",
      },
      body: JSON.stringify({ server, login, password }),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.message || "MT5 connection failed.");
    }

    return payload;
  };

  return (
    <form
      className="panel enter mt-4 space-y-3 p-4"
      onSubmit={async (e) => {
        e.preventDefault();

        try {
          await testConnection();
          store.addBroker({ name, server, managerLogin, password });
          onDone();
        } catch (error) {
          window.alert(error instanceof Error ? error.message : "Unable to connect to MT5 broker.");
        }
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Add broker connection</h2>
        <button type="button" onClick={onDone} aria-label="Cancel">
          <X className="size-4 text-muted-foreground" />
        </button>
      </div>
      <Field label="Broker name" value={name} onChange={setName} placeholder="VayuFX Global" />
      <Field
        label="MT5 server"
        value={server}
        onChange={setServer}
        placeholder="VayuFX-Live01"
      />
      <Field
        label="Manager login (read-only)"
        value={managerLogin}
        onChange={setManagerLogin}
        placeholder="100234"
      />
      <Field
        label="Manager password"
        value={password}
        onChange={setPassword}
        placeholder="••••••••"
        type="password"
      />
      <button
        type="submit"
        className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground"
      >
        Save connection
      </button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="label-xs">{label}</span>
      <input
        required
        value={value}
        type={type}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-input bg-secondary/60 px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
      />
    </label>
  );
}
