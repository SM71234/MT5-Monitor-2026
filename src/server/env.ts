export function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === "") {
    throw new Error(`Missing environment variable ${name}.`);
  }
  return value;
}

export function envOptional(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

export const connectorUrl = () =>
  envOptional("MT5_CONNECTOR_URL", "http://127.0.0.1:8100").replace(/\/$/, "");

export const connectorSecret = () =>
  env("MT5_CONNECTOR_SECRET", envOptional("CONNECTOR_SECRET"));
