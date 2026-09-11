export type ConnectionStatus = "connected" | "connecting" | "disconnected" | "error";

export type Broker = {
  id: string;
  name: string;
  server: string;
  status: ConnectionStatus;
  managerLogin: string;
  password?: string;
  lastUpdate: string;
};

export type Position = {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  lots: number;
  openPrice: number;
  currentPrice: number;
  tp: number | null;
  sl: number | null;
  pl: number;
  openedAt: string;
};

export type Client = {
  login: string;
  name: string;
  brokerId: string;
  group: string;
  balance: number;
  equity: number;
  margin: number;
  floating: number;
  currency: string;
  positions: Position[];
};

export type NotificationType =
  | "new_position"
  | "position_closed"
  | "position_modified"
  | "sl_modified"
  | "tp_modified";

export type TradeNotification = {
  id: string;
  type: NotificationType;
  clientLogin: string;
  clientName: string;
  brokerId: string;
  symbol: string;
  side: "BUY" | "SELL";
  lots: number;
  price?: number;
  tp?: number | null;
  sl?: number | null;
  from?: number;
  to?: number;
  pl?: number;
  positionId?: string;
  minutesAgo: number;
  time: string;
  day: "today" | "yesterday";
};

export function toTradeNotification(alert: {
  id: string;
  type: NotificationType;
  clientLogin: string;
  clientName: string;
  brokerId: string;
  position?: {
    symbol?: string;
    direction?: "BUY" | "SELL";
    volume?: number;
    openPrice?: number;
    profit?: number;
    sl?: number | null;
    tp?: number | null;
    positionId?: string;
  };
  from?: number | null;
  to?: number | null;
  createdAt: string;
}): TradeNotification {
  const at = new Date(alert.createdAt);
  const minutesAgo = Math.max(0, Math.floor((Date.now() - at.getTime()) / 60_000));
  const isToday = new Date().toDateString() === at.toDateString();
  const pos = alert.position || {};
  return {
    id: alert.id,
    type: alert.type,
    clientLogin: alert.clientLogin,
    clientName: alert.clientName,
    brokerId: alert.brokerId,
    symbol: pos.symbol || "UNKNOWN",
    side: pos.direction === "SELL" ? "SELL" : "BUY",
    lots: Number(pos.volume ?? 0),
    price: Number(pos.openPrice ?? 0),
    tp: pos.tp != null ? Number(pos.tp) : null,
    sl: pos.sl != null ? Number(pos.sl) : null,
    ...(alert.from != null ? { from: Number(alert.from) } : {}),
    ...(alert.to != null ? { to: Number(alert.to) } : {}),
    pl: Number(pos.profit ?? 0),
    positionId: pos.positionId ? String(pos.positionId) : undefined,
    minutesAgo,
    time: at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    day: isToday ? "today" : "yesterday",
  };
}

export const brokers: Broker[] = [
  {
    id: "vayufx",
    name: "VayuFX",
    server: "VayuFX-Main",
    status: "connected",
    managerLogin: "1002",
    lastUpdate: "11:42:08",
  },
  {
    id: "broker-a",
    name: "Broker A",
    server: "BrokerA-Live01",
    status: "connected",
    managerLogin: "5501",
    lastUpdate: "11:42:06",
  },
  {
    id: "broker-b",
    name: "Broker B",
    server: "BrokerB-Live",
    status: "connecting",
    managerLogin: "3390",
    lastUpdate: "11:41:52",
  },
  {
    id: "broker-c",
    name: "Broker C",
    server: "BrokerC-Real2",
    status: "disconnected",
    managerLogin: "7781",
    lastUpdate: "11:19:44",
  },
];

export const brokerName = (id: string) => brokers.find((b) => b.id === id)?.name ?? id;

export const clients: Client[] = [
  {
    login: "905672",
    name: "John Smith",
    brokerId: "vayufx",
    group: "real\\standard",
    balance: 25430,
    equity: 26180,
    margin: 4120,
    floating: 750,
    currency: "USD",
    positions: [
      {
        id: "84592341",
        symbol: "EURUSD",
        side: "BUY",
        lots: 2,
        openPrice: 1.1652,
        currentPrice: 1.1661,
        tp: 1.17,
        sl: 1.16,
        pl: 180,
        openedAt: "11:42:08",
      },
      {
        id: "84592388",
        symbol: "XAUUSD",
        side: "BUY",
        lots: 0.5,
        openPrice: 2318.4,
        currentPrice: 2329.1,
        tp: 2350,
        sl: 2300,
        pl: 535,
        openedAt: "10:18:31",
      },
      {
        id: "84592401",
        symbol: "GBPUSD",
        side: "SELL",
        lots: 1,
        openPrice: 1.2712,
        currentPrice: 1.2716,
        tp: null,
        sl: 1.276,
        pl: 35,
        openedAt: "09:55:12",
      },
    ],
  },
  {
    login: "905790",
    name: "ABC Trading",
    brokerId: "vayufx",
    group: "real\\pro",
    balance: 184300,
    equity: 183060,
    margin: 32400,
    floating: -1240,
    currency: "USD",
    positions: [
      {
        id: "84590012",
        symbol: "XAUUSD",
        side: "SELL",
        lots: 0.5,
        openPrice: 2331.2,
        currentPrice: 2338.9,
        tp: 2300,
        sl: 2360,
        pl: -385,
        openedAt: "08:44:02",
      },
      {
        id: "84590077",
        symbol: "USDJPY",
        side: "BUY",
        lots: 3,
        openPrice: 151.42,
        currentPrice: 151.19,
        tp: 152.4,
        sl: 150.8,
        pl: -455,
        openedAt: "08:12:55",
      },
      {
        id: "84590120",
        symbol: "EURUSD",
        side: "SELL",
        lots: 4,
        openPrice: 1.1668,
        currentPrice: 1.1671,
        tp: null,
        sl: null,
        pl: -400,
        openedAt: "07:39:10",
      },
    ],
  },
  {
    login: "905958",
    name: "XYZ Capital",
    brokerId: "broker-b",
    group: "real\\vip",
    balance: 512900,
    equity: 517340,
    margin: 88120,
    floating: 4440,
    currency: "USD",
    positions: [
      {
        id: "77120445",
        symbol: "GBPUSD",
        side: "BUY",
        lots: 5,
        openPrice: 1.2668,
        currentPrice: 1.2712,
        tp: 1.278,
        sl: 1.262,
        pl: 2200,
        openedAt: "07:02:19",
      },
      {
        id: "77120510",
        symbol: "US30",
        side: "BUY",
        lots: 2,
        openPrice: 39120,
        currentPrice: 39232,
        tp: null,
        sl: 38900,
        pl: 2240,
        openedAt: "06:48:03",
      },
    ],
  },
  {
    login: "100245",
    name: "Meridian Assets",
    brokerId: "broker-a",
    group: "real\\standard",
    balance: 74210,
    equity: 74010,
    margin: 9800,
    floating: -200,
    currency: "USD",
    positions: [
      {
        id: "66001233",
        symbol: "EURJPY",
        side: "SELL",
        lots: 1.5,
        openPrice: 164.22,
        currentPrice: 164.35,
        tp: 163.5,
        sl: 165,
        pl: -200,
        openedAt: "09:30:41",
      },
    ],
  },
  {
    login: "100782",
    name: "Priya Nair",
    brokerId: "broker-a",
    group: "real\\standard",
    balance: 8420,
    equity: 8420,
    margin: 0,
    floating: 0,
    currency: "USD",
    positions: [],
  },
  {
    login: "906120",
    name: "Halvorsen Capital",
    brokerId: "vayufx",
    group: "real\\pro",
    balance: 63120,
    equity: 63980,
    margin: 12300,
    floating: 860,
    currency: "USD",
    positions: [
      {
        id: "84599001",
        symbol: "AUDUSD",
        side: "BUY",
        lots: 3,
        openPrice: 0.6612,
        currentPrice: 0.6641,
        tp: 0.669,
        sl: 0.658,
        pl: 860,
        openedAt: "10:52:17",
      },
    ],
  },
];

export const findClient = (login: string) => clients.find((c) => c.login === login);

export const notifications: TradeNotification[] = [
  {
    id: "n1",
    type: "new_position",
    clientLogin: "905672",
    clientName: "John Smith",
    brokerId: "vayufx",
    symbol: "EURUSD",
    side: "BUY",
    lots: 2,
    price: 1.1652,
    tp: 1.17,
    sl: 1.16,
    positionId: "84592341",
    minutesAgo: 2,
    time: "11:42:08",
    day: "today",
  },
  {
    id: "n2",
    type: "sl_modified",
    clientLogin: "905790",
    clientName: "ABC Trading",
    brokerId: "vayufx",
    symbol: "XAUUSD",
    side: "SELL",
    lots: 0.5,
    from: 2365,
    to: 2360,
    positionId: "84590012",
    minutesAgo: 8,
    time: "11:36:20",
    day: "today",
  },
  {
    id: "n3",
    type: "position_closed",
    clientLogin: "905958",
    clientName: "XYZ Capital",
    brokerId: "broker-b",
    symbol: "GBPUSD",
    side: "BUY",
    lots: 1,
    pl: 420,
    positionId: "77119980",
    minutesAgo: 14,
    time: "11:31:04",
    day: "today",
  },
  {
    id: "n4",
    type: "tp_modified",
    clientLogin: "905672",
    clientName: "John Smith",
    brokerId: "vayufx",
    symbol: "XAUUSD",
    side: "BUY",
    lots: 0.5,
    from: 2345,
    to: 2350,
    positionId: "84592388",
    minutesAgo: 41,
    time: "11:03:55",
    day: "today",
  },
  {
    id: "n5",
    type: "position_modified",
    clientLogin: "906120",
    clientName: "Halvorsen Capital",
    brokerId: "vayufx",
    symbol: "AUDUSD",
    side: "BUY",
    lots: 3,
    positionId: "84599001",
    minutesAgo: 72,
    time: "10:32:44",
    day: "today",
  },
  {
    id: "n6",
    type: "new_position",
    clientLogin: "905958",
    clientName: "XYZ Capital",
    brokerId: "broker-b",
    symbol: "US30",
    side: "BUY",
    lots: 2,
    price: 39120,
    tp: null,
    sl: 38900,
    positionId: "77120510",
    minutesAgo: 300,
    time: "06:48:03",
    day: "yesterday",
  },
  {
    id: "n7",
    type: "position_closed",
    clientLogin: "905790",
    clientName: "ABC Trading",
    brokerId: "vayufx",
    symbol: "USDCHF",
    side: "SELL",
    lots: 1.2,
    pl: -318,
    positionId: "84588100",
    minutesAgo: 1450,
    time: "18:11:02",
    day: "yesterday",
  },
];

export const notificationMeta: Record<
  NotificationType,
  { label: string; tone: "positive" | "negative" | "warning" | "neutral" }
> = {
  new_position: { label: "New Position", tone: "positive" },
  position_closed: { label: "Position Closed", tone: "neutral" },
  position_modified: { label: "Position Modified", tone: "warning" },
  sl_modified: { label: "SL Modified", tone: "warning" },
  tp_modified: { label: "TP Modified", tone: "warning" },
};

export const money = (v: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(v);

export const signedMoney = (v: number, currency = "USD") =>
  `${v > 0 ? "+" : v < 0 ? "-" : ""}${money(Math.abs(v), currency)}`;

export const price = (v: number) => (v >= 1000 ? v.toFixed(2) : v.toFixed(5));

export const ago = (m: number) => {
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
};
