# MT5 Trade Monitor — Server Deployment & Hosting Guide

This guide walks you through deploying and hosting the **MT5 Trade Monitor** on a live server (VPS or dedicated machine).

---

## 1. System Requirements

Because the **MetaTrader 5 Manager SDK (`MT5APIManager64.dll`)** is native to Windows 64-bit, the host server **must run Windows**:
- **Operating System**: Windows Server 2019 / 2022, or Windows 10/11 Pro (64-bit).
- **Recommended VPS Providers**: Hetzner Windows VPS, Contabo Windows VPS, AWS EC2 Windows (`t3.medium` or higher), OVH Windows VPS, etc.
- **Hardware**: Minimum 2 CPU cores, 2 GB+ RAM, 20 GB SSD.

---

## 2. Server Prerequisites

Log in to your Windows Server via Remote Desktop (RDP) and install:
1. **Node.js**: [Download Node.js 20 or 22 LTS (Windows x64)](https://nodejs.org/)
2. **Python**: [Download Python 3.11, 3.12, or 3.13 (Windows x64 installer)](https://www.python.org/downloads/windows/)
   - *Important*: Check the box **"Add python.exe to PATH"** during installation.
3. **Git for Windows**: [Download Git](https://git-scm.com/download/win)

---

## 3. Clone & Install Dependencies

Open **PowerShell as Administrator** or Command Prompt on the server:

```powershell
# 1. Clone the repository
git clone https://github.com/SM71234/MT5_Monitor.git "C:\MT5_Monitor"
cd "C:\MT5_Monitor"

# 2. Install Node.js frontend & backend packages
npm install

# 3. Install Python connector packages
cd mt5-connector
py -3.13 -m pip install -r requirements.txt
cd ..

# 4. Copy environment configuration
copy .env.example .env
```

---

## 4. How to Run (Choose Your Method)

### Method A: Single Command / 1-Click (Easiest)

We built a unified launcher that automatically starts both the Python MT5 connector and the web app:

- **Via Double-Click**: Simply double-click `start.bat` in File Explorer.
- **Via Command**:
  ```powershell
  npm start
  ```
  *(or `.\start.bat` / `.\start.ps1`)*

To stop all services cleanly:
- Double-click `stop.bat` or run `.\stop.ps1`.

---

### Method B: Production 24/7 Background Service (Recommended for 24/7 Servers)

To keep the application running in the background 24/7 and automatically restart after server reboots or crashes, use **PM2**:

```powershell
# 1. Install PM2 globally
npm install -g pm2 pm2-windows-service

# 2. Build the production application
npm run build

# 3. Start both services using the included ecosystem config
pm2 start ecosystem.config.cjs

# 4. Save the process list
pm2 save

# 5. Install PM2 as a Windows Background Service (auto-start on boot)
pm2-service-install
```

#### Useful PM2 Commands:
- `pm2 list` — View live status of both services
- `pm2 logs` — View streaming logs
- `pm2 restart all` — Restart all services
- `pm2 stop all` — Stop all services

---

## 5. Login Credentials

Once running, access the dashboard at `http://localhost:3000` or your server's IP address.

| User | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Primary Operator** | `sanket.rotex@gmail.com` | `Sanket@555` | Full Admin |
| **Secondary Operator** | `sankalp@vayufx.com` | `operations` | Full Admin |

*To add or edit logins, modify `data/users.json` or `.env`.*

---

## 6. Setting Up Domain & Free HTTPS / SSL

### Option 1: Cloudflare Tunnel (Recommended — No Port Forwarding Needed)
1. Install [Cloudflare `cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/get-started/create-remote-tunnel/).
2. Point your domain (e.g. `monitor.yourdomain.com`) to `http://localhost:3000`.
3. Cloudflare automatically provides free SSL, DDoS protection, and HTTPS without opening any firewall ports.

### Option 2: Caddy (Automatic Let's Encrypt SSL)
1. Download [Caddy for Windows](https://caddyserver.com/download).
2. Edit `Caddyfile` with your domain name.
3. Run `caddy run` (or install Caddy as a service). Caddy automatically provisions and renews SSL certificates.

### Option 3: Nginx
1. Use the included `nginx.conf` template.
2. Proxy incoming port 80/443 requests to `http://127.0.0.1:3000`.

---

## 7. Firewall & Network Ports

Make sure your Windows Server firewall allows:
- **Inbound**: Port `80` (HTTP) and `443` (HTTPS) or `3000` (Direct access).
- **Outbound**: Port `443` TCP to your broker MT5 trade servers (e.g. Wyn: `185.28.255.63:443`, Lotpip: `185.28.255.65:443`).
