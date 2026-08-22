import { useSyncExternalStore } from "react";
import {
  brokers as seedBrokers,
  notifications as seedNotifications,
  type Broker,
  type NotificationType,
  type TradeNotification,
} from "./mt5-data";

export type EventPrefs = Record<NotificationType, boolean>;

export type AppState = {
  authed: boolean;
  userName: string;
  brokers: Broker[];
  activeBrokerId: string | null;
  monitored: string[]; // client logins
  notifications: TradeNotification[];
  readIds: string[];
  pushEnabled: boolean;
  pushPromptSeen: boolean;
  telegram: { connected: boolean; handle: string | null };
  emailAlerts: boolean;
  events: EventPrefs;
  connectionOk: boolean;
};

const defaultEvents: EventPrefs = {
  new_position: true,
  position_closed: true,
  position_modified: true,
  sl_modified: true,
  tp_modified: false,
};

let state: AppState = {
  authed: false,
  userName: "Sankalp",
  brokers: seedBrokers,
  activeBrokerId: "vayufx",
  monitored: ["905672", "905790", "905958"],
  notifications: seedNotifications,
  readIds: ["n5", "n6", "n7"],
  pushEnabled: false,
  pushPromptSeen: false,
  telegram: { connected: false, handle: null },
  emailAlerts: false,
  events: defaultEvents,
  connectionOk: true,
};

const listeners = new Set<() => void>();

const set = (patch: Partial<AppState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const store = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => state,
  signIn: () => set({ authed: true }),
  signOut: () => set({ authed: false }),
  selectBroker: (id: string) => set({ activeBrokerId: id }),
  addBroker: (b: Omit<Broker, "id" | "status" | "lastUpdate">) =>
    set({
      brokers: [
        ...state.brokers,
        {
          ...b,
          id: b.name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now().toString(36),
          status: "connected",
          lastUpdate: "now",
        },
      ],
    }),
  toggleMonitor: (login: string) =>
    set({
      monitored: state.monitored.includes(login)
        ? state.monitored.filter((l) => l !== login)
        : [...state.monitored, login],
    }),
  markAllRead: () => set({ readIds: state.notifications.map((n) => n.id) }),
  markRead: (id: string) =>
    set({ readIds: state.readIds.includes(id) ? state.readIds : [...state.readIds, id] }),
  setPush: (v: boolean) => set({ pushEnabled: v, pushPromptSeen: true }),
  dismissPushPrompt: () => set({ pushPromptSeen: true }),
  setTelegram: (connected: boolean) =>
    set({ telegram: { connected, handle: connected ? "@sankalp_ops" : null } }),
  setEmailAlerts: (v: boolean) => set({ emailAlerts: v }),
  setEvent: (k: NotificationType, v: boolean) => set({ events: { ...state.events, [k]: v } }),
  setConnectionOk: (v: boolean) => set({ connectionOk: v }),
};

export function useApp<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => select(state),
    () => select(state),
  );
}

export const useAppState = () => useSyncExternalStore(store.subscribe, store.get, store.get);
