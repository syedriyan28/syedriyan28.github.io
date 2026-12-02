const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT_DIR = __dirname;
const DATA_JS_PATH = path.join(ROOT_DIR, "data.js");
const MESSAGES_JSON_PATH = path.join(ROOT_DIR, "messages.json");
const PORT = Number(process.env.PORT) || 3000;
const HOST = "127.0.0.1";
const MAX_BODY_BYTES = 5 * 1024 * 1024;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon"
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function readSiteDataFromDisk() {
  const code = fs.readFileSync(DATA_JS_PATH, "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox, { timeout: 1000 });
  if (!sandbox.window || typeof sandbox.window.SITE_DATA !== "object") {
    throw new Error("SITE_DATA not found in data.js");
  }
  return sandbox.window.SITE_DATA;
}

function writeSiteDataToDisk(data) {
  const header =
    "/**\n * Personal Website Configuration\n * Updated via Admin Panel on " +
    new Date().toISOString() +
    "\n */\n";
  const content = `${header}window.SITE_DATA = ${JSON.stringify(data, null, 2)};\n`;
  fs.writeFileSync(DATA_JS_PATH, content, "utf8");
}

function readMessagesFromDisk() {
  try {
    if (!fs.existsSync(MESSAGES_JSON_PATH)) return [];
    const raw = fs.readFileSync(MESSAGES_JSON_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeMessagesToDisk(messages) {
  fs.writeFileSync(MESSAGES_JSON_PATH, JSON.stringify(messages, null, 2), "utf8");
}

function serveStaticFile(reqPath, res) {
  let cleanPath = decodeURIComponent(reqPath.split("?")[0]);
  if (cleanPath === "/") cleanPath = "/index.html";
  if (cleanPath === "/admin") cleanPath = "/admin.html";

  const resolved = path.resolve(ROOT_DIR, `.${cleanPath}`);
  if (!resolved.startsWith(ROOT_DIR + path.sep) && resolved !== ROOT_DIR) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = urlObj.pathname;

  if (pathname === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/data" && req.method === "GET") {
    try {
      const data = readSiteDataFromDisk();
      return sendJson(res, 200, { ok: true, data });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (pathname === "/api/data" && req.method === "POST") {
    try {
      const body = await readBody(req);
      if (!body || typeof body.data !== "object" || Array.isArray(body.data)) {
        return sendJson(res, 400, { ok: false, error: "Invalid data payload" });
      }
      writeSiteDataToDisk(body.data);
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === "/api/messages" && req.method === "GET") {
    return sendJson(res, 200, { ok: true, messages: readMessagesFromDisk() });
  }

  if (pathname === "/api/messages" && req.method === "POST") {
    try {
      const siteData = readSiteDataFromDisk();
      if (siteData?.settings?.acceptMessages === false) {
        return sendJson(res, 403, {
          ok: false,
          rejected: true,
          error:
            siteData?.settings?.rejectMessageText ||
            "Incoming message requests are currently closed and rejected."
        });
      }

      const msg = await readBody(req);
      const list = readMessagesFromDisk();
      const entry = {
        id: String(msg.id || `msg_${Date.now()}`),
        name: String(msg.name || "").trim(),
        phone: String(msg.phone || "").trim(),
        email: String(msg.email || "").trim(),
        subject: String(msg.subject || "").trim(),
        message: String(msg.message || "").trim(),
        createdAt: msg.createdAt || new Date().toISOString(),
        read: Boolean(msg.read)
      };
      const updated = [entry, ...list.filter((item) => item.id !== entry.id)];
      writeMessagesToDisk(updated);
      return sendJson(res, 201, { ok: true, message: entry });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === "/api/messages" && req.method === "DELETE") {
    writeMessagesToDisk([]);
    return sendJson(res, 200, { ok: true, messages: [] });
  }

  if (pathname.startsWith("/api/messages/") && req.method === "PATCH") {
    try {
      const id = decodeURIComponent(pathname.slice("/api/messages/".length));
      const body = await readBody(req);
      const updated = readMessagesFromDisk().map((m) =>
        m.id === id ? { ...m, read: Boolean(body.read) } : m
      );
      writeMessagesToDisk(updated);
      return sendJson(res, 200, { ok: true, messages: updated });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname.startsWith("/api/messages/") && req.method === "DELETE") {
    const id = decodeURIComponent(pathname.slice("/api/messages/".length));
    const updated = readMessagesFromDisk().filter((m) => m.id !== id);
    writeMessagesToDisk(updated);
    return sendJson(res, 200, { ok: true, messages: updated });
  }

  if (req.method === "GET") {
    return serveStaticFile(pathname, res);
  }

  res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Method Not Allowed");
});

server.listen(PORT, HOST, () => {
  console.log(`Personal Website running at http://${HOST}:${PORT}`);
  console.log(`  User Panel : http://${HOST}:${PORT}/`);
  console.log(`  Admin Panel: http://${HOST}:${PORT}/admin`);
});
