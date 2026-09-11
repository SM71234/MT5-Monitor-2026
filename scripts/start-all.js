import { spawn } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");
const connectorDir = join(rootDir, "mt5-connector");

console.log("\x1b[36m%s\x1b[0m", "=======================================================");
console.log("\x1b[36m%s\x1b[0m", "  MT5 Trade Monitor - Unified Launcher");
console.log("\x1b[36m%s\x1b[0m", "=======================================================");
console.log("\x1b[90m%s\x1b[0m", "Access website at: http://localhost:3000");
console.log("\x1b[90m%s\x1b[0m", "Press Ctrl+C to stop all services");
console.log("");

function getPythonCommand() {
  if (process.platform === "win32") {
    return { cmd: "py", args: ["-3.13"] };
  }
  return { cmd: "python3", args: [] };
}

const py = getPythonCommand();

console.log("\x1b[33m%s\x1b[0m", "→ Starting MT5 Connector (Python on port 8765)...");

const connectorEnv = {
  ...process.env,
  CONNECTOR_SECRET: process.env.MT5_CONNECTOR_SECRET || "dev-connector-secret",
  MT5_MODE: process.env.MT5_MODE || "real",
  PYTHONUNBUFFERED: "1",
};

const connectorArgs = [
  ...py.args,
  "-m",
  "uvicorn",
  "connector.main:app",
  "--host",
  "127.0.0.1",
  "--port",
  "8765",
];

const connectorProc = spawn(py.cmd, connectorArgs, {
  cwd: connectorDir,
  env: connectorEnv,
  stdio: ["ignore", "pipe", "pipe"],
  shell: process.platform === "win32",
});

connectorProc.stdout.on("data", (data) => {
  const line = data.toString();
  if (!line.includes("GET /health")) {
    process.stdout.write(`\x1b[34m[Connector]\x1b[0m ${line}`);
  }
});

connectorProc.stderr.on("data", (data) => {
  process.stderr.write(`\x1b[31m[Connector Error]\x1b[0m ${data}`);
});

connectorProc.on("exit", (code) => {
  console.log(`\x1b[31m[Connector] Process exited with code ${code}\x1b[0m`);
});

function checkConnectorHealth(retries = 30) {
  return new Promise((resolve) => {
    const check = (remaining) => {
      const req = http.get("http://127.0.0.1:8765/health", (res) => {
        if (res.statusCode === 200) {
          resolve(true);
        } else if (remaining > 0) {
          setTimeout(() => check(remaining - 1), 500);
        } else {
          resolve(false);
        }
      });
      req.on("error", () => {
        if (remaining > 0) {
          setTimeout(() => check(remaining - 1), 500);
        } else {
          resolve(false);
        }
      });
      req.end();
    };
    check(retries);
  });
}

let webProc = null;

async function startWebServer() {
  const ready = await checkConnectorHealth();
  if (ready) {
    console.log("\x1b[32m%s\x1b[0m", "✔ MT5 Connector is online and healthy on port 8765.");
  } else {
    console.log("\x1b[33m%s\x1b[0m", "! MT5 Connector is starting up...");
  }

  console.log("\x1b[33m%s\x1b[0m", "→ Starting MT5 Monitor Web Server on port 3000...");

  const viteBin = join(rootDir, "node_modules", "vite", "bin", "vite.js");

  webProc = spawn(process.execPath, [viteBin, "--port", "3000", "--host", "0.0.0.0"], {
    cwd: rootDir,
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
    shell: process.platform === "win32",
  });

  webProc.stdout.on("data", (data) => {
    process.stdout.write(`\x1b[32m[Web]\x1b[0m ${data}`);
  });

  webProc.stderr.on("data", (data) => {
    process.stderr.write(`\x1b[33m[Web Log]\x1b[0m ${data}`);
  });

  webProc.on("exit", (code) => {
    console.log(`\x1b[31m[Web] Process exited with code ${code}\x1b[0m`);
    cleanup();
  });
}

startWebServer();

function cleanup() {
  console.log("\n\x1b[33m%s\x1b[0m", "Shutting down all MT5 Monitor services...");
  try {
    if (webProc && !webProc.killed) webProc.kill();
    if (connectorProc && !connectorProc.killed) connectorProc.kill();
  } catch {}
  process.exit(0);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
