/**
 * HTTPS entry point for LAN device testing.
 *
 * Android Chrome only exposes the microphone APIs (getUserMedia / MediaRecorder)
 * in a *secure context* (https / localhost / 127.0.0.1). `next start` has no HTTPS
 * flag, so this thin wrapper serves the SAME built Next.js app over TLS on the LAN.
 * It does not change `next dev` / `next start`; it is an additional, opt-in entry
 * point used only for on-device testing.
 *
 *   npm run start:https      # production build over HTTPS (PWA/offline active)
 *
 * Certificates come from mkcert (locally trusted) — see docs/ANDROID-TESTING.md.
 * Node built-ins only; no extra dependencies.
 *
 * Hardened so a single aborted request or route error can't take the whole server
 * down. `next start` does this for you; a bare custom server does not — and a dead
 * server makes every request ERR_CONNECTION_REFUSED, after which the PWA shows its
 * offline fallback. The handlers below keep the process alive through client aborts
 * (common during Next's RSC link-prefetch bursts) and per-request errors.
 */
import { createServer } from "node:https";
import { readFileSync, existsSync } from "node:fs";
import next from "next";

const dev = process.argv.includes("--dev");
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST; // unset → bind IPv4 (LAN + 127.0.0.1) and IPv6 loopback
const keyFile = process.env.HTTPS_KEY_FILE || "./certs/key.pem";
const certFile = process.env.HTTPS_CERT_FILE || "./certs/cert.pem";

if (!existsSync(keyFile) || !existsSync(certFile)) {
  console.error(
    [
      "",
      `✗ TLS certificate not found: ${keyFile} / ${certFile}`,
      "",
      "Generate a locally-trusted certificate with mkcert (one-time):",
      "",
      "  mkcert -install",
      "  mkcert -key-file certs/key.pem -cert-file certs/cert.pem 192.168.0.100 localhost 127.0.0.1",
      "",
      "Replace 192.168.0.100 with this machine's LAN IPv4 (run: ipconfig).",
      "Full workflow: docs/ANDROID-TESTING.md",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

// Last-resort guards: a crashed process turns every request into
// ERR_CONNECTION_REFUSED (and then the PWA renders its offline page). Aborted
// requests and transient route errors must be logged, not fatal.
process.on("unhandledRejection", (err) => console.error("[server] unhandledRejection:", err?.message || err));
process.on("uncaughtException", (err) => console.error("[server] uncaughtException:", err?.message || err));

const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const tls = { key: readFileSync(keyFile), cert: readFileSync(certFile) };

  const onRequest = (req, res) => {
    // A client that aborts a prefetch emits 'error' on req/res — swallow it.
    req.on("error", (e) => console.error("[server] request error:", e?.message));
    res.on("error", (e) => console.error("[server] response error:", e?.message));
    // handle() returns a promise; an unhandled rejection would crash Node 24.
    Promise.resolve(handle(req, res)).catch((err) => {
      console.error("[server] handler error:", err?.message || err);
      try {
        if (!res.headersSent) {
          res.statusCode = 500;
          res.end("Internal Server Error");
        } else {
          res.destroy();
        }
      } catch {
        /* ignore */
      }
    });
  };

  const makeServer = () => {
    const server = createServer(tls, onRequest);
    // Malformed requests / TLS handshake noise must not crash the server.
    server.on("clientError", (err, socket) => {
      if (socket.writable) {
        try {
          socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
        } catch {
          /* ignore */
        }
      }
    });
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 66_000;
    return server;
  };

  const banner = () => {
    console.log("");
    console.log(`▶ HTTPS ${dev ? "dev" : "production"} server on port ${port}`);
    console.log(`   • this machine:  https://localhost:${port}`);
    console.log(`   • from Android:  https://<this-machine-LAN-IP>:${port}`);
    console.log("");
  };

  if (host) {
    // Explicit host requested → bind just that.
    makeServer().listen(port, host, banner);
  } else {
    // IPv4 wildcard covers 127.0.0.1 + the LAN IP (the phone). A second socket on
    // the IPv6 loopback makes https://localhost work in browsers that resolve
    // "localhost" to ::1 (a single dual-stack "::" socket drops the LAN IPv4 on
    // Windows, so we bind the two families separately).
    makeServer().listen(port, "0.0.0.0", banner);
    const v6 = makeServer();
    v6.on("error", (e) => console.error("[server] IPv6 loopback bind skipped:", e?.message));
    v6.listen(port, "::1");
  }
});
