// Electron main process — desktop wrapper for the Versant Mastery AI server.
//
// Why Electron (not Tauri): this app is a Next.js SSR server with API routes,
// Prisma and SQLite — it needs a Node.js runtime. Electron ships Node, so it can
// run the bundled server and (crucially) load it over http://127.0.0.1, which is a
// SECURE CONTEXT. That makes the microphone (getUserMedia / MediaRecorder) work
// with ZERO certificates — no mkcert, no HTTPS, no LAN-IP juggling for the user.
//
// Flow: pick a free port → start the bundled Next standalone server against a
// per-user writable SQLite DB (seeded on first run) → wait until it answers →
// open the window → auto-grant the mic permission.
const { app, BrowserWindow, session, shell, dialog } = require("electron");
const { spawn } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const net = require("node:net");
const http = require("node:http");

let serverProcess = null;
let mainWindow = null;
let serverPort = 0;

const isDev = !app.isPackaged;
// Packaged: extraResources are unpacked to <resources>/app. Dev: project root.
const APP_ROOT = isDev ? path.join(__dirname, "..", ".next", "standalone") : path.join(process.resourcesPath, "app");

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/** Create the writable data dir, seed the DB from the bundled template on first
 *  run, and persist a per-install auth secret. Returns env for the server. */
function prepareUserData() {
  const dataDir = app.getPath("userData");
  fs.mkdirSync(dataDir, { recursive: true });

  const dbPath = path.join(dataDir, "versant.db");
  if (!fs.existsSync(dbPath)) {
    const template = path.join(APP_ROOT, "prisma", "template.db");
    if (fs.existsSync(template)) fs.copyFileSync(template, dbPath);
  }

  const secretPath = path.join(dataDir, "auth-secret");
  let secret;
  if (fs.existsSync(secretPath)) {
    secret = fs.readFileSync(secretPath, "utf8").trim();
  } else {
    secret = crypto.randomBytes(48).toString("hex");
    fs.writeFileSync(secretPath, secret, { mode: 0o600 });
  }
  return { dbPath, secret };
}

function waitForServer(port, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const ping = () => {
      http
        .get({ host: "127.0.0.1", port, path: "/login", timeout: 2000 }, (res) => {
          res.destroy();
          resolve();
        })
        .on("error", () => {
          if (Date.now() > deadline) reject(new Error("server did not start in time"));
          else setTimeout(ping, 350);
        });
    };
    ping();
  });
}

async function startServer() {
  const { dbPath, secret } = prepareUserData();
  serverPort = await findFreePort();
  const serverEntry = path.join(APP_ROOT, "server.js"); // Next standalone entry

  // Run the bundled server with Electron's own Node (ELECTRON_RUN_AS_NODE=1).
  serverProcess = spawn(process.execPath, [serverEntry], {
    cwd: APP_ROOT,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      PORT: String(serverPort),
      HOSTNAME: "127.0.0.1",
      DATABASE_URL: `file:${dbPath}`,
      AUTH_SECRET: secret,
    },
    stdio: isDev ? "inherit" : "ignore",
  });
  serverProcess.on("exit", (code) => {
    if (code && code !== 0 && !app.isQuiting) {
      dialog.showErrorBox("Versant Mastery AI", "The local server stopped unexpectedly.");
    }
  });
  await waitForServer(serverPort);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: "#0b1120",
    show: false,
    title: "Versant Mastery AI",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());
  // Open external links in the user's browser, keep app links in-app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(`http://127.0.0.1:${serverPort}`)) return { action: "allow" };
    shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.loadURL(`http://127.0.0.1:${serverPort}/`);
}

app.whenReady().then(async () => {
  // Auto-grant microphone (the WebView origin is a secure context on localhost).
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => {
    cb(permission === "media" || permission === "audioCapture" || permission === "microphone");
  });

  try {
    await startServer();
    createWindow();
  } catch (err) {
    dialog.showErrorBox("Versant Mastery AI", `Could not start the application:\n\n${err?.message || err}`);
    app.quit();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  app.isQuiting = true;
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
});
