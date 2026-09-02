import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Bell, Mail, MessageCircle, Palette, ShieldCheck, Smartphone } from "lucide-react";
import { ThemeSegmented } from "@/components/mt5/ThemeToggle";
import { AppShell } from "@/components/mt5/AppShell";
import { ReadOnlyBadge } from "@/components/mt5/primitives";
import { store, useAppState } from "@/lib/app-store";
import { notificationMeta, type NotificationType } from "@/lib/mt5-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · MT5 Client Live Monitor" },
      {
        name: "description",
        content:
          "Configure notification delivery channels and event preferences for the MT5 Client Live Monitor.",
      },
      { property: "og:title", content: "Settings · MT5 Client Live Monitor" },
      {
        property: "og:description",
        content: "Notification channels and alert preferences for monitored MT5 clients.",
      },
    ],
  }),
  component: SettingsPage,
});

const eventOrder: NotificationType[] = [
  "new_position",
  "position_closed",
  "position_modified",
  "sl_modified",
  "tp_modified",
];

function SettingsPage() {
  const s = useAppState();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      // The session cookie is HttpOnly, so it can only be cleared by the API.
      await fetch("/api/session", { method: "DELETE" });
    } finally {
      store.signOut();
      await navigate({ to: "/", replace: true });
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Notification channels and alert preferences"
      right={<ReadOnlyBadge className="hidden sm:inline-flex" />}
    >
      <section className="panel enter mt-4 p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-primary/12 text-primary">
            <Palette className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Appearance</h2>
            <p className="text-xs text-muted-foreground">Switch between light and dark theme</p>
          </div>
        </div>
        <div className="mt-4">
          <ThemeSegmented />
        </div>
      </section>

      <section className="panel enter mt-4 p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-primary/12 text-primary">
            <Smartphone className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Delivery channels</h2>
            <p className="text-xs text-muted-foreground">Choose how you receive alerts</p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <ChannelRow
            icon={Bell}
            label="Push notifications"
            description="Browser and device alerts in real time"
            active={s.pushEnabled}
            onToggle={() => store.setPush(!s.pushEnabled)}
          />
          <ChannelRow
            icon={MessageCircle}
            label="Telegram"
            description={s.telegram.connected ? s.telegram.handle ?? "Connected" : "Send alerts to Telegram"}
            active={s.telegram.connected}
            onToggle={() => store.setTelegram(!s.telegram.connected)}
          />
          <ChannelRow
            icon={Mail}
            label="Email alerts"
            description="Digest and instant email summaries"
            active={s.emailAlerts}
            onToggle={() => store.setEmailAlerts(!s.emailAlerts)}
          />
        </div>
      </section>

      <section className="panel enter mt-4 p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-primary/12 text-primary">
            <Bell className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Event preferences</h2>
            <p className="text-xs text-muted-foreground">Toggle alert types you want to receive</p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-border">
          {eventOrder.map((key) => {
            const meta = notificationMeta[key];
            const enabled = s.events[key];
            return (
              <div key={key} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{meta.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {key === "new_position" && "When a monitored client opens a trade"}
                    {key === "position_closed" && "When a monitored client closes a trade"}
                    {key === "position_modified" && "Volume or partial close changes"}
                    {key === "sl_modified" && "Stop-loss level updates"}
                    {key === "tp_modified" && "Take-profit level updates"}
                  </p>
                </div>
                <Switch checked={enabled} onChange={() => store.setEvent(key, !enabled)} />
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel enter mt-4 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
          <div>
            <h2 className="text-sm font-semibold">Read-only monitoring</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              This application is strictly observational. It cannot open, close, modify or execute
              trades on any MT5 account.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-6">
        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          className="w-full rounded-lg border border-border bg-secondary py-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          MT5 Client Live Monitor · v1.0.0
        </p>
      </div>
    </AppShell>
  );
}

function ChannelRow({
  icon: Icon,
  label,
  description,
  active,
  onToggle,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  description: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg transition-colors",
            active ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground",
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">{label}</p>
          <p className="truncate text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <Switch checked={active} onChange={onToggle} />
    </div>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
        checked ? "border-primary/45 bg-primary" : "border-border bg-secondary",
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block size-4 rounded-full bg-card shadow-sm transition-transform",
          checked ? "translate-x-5" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
