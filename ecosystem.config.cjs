module.exports = {
  apps: [
    {
      name: "mt5-connector",
      script: "py",
      args: "-3.13 -m uvicorn connector.main:app --host 127.0.0.1 --port 8765",
      cwd: "./mt5-connector",
      env: {
        PYTHONUNBUFFERED: "1",
        MT5_MODE: "real",
        CONNECTOR_SECRET: process.env.MT5_CONNECTOR_SECRET || "dev-connector-secret",
      },
      autorestart: true,
      watch: false,
      max_memory_restart: "400M",
      error_file: "./logs/connector-error.log",
      out_file: "./logs/connector-out.log",
      time: true,
    },
    {
      name: "mt5-web",
      script: "node",
      args: "./node_modules/vite/bin/vite.js --port 3000 --host 0.0.0.0",
      cwd: "./",
      env: {
        NODE_ENV: "production",
      },
      autorestart: true,
      watch: false,
      max_memory_restart: "600M",
      error_file: "./logs/web-error.log",
      out_file: "./logs/web-out.log",
      time: true,
    },
  ],
};
